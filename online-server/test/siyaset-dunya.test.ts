// Dünya düzeltmeleri (17 Aralık denetimi): seçimde hesap+küme tekilliği ve göç kıdemi, onayda çıkar çatışması,
// makam haberi ve ölüm devri, ileri gelene darbe daveti, görücüde küme denetimi ve oyuncu gözüyle uçtan uca siyaset akışı.
import test from "node:test";
import assert from "node:assert/strict";
import { bolgeAyi, bolgeEylem, bolgeGorunumu, bolgeKur } from "../src/siyaset/bolge.ts";
import { bildirimAl, kimlikGor, koltukBul, oyuncuTutucu } from "../src/siyaset/makam.ts";
import { SECIM } from "../src/siyaset/sabitler.ts";
import type { BolgeDurumu, SiyasiKimlik } from "../src/siyaset/tipler.ts";
import { teklifOlustur } from "../src/yerlesim/teklif.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const SIMDI = 1_800_000_000_000;
type Nesne = Record<string, any>;

function kimlik(o: string, ek: Partial<SiyasiKimlik> = {}): SiyasiKimlik {
  const yerlesim = ek.yerlesim ?? "develi";
  return { kisi: `${yerlesim}/${o}`, hesap: `hesap-${o}`, ad: o.toUpperCase(), yerlesim, bolge: "demirhan", yas: 30, e: 0, olu: false, nam: 40, teveccuh: 0, haklar: ["bolgeMakami"], ...ek };
}
const eylem = (d: BolgeDurumu, k: SiyasiKimlik, g: Record<string, unknown>) => bolgeEylem(d, k, g, SIMDI);

/** Kasaba ağalığı seçimini oy aşamasına getirir (adaylık ayı geçer). */
function oyAsamasi(d: BolgeDurumu, adaylar: SiyasiKimlik[]): void {
  for (const a of adaylar) assert.equal(eylem(d, a, { islem: "aday", makam: "kasabaAgasi:develi" }).ok, true);
  bolgeAyi(d, d.ay + 1, SIMDI);
  assert.equal(koltukBul(d, "kasabaAgasi:develi")!.secim?.asama, "oy");
}

test("oy: aynı küme (ortak cihaz/IP izi ya da hane) tek oy sayılır, son oy geçerli; NPC ağırlığı korunur", () => {
  const d = bolgeKur("demirhan", 0);
  const ana = kimlik("ana", { nam: 120 });
  const rakip = kimlik("rakip", { nam: 40 });
  oyAsamasi(d, [ana, rakip]);
  const k = koltukBul(d, "kasabaAgasi:develi")!;
  // Üç alt hesap aynı cihaz izinde: üçü de rakibe oy verir; yalnız sonuncusu sayılır.
  const altlar = [1, 2, 3].map((i) => kimlik(`alt${i}`, { kk: ["cihaz-1"] }));
  for (const a of altlar) assert.equal(eylem(d, a, { islem: "oy", makam: k.id, aday: rakip.kisi }).ok, true);
  assert.equal(Object.keys(k.secim!.oylar).length, 1, "küme başına tek oy");
  assert.equal(k.secim!.oylar[altlar[2]!.hesap], rakip.kisi);
  // Aynı hanedeki iki kişi de tek oy.
  const h1 = kimlik("h1", { e: 9 });
  const h2 = kimlik("h2", { e: 9 });
  assert.equal(eylem(d, h1, { islem: "oy", makam: k.id, aday: ana.kisi }).ok, true);
  const r = eylem(d, h2, { islem: "oy", makam: k.id, aday: ana.kisi });
  assert.equal(r.ok, true);
  assert.equal((r as { deger: Nesne }).deger.dokum.kumeDusen, 1);
  assert.equal(Object.keys(k.secim!.oylar).length, 2);
  // NPC ileri gelenler en liyakatli adaya ağırlık verir: 1 + 1 + NPC → ana kazanır (yeter oy yok: geçici).
  bolgeAyi(d, d.ay + 1, SIMDI);
  assert.equal(k.s.hesap, ana.hesap);
  assert.equal(k.gecici, true, "yeter oy (3) dolmadı: geçici dönem");
});

test("oy: göçle gelen, yerleşimde oy kıdemini doldurmadan oy veremez; ölü ve yaşı küçük de veremez", () => {
  const d = bolgeKur("demirhan", 0);
  const a = kimlik("a");
  oyAsamasi(d, [a]);
  const k = koltukBul(d, "kasabaAgasi:develi")!;
  const gocmen = kimlik("gocmen", { gg: d.ay });
  assert.deepEqual(eylem(d, gocmen, { islem: "oy", makam: k.id, aday: a.kisi }), { ok: false, hata: "oy_kidem_yok" });
  const g = bolgeGorunumu(d, SIMDI, gocmen).makamlar.find((m) => m.id === k.id)!;
  assert.equal(g.secim?.oyHakki, "oy_kidem_yok", "ekran nedeni gösterir");
  assert.equal(eylem(d, kimlik("eski", { gg: d.ay - SECIM.oyKidemAy }), { islem: "oy", makam: k.id, aday: a.kisi }).ok, true);
  assert.deepEqual(eylem(d, kimlik("cocuk", { yas: 14 }), { islem: "oy", makam: k.id, aday: a.kisi }), { ok: false, hata: "oy_hakki_yok" });
  assert.deepEqual(eylem(d, kimlik("olu", { olu: true }), { islem: "oy", makam: k.id, aday: a.kisi }), { ok: false, hata: "olu" });
  assert.deepEqual(eylem(d, kimlik("yabanci", { yerlesim: "karapinar" }), { islem: "oy", makam: k.id, aday: a.kisi }), { ok: false, hata: "oy_hakki_yok" });
});

test("onay: adayın kendi kümesindeki koltuk onaylayamaz ve yeter sayıya girmez; aynı kümeden ikinci koltuk sayılmaz", () => {
  const d = bolgeKur("demirhan", 0);
  const aday = kimlik("aday", { e: 1, nam: 0, haklar: ["bolgeMakami"] });
  // Ağalardan biri adayın kendisi (kasaba ağası iken valiliğe aday), öbür ağa alt hesap (ortak iz).
  const develi = koltukBul(d, "kasabaAgasi:develi")!;
  const karapinar = koltukBul(d, "kasabaAgasi:karapinar")!;
  develi.s = oyuncuTutucu(aday, 0, SIMDI);
  const alt = kimlik("alt", { yerlesim: "karapinar", kk: ["iz"], e: 2 });
  karapinar.s = oyuncuTutucu(alt, 0, SIMDI);
  assert.equal(eylem(d, { ...aday, kk: ["iz"] }, { islem: "aday", makam: "vali:demirhan" }).ok, true);
  bolgeAyi(d, 1, SIMDI);
  const vali = koltukBul(d, "vali:demirhan")!;
  assert.equal(vali.secim?.asama, "onay");
  assert.deepEqual(eylem(d, aday, { islem: "onay", makam: vali.id, evet: true }), { ok: false, hata: "kume_cakisma" }, "kendine onay yok");
  assert.deepEqual(eylem(d, alt, { islem: "onay", makam: vali.id, evet: true }), { ok: false, hata: "kume_cakisma" }, "alt hesapla onay yok");
  // Sayımda iki ağa koltuğu da düşer; NPC ileri gelenler liyakati eşik altı adaya hayır der.
  bolgeAyi(d, 2, SIMDI);
  assert.ok(vali.s.npc, "kendi koltuklarıyla vali olamaz");
});

test("makam haberi: seçilene 'atandı', ölüm ya da vâris geçişinde 'düştü'; koltuk NPC naibe geçer, seçim açılır", () => {
  const d = bolgeKur("demirhan", 0);
  const a = kimlik("a", { nam: 120 });
  oyAsamasi(d, [a]);
  const k = koltukBul(d, "kasabaAgasi:develi")!;
  for (const o of ["v1", "v2", "v3"]) eylem(d, kimlik(o), { islem: "oy", makam: k.id, aday: a.kisi });
  bolgeAyi(d, d.ay + 1, SIMDI);
  assert.equal(k.s.hesap, a.hesap);
  assert.equal(k.gecici, undefined, "yeter oy doldu: tam dönem");
  assert.deepEqual(bildirimAl(d, a.hesap).map((b) => [b.tur, b.koltuk, b.gecici ?? false]), [["atandi", k.id, false]]);
  assert.deepEqual(bildirimAl(d, a.hesap), [], "bir kez teslim edilir");
  // Karakter öldü (tereke dönemi): yoklama ölü kimlikle gelir → makam düşer, vârise geçmez.
  kimlikGor(d, { ...a, olu: true }, SIMDI);
  assert.equal(k.s.npc, true);
  assert.equal(k.secim?.asama, "adaylik", "seçim açıldı: vâris aday olabilir");
  assert.deepEqual(bildirimAl(d, a.hesap).map((b) => [b.tur, b.neden]), [["dustu", "olum"]]);
  // Vâris (aynı hesap, yeni kişi) aday olabilir; eski kişinin adaylığı düşer.
  const varis = kimlik("varis", { hesap: a.hesap, nam: 120 });
  assert.equal(eylem(d, varis, { islem: "aday", makam: k.id }).ok, true);
});

test("darbe daveti: gizli hazırlığı yalnız ileri gelen koltuk sahipleri görür; destek düğmesi işler", () => {
  const d = bolgeKur("demirhan", 0);
  const vali = kimlik("vali", { e: 1, nam: 200 });
  const vk = koltukBul(d, "vali:demirhan")!;
  vk.s = oyuncuTutucu(vali, 30, SIMDI);
  const sb = kimlik("sb", { yerlesim: "demirhan", e: 2 });
  koltukBul(d, "sehirBeyi:demirhan")!.s = oyuncuTutucu(sb, 20, SIMDI);
  const halk = kimlik("halk", { e: 3 });
  assert.equal(eylem(d, vali, { islem: "darbeHazirla" }).ok, true);
  const gSb = bolgeGorunumu(d, SIMDI, sb).bolge.darbe as Nesne | null;
  assert.equal(gSb?.durum, "hazirlik");
  assert.equal(gSb?.davet, true);
  assert.equal(gSb?.destekler, undefined, "kimin destek verdiği görünmez");
  assert.equal(bolgeGorunumu(d, SIMDI, halk).bolge.darbe, null, "halk gizli hazırlığı görmez");
  assert.equal(eylem(d, sb, { islem: "darbeDestek", makam: "sehirBeyi:demirhan" }).ok, true);
  assert.equal((bolgeGorunumu(d, SIMDI, sb).bolge.darbe as Nesne).benimDestek, true);
  assert.deepEqual(eylem(d, halk, { islem: "darbeDestek", makam: "sehirBeyi:demirhan" }), { ok: false, hata: "yetki_yok" }, "makamsız destek yok");
});

test("görücü: aynı hesap ya da ortak cihaz/IP izi arasında evlilik teklifi açılmaz", () => {
  const k = testKasabasi("develi", 200);
  const a = oyuncuEkle(k, 1, k.ay - 20 * 12);
  const b = oyuncuEkle(k, 2, k.ay - 20 * 12);
  Object.assign(a, { e: 901, an: 0, ba: 0, pa: 50 });
  Object.assign(b, { e: 902, an: 0, ba: 0 });
  a.kk = ["iz-ortak"];
  b.kk = ["iz-ortak"];
  assert.deepEqual(teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay), { ok: false, hata: "ayni_kume" });
  b.kk = ["iz-baska"];
  assert.equal(teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay).ok, true);
});

test("oyuncu gözüyle siyaset akışı: aday → oy → kazan → yetki → vali → azil → itiraz → darbe; mantıksız durumlar reddedilir", () => {
  const d = bolgeKur("demirhan", 0);
  const aga = kimlik("aga", { nam: 120, e: 11 });
  const kaybeden = kimlik("kaybeden", { nam: 60, e: 12 });
  // Ölü aday olamaz; aynı kişi iki kez aday olamaz; makamsız yetki yok.
  assert.deepEqual(eylem(d, { ...aga, olu: true }, { islem: "aday", makam: "kasabaAgasi:develi" }), { ok: false, hata: "olu" });
  oyAsamasi(d, [aga, kaybeden]);
  assert.deepEqual(eylem(d, aga, { islem: "aday", makam: "kasabaAgasi:develi" }), { ok: false, hata: "secim_kapali" });
  assert.deepEqual(eylem(d, aga, { islem: "yetki", makam: "kasabaAgasi:develi", yetki: "ortakDert", hedef: "arz" }), { ok: false, hata: "yetki_yok" });
  // Kendine oy serbest (gizli oy, kişi başı bir); seçmenler aday listesinde olmayan kişiye oy veremez.
  assert.equal(eylem(d, aga, { islem: "oy", makam: "kasabaAgasi:develi", aday: aga.kisi }).ok, true);
  assert.deepEqual(eylem(d, kimlik("s0"), { islem: "oy", makam: "kasabaAgasi:develi", aday: "develi/yok" }), { ok: false, hata: "aday_uygun_degil" });
  for (const o of ["s1", "s2"]) eylem(d, kimlik(o, { e: 20 + o.length }), { islem: "oy", makam: "kasabaAgasi:develi", aday: aga.kisi });
  eylem(d, kaybeden, { islem: "oy", makam: "kasabaAgasi:develi", aday: kaybeden.kisi });
  bolgeAyi(d, d.ay + 1, SIMDI);
  const ag = koltukBul(d, "kasabaAgasi:develi")!;
  assert.equal(ag.s.hesap, aga.hesap, "çok oy alan kazandı");
  assert.ok(d.kayit.some((s) => s.tur === "oySayim"), "sayım kayıtta açık");
  // Makam yetkisi: ortak dert (para yok, aylık +1).
  const y = eylem(d, aga, { islem: "yetki", makam: ag.id, yetki: "ortakDert", hedef: "moral" });
  assert.equal(y.ok, true);
  assert.deepEqual(eylem(d, kaybeden, { islem: "yetki", makam: ag.id, yetki: "ortakDert", hedef: "arz" }), { ok: false, hata: "yetki_yok" });
  // Ağalık geçmişi vali adaylığı merdivenini açar (geçmiş makam); vali karma yolla atanır.
  const valiAday = { ...aga, haklar: [] as string[] };
  assert.equal(eylem(d, valiAday, { islem: "aday", makam: "vali:demirhan" }).ok, true);
  bolgeAyi(d, d.ay + 1, SIMDI);
  // Ağa kendi valiliğini onaylayamaz.
  assert.deepEqual(eylem(d, aga, { islem: "onay", makam: "vali:demirhan", evet: true }), { ok: false, hata: "kume_cakisma" });
  bolgeAyi(d, d.ay + 1, SIMDI);
  const vali = koltukBul(d, "vali:demirhan")!;
  assert.equal(vali.s.hesap, aga.hesap, "liyakat eşiği üstü: NPC ileri gelenler onayladı");
  // Vali şehir beyini doğrulanamayan gerekçeyle azleder; azledilen itiraz eder, Divan geri alır.
  const sbK = kimlik("sb", { yerlesim: "demirhan", e: 30 });
  const sb = koltukBul(d, "sehirBeyi:demirhan")!;
  sb.s = oyuncuTutucu(sbK, 20, SIMDI);
  sb.dn = d.ay + 12;
  assert.equal(eylem(d, aga, { islem: "yetki", makam: vali.id, yetki: "azil", hedef: sb.id, gerekce: "yolsuzluk" }).ok, true);
  assert.equal(bildirimAl(d, sbK.hesap).some((b) => b.tur === "dustu" && b.neden === "azil"), true);
  const n = d.aziller.at(-1)!.n;
  assert.equal(eylem(d, sbK, { islem: "itiraz", azil: n }).ok, true);
  bolgeAyi(d, d.ay + 1, SIMDI);
  assert.equal(sb.s.hesap, sbK.hesap, "itiraz kabul: makam iade");
  assert.equal(bildirimAl(d, sbK.hesap).some((b) => b.tur === "iade"), true);
  // Darbe: vali hazırlar; şehir beyi daveti görür ve destek verir; eşik dökümü açık.
  assert.equal(eylem(d, aga, { islem: "darbeHazirla" }).ok, true);
  assert.equal(eylem(d, sbK, { islem: "darbeDestek", makam: sb.id }).ok, true);
  const darbe = bolgeGorunumu(d, SIMDI, aga).bolge.darbe as Nesne;
  assert.equal(darbe.esik.sehirDestegi, 1);
  assert.equal(eylem(d, aga, { islem: "darbeIlan", mod: "acik" }).ok, false, "ahi desteği ve garnizon eksik: ilan yok");
});

test("uçtan uca: makam haberi ana ekrana gelir, Divan açılınca silinir; vâris geçmiş tutucunun koltuğu yoklamayla düşer", async () => {
  const { default: isleyici, BolgeDO, DunyaDO, HesapDO, SultanlikDO, YerlesimDO } = await import("../src/index.ts");
  const { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks } = await import("./yardimci.ts");
  const { SIYASET_YOKLAMA_MS } = await import("../src/siyaset/hesap-kopru.ts");
  const anahtar = await rsaAnahtari("kid-1");
  const jwks = sahteJwks([anahtar]);
  const eskiFetch = globalThis.fetch;
  const eskiNow = Date.now;
  globalThis.fetch = jwks.getir;
  let saat = eskiNow();
  Date.now = () => saat; // HesapDO gerçek saati okur: yoklama aralığı bu saatle geçer
  try {
    const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as import("../src/tipler.ts").Env;
    env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env));
    env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
    env.YERLESIM = sahteAdAlani((ctx) => new YerlesimDO(ctx, env, () => saat));
    const bolgeler = sahteAdAlani((ctx) => new BolgeDO(ctx, env, () => saat));
    env.BOLGE = bolgeler;
    env.SULTANLIK = sahteAdAlani((ctx) => new SultanlikDO(ctx, env, () => saat));
    const cagir = async (yontem: string, yol: string, secenek: { govde?: unknown; oturum?: string } = {}) => {
      const basliklar: Record<string, string> = {};
      if (secenek.oturum) basliklar.authorization = `Bearer ${secenek.oturum}`;
      const yanit = await isleyici.fetch(new Request(`https://kronikler-online.test${yol}`, { method: yontem, headers: basliklar, body: secenek.govde === undefined ? null : JSON.stringify(secenek.govde) }), env);
      return { durum: yanit.status, govde: (await yanit.json()) as Nesne };
    };
    const token = await jwtImzala(anahtar, googleYuku(saat));
    const oturum = (await cagir("POST", "/v1/giris", { govde: { idToken: token } })).govde.oturum as string;
    await cagir("POST", "/v1/profil", { oturum, govde: { ad: "Ayşe", cinsiyet: "kadın", yerlesim: "develi", istekNo: "profil-0001" } });
    const g0 = await cagir("GET", "/v1/siyaset", { oturum });
    const kisi = g0.govde.benim.kisi as string;
    const hesap = env.HESAP.idFromName("google:110000000000000000001").toString();
    const [bk, kayit] = [...bolgeler.ornekler.entries()][0]!;
    const yeniden = () => { kayit.ornek = new BolgeDO({ id: env.BOLGE.idFromString(bk), storage: kayit.depolama } as unknown as DurableObjectState, env, () => saat); };
    // Oyuncu kasaba ağası seçildi (durumda): haber bırakılır.
    const d = kayit.depolama.veri.get("bolge") as BolgeDurumu;
    const ag = d.koltuklar.find((k) => k.id === "kasabaAgasi:develi")!;
    ag.s = { npc: false, kisi, hesap, ad: "Ayşe", kume: [`h:${hesap}`], sg: saat, liyakat: 0 };
    d.bildirim = { [hesap]: [{ ay: d.ay, tur: "atandi", koltuk: ag.id }] };
    kayit.depolama.veri.set("bolge", d);
    yeniden();
    saat += SIYASET_YOKLAMA_MS + 1000;
    const y1 = await cagir("GET", "/v1/yerlesim", { oturum });
    assert.equal(y1.durum, 200);
    assert.deepEqual((y1.govde.siyasetHaber as Nesne[]).map((h) => [h.tur, h.koltuk, h.bolge]), [["atandi", "kasabaAgasi:develi", "demirhan"]]);
    const y2 = await cagir("GET", "/v1/yerlesim", { oturum });
    assert.equal((y2.govde.siyasetHaber as Nesne[]).length, 1, "Divan açılana dek kalır");
    await cagir("GET", "/v1/siyaset", { oturum });
    assert.equal((await cagir("GET", "/v1/yerlesim", { oturum })).govde.siyasetHaber, undefined, "Divan açılınca silindi");
    // Koltuk başka (eski, ölmüş) kişide görünüyor: yoklama yaşayan kişiyle gelince koltuk düşer, haber gelir.
    const d2 = kayit.depolama.veri.get("bolge") as BolgeDurumu;
    d2.koltuklar.find((k) => k.id === "kasabaAgasi:develi")!.s.kisi = "develi/o-eski";
    kayit.depolama.veri.set("bolge", d2);
    yeniden();
    saat += SIYASET_YOKLAMA_MS + 1000;
    const y3 = await cagir("GET", "/v1/yerlesim", { oturum });
    assert.deepEqual((y3.govde.siyasetHaber as Nesne[]).map((h) => [h.tur, h.neden]), [["dustu", "olum"]]);
    const d3 = kayit.depolama.veri.get("bolge") as BolgeDurumu;
    assert.equal(d3.koltuklar.find((k) => k.id === "kasabaAgasi:develi")!.s.npc, true, "makam vârise geçmez; NPC naib + seçim");
  } finally {
    globalThis.fetch = eskiFetch;
    Date.now = eskiNow;
  }
});
