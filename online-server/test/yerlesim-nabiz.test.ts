// Yerleşim önerisi (17 Aralık denetimi): YerlesimDO ayda bir nabız yollar (oyuncusuz meslek, hana uğrayan oyuncu);
// /v1/dunya özeti bunu taşır. Kurulmamış yerleşim: bütün meslekler boş, han ziyaretçisi 0; bayat nabız sayılmaz.
import test from "node:test";
import assert from "node:assert/strict";
import { doDepo } from "../src/depo.ts";
import { MESLEK_IDLERI } from "../src/icerik/meslekler.ts";
import { dunyaOzeti, NABIZ_ESKIME_AY, yerlesimNabizYaz } from "../src/mantik.ts";
import { AY_MS } from "../src/saat.ts";
import { sahteDepolama } from "./yardimci.ts";

test("yerleşim nabzı: özet taşır, doğrulanır, bayatı han ziyaretçisini sıfırlar", async () => {
  const depo = doDepo(sahteDepolama());
  const simdi = Date.UTC(2027, 0, 10);
  const bul = async (id: string, an = simdi) => (await dunyaOzeti(depo, an)).beylikler.flatMap((b) => b.yerlesimler).find((y) => y.id === id)!;
  assert.deepEqual([(await bul("develi")).bosMeslek, (await bul("develi")).hanZiyaretci], [MESLEK_IDLERI.length, 0], "kurulmamış yerleşim");
  assert.equal((await yerlesimNabizYaz(depo, "develi", 4, 3, simdi)).ok, true);
  assert.deepEqual([(await bul("develi")).bosMeslek, (await bul("develi")).hanZiyaretci], [4, 3]);
  assert.deepEqual(await yerlesimNabizYaz(depo, "yok", 1, 1, simdi), { ok: false, hata: "yerlesim_gecersiz" });
  assert.deepEqual(await yerlesimNabizYaz(depo, "develi", -1, 1, simdi), { ok: false, hata: "gecersiz_istek" });
  assert.deepEqual(await yerlesimNabizYaz(depo, "develi", 1.5, 1, simdi), { ok: false, hata: "gecersiz_istek" });
  assert.equal((await bul("develi", simdi + (NABIZ_ESKIME_AY + 1) * AY_MS)).hanZiyaretci, 0, "bayat nabız");
});
