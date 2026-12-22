import test from "node:test";
import assert from "node:assert/strict";
import { seviyeVer } from "../src/yerlesim/beceri.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { CESIT_EKSILEN_EN_COK, CESIT_GEREKEN, CESIT_PENCERE, cesitYaz, kapiCesidi } from "../src/yerlesim/cesit.ts";
import { AZALAN_PENCERE_KENDI, KAPI_MUSTERI_AYLIK, KAPI_UCRETI, KAPI_ZANAAT_AYLIK, ONARIM_CIKTI, TEMEL_CIKTI, USTA_IS_CIKTI, firsatMaliyeti, kapiUcreti, temelIsOnizleme, temelIsYap } from "../src/yerlesim/temel-is.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const hicKimse = () => 0;

function hazir(k: Kasaba, meslek?: string, no = 1): Karakter {
  const c = oyuncuEkle(k, no, k.ay - 16 * 12);
  c.tk = 18;
  c.ta = k.ay;
  if (meslek) meslekSec(c, meslek, k.ay);
  return c;
}

test("demirci odun kesebilir: sade çıktı, odunculuk tecrübesi yazılır", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  const r = temelIsYap(c, "odun", hicKimse, k.ay);
  assert.ok(r.ok);
  assert.equal(r.deger.mal, "odun");
  assert.equal(r.deger.adet, TEMEL_CIKTI);
  assert.equal(r.deger.usta, false);
  assert.equal(r.deger.hizmet, 1);
  assert.equal(c.ms?.s.oduncu?.hz, 1);
  assert.equal(c.ev?.odun, TEMEL_CIKTI);
  assert.equal(c.tk, 17);
});

test("mesleksiz 16 yaşındaki de temel iş yapar", () => {
  const k = testKasabasi();
  const c = hazir(k);
  assert.ok(temelIsYap(c, "tas", hicKimse, k.ay).ok);
});

test("oduncu kendi işinde hizmet kazanır; sert odun ayrı usta işidir (düğüm ister, temel çıktının yerine geçmez)", () => {
  const k = testKasabasi();
  const c = hazir(k, "oduncu");
  const r = temelIsYap(c, "odun", hicKimse, k.ay);
  assert.ok(r.ok && r.deger.hizmet === 1);
  assert.deepEqual(temelIsYap(c, "sertOdun", hicKimse, k.ay), { ok: false, hata: "dugum_kapali" });
  seviyeVer(c, "oduncu.baltacilik", 2);
  const u = temelIsYap(c, "sertOdun", hicKimse, k.ay);
  assert.ok(u.ok);
  assert.equal(u.deger.mal, "sertOdun");
  assert.equal(u.deger.adet, USTA_IS_CIKTI);
  assert.equal(u.deger.usta, true);
  const o = temelIsYap(c, "odun", hicKimse, k.ay);
  assert.ok(o.ok && o.deger.mal === "odun", "odun kesmek yine odun verir");
});

test("ana mesleğin kendi işinde azalan getiri penceresi kısa (2 ay); başkasının işinde 6 ay; sonraki verim önizlenir", () => {
  const k = testKasabasi();
  const o = hazir(k, "oduncu");
  const d = hazir(k, "demirci", 2);
  for (const c of [o, d]) {
    const r = temelIsYap(c, "odun", hicKimse, k.ay);
    assert.ok(r.ok);
    assert.equal(r.deger.sonraki, 1, "önizleme: ikinci kez 1");
  }
  assert.equal(temelIsYap(o, "odun", hicKimse, k.ay + AZALAN_PENCERE_KENDI).ok && o.ev?.odun, TEMEL_CIKTI * 2, "oduncu 2 ay sonra tam verim");
  const dr = temelIsYap(d, "odun", hicKimse, k.ay + AZALAN_PENCERE_KENDI);
  assert.ok(dr.ok);
  assert.equal(dr.deger.adet, 1, "demirci 6 aylık pencerede");
  const on = temelIsOnizleme(o, hicKimse, k.ay + AZALAN_PENCERE_KENDI);
  const odun = on.find((x) => x.is === "odun")!;
  assert.deepEqual([odun.adet, odun.sonraki, odun.pencere], [1, 1, AZALAN_PENCERE_KENDI]);
});

test("basit onarım: herkese açık, demircilik tecrübesi; aşınmış aracın sayacı düşer; araç yoksa arac_yok", () => {
  const k = testKasabasi();
  const c = hazir(k, "ciftci");
  assert.deepEqual(temelIsYap(c, "onarim", hicKimse, k.ay), { ok: false, hata: "arac_yok" });
  c.ev = { alet: 1 };
  c.as = { alet: 3 };
  const r = temelIsYap(c, "onarim", hicKimse, k.ay);
  assert.ok(r.ok);
  assert.deepEqual(r.deger.onarim, { mal: "alet", kullanim: 3 - ONARIM_CIKTI, omur: 4 });
  assert.equal(c.ms?.s.demirci?.hz, 1, "demircilik tecrübesi");
  assert.equal(c.ev.alet, 1, "araç envanterde kalır");
  const f = firsatMaliyeti(c, "onarim", hicKimse, k.ay);
  assert.equal(f.kalemler.find((x) => x.k === "bu_is")?.d, 7, "1 kullanımın payı: 25 ÷ 4, yukarı");
});

test("azalan getiri: 3, 1, 1, sonra verim yok (takat harcanmaz); 7 ay sonra yeniden 3", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  const adetler = [1, 2, 3].map(() => {
    const r = temelIsYap(c, "odun", hicKimse, k.ay);
    return r.ok ? r.deger.adet : -1;
  });
  assert.deepEqual(adetler, [3, 1, 1]);
  const tk = c.tk;
  assert.deepEqual(temelIsYap(c, "odun", hicKimse, k.ay), { ok: false, hata: "verim_yok" });
  assert.equal(c.tk, tk);
  // Başka bir temel iş etkilenmez.
  const t = temelIsYap(c, "tas", hicKimse, k.ay);
  assert.ok(t.ok && t.deger.adet === 3);
  const r = temelIsYap(c, "odun", hicKimse, k.ay + 7);
  assert.ok(r.ok && r.deger.adet === 3);
});

test("takat yoksa iş yapılmaz ve envanter değişmez", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  c.tk = 0;
  assert.deepEqual(temelIsYap(c, "odun", hicKimse, k.ay), { ok: false, hata: "takat_yok" });
  assert.equal(c.ev?.odun, undefined);
});

test("bilinmeyen iş ve 12 yaş kapısı", () => {
  const k = testKasabasi();
  const c = hazir(k);
  assert.deepEqual(temelIsYap(c, "hazine", hicKimse, k.ay), { ok: false, hata: "eylem_gecersiz" });
  const kucuk = oyuncuEkle(k, 2);
  assert.deepEqual(temelIsYap(kucuk, "odun", hicKimse, k.ay), { ok: false, hata: "yas_kapisi" });
});

test("fırsat maliyeti görünür: demircide meslekte kalemi negatif, oduncuda yok", () => {
  const k = testKasabasi();
  const d = hazir(k, "demirci");
  const f = firsatMaliyeti(d, "odun", hicKimse, k.ay);
  assert.equal(f.kalemler.reduce((a, x) => a + x.d, 0), f.toplam);
  const meslekte = f.kalemler.find((x) => x.k === "meslekte");
  assert.ok(meslekte && meslekte.d < 0);
  const o = hazir(k, "oduncu", 2);
  assert.equal(firsatMaliyeti(o, "odun", hicKimse, k.ay).kalemler.some((x) => x.k === "meslekte"), false);
});


test("Y2 runtime temel iş çıktısı ve azalan getiri penceresi uygulanır", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  const p = { TEMEL_CIKTI: 5, AZALAN_PENCERE_IS: 2 };
  const ilk = temelIsYap(c, "odun", hicKimse, k.ay, p);
  assert.ok(ilk.ok);
  assert.equal(ilk.deger.adet, 5);
  const ikinci = temelIsYap(c, "odun", hicKimse, k.ay, p);
  assert.ok(ikinci.ok);
  assert.equal(ikinci.deger.adet, 2);
  const pencereSonrasi = temelIsYap(c, "odun", hicKimse, k.ay + 2, p);
  assert.ok(pencereSonrasi.ok);
  assert.equal(pencereSonrasi.deger.adet, 5);
});

test("O3 kapı müşterisi: hizmet mesleğinin ana erbabı ayda en çok KAPI_MUSTERI_AYLIK müşteriden ücret alır", () => {
  const k = testKasabasi();
  const c = hazir(k, "hanci");
  const once = c.pa;
  const u = kapiUcreti(c, "misafir", hicKimse, k.ay)!;
  assert.deepEqual([u.birim, u.kalan, u.tavan, u.tam, u.cesit.eksilen, u.tedarik], [KAPI_UCRETI[0], KAPI_MUSTERI_AYLIK, KAPI_MUSTERI_AYLIK, KAPI_MUSTERI_AYLIK, 0, null]);
  for (let i = 0; i < KAPI_MUSTERI_AYLIK; i++) {
    const r = temelIsYap(c, "misafir", hicKimse, k.ay);
    assert.ok(r.ok && r.deger.ucret === KAPI_UCRETI[0], JSON.stringify(r));
  }
  assert.equal(c.pa, once + KAPI_MUSTERI_AYLIK * KAPI_UCRETI[0]!);
  assert.equal(temelIsOnizleme(c, hicKimse, k.ay).find((x) => x.is === "misafir")!.ucret!.kalan, 0);
  const pa = c.pa;
  temelIsYap(c, "misafir", hicKimse, k.ay);
  assert.equal(c.pa, pa, "kota dolunca ücret yok");
  assert.equal(kapiUcreti(c, "misafir", hicKimse, k.ay + 2)!.kalan, KAPI_MUSTERI_AYLIK, "ara verilince tam");
  // Ö9 (22 Aralık): ertesi ay aynı iş üst üste yapılmış sayılır, bir müşteri eksilir (önce hep tamdı).
  assert.equal(kapiUcreti(c, "misafir", hicKimse, k.ay + 1)!.kalan, KAPI_MUSTERI_AYLIK - 1);
  assert.ok(temelIsYap(c, "misafir", hicKimse, k.ay + 1).ok);
});

test("O3: yan meslek ve başka mesleğin yamağı ücret almaz; takat bitince ücret de yok", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  assert.equal(kapiUcreti(c, "hastaBak", hicKimse, k.ay), null);
  const pa = c.pa;
  const r = temelIsYap(c, "hastaBak", hicKimse, k.ay);
  assert.ok(r.ok && r.deger.ucret === undefined);
  assert.equal(c.pa, pa);
  const s = hazir(k, "sifaci", 2);
  s.tk = 0;
  const once = s.pa;
  assert.deepEqual(temelIsYap(s, "hastaBak", hicKimse, k.ay), { ok: false, hata: "takat_yok" });
  assert.equal(s.pa, once);
});

test("Ö9 çeşit: üst üste aynı hizmet müşteri eksiltir (en çok bir), iki farklı iş yapan tam alır; kayıp yoktur", () => {
  const k = testKasabasi();
  const c = hazir(k, "ozan");
  for (const ay of [1, 2, 3, 4]) assert.ok(temelIsYap(c, "ezber", hicKimse, ay).ok);
  const tek = kapiUcreti(c, "ezber", hicKimse, 5)!;
  assert.deepEqual([tek.tavan, tek.tam, tek.cesit], [KAPI_MUSTERI_AYLIK - CESIT_EKSILEN_EN_COK, KAPI_MUSTERI_AYLIK, { ustUste: 2, farkli: 0, gereken: CESIT_GEREKEN, eksilen: CESIT_EKSILEN_EN_COK }]);
  // Çeşit aynı ay sayılır: başka bir temel iş ve bir tarif/hizmet izi müşteriyi hemen geri getirir.
  assert.ok(temelIsYap(c, "odun", hicKimse, 5).ok);
  cesitYaz(c, "hizmet", "gorev", 5);
  cesitYaz(c, "hizmet", "gorev", 5);
  assert.deepEqual(c.tz!["hizmet:gorev"], [5], "ayda bir iz");
  assert.equal(kapiUcreti(c, "ezber", hicKimse, 5)!.tavan, KAPI_MUSTERI_AYLIK);
  assert.equal(kapiCesidi(c, "ezber", 5 + CESIT_PENCERE).farkli, 0, "eski çeşit düşer");
  cesitYaz(c, "tarif", "murekkep", 40);
  assert.equal(c.tz!["hizmet:gorev"], undefined, "eski iz temizlenir (kayıt büyümez)");
});

test("Ö9 zanaat kapısı: girdisini üreten oyuncu yokken müşteri gelir, her tedarikçi oyuncu bir müşteri eksiltir", () => {
  const k = testKasabasi();
  const c = hazir(k, "demirci");
  const say = (n: number) => (m: string) => (m === "oduncu" ? n : 0);
  const u = kapiUcreti(c, "koruk", say(0), k.ay)!;
  assert.deepEqual([u.tavan, u.tedarik], [KAPI_ZANAAT_AYLIK, { meslek: "oduncu", sayi: 0 }]);
  assert.equal(kapiUcreti(c, "koruk", say(1), k.ay)!.tavan, KAPI_ZANAAT_AYLIK - 1);
  assert.equal(kapiUcreti(c, "koruk", say(9), k.ay), null);
  const pa = c.pa;
  for (let i = 0; i < 6; i++) temelIsYap(c, "koruk", say(0), k.ay);
  assert.equal(c.pa, pa + KAPI_ZANAAT_AYLIK * KAPI_UCRETI[0]!, "aylık tavan");
});
