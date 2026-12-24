// Yerleşim önerisi (React'sız: sunucu testi de çalıştırır). Yeni oyuncular birkaç canlı yerde kümelensin: davet edenin
// yerleşimi hep ilk, sonra hana uğrayanı ve oyuncusu çok olanlar. Hiçbir yerleşim kapanmaz; yalnız sıra ve öneri değişir.
import type { BeylikOzeti, YerlesimOzeti } from "./protokol";

/** [PARAMETRE] En çok kaç yerleşim önerilir. */
export const ONERI_EN_COK = 3;

/** Puan: son iki haftada hana uğrayan (gerçek etkinlik) ağır basar, sonra oyuncu sayısı; dolu yerleşim önerilmez. */
export function yerlesimPuani(y: YerlesimOzeti): number {
  if (y.nufus >= y.evKapasite) return -1;
  return Math.min(y.hanZiyaretci ?? 0, 20) * 4 + Math.min(y.nufus, 40) * 2 + Math.min(y.bosMeslek ?? 0, 6) * 0.5;
}

/** Önerilenler, sırayla. `davet`: çözülmüş davetin yerleşimi (davetliye ev sınırı esnektir, dolu olsa da ilk sırada). */
export function onerilenler(beylikler: readonly BeylikOzeti[], davet?: string): YerlesimOzeti[] {
  const hepsi = beylikler.flatMap((b) => b.yerlesimler);
  const bos = hepsi.filter((y) => y.nufus < y.evKapasite && y.id !== davet);
  const canli = bos.filter((y) => y.nufus > 0).sort((a, b) => yerlesimPuani(b) - yerlesimPuani(a) || b.evKapasite - a.evKapasite);
  const eden = hepsi.filter((y) => y.id === davet);
  const liste = [...eden, ...canli].slice(0, ONERI_EN_COK);
  if (liste.length) return liste;
  // Dünya boşken: boş yeri olan ilk şehir, yoksa en geniş boş yerleşim; hepsi doluysa öneri yok.
  const ilk = bos.find((y) => y.tur === "sehir") ?? [...bos].sort((a, b) => (b.evKapasite - b.nufus) - (a.evKapasite - a.nufus))[0];
  return ilk ? [ilk] : [];
}
