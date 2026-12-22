// Sunucu oturum belirteci: "base64url(yük).base64url(HMAC-SHA256)". Yük {h: hesapId, s: son geçerlilik ms,
// v?: oturum sürümü}. `v` yoksa sürüm 0'dır (eski belirteçler geçerli kalır); HesapDO hesabın güncel sürümüyle
// karşılaştırır, "bütün oturumları kapat" sürümü artırır.
// `b?`: ilk giriş anı (ms). Oynayan oyuncunun belirteci süresinin yarısında yenilenir (`oturumYenile`): hesap ve sürüm
// aynı kalır (iptal edilen oturum dirilmez; sürüm artınca yenilenen de düşer), mutlak sınır ilk girişten sayılır.
// Anahtar Worker sırrı OTURUM_ANAHTARI'dır; koda ya da depoya yazılmaz.

import { b64urlCoz, b64urlJson, b64urlKodla, jsonB64url, utf8 } from "./b64.ts";

/** [PARAMETRE] Belirtecin ömrü (oynanmazsa bu sürede düşer). */
export const OTURUM_SURESI_MS = 30 * 24 * 60 * 60 * 1000;
/** [PARAMETRE] Kalan süre bunun altına inince yenilenir. */
export const OTURUM_YENILEME_ESIGI_MS = OTURUM_SURESI_MS / 2;
/** [PARAMETRE] İlk girişten sonra en uzun oturum: yenileme bunun ötesine geçmez, yeniden Google girişi istenir. */
export const OTURUM_MUTLAK_MS = 180 * 24 * 60 * 60 * 1000;
/** [PARAMETRE] Yenileme en az bu kadar süre kazandırmalı (mutlak sınıra dayanınca her istekte belirteç üretilmesin). */
export const OTURUM_YENILEME_KAZANC_MS = 24 * 60 * 60 * 1000;
/** Yeni belirtecin gittiği yanıt başlığı (yalnız HesapDO'nun onayladığı, başarılı yanıtta). */
export const OTURUM_YENI_BASLIGI = "x-oturum-yeni";
const HMAC = { name: "HMAC", hash: "SHA-256" };
const BICIM = /^[A-Za-z0-9_-]{1,2048}\.[A-Za-z0-9_-]{43}$/;

export type OturumHatasi = "oturum_gecersiz" | "oturum_suresi_doldu";
export type OturumSonucu = { ok: true; hesapId: string; son: number; surum: number; ilk: number } | { ok: false; hata: OturumHatasi };

// Çözülmüş anahtarlar önbellekte tutulur (bekleyen söz istekler arasında paylaşılmaz). Oyuncu ve yönetici
// oturumu ayrı anahtarlar kullanır; ikisi birlikte sığar.
const onbellek = new Map<string, CryptoKey>();
const ONBELLEK_EN_COK = 4;

async function anahtarAl(gizli: string): Promise<CryptoKey> {
  const varolan = onbellek.get(gizli);
  if (varolan) return varolan;
  const anahtar = await crypto.subtle.importKey("raw", utf8(gizli), HMAC, false, ["sign"]);
  if (onbellek.size >= ONBELLEK_EN_COK) onbellek.clear();
  onbellek.set(gizli, anahtar);
  return anahtar;
}

async function imzala(metin: string, gizli: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.sign("HMAC", await anahtarAl(gizli), utf8(metin)));
}

/** Uzunluk eşitse içerikten bağımsız sürede karşılaştırır. */
export function sabitSurecliEsit(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return fark === 0;
}

export async function oturumOlustur(
  hesapId: string,
  gizli: string,
  simdi: number,
  sure: number = OTURUM_SURESI_MS,
  surum = 0,
  ilk = simdi,
): Promise<string> {
  const yuk = jsonB64url({ h: hesapId, s: simdi + sure, ...(surum > 0 ? { v: surum } : {}), b: ilk });
  return `${yuk}.${b64urlKodla(await imzala(yuk, gizli))}`;
}

export async function oturumDogrula(belirtec: string, gizli: string, simdi: number): Promise<OturumSonucu> {
  const gecersiz: OturumSonucu = { ok: false, hata: "oturum_gecersiz" };
  if (!BICIM.test(belirtec)) return gecersiz;
  const nokta = belirtec.indexOf(".");
  const yukB = belirtec.slice(0, nokta);
  let verilen: Uint8Array;
  try {
    verilen = b64urlCoz(belirtec.slice(nokta + 1));
  } catch {
    return gecersiz;
  }
  if (!sabitSurecliEsit(verilen, await imzala(yukB, gizli))) return gecersiz;
  let yuk: unknown;
  try {
    yuk = b64urlJson(yukB);
  } catch {
    return gecersiz;
  }
  if (typeof yuk !== "object" || yuk === null) return gecersiz;
  const { h, s, v, b } = yuk as Record<string, unknown>;
  if (typeof h !== "string" || h.length === 0 || typeof s !== "number" || !Number.isFinite(s)) return gecersiz;
  if (v !== undefined && (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0)) return gecersiz;
  if (b !== undefined && (typeof b !== "number" || !Number.isFinite(b) || b > s)) return gecersiz;
  if (s <= simdi) return { ok: false, hata: "oturum_suresi_doldu" };
  // Eski belirteçte ilk giriş yazılı değildir: son geçerlilikten bir ömür geri sayılır.
  return { ok: true, hesapId: h, son: s, surum: v ?? 0, ilk: b ?? s - OTURUM_SURESI_MS };
}

/**
 * Doğrulanmış ve HesapDO'nun sürümünü onayladığı oturum için yeni belirteç; yenileme zamanı gelmediyse ya da mutlak
 * sınır dolduysa undefined. Sürüm ve ilk giriş anı aynen taşınır, yetki genişlemez.
 */
export async function oturumYenile(o: { hesapId: string; son: number; surum: number; ilk: number }, gizli: string, simdi: number): Promise<string | undefined> {
  if (o.son - simdi >= OTURUM_YENILEME_ESIGI_MS) return undefined;
  const son = Math.min(simdi + OTURUM_SURESI_MS, o.ilk + OTURUM_MUTLAK_MS);
  if (son - o.son < OTURUM_YENILEME_KAZANC_MS) return undefined;
  return oturumOlustur(o.hesapId, gizli, simdi, son - simdi, o.surum, o.ilk);
}
