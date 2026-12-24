// Oyuncu adı: her kelimenin ilk harfi büyük ("berkay cinkılıç" → "Berkay Cinkılıç"). Türkçede i → İ, ı → I.
// Yazılanın geri kalanına dokunmaz (ör. "McAdam", "al-Rashid" korunur).
export function adBicim(ad: string, lang = "tr"): string {
  const yerel = lang === "tr" ? "tr-TR" : undefined;
  return ad.split(/(\s+)/).map((k) => (k.trim() ? k.charAt(0).toLocaleUpperCase(yerel) + k.slice(1) : k)).join("");
}

/** Büyük harfe çevirir: Türkçede i→İ, ı→I (cihaz dilinden bağımsız); Arapçada harf büyüklüğü olmadığından metin aynen kalır. */
export function buyuk(metin: string, lang: string): string {
  if (lang === "ar") return metin;
  return (lang === "tr" ? metin.replace(/i/g, "İ").replace(/ı/g, "I") : metin).toUpperCase();
}
