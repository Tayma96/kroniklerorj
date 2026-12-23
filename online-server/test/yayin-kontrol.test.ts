import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// @ts-ignore düz JS betiği
import { yayinHatalari } from "../scripts/yayin-kontrol.mjs";

test("iletişim adresi boş ya da bozuksa üretim dağıtımı durur", () => {
  assert.equal(yayinHatalari('[vars]\nILETISIM_EPOSTA = ""').length, 1);
  assert.equal(yayinHatalari('# ILETISIM_EPOSTA = "a@b.co"').length, 1);
  assert.equal(yayinHatalari('ILETISIM_EPOSTA = "adres yok"').length, 1);
  assert.deepEqual(yayinHatalari('ILETISIM_EPOSTA = "iletisim@example.com" # açık adres'), []);
});

test("denetim hem npm run deploy'a hem üretim iş akışına bağlı, deneme dağıtımını durdurmaz", () => {
  const paket = JSON.parse(readFileSync(new URL("../package.json", import.meta.url).pathname, "utf8"));
  assert.match(paket.scripts.predeploy, /yayin-kontrol\.mjs/);
  const akis = readFileSync(new URL("../../.github/workflows/deploy-online-server.yml", import.meta.url).pathname, "utf8");
  assert.match(akis, /if: inputs\.hedef == 'production'\n\s+run: node online-server\/scripts\/yayin-kontrol\.mjs/);
});
