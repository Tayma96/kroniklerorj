// Sunucunun oyuncuya gönderdiği her metin anahtarı (olay, kayıt, hal nedeni), hata kodu ve mal/meslek/tarif kimliği
// istemci sözlüğünde 6 dilde, kendi cümlesiyle var mı? Denetim istemcinin gerçek çözüm işlevlerini çalıştırır
// (mobile/scripts/_smoke/online-metin-check.cjs); genel cümleye düşen anahtar da hatadır.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BASLANGIC_YILI } from "../src/saat.ts";

const iste = createRequire(import.meta.url);
let kurulu = true;
try { iste("../../mobile/node_modules/typescript/package.json"); } catch { kurulu = false; }

test("sunucu metinleri istemcide 6 dilde ve kendi cümlesiyle", { skip: kurulu ? false : "mobile/node_modules yok" }, async () => {
  const { denetle } = iste("../../mobile/scripts/_smoke/online-metin-check.cjs") as { denetle: (g: object) => Promise<{ sorunlar: string[] }> };
  const { sorunlar } = await denetle({});
  assert.deepEqual(sorunlar, []);
});

test("istemcinin takvim başlangıcı sunucununkiyle aynı", () => {
  const metin = readFileSync(new URL("../../mobile/lib/online/metin.ts", import.meta.url).pathname, "utf8");
  assert.equal(Number(/BASLANGIC_YILI = (\d+);/.exec(metin)?.[1]), BASLANGIC_YILI);
});
