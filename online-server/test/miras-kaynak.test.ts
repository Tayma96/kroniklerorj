// Bağımsız test 3, Y5 ve kuşku 2: ortak çocuğun emanetiyle sınırsız miras geçmez; vâris NPC'nin oyuncu evliliği
// kapılardan geçmiyorsa devirde çözülür. Önizleme ile uygulama aynı planı verir, akçe korunur.
import test from "node:test";
import assert from "node:assert/strict";
import { devirHesapla, devirUygula, esPayiEnCok, HAZINE, type DevirPlani } from "../src/yerlesim/devir.ts";
import { BOSANMA_SOGUMA_AY, bosanmaKalan, evlilikKaydet } from "../src/yerlesim/evlilik.ts";
import { hanedanDonumu } from "../src/yerlesim/hanedan-donum.ts";
import { oyuncuOlumu } from "../src/yerlesim/yaslilik.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { cocukEkle, toplamAkce } from "./hanedan-yardimci.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function kur() {
  const k = testKasabasi("develi", 400);
  const a = oyuncuEkle(k, 1, k.ay - 50 * 12);
  const b = oyuncuEkle(k, 2, k.ay - 48 * 12);
  for (const [i, x] of [a, b].entries()) {
    x.e = 9000 + i;
    x.an = x.ba = 0;
    x.pa = 100;
  }
  evlilikKaydet(k, a, b.o, k.ay);
  const c1 = cocukEkle(k, a, 16, 1);
  const c2 = cocukEkle(k, a, 14, 2);
  return { k, a, b, c1, c2 };
}
function devret(k: Kasaba, olu: Karakter, varis: string): { plan: DevirPlani; kar: Karakter } {
  oyuncuOlumu(k, olu, k.ay);
  const toplam = toplamAkce(k);
  const p = devirHesapla(k, olu.o, varis, k.ay);
  assert.ok(p.ok, JSON.stringify(p));
  assert.deepEqual(devirHesapla(k, olu.o, varis, k.ay), p, "önizleme kararlı");
  const u = devirUygula(k, p.deger, k.ay);
  assert.ok(u.ok);
  assert.equal(toplamAkce(k), toplam, "akçe korunur");
  return { plan: p.deger, kar: u.deger.kar };
}
const emanetKalemi = (p: DevirPlani) => p.kalemler.filter((x) => x.tur === "emanet" || x.tur === "emanetIade");

test("Y5: ortak çocuğa bırakılan servet öteki ebeveyne en çok eş payı kadar geçer; artanı bırakanın vârisine döner", () => {
  const { k, a, b, c1, c2 } = kur();
  a.pa = 10_000;
  a.hd!.vs = { varis: `n${c2.i}`, paylar: [{ kime: `n${c1.i}`, oran: 100 }] };
  const ilk = devret(k, a, `n${c2.i}`);
  assert.equal(k.hd!.em[c1.i], 9000);
  assert.deepEqual(k.hd!.emk![c1.i], { [a.h]: 9000 });
  const bPara = b.pa;
  const son = devret(k, b, `n${c1.i}`);
  assert.deepEqual(emanetKalemi(son.plan), [
    { tur: "emanet", akce: esPayiEnCok() },
    { tur: "emanetIade", kime: ilk.kar.o, ad: ilk.kar.ad, akce: 9000 - esPayiEnCok() },
  ]);
  assert.ok(son.kar.pa <= bPara + esPayiEnCok());
  assert.equal(k.hd!.em[c1.i], undefined);
  assert.equal(k.hd!.emk![c1.i], undefined);
});

test("Y5: kendi hanesinden gelen emanet sınırsız; kaynağın karakteri yoksa artan hazineye", () => {
  const { k, a, b, c1, c2 } = kur();
  a.pa = 5000;
  a.hd!.vs = { varis: `n${c2.i}`, paylar: [{ kime: `n${c1.i}`, oran: 100 }] };
  const { kar: v } = devret(k, a, `n${c2.i}`);
  // Aynı hesabın ikinci ölümü: vârisi kardeşi c1 (yaş 16) olur, bütün emanet kendi hanesinindir.
  v.hd!.ak = [c1.i];
  const { plan } = devret(k, v, `n${c1.i}`);
  assert.deepEqual(emanetKalemi(plan), [{ tur: "emanet", akce: 4500 }]);

  const y = kur();
  y.a.pa = 5000;
  y.a.hd!.vs = { varis: `n${y.c2.i}`, paylar: [{ kime: `n${y.c1.i}`, oran: 100 }] };
  devret(y.k, y.a, `n${y.c2.i}`);
  y.k.sakin = y.k.sakin.filter((s) => s.h !== y.a.h);
  const son = devret(y.k, y.b, `n${y.c1.i}`);
  assert.deepEqual(emanetKalemi(son.plan)[1], { tur: "emanetIade", kime: HAZINE, akce: 4500 - esPayiEnCok() });
  assert.ok(b.pa >= 0);
});

test("Y5: kaynağı yazılmamış eski emanet: ortak çocukta sınırlı, yalnız kendi çocuğunda sınırsız; ölen NPC'nin izi silinir", () => {
  const { k, a, b, c1, c2 } = kur();
  devret(k, a, `n${c2.i}`);
  k.hd!.em[c1.i] = 700;
  delete k.hd!.emk;
  const p = devirHesapla(k, b.o, `n${c1.i}`, k.ay);
  assert.ok(p.ok);
  assert.equal(emanetKalemi(p.deger)[0]!.tur === "emanet" && (emanetKalemi(p.deger)[0] as { akce: number }).akce, esPayiEnCok());
  c1.oe = [b.o];
  const q = devirHesapla(k, b.o, `n${c1.i}`, k.ay);
  assert.ok(q.ok);
  assert.deepEqual(emanetKalemi(q.deger), [{ tur: "emanet", akce: 700 }]);
  k.hd!.emk = { 99999: { x: 5 } };
  k.hd!.em[99999] = 5;
  const hz = k.hd!.hz;
  hanedanDonumu(k, k.ay);
  assert.equal(k.hd!.hz >= hz + 5, true);
  assert.equal(k.hd!.emk[99999], undefined);
});

test("Kuşku 2: vâris NPC'nin oyuncu evliliği kapıdan geçmezse beklemesiz çözülür ve eşe olay düşer; geçerse sürer", () => {
  for (const ayniKume of [true, false]) {
    const { k, a, c1 } = kur();
    c1.d = k.ay - 24 * 12;
    const d = oyuncuEkle(k, 3, k.ay - 25 * 12);
    d.k = c1.k ? 0 : 1;
    d.an = d.ba = 0;
    d.e = 9100;
    evlilikKaydet(k, d, `n${c1.i}`, k.ay);
    if (ayniKume) a.kk = d.kk = ["z"];
    oyuncuOlumu(k, a, k.ay);
    const p = devirHesapla(k, a.o, `n${c1.i}`, k.ay);
    assert.ok(p.ok);
    assert.equal(p.deger.kalemler.some((x) => x.tur === "esAyrilir"), ayniKume);
    const u = devirUygula(k, p.deger, k.ay);
    assert.ok(u.ok);
    const v = u.deger.kar;
    assert.equal(v.hd?.es, ayniKume ? undefined : d.o);
    assert.equal(d.hd?.es, ayniKume ? undefined : v.o);
    assert.deepEqual([bosanmaKalan(v, k.ay), bosanmaKalan(d, k.ay)], [0, 0]);
    assert.deepEqual(u.deger.ekOlaylar.map((x) => [x.k, x.g]), ayniKume ? [["olay.evlilikDustu", d.o]] : []);
  }
  assert.ok(BOSANMA_SOGUMA_AY > 0);
});
