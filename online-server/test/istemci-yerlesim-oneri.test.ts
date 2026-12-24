// Yeni oyuncuya az sayıda canlı yerleşim önerilir; davet edenin yerleşimi ilk sıradadır (mobile/lib/online/yerlesim-oneri.ts).
import assert from "node:assert/strict";
import test from "node:test";
import { ONERI_EN_COK, onerilenler } from "../../mobile/lib/online/yerlesim-oneri.ts";

const y = (id: string, nufus: number, han = 0, tur = "kasaba", evKapasite = 60) => ({ id, ad: id, tur, evKapasite, npc: 100, nufus, hanZiyaretci: han, bosMeslek: 5 }) as never;
const dunya = (...l: never[]) => [{ id: "b", ad: "b", yerlesimler: l }] as never;
const id = (l: { id: string }[]) => l.map((x) => x.id);

test("canlı yerler önce, en çok üç; dolu ve boş yer önerilmez", () => {
  assert.deepEqual(id(onerilenler(dunya(y("bos", 0), y("az", 3), y("canli", 8, 6), y("sessiz", 14), y("dolu", 60, 20), y("tek", 1)))), ["canli", "sessiz", "az"]);
  assert.equal(ONERI_EN_COK, 3);
});

test("davet edenin yerleşimi dolu da olsa ilk; yinelenmez", () => {
  const d = dunya(y("canli", 8, 6), y("eden", 60), y("az", 3), y("tek", 1));
  assert.deepEqual(id(onerilenler(d, "eden")), ["eden", "canli", "az"]);
  assert.deepEqual(id(onerilenler(d, "az")), ["az", "canli", "tek"]);
});

test("dünya boşken tek şehir önerilir; hepsi doluysa öneri yok", () => {
  assert.deepEqual(id(onerilenler(dunya(y("koy", 0, 0, "koy", 25), y("sehir", 0, 0, "sehir", 150)))), ["sehir"]);
  assert.deepEqual(onerilenler(dunya(y("dolu", 60))), []);
});
