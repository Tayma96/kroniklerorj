// Dönüş Kartı: oyuncunun son gelişinden beri olanlardan en önemli 5 madde. Önce kendisine ve tanıdıklarına
// dokunanlar (§6.0), sonra önem, sonra yenilik. Kendi eylemleri ve başkasına özel olaylar karta girmez.

import type { Karakter, Olay } from "./tipler.ts";

export const DONUS_KARTI_EN_COK = 5;

export function gorebilir(o: Olay, kar: Karakter): boolean {
  return o.g === "" || o.g === kar.o;
}

/** 0 ilgisiz, 1 tanıdık, 2 dost/düşman işaretli, 3 doğrudan kendisi. */
function yakinlik(o: Olay, kar: Karakter): number {
  if (o.h === kar.o) return 3;
  const w = o.w ? kar.tn[o.w] : undefined;
  const h = o.h ? kar.tn[o.h] : undefined;
  if (w === "dost" || w === "dusman" || h === "dost" || h === "dusman") return 2;
  if (w || h) return 1;
  return 0;
}

const DEVIR_OLAYLARI: ReadonlySet<string> = new Set(["olay.oyuncuOldu", "olay.devir"]);

/**
 * Oyuncu yokken ölen karakteri ve devir kartın en üstündedir (bağımsız test 1): başka biri olarak açan oyuncu nedenini
 * ilk satırda görür. Kayıt karakterde taşınır; olay defterinin o sayfası silinmiş olsa da kaybolmaz. Sıra eksidir.
 */
export function devirSatirlari(kar: Karakter): Olay[] {
  return [...(kar.yd ?? [])].reverse().flatMap((x, i): Olay[] => [
    { s: -(2 * i + 1), a: x.ol, t: "hanedan", w: kar.o, h: kar.o, g: "", n: 10, k: "olay.oyuncuOldu", p: { kisi: x.olu, yas: x.yas } },
    { s: -(2 * i + 2), a: x.a, t: "hanedan", w: kar.o, h: kar.o, g: "", n: 10, k: "olay.devir", p: { olu: x.olu, varis: x.varis, nesil: x.nesil } },
  ]);
}

/** Kartın son hâli: önce kendi ölüm ve devir satırları, sonra seçilen olaylar (aynı devrin defter satırı yinelenmez). */
export function kartaDevirKoy(kart: readonly Olay[], kar: Karakter, enCok = DONUS_KARTI_EN_COK): Olay[] {
  const ust = devirSatirlari(kar);
  const olenler = new Set((kar.yd ?? []).map((x) => JSON.stringify(x.olu)));
  const kalan = kart.filter((o) => !(DEVIR_OLAYLARI.has(o.k) && olenler.has(JSON.stringify(o.p.kisi ?? o.p.olu))));
  return [...ust, ...kalan].slice(0, enCok);
}

/**
 * Suç ve asayişten karta yalnız sonuç doğuran satır girer (hüküm, kadının çağrısı, ortak daveti, satılma, aydınlatılan
 * dosya); keşif, iz, soğuma gibi ara gelişmeler kendi ekranında kalır. Tanımadığın birinin hükmü de karta girmez.
 */
const SUC_KARTI: ReadonlySet<string> = new Set(["olay.suc.celp", "olay.suc.davet", "olay.suc.satti", "olay.suc.aydinlattin"]);
const kartlikMi = (o: Olay, kar: Karakter): boolean =>
  !o.k.startsWith("olay.suc.") || SUC_KARTI.has(o.k) || (o.k.startsWith("olay.suc.hukum.") && yakinlik(o, kar) > 0);

export function donusKartiSec(olaylar: readonly Olay[], kar: Karakter, enCok = DONUS_KARTI_EN_COK): Olay[] {
  return olaylar
    .filter((o) => gorebilir(o, kar) && kartlikMi(o, kar) && (o.w !== kar.o || o.h === kar.o))
    .map((o) => ({ o, y: yakinlik(o, kar) }))
    .sort((a, b) => b.y - a.y || b.o.n - a.o.n || b.o.s - a.o.s)
    .slice(0, enCok)
    .map((x) => x.o);
}
