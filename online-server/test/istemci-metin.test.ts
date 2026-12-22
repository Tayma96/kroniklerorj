// Sunucunun oyuncuya gönderdiği her metin anahtarı (olay, kayıt, hal nedeni), hata kodu ve mal/meslek/tarif kimliği
// istemci sözlüğünde 6 dilde, kendi cümlesiyle var mı? Denetim istemcinin gerçek çözüm işlevlerini çalıştırır
// (mobile/scripts/_smoke/online-metin-check.cjs); genel cümleye düşen anahtar da hatadır.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const iste = createRequire(import.meta.url);
let kurulu = true;
try { iste("../../mobile/node_modules/typescript/package.json"); } catch { kurulu = false; }

test("sunucu metinleri istemcide 6 dilde ve kendi cümlesiyle", { skip: kurulu ? false : "mobile/node_modules yok" }, async () => {
  const { denetle } = iste("../../mobile/scripts/_smoke/online-metin-check.cjs") as { denetle: (g: object) => Promise<{ sorunlar: string[] }> };
  const { sorunlar } = await denetle({});
  assert.deepEqual(sorunlar, []);
});
