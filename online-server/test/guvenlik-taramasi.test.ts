// Yayın öncesi güvenlik taraması (docs/yayin/guvenlik.md, 17 Aralık) düzeltmelerinin testleri.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ZarYapilandirmaHatasi, zarSirriAyarla } from "../src/yerlesim/zar-sirri.ts";
import { duelloCoz } from "../src/yerlesim/duello.ts";
import type { Karakter } from "../src/yerlesim/tipler.ts";

// O1: oyuncunun tetiklediği zarlar sırlı tohumdan gelir; herkesçe bilinen FNV tohumu (tohumlu) kullanılmaz.
const OYUNCU_ZARLARI: [string, string][] = [
  ["src/yerlesim/motor.ts", '"eylem"'],
  ["src/yerlesim/ucgen.ts", '"ucgen"'],
  ["src/yerlesim/teklif.ts", '"ucgen"'],
  ["src/yerlesim/teklif.ts", '"isKalite"'],
  ["src/yerlesim/duello.ts", '"duello"'],
  ["src/mulk/uretim-emri.ts", '"atolye"'],
  ["src/yerlesim/casus.ts", '"casus"'],
  ["src/yerlesim/soylenti.ts", '"soylenti"'],
];

test("O1: oyuncu eylemi, üçgen (kışkırt/katıl/arabulucu), iş kalitesi, düello, atölye emri, casus ve söylenti zarları sirliZar'dan", () => {
  for (const [dosya, tohum] of OYUNCU_ZARLARI) {
    const metin = readFileSync(new URL(`../${dosya}`, import.meta.url).pathname, "utf8");
    assert.ok(!metin.includes(`tohumlu(${tohum}`), `${dosya}: ${tohum} sırsız tohumla atılıyor`);
    assert.ok(metin.includes(`sirliZar(${tohum}`), `${dosya}: ${tohum} sırlı zar değil`);
  }
});

test("O1: ZAR_SIRRI yokken (yedek izni de yoksa) oyuncu zarı kapalı kalır (yapilandirma_eksik kuralı)", () => {
  try {
    zarSirriAyarla(undefined);
    assert.throws(() => duelloCoz({} as Karakter, {} as Karakter, 1, "t"), ZarYapilandirmaHatasi);
  } finally {
    zarSirriAyarla(undefined, true);
  }
});
