// Akçe simgesi ve sayı biçimi tek yerde: her ekranda aynı sikke, aynı binlik ayracı.
/** Sikke simgesi: "coins" ikonunun yazı tiplerine gömülü hâli (scripts/yazitipi/sembol-gom.py). Metin renginde çizilir. */
export const AKCE = "\uE0A0";
const AYRAC: Record<string, string> = { tr: ".", es: ".", pt: ".", ru: "\u00A0" };
/** Binlik ayraçlı tam sayı (tr 2.774, en 2,774, ru 2 774). */
export function sayi(n: number, lang: string): string {
  const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, AYRAC[lang] ?? ",");
  return n < 0 && Math.round(n) !== 0 ? "−" + s : s;
}
/** Görünen tutar: "2.774 (sikke)". */
export function akce(n: number, lang: string): string { return `${sayi(n, lang)}\u00A0${AKCE}`; }
/** Ekran okuyucu için tutar: simge yerine para birimi adı. */
export function akceSoz(n: number, lang: string): string { return `${sayi(n, lang)} ${lang === "ar" ? "أقجة" : lang === "ru" ? "акче" : "akçe"}`; }
