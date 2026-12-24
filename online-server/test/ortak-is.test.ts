// Davetle gelen arkadaş ilk gün davet edeniyle ortak tek küçük iş yapar (yerlesim/ortak-is.ts); dostluk ilk gün açıktır.
import assert from "node:assert/strict";
import test from "node:test";
import { ORTAK_IS_AKCE, ortakIsAc, ortakIsDonumu, ortakIsGorunumu, ortakIsYap } from "../src/yerlesim/ortak-is.ts";
import { OGRENME_SURESI_AY } from "../src/yerlesim/ogrenme.ts";
import { KAPI_UCRETI } from "../src/yerlesim/temel-is.ts";
import { toplumKimligiTasi } from "../src/yerlesim/teklif.ts";
import { dunyaKur } from "./dunya-yardimci.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

test("davetli ilk gün: iş açılır, iki yarı ayrı ayrı yapılır, ücret iki tarafa bir kez; dostluk da ilk gün", async () => {
  const d = await dunyaKur();
  const ali = await d.oyuncu("Ali");
  ali.yetiskin();
  const kod = (await ali.post("/v1/davet", {})).g.kod as string;
  const ece = await d.oyuncu("Ece", { cins: "kadın", davet: kod, ip: "9.9.9.9" });
  const goster = async (p: typeof ali) => (await p.get("/v1/yerlesim")).g.ben.ortakIsler;
  assert.deepEqual(await goster(ece), [{ kisi: { id: ali.id, ad: "Ali" }, davetli: true, benim: false, onun: false, takat: 1, akce: ORTAK_IS_AKCE }]);
  assert.equal((await goster(ali))[0].davetli, false);
  const yap = (p: typeof ali, kisi: string, istekNo?: string) => p.post("/v1/ayak-isi", { is: "ortak", kisi, ...(istekNo ? { istekNo } : {}) });
  const [a0, e0] = [ali.kar().pa, ece.kar().pa];
  const r1 = await yap(ece, ali.id);
  assert.equal(r1.d, 200, JSON.stringify(r1.g));
  assert.deepEqual([r1.g.bitti, r1.g.akce], [false, 0]);
  assert.equal((await yap(ece, ali.id)).g.hata, "ortak_is_yapildi");
  const r2 = await yap(ali, ece.id, "ortak-istek-0001");
  assert.deepEqual([r2.g.bitti, r2.g.akce], [true, ORTAK_IS_AKCE]);
  assert.deepEqual((await yap(ali, ece.id, "ortak-istek-0001")).g, r2.g, "aynı istek ikinci ücret yazmaz");
  assert.deepEqual([ali.kar().pa - a0, ece.kar().pa - e0], [ORTAK_IS_AKCE, ORTAK_IS_AKCE]);
  assert.equal((await yap(ali, ece.id)).g.hata, "ortak_is_yok");
  assert.deepEqual(await goster(ece), []);
  // 12 yaşındaki davetli ilk gün dost olabilir; iş teklifi yaşı değişmez.
  assert.equal((await ece.post("/v1/dostluk", { hedef: ali.id, islem: "iste" })).d, 200);
  const dost = await ali.post("/v1/dostluk", { hedef: ece.id, islem: "kabul" });
  assert.equal(dost.g.bag, "dost", JSON.stringify(dost.g));
  assert.equal((await ali.post("/v1/teklif", { hedef: ece.id, tur: "hediye", akce: 1 })).g.hata, "yas_kapisi");
});

test("farm kapısı değil: aynı küme ücretsiz, davet edene ayda bir ücret, davetliye ömürde bir; engel ve süre kapatır", () => {
  const k = testKasabasi("develi", 400);
  const e = oyuncuEkle(k, 1, k.ay - 240);
  const yeni = [2, 3, 4, 5].map((i) => oyuncuEkle(k, i, k.ay - 144));
  for (const [i, x] of [e, ...yeni].entries()) { x.e = 90_000 + i; k.sakin.find((s) => s.o === x.o)!.e = x.e; }
  for (const x of yeni) assert.ok(ortakIsAc(k, x, e.ad, k.ay));
  assert.equal(ortakIsAc(k, yeni[0]!, e.ad, k.ay), undefined, "aynı davetliye ikinci iş yok");
  assert.equal(ortakIsAc(k, yeni[0]!, "Olmayan", k.ay), undefined);
  const bitir = (x: typeof e) => {
    e.tk = x.tk = 10;
    const [p, q] = [e.pa, x.pa];
    assert.ok(ortakIsYap(k, x, e, k.ay).ok);
    assert.ok(ortakIsYap(k, e, x, k.ay).ok);
    return [e.pa - p, x.pa - q];
  };
  for (const x of [e, yeni[0]!]) x.kk = ["iz-1"];
  assert.deepEqual(bitir(yeni[0]!), [0, 0], "ortak cihaz izi");
  assert.deepEqual(bitir(yeni[1]!), [ORTAK_IS_AKCE, ORTAK_IS_AKCE]);
  assert.deepEqual(bitir(yeni[2]!), [0, ORTAK_IS_AKCE], "davet eden aynı ay ikinci ücreti almaz");
  assert.ok(ORTAK_IS_AKCE < KAPI_UCRETI[0]!, "takat başına temel işin altında");
  // Vâris: iş kimlikle taşınır. Engel gizler. Süre dolunca cezasız silinir.
  assert.equal(ortakIsGorunumu(k, yeni[3]!.o, k.ay).length, 1);
  k.tp!.eg[e.o] = [yeni[3]!.o];
  assert.equal(ortakIsGorunumu(k, yeni[3]!.o, k.ay).length, 0);
  assert.deepEqual(ortakIsYap(k, yeni[3]!, e, k.ay), { ok: false, hata: "ortak_is_yok" });
  toplumKimligiTasi(k, yeni[3]!.o, "o99");
  assert.ok(k.tp!.oi!.some((x) => x.d === "o99"));
  ortakIsDonumu(k, k.ay + OGRENME_SURESI_AY);
  assert.equal(k.tp!.oi, undefined);
});
