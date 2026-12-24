// Test yardımcıları: RSA anahtarı + JWT imzalama, sahte JWKS, sahte DO depolaması ve ad alanı.

import { createHash } from "node:crypto";
import { b64urlCoz, b64urlKodla, jsonB64url, utf8 } from "../src/b64.ts";
import isleyici from "../src/index.ts";
import { takmaKimlik } from "../src/takma.ts";
import type { Env } from "../src/tipler.ts";

/**
 * Hesap kimliği (HesapDO) istemciye dönmez (src/takma.ts). Kimlik biçimi (64 onaltılık hane)
 * istemciye giden metinde aranır. Tek istisna oyuncunun KENDİ profilindeki `hesapId` alanıdır (istemcinin yerel
 * önbellek anahtarı, mobile/lib/online/protokol.ts). Bulursa yolunu döner.
 */
export function hesapKimligiSizintisi(v: unknown, kendi?: string, yol = ""): string | undefined {
  if (typeof v === "string") return /\b[0-9a-f]{64}\b/.test(v) && !(kendi !== undefined && v === kendi && yol.endsWith(".hesapId")) ? yol || "." : undefined;
  if (Array.isArray(v)) v = Object.fromEntries(v.map((x, i) => [String(i), x]));
  if (typeof v !== "object" || v === null) return undefined;
  for (const [a, x] of Object.entries(v)) {
    const r = hesapKimligiSizintisi(a, undefined, `${yol}.{${a.slice(0, 12)}}`) ?? hesapKimligiSizintisi(x, kendi, `${yol}.${a}`);
    if (r) return r;
  }
  return undefined;
}

/** Oturum belirtecinin yükündeki hesap (yalnız "kendi profili" istisnası için; doğrulama sunucudadır). */
function istekHesabi(istek: Request): string | undefined {
  const yuk = istek.headers.get("authorization")?.replace(/^Bearer /, "").split(".").at(-2);
  try {
    return yuk ? (JSON.parse(new TextDecoder().decode(b64urlCoz(yuk))) as { h?: string }).h : undefined;
  } catch {
    return undefined;
  }
}

// Kalıcı tarama: bu dosyayı kullanan her testte istemciye (/v1/) giden BÜTÜN yanıtlar taranır.
const asilFetch = isleyici.fetch.bind(isleyici);
isleyici.fetch = async (istek: Request, env: Env) => {
  const yanit = await asilFetch(istek, env);
  const yol = new URL(istek.url).pathname;
  if (!yol.startsWith("/v1/")) return yanit;
  // `clone` sunucu tip tanımında yok: gövde okunur ve yanıt aynı gövdeyle yeniden kurulur.
  const govde = await yanit.text();
  let v: unknown = govde;
  try {
    v = JSON.parse(govde);
  } catch {
    // düz metin: olduğu gibi taranır
  }
  const giris = yol.startsWith("/v1/giris") || yol.startsWith("/v1/test-giris");
  const kendi = istekHesabi(istek) ?? (giris && typeof v === "object" && v !== null ? (v as { profil?: { hesapId?: string } }).profil?.hesapId : undefined);
  const sizinti = hesapKimligiSizintisi(v, kendi);
  if (sizinti) throw new Error(`hesap kimliği sızdı: ${istek.method} ${yol} → ${sizinti}`);
  return new Response(govde, { status: yanit.status, headers: yanit.headers });
};

/** İstemciye giden kayıttaki takma kimlikler gerçek hesaba çevrilir: sunucu içi (DO'dan DO'ya) teslim aynen kurulur. */
export function gercekKimlikli<T>(v: T, hesaplar: readonly { hesap: string }[]): T {
  let metin = JSON.stringify(v);
  for (const { hesap } of hesaplar) metin = metin.replaceAll(takmaKimlik(hesap), hesap);
  return JSON.parse(metin) as T;
}

export interface TestAnahtari {
  kid: string;
  ozel: CryptoKey;
  jwk: JsonWebKey;
}

export async function rsaAnahtari(kid: string): Promise<TestAnahtari> {
  const cift = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", cift.publicKey);
  return { kid, ozel: cift.privateKey, jwk: { ...jwk, kid, use: "sig", alg: "RS256" } };
}

export async function jwtImzala(
  anahtar: TestAnahtari,
  yuk: Record<string, unknown>,
  baslik: Record<string, unknown> = {},
): Promise<string> {
  const h = jsonB64url({ alg: "RS256", typ: "JWT", kid: anahtar.kid, ...baslik });
  const p = jsonB64url(yuk);
  const imza = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", anahtar.ozel, utf8(`${h}.${p}`));
  return `${h}.${p}.${b64urlKodla(imza)}`;
}

export const ISTEMCI = "istemci-a.apps.googleusercontent.com";

export function googleYuku(simdi: number, ek: Record<string, unknown> = {}): Record<string, unknown> {
  const sn = Math.floor(simdi / 1000);
  return {
    iss: "https://accounts.google.com",
    aud: ISTEMCI,
    sub: "110000000000000000001",
    iat: sn,
    exp: sn + 3600,
    given_name: "Ayşe",
    ...ek,
  };
}

/** Google sertifika ucunun yerine geçer; çağrıları sayar. */
export function sahteJwks(anahtarlar: TestAnahtari[], maxAge = 3600) {
  const cagrilar: string[] = [];
  let bozuk = false;
  const getir = async (girdi: string | Request): Promise<Response> => {
    cagrilar.push(typeof girdi === "string" ? girdi : girdi.url);
    if (bozuk) return new Response("hata", { status: 500 });
    return new Response(JSON.stringify({ keys: anahtarlar.map((a) => a.jwk) }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "cache-control": `public, max-age=${maxAge}, must-revalidate, no-transform`,
      },
    });
  };
  return {
    getir,
    cagrilar,
    boz() {
      bozuk = true;
    },
  };
}

export interface SahteDepolama extends DurableObjectStorage {
  readonly veri: Map<string, unknown>;
  alarmAni: number | null;
}

export function sahteDepolama(): SahteDepolama {
  const veri = new Map<string, unknown>();
  const depolama = {
    veri,
    alarmAni: null as number | null,
    async get(k: string | string[]) {
      if (!Array.isArray(k)) return structuredClone(veri.get(k));
      const sonuc = new Map<string, unknown>();
      for (const a of k) if (veri.has(a)) sonuc.set(a, structuredClone(veri.get(a)));
      return sonuc;
    },
    async put(k: string | Record<string, unknown>, d?: unknown) {
      if (typeof k === "string") veri.set(k, structuredClone(d));
      else for (const [a, v] of Object.entries(k)) veri.set(a, structuredClone(v));
    },
    async delete(k: string | string[]) {
      if (!Array.isArray(k)) return veri.delete(k);
      let n = 0;
      for (const a of k) if (veri.delete(a)) n++;
      return n;
    },
    async list(s: { prefix?: string; startAfter?: string; limit?: number } = {}) {
      const anahtarlar = [...veri.keys()]
        .filter((a) => (!s.prefix || a.startsWith(s.prefix)) && (s.startAfter === undefined || a > s.startAfter))
        .sort()
        .slice(0, s.limit ?? Infinity);
      return new Map(anahtarlar.map((a) => [a, structuredClone(veri.get(a))]));
    },
    async getAlarm() {
      return depolama.alarmAni;
    },
    async setAlarm(an: number) {
      depolama.alarmAni = an;
    },
  };
  return depolama as unknown as SahteDepolama;
}

/** Gerçek DO sınıflarını bellekte çalıştıran ad alanı. Kimlikler gerçek DO kimliği biçimindedir (64 onaltılık hane). */
export function sahteAdAlani<T extends { fetch(istek: Request): Promise<Response> }>(
  yap: (ctx: DurableObjectState) => T,
): DurableObjectNamespace & { ornekler: Map<string, { ornek: T; depolama: SahteDepolama }>; adlar: Map<string, string> } {
  const adlar = new Map<string, string>();
  const ornekler = new Map<string, { ornek: T; depolama: SahteDepolama }>();
  const kimlik = (s: string): DurableObjectId => ({ toString: () => s, equals: (o) => o.toString() === s });
  return {
    ornekler,
    adlar,
    idFromName: (ad) => {
      const id = createHash("sha256").update(ad).digest("hex");
      adlar.set(id, ad);
      return kimlik(id);
    },
    idFromString: (s) => {
      if (!/^[0-9a-f]{64}$/.test(s)) throw new TypeError("Invalid Durable Object ID");
      return kimlik(s);
    },
    get: (id) => {
      const anahtar = id.toString();
      let kayit = ornekler.get(anahtar);
      if (!kayit) {
        const depolama = sahteDepolama();
        kayit = { ornek: yap({ id, storage: depolama }), depolama };
        ornekler.set(anahtar, kayit);
      }
      const o = kayit.ornek;
      return { id, fetch: (girdi, init) => o.fetch(typeof girdi === "string" ? new Request(girdi, init) : girdi) };
    },
  };
}
