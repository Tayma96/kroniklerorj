// Han sohbet filtresi (H3): 6 dilde (tr, en, es, pt, ar, ru) küfür/hakaret maskesi. İleti reddedilmez; eşleşen
// SÖZCÜK "•••" olur. Eşleşme sözcük sınırıyla yapılır (sözcük içinde arama yok: "kasap", "class", "sıkı", "sikke",
// "Scunthorpe" maskelenmez). Normalleştirme src/ad.ts ile aynı Türkçe küçük harf kuralıdır (`trKucuk`: İ→i, I→ı);
// ad.ts'deki gibi ç/ğ/ı/ö/ş/ü katlanmaz, çünkü sohbette katlama masum sözcükleri yakar ("sık" → "sik", "göt" ≠ "got").
// Ek olarak: NFKC, harf tekrarlarının daraltılması ("fuuuck"), rakam-harf kaçamağı ("s1k"), Arapça hareke/tatvil
// ve elif/ye biçimleri, Rusça ё→е. Liste kısa ve geneldir; bağlam çözümlemesi yoktur.
//
// Güvenlik D2 (yayın öncesi tarama): (1) tek harfleri boşluk/nokta/tire ile bölme ("f u c k", "s.i.k") — en az üç tek
// harflik dizi birleştirilip denetlenir, yalnız birleşik biçim yasaksa dizi maskelenir; (2) sözcük içinde Latin ile
// Kiril/Yunan harf karışımı ("fuсk", "cука") — yalnız KARIŞIK yazılı sözcükte benzer harfler iki yöne katlanır (saf
// Rusça/Yunanca sözcüğe dokunulmaz); (3) "@"→a, "$"→s (yalnız harf de içeren sözcükte). Masum metin aynen kalır.

import { trKucuk } from "../metin.ts";
import { iletisimMaskele } from "./iletisim.ts";

/** Maskelenen sözcüğün yerine konan metin. */
export const MASKE = "•••";

/** Simge-harf kaçamakları (yalnız içinde harf de olan sözcükte uygulanır). */
const SIMGE: Readonly<Record<string, string>> = { "@": "a", $: "s" };

/** Kiril/Yunan → Latin benzer harfler (küçük harf; büyükler önce küçültülür). */
const LATINE: Readonly<Record<string, string>> = {
  а: "a", в: "b", е: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x", і: "i", ј: "j", ѕ: "s", ԁ: "d",
  α: "a", β: "b", ε: "e", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x", ϲ: "c",
};
/** Latin → Kiril benzer harfler (Rusça küfre karışmış Latin harf). */
const KIRILE: Readonly<Record<string, string>> = { a: "а", b: "в", c: "с", e: "е", h: "н", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у" };

/** Rakam-harf kaçamakları (yalnız içinde harf de olan sözcükte uygulanır). */
const RAKAM: Readonly<Record<string, string>> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" };

/** Sözcük normalleştirme (saf): liste ve ileti aynı fonksiyondan geçer. */
export function sozcukNormal(ham: string): string {
  let s = trKucuk(ham.normalize("NFKC"))
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ё/g, "е");
  if (/\p{L}/u.test(s) && /\d/.test(s)) s = s.replace(/\d/g, (d) => RAKAM[d] ?? d);
  if (/\p{L}/u.test(s) && /[@$]/.test(s)) s = s.replace(/[@$]/g, (d) => SIMGE[d] ?? d);
  return s.replace(/(.)\1{2,}/gu, "$1");
}

const LATIN = /[a-z]/;
const KIRIL_YUNAN = /[\u0370-\u03ff\u0400-\u052f]/u;

/** D2: karışık yazılı (Latin + Kiril/Yunan) sözcüğün iki yöne katlanmış biçimleri; karışık değilse boş. */
function homoglifBicimleri(n: string): string[] {
  if (!LATIN.test(n) || !KIRIL_YUNAN.test(n)) return [];
  const latin = [...n].map((h) => LATINE[h] ?? h).join("");
  const kiril = [...n].map((h) => KIRILE[h] ?? h).join("");
  // Kiril "у" Latin y'ye benzer, ama u yerine de kullanılır ("fуck").
  return [latin, latin.replace(/y/g, "u"), kiril];
}

/** Tam sözcük eşleşmesi (sözcüğün kendisi). */
const SOZCUKLER: readonly string[] = [
  // tr
  "amk", "aq", "amq", "sik", "sikik", "sikim", "sikiş", "sikis", "siktir", "sikerim", "sikeyim", "sikiyim", "siktiğim",
  "göt", "götveren", "götlek", "ibne", "piç", "oç", "orospu", "yarrak", "pezevenk", "kahpe", "amcık",
  "amına", "amını", "aminakoyim", "aminakoyayim", "gavat", "puşt", "şerefsiz", "yavşak",
  // en
  "fuck", "fucks", "fucking", "fucker", "fuckers", "fucked", "shit", "shits", "shitty", "bullshit", "bitch", "bitches",
  "cunt", "cunts", "dick", "dicks", "dickhead", "ass", "asshole", "assholes", "bastard", "bastards", "whore", "whores",
  "slut", "sluts", "fag", "fags", "faggot", "faggots", "nigger", "niggers", "nigga", "niggas", "motherfucker",
  "motherfuckers", "retard", "retards", "wanker", "twat",
  // es
  "puta", "putas", "puto", "putos", "mierda", "coño", "cabrón", "cabron", "cabrones", "gilipollas", "pendejo", "pendeja",
  "pendejos", "maricón", "maricon", "maricones", "joder", "jodido", "jodida", "hijueputa", "hdp", "culero", "verga",
  "chingada", "chingado", "chingar",
  // pt
  "caralho", "porra", "merda", "foda", "foder", "fodido", "fodida", "fdp", "buceta", "viado", "cuzão", "cuzao",
  "arrombado", "arrombada",
  // ar
  "شرموطة", "شرموط", "منيوك", "متناك", "كس", "كسمك", "زب", "عرص", "خول", "قحبة", "يلعن",
  // ru
  "хуй", "хуя", "хуе", "хер", "пизда", "пиздец", "блядь", "бля", "блять", "сука", "суки", "сучка", "мудак", "мудила",
  "пидор", "пидар", "пидорас", "залупа", "ебать", "ебал", "ебаный", "уебок", "долбоеб", "гандон", "шлюха",
];

/**
 * Kök eşleşmesi (sözcük bu kökle BAŞLARSA): yalnız uzun ve masum sözcükle çakışmayan kökler. Kısa kökler ("sik",
 * "ass", "shit", "nigg") bilerek burada yoktur: "sikke", "assassin", "shiitake", "niggle" yanmasın.
 */
const KOKLER: readonly string[] = [
  "orospu", "yarrak", "pezevenk", "siktir", "amcık", "yavşak", "kahpe", "götveren",
  "fuck", "motherfuck", "cunt", "bitch", "faggot", "asshole",
  "hijueputa", "gilipollas", "pendej", "chingad",
  "caralh", "arrombad", "fodid",
  "شرموط", "منيوك", "متناك",
  "хуй", "хуе", "хуя", "пизд", "бляд", "ебан", "ебат", "ебал", "уеб", "долбоеб", "пидор", "пидар", "мудак", "залуп",
];

const YASAK = new Set(SOZCUKLER.map(sozcukNormal));
const YASAK_KOK = KOKLER.map(sozcukNormal);

/** Sözcük (harf, birleşik işaret, rakam ve @/$ kaçamağı dizisi); sınırlar boşluk ve noktalamadır. */
const SOZCUK = /[\p{L}\p{M}\p{N}@$]+/gu;

/**
 * D2: ayrık tek harf dizisi (en az AYRIK_EN_AZ harf, aralarında boşluk/nokta/tire vb.; harfin iki yanında başka harf
 * yok). "a b c" gibi masum dizi birleşik biçimi yasak olmadığından dokunulmaz.
 */
const AYRIK = /(?<![\p{L}\p{M}\p{N}@$])[\p{L}@$](?:[\s.\-_*·,|/\\]+[\p{L}@$]){2,}(?![\p{L}\p{M}\p{N}@$])/gu;

function normalYasakMi(n: string): boolean {
  return YASAK.has(n) || YASAK_KOK.some((k) => n.startsWith(k));
}

export function yasakSozcukMu(sozcuk: string): boolean {
  const n = sozcukNormal(sozcuk);
  return normalYasakMi(n) || homoglifBicimleri(n).some(normalYasakMi);
}

/**
 * Küfür kalıpları: tamamı tek maske olur, yarısı açıkta kalmaz ("orospu çocuğu", "hijo de puta"). `*` sözcüğün
 * bu kökle başlaması yeter demektir. Yalnız kalıbın bütünü eşleşirse uygulanır; sözcükler tek başına serbesttir.
 */
const KALIPLAR: readonly string[] = [
  "orospu çocu*", "orospu evla*", "kahpe evla*", "kahpe çocu*", "piç kurusu", "it oğlu it",
  "amına ko*", "amına so*", "amını sik*", "ananı sik*", "ananın am*", "ananı avradını", "ananı avradını sik*", "anasını sik*",
  "son of a bitch", "sons of bitches", "piece of shit", "motherfucking *",
  "hijo de puta", "hijos de puta", "hija de puta", "hijo de la chingada", "chinga tu madre", "vete a la mierda",
  "filho da puta", "filhos da puta", "filha da puta", "vai se foder", "vai tomar no cu", "tomar no cu", "puta que pariu", "vai à merda",
  "ابن شرموطة", "ابن الشرموطة", "ابن قحبة", "ابن القحبة", "ابن الكلب", "ابن المتناكة", "كس امك", "كس اختك",
  "сукин сын", "сукины дети", "иди на хуй", "иди нахуй", "пошел на хуй", "пошёл нахуй", "ёб твою мать", "еб* твою мать",
];
type KalipSozu = { s: string; kok: boolean };
const KALIP_SOZLERI: readonly (readonly KalipSozu[])[] = KALIPLAR
  .map((k) => k.split(" ").map((x) => ({ s: sozcukNormal(x.replace("*", "")), kok: x.endsWith("*") })))
  .sort((a, b) => b.length - a.length);

/** Sözcük arası en çok bu kadar ayraç kalıbı bölmez (virgül/nokta cümleyi ayırır, kalıp sayılmaz). */
const KALIP_ARASI = /^[\s\-_*'’]{1,3}$/u;

function kalipMaskele(metin: string): string {
  const soz = [...metin.matchAll(SOZCUK)].map((m) => ({ n: sozcukNormal(m[0]), b: m.index, e: m.index + m[0].length }));
  let sonuc = "";
  let son = 0;
  for (let i = 0; i < soz.length; ) {
    const kalip = KALIP_SOZLERI.find((k) => i + k.length <= soz.length && k.every((x, j) => {
      const w = soz[i + j]!;
      if (j > 0 && !KALIP_ARASI.test(metin.slice(soz[i + j - 1]!.e, w.b))) return false;
      return x.kok ? w.n.startsWith(x.s) : w.n === x.s;
    }));
    if (!kalip) { i++; continue; }
    sonuc += metin.slice(son, soz[i]!.b) + MASKE;
    i += kalip.length;
    son = soz[i - 1]!.e;
  }
  return sonuc + metin.slice(son);
}

/** Çağın sıradan sözleri: el buçuk kılıç, eşek satışı, yavrulu dişi köpek. */
const MASUM = /(?<!\p{L})(bastard swords?|ass(?= for sale)|сука (?:и|с) щен\p{L}+)(?!\p{L})/giu;

/** Yasak sözcük ve kalıpları MASKE ile değiştirir (saf); kesme işaretiyle gelen ek de gider ("piç'in" → "•••"). */
export function kufurMaskele(metin: string): string {
  // Tek numaralı parçalar masum sözlerdir, aynen kalır.
  return metin.split(MASUM).map((p, i) => (i % 2 ? p : kufurParcasi(p))).join("");
}

function kufurParcasi(metin: string): string {
  return kalipMaskele(metin.replace(AYRIK, (dizi) => (yasakSozcukMu(dizi.replace(/[^\p{L}@$]/gu, "")) ? MASKE : dizi)))
    .replace(SOZCUK, (s) => (yasakSozcukMu(s) ? MASKE : s))
    .replace(/•••['’]\p{L}+/gu, MASKE);
}

/** Herkese açık metin: telefon/bağlantı/e-posta, sonra küfür maskelenir. Geri kalan aynen kalır. */
export function sohbetMaskele(metin: string): string {
  return kufurMaskele(iletisimMaskele(metin, MASKE));
}

/** [PARAMETRE] Ad süzgecinde birleştirilip denetlenen en çok ardışık sözcük ("Si Kik" → "sikik"). */
export const AD_BIRLESIK_SOZCUK = 3;

/**
 * Ad süzgeci (oyuncu, işletme, lonca/zaviye, devlet adı): sohbet maskesine takılan bir sözcük, ya da en çok
 * AD_BIRLESIK_SOZCUK ardışık sözcüğün bitişik yazımı yasaksa uygunsuz.
 */
export function metinUygunsuzMu(metin: string): boolean {
  if (kufurMaskele(metin) !== metin) return true;
  const sozcukler = metin.split(/[\s'’.\-_]+/u).filter(Boolean);
  for (let i = 0; i < sozcukler.length; i++) {
    for (let j = i + 2; j <= Math.min(sozcukler.length, i + AD_BIRLESIK_SOZCUK); j++) {
      if (yasakSozcukMu(sozcukler.slice(i, j).join(""))) return true;
    }
  }
  return false;
}
