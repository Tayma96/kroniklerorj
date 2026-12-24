import test from "node:test";
import assert from "node:assert/strict";
import { oyuncuArabuluculukAl, toplumAl, type OyuncuArabuluculuk, type Toplum } from "../src/yerlesim/toplum.ts";
import { testKasabasi, oyuncuEkle } from "./kasaba-yardimci.ts";
import { olduMu } from "../src/yerlesim/hanedan.ts";

test("eski toplum kaydında oyuncu arabuluculuk defteri ilk erişimde açılır; NPC üçgen kaydı ayrıdır", () => {
  const k = testKasabasi("develi", 120);
  const eski = toplumAl(k);
  delete eski.oa;
  const npcUcgen = { n: 4, sz: [], at: [] };
  k.ug = npcUcgen as unknown as NonNullable<typeof k.ug>;

  const dosyalar = oyuncuArabuluculukAl(eski);
  assert.deepEqual(dosyalar, []);
  assert.equal(eski.oa, dosyalar);
  assert.equal(k.ug, npcUcgen, "NPC arabuluculuk/üçgen defteri değiştirilmez");
});

test("oyuncu arabuluculuk kaydı üç ayrı rıza ve sürümlü çift imza alanlarını taşır", () => {
  const t: OyuncuArabuluculuk = {
    i: 1,
    s: "o1",
    k: "o2",
    ar: "o3",
    d: "davet",
    rs: {},
    sv: 1,
    im: {},
    ac: 120,
    sa: 123,
  };
  const k = testKasabasi("develi", 120);
  const toplum = toplumAl(k);
  oyuncuArabuluculukAl(toplum).push(t);

  const okunan = oyuncuArabuluculukAl(toplum)[0]!;
  assert.equal(okunan.s, "o1");
  assert.equal(okunan.k, "o2");
  assert.equal(okunan.ar, "o3");
  assert.deepEqual(okunan.rs, {}, "katılım rızaları başlangıçta boş");
  assert.deepEqual(okunan.im, {}, "hiçbir taraf imzalamamış");
  assert.equal(okunan.sv, 1);
  assert.equal(okunan.d, "davet");
});

test("mevcut toplum kaydındaki başka alanlar arabuluculuk defteri açılırken korunur", () => {
  const k = testKasabasi("develi", 120);
  const t = toplumAl(k);
  t.hu.push({ g: "o1", h: "o2", ay: 118, d: "acik" });
  const husumet = structuredClone(t.hu);
  oyuncuArabuluculukAl(t);
  assert.deepEqual(t.hu, husumet);
});

import {
  oyuncuArabulucuTarafsizMi,
  oyuncuArabuluculukAc,
  oyuncuArabuluculukCevap,
  oyuncuArabuluculukDonumu,
  oyuncuArabuluculukGeriAl,
  oyuncuArabuluculukTaslak,
  oyuncuArabuluculukImzala,
  oyuncuArabuluculukUygula,
} from "../src/yerlesim/arabuluculuk-oyuncu.ts";

test("oyuncu arabuluculuk üç ayrı rıza olmadan taslağa geçmez", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 101), kk = oyuncuEkle(k, 102), ar = oyuncuEkle(k, 103);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  assert.equal(ac.deger.d, "davet");
  assert.ok(oyuncuArabuluculukCevap(k, s, String(ac.deger.i), "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukCevap(k, ar, String(ac.deger.i), "kabul", k.ay).ok);
  assert.equal(ac.deger.d, "davet", "karşı taraf kabul etmeden davet aşaması sürer");
  assert.ok(oyuncuArabuluculukCevap(k, kk, String(ac.deger.i), "kabul", k.ay).ok);
  assert.equal(ac.deger.d, "taslak");
});

test("arabulucu taraflardan biriyle aynı ocakta, dost veya açık husumetliyse reddedilir", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 111), kk = oyuncuEkle(k, 112), ar = oyuncuEkle(k, 113);
  assert.equal(oyuncuArabulucuTarafsizMi(k.tp, s, kk, ar), true);
  ar.e = s.e;
  assert.equal(oyuncuArabulucuTarafsizMi(k.tp, s, kk, ar), false);
  ar.e = 0;
  const tp = toplumAl(k);
  tp.ob.push({ a: s.o < ar.o ? s.o : ar.o, b: s.o < ar.o ? ar.o : s.o, d: "dost", ay: k.ay });
  assert.equal(oyuncuArabulucuTarafsizMi(tp, s, kk, ar), false);
});

test("arabuluculuk daveti taraflardan birinin reddiyle kapanır; diğer taraflar adına cevap verilemez", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 121), kk = oyuncuEkle(k, 122), ar = oyuncuEkle(k, 123);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  assert.deepEqual(oyuncuArabuluculukCevap(k, ar, String(ac.deger.i), "kabul", k.ay), { ok: true, deger: ac.deger });
  assert.deepEqual(oyuncuArabuluculukCevap(k, oyuncuEkle(k, 124), String(ac.deger.i), "kabul", k.ay), { ok: false, hata: "taraf_degil" });
  assert.ok(oyuncuArabuluculukCevap(k, kk, String(ac.deger.i), "ret", k.ay).ok);
  assert.equal(ac.deger.d, "ret");
});

test("arabuluculuk daveti cezasız düşer ve katılımcı kendi davetini geri çekebilir", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 131), kk = oyuncuEkle(k, 132), ar = oyuncuEkle(k, 133);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  assert.equal(oyuncuArabuluculukDonumu(k, ac.deger.sa + 1), 1);
  assert.equal(ac.deger.d, "dustu");

  const ac2 = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac2.ok);
  if (!ac2.ok) return;
  assert.ok(oyuncuArabuluculukGeriAl(k, ar, String(ac2.deger.i), k.ay).ok);
  assert.equal(ac2.deger.d, "geri");
});

test("aynı iki oyuncu arasında aynı anda ikinci açık arabuluculuk dosyası açılamaz", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 141), kk = oyuncuEkle(k, 142), ar = oyuncuEkle(k, 143), ar2 = oyuncuEkle(k, 144);
  assert.ok(oyuncuArabuluculukAc(k, s, kk, ar, k.ay).ok);
  assert.deepEqual(oyuncuArabuluculukAc(k, s, kk, ar2, k.ay), { ok: false, hata: "teklif_siniri" });
});

import { toplumDonumu } from "../src/yerlesim/toplum-donum.ts";

test("cevapsız oyuncu arabuluculuk daveti gerçek toplum ay dönümünde cezasız düşer", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 151), kk = oyuncuEkle(k, 152), ar = oyuncuEkle(k, 153);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  toplumDonumu(k, ac.deger.sa + 1);
  assert.equal(ac.deger.d, "dustu");
  assert.equal(ac.deger.kp, ac.deger.sa + 1);
});


test("arabulucu sürümlü uzlaşma taslağı oluşturur; iki tarafın güncel imzası olmadan onaylanmaz", () => {
  const k = testKasabasi("develi", 700);
  const s = oyuncuEkle(k, 161), kk = oyuncuEkle(k, 162), ar = oyuncuEkle(k, 163);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  assert.ok(oyuncuArabuluculukCevap(k, s, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukCevap(k, kk, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukCevap(k, ar, id, "kabul", k.ay).ok);
  assert.equal(ac.deger.d, "taslak");

  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 50, 0, "Zarar karşılığı ödeme", k.ay).ok);
  assert.equal(ac.deger.d, "imzaBekliyor");
  assert.equal(ac.deger.sv, 2);
  assert.deepEqual(ac.deger.uz, { s: 50, k: 0, not: "Zarar karşılığı ödeme" });
  assert.deepEqual(ac.deger.im, {});

  assert.deepEqual(oyuncuArabuluculukImzala(k, ar, id, 2), { ok: false, hata: "taraf_degil" });
  assert.deepEqual(oyuncuArabuluculukImzala(k, s, id, 1), { ok: false, hata: "teklif_gecersiz" });
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukImzala(k, s, id, 2).ok);
  assert.equal(ac.deger.d, "imzaBekliyor", "tek taraf imzalayınca dosya onaylanmaz");
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, 2).ok);
  assert.equal(ac.deger.d, "emanette");
  assert.equal(s.pa, 450, "şikâyetçi tutarı imza tamamlanınca emanete alınır");
  assert.equal(kk.pa, 500);
  assert.deepEqual(oyuncuArabuluculukUygula(k, ar, id, k.ay), { ok: false, hata: "taraf_degil" }, "arabulucu taraf olmadığı için emaneti uygulayamaz");
  assert.equal(ac.deger.d, "emanette");
  assert.ok(oyuncuArabuluculukUygula(k, s, id, k.ay).ok, "uzlaşmanın taraflarından biri uygulayabilir");
  assert.equal(ac.deger.d, "tamam");
  assert.equal(s.pa, 450);
  assert.equal(kk.pa, 550, "emanet karşı tarafa aktarılır");
  assert.equal(ac.deger.od?.uygulandi, 1);
  assert.equal(ac.deger.hs, undefined, "husumet kaydı yoksa çözüm sonucu işaretlenmez");
  const sondaS = s.pa, sondaK = kk.pa;
  assert.deepEqual(oyuncuArabuluculukUygula(k, kk, id, k.ay), { ok: false, hata: "teklif_kapandi" }, "ikinci tarafın tekrarı ikinci ödeme üretmez");
  assert.equal(s.pa, sondaS, "tekrar uygulama şikâyetçinin bakiyesini değiştirmez");
  assert.equal(kk.pa, sondaK, "tekrar uygulama karşı tarafın bakiyesini değiştirmez");
});

test("uzlaşma taslağı değişirse eski imzalar ve sürüm geçersizleşir", () => {
  const k = testKasabasi("develi", 710);
  const s = oyuncuEkle(k, 171), kk = oyuncuEkle(k, 172), ar = oyuncuEkle(k, 173);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 50, 10, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, 2).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 60, 10, undefined, k.ay).ok);
  assert.equal(ac.deger.sv, 3);
  assert.deepEqual(ac.deger.im, {}, "taslak değişince eski imzalar silinir");
  assert.equal(ac.deger.d, "imzaBekliyor");
});


test("emanete alma: taraflardan birinin bakiyesi yetmezse ikinci imza ve iki bakiye de değişmez", () => {
  const k = testKasabasi("develi", 720);
  const s = oyuncuEkle(k, 181), kk = oyuncuEkle(k, 182), ar = oyuncuEkle(k, 183);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 60, 0, undefined, k.ay).ok);
  s.pa = 50; kk.pa = 1000;
  assert.ok(oyuncuArabuluculukImzala(k, s, id, 2).ok);
  const onceS = s.pa, onceK = kk.pa;
  assert.deepEqual(oyuncuArabuluculukImzala(k, kk, id, 2), { ok: false, hata: "para_yok" });
  assert.equal(ac.deger.d, "imzaBekliyor");
  assert.equal(ac.deger.im.k, undefined);
  assert.equal(s.pa, onceS, "şikâyetçinin bakiyesi kısmen kesilmez");
  assert.equal(kk.pa, onceK, "karşı tarafın bakiyesi de değişmez");
});


test("imza öncesi her katılımcı taslaktan çekilebilir; ilk imzadan sonra tek taraflı çekilme kapanır", () => {
  const k = testKasabasi("develi", 730);
  const s = oyuncuEkle(k, 191), kk = oyuncuEkle(k, 192), ar = oyuncuEkle(k, 193);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 40, 0, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukGeriAl(k, kk, id, k.ay).ok);
  assert.equal(ac.deger.d, "geri");

  const ac2 = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac2.ok);
  if (!ac2.ok) return;
  const id2 = String(ac2.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id2, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id2, 40, 0, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id2, 2).ok);
  assert.deepEqual(oyuncuArabuluculukGeriAl(k, kk, id2, k.ay), { ok: false, hata: "teklif_kapandi" });
});


test("imzalı uzlaşma üç ay içinde uygulanmazsa emanet iki tarafa iade edilir ve tekrar ödeme yapılamaz", () => {
  const k = testKasabasi("develi", 740);
  const s = oyuncuEkle(k, 201), kk = oyuncuEkle(k, 202), ar = oyuncuEkle(k, 203);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.equal(ac.deger.sonAy, k.ay + 3);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  assert.equal(s.pa, 380);
  assert.equal(kk.pa, 420);
  assert.equal(oyuncuArabuluculukDonumu(k, ac.deger.sonAy! + 1), 1);
  assert.equal(ac.deger.d, "iptal");
  assert.equal(ac.deger.od?.iade, 1);
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
  assert.equal(oyuncuArabuluculukDonumu(k, ac.deger.sonAy! + 2), 0, "emanet ikinci kez iade edilmez");
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
});


test("uzlaşma vadesi dolduktan sonra ikinci imza emanet kesintisi oluşturamaz", () => {
  const k = testKasabasi("develi", 750);
  const s = oyuncuEkle(k, 211), kk = oyuncuEkle(k, 212), ar = oyuncuEkle(k, 213);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.deepEqual(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv, ac.deger.sonAy! + 1), { ok: false, hata: "teklif_kapandi" });
  assert.equal(ac.deger.d, "dustu", "vadesi geçen taslak kapanır");
  assert.equal(ac.deger.kp, ac.deger.sonAy! + 1);
  assert.equal(ac.deger.od, undefined);
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
});


test("taslak sunulurken arabulucu tarafsızlığı ve engel ilişkileri yeniden doğrulanır", () => {
  const k = testKasabasi("develi", 760);
  const s = oyuncuEkle(k, 221), kk = oyuncuEkle(k, 222), ar = oyuncuEkle(k, 223);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  k.tp!.eg[ar.o] = [s.o];
  assert.deepEqual(oyuncuArabuluculukTaslak(k, ar, id, 100, 0, undefined, k.ay), { ok: false, hata: "engelli" });
  assert.equal(ac.deger.d, "taslak");
  assert.equal(ac.deger.uz, undefined);
});


test("vadesi dolan tek imzalı uzlaşma kapanır; emanete alınmayan para değişmez", () => {
  const k = testKasabasi("develi", 770);
  const s = oyuncuEkle(k, 231), kk = oyuncuEkle(k, 232), ar = oyuncuEkle(k, 233);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.equal(ac.deger.d, "imzaBekliyor");
  assert.equal(oyuncuArabuluculukDonumu(k, ac.deger.sonAy! + 1), 1);
  assert.equal(ac.deger.d, "dustu");
  assert.equal(ac.deger.kp, ac.deger.sonAy! + 1);
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
  assert.deepEqual(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv), { ok: false, hata: "teklif_kapandi" });
  assert.deepEqual(oyuncuArabuluculukTaslak(k, ar, id, 100, 0, undefined, ac.deger.sonAy! + 2), { ok: false, hata: "teklif_kapandi" });
});




test("emanet uygulaması kalıcı kayıtta iki güncel imza ve tutar eşleşmesini yeniden doğrular", () => {
  const k = testKasabasi("develi", 790);
  const s = oyuncuEkle(k, 251), kk = oyuncuEkle(k, 252), ar = oyuncuEkle(k, 253);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  assert.equal(ac.deger.d, "emanette");
  const sOnce = s.pa, kOnce = kk.pa;

  ac.deger.im.k = ac.deger.sv - 1;
  assert.deepEqual(oyuncuArabuluculukUygula(k, s, id, k.ay), { ok: false, hata: "teklif_gecersiz" });
  assert.equal(s.pa, sOnce);
  assert.equal(kk.pa, kOnce);
  assert.equal(ac.deger.d, "emanette");

  ac.deger.im.k = ac.deger.sv;
  ac.deger.od!.k = ac.deger.uz!.k + 1;
  assert.deepEqual(oyuncuArabuluculukUygula(k, s, id, k.ay), { ok: false, hata: "teklif_gecersiz" });
  assert.equal(s.pa, sOnce);
  assert.equal(kk.pa, kOnce);
  assert.equal(ac.deger.d, "emanette");
});

test("imzalı uzlaşmada taraf ölürse ay dönümünde iki emanet de terekeye iade edilir", () => {
  const k = testKasabasi("develi", 780);
  const s = oyuncuEkle(k, 241), kk = oyuncuEkle(k, 242), ar = oyuncuEkle(k, 243);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  assert.equal(s.pa, 380);
  assert.equal(kk.pa, 420);

  s.hd = { h: s.o, n: 1, s: 0, ol: k.ay };
  assert.equal(olduMu(s), true);
  assert.equal(oyuncuArabuluculukDonumu(k, k.ay), 1);
  assert.equal(ac.deger.d, "iptal");
  assert.equal(ac.deger.od?.iade, 1);
  assert.equal(s.pa, 500, "ölen tarafın payı tereke kaydında kalır");
  assert.equal(kk.pa, 500, "sağ kalan tarafın yatırdığı tutar da iade edilir");
  assert.equal(oyuncuArabuluculukDonumu(k, k.ay + 1), 0, "iade tekrarlanmaz");
});



test("arabulucu imzalı uzlaşmadan sonra ölürse tarafların anlaşması geçerliliğini korur", () => {
  const k = testKasabasi("develi", 797);
  const s = oyuncuEkle(k, 261), kk = oyuncuEkle(k, 262), ar = oyuncuEkle(k, 263);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  ar.hd = { h: ar.o, n: 1, s: 0, ol: k.ay };
  assert.equal(oyuncuArabuluculukDonumu(k, k.ay), 0, "arabulucunun ölümü imzalı emanetin iadesini tetiklemez");
  assert.equal(ac.deger.d, "emanette");
  assert.ok(oyuncuArabuluculukUygula(k, s, id, k.ay).ok);
  assert.equal(ac.deger.d, "tamam");
  assert.equal(s.pa, 460, "şikâyetçi kendi ödediği tutarın ardından karşı tarafın payını alır");
  assert.equal(kk.pa, 540, "karşı taraf da imzalı uzlaşma tutarını alır");
});

test("ilk imzadan sonra taraf ölürse ikinci imza emanet kesintisi yapmadan dosyayı düşürür", () => {
  const k = testKasabasi("develi", 795);
  const s = oyuncuEkle(k, 256), kk = oyuncuEkle(k, 257), ar = oyuncuEkle(k, 258);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  s.hd = { h: s.o, n: 1, s: 0, ol: k.ay };
  assert.deepEqual(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv), { ok: false, hata: "teklif_kapandi" });
  assert.equal(ac.deger.d, "dustu");
  assert.equal(ac.deger.od, undefined, "ikinci imza emanet kesintisini başlatmaz");
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
});

test("taraf öldükten sonra uygulama isteği ödeme yerine emaneti iade ederek kapatır", () => {
  const k = testKasabasi("develi", 790);
  const s = oyuncuEkle(k, 251), kk = oyuncuEkle(k, 252), ar = oyuncuEkle(k, 253);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  s.hd = { h: s.o, n: 1, s: 0, ol: k.ay };
  assert.ok(oyuncuArabuluculukUygula(k, kk, id, k.ay).ok);
  assert.equal(ac.deger.d, "iptal");
  assert.equal(ac.deger.od?.iade, 1);
  assert.equal(s.pa, 500);
  assert.equal(kk.pa, 500);
});


test("bozuk emanet kaydı vade veya ölüm kaynaklı iadede bakiye değiştiremez", () => {
  const hazirla = (no: number) => {
    const k = testKasabasi("develi", no);
    const s = oyuncuEkle(k, no + 1), kk = oyuncuEkle(k, no + 2), ar = oyuncuEkle(k, no + 3);
    const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
    assert.ok(ac.ok);
    if (!ac.ok) throw new Error("arabuluculuk açılamadı");
    const id = String(ac.deger.i);
    for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
    s.pa = 500;
    kk.pa = 500;
    assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 120, 80, undefined, k.ay).ok);
    assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
    assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
    assert.equal(ac.deger.d, "emanette");
    return { k, s, kk, d: ac.deger };
  };

  const vade = hazirla(810);
  const vadeS = vade.s.pa, vadeK = vade.kk.pa;
  vade.d.od!.s = -1;
  assert.equal(oyuncuArabuluculukDonumu(vade.k, vade.d.sonAy! + 1), 0);
  assert.equal(vade.s.pa, vadeS, "geçersiz negatif emanet şikâyetçinin bakiyesini değiştirmez");
  assert.equal(vade.kk.pa, vadeK, "geçersiz emanet karşı tarafın bakiyesini değiştirmez");
  assert.equal(vade.d.d, "emanette", "geçersiz kayıt sessizce kapatılmaz");

  const olum = hazirla(820);
  const olumS = olum.s.pa, olumK = olum.kk.pa;
  olum.d.im.k = olum.d.sv - 1;
  olum.s.hd = { h: olum.s.o, n: 1, s: 0, ol: olum.k.ay };
  assert.equal(oyuncuArabuluculukDonumu(olum.k, olum.k.ay), 0);
  assert.equal(olum.s.pa, olumS, "eski imzalı emanet ölüm iadesinde bakiye değiştirmez");
  assert.equal(olum.kk.pa, olumK);
  assert.equal(olum.d.d, "emanette", "imzası bozuk emanet inceleme için kilitli kalır");
});


test("imzalı oyuncu uzlaşması iki yönlü açık husumeti kaldırır ve düşman işaretlerini temizler", () => {
  const k = testKasabasi("develi", 830);
  const s = oyuncuEkle(k, 271), kk = oyuncuEkle(k, 272), ar = oyuncuEkle(k, 273);
  const tp = toplumAl(k);
  tp.hu.push(
    { g: s.o, h: kk.o, ay: k.ay - 2, d: "acik" },
    { g: kk.o, h: s.o, ay: k.ay - 1, d: "acik" },
  );
  s.tn[kk.o] = "dusman";
  kk.tn[s.o] = "dusman";
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  s.pa = 500; kk.pa = 500;
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 80, 40, "Meydandaki husumeti bitirme", k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, ac.deger.sv).ok);
  assert.ok(oyuncuArabuluculukUygula(k, s, id, k.ay).ok);
  assert.equal(ac.deger.d, "tamam");
  assert.equal(ac.deger.hs, 1);
  assert.ok(tp.hu.every((h) => h.d === "kalkti"), "iki tarafın ayrı ilanları da kapanır");
  assert.ok(tp.hu.every((h) => h.ka === k.ay), "kaldırılma ayı kaydedilir");
  assert.equal(s.tn[kk.o], "tanidik");
  assert.equal(kk.tn[s.o], "tanidik");
  assert.equal(tp.hu.filter((h) => h.d === "acik").length, 0);
});

test("S8: uzlaşma notu tek satıra iner, yasak sözcük maskelenir, uzunluk temiz metinle ölçülür", async () => {
  const { MASKE } = await import("../src/han/filtre.ts");
  const k = testKasabasi("develi", 700);
  const s = oyuncuEkle(k, 171), kk = oyuncuEkle(k, 172), ar = oyuncuEkle(k, 173);
  const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
  assert.ok(ac.ok);
  if (!ac.ok) return;
  const id = String(ac.deger.i);
  for (const x of [s, kk, ar]) assert.ok(oyuncuArabuluculukCevap(k, x, id, "kabul", k.ay).ok);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 10, 0, "ilk satır\n\n\nikinci  satır‮ kahpe", k.ay).ok);
  assert.equal(ac.deger.uz?.not, `ilk satır ikinci satır ${MASKE}`);
  // Görünmez karakterlerle şişirilmiş not temizlenince sınır içindeyse kabul edilir.
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 11, 0, "a".repeat(200) + "​".repeat(100), k.ay).ok);
  assert.deepEqual(oyuncuArabuluculukTaslak(k, ar, id, 12, 0, "b".repeat(241), k.ay), { ok: false, hata: "gerekce_gecersiz" });
});

test("uzlaşma farkı aylık aktarım sayacına yazılır: anlaşmalı iki kişi arasında sınırsız akçe geçmez", () => {
  const k = testKasabasi("develi", 500);
  const s = oyuncuEkle(k, 901), kk = oyuncuEkle(k, 902), ar = oyuncuEkle(k, 903);
  s.pa = kk.pa = 5000;
  const dosya = () => {
    const ac = oyuncuArabuluculukAc(k, s, kk, ar, k.ay);
    assert.ok(ac.ok, JSON.stringify(ac));
    if (!ac.ok) throw new Error();
    for (const x of [ar, kk]) assert.ok(oyuncuArabuluculukCevap(k, x, String(ac.deger.i), "kabul", k.ay).ok);
    if (ac.deger.d === "davet") assert.ok(oyuncuArabuluculukCevap(k, s, String(ac.deger.i), "kabul", k.ay).ok);
    return ac.deger;
  };
  const d = dosya(), id = String(d.i);
  assert.deepEqual(oyuncuArabuluculukTaslak(k, ar, id, 3000, 0, undefined, k.ay), { ok: false, hata: "deger_sinir_disi" });
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id, 540, 500, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id, d.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id, d.sv).ok);
  assert.ok(oyuncuArabuluculukUygula(k, s, id, k.ay).ok);
  assert.deepEqual([s.pa, kk.pa], [4960, 5040]);
  // Aynı ay ikinci dosya: kalan 20 akçeyi aşan fark ikinci imzada durur, akçe kilitlenmez.
  const e = dosya(), id2 = String(e.i);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id2, 21, 0, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id2, e.sv).ok);
  assert.deepEqual(oyuncuArabuluculukImzala(k, kk, id2, e.sv), { ok: false, hata: "aktarim_siniri" });
  assert.equal(s.pa, 4960);
  assert.ok(oyuncuArabuluculukTaslak(k, ar, id2, 20, 0, undefined, k.ay).ok);
  assert.ok(oyuncuArabuluculukImzala(k, s, id2, e.sv).ok);
  assert.ok(oyuncuArabuluculukImzala(k, kk, id2, e.sv).ok);
});
