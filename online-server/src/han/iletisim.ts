// Kişisel iletişim bilgisi maskesi (bağımsız test 4): herkese açık metinlerde telefon, bağlantı ve e-posta "•••" olur.
// Rakamlar Latin, Arap-Hint, Fars ve tam genişlikte olabilir; aralarında boşluk, tire, nokta, parantez bulunabilir.
// Sıradan sayı dokunulmaz: fiyat ("1.250.000"), tarih, yıl ya da miktar dizisi ("10 20 30 40 50").

/** [PARAMETRE] Telefon sayılan en az/en çok hane: `+`/`0` ile başlayan ve başlamayan dizide. */
export const TELEFON_EN_AZ_ONEKLI = 9;
export const TELEFON_EN_AZ = 10;
export const TELEFON_EN_COK = 15;

const HANE = "[0-9٠-٩۰-۹０-９]";
const ADAY = new RegExp(`(?<![\\p{L}\\p{N}])[(]?[+＋]?[(]?${HANE}(?:[\\s.\\-‐-―()/_*]{0,3}${HANE}){7,}(?![\\p{L}\\p{N}])`, "gu");
const TARIH = /(?<!\d)(?:0?[1-9]|[12]\d|3[01])([./-])(?:0?[1-9]|1[0-2])\1[12]\d{3}(?!\d)/;

/** Öneksiz telefon dizilişleri (küme boyları): 532 123 45 67 · 8 916 123 45 67 · 555 123 4567 · 55 11 9123 4567. */
const DIZILIS = /^(?:3322|13322|334|1334|2244|22333)$/;

const latinHane = (s: string): string =>
  s.normalize("NFKC").replace(/[٠-٩]/g, (h) => String(h.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (h) => String(h.charCodeAt(0) - 0x6f0));

/** Ayraçlı rakam dizisi telefon mu (saf)? */
export function telefonMu(ham: string): boolean {
  const s = latinHane(ham).trim();
  const kumeler = s.match(/\d+/g) ?? [];
  const hane = kumeler.join("");
  if (hane.length > TELEFON_EN_COK || TARIH.test(s)) return false;
  if (/^[(]?\+/.test(s) || hane.startsWith("0")) return hane.length >= TELEFON_EN_AZ_ONEKLI;
  if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) return false; // binlik ayraçlı tutar
  // Dokuz haneli cep numarası (6xx xxx xxx, 9xx xxx xxx): yalnız üçlü ya da 3-2-2-2 yazımı.
  if (hane.length === 9) return /^[69]\d{2}[\s-](?:\d{3}[\s-]\d{3}|\d{2}[\s-]\d{2}[\s-]\d{2})$/.test(s) && !kumeler.every((k) => k.endsWith("0"));
  if (hane.length < TELEFON_EN_AZ) return false;
  if (kumeler.length === 1) return !hane.endsWith("000");
  // Öneksiz ve kümeli dizi: yalnız bilinen telefon dizilişi, bütünüyle tek haneli yazım ya da uzun küme telefondur;
  // "120 45 38 24 16" gibi fiyat sırası değildir.
  const dizilis = kumeler.map((k) => k.length).join("");
  if (!/^1+$/.test(dizilis) && !kumeler.some((k) => k.length >= 5) && !DIZILIS.test(dizilis)) return false;
  if (dizilis === "3322" && /^[12]/.test(hane)) return false; // hiçbir cep kodu 1 ya da 2 ile başlamaz
  const sayilar = kumeler.map(Number);
  if (kumeler.every((k) => /^[12]\d{3}$/.test(k))) return false; // yıllar
  if (sayilar.every((n) => n % 10 === 0)) return false; // yuvarlak miktarlar
  const adim = sayilar[1]! - sayilar[0]!;
  return !(sayilar.length > 2 && adim !== 0 && sayilar.every((n, i) => i === 0 || n - sayilar[i - 1]! === adim)); // sayım
}

/** Hem uzantı hem sözcük olanlar: büyük harfle başlıyorsa boşluğu unutulmuş yeni cümledir ("Gel.Biz buradayız"). */
const YENI_CUMLE = /\p{Ll}\.(?:Biz|Net|Online|Shop|Tv|Info|Club|Store|Site|Link|App)$/u;

const HARF = "[\\p{L}\\p{N}]";
const UZANTI = "(?:com|net|org|io|gg|app|xyz|info|biz|link|online|site|shop|club|store|ru|рф|tv)";
/** Kısa ülke uzantıları ("ben.de", "geldim.su getir" gibi bitişik yazımla çakışır): yalnız yolla ("t.me/ali") bağlantı sayılır. */
const KISA_UZANTI = "(?:me|ly|co|be|es|de|br|pt|tr|ar|us|uk|fr|eu|ai|cc|to|ae|sa|eg|su|dev)";
const NOKTA_SOZU = "(?:nokta|dot|punto|ponto|точка|نقطة)";
const ET = "(?:\\s*@\\s*|\\s*[(\\[{]\\s*(?:at|et|arroba|собака|آت)\\s*[)\\]}]\\s*)";
const NOKTA = `(?:\\s*\\.\\s*|\\s*[(\\[{]\\s*${NOKTA_SOZU}\\s*[)\\]}]\\s*|\\s+${NOKTA_SOZU}\\s+)`;

const BAGLANTILAR: readonly RegExp[] = [
  // e-posta (noktası sözle ya da ayraçla yazılmış olabilir); bilinen sağlayıcıda uzantı aranmaz
  new RegExp(`[\\p{L}\\p{N}._%+\\-]+${ET}[\\p{L}\\p{N}\\-]+(?:${NOKTA}[\\p{L}]{2,}(?!${HARF}))+`, "giu"),
  new RegExp(`[\\p{L}\\p{N}._%+\\-]+${ET}(?:gmail|hotmail|outlook|yahoo|yandex|icloud|proton|mail)(?!${HARF})`, "giu"),
  // adres
  new RegExp(`(?<!${HARF})(?:https?|hxxps?|ftp)\\s*:\\s*/\\s*/\\s*\\S+`, "giu"),
  new RegExp(`(?<!${HARF})www\\s*\\.\\s*\\S+`, "giu"),
  new RegExp(`(?<!${HARF})(?:[\\p{L}\\p{N}\\-]+\\.)+${UZANTI}(?:\\.[a-z]{2})?(?!${HARF})(?:[/:?#]\\S*)?`, "giu"),
  new RegExp(`(?<!${HARF})(?:[\\p{L}\\p{N}\\-]+\\.)+${KISA_UZANTI}/\\S+`, "giu"),
  // "site nokta com", "site (dot) net", "site . com"
  new RegExp(`(?<!${HARF})[\\p{L}\\p{N}\\-]+\\s+(?:nokta|dot|punto|точка|نقطة)\\s+(?:com|org|ком|كوم)(?!${HARF})(?:[/]\\S*)?`, "giu"),
  new RegExp(`(?<!${HARF})[\\p{L}\\p{N}\\-]+\\s*[(\\[{]\\s*${NOKTA_SOZU}\\s*[)\\]}]\\s*${UZANTI}(?!${HARF})(?:[/]\\S*)?`, "giu"),
  new RegExp(`(?<!${HARF})[\\p{L}\\p{N}\\-]+\\s+\\.\\s*(?:com|net|org)(?!${HARF})(?:[/]\\S*)?`, "giu"),
];

/** Telefon, bağlantı ve e-postayı `maske` ile değiştirir; gerisi aynen kalır (saf). */
export function iletisimMaskele(metin: string, maske: string): string {
  let m = metin;
  for (const r of BAGLANTILAR) m = m.replace(r, (s) => (YENI_CUMLE.test(s) ? s : maske));
  return m.replace(ADAY, (s) => (telefonMu(s) ? maske : s));
}
