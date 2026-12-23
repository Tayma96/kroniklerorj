// Bağımsız test Y2: oyuncu evliliği gerçek (görücü kabulü iki kaydı birlikte yazar), ayrılma, ölüm, miras, çocuk.
import test from "node:test";
import assert from "node:assert/strict";
import { devirHesapla, devirUygula, esPayiEnCok } from "../src/yerlesim/devir.ts";
import { ENGEL_AYRILIK_AY, engelAyrilikHakki, engelKaldir, engelle } from "../src/yerlesim/engel.ts";
import { BOSANMA_SOGUMA_AY, bosan, dogumDonumu, DUGUN_BEDELI, evlilikKaydet, oyuncuEvlilikEngeli, silinenEsiCoz } from "../src/yerlesim/evlilik.ts";
import { yerelKapilar } from "../src/yerlesim/goc.ts";
import { hanedanGorunumu } from "../src/yerlesim/hanedan-gorunum.ts";
import { teklifCevap, teklifDonumu, teklifKimlikli, teklifOlustur, taraflarArasiIptal } from "./evlilik-yardimci.ts";
import { toplumAl } from "../src/yerlesim/toplum.ts";
import { GORUCU_GERI_BEKLEME, GORUCU_RET_BEKLEME } from "../src/yerlesim/teklif.ts";
import { ayniKume } from "../src/yerlesim/teveccuh.ts";
import { oyuncuOlumu } from "../src/yerlesim/yaslilik.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { cocukEkle, toplamAkce } from "./hanedan-yardimci.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function kur(yasA = 25, yasB = 24): { k: Kasaba; a: Karakter; b: Karakter } {
  const k = testKasabasi("develi", 400);
  const a = oyuncuEkle(k, 1, k.ay - yasA * 12);
  const b = oyuncuEkle(k, 2, k.ay - yasB * 12);
  for (const [i, x] of [a, b].entries()) {
    x.e = 9000 + i;
    x.an = x.ba = 0;
    x.pa = 100;
  }
  return { k, a, b };
}

function evlendir(k: Kasaba, a: Karakter, b: Karakter) {
  const t = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  const r = teklifCevap(k, b, teklifKimlikli(t.deger.teklif.i), "kabul", {}, k.ay);
  assert.ok(r.ok, JSON.stringify(r));
  return r.deger;
}

test("Y2: görücü kabulü iki tarafa evlilik yazar; bedel emanetten hazineye, akçe korunur; tekrar yazmaz", () => {
  const { k, a, b } = kur();
  const toplam = toplamAkce(k);
  const t = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(t.ok);
  assert.equal(a.pa, 100 - DUGUN_BEDELI, "bedel emanette");
  assert.equal(toplamAkce(k) + t.deger.teklif.e, toplam);
  const id = teklifKimlikli(t.deger.teklif.i);
  const r = teklifCevap(k, b, id, "kabul", {}, k.ay);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(a.hd?.es, b.o);
  assert.equal(b.hd?.es, a.o);
  assert.equal(toplamAkce(k), toplam);
  assert.equal(k.hd?.hz, DUGUN_BEDELI);
  const anahtar = r.deger.olaylar.map((x) => `${x.g}:${x.k}`);
  assert.ok(anahtar.includes(":olay.oyuncuEvlendi") && anahtar.includes(`${b.o}:olay.evlendin`) && anahtar.includes(`${a.o}:olay.teklif.kabul.gorucu`), anahtar.join());
  assert.deepEqual(teklifCevap(k, b, id, "kabul", {}, k.ay), { ok: false, hata: "teklif_kapandi" });
  assert.equal(k.hd?.hz, DUGUN_BEDELI);
  assert.equal(ayniKume(a, b), false, "evlilik hane kümesi kurmaz");
  assert.equal(hanedanGorunumu(k, a, k.ay, "tr").es?.ayrilabilir, true);
});

test("Y2: kapılar — yaş, evli, engel, küme, akraba, yaş farkı; ret ve süre dolumu bedeli iade eder", () => {
  const { k, a, b } = kur(25, 17);
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), "karsi_yas");
  assert.equal(oyuncuEvlilikEngeli(k, b, a, k.ay), "yas_kapisi");
  b.d = k.ay - 40 * 12;
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), "hedef_uygun_degil", "yaş farkı");
  b.d = k.ay - 24 * 12;
  a.kk = ["Z"];
  b.kk = ["Z"];
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), "ayni_kume");
  delete b.kk;
  b.hd = { h: "o9", n: 2, s: 1, at: [["o9", "x", 0, 1]] };
  a.hd = { h: "o8", n: 2, s: 1, at: [["o8", "x", 0, 1]], oe: ["o8", "o9"] };
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), "akraba_evlilik", "iki soydan ayrı hanedanlı kardeş");
  delete a.hd;
  delete b.hd;
  // Ret: iade.
  const t = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(t.ok);
  assert.ok(teklifCevap(k, b, teklifKimlikli(t.deger.teklif.i), "ret", {}, k.ay).ok);
  assert.equal(a.pa, 100);
  // Ret sonrası bekleme (O1) aşağıda ayrıca denenir; burada dolmuş sayılır.
  delete a.gb;
  // Engel: açık teklif düşer, bedel döner.
  const u = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(u.ok);
  assert.ok(engelle(toplumAl(k), b.o, a.o).ok);
  taraflarArasiIptal(k, b.o, a.o, k.ay);
  assert.equal(a.pa, 100);
  assert.equal(teklifCevap(k, b, teklifKimlikli(u.deger.teklif.i), "kabul", {}, k.ay).ok, false);
  delete toplumAl(k).eg[b.o];
  delete a.gb;
  // Süre dolumu.
  const v = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(v.ok);
  k.ay += 3;
  teklifDonumu(k, k.ay);
  assert.equal(a.pa, 100);
  // Kabul anında yeniden denetim: bu arada başkasıyla evlenen kişi.
  k.ay += GORUCU_GERI_BEKLEME;
  const w = teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  assert.ok(w.ok);
  const c = oyuncuEkle(k, 4, k.ay - 25 * 12);
  c.e = 9009;
  c.an = c.ba = 0;
  evlilikKaydet(k, a, c.o, k.ay);
  assert.deepEqual(teklifCevap(k, b, teklifKimlikli(w.deger.teklif.i), "kabul", {}, k.ay), { ok: false, hata: "karsi_evli" });
});

test("Y2: tek taraflı ayrılma iki kaydı çözer, vasiyetten çıkarır, soğuma yalnız ayrılana; göç kapısı açılır", () => {
  const { k, a, b } = kur();
  evlendir(k, a, b);
  assert.equal(yerelKapilar(k, b, k.ay).aile, false);
  b.hd!.vs = { paylar: [{ kime: a.o, oran: 100 }] };
  const para = [a.pa, b.pa];
  const r = bosan(a, b, k.ay);
  assert.ok(r.ok);
  assert.equal(yerelKapilar(k, b, k.ay).aile, true);
  assert.equal(a.hd?.es, undefined);
  assert.equal(b.hd?.es, undefined);
  assert.equal(b.hd?.vs, undefined, "eski eş vasiyetten düştü");
  assert.deepEqual([a.pa, b.pa], para);
  assert.deepEqual(r.deger.olaylar.map((x) => x.g), [b.o]);
  assert.deepEqual(bosan(a, b, k.ay), { ok: false, hata: "evli_degil" });
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), "bosanma_soguma");
  assert.equal(oyuncuEvlilikEngeli(k, b, a, k.ay), "karsi_evli", "soğuma öteki tarafa açık edilmez");
  k.ay += BOSANMA_SOGUMA_AY;
  assert.equal(oyuncuEvlilikEngeli(k, a, b, k.ay), undefined);
});

test("Y2: ölüm eşi dul bırakır; oyuncu eşin payı sınırlı, artan vârise, akçe korunur", () => {
  const { k, a, b } = kur();
  evlendir(k, a, b);
  a.pa = 5000;
  a.hd!.vs = { paylar: [{ kime: b.o, oran: 100 }] };
  const toplam = toplamAkce(k);
  oyuncuOlumu(k, a, k.ay);
  assert.equal(b.hd?.es, undefined, "dul");
  const p = devirHesapla(k, a.o, undefined, k.ay);
  assert.ok(p.ok);
  const once = b.pa;
  assert.ok(devirUygula(k, p.deger, k.ay).ok);
  assert.ok(b.pa - once <= esPayiEnCok(), `eş payı ${b.pa - once}`);
  assert.ok(b.pa - once > 0);
  assert.equal(toplamAkce(k), toplam);
  assert.equal(devirUygula(k, p.deger, k.ay).ok, false, "ikinci kez işlemez");
});

test("Y2: ortak çocuk iki ebeveynde görünür; birinin vârisi olunca ötekinin aday listesinden düşer, servet bir kez", () => {
  const { k, a, b } = kur(40, 38);
  evlendir(k, a, b);
  const c = cocukEkle(k, a, 16, 1);
  const c2 = cocukEkle(k, a, 14, 2);
  assert.deepEqual([a.hd?.co, b.hd?.co], [[c.i, c2.i], [c.i, c2.i]]);
  assert.deepEqual([...(c.oe ?? [])].sort(), [a.o, b.o]);
  a.pa = 300;
  b.pa = 200;
  const toplam = toplamAkce(k);
  oyuncuOlumu(k, a, k.ay);
  const p = devirHesapla(k, a.o, `n${c.i}`, k.ay);
  assert.ok(p.ok, JSON.stringify(p));
  const u = devirUygula(k, p.deger, k.ay);
  assert.ok(u.ok);
  const varis = u.deger.kar;
  assert.equal(toplamAkce(k), toplam);
  assert.deepEqual([...(varis.hd?.oe ?? [])].sort(), [a.o, b.o]);
  assert.equal(oyuncuEvlilikEngeli(k, { ...varis, d: k.ay - 20 * 12, k: b.k ? 0 : 1 } as Karakter, { ...b, d: k.ay - 22 * 12 } as Karakter, k.ay), "akraba_evlilik", "ebeveyniyle evlenemez");
  // b ölünce ortak çocuklardan yalnız ikincisi aday; ilk çocuk ikinci kez miras almaz.
  oyuncuOlumu(k, b, k.ay);
  const q = devirHesapla(k, b.o, undefined, k.ay);
  assert.ok(q.ok);
  assert.equal(q.deger.varis.id, `n${c2.i}`);
  assert.ok(!q.deger.kalemler.some((x) => x.tur === "pay" && x.kime === varis.o));
  const u2 = devirUygula(k, q.deger, k.ay);
  assert.ok(u2.ok);
  assert.equal(toplamAkce(k), toplam);
  const kardes = u2.deger.kar;
  assert.equal(oyuncuEvlilikEngeli(k, { ...varis, d: 0, k: 0 } as Karakter, { ...kardes, d: 0, k: 1 } as Karakter, k.ay), "akraba_evlilik", "iki soyun kardeşleri");
});

test("Y2: evli oyuncu çiftinde çocuk doğar (çift bir kez işlenir)", () => {
  const { k, a, b } = kur();
  evlendir(k, a, b);
  const o = dogumDonumu(k, k.ay, () => 0);
  assert.equal(o.filter((x) => x.k === "olay.oyuncuDogum").length, 1);
  assert.equal(a.hd?.co?.length, 1);
  assert.deepEqual(a.hd?.co, b.hd?.co);
});

test("Y2: hesabı silinen kişinin eşi evli kalmaz", () => {
  const { k, a, b } = kur();
  evlendir(k, a, b);
  silinenEsiCoz(a, b);
  assert.equal(b.hd?.es, undefined);
  assert.equal(b.hd?.ba, undefined, "kalan eşe soğuma yok");
});

test("O1: aynı kişiye görücü ret sonrası 3, geri alma ve süre dolumu sonrası 1 ay bekler; kalan ay döner, başkasına engel olmaz", () => {
  const { k, a, b } = kur();
  const ac = () => teklifOlustur(k, a, b, { tur: "gorucu" }, k.ay);
  const kapat = (cevap: "ret" | "geri") => {
    const t = ac();
    assert.ok(t.ok, JSON.stringify(t));
    assert.ok(teklifCevap(k, cevap === "ret" ? b : a, teklifKimlikli(t.deger.teklif.i), cevap, {}, k.ay).ok);
  };
  let gecti = 0;
  for (let i = 0; i < 50; i++) {
    const t = ac();
    if (!t.ok) continue;
    gecti++;
    teklifCevap(k, a, teklifKimlikli(t.deger.teklif.i), "geri", {}, k.ay);
  }
  assert.equal(gecti, 1, "aynı ayda ikinci görücü gitmez");
  assert.deepEqual(ac(), { ok: false, hata: "gorucu_bekleme", kalanAy: GORUCU_GERI_BEKLEME });
  assert.equal(a.pa, 100, "bedel döndü");
  k.ay += GORUCU_GERI_BEKLEME;
  kapat("ret");
  assert.deepEqual(ac(), { ok: false, hata: "gorucu_bekleme", kalanAy: GORUCU_RET_BEKLEME });
  k.ay += GORUCU_RET_BEKLEME - 1;
  assert.deepEqual(ac(), { ok: false, hata: "gorucu_bekleme", kalanAy: 1 });
  const c = oyuncuEkle(k, 5, k.ay - 24 * 12);
  c.k = b.k;
  c.e = 9050;
  c.an = c.ba = 0;
  const d = teklifOlustur(k, a, c, { tur: "gorucu" }, k.ay);
  assert.ok(d.ok, "başka kişiye bekleme yok");
  k.ay++;
  const t = ac();
  assert.ok(t.ok);
  k.ay = t.deger.teklif.sa + 1;
  teklifDonumu(k, k.ay);
  assert.deepEqual(ac(), { ok: false, hata: "gorucu_bekleme", kalanAy: b.dz ? GORUCU_RET_BEKLEME : GORUCU_GERI_BEKLEME });
});

test("Düşük 3: eşini en az bir aydır engelleyen beklemesiz ayrılır; yeni engel, kaldırılan engel ve engellenen taraf bekler", () => {
  const { k, a, b } = kur();
  evlendir(k, a, b);
  const t = toplumAl(k);
  assert.ok(engelle(t, a.o, b.o, k.ay).ok);
  assert.equal(engelAyrilikHakki(t, a.o, b.o, k.ay), false, "aynı ay hak yok");
  assert.equal(hanedanGorunumu(k, a, k.ay, "tr").es?.beklemesiz, false);
  k.ay += ENGEL_AYRILIK_AY;
  // Kaldırıp yeniden engellemek süreyi baştan başlatır; tekrar engelleme isteği süreyi değiştirmez.
  engelKaldir(t, a.o, b.o);
  assert.ok(engelle(t, a.o, b.o, k.ay).ok);
  assert.equal(engelAyrilikHakki(t, a.o, b.o, k.ay), false);
  k.ay += ENGEL_AYRILIK_AY;
  assert.ok(engelle(t, a.o, b.o, k.ay).ok);
  assert.equal(engelAyrilikHakki(t, a.o, b.o, k.ay), true);
  assert.equal(engelAyrilikHakki(t, b.o, a.o, k.ay), false, "engellenenin hakkı yok");
  assert.equal(hanedanGorunumu(k, a, k.ay, "tr").es?.beklemesiz, true);
  const r = bosan(a, b, k.ay, engelAyrilikHakki(t, a.o, b.o, k.ay));
  assert.ok(r.ok);
  assert.equal(r.deger.sonuc.sogumaAy, 0);
  assert.equal(hanedanGorunumu(k, a, k.ay, "tr").bosanmaKalan, 0);
  assert.equal(b.hd?.es, undefined);
});
