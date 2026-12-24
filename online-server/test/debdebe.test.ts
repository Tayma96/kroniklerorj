// Debdebe (Faz 11 + 15): katalog, cosmetic ayrımı (oyun modülleri içe aktaramaz), satın alma idempotentliği ve iadesi,
// kuşanma, Debdebe armağanı + teveccüh + rozet, süre kısaltma bağlantısı, Sezon Defteri, levha ve Y3 iade uçları.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import isleyici, { DunyaDO, HesapDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import type { Env } from "../src/tipler.ts";
import { bosCosmetic, iadeUygula, kisaltmaHarcamaEkle, kusan, satinAlimUygula, gorunenler, satinAlinabilir } from "../src/debdebe/cosmetic.ts";
import { KATALOG, KISALTMA_AYARI, katalogGorunumu, urunPuani, seviyeAdi, type UrunId } from "../src/debdebe/katalog.ts";
import { makbuzDenetle } from "../src/debdebe/makbuz.ts";
import { denePaketi } from "../src/debdebe/dene.ts";
import { sezonIlerle, sezonGorunumu, sezonKaydi, SEZON_GUNLUK_TAVAN, SEZON_ODULLERI } from "../src/debdebe/sezon.ts";
import { beceriHizlandir, beceriIptal, beceriKisaltmaGeri } from "../src/yerlesim/beceri.ts";
import type { Karakter } from "../src/yerlesim/tipler.ts";
import { bellekDepo, type Depo } from "../src/depo.ts";
import { DEBDEBE_ONAY, iadeIsle, ONAY_ILK_ARA, ONAY_SURE, onaylariIsle, plakaCerçevesi, satinAl, type DebdebeBaglami } from "../src/debdebe/hesap.ts";
import { takmaKimlik } from "../src/takma.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks } from "./yardimci.ts";
import { makbuz, sahteDogrulayici } from "./debdebe-yardimci.ts";

const T0 = Date.UTC(2026, 10, 10, 12);
const b = (islem: string, urun: UrunId, ek: Record<string, unknown> = {}) => ({ magaza: "google" as const, islemKimligi: islem, urunKimligi: `debdebe_${urun}`, durum: "odendi" as const, zaman: T0, ...ek });

const ortakAnahtar = rsaAnahtari("kid-debdebe");

test("katalog: satılık her ürünün kademesi var, paralı kutu yok, puan kademeden", () => {
  for (const [id, u] of Object.entries(KATALOG)) {
    if ("ayanOzel" in u || "sezonOdulu" in u) assert.equal("kademe" in u, false, id);
    else assert.ok("kademe" in u, id);
    assert.notEqual(u.tur as string, "kutu");
  }
  assert.equal(urunPuani("cerceve_oymali"), 199);
  assert.equal(seviyeAdi(0), null);
  assert.equal(seviyeAdi(199), "bakir");
});

test("cosmetic: oyun hesaplayan modüller src/debdebe içe aktarmaz ve cosmetic alanını okumaz", () => {
  const kok = new URL("../src/", import.meta.url).pathname;
  const dosyalar: string[] = [];
  const gez = (d: string) => {
    for (const a of readdirSync(d)) {
      const y = join(d, a);
      if (statSync(y).isDirectory()) gez(y);
      else if (y.endsWith(".ts")) dosyalar.push(y);
    }
  };
  for (const d of ["yerlesim", "han", "icerik"]) gez(join(kok, d));
  dosyalar.push(join(kok, "mantik.ts"), join(kok, "yerlesim-do.ts"), join(kok, "masa-do.ts"));
  assert.ok(dosyalar.length > 50);
  for (const f of dosyalar) {
    const kod = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(kod, /from\s+["'][^"']*debdebe\//, f);
    assert.doesNotMatch(kod, /["'`]cosmetic["'`]|\.cosmetic\b|\bCOSMETIC\b/, f);
  }
});

test("satın alma: aynı işlem kimliği bir kez verir; iade geri alır; kuşanma sahiplik ister", () => {
  const c = bosCosmetic();
  assert.equal(satinAlimUygula(c, "cerceve_oymali", b("google:1", "cerceve_oymali"), T0).ok, true);
  const t = satinAlimUygula(c, "cerceve_oymali", b("google:1", "cerceve_oymali"), T0);
  assert.equal(t.ok && t.deger.tekrar, true);
  assert.equal(c.p, 199, "puan bir kez");
  assert.deepEqual(kusan(c, "cerceve", "cerceve_yaldizli", 0, T0), { ok: false, hata: "sahip_degil" });
  assert.deepEqual(kusan(c, "balon", "cerceve_oymali", 0, T0), { ok: false, hata: "yuva_gecersiz" });
  assert.deepEqual(kusan(c, "muhur", null, 1, T0), { ok: false, hata: "yuva_kapali" }, "ikinci mühür yuvası Ayan ister");
  assert.equal(kusan(c, "cerceve", "cerceve_oymali", 0, T0).ok, true);
  const i = iadeUygula(c, "google:1", T0);
  assert.equal(i.ok && i.deger.geriAlinan[0], "cerceve_oymali");
  assert.equal(c.s.cerceve_oymali, undefined);
  assert.deepEqual(gorunenler(c, T0), {});
  assert.equal(c.p, 0);
  assert.equal(iadeUygula(c, "google:1", T0).ok && (iadeUygula(c, "google:1", T0) as { deger: { tekrar: boolean } }).deger.tekrar, true);
  // Ayan: ek mühür yuvası ve Ayan'a özel çerçeve; iade süreyi geri alır.
  assert.equal(satinAlimUygula(c, "ayan_aylik", b("google:2", "ayan_aylik"), T0).ok, true);
  assert.equal(kusan(c, "cerceve", "ayan_cerceve", 0, T0).ok, true);
  assert.equal(satinAlimUygula(c, "muhur_kisisel", b("google:3", "muhur_kisisel"), T0).ok, true);
  assert.equal(satinAlimUygula(c, "muhur_lale", b("google:4", "muhur_lale"), T0).ok, true);
  assert.equal(kusan(c, "muhur", "muhur_kisisel", 0, T0).ok, true);
  assert.equal(kusan(c, "muhur", "muhur_lale", 1, T0).ok, true);
  assert.equal(gorunenler(c, T0).muhur?.length, 2);
  iadeUygula(c, "google:2", T0);
  assert.equal(gorunenler(c, T0).muhur?.length, 1, "Ayan bitince ek yuva görünmez");
  assert.equal(gorunenler(c, T0).cerceve, undefined);
  // Makbuz denetimi
  assert.deepEqual(makbuzDenetle(b("x:1234", "cerceve_oymali"), "google", "debdebe_masa_hali", false), { ok: false, hata: "makbuz_gecersiz" });
  assert.deepEqual(makbuzDenetle(b("x:1234", "masa_hali", { durum: "beklemede" }), "google", "debdebe_masa_hali", false), { ok: false, hata: "odeme_beklemede" });
  assert.deepEqual(makbuzDenetle(b("x:1234", "masa_hali", { test: true }), "google", "debdebe_masa_hali", false), { ok: false, hata: "makbuz_gecersiz" });
});

test("Dene: üç bağlam, gerçek oyuncu yok, figüranlar deterministik", () => {
  const p = denePaketi("kaftan_hilat", "Ayşe", {}, "tr");
  assert.deepEqual(p.sahneler.map((s) => s.sahne), ["hanMasasi", "sehirKapisi", "profilKarti"]);
  assert.equal(p.gercekOyuncuYok, true);
  assert.ok(p.sahneler.every((s) => s.figuranlar.every((f) => f.figuran)));
  assert.deepEqual(denePaketi("kaftan_hilat", "Ayşe", {}, "tr"), p);
  assert.ok(denePaketi("armagan_hilat", "Ayşe", {}, "tr").sahneler[0]!.armagan);
});

test("Sezon Defteri: oynayarak ilerler, aynı istek iki kez saymaz, günlük tavan, ücretli iz ödülü", () => {
  const sz = sezonKaydi(undefined, T0);
  assert.equal(sezonIlerle(sz, "eylem", "a1", T0).eklenen, 10);
  assert.equal(sezonIlerle(sz, "eylem", "a1", T0).eklenen, 0);
  assert.equal(sezonIlerle(sz, "bilinmeyen", "a2", T0).eklenen, 0);
  let toplam = 10;
  for (let i = 0; i < 40; i++) toplam += sezonIlerle(sz, "siparisTeslim", `s${i}`, T0).eklenen;
  assert.equal(toplam, SEZON_GUNLUK_TAVAN);
  const c = bosCosmetic();
  c.sz = sz;
  const r = satinAlimUygula(c, "sezon_ucretli", b("google:9", "sezon_ucretli"), T0);
  assert.ok(r.ok && r.deger.verilen.sezonOdulleri?.includes("sezon_cerceve"), "ulaşılmış seviyelerin ücretli ödülleri verilir");
  assert.equal(satinAlimUygula(c, "sezon_ucretli", b("google:10", "sezon_ucretli"), T0).ok, false);
});

test("süre kısaltma (Berkay 17 Aralık): katalogdan gelen miktar kalan süreyi kısaltır, öğrenme başına tavanlı", () => {
  const DK = 60_000;
  const k = { bo: { t: "o", m: "demirci", d: "demirci.aletcilik", s: 1, b: T0, e: T0 + 120 * DK, p: 1 } } as unknown as Karakter;
  const yok = () => undefined;
  assert.deepEqual(beceriHizlandir(k, "debdebe", T0, yok), { ok: false, hata: "hizlandirma_kapali" }, "miktarsız (HesapDO dışı) çağrı");
  const r1 = beceriHizlandir(k, "debdebe", T0, yok, { dk: 30, tavan: 2 });
  assert.ok(r1.ok && r1.deger.kaynak === "debdebe" && r1.deger.kisaltmaMs === 30 * DK);
  assert.equal(k.bo!.e, T0 + 90 * DK);
  const r2 = beceriHizlandir(k, "debdebe", T0, yok, { oran: 0.5, tavan: 2 });
  assert.ok(r2.ok && r2.deger.kisaltmaMs === 45 * DK);
  assert.deepEqual(beceriHizlandir(k, "debdebe", T0, yok, { dk: 30, tavan: 2 }), { ok: false, hata: "hizlandirma_yok" }, "öğrenme başına tavan");
  assert.equal(k.bo!.e, T0 + 45 * DK);
  // Kalandan uzun kısaltma öğrenmeyi bitirir; fazlası yazılmaz, puan/ön koşul atlanmaz.
  const k2 = { bo: { t: "o", m: "demirci", d: "demirci.aletcilik", s: 1, b: T0, e: T0 + 10 * DK, p: 1 } } as unknown as Karakter;
  const r3 = beceriHizlandir(k2, "debdebe", T0, yok, { dk: 30, tavan: 2 });
  assert.ok(r3.ok && r3.deger.kisaltmaMs === 10 * DK && r3.deger.tamamlanan !== null);
  assert.ok(Object.values(KATALOG).some((u) => (u.tur as string) === "kisaltma"));
  assert.equal(KISALTMA_AYARI.ogrenmeBasina >= 1, true);
});

test("süre kısaltma iadesi: tüketilmiş kısaltmanın süresi geri eklenir (sürüyorsa öğrenmeye, yoksa sonrakine; iptal borcu silmez)", async () => {
  const DK = 60_000;
  // Yerleşim tarafı: süren öğrenme uzar; yoksa borç sonraki öğrenmeye eklenir ve iptalde borca döner.
  const k = { bo: { t: "o", m: "demirci", d: "demirci.aletcilik", s: 1, b: T0, e: T0 + 60 * DK, p: 1 } } as unknown as Karakter;
  assert.ok(beceriKisaltmaGeri(k, 30 * DK, T0).ok);
  assert.equal(k.bo!.e, T0 + 90 * DK);
  assert.equal(k.bo!.kb, 30 * DK);
  assert.ok(beceriIptal(k, T0).ok);
  assert.equal(k.bkb, 30 * DK, "iptal edilen öğrenmenin borcu korunur");
  const bos = { } as unknown as Karakter;
  assert.deepEqual(beceriKisaltmaGeri(bos, 0, T0), { ok: false, hata: "gecersiz_istek" });
  assert.ok(beceriKisaltmaGeri(bos, 5 * DK, T0).ok);
  assert.equal(bos.bkb, 5 * DK);

  // Hesap tarafı: harcama izi → iade → yerleşime süre geri; stok eksiye düşmez; ikinci iade tekrar sayılır.
  const c = bosCosmetic();
  assert.ok(satinAlimUygula(c, "kisaltma_30dk", b("google:K1", "kisaltma_30dk"), T0).ok);
  c.st.kisaltma_30dk = 0;
  delete c.st.kisaltma_30dk;
  kisaltmaHarcamaEkle(c, { i: "istek-000099", u: "kisaltma_30dk", ms: 30 * DK, z: T0 });
  const veri = new Map<string, unknown>([["cosmetic", c]]);
  const depo = { al: async (a: string) => structuredClone(veri.get(a)), koy: async (o: Record<string, unknown>) => { for (const [a, v] of Object.entries(o)) veri.set(a, structuredClone(v)); } } as unknown as Depo;
  const cagrilar: unknown[] = [];
  const bag = { depo, hesapId: "h1", simdi: T0, acik: true, yerlesime: async (i: unknown) => { cagrilar.push(i); return { ok: true, deger: {} }; } } as unknown as Parameters<typeof iadeIsle>[0];
  const r = await iadeIsle(bag, "google:K1");
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(cagrilar.length, 1);
  const ileti = cagrilar[0] as { islem: string; govde: { ms: number; istekNo: string } };
  assert.equal(ileti.islem, "beceriKisaltmaGeri");
  assert.equal(ileti.govde.ms, 30 * DK);
  const sonra = veri.get("cosmetic") as typeof c;
  assert.equal(sonra.st.kisaltma_30dk ?? 0, 0, "stok eksiye düşmez");
  assert.equal(sonra.kh?.[0]?.g, true);
  const tekrar = await iadeIsle(bag, "google:K1");
  assert.ok(tekrar.ok && (tekrar.deger as { tekrar: boolean }).tekrar);
  // Harcanmamış kısaltmanın iadesi yalnız stoğu düşer.
  const c2 = bosCosmetic();
  assert.ok(satinAlimUygula(c2, "kisaltma_yarim", b("google:K2", "kisaltma_yarim"), T0).ok);
  const i2 = iadeUygula(c2, "google:K2", T0);
  assert.ok(i2.ok && i2.deger.kisaltma === undefined && (c2.st.kisaltma_yarim ?? 0) === 0);
});

test("süre kısaltma ürünü mağaza kapalıyken katalog görünümünde yok", () => {
  assert.ok(!katalogGorunumu(false).some((x) => x.tur === "kisaltma"));
  assert.ok(katalogGorunumu(true).some((x) => x.tur === "kisaltma"));
});

test("uçlar: satın alma, kuşanma, armağan + teveccüh + rozet, kısaltma stoğu, levha, Y3 iade", async () => {
  const anahtar = await ortakAnahtar;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  const dogrulayici = sahteDogrulayici();
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, YONETIM_GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48), YONETICI_EPOSTALAR: "berkay@ornek.com" } as Env;
  env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env, { dogrulayici }));
  env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  const yerlesimler = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  env.YERLESIM = yerlesimler;
  env.YONETIM = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  const cagir = async (yontem: string, yol: string, s: { govde?: unknown; oturum?: string } = {}) => {
    const h: Record<string, string> = {};
    if (s.oturum) h.authorization = `Bearer ${s.oturum}`;
    const y = await isleyici.fetch(new Request(`https://k.test${yol}`, { method: yontem, headers: h, body: s.govde === undefined ? null : JSON.stringify(s.govde) }), env);
    return { durum: y.status, govde: (await y.json()) as Record<string, any> };
  };
  let n = 0;
  const no = () => `istek-${String(++n).padStart(6, "0")}`;
  const oyuncu = async (sub: string, ad: string) => {
    const t = await jwtImzala(anahtar, googleYuku(Date.now(), { sub, given_name: ad }));
    const oturum = (await cagir("POST", "/v1/giris", { govde: { idToken: t } })).govde.oturum as string;
    const p = await cagir("POST", "/v1/profil", { oturum, govde: { ad, cinsiyet: "kadın", yerlesim: "kizilca", istekNo: no() } });
    assert.equal(p.durum, 200);
    const ben = (await cagir("GET", "/v1/yerlesim", { oturum })).govde.ben;
    return { oturum, hesap: p.govde.hesapId as string, takma: takmaKimlik(p.govde.hesapId as string), o: ben.id as string };
  };
  const ayse = await oyuncu("110000000000000000011", "Ayşe");
  const zeynep = await oyuncu("110000000000000000012", "Zeynep");
  const berkay = await oyuncu("110000000000000000013", "Berkay");
  const al = (o: string, urun: string, mb: string, istekNo = no()) => cagir("POST", "/v1/debdebe/satin-al", { oturum: o, govde: { urun, magaza: "google", makbuz: mb, istekNo } });

  // Bayrak kapalı (varsayılan): satın alma ve armağan kapalı; katalog ve Dene açık.
  assert.deepEqual((await al(ayse.oturum, "cerceve_oymali", makbuz("GPA.1001", "cerceve_oymali"))).govde, { hata: "debdebe_kapali" });
  assert.equal(dogrulayici.cagri, 0, "kapalıyken mağazaya gidilmez");
  const k0 = await cagir("GET", "/v1/debdebe", { oturum: ayse.oturum });
  assert.equal(k0.govde.acik, false);
  assert.equal(k0.govde.paraliKutu, false);
  assert.equal((await cagir("GET", "/v1/debdebe/dene?urun=anons_davul", { oturum: ayse.oturum })).govde.sahneler[0].sahne, "sehirKapisi");
  assert.equal((await cagir("POST", "/v1/beceri/hizlandir", { oturum: ayse.oturum, govde: { kaynak: "debdebe", urun: "kisaltma_30dk", istekNo: no() } })).durum, 403);
  env.DEBDEBE_ACIK = "1";

  // Satın alma: idempotent (istekNo ve işlem kimliği), başka hesapta aynı makbuz reddedilir.
  const mb = makbuz("GPA.1001", "cerceve_oymali");
  const s1 = await al(ayse.oturum, "cerceve_oymali", mb, "satin-000001");
  assert.equal(s1.durum, 200, JSON.stringify(s1.govde));
  assert.deepEqual((await al(ayse.oturum, "cerceve_oymali", mb, "satin-000001")).govde, s1.govde);
  assert.deepEqual((await al(ayse.oturum, "cerceve_oymali", mb)).govde, { hata: "zaten_sahip" });
  assert.deepEqual((await al(zeynep.oturum, "cerceve_oymali", mb)).govde, { hata: "makbuz_kullanilmis" });
  assert.deepEqual((await al(zeynep.oturum, "masa_hali", mb)).govde, { hata: "makbuz_gecersiz" }, "makbuz başka ürünün");
  assert.deepEqual((await al(zeynep.oturum, "masa_hali", makbuz("GPA.2001", "masa_hali", "beklemede"))).govde, { hata: "odeme_beklemede" });
  assert.equal((await al(zeynep.oturum, "masa_hali", "uydurma")).durum, 400);
  assert.equal(dogrulayici.onaylanan.length, 1);

  // Kuşan ve başkasına görünüş.
  assert.equal((await cagir("POST", "/v1/debdebe/kusan", { oturum: ayse.oturum, govde: { yuva: "cerceve", urun: "cerceve_oymali", istekNo: no() } })).durum, 200);
  const gor = await cagir("GET", `/v1/debdebe/kisi/${ayse.o}`, { oturum: zeynep.oturum });
  assert.deepEqual(gor.govde.kusanilan, { cerceve: ["cerceve_oymali"] });
  assert.equal(gor.govde.seviye, "bakir");

  // Debdebe armağanı: stok → alanda teveccüh (tutarla) ve rozet; stok biterse reddedilir.
  assert.deepEqual((await cagir("POST", "/v1/debdebe/armagan", { oturum: ayse.oturum, govde: { urun: "armagan_hilat", hedef: zeynep.takma, istekNo: no() } })).govde, { hata: "stok_yok" });
  assert.equal((await al(ayse.oturum, "armagan_hilat", makbuz("GPA.1002", "armagan_hilat"))).durum, 200);
  const ar = await cagir("POST", "/v1/debdebe/armagan", { oturum: ayse.oturum, govde: { urun: "armagan_hilat", hedef: zeynep.o, istekNo: "armagan-0001" } });
  assert.equal(ar.durum, 200, JSON.stringify(ar.govde));
  assert.equal(ar.govde.teveccuh, 120);
  assert.equal(ar.govde.hedef, zeynep.takma);
  assert.deepEqual((await cagir("POST", "/v1/debdebe/armagan", { oturum: ayse.oturum, govde: { urun: "armagan_hilat", hedef: zeynep.o, istekNo: "armagan-0001" } })).govde, ar.govde);
  assert.deepEqual((await cagir("POST", "/v1/debdebe/armagan", { oturum: ayse.oturum, govde: { urun: "armagan_hilat", hedef: zeynep.o, istekNo: no() } })).govde, { hata: "stok_yok" });
  const zb = (await cagir("GET", "/v1/debdebe", { oturum: zeynep.oturum })).govde.ben;
  assert.equal(zb.rozetler.length, 1);
  assert.equal(zb.rozetler[0].v, "Ayşe");
  const depo = [...yerlesimler.ornekler.values()][0]!.depolama;
  const tv = () => (depo.veri.get(`o:${zeynep.o}`) as Karakter).tv?.p ?? 0;
  assert.ok([...depo.veri.values()].some((v) => JSON.stringify(v)?.includes(`"kim":{"i":"${ayse.o}","ad":"Ayşe"}`)), "armağan olayı verenin adını taşır");
  assert.equal(tv(), 120, "Debdebe armağanı teveccühü tutarıyla");
  assert.equal((depo.veri.get(`o:${ayse.o}`) as Karakter).pa >= 0, true);

  // Süre kısaltma (Berkay 17 Aralık): satın alınır, stokta durur; süren öğrenme yoksa harcanmaz.
  const ks = await al(ayse.oturum, "kisaltma_30dk", makbuz("GPA.1003", "kisaltma_30dk"));
  assert.equal(ks.durum, 200, JSON.stringify(ks.govde));
  assert.deepEqual((await cagir("POST", "/v1/beceri/hizlandir", { oturum: ayse.oturum, govde: { kaynak: "debdebe", urun: "kisaltma_30dk", istekNo: no() } })).govde, { hata: "ogrenme_yok" });
  assert.equal((await cagir("GET", "/v1/debdebe", { oturum: ayse.oturum })).govde.ben.stok.kisaltma_30dk, 1, "başarısız kısaltma stok yemez");

  // Levha: görünmek isteğe bağlı; adlar, tutar yok.
  assert.equal((await cagir("POST", "/v1/debdebe/levha-gorunur", { oturum: ayse.oturum, govde: { gorunur: true, istekNo: no() } })).govde.levhaGorunur, true);
  assert.equal((await al(ayse.oturum, "masa_mum", makbuz("GPA.1004", "masa_mum"))).durum, 200);
  assert.equal((await al(zeynep.oturum, "masa_mum", makbuz("GPA.2002", "masa_mum"))).durum, 200);
  const lv = (await cagir("GET", "/v1/debdebe/levha", { oturum: zeynep.oturum })).govde;
  assert.deepEqual(lv.buHaftaAnilanlar, ["Ayşe"]);
  assert.equal(/"(p|puan|tutar|sira)"/.test(JSON.stringify(lv)), false, "tutar ve sıra görünmez");

  // Y3: Kurucu iadesi (gerekçe zorunlu; kurucu kendi hesabını da iade edebilir); armağan iadesi teveccühü ve rozeti geri alır.
  assert.equal((await al(berkay.oturum, "balon_ipek", makbuz("GPA.3001", "balon_ipek"))).durum, 200);
  const yt = await jwtImzala(anahtar, googleYuku(Date.now(), { sub: "110000000000000000013", email: "berkay@ornek.com", email_verified: true }));
  const yo = (await cagir("POST", "/yonetim/giris", { govde: { idToken: yt } })).govde.oturum as string;
  const liste = await cagir("GET", "/yonetim/debdebe", { oturum: yo });
  assert.equal(liste.durum, 200, JSON.stringify(liste.govde));
  assert.equal(liste.govde.islemler.length, 6, "kısaltma alımı dahil");
  const iade = (islem: string, gerekce = "Mağaza iadesi onaylandı") => cagir("POST", "/yonetim/debdebe-iade", { oturum: yo, govde: { islem, gerekce, istekNo: no() } });
  // Kurucu hiçbir şeyle sınırlanmaz (Berkay kuralı): kendi satın alımını da iade edebilir (moderatöre yasak).
  assert.equal((await iade("google:GPA.3001")).durum, 200);
  assert.equal((await iade("google:GPA.1002", "")).govde.hata, "gerekce_gecersiz");
  const i1 = await iade("google:GPA.1002");
  assert.equal(i1.durum, 200, JSON.stringify(i1.govde));
  assert.equal(i1.govde.islem.durum, "iade");
  assert.equal(tv(), 0, "teveccüh geri alındı");
  assert.equal((await cagir("GET", "/v1/debdebe", { oturum: zeynep.oturum })).govde.ben.rozetler.length, 0);
  assert.equal((await iade("google:GPA.1001")).durum, 200);
  const ab = (await cagir("GET", "/v1/debdebe", { oturum: ayse.oturum })).govde.ben;
  assert.equal(ab.sahip.includes("cerceve_oymali"), false);
  assert.deepEqual(ab.kusanilan, {});
  assert.deepEqual((await al(ayse.oturum, "cerceve_oymali", mb)).govde, { hata: "makbuz_iade" }, "iade edilen makbuz yeniden varlık vermez");
  assert.equal((await iade("google:YOK.1")).govde.hata, "islem_yok");
});


test("Sezon Defteri: istek izi sezon boyunca korunur, eski isteğin ertesi gün tekrarı puan üretmez", () => {
  const sz = sezonKaydi(undefined, T0);
  assert.equal(sezonIlerle(sz, "eylem", "ilk", T0).eklenen, 10);
  for (let i = 0; i < 70; i++) sezonIlerle(sz, "eylem", `gun1-${i}`, T0);
  const ertesiGun = T0 + 24 * 60 * 60 * 1000;
  assert.equal(sezonIlerle(sz, "eylem", "ilk", ertesiGun).eklenen, 0);
  assert.ok(sz.iz.includes("ilk"), "ilk istek izi sezonluk listede kalmalı");
});


test("masa plakası yalnız sahip olunan ve kuşanılmış çerçeveyi verir", async () => {
  const c = bosCosmetic();
  assert.equal(satinAlimUygula(c, "cerceve_oymali", b("google:plaka", "cerceve_oymali"), T0).ok, true);
  assert.equal(kusan(c, "cerceve", "cerceve_oymali", 0, T0).ok, true);
  const depo = { al: async () => c } as unknown as Depo;
  assert.equal(await plakaCerçevesi(depo, T0), "cerceve_oymali");
  iadeUygula(c, "google:plaka", T0);
  assert.equal(await plakaCerçevesi(depo, T0), undefined);
});

test("Güvenlik Y2: mağaza doğrulayıcısı yapılandırılmamışken satın alma bayrak ve test makbuzu açık olsa da kesin kapalı", async () => {
  const anahtar = await ortakAnahtar; // JWKS önbelleği modül düzeyinde: aynı anahtar
  globalThis.fetch = sahteJwks([anahtar]).getir;
  // Üretim kurgusu: HesapDO'ya doğrulayıcı verilmez (varsayılan yapilandirilmamisDogrulayici).
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48), DEBDEBE_ACIK: "1", DEBDEBE_TEST_MAKBUZ: "1" } as Env;
  env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env));
  env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  env.YERLESIM = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  env.YONETIM = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  const cagir = async (yontem: string, yol: string, s: { govde?: unknown; oturum?: string } = {}) => {
    const h: Record<string, string> = {};
    if (s.oturum) h.authorization = `Bearer ${s.oturum}`;
    const y = await isleyici.fetch(new Request(`https://k.test${yol}`, { method: yontem, headers: h, body: s.govde === undefined ? null : JSON.stringify(s.govde) }), env);
    return { durum: y.status, govde: (await y.json()) as Record<string, any> };
  };
  const t = await jwtImzala(anahtar, googleYuku(Date.now(), { sub: "110000000000000000099", given_name: "Ayşe" }));
  const oturum = (await cagir("POST", "/v1/giris", { govde: { idToken: t } })).govde.oturum as string;
  assert.equal((await cagir("POST", "/v1/profil", { oturum, govde: { ad: "Ayşe", cinsiyet: "kadın", yerlesim: "kizilca", istekNo: "profil-000001" } })).durum, 200);
  for (const [i, mb] of [makbuz("GPA.9001", "cerceve_oymali"), "herhangi-bir-makbuz-metni"].entries()) {
    const r = await cagir("POST", "/v1/debdebe/satin-al", { oturum, govde: { urun: "cerceve_oymali", magaza: "google", makbuz: mb, istekNo: `satin-y2-00${i}` } });
    assert.deepEqual([r.durum, r.govde], [503, { hata: "magaza_yapilandirilmamis" }]);
  }
  // Aynı istekNo yeniden: başarı önbelleğe girmemiştir, yine kapalı.
  const tekrar = await cagir("POST", "/v1/debdebe/satin-al", { oturum, govde: { urun: "cerceve_oymali", magaza: "google", makbuz: "x".repeat(20), istekNo: "satin-y2-000" } });
  assert.equal(tekrar.govde.hata, "magaza_yapilandirilmamis");
});

// Oyunda gerçekten çizilen görünüşler (mobile/lib/online/debdebe-susleri.tsx). Yeni satılık görünüş önce orada çizilir.
const CIZILEN = ["cerceve_oymali", "cerceve_yaldizli", "cerceve_muhurlu", "balon_parsomen", "balon_ipek", "masa_hali", "masa_mum", "masa_sini", "sancak_kervan", "han_tabela", "han_fener", "nisan_lale", "sezon_nisan", "sezon_balon", "sezon_masa", "sezon_sancak"];

test("görünmeyen ürün satılmaz: listedeki her görünüş çizilir, gizli ürün listelenmez ve satın alınamaz", () => {
  const liste = katalogGorunumu(true);
  assert.deepEqual(liste.filter((u) => u.tur === "kalici").map((u) => u.id).sort(), [...CIZILEN].sort());
  assert.deepEqual(liste.filter((u) => u.tur === "ayan" || u.tur === "sezon"), []);
  for (const [id, u] of Object.entries(KATALOG)) if ("gizli" in u) assert.deepEqual(satinAlinabilir(bosCosmetic(), id as UrunId, T0), { ok: false, hata: "urun_satilmaz" }, id);
});

test("Sezon Defteri: ücretli iz satışta değilken yalnız bedava iz görünür; seti tamamlayana aynı set ikinci kez satılmaz", () => {
  const sz = sezonKaydi(undefined, T0);
  assert.ok(sezonGorunumu(sz, T0, () => false).oduller.every((o) => o.iz === "bedava"));
  assert.ok(sezonGorunumu(sz, T0, () => false, true).oduller.some((o) => o.iz === "ucretli"));
  assert.ok(sezonGorunumu({ ...sz, u: "google:1" }, T0, () => false).oduller.some((o) => o.iz === "ucretli"), "izi alan kendi ödüllerini görmeye devam eder");
  const c = bosCosmetic();
  const u = KATALOG.sezon_ucretli as { gizli?: true };
  delete u.gizli;
  try {
    assert.ok(satinAlinabilir(c, "sezon_ucretli", T0).ok);
    for (const o of SEZON_ODULLERI) if (o.iz === "ucretli") c.s[o.urun] = { k: "sezon", z: T0 };
    assert.deepEqual(satinAlinabilir(c, "sezon_ucretli", T0 + 40 * 24 * 60 * 60 * 1000), { ok: false, hata: "zaten_sahip" });
  } finally {
    u.gizli = true;
  }
});

test("mağaza onayı düşerse borç saklanır: varlık bir kez verilir, onay ekranda ve alarmda yeniden denenir", async () => {
  const depo = bellekDepo();
  await depo.koy({ hesap: { olusturma: T0 }, profil: { ad: "Ayşe", yerlesim: "kizilca", beylik: "germiyan", cinsiyet: "kadın" } });
  const d = sahteDogrulayici();
  const alarmlar: number[] = [];
  const bag = (simdi: number) => ({ depo, hesapId: "g:1", simdi, acik: true, testMakbuz: false, dogrulayici: d, defter: async () => ({ ok: true, deger: {} }), levhaya: async () => ({ ok: true, deger: {} }), onayZamanla: async (an: number) => void alarmlar.push(an) }) as unknown as DebdebeBaglami;
  const m = makbuz("GPA.9001", "armagan_hilat");
  const govde = { urun: "armagan_hilat", magaza: "google", makbuz: m, istekNo: "onay-000001" };
  d.onayHatasi = 2;
  const r = await satinAl(bag(T0), govde);
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(d.onaylanan, []);
  assert.deepEqual(alarmlar, [T0 + ONAY_ILK_ARA]);
  assert.deepEqual(await satinAl(bag(T0 + 1000), govde), r, "aynı istek aynı yanıtı alır");
  assert.equal(d.onayHatasi, 1, "ara dolmadan mağazaya yeniden gidilmez");
  await onaylariIsle(bag(T0 + ONAY_ILK_ARA));
  assert.equal(alarmlar.at(-1), T0 + ONAY_ILK_ARA * 3, "ara uzar");
  await onaylariIsle(bag(T0 + ONAY_ILK_ARA * 3));
  assert.deepEqual(d.onaylanan, [m]);
  assert.equal(await depo.al(DEBDEBE_ONAY), undefined);
  assert.equal((await depo.al<{ st: Record<string, number> }>("cosmetic"))!.st.armagan_hilat, 1, "varlık bir kez verildi");
  // Süresi geçen borç bırakılır (mağaza zaten iade etmiştir).
  d.onayHatasi = 1;
  assert.ok((await satinAl(bag(T0), { ...govde, makbuz: makbuz("GPA.9002", "armagan_hilat"), istekNo: "onay-000002" })).ok);
  await onaylariIsle(bag(T0 + ONAY_SURE + 1));
  assert.equal(await depo.al(DEBDEBE_ONAY), undefined);
  assert.equal(d.onaylanan.length, 1);
});
