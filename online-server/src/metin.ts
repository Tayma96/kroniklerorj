// Ortak metin yardımcısı (ad.ts ve han/filtre.ts ikisi de kullanır; döngüsel içe aktarma olmasın diye ayrı).

/** Türkçe kurallarla küçük harf (yerel ayardan bağımsız). */
export function trKucuk(metin: string): string {
  return metin.replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase();
}
