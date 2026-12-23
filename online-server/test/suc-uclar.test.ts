// Uçtan uca suç ve asayiş (Worker → HesapDO → YerlesimDO → depo): GET/POST /v1/yeralti, istekNo tekrarı ve eşzamanlı
// istek, iki evrenli gizlilik karşılaştırması (faili A ya da B olan iki dünyada C'nin gördüğü HER uç birebir aynı),
// gelen kutusu daveti, engel, yeniden başlatmada kalıcılık, hesap silme.
import test from "node:test";
import assert from "node:assert/strict";
import isleyici, { BolgeDO, DunyaDO, HesapDO, IsletmeDO, SultanlikDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import { SILME_ONAY_METNI } from "../src/hesap/silme.ts";
import type { Env } from "../src/tipler.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks } from "./yardimci.ts";

type Nesne = Record<string, any>;
const GUN = 24 * 60 * 60 * 1000;
const BAS = Date.UTC(2026, 10, 1, 9, 30);

// İmza anahtarı ortak: sunucu Google anahtarlarını süreç boyunca önbellekte tutar.
const ANAHTAR = rsaAnahtari("kid-1");

async function dunya<T>(isle: (d: Awaited<ReturnType<typeof kur>>) => Promise<T>): Promise<T> {
  const eski = { fetch: globalThis.fetch, now: Date.now };
  const anahtar = await ANAHTAR;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  try {
    return await isle(await kur(anahtar));
  } finally {
    globalThis.fetch = eski.fetch;
    Date.now = eski.now;
  }
}

async function kur(anahtar: Awaited<ReturnType<typeof rsaAnahtari>>) {
  let saat = BAS;
  Date.now = () => saat;
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as Env;
  env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env));
  env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  const yerlesimler = sahteAdAlani((ctx) => new YerlesimDO(ctx, env, () => saat));
  env.YERLESIM = yerlesimler;
  env.YONETIM = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  env.ISLETME = sahteAdAlani((ctx) => new IsletmeDO(ctx, env, () => saat));
  env.BOLGE = sahteAdAlani((ctx) => new BolgeDO(ctx, env, () => saat));
  env.SULTANLIK = sahteAdAlani((ctx) => new SultanlikDO(ctx, env, () => saat));
  const cagir = async (yontem: string, yol: string, oturum: string, govde?: unknown) => {
    saat += 2100; // hız sınırı
    const y = await isleyici.fetch(new Request(`https://kronikler-online.test${yol}`, { method: yontem, headers: oturum ? { authorization: `Bearer ${oturum}` } : {}, body: govde === undefined ? null : JSON.stringify(govde) }), env);
    return { durum: y.status, govde: (await y.json()) as Nesne };
  };
  const giris = async (sub: string, ad: string, yerlesim = "develi") => {
    const oturum = (await cagir("POST", "/v1/giris", "", { idToken: await jwtImzala(anahtar, googleYuku(saat, { sub })) })).govde.oturum as string;
    const p = await cagir("POST", "/v1/profil", oturum, { ad, cinsiyet: "kadın", yerlesim, istekNo: `profil-${sub}` });
    assert.equal(p.durum, 200, JSON.stringify(p.govde));
    return { oturum, id: (await cagir("GET", "/v1/yerlesim", oturum)).govde.ben.id as string };
  };
  let no = 0;
  const yaz = (kim: { oturum: string }, govde: Nesne, istekNo = `suc-${String(++no).padStart(5, "0")}`, yol = "/v1/yeralti") => cagir("POST", yol, kim.oturum, { ...govde, istekNo });
  const oku = async (kim: { oturum: string }, yol = "/v1/yeralti?dil=tr") => (await cagir("GET", yol, kim.oturum)).govde;
  const ilerle = async (ms: number) => {
    saat += ms;
    const { ornek } = [...yerlesimler.ornekler.values()][0]!;
    for (let i = 0; i < 8; i++) await ornek.alarm();
  };
  return { cagir, giris, yaz, oku, ilerle, yerlesimler, env, saat: () => saat };
}

test("uçtan uca: kapı, iş, tekrar, eşzamanlı istek, tavan; hata gövdesi yalın", () => dunya(async ({ giris, yaz, oku, ilerle, cagir }) => {
  const a = await giris("sub-a", "Ayşe");
  assert.equal((await cagir("GET", "/v1/yeralti", "")).durum, 401);
  assert.equal((await cagir("PUT", "/v1/yeralti", a.oturum, {})).durum, 405);
  assert.equal((await oku(a)).gece.engel, "yas_kapisi");
  assert.equal((await yaz(a, { islem: "isle", is: "kese", plan: "zor" })).govde.hata, "yas_kapisi");
  await ilerle(25 * GUN);
  const g0 = await oku(a);
  assert.equal(g0.gece.engel, null);
  assert.equal(g0.gece.kalan, 2);
  const p0 = (await oku(a, "/v1/yerlesim")).ben;
  const is = { islem: "isle", is: "kese", plan: "hileli" };
  // Aynı istekNo aynı anda beş kez: tek iş, tek ganimet, aynı yanıt.
  const l = await Promise.all(Array.from({ length: 5 }, () => yaz(a, is, "ayni-istek-1")));
  for (const x of l) assert.deepEqual(x, l[0]);
  assert.equal(l[0]!.durum, 200, JSON.stringify(l[0]!.govde));
  const g1 = await oku(a);
  assert.equal(g1.gece.kalan, 1);
  assert.equal(g1.gece.dosyalar.length, 1);
  assert.equal(l[0]!.govde.para - p0.para, l[0]!.govde.sonuc.ganimet?.akce ?? 0);
  // Farklı istekNo ile yarış: tavanı aşan reddedilir.
  const y = await Promise.all(Array.from({ length: 4 }, () => yaz(a, is)));
  assert.equal(y.filter((x) => x.durum === 200).length, 1);
  assert.ok(y.filter((x) => x.durum !== 200).every((x) => x.govde.hata === "suc_kota"));
  // Eşzamanlı iki düğüm: tek puan, tek düğüm.
  const once = (await oku(a)).gece.agac;
  if (once.puan === 1) {
    const d = await Promise.all([yaz(a, { islem: "dugum", dugum: "hafifAdim" }), yaz(a, { islem: "dugum", dugum: "gozdagi" })]);
    assert.deepEqual(d.map((x) => x.durum).sort(), [200, 409]);
    const agac = (await oku(a)).gece.agac;
    assert.equal(agac.puan, 0);
    assert.equal(agac.dallar.flatMap((x: Nesne) => x.dugumler).filter((x: Nesne) => x.hal === "alindi").length, 1);
  }
  // Teslim: iki eşzamanlı istek, tek ceza.
  const dosya = (await oku(a)).gece.dosyalar[0].id;
  const t = await Promise.all([yaz(a, { islem: "teslim", dosya }), yaz(a, { islem: "teslim", dosya })]);
  assert.deepEqual(t.map((x) => x.durum).sort(), [200, 404]);
  assert.equal((await oku(a)).sicil.hukum, 1);
  assert.equal((await oku(a)).asayis.engel, "suc_sicil");
}));

/** Hesap açılışında rastgele verilen (suçla ilgisiz) numara/kimlikler iki dünyada farklıdır: ilk görülüş sırasıyla adlandırılır. */
function rastgeleAyikla(cikti: [string, unknown][]): [string, unknown][] {
  const ad = new Map<string, string>();
  const isim = (tur: string, v: unknown) => {
    const a = `${tur}:${String(v)}`;
    if (!ad.has(a)) ad.set(a, `${tur}#${ad.size}`);
    return ad.get(a)!;
  };
  return cikti.map(([k, v]) => [k, JSON.parse(JSON.stringify(v), (alan, d) => ((alan === "numara" || alan === "hesapId") && d ? isim(alan, d) : d))]);
}

/** C'nin okuyabildiği bütün uçlar. */
const uclar = (a: string, b: string) => [
  "/v1/yeralti?dil=tr", "/v1/yerlesim", "/v1/olaylar", "/v1/sakinler", `/v1/oyuncu/${a}`, `/v1/oyuncu/${b}`, "/v1/gelen", "/v1/topluluk", "/v1/kronik", "/v1/hanedan", "/v1/pazar",
  "/v1/hizmet", "/v1/ismarlama", "/v1/levha", "/v1/defter", "/v1/ucgen", "/v1/donus", "/v1/siyaset", "/v1/goc", "/v1/mulk", "/v1/kervan", "/v1/beceri", "/v1/profil", "/v1/barinma", "/v1/lonca", "/v1/siparisler", "/v1/onay", "/v1/oyuncu-ara?q=Ay", "/v1/han", "/v1/dukkanlar", "/v1/debdebe", "/v1/hesap/veri",
];

/** A'nın ve B'nin işinin aynı kaderi (başarı, ganimet, delil) gördüğü iki kurulum: biri başarılı, biri boşa çıkan. */
const DUZENLER: Duzen[] = [{ yer: "akyazi", is: "kese", plan: "zor", gun: 25.5 }, { yer: "konuralp", is: "ambar", plan: "hileli", gun: 26.5 }];
type Duzen = { yer: string; is: string; plan: string; gun: number };
/** İşi `kim`in yaptığı dünya; `imza` faile bağlı alanları ayıklanmış iç dosyadır (iki dünya ancak aynı imzada kıyaslanır). */
async function sucluDunya(d: Awaited<ReturnType<typeof kur>>, kim: "a" | "b", x: Duzen) {
  const [a, b, c] = [await d.giris("sub-a", "Ayşe", x.yer), await d.giris("sub-b", "Beyza", x.yer), await d.giris("sub-c", "Ceren", x.yer)];
  await d.ilerle(x.gun * GUN);
  const fail = kim === "a" ? a : b;
  const y = await d.yaz(fail, { islem: "isle", is: x.is, plan: x.plan });
  assert.equal(y.durum, 200, JSON.stringify(y.govde));
  const su = [...[...d.yerlesimler.ornekler.values()][0]!.depolama.veri.values()].find((v): v is Nesne => !!v && typeof v === "object" && Array.isArray((v as Nesne).or) && Array.isArray((v as Nesne).d))!;
  const { f, py, ...ic } = (su.d as Nesne[]).find((x) => `sd${x.i}` === y.govde.sonuc.dosya)!;
  assert.deepEqual(f, [fail.id]);
  return { a, b, c, fail, imza: JSON.stringify([ic, Object.values(py)]), dosya: y.govde.sonuc.dosya as string, basarili: y.govde.sonuc.tur === "oldu" };
}

test("gizlilik: faili A ya da B olan iki dünyada C'ye dönen her uç, her hata ve her haber birebir aynıdır", async () => {
  const kosul = (kim: "a" | "b", duzen: Duzen) => dunya(async (d) => {
    const { yaz, oku, ilerle, cagir } = d;
    const { a, b, c, fail, imza, dosya } = await sucluDunya(d, kim, duzen);
    const cikti: [string, unknown][] = [];
    const bak = async (ad: string) => {
      for (const u of uclar(a.id, b.id)) cikti.push([`${ad} ${u}`, await cagir("GET", u, c.oturum)]);
    };
    const dene = async (ad: string) => {
      for (const iz of ["saat", "tanik"]) cikti.push([ad, await yaz(c, { islem: "izSur", dosya, iz })]);
      for (const islem of ["teslim", "itiraf", "yerineKoy", "izSil", "gozdagi", "siyril"]) cikti.push([`${ad} ${islem}`, await yaz(c, { islem, dosya, iz: "saat" })]);
    };
    await bak("aynı ay");
    await dene("fark edilmemiş");
    await ilerle(GUN / 2);
    await bak("duyuldu");
    assert.ok((await oku(c)).asayis.dosyalar.some((x: Nesne) => x.id === dosya));
    await dene("açık");
    assert.equal((await yaz(fail, { islem: "izSil", dosya, iz: "tanik" })).durum, 200);
    await bak("iz silindi");
    await ilerle(GUN / 2);
    await bak("ertesi ay");
    await dene("ertesi ay");
    return { cikti: rastgeleAyikla(cikti), imza };
  });
  for (const duzen of DUZENLER) {
    const x = await kosul("a", duzen);
    const y = await kosul("b", duzen);
    assert.equal(x.imza, y.imza, "iki dünya aynı kaderde olmalı (DUZENLER)");
    const okunan = x.cikti.filter(([, v]) => (v as Nesne).durum === 200).length;
    assert.ok(okunan > 60, `${okunan} okunan uç`);
    for (const [i, [ad, v]] of x.cikti.entries()) assert.deepEqual(y.cikti[i]![1], v, ad);
    // Ağaç, puan ve sicil bilgisi yeraltı ucundan başka hiçbir yerde anılmaz.
    for (const [ad, v] of x.cikti) if (!ad.includes("yeralti")) assert.doesNotMatch(JSON.stringify(v), /hafifAdim|gozKulak|"agac"|ilkAmbar|ilkKese|"sg"|"sc":/, ad);
  }
});

test("ortaklık uçtan uca: davet gelen kutusunda, kabul, ortak iş; engelleme bekleyeni düşürür; kayıt yeniden başlatmada durur", () => dunya(async ({ giris, yaz, oku, ilerle, yerlesimler, env, saat }) => {
  const a = await giris("sub-a", "Ayşe");
  const b = await giris("sub-b", "Beyza");
  await ilerle(25 * GUN);
  assert.equal("ortaklik" in (await oku(b, "/v1/gelen")), false);
  const d = await yaz(a, { islem: "davet", hedef: b.id, plan: "hileli" });
  assert.equal(d.durum, 200, JSON.stringify(d.govde));
  const gelen = await oku(b, "/v1/gelen");
  assert.deepEqual(gelen.ortaklik.map((x: Nesne) => [x.id, x.kisi.id]), [[d.govde.ortaklik, a.id]]);
  assert.equal((await yaz(b, { islem: "kabul", ortaklik: d.govde.ortaklik })).durum, 200);
  const o = (await oku(a)).gece.ortaklik[0];
  assert.equal(o.durum, "kabul");
  assert.ok(o.sans.toplam >= 10);
  const is = await yaz(a, { islem: "isle", ortaklik: d.govde.ortaklik });
  assert.equal(is.durum, 200, JSON.stringify(is.govde));
  const bOnce = await oku(b);
  assert.equal(bOnce.gece.dosyalar[0].ortak.id, a.id);
  assert.equal(bOnce.gece.kalan, 1);
  // Yeni örnek aynı depodan okur.
  const [ad, ilk] = [...yerlesimler.ornekler.entries()][0]!;
  ilk.ornek = new YerlesimDO({ id: { toString: () => ad, equals: () => false }, storage: ilk.depolama } as never, env, saat);
  assert.deepEqual(await oku(b), bOnce);
  const iki = await yaz(b, { islem: "davet", hedef: a.id, plan: "zor" });
  assert.equal(iki.durum, 200, JSON.stringify(iki.govde));
  assert.equal((await yaz(a, { hedef: b.id }, undefined, "/v1/engelle")).durum, 200);
  assert.deepEqual((await oku(b)).gece.ortaklik, []);
  assert.equal((await yaz(b, { islem: "davet", hedef: a.id, plan: "zor" })).govde.hata, "engelli");
}));

test("hesap silme: dosya ve ortaklık kapanır, ağaç ve sicil silinir; kalan ortak tek başına karar verir", () => dunya(async ({ giris, yaz, oku, ilerle, cagir }) => {
  const a = await giris("sub-a", "Ayşe");
  const b = await giris("sub-b", "Beyza");
  await ilerle(25 * GUN);
  const d = await yaz(a, { islem: "davet", hedef: b.id, plan: "hileli" });
  await yaz(b, { islem: "kabul", ortaklik: d.govde.ortaklik });
  assert.equal((await yaz(a, { islem: "isle", ortaklik: d.govde.ortaklik })).durum, 200);
  assert.equal((await oku(b)).gece.dosyalar[0].kararlar.some((x: Nesne) => x.id === "teslim"), false);
  const s = await cagir("POST", "/v1/hesap/sil", a.oturum, { onay: SILME_ONAY_METNI, istekNo: "sil-0001" });
  assert.equal(s.durum, 200, JSON.stringify(s));
  const g = await oku(b);
  assert.equal(g.gece.dosyalar[0].ortak, null);
  assert.ok(g.gece.dosyalar[0].kararlar.some((x: Nesne) => x.id === "teslim"));
  assert.equal(JSON.stringify(g).includes("Ayşe"), false);
}));
