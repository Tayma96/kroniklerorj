// Ekonomi denetimi O4: aynı kümedeki (hesap, ocak ya da ortak cihaz/IP izi) hesaplar arası aktarım kanalları tutarlı
// korunur: hizmet pazarında küme fiyatı tarif tabanına kilitli (sapma armağan tavanına çarpanlı); armağanın küme çarpanı
// IP/kurulum izine de bakar; borç ve iş sözleşmesi kümede yok; ortaklık payı kümede armağan tavanını paylaşır;
// giriş, istemcinin kurulum kimliğini tuzlu özet olarak küme izine katar.
import test from "node:test";
import assert from "node:assert/strict";
import { girisIzleri, izOzeti } from "../src/kume-izi.ts";
import { hizmetHazirla, hizmetIlanAc, hizmetIlanIsle } from "../src/yerlesim/hizmet-pazari.ts";
import { hizmetTarifiBul } from "../src/yerlesim/hizmet-tarif.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { PAZAR_KUME_CARPANI, type EkonomiKaydi } from "../src/yerlesim/pazar-tahta.ts";
import { HEDIYE_ALMA_AYLIK, HEDIYE_VERME_AYLIK, ORTAK_AYLIK_EN_COK, ortakPayi, teklifCevap, teklifOlustur } from "../src/yerlesim/teklif.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const IZ = "AAAAAAAAAAAAAAAA";

function sifaci(o: string, h: string, e: number): Karakter {
  return {
    o, h, ad: "Şifacı", e, d: 0, k: 0, pa: 50,
    hl: [30, 50, 50, 12], hn: [], ev: { sifaliOt: 5 }, tk: 12, ta: 12,
    ms: { a: "sifaci", y: "", s: { sifaci: { a: "sifaci", kd: 0, hz: 0, cy: 0, sv: { "sifaci.sargiMerhem": 2 } } } },
  } as unknown as Karakter;
}

function ilanKur(fiyat: number, adet = 2) {
  const satici = sifaci("o1", "hesap-1", 1);
  satici.pa = 0;
  const alici = sifaci("o2", "hesap-2", 2);
  alici.pa = 200;
  const ek: EkonomiKaydi = { n: 1, il: [], is: [], lv: [], hs: [] };
  const hazir = hizmetHazirla(ek, satici, "yaraBak", adet, 12);
  assert.ok(hazir.ok, JSON.stringify(hazir));
  const ilan = hizmetIlanAc(ek, satici, `h${hazir.deger.stok.i}`, adet, fiyat, 12);
  assert.ok(ilan.ok, JSON.stringify(ilan));
  return { satici, alici, ek, id: `hi${ilan.deger.i}` };
}

test("O4 hizmet pazarı: küme dışında 3× fiyat serbest, armağan tavanına yazılmaz", () => {
  const taban = hizmetTarifiBul("yaraBak")!.fiyatTaban;
  const { satici, alici, ek, id } = ilanKur(taban * 3);
  const r = hizmetIlanIsle(ek, alici, satici, id, 1, 12);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(satici.pa, taban * 3);
  assert.equal(alici.hv, undefined);
  assert.equal(satici.ha, undefined);
});

test("O4 hizmet pazarı: ortak cihaz/IP izli alt hesapta tabandan sapma armağan tavanına çarpanlı sayılır", () => {
  const taban = hizmetTarifiBul("yaraBak")!.fiyatTaban;
  const { satici, alici, ek, id } = ilanKur(taban * 3);
  satici.kk = [IZ];
  alici.kk = ["BBBBBBBBBBBBBBBB", IZ];
  const r = hizmetIlanIsle(ek, alici, satici, id, 1, 12);
  assert.ok(r.ok, JSON.stringify(r));
  const hediye = (taban * 3 - taban) * PAZAR_KUME_CARPANI;
  assert.deepEqual(alici.hv, [12, hediye], "alıcı (veren) tavanı");
  assert.deepEqual(satici.ha, [12, hediye], "satıcı (alan) tavanı");
  assert.equal(r.deger.hizmetPuani, 0, "kümede hizmet puanı da yok");
});

test("O4 hizmet pazarı: küme tavanı doluysa satış reddedilir, akçe ve stok yerinde kalır", () => {
  const taban = hizmetTarifiBul("yaraBak")!.fiyatTaban;
  const { satici, alici, ek, id } = ilanKur(taban * 3);
  satici.kk = [IZ];
  alici.kk = [IZ];
  satici.ha = [12, HEDIYE_ALMA_AYLIK - 1];
  const once = { a: alici.pa, s: satici.pa };
  const r = hizmetIlanIsle(ek, alici, satici, id, 1, 12);
  assert.deepEqual(r, { ok: false, hata: "pompa_siniri" });
  assert.equal(alici.pa, once.a);
  assert.equal(satici.pa, once.s);
  assert.equal(ek.hi?.[0]?.n, 2);
});

test("O4 hizmet pazarı: kümede taban fiyatına satış serbest (hediye yok)", () => {
  const taban = hizmetTarifiBul("yaraBak")!.fiyatTaban;
  const { satici, alici, ek, id } = ilanKur(taban);
  satici.kk = [IZ];
  alici.kk = [IZ];
  const r = hizmetIlanIsle(ek, alici, satici, id, 2, 12);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(alici.hv, undefined);
});

function kur(): { k: Kasaba; a: Karakter; b: Karakter } {
  const k = testKasabasi("develi", 200);
  const a = oyuncuEkle(k, 1, k.ay - 13 * 12 - 2);
  const b = oyuncuEkle(k, 2, k.ay - 13 * 12 - 2);
  if (a.e === b.e) b.e = a.e + 1000;
  a.pa = 100;
  b.pa = 100;
  return { k, a, b };
}

test("O4 armağan: ayrı ocaktaki ortak izli alt hesaba armağan tavana iki kat sayılır ve nam getirmez", () => {
  const { k, a, b } = kur();
  a.kk = [IZ];
  b.kk = [IZ];
  const nam = a.nm[0]!;
  const t = teklifOlustur(k, a, b, { tur: "hediye", tutar: 10 }, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  assert.equal(a.hv?.[1], 20);
  assert.ok(teklifCevap(k, b, `t${t.deger.teklif.i}`, "kabul", {}, k.ay).ok);
  assert.equal(b.ha?.[1], 20);
  assert.equal(a.nm[0], nam);
  a.hv = [k.ay, HEDIYE_VERME_AYLIK - 15];
  a.hg = {};
  b.hg = {};
  k.ay += 3;
  a.hv = [k.ay, HEDIYE_VERME_AYLIK - 15];
  assert.deepEqual(teklifOlustur(k, a, b, { tur: "hediye", tutar: 8 }, k.ay), { ok: false, hata: "tavan_doldu" }, "8 × 2 > 15");
});

test("O4 borç ve iş: ortak izli (ayrı ocak, ayrı hesap) iki karakter arasında açılmaz; kabulde yeniden bakılır", () => {
  const { k, a, b } = kur();
  a.kk = [IZ];
  b.kk = [IZ];
  assert.deepEqual(teklifOlustur(k, a, b, { tur: "borc", yon: "ver", tutar: 30, vade: 2 }, k.ay), { ok: false, hata: "ayni_kume" });
  assert.deepEqual(teklifOlustur(k, a, b, { tur: "borc", yon: "iste", tutar: 30, vade: 2 }, k.ay), { ok: false, hata: "ayni_kume" });
  // İz teklif açıldıktan sonra ortaklaşırsa kabul reddedilir, emanet göndericide kalır (teklif açık).
  delete b.kk;
  const t = teklifOlustur(k, a, b, { tur: "borc", yon: "ver", tutar: 30, vade: 2 }, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  b.kk = [IZ];
  const paB = b.pa;
  assert.deepEqual(teklifCevap(k, b, `t${t.deger.teklif.i}`, "kabul", {}, k.ay), { ok: false, hata: "ayni_kume" });
  assert.equal(b.pa, paB);
  assert.ok(teklifCevap(k, a, `t${t.deger.teklif.i}`, "geri", {}, k.ay).ok);
  assert.equal(a.pa, 100, "geri çekilen emanet tam döner");
});

test("O4 ortaklık: kümedeki ortak payı armağan tavanının kalanıyla sınırlı ve tavana yazılır; akçe korunur", () => {
  const { k, a, b } = kur();
  assert.ok(meslekSec(a, "demirci", k.ay).ok);
  assert.ok(meslekSec(b, "oduncu", k.ay).ok);
  const t = teklifOlustur(k, a, b, { tur: "ortak", pay: 25, sure: 6 }, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  assert.ok(teklifCevap(k, b, `t${t.deger.teklif.i}`, "kabul", {}, k.ay).ok);
  a.kk = [IZ];
  b.kk = [IZ];
  b.ha = [k.ay, HEDIYE_ALMA_AYLIK - 3];
  const toplam = a.pa + b.pa;
  assert.deepEqual(ortakPayi(k, a, 100, k.ay), [{ ortak: b.o, akce: 3 }], "kalan alma tavanı 3");
  assert.equal(b.ha?.[1], HEDIYE_ALMA_AYLIK);
  assert.equal(a.hv?.[1], 3);
  assert.deepEqual(ortakPayi(k, a, 100, k.ay), [], "tavan dolu: pay yok");
  assert.equal(a.pa + b.pa, toplam);
  // Küme dışında eski kural: yalnız ortaklık tavanı.
  delete a.kk;
  delete b.kk;
  k.ay += 1;
  assert.deepEqual(ortakPayi(k, a, 200, k.ay), [{ ortak: b.o, akce: ORTAK_AYLIK_EN_COK }]);
});

test("O4 giriş izi: kurulum kimliği tuzlu özet olarak IP izinin önüne eklenir; ham değer izde yok", async () => {
  const sir = "test-sirri-0123456789abcdef";
  const kurulum = "Kq3vX9_aB-cD4eF5gH6iJ7kL8mN9oP0q";
  const iz = await girisIzleri(sir, "203.0.113.7", kurulum);
  assert.equal(iz.length, 2);
  assert.equal(iz[0], await izOzeti(sir, "cihaz", kurulum));
  assert.ok(!iz.some((x) => x.includes(kurulum) || x.includes("203.0.113")));
  // Aynı kurulum, farklı IP: ortak özet kalır (alt hesap aynı cihazda kümelenir).
  const iz2 = await girisIzleri(sir, "198.51.100.9", kurulum);
  assert.equal(iz2[0], iz[0]);
  assert.notEqual(iz2[1], iz[1]);
  // Kurulum yoksa yalnız IP (eski istemci).
  assert.equal((await girisIzleri(sir, "203.0.113.7")).length, 1);
});

test("Düşük 4: fazla adet hizmette yalnız gereken adet satılır ve ücretlendirilir; kalan ilanda durur", () => {
  const { satici, alici, ek, id } = ilanKur(6, 5);
  // Can 85: yara bakımı birim başına en az 10 can verir; iki adet yeter, beşi istenir.
  alici.hl = [85, 50, 50, 12];
  const r = hizmetIlanIsle(ek, alici, satici, id, 5, 12);
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual([r.deger.istenen, r.deger.adet, r.deger.tutar], [5, 2, 12]);
  assert.equal(alici.pa, 200 - 12);
  assert.equal(ek.hi?.[0]?.n, 3);
  assert.equal(satici.pa, 12);
});
