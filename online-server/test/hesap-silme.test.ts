// Play uyumu: hesap silme, veri dökümü, koşul onayı/yaş kapısı, 426 güncelleme kapısı, web silme isteği.
import test from "node:test";
import assert from "node:assert/strict";
import isleyici, { DunyaDO, HesapDO, IsletmeDO, MasaDO, YerlesimDO, YonetimDO, surumEngeli } from "../src/index.ts";
import type { Env } from "../src/tipler.ts";
import { adiTemizle, anonimAd, hesapAyikla, kimlikDegistir, silmeGovdesiCoz, silmeSurecineKat, SILME_ONAY_METNI } from "../src/hesap/silme.ts";
import { KOSULLAR_SURUMU, onayCoz, onayDurumu } from "../src/hesap/onay.ts";
import { kanitCoz, SIKAYET_NEDENLERI } from "../src/yonetim/sikayet.ts";
import { silmeIstegiCoz } from "../src/yonetim/hesap-silme.ts";
import { mdHtml } from "../src/web/sayfa.ts";
import { GIZLILIK_MD, KOSULLAR_MD } from "../src/web/belgeler.ts";
import { readFileSync } from "node:fs";
import { SILME_TARAMA, SILME_TARAMA_ONEK } from "../src/hesap/silme-tarama.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks } from "./yardimci.ts";
import { hibernasyonlu, sahteAraclar } from "./han-yardimci.ts";

const YIL = new Date().getUTCFullYear();
// Google doğrulayıcı JWKS'yi modül düzeyinde önbellekler: bütün testler aynı anahtarı kullanır.
const ortakAnahtar = rsaAnahtari("kid-hesap-silme");

function ortam(ek: Partial<Env> = {}): Env {
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48), ...ek } as Env;
  env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env));
  env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  env.YERLESIM = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  env.YONETIM = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  env.ISLETME = sahteAdAlani((ctx) => new IsletmeDO(ctx, env));
  const araclar = sahteAraclar();
  (env as unknown as { _araclar: unknown })._araclar = araclar;
  env.MASA = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), env, araclar));
  return env;
}

function istemci(env: Env) {
  return async (yontem: string, yol: string, s: { govde?: unknown; oturum?: string; baslik?: Record<string, string>; ham?: string } = {}) => {
    const b: Record<string, string> = { ...(s.baslik ?? {}) };
    if (s.oturum) b.authorization = `Bearer ${s.oturum}`;
    if (s.govde !== undefined) b["content-type"] = "application/json";
    const y = await isleyici.fetch(new Request(`https://k.test${yol}`, { method: yontem, headers: b, body: s.ham ?? (s.govde === undefined ? null : JSON.stringify(s.govde)) }), env);
    const metin = await y.text();
    let govde: Record<string, unknown> = {};
    try { govde = JSON.parse(metin); } catch { /* HTML */ }
    return { durum: y.status, govde, metin };
  };
}

async function oyuncu(env: Env, anahtar: Awaited<ReturnType<typeof rsaAnahtari>>, sub: string, ad: string, profilEk: Record<string, unknown> = {}) {
  const c = istemci(env);
  const t = await jwtImzala(anahtar, googleYuku(Date.now(), { sub, given_name: ad }));
  const oturum = (await c("POST", "/v1/giris", { govde: { idToken: t } })).govde.oturum as string;
  const p = await c("POST", "/v1/profil", { oturum, govde: { ad, cinsiyet: "kadın", yerlesim: "kizilca", istekNo: `profil-${sub}`, ...profilEk } });
  return { oturum, p, token: t };
}

function depoMetni(env: Env): string {
  const parcalar: string[] = [];
  for (const ns of [env.HESAP, env.DUNYA, env.YERLESIM, env.YONETIM, env.ISLETME] as unknown as { ornekler: Map<string, { depolama: { veri: Map<string, unknown> } }> }[]) {
    for (const { depolama } of ns.ornekler.values()) for (const [k, v] of depolama.veri) parcalar.push(k, JSON.stringify(v));
  }
  return parcalar.join("\n");
}

async function ile<T>(f: (env: Env, anahtar: Awaited<ReturnType<typeof rsaAnahtari>>) => Promise<T>, ek: Partial<Env> = {}): Promise<T> {
  const anahtar = await ortakAnahtar;
  const jwks = sahteJwks([anahtar]);
  const eski = globalThis.fetch;
  globalThis.fetch = jwks.getir;
  try {
    return await f(ortam(ek), anahtar);
  } finally {
    globalThis.fetch = eski;
  }
}

test("saf: silme gövdesi, ad temizleme, kimlik değiştirme, ayıklama", () => {
  assert.equal(silmeGovdesiCoz({ istekNo: "silme-0001" }).ok, false);
  assert.deepEqual(silmeGovdesiCoz({ istekNo: "silme-0001", onay: "evet" }), { ok: false, hata: "silme_onay" });
  assert.deepEqual(silmeGovdesiCoz({ istekNo: "silme-0001", onay: SILME_ONAY_METNI }), { ok: true, deger: { istekNo: "silme-0001" } });
  const v = { p: [{ i: "o3", ad: "Ayşe" }, { o: "o3", ad: "Ayşe" }, { i: "o4", ad: "Ali" }] };
  assert.equal(adiTemizle(v, "o3", "Yeni"), 2);
  assert.equal(v.p[2]!.ad, "Ali");
  const k = { h: "do-abc", l: ["x do-abc y"], ["s:do-abc"]: 1, z: 2 };
  const y = kimlikDegistir(k, "do-abc", "silinmis:1");
  assert.deepEqual(y, { h: "silinmis:1", l: ["x silinmis:1 y"], ["s:silinmis:1"]: 1, z: 2 });
  const ayni = { a: 1 };
  assert.equal(kimlikDegistir(ayni, "do-abc", "silinmis:1"), ayni);
  assert.deepEqual(hesapAyikla({ l: [{ hesap: "h1", ad: "A" }, { hesap: "h2" }] }, "h1"), { l: [{ hesap: "h2" }] });
  assert.equal(anonimAd("o3", "kizilca", 1), anonimAd("o3", "kizilca", 1));
  // Süreç kaydı birleşimi: ikinci denemenin boş yanıtı ilk denemenin adlarını/işletmelerini silmez.
  const ilk = silmeSurecineKat({ anon: "silinmis:a", adlar: {}, gecmis: [], isletmeler: {} }, "kizilca", { adlar: { o3: "Yeni" }, gecmis: ["develi"], isletmeler: ["kizilca.han.1"] });
  const ikinci = silmeSurecineKat(ilk, "kizilca", { adlar: {}, gecmis: [], isletmeler: ["kizilca.han.1", "kizilca.atolye.2"] });
  assert.deepEqual(ikinci, { anon: "silinmis:a", adlar: { kizilca: { o3: "Yeni" } }, gecmis: ["develi"], isletmeler: { kizilca: ["kizilca.atolye.2", "kizilca.han.1"] } });
});

test("saf: onay (yaş sorulmaz)", () => {
  const simdi = Date.now();
  assert.deepEqual(onayCoz({ dogumYili: 1990 }, simdi), { ok: false, hata: "onay_gerekli" });
  // Doğum yılı gönderilse de yok sayılır, kayda yazılmaz; çocuk yılı reddedilmez.
  assert.deepEqual(onayCoz({ onay: KOSULLAR_SURUMU, dogumYili: YIL - 10 }, simdi), { ok: true, deger: { s: KOSULLAR_SURUMU, z: simdi } });
  assert.deepEqual(onayCoz({ onay: KOSULLAR_SURUMU }, simdi), { ok: true, deger: { s: KOSULLAR_SURUMU, z: simdi } });
  assert.deepEqual(onayDurumu(undefined), { surum: KOSULLAR_SURUMU, gecerli: false });
  // Eski kayıt (doğum yılı taşıyan) geçerliliği yalnız sürümle belirlenir.
  assert.deepEqual(onayDurumu({ s: KOSULLAR_SURUMU, y: YIL - 15, z: 0 }), { surum: KOSULLAR_SURUMU, gecerli: true });
});

test("saf: şikâyet nedeni, kanıt, web isteği, md", () => {
  assert.ok((SIKAYET_NEDENLERI as readonly string[]).includes("cocukGuvenligi"));
  assert.equal(kanitCoz([{ m: "a".repeat(999), z: 1 }, { m: 3 }])?.[0]?.m.length, 300);
  assert.equal(kanitCoz(Array.from({ length: 9 }, (_, i) => ({ m: String(i), z: i })))?.length, 5);
  assert.equal(silmeIstegiCoz({}).ok, false);
  assert.equal(silmeIstegiCoz({ numara: "12" }).ok, false);
  assert.equal(silmeIstegiCoz({ numara: "1234 5678", web: "bot" }).ok, false);
  assert.deepEqual(silmeIstegiCoz({ numara: "1234 5678" }), { ok: true, deger: { numara: 12345678 } });
  assert.equal(silmeIstegiCoz({ eposta: "a@b.co", dil: "en" }).ok, true);
  assert.equal(mdHtml("# A <b>\n- **x**"), "<h1>A &lt;b&gt;</h1>\n<ul>\n<li><strong>x</strong></li>\n</ul>");
  // Gömülü metin kaynak md ile aynı (node scripts/belgeler-uret.mjs).
  assert.equal(GIZLILIK_MD, readFileSync(new URL("../../mobile/store/GIZLILIK.md", import.meta.url).pathname, "utf8"));
  assert.equal(KOSULLAR_MD, readFileSync(new URL("../../mobile/store/KOSULLAR.md", import.meta.url).pathname, "utf8"));
});

test("426 güncelleme kapısı: başlık ya da ?surum=; kapalıyken etkisiz; web/yönetim etkilenmez", async () => {
  const env = { ISTEMCI_EN_AZ: "40" } as Env;
  const istek = (yol: string, b: Record<string, string> = {}) => new Request(`https://k.test${yol}`, { headers: b });
  const u = (yol: string) => new URL(`https://k.test${yol}`);
  assert.equal(surumEngeli(istek("/v1/dunya"), u("/v1/dunya"), env)?.status, 426);
  assert.equal(surumEngeli(istek("/v1/dunya", { "x-istemci-surum": "39" }), u("/v1/dunya"), env)?.status, 426);
  assert.equal(surumEngeli(istek("/v1/dunya", { "x-istemci-surum": "40" }), u("/v1/dunya"), env), undefined);
  assert.equal(surumEngeli(istek("/v1/han/masa/1/baglan?surum=41"), u("/v1/han/masa/1/baglan?surum=41"), env), undefined);
  assert.equal(surumEngeli(istek("/hesap-sil"), u("/hesap-sil"), env), undefined);
  assert.equal(surumEngeli(istek("/yonetim/ben"), u("/yonetim/ben"), env), undefined);
  assert.equal(surumEngeli(istek("/v1/dunya"), u("/v1/dunya"), {} as Env), undefined);
  const r = surumEngeli(istek("/v1/profil"), u("/v1/profil"), env)!;
  assert.deepEqual(await r.json(), { hata: "guncelleme_gerekli", enAz: 40 });
});

test("hesap silme: veri kalmaz, oturum düşer, tekrar güvenli, başkası silinmez, yeniden kayıt temiz", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000001", "Gülbahar");
  const b = await oyuncu(env, anahtar, "300000000000000000002", "Mehmet");
  assert.equal(a.p.durum, 200);
  const aHesap = a.p.govde.hesapId as string;
  // Pano ilanı ve hesap engeli: silmeden sonra kalmamalı.
  await c("POST", "/v1/han/pano", { oturum: a.oturum, govde: { metin: "Gülbahar usta arıyor", tur: "is", istekNo: "pano-a-0001" } });
  await c("GET", "/v1/yerlesim", { oturum: a.oturum });
  await c("GET", "/v1/numara", { oturum: a.oturum });
  await c("GET", "/v1/yerlesim", { oturum: b.oturum });
  assert.ok(depoMetni(env).includes("Gülbahar"));
  assert.ok(depoMetni(env).includes(aHesap));

  // Onay metni olmadan ve istekNo olmadan silinmez.
  assert.equal((await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { istekNo: "sil-a-0001" } })).govde.hata, "silme_onay");
  assert.equal((await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI } })).govde.hata, "istekno_gecersiz");

  const sil = await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI, istekNo: "sil-a-0001" } });
  assert.equal(sil.durum, 200);
  assert.equal(sil.govde.silindi, true);
  // Aynı istekNo ile tekrar: aynı sonuç (yanıtı kaybolmuş istemci).
  const tekrar = await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI, istekNo: "sil-a-0001" } });
  assert.deepEqual(tekrar.govde, sil.govde);
  // Eski belirteç başka uçlarda düşmüştür.
  assert.equal((await c("GET", "/v1/profil", { oturum: a.oturum })).durum, 401);
  // Kişisel veri hiçbir DO'da kalmadı: ad, Google sub, hesap kimliği.
  const metin = depoMetni(env);
  const i = metin.indexOf("Gülbahar");
  assert.ok(i < 0, "ad kaldı: " + metin.slice(Math.max(0, i - 300), i + 60).replace(/\n/g, " | "));
  assert.ok(!metin.includes("300000000000000000001"), "sub kaldı");
  const j = metin.indexOf(aHesap);
  assert.ok(j < 0, "hesap kimliği kaldı: " + metin.slice(Math.max(0, j - 300), j + 80).replace(/\n/g, " | "));
  // Öteki oyuncu yerinde.
  assert.equal((await c("GET", "/v1/profil", { oturum: b.oturum })).govde.ad, "Mehmet");
  assert.ok(metin.includes("Mehmet"));
  // Nüfus düştü; ad yeniden alınabilir.
  const dunya = await c("GET", "/v1/dunya");
  const kz = (dunya.govde.beylikler as { yerlesimler: { id: string; nufus: number }[] }[]).flatMap((x) => x.yerlesimler).find((y) => y.id === "kizilca");
  assert.equal(kz?.nufus, 1);
  // Aynı Google hesabıyla yeniden giriş: temiz hesap, profil yok.
  const g = await c("POST", "/v1/giris", { govde: { idToken: a.token } });
  assert.equal(g.govde.profilVar, false);
  const yeni = await c("POST", "/v1/profil", { oturum: g.govde.oturum as string, govde: { ad: "Gülbahar", cinsiyet: "kadın", yerlesim: "kizilca", istekNo: "profil-yeni-01" } });
  assert.equal(yeni.durum, 200);
}));

test("hesap verisi dökümü: kendi verisi, dakikada bir", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000011", "Zeynep", { onay: KOSULLAR_SURUMU });
  const v = await c("GET", "/v1/hesap/veri", { oturum: a.oturum });
  assert.equal(v.durum, 200);
  assert.equal((v.govde.profil as { ad: string }).ad, "Zeynep");
  assert.equal((v.govde.onay as { kosulSurumu: number }).kosulSurumu, KOSULLAR_SURUMU);
  assert.equal(v.govde.hesap && (v.govde.hesap as { girisYontemi: string }).girisYontemi, "google");
  assert.equal((await c("GET", "/v1/hesap/veri", { oturum: a.oturum })).durum, 429);
}));

test("onay zorunlu: profil onaysız kurulamaz; yaş sorulmaz; ses herkese açık; yeniden onay", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const t = await jwtImzala(anahtar, googleYuku(Date.now(), { sub: "300000000000000000021", given_name: "Can" }));
  const oturum = (await c("POST", "/v1/giris", { govde: { idToken: t } })).govde.oturum as string;
  const temel = { ad: "Can", cinsiyet: "erkek", yerlesim: "kizilca" };
  assert.equal((await c("POST", "/v1/profil", { oturum, govde: { ...temel, istekNo: "p-can-0001" } })).govde.hata, "onay_gerekli");
  const p = await c("POST", "/v1/profil", { oturum, govde: { ...temel, istekNo: "p-can-0002", onay: KOSULLAR_SURUMU } });
  assert.equal(p.durum, 200, JSON.stringify(p.govde));
  assert.deepEqual(p.govde.onay, { surum: KOSULLAR_SURUMU, gecerli: true });
  // Ses: yaş kapısı yok (Realtime yapılandırılmışsa ses_yas/ses_beyan dönmez).
  const sesEnv = { ...env, REALTIME_APP_ID: "a".repeat(32), REALTIME_APP_TOKEN: "t".repeat(40) } as Env;
  const ses = await istemci(sesEnv)("POST", "/v1/han/masa/1/ses/oturum", { oturum, govde: {} });
  assert.ok(ses.govde.hata !== "ses_yas" && ses.govde.hata !== "ses_beyan", JSON.stringify(ses.govde));
  // Yeniden onay: istekNo zorunlu.
  assert.equal((await c("POST", "/v1/onay", { oturum, govde: { onay: KOSULLAR_SURUMU } })).govde.hata, "istekno_gecersiz");
  const o = await c("POST", "/v1/onay", { oturum, govde: { onay: KOSULLAR_SURUMU, istekNo: "onay-0001" } });
  assert.equal((o.govde.onay as { gecerli: boolean }).gecerli, true);
  // Döküm: doğum yılı yok.
  const v = await c("GET", "/v1/hesap/veri", { oturum });
  assert.deepEqual(Object.keys(v.govde.onay as object).sort(), ["kosulSurumu", "zaman"]);
}, { ONAY_ZORUNLU: "1" }));

test("web silme isteği → yönetim kuyruğu → kurucu uygular; IP sınırı; HTML sayfaları", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000031", "Leyla");
  const numara = (await c("GET", "/v1/numara", { oturum: a.oturum })).govde.numara as number;
  const sayfa = await c("GET", "/hesap-sil?dil=ar");
  assert.equal(sayfa.durum, 200);
  assert.ok(sayfa.metin.includes('dir="rtl"') && sayfa.metin.includes("حذف الحساب"));
  assert.ok((await c("GET", "/gizlilik")).metin.includes("<h1>Gizlilik Politikası"));
  assert.ok((await c("GET", "/kosullar")).metin.includes("Kullanım Koşulları"));
  const form = (ip: string, govde: string) => c("POST", "/hesap-sil/istek", { ham: govde, baslik: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip } });
  assert.equal((await form("198.51.100.9", "numara=12")).durum, 400);
  const ok = await form("198.51.100.9", `numara=${numara}&eposta=leyla%40ornek.com&dil=en`);
  assert.equal(ok.durum, 200);
  assert.ok(ok.metin.includes("Your request has been received"));
  await form("198.51.100.9", "eposta=b%40c.co");
  await form("198.51.100.9", "eposta=c%40c.co");
  assert.equal((await form("198.51.100.9", "eposta=d%40c.co")).durum, 429);

  // Kurucu anahtarıyla yönetim: isteği görür ve uygular.
  const kEnv = env as Env & { YONETIM_KURUCU_ANAHTARI?: string };
  kEnv.YONETIM_KURUCU_ANAHTARI = "k".repeat(40);
  const giris = await c("POST", "/yonetim/anahtar-giris", { govde: { anahtar: "k".repeat(40) }, baslik: { "cf-connecting-ip": "203.0.113.5" } });
  const yo = giris.govde.oturum as string;
  const liste = await c("GET", "/yonetim/silme-istekleri", { oturum: yo });
  const bekleyen = liste.govde.bekleyen as { id: number; numara?: number; eposta?: string }[];
  assert.equal(bekleyen.length, 3);
  assert.equal(bekleyen[0]!.eposta, "leyla@ornek.com");
  const uygula = await c("POST", "/yonetim/hesap-sil", { oturum: yo, govde: { istek: bekleyen[0]!.id, gerekce: "Web isteği e-postayla doğrulandı", istekNo: "ysil-0001" } });
  assert.equal(uygula.durum, 200, JSON.stringify(uygula.govde));
  assert.equal((await c("GET", "/v1/profil", { oturum: a.oturum })).durum, 401);
  assert.ok(!depoMetni(env).includes("Leyla"));
  assert.ok(!depoMetni(env).includes("leyla@ornek.com"), "kapanan istekte e-posta kaldı");
  const red = await c("POST", "/yonetim/hesap-sil", { oturum: yo, govde: { istek: bekleyen[1]!.id, reddet: true, gerekce: "Doğrulanamadı, yanıt gelmedi", istekNo: "ysil-0002" } });
  assert.equal(red.govde.durum, "reddedildi");
  // Moderatör varsayılan yetkileriyle silme isteklerini göremez (yetki "hesapSil" kişisel verilir).
}));

test("yarıda kalan silme: dünya ve yönetim adımı düşer, yeniden deneme aynı anon'u kullanır, kalıntı kalmaz", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000041", "Sümbül");
  assert.equal(a.p.durum, 200);
  const aHesap = a.p.govde.hesapId as string;
  await c("GET", "/v1/yerlesim", { oturum: a.oturum });
  await c("POST", "/v1/han/pano", { oturum: a.oturum, govde: { metin: "Sümbül ip satar", tur: "is", istekNo: "pano-s-0001" } });
  // Adımları düşürmek için ad alanlarını sar.
  const dus = { dunya: 0, yonetim: 0 };
  const sar = (ns: DurableObjectNamespace, anahtarAd: keyof typeof dus, kosul: (govde: string) => boolean) => {
    const asil = ns.get.bind(ns);
    ns.get = ((id: DurableObjectId) => {
      const s = asil(id);
      return { ...s, id, fetch: async (girdi: string | Request, init?: RequestInit) => {
        const r = typeof girdi === "string" ? new Request(girdi, init) : girdi;
        const govde = await r.text();
        if (dus[anahtarAd] > 0 && kosul(govde)) { dus[anahtarAd]--; throw new Error("düştü"); }
        return s.fetch(new Request(r.url, { method: r.method, headers: r.headers, body: govde }));
      } };
    }) as typeof ns.get;
  };
  let dunyaCagrisi = 0;
  sar(env.DUNYA, "dunya", (g) => g.includes('"hesapSil"') && ++dunyaCagrisi > 0);
  sar(env.YONETIM, "yonetim", (g) => g.includes("hesapSilindi"));
  const hesapOrnegi = () => (env.HESAP as unknown as { ornekler: Map<string, { depolama: { veri: Map<string, unknown> } }> }).ornekler.get(aHesap)!.depolama.veri;
  const sil = (no: string) => c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI, istekNo: no } });

  dus.dunya = 1;
  const s1 = await sil("sil-s-0001");
  assert.equal(s1.govde.hata, "sunucu_hatasi");
  assert.ok(dunyaCagrisi > 0, "dünya adımı denendi");
  const surec = hesapOrnegi().get("silmeSuruyor") as { anon: string; adlar: Record<string, Record<string, string>> };
  assert.ok(surec?.anon.startsWith("silinmis:"), "süreç kaydı yazıldı");
  assert.ok(Object.keys(surec.adlar.kizilca ?? {}).length > 0, "ilk denemenin adları saklandı");
  // Oturum hâlâ geçerli (yerel silme olmadı).
  assert.equal((await c("GET", "/v1/profil", { oturum: a.oturum })).durum, 200);

  dus.yonetim = 1;
  const s2 = await sil("sil-s-0002");
  assert.equal(s2.govde.hata, "sunucu_hatasi");
  assert.equal((hesapOrnegi().get("silmeSuruyor") as { anon: string }).anon, surec.anon, "ikinci deneme aynı anon");

  const s3 = await sil("sil-s-0003");
  assert.equal(s3.govde.silindi, true, JSON.stringify(s3.govde));
  assert.equal(hesapOrnegi().get("silmeSuruyor"), undefined, "süreç kaydı kalktı");
  const metin = depoMetni(env);
  assert.ok(!metin.includes("Sümbül"), "ad kaldı");
  assert.ok(!metin.includes(aHesap), "hesap kimliği kaldı");
  assert.ok(!metin.includes("300000000000000000041"), "sub kaldı");
  // Bütün DO'larda tek bir anon kimliği var: ilk denemeninki.
  const anonlar = new Set(metin.match(/silinmis:[0-9a-f]{24}/g) ?? []);
  assert.deepEqual([...anonlar], [surec.anon]);
}));

test("silmede açık masa soketi 4006 ile kapanır; masa kanıt ve engel kayıtları temizlenir", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const araclar = (env as unknown as { _araclar?: unknown })._araclar as ReturnType<typeof sahteAraclar>;
  const a = await oyuncu(env, anahtar, "300000000000000000051", "Nilüfer");
  const b = await oyuncu(env, anahtar, "300000000000000000052", "Kerem");
  const aHesap = a.p.govde.hesapId as string;
  const aYer = (await c("GET", "/v1/yerlesim", { oturum: a.oturum })).govde.ben as { id: string };
  await c("GET", "/v1/yerlesim", { oturum: b.oturum });
  const bagla = async (oturum: string) => {
    const once = araclar.sunucular.length;
    const r = await c("GET", "/v1/han/masa/1/baglan", { oturum, baslik: { upgrade: "websocket" } });
    assert.ok(araclar.sunucular.length > once, JSON.stringify(r.govde));
    return araclar.sunucular.at(-1)!;
  };
  const sa = await bagla(a.oturum);
  const sb = await bagla(b.oturum);
  // Kerem Nilüfer'i engeller (masaya bildirilir, masa deposunda engel listesine girer).
  const eng = await c("POST", "/v1/engelle", { oturum: b.oturum, govde: { hedef: aYer.id, istekNo: "eng-k-0001" } });
  assert.equal(eng.durum, 200, JSON.stringify(eng.govde));
  const masaNs = env.MASA as unknown as { ornekler: Map<string, { ornek: { webSocketMessage(ws: unknown, m: string): Promise<void> }; depolama: { veri: Map<string, unknown> } }> };
  const [masa] = [...masaNs.ornekler.values()];
  const oncesi = [...masa!.depolama.veri].map(([k, v]) => k + JSON.stringify(v)).join("\n");
  assert.ok(oncesi.includes(aHesap), "engel listesi masa deposunda");
  // Nilüfer masada konuşur (şikâyet kanıtı halkasına girer).
  await masa!.ornek.webSocketMessage(sa, JSON.stringify({ t: "yaz", metin: "Merhaba, ben Nilüfer" }));
  const sil = await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI, istekNo: "sil-n-0001" } });
  assert.equal(sil.govde.silindi, true, JSON.stringify(sil.govde));
  assert.deepEqual(sa.kapanis, [4006, "hesap_silindi"]);
  assert.equal(sb.kapanis, null, "öteki oyuncunun soketi açık");
  const masaMetni = [...masa!.depolama.veri].map(([k, v]) => k + JSON.stringify(v)).join("\n");
  assert.ok(!masaMetni.includes(aHesap), "masa deposunda hesap kimliği kaldı: " + masaMetni.slice(0, 300));
  assert.ok(!masaMetni.includes(`eg:${aHesap}`));
}));

test("Güvenlik D1: her yerden çık açık masa soketini 4007 ile kapatır; öteki oyuncununki açık kalır", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const araclar = (env as unknown as { _araclar?: unknown })._araclar as ReturnType<typeof sahteAraclar>;
  const a = await oyuncu(env, anahtar, "300000000000000000071", "Defne");
  const b = await oyuncu(env, anahtar, "300000000000000000072", "Murat");
  await c("GET", "/v1/yerlesim", { oturum: a.oturum });
  await c("GET", "/v1/yerlesim", { oturum: b.oturum });
  const bagla = async (oturum: string) => {
    const once = araclar.sunucular.length;
    const r = await c("GET", "/v1/han/masa/1/baglan", { oturum, baslik: { upgrade: "websocket" } });
    assert.ok(araclar.sunucular.length > once, JSON.stringify(r.govde));
    return araclar.sunucular.at(-1)!;
  };
  const sa = await bagla(a.oturum);
  const sb = await bagla(b.oturum);
  const r = await c("POST", "/v1/oturumlar/kapat", { oturum: a.oturum });
  assert.equal(r.durum, 200, JSON.stringify(r.govde));
  assert.deepEqual(sa.kapanis, [4007, "oturum_kapandi"]);
  assert.equal(sb.kapanis, null);
  assert.equal((await c("GET", "/v1/han/masa/1/baglan", { oturum: a.oturum, baslik: { upgrade: "websocket" } })).durum, 401, "eski belirteçle yeniden bağlanılamaz");
}));

test("silme taraması sayfalı: yönetim ve levha işi alarmla sürer, sonunda kimlik kalmaz", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000061", "Lale");
  const aHesap = a.p.govde.hesapId as string;
  await c("GET", "/v1/yerlesim", { oturum: a.oturum });
  type Ns = { ornekler: Map<string, { ornek: { alarm(): Promise<void> }; depolama: { veri: Map<string, unknown>; alarmAni: number | null } }> };
  const tek = (ns: unknown) => [...(ns as Ns).ornekler.values()][0]!;
  // Yönetim ve dünya depolarına hesabı anan çok sayıda kayıt (tarama birden çok adım sürsün).
  await c("GET", "/v1/duyurular", { oturum: a.oturum });
  const yon = tek(env.YONETIM);
  for (let i = 0; i < 9; i++) yon.depolama.veri.set(`deneme:${i}`, { kim: aHesap, not: `x ${aHesap} y` });
  await c("GET", "/v1/dunya");
  const dun = tek(env.DUNYA);
  for (let i = 0; i < 7; i++) dun.depolama.veri.set(`levha:deneme:h${i}`, { l: [{ hesap: aHesap, ad: "Lale" }, { hesap: "baska", ad: "B" }] });
  const eski = { ...SILME_TARAMA };
  Object.assign(SILME_TARAMA, { sayfa: 2, adim: 1 });
  try {
    const sil = await c("POST", "/v1/hesap/sil", { oturum: a.oturum, govde: { onay: SILME_ONAY_METNI, istekNo: "sil-l-0001" } });
    assert.equal(sil.govde.silindi, true, JSON.stringify(sil.govde));
    // Silme beklemedi: iş kaydı ve alarm kuruldu.
    assert.ok([...yon.depolama.veri.keys()].some((k) => k.startsWith(SILME_TARAMA_ONEK)), "yönetim iş kaydı");
    assert.ok([...dun.depolama.veri.keys()].some((k) => k.startsWith(SILME_TARAMA_ONEK)), "dünya iş kaydı");
    assert.notEqual(yon.depolama.alarmAni, null);
    for (let i = 0; i < 200 && [...yon.depolama.veri.keys(), ...dun.depolama.veri.keys()].some((k) => k.startsWith(SILME_TARAMA_ONEK)); i++) {
      await yon.ornek.alarm();
      await dun.ornek.alarm();
    }
  } finally {
    Object.assign(SILME_TARAMA, eski);
  }
  const metin = depoMetni(env);
  assert.ok(!metin.includes(aHesap), "hesap kimliği kaldı");
  assert.ok(!metin.includes(SILME_TARAMA_ONEK), "iş kaydı kaldı");
  assert.equal((dun.depolama.veri.get("levha:deneme:h3") as { l: unknown[] }).l.length, 1, "öteki satır korunur");
}));

test("web silme Google ile: GIS sayfası, CSRF, bilet yalnız onay ucunda, onaysız silinmez, onayla hemen silinir", () => ile(async (env, anahtar) => {
  const c = istemci(env);
  const a = await oyuncu(env, anahtar, "300000000000000000071", "Yasemin");
  assert.equal(a.p.durum, 200);
  const sayfa = await c("GET", "/hesap-sil?dil=tr");
  assert.ok(sayfa.metin.includes('id="g_id_onload"') && sayfa.metin.includes(`data-client_id="${ISTEMCI}"`));
  assert.ok(sayfa.metin.includes('data-login_uri="https://k.test/hesap-sil/google"'));
  const csp = (await isleyici.fetch(new Request("https://k.test/hesap-sil"), env)).headers.get("content-security-policy") ?? "";
  assert.ok(csp.includes("script-src https://accounts.google.com/gsi/client") && csp.includes("frame-src https://accounts.google.com/gsi/"), csp);
  assert.ok(!csp.includes("'unsafe-eval'") && !csp.includes("script-src 'self'"));
  // Gizlilik sayfasında GIS yok (sıkı CSP).
  assert.ok(!((await isleyici.fetch(new Request("https://k.test/gizlilik"), env)).headers.get("content-security-policy") ?? "").includes("accounts.google.com"));

  const gonder = (yol: string, govde: string, cerez?: string) =>
    c("POST", yol, { ham: govde, baslik: { "content-type": "application/x-www-form-urlencoded", ...(cerez ? { cookie: cerez } : {}) } });
  const kimlik = await jwtImzala(anahtar, googleYuku(Date.now(), { sub: "300000000000000000071" }));
  // CSRF: çerez yok ya da uyuşmuyor → 400, bilet yok.
  assert.equal((await gonder("/hesap-sil/google", `credential=${kimlik}&g_csrf_token=abc`)).durum, 400);
  assert.equal((await gonder("/hesap-sil/google", `credential=${kimlik}&g_csrf_token=abc`, "g_csrf_token=xyz")).durum, 400);
  // Sahte belirteç → 400.
  assert.equal((await gonder("/hesap-sil/google", `credential=a.b.c&g_csrf_token=abc`, "g_csrf_token=abc")).durum, 400);
  // Hesabı olmayan Google hesabı → 404.
  const yabanci = await jwtImzala(anahtar, googleYuku(Date.now(), { sub: "300000000000000009999" }));
  assert.equal((await gonder("/hesap-sil/google", `credential=${yabanci}&g_csrf_token=abc`, "g_csrf_token=abc")).durum, 404);

  const onay = await gonder("/hesap-sil/google", `credential=${kimlik}&g_csrf_token=abc&dil=tr`, "x=1; g_csrf_token=abc");
  assert.equal(onay.durum, 200, onay.metin.slice(0, 300));
  assert.ok(onay.metin.includes("Yasemin"), "onay sayfası hesabı adıyla gösterir");
  const bilet = /name="bilet" value="([^"]+)"/.exec(onay.metin)?.[1];
  assert.ok(bilet);
  // Bilet oyuncu API'sinde geçmez.
  assert.equal((await c("GET", "/v1/profil", { oturum: bilet })).durum, 401);
  // Onay kutusu olmadan silinmez.
  assert.equal((await gonder("/hesap-sil/google/onay", `bilet=${bilet}&dil=tr`)).durum, 400);
  assert.equal((await c("GET", "/v1/profil", { oturum: a.oturum })).durum, 200);
  // Bozuk bilet → 400.
  assert.equal((await gonder("/hesap-sil/google/onay", `bilet=${bilet}x&onay=1`)).durum, 400);
  const sil = await gonder("/hesap-sil/google/onay", `bilet=${bilet}&onay=1&dil=tr`);
  assert.equal(sil.durum, 200, sil.metin.slice(0, 300));
  assert.ok(sil.metin.includes("Hesabın silindi"));
  // Aynı form tekrar gönderilirse aynı sonuç (istekNo biletten).
  assert.equal((await gonder("/hesap-sil/google/onay", `bilet=${bilet}&onay=1&dil=tr`)).durum, 200);
  assert.equal((await c("GET", "/v1/profil", { oturum: a.oturum })).durum, 401);
  const metin = depoMetni(env);
  assert.ok(!metin.includes("Yasemin") && !metin.includes("300000000000000000071"));
}, { HESAP_SIL_GOOGLE_CLIENT_ID: ISTEMCI }));

test("web silme isteği: Google kimliği yokken GIS yok; numara-yalnız istek 'doğrulanamaz'; IP kovası depoda kalıcı; gövde sınırı", () => ile(async (env) => {
  const c = istemci(env);
  const sayfa = await c("GET", "/hesap-sil");
  assert.ok(!sayfa.metin.includes("g_id_onload"));
  assert.equal((await c("POST", "/hesap-sil/google", { ham: "credential=x", baslik: { "content-type": "application/x-www-form-urlencoded" } })).durum, 503);
  const form = (ip: string, govde: string, b: Record<string, string> = {}) => c("POST", "/hesap-sil/istek", { ham: govde, baslik: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip, ...b } });
  assert.equal((await form("198.51.100.20", "numara=12345678")).durum, 200);
  assert.equal((await form("198.51.100.20", "numara=12345679&eposta=a%40b.co")).durum, 200);
  // DO uykudan uyandı (yeni örnek, aynı depo): IP kovası sıfırlanmaz.
  const ns = env.YONETIM as unknown as { ornekler: Map<string, { ornek: unknown }> };
  for (const k of ns.ornekler.values()) k.ornek = new YonetimDO({ storage: (k as unknown as { depolama: DurableObjectStorage }).depolama } as DurableObjectState, env);
  assert.equal((await form("198.51.100.20", "numara=12345680")).durum, 200);
  assert.equal((await form("198.51.100.20", "numara=12345681")).durum, 429, "üçüncüden sonra (yeni örnekte de) sınır");
  // Ham IP depoda yok.
  assert.ok(!depoMetni(env).includes("198.51.100.20"));
  // Gövde sınırı: content-length büyük → 400; akış sınırı.
  assert.equal((await form("198.51.100.21", "numara=1", { "content-length": "999999" })).durum, 400);
  assert.equal((await form("198.51.100.22", "aciklama=" + "a".repeat(5000) + "&numara=12345682")).durum, 400);

  const kEnv = env as Env & { YONETIM_KURUCU_ANAHTARI?: string };
  kEnv.YONETIM_KURUCU_ANAHTARI = "k".repeat(40);
  const yo = (await c("POST", "/yonetim/anahtar-giris", { govde: { anahtar: "k".repeat(40) }, baslik: { "cf-connecting-ip": "203.0.113.6" } })).govde.oturum as string;
  const bekleyen = (await c("GET", "/yonetim/silme-istekleri", { oturum: yo })).govde.bekleyen as { numara: number; dogrulanamaz?: boolean }[];
  assert.equal(bekleyen.find((k) => k.numara === 12345678)?.dogrulanamaz, true);
  assert.equal(bekleyen.find((k) => k.numara === 12345679)?.dogrulanamaz, undefined, "e-postalı istek iletişimle doğrulanabilir");
}));
