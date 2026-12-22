// Hayrat ve meydan sofrası (O1): bedel, kademe, gösterge dengesi, gönül, bekleme, hata yolları.
import test from "node:test";
import assert from "node:assert/strict";
import { HAYRAT_BEDEL, HAYRAT_GONUL, HAYRAT_NAM, HAYRAT_TUTULAN, SOFRA_ARALIK_AY, SOFRA_BEDEL, SOFRA_GONUL, SOFRA_MORAL, hayratDonumu, hayratGorunumu, hayratIslem } from "../src/yerlesim/hayrat.ts";
import { GOSTERGE_DENGE, HAYRAT_DENGE_KADEME, gostergeDengesi, gostergeDonumu, gostergeOku, toplulukAl } from "../src/yerlesim/topluluk-kayit.ts";
import { halOngor } from "../src/yerlesim/hal.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function yetiskin(k: Kasaba, no: number, pa = 2000): Karakter {
  const c = oyuncuEkle(k, no, k.ay - 20 * 12);
  c.pa = pa;
  return c;
}
const kopya = (k: Kasaba, c: Karakter) => JSON.stringify([c, k.tl ?? null]);

test("hayrat: üç kademe bedelini öder, nam getirir, dördüncüsü yok; akçe eksiye düşmez", () => {
  const k = testKasabasi("develi", 10);
  const c = yetiskin(k, 1);
  for (let i = 0; i < HAYRAT_BEDEL.length; i++) {
    const pa = c.pa;
    const r = hayratIslem(k, c, { islem: "yaptir", tur: "cesme" }, k.ay + i);
    assert.ok(r.ok, JSON.stringify(r));
    assert.equal(r.deger.yanit.kademe, i + 1);
    assert.equal(r.deger.yanit.nam, HAYRAT_NAM);
    assert.equal(c.pa, pa - HAYRAT_BEDEL[i]!);
    assert.equal(r.deger.olaylar[0]!.k, "olay.hayrat.yapildi");
  }
  const once = kopya(k, c);
  assert.deepEqual(hayratIslem(k, c, { islem: "yaptir", tur: "cesme" }, k.ay), { ok: false, hata: "hayrat_tamam" });
  c.pa = HAYRAT_BEDEL[0]! - 1;
  assert.deepEqual(hayratIslem(k, c, { islem: "yaptir", tur: "imaret" }, k.ay), { ok: false, hata: "para_yok" });
  c.pa = JSON.parse(once)[0].pa;
  for (const g of [{ islem: "yaptir", tur: "saray" }, { islem: "yaptir", tur: "toString" }, { islem: "yik" }, {}]) {
    assert.deepEqual(hayratIslem(k, c, g, k.ay), { ok: false, hata: "gecersiz_istek" });
  }
  assert.equal(kopya(k, c), once, "hata hiçbir şeyi değiştirmez");
});

test("hayrat: 16 yaşından küçük yaptıramaz", () => {
  const k = testKasabasi("develi", 10);
  const c = oyuncuEkle(k, 1, k.ay - 15 * 12);
  c.pa = 1000;
  assert.deepEqual(hayratIslem(k, c, { islem: "yaptir", tur: "cesme" }, k.ay), { ok: false, hata: "yas_kapisi" });
  assert.deepEqual(hayratIslem(k, c, { islem: "sofra" }, k.ay), { ok: false, hata: "yas_kapisi" });
});

test("hayrat kasabaya kalıcı karşılık verir: ilgili göstergenin dengesi en yüksek kademeyle yükselir (toplanmaz)", () => {
  const k = testKasabasi("develi", 10);
  const [a, b] = [yetiskin(k, 1), yetiskin(k, 2)];
  hayratIslem(k, a, { islem: "yaptir", tur: "fener" }, k.ay);
  hayratIslem(k, a, { islem: "yaptir", tur: "fener" }, k.ay);
  hayratIslem(k, b, { islem: "yaptir", tur: "fener" }, k.ay);
  const tl = toplulukAl(k);
  assert.equal(gostergeDengesi(tl, "asayis"), GOSTERGE_DENGE + 2 * HAYRAT_DENGE_KADEME);
  assert.equal(gostergeDengesi(tl, "moral"), GOSTERGE_DENGE);
  for (let i = 0; i < 10; i++) gostergeDonumu(tl, k.ay + i);
  assert.equal(gostergeOku(k, "asayis"), GOSTERGE_DENGE + 2 * HAYRAT_DENGE_KADEME);
  assert.equal(gostergeOku(k, "moral"), GOSTERGE_DENGE);
});

test("sofra: moral ve herkese gönül; kişi üç ayda bir, kasabada ayda bir", () => {
  const k = testKasabasi("develi", 10);
  const [a, b] = [yetiskin(k, 1), yetiskin(k, 2)];
  const pa = a.pa;
  const r = hayratIslem(k, a, { islem: "sofra" }, k.ay);
  assert.ok(r.ok && r.deger.yanit.moral === SOFRA_MORAL);
  assert.equal(a.pa, pa - SOFRA_BEDEL);
  assert.deepEqual(hayratIslem(k, b, { islem: "sofra" }, k.ay), { ok: false, hata: "sofra_erken" });
  const once = [a, b].map((c) => halOngor(c, k.ay + 1).gonul);
  hayratDonumu(k, k.ay + 1);
  assert.deepEqual([a, b].map((c) => halOngor(c, k.ay + 1).gonul), once.map((x) => Math.min(100, x + SOFRA_GONUL)));
  assert.deepEqual(hayratIslem(k, a, { islem: "sofra" }, k.ay + SOFRA_ARALIK_AY - 1), { ok: false, hata: "sofra_erken" });
  assert.ok(hayratIslem(k, b, { islem: "sofra" }, k.ay + 1).ok);
  assert.equal(hayratGorunumu(k, a, k.ay + 1).sofra.acilisAy, k.ay + SOFRA_ARALIK_AY);
  assert.ok(hayratIslem(k, a, { islem: "sofra" }, k.ay + SOFRA_ARALIK_AY).ok);
});

test("hayır duası: yaptırana tür başına aylık gönül, başkasına değil", () => {
  const k = testKasabasi("develi", 10);
  const [a, b] = [yetiskin(k, 1), yetiskin(k, 2)];
  hayratIslem(k, a, { islem: "yaptir", tur: "cesme" }, k.ay);
  hayratIslem(k, a, { islem: "yaptir", tur: "imaret" }, k.ay);
  const [ga, gb] = [halOngor(a, k.ay).gonul, halOngor(b, k.ay).gonul];
  hayratDonumu(k, k.ay);
  assert.equal(halOngor(a, k.ay).gonul, Math.min(100, ga + 2 * HAYRAT_GONUL));
  assert.equal(halOngor(b, k.ay).gonul, gb);
});

test("hayrat kaydı sınırlı: dolunca yaşamayan sahibin en küçüğü düşer, hepsi yaşıyorsa reddedilir", () => {
  const k = testKasabasi("develi", 10);
  const c = yetiskin(k, 1);
  const s = yetiskin(k, 2);
  const tl = toplulukAl(k);
  tl.hy = Array.from({ length: HAYRAT_TUTULAN }, () => ({ o: s.o, ad: s.ad, t: "cesme" as const, k: 1, ay: 1 }));
  const pa = c.pa;
  assert.deepEqual(hayratIslem(k, c, { islem: "yaptir", tur: "fener" }, k.ay), { ok: false, hata: "hayrat_dolu" });
  assert.equal(c.pa, pa);
  tl.hy[5] = { o: "o999", ad: "Göçmüş", t: "imaret", k: 1, ay: 1 };
  assert.ok(hayratIslem(k, c, { islem: "yaptir", tur: "fener" }, k.ay).ok);
  assert.equal(tl.hy.length, HAYRAT_TUTULAN);
  assert.ok(!tl.hy.some((x) => x.o === "o999"));
});
