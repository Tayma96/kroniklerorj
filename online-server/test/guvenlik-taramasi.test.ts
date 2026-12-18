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

test("Y1: kalıcı test kovası pencere sonunda yenilenir, biçimsiz anahtarı reddeder, süresi geçmiş sayaçları budar", async () => {
  const { bellekDepo } = await import("../src/depo.ts");
  const { TEST_KOVA_ONEK, testKovaSay } = await import("../src/yonetim/test-kova.ts");
  const depo = bellekDepo();
  const liste = async <T,>(onek: string, sinir: number, sonra?: string) => {
    const l = [...depo.veri.keys()].filter((a) => a.startsWith(onek) && (!sonra || a > sonra)).sort().slice(0, sinir);
    return new Map(l.map((a) => [a, depo.veri.get(a) as T]));
  };
  const say = (anahtar: string, simdi: number) => testKovaSay(depo, liste, { anahtar, pencereMs: 60_000, sinir: 2 }, simdi);
  const izin = async (a: string, t: number) => { const r = await say(a, t); assert.ok(r.ok); return r.deger.izin; };
  assert.equal(await izin("ip:AAAAAAAAAAAAAAAA", 0), true);
  assert.equal(await izin("ip:AAAAAAAAAAAAAAAA", 1), true);
  assert.equal(await izin("ip:AAAAAAAAAAAAAAAA", 2), false);
  assert.equal(await izin("ip:AAAAAAAAAAAAAAAA", 60_000), true, "pencere yenilenir");
  assert.deepEqual(await say("ip:203.0.113.1", 0), { ok: false, hata: "gecersiz_istek" }, "ham IP kabul edilmez");
  // Bir saat sonra yeni anahtar yazımı eskiyi budar.
  assert.equal(await izin("cihaz:BBBBBBBBBBBBBBBB", 60_000 + 3_600_000), true);
  assert.equal(depo.veri.has(TEST_KOVA_ONEK + "ip:AAAAAAAAAAAAAAAA"), false);
});

test("D3: işletme ve lonca/zaviye adı (adDogrula) bitişik ve 6 dilli süzgeçten geçer; masum adlar geçer", async () => {
  const { isletmeAdiCoz } = await import("../src/mulk/isletme.ts");
  const { adDogrula } = await import("../src/ad.ts");
  for (const kotu of ["Si Kik Dükkânı", "Pezevenk Hanı", "Fuck Atölyesi"]) assert.deepEqual(isletmeAdiCoz(kotu), { ok: false, hata: "ad_yasak" }, kotu);
  for (const iyi of ["Demirci Ahmet", "Sıkı Tezgâh", "Kasap Mehmet", "Gökçe Han"]) assert.equal(isletmeAdiCoz(iyi).ok, true, iyi);
  assert.deepEqual(adDogrula("Si Kik"), { ok: false, hata: "ad_yasak" });
  for (const iyi of ["Ayşe", "Göktuğ", "Ahi Evran", "Sikke Ustası"]) assert.equal(adDogrula(iyi).ok, true, iyi);
});
