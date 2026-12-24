// Uçtan uca küçük dünya: gerçek Worker yönlendiricisi + bütün gerçek DO'lar (bellek deposunda), ilerletilebilir saat.
// Her yanıt yardimci.ts'teki hesap kimliği taramasından geçer.

import isleyici, { BolgeDO, DunyaDO, HesapDO, IsletmeDO, MasaDO, SultanlikDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import { AGACLAR } from "../src/icerik/agaclar/index.ts";
import { MESLEK_IDLERI } from "../src/icerik/meslekler.ts";
import type { Env } from "../src/tipler.ts";
import { YerlesimMotoru } from "../src/yerlesim/motor.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { hibernasyonlu, sahteAraclar } from "./han-yardimci.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks, type TestAnahtari } from "./yardimci.ts";

export interface Yanit { d: number; g: Record<string, any> }

const motorlar = new Map<string, YerlesimMotoru>();
const asilAc = YerlesimMotoru.ac;
YerlesimMotoru.ac = async function (...a: Parameters<typeof asilAc>) {
  const m = await asilAc.apply(YerlesimMotoru, a);
  if (m) motorlar.set(m.kasaba.y, m);
  return m;
};

/** Bütün mesleklerin bütün düğümleri son seviyede. */
function butunUstalik(a: string): unknown {
  const s = Object.fromEntries(MESLEK_IDLERI.map((m) => [m, { kd: 2, hz: 0, cy: 0, sv: Object.fromEntries((AGACLAR[m]?.dugumler ?? []).map((x) => [x.id, x.seviye])) }]));
  return { a, y: null, at: 0, s };
}

let ortakAnahtar: TestAnahtari | undefined;
const AY_MS = 12 * 3_600_000;

export async function dunyaKur(bas = Date.UTC(2026, 10, 1, 9, 30)) {
  const anahtar = (ortakAnahtar ??= await rsaAnahtari("kid-dunya")); // JWKS önbelleği süreç boyu ortaktır
  let saat = bas;
  Date.now = () => saat;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_SIRRI: "z".repeat(40), OTURUM_ANAHTARI: "o".repeat(48), DEBDEBE_ACIK: "1" } as Env;
  const simdi = () => saat;
  const araclar = sahteAraclar();
  const yerlesim = sahteAdAlani((c) => new YerlesimDO(c, env, simdi));
  const masa = sahteAdAlani((c) => new MasaDO(hibernasyonlu(c), env, araclar));
  Object.assign(env, {
    HESAP: sahteAdAlani((c) => new HesapDO(c, env)),
    DUNYA: sahteAdAlani((c) => new DunyaDO(c, env)),
    YERLESIM: yerlesim,
    ISLETME: sahteAdAlani((c) => new IsletmeDO(c, env, simdi)),
    YONETIM: sahteAdAlani((c) => new YonetimDO(c, env)),
    MASA: masa,
    BOLGE: sahteAdAlani((c) => new BolgeDO(c, env, simdi)),
    SULTANLIK: sahteAdAlani((c) => new SultanlikDO(c, env, simdi)),
  });
  let sira = 0;
  const cagir = async (yontem: string, yol: string, oturum?: string, govde?: unknown, ip = "1.1.1.1", ek: Record<string, string> = {}): Promise<Yanit> => {
    saat += 2_100; // hız sınırı penceresi
    const headers: Record<string, string> = { "cf-connecting-ip": ip, ...ek };
    if (oturum) headers.authorization = `Bearer ${oturum}`;
    const r = await isleyici.fetch(new Request(`https://x.test${yol}`, { method: yontem, headers, body: govde === undefined ? null : JSON.stringify(govde) }), env);
    return { d: r.status, g: (await r.json()) as Record<string, any> };
  };
  /** Yeni oyuncu. Aynı `ip` verilen iki oyuncu aynı kümedendir. */
  const oyuncu = async (ad: string, s: { yer?: string; cins?: string; ip?: string; davet?: string } = {}) => {
    const yer = s.yer ?? "develi";
    const n = ++sira;
    const ip = s.ip ?? `9.9.${n}.1`;
    const idToken = await jwtImzala(anahtar, googleYuku(saat, { sub: `sub-${ad}-${n}`, given_name: ad }));
    const g = await cagir("POST", "/v1/giris", undefined, { idToken, kurulum: `kurulum-kimlik-${ip.replace(/\./g, "_")}xxxx` }, ip);
    const oturum = g.g.oturum as string;
    const p = await cagir("POST", "/v1/profil", oturum, { ad, cinsiyet: s.cins ?? "erkek", yerlesim: yer, ...(s.davet ? { davet: s.davet } : {}), istekNo: `profil-${n}0000` });
    if (p.d !== 200) throw new Error(JSON.stringify(p));
    const id = (await cagir("GET", "/v1/yerlesim?dil=tr", oturum)).g.ben.id as string;
    const kar = (): Karakter => motorlar.get(yer)!.kasaba.kar.get(id)!;
    return {
      ad, oturum, id, kar,
      hesap: p.g.hesapId as string,
      post: (yol: string, govde: Record<string, unknown> = {}) => cagir("POST", yol, oturum, { istekNo: `is-${String(++sira).padStart(8, "0")}`, dil: "tr", ...govde }),
      get: (yol: string) => cagir("GET", yol, oturum),
      baglan: async (no: number) => {
        await cagir("GET", `/v1/han/masa/${no}/baglan`, oturum, undefined, ip, { upgrade: "websocket" });
        return araclar.sunucular.at(-1)!;
      },
      /** Kaydı değiştirir (bellek + depo). */
      ayarla: (d: Partial<Karakter>) => {
        Object.assign(kar(), d);
        const s = kasaba(yer).sakin.find((x) => x.o === id)!;
        s.d = kar().d;
        if (d.kk) s.kk = d.kk;
        const depo = [...yerlesim.ornekler.values()].find((x) => (x.depolama.veri.get(`o:${id}`) as Karakter | undefined)?.h === kar().h);
        const { isk: _isk, ...kayit } = structuredClone(kar()) as Karakter & { isk?: unknown };
        depo!.depolama.veri.set(`o:${id}`, kayit);
      },
      /** `yas` yaşında, akçeli, nam sahibi ve zanaatı öğrenmiş kişi. */
      yetiskin(d: Partial<Karakter> = {}, yas = 24) {
        this.ayarla({ d: kasaba(yer).ay - 12 * yas, pa: 3000, tk: 18, nm: [40, 40, 40, 40], og: 0xffff, ky: 2, ms: butunUstalik(MESLEK_IDLERI[1]!), ...d } as Partial<Karakter>);
      },
    };
  };
  const kasaba = (yer = "develi"): Kasaba => motorlar.get(yer)!.kasaba;
  const ilerle = async (ay: number) => {
    for (let a = 0; a < ay; a++) {
      saat += AY_MS;
      for (const x of [...yerlesim.ornekler.values()]) for (let i = 0; i < 3; i++) await x.ornek.alarm();
    }
  };
  return { env, cagir, oyuncu, kasaba, ilerle, masa };
}
