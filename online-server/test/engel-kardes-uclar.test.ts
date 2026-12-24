// Engel iki yönde kapatır: hizmet satın alma, bekleyen ısmarlama (ücret iade), özel oda görüşmesi. Üç kişilik
// arabuluculukta küme izi (ortak cihaz/IP) öbür uçlarla aynı ölçülür.
import assert from "node:assert/strict";
import test from "node:test";
import { hizmetIlanAc } from "../src/yerlesim/hizmet-pazari.ts";
import { hizmetTarifiBul } from "../src/yerlesim/hizmet-tarif.ts";
import { oyuncuArabuluculukAc, oyuncuArabulucuTarafsizMi } from "../src/yerlesim/arabuluculuk-oyuncu.ts";
import { ekonomiAl } from "../src/yerlesim/pazar-tahta.ts";
import { toplumAl } from "../src/yerlesim/toplum.ts";
import { dunyaKur } from "./dunya-yardimci.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

test("engelleme: hizmet alınamaz, bekleyen ısmarlamanın ücreti döner, görüşme daveti düşer", async () => {
  const d = await dunyaKur();
  const [a, b] = [await d.oyuncu("Satan"), await d.oyuncu("Alan", { cins: "kadın" })];
  for (const p of [a, b]) p.yetiskin();
  const k = d.kasaba();
  const t = hizmetTarifiBul("turku")!;
  (ekonomiAl(k).hs ??= []).push({ i: 900, h: t.id, o: a.id, n: 2, q: "o", ay: k.ay, sa: k.ay + 3 } as never);
  const il = hizmetIlanAc(ekonomiAl(k), a.kar(), "h900", 2, t.fiyatTaban, k.ay);
  assert.ok(il.ok, JSON.stringify(il));
  toplumAl(k).og = [{ o: a.id, d: [[b.id, 0]], b: 0, s: Number.MAX_SAFE_INTEGER, n: 0 }];
  const pa0 = b.kar().pa;
  const ism = await b.post("/v1/ismarlama", { hedef: a.id, mal: "odun", adet: 1, sure: 2, ucret: 2 });
  assert.equal(ism.d, 200, JSON.stringify(ism.g));
  assert.equal(b.kar().pa, pa0 - 2);

  assert.equal((await a.post("/v1/engelle", { hedef: b.id })).d, 200);
  assert.equal(b.kar().pa, pa0, "kilitli ücret döner");
  assert.equal((await a.post("/v1/ismarlama/cevap", { ismarlama: ism.g.ismarlama.id, cevap: "kabul" })).g.hata, "ismarlama_kapandi");
  assert.equal((await b.post("/v1/barinma/gorusme", { islem: "kabul", hedef: a.id })).g.hata, "gorusme_yok");
  const ilan = ((await b.get("/v1/hizmet")).g.ilanlar as { id: string; engel: string | null }[])[0]!;
  assert.equal(ilan.engel, "engelli");
  assert.equal((await b.post("/v1/hizmet/satin-al", { ilan: ilan.id, adet: 1 })).g.hata, "engelli");
  assert.equal((await a.post("/v1/engelle", { hedef: b.id, islem: "kaldir" })).d, 200);
  const satin = await b.post("/v1/hizmet/satin-al", { ilan: ilan.id, adet: 1 });
  assert.equal(satin.d, 200, JSON.stringify(satin.g));
});

test("oyuncu arabuluculuğu: ortak cihaz izi taşıyan arabulucu tarafsız sayılmaz", () => {
  const k = testKasabasi("develi", 500);
  const [s, kk, ar] = [oyuncuEkle(k, 101), oyuncuEkle(k, 102), oyuncuEkle(k, 103)];
  assert.equal(oyuncuArabulucuTarafsizMi(k.tp, s, kk, ar), true);
  for (const x of [s, ar]) x.kk = ["iz-1"];
  assert.equal(oyuncuArabulucuTarafsizMi(k.tp, s, kk, ar), false);
  assert.deepEqual(oyuncuArabuluculukAc(k, s, kk, ar, k.ay), { ok: false, hata: "ayni_kume" });
});
