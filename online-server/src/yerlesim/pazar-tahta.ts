// Oyuncudan oyuncuya pazar tahtası (Faz 6; GDD §9): satış ilanı (mal, adet, birim fiyat, süre) ve alım ilanı.
// Emanetli: satış ilanında mal, alım ilanında akçe ilan süresince sahibinden kilitlenir; iptal ya da süre
// dolumunda iade edilir. Karşı taraf ilanı kısmen ya da tamamen doldurur; ilan sahibinin çevrimiçi olması gerekmez.
// Fiyat tavanı/tabanı yoktur; her ilanda NPC taban fiyatıyla görünür karşılaştırma dökümü vardır.
// Servet pompalama sınırı (Faz 3 armağan deseni): fiyatın adil bandın (taban × kalite çarpanı × [ALT, UST]) dışında
// kalan kısmı hediye sayılır ve vereni/alanı Faz 3'ün aylık armağan tavanlarına (hv/ha) yazar; bant içindeki sapma da
// aynı iki kişi arasında ayda ilk 60 akçeden sonra hediye sayılır (Y1, aktarim-sayac.ts); aynı hesap
// kümesinde (aynı hane) bant sıfırdır ve fark iki kat sayılır. Tavan aşılırsa işlem `pompa_siniri` döner.
// Pazar bacı satıcının gelirinden kesilir ve kasaba hazinesine gider: bütün akçe hareketi aktarımdır (toplam akçe
// değişmez). Saf fonksiyonlar; tarafların karakterleri yüklü olmalıdır (motor yükler). Hata olursa hiçbir şey değişmez.

import { MALLAR, malBul, type MalId } from "../icerik/mallar.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { defterYaz } from "./defter.ts";
import { AKTARIM_SERBEST, aktarimGorunumu, aktarimSapmasi, aktarimYaz, geriSatisMi, toplamSerbestKalan } from "./aktarim-sayac.ts";
import { engelliMi } from "./engel.ts";
import { hanedanKasabasi } from "./hanedan.ts";
import { elDegistir, esyaKamuGorunumu } from "./esya.ts";
import { KALITE_ADLARI, KALITE_DEGER_CARPANI, KALITE_NADIDE, kaliteAdedi, kaliteliCikar, kaliteliEkle, kaliteMi, partiParca, secilebilirAdet, type Envanterli, type Kalite, type KaliteParti } from "./kalite.ts";
import { karakterYasi } from "./karakter.ts";
import { npcFiyat, stogaEkle, stokFiyat, type KasabaStogu } from "./npc-taban.ts";
import { oyuncuRef } from "./ortak.ts";
import { HEDIYE_ALMA_AYLIK, HEDIYE_VERME_AYLIK, TEKLIF_YASI } from "./teklif.ts";
import { ayniKume } from "./teveccuh.ts";
import type { Ismarlama } from "./ismarlama.ts";
import type { LevhaKaydi } from "./levha.ts";
import type { Dokum, Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

/** Hazırlanmış hizmet stoğu (E4.3): süreli, sahibine bağlı ve ilan açılana dek kullanılamaz. */
export interface HizmetStogu {
  i: number;
  o: string;
  oa: string;
  /** Hizmet kataloğu kimliği. */
  h: string;
  n: number;
  /** İlk hazırlanan adet; stok ilan edilip azalsa da aylık kota hesabı için korunur. */
  n0?: number;
  ac: number;
  sa: number;
  /** Kanca partisi 2: hazırlayanın hizmet kalitesi (yüzde) ve araç eki (ilk hal etkisine adet başına). Eski kayıtta yok = 0. */
  q?: number;
  a?: number;
}

/** Hizmet teslim/ödül defteri; hesap kimliği yerine yerel oyuncu kimliği tutulur. */
export interface HizmetTeslimKaydi {
  i: number;
  o: string;
  h: string;
  alici: string;
  aliciHane: number;
  ay: number;
  adet: number;
  odul: number;
  tutar: number;
}

/** Gerçek NPC doğum/ölüm olaylarından açılan, hazineden ödülü rezerve edilmiş tek teslimlik talep. */
export interface HizmetNpcTalebi {
  i: number;
  olay: string;
  h: string;
  hedef: string;
  hane: number;
  ac: number;
  sa: number;
  odul: number;
  d: "acik" | "tamam" | "dustu";
  teslim?: { o: string; ad: string; ay: number };
  /** Kanca partisi 2 (`dogumTalebi`/`yasliHane`): açılış ayında yalnız bu oyuncu teslim edebilir (öncelik; sonra herkes). */
  on?: string;
}

/** Aylık, kasaba hazinesinden önceden ayrılmış koltuklu hizmet görevi. */
export type HizmetGorevTuru =
  | "nobet" | "vergiSayimi" | "meclisKaydi" | "talim"
  // Kanca partisi 2 (hizmet): yalnız yerleşimde o hizmeti bilen yaşayan biri varken açılan tek koltuklu görevler.
  | "denetim" | "defter" | "tercume" | "hizliUlak" | "muhurluMektup" | "sifreliMektup" | "izSur" | "sahitDinle" | "hakemlik"
  // Kanca partisi 2 (hak): gece devriyesi.
  | "devriye";
export interface HizmetKasabaGorevi {
  i: number;
  tur: HizmetGorevTuru;
  ac: number;
  sa: number;
  odul: number;
  d: "acik" | "tamam" | "dustu";
  teslim?: { o: string; ad: string; hesap: string; hane: number; ay: number };
}

export type HizmetIlanDurumu = "acik" | "bitti" | "geri" | "dustu";
export interface HizmetIlan {
  i: number;
  o: string;
  oa: string;
  h: string;
  /** Stoğun kaynak kaydı; iptalde yalnız süresi geçmediyse geri verilir. */
  s: number;
  n: number;
  n0: number;
  f: number;
  ac: number;
  sa: number;
  d: HizmetIlanDurumu;
  /** Son işlemler: [ay, alıcı yerel kimliği, adet, tutar]. */
  is?: [ay: number, alici: string, adet: number, tutar: number][];
  /** Kanca partisi 2: stoğun kalitesi ve araç eki (HizmetStogu `q`, `a`). */
  q?: number;
  a?: number;
}

/** Yerleşimin ekonomi kaydı (depo anahtarı "ek"): sonraki kimlik, ilanlar, ısmarlamalar, levha ve hizmet pazarı. */
export interface EkonomiKaydi {
  n: number;
  il: Ilan[];
  is: Ismarlama[];
  lv: LevhaKaydi[];
  hs?: HizmetStogu[];
  hi?: HizmetIlan[];
  ht?: HizmetTeslimKaydi[];
  /** Doğum ve ölüm olaylarından açılan NPC hizmet talepleri. */
  hn?: HizmetNpcTalebi[];
  /** Kasaba görevleri ve son üretim ayı; eski ekonomi kayıtlarıyla uyumlu. */
  hg?: HizmetKasabaGorevi[];
  hga?: number;
  /** Kanca partisi 2: yerel darüşşifa tabanı (ay dönümünde kurulur; hizmet-pazari.ts darussifaTabani). */
  ds?: { yuzde: number; kanca: string };
  /** Eşya kademeleri (Dilim 4): yerleşimde çıkan efsanevi ve tılsımlı sayısı (yönetici sayacı). */
  es?: [efsanevi: number, tilsimli: number];
}

export function ekonomiAl(k: Kasaba): EkonomiKaydi {
  k.ek ??= { n: 1, il: [], is: [], lv: [], hs: [], hi: [], ht: [] };
  k.ek.hs ??= [];
  k.ek.hi ??= [];
  k.ek.ht ??= [];
  k.ek.hn ??= [];
  k.ek.hg ??= [];
  return k.ek;
}

export type IlanTuru = "sat" | "al";
export type IlanDurumu = "acik" | "bitti" | "geri" | "dustu";

export interface Ilan {
  i: number;
  t: IlanTuru;
  /** Sahibi (yerel oyuncu kimliği) ve adı. */
  o: string;
  oa: string;
  ml: MalId;
  /** Satışta ilandaki malın kalitesi; alımda istenen en az kalite. */
  q: Kalite;
  /** Kalan ve ilk adet; birim fiyat (akçe). */
  n: number;
  n0: number;
  f: number;
  /** Açılış ve son ay (bu ay dahil; sonraki dönümde düşer). */
  ac: number;
  sa: number;
  /** Satış ilanında emanetteki mal partileri; alım ilanında emanetteki akçe. */
  p?: KaliteParti[];
  e: number;
  d: IlanDurumu;
  kp?: number;
  /** Son işlemler: [ay, karşı taraf, adet, tutar]. */
  h?: [ay: number, kim: string, adet: number, tutar: number][];
}

/** [PARAMETRE] Oyuncu başına açık ilan, en uzun ve varsayılan süre (ay), ilan başına adet, fiyat doğrulama sınırı. */
export const PAZAR_ILAN_EN_COK = 5;
export const PAZAR_SURE_EN_COK = 3;
export const PAZAR_SURE_VARSAYILAN = 2;
export const PAZAR_ADET_EN_COK = 50;
/** Yalnız girdi doğrulaması (taşma koruması); fiyat politikası değildir. */
export const PAZAR_FIYAT_EN_COK = 100_000;
/** [PARAMETRE] Pazar bacı: satıcının gelirinden (aşağı yuvarlanır) kasaba hazinesine. */
export const PAZAR_BAC_ORANI = 0.05;
/** [PARAMETRE] Adil bant (taban × kalite çarpanı × adet üzerinden): dışında kalan fark hediye sayılır. */
export const PAZAR_ADIL_ALT = 0.5;
export const PAZAR_ADIL_UST = 3;
/** [PARAMETRE] Aynı hesap kümesinde bant sıfırdır ve fark bu çarpanla sayılır (Faz 3 AYNI_OCAK_CARPANI ile aynı). */
export const PAZAR_KUME_CARPANI = 2;
/** [PARAMETRE] İlanda tutulan son işlem ve kapanan ilanın listede kaldığı ay. */
export const PAZAR_ISLEM_TUTULAN = 10;
export const PAZAR_KAPALI_TUTMA_AY = 3;

const tamsayi = (v: unknown, alt: number, ust: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= alt && v <= ust;
const aylik = (s: [number, number] | undefined, ay: number) => (s && s[0] === ay ? s[1] : 0);

export const ilanKimlik = (i: number): string => `p${i}`;
export function ilanCoz(ham: unknown): number | undefined {
  if (typeof ham === "number" && Number.isInteger(ham) && ham > 0) return ham;
  if (typeof ham !== "string" || ham.length > 12) return undefined;
  const m = /^p?([1-9][0-9]{0,8})$/.exec(ham);
  return m?.[1] ? Number(m[1]) : undefined;
}

/** Bir birimin adil değeri (taban × kalite çarpanı; tabanı 0 olan mal pazara çıkmaz). */
export function adilBirim(mal: MalId, q: Kalite): number {
  return MALLAR[mal].taban * (KALITE_DEGER_CARPANI[q] ?? 1);
}

/** Görünür karşılaştırma dökümü: birim fiyat, NPC tabanı, NPC'den alış ve kasaba stoğu fiyatı, adil bant. */
export function karsilastirma(mal: MalId, q: Kalite, birimFiyat: number) {
  const taban = MALLAR[mal].taban;
  const adil = adilBirim(mal, q);
  return {
    birimFiyat,
    npcTaban: taban,
    npcdenAlis: npcFiyat(mal).toplam,
    stokFiyati: stokFiyat(mal).toplam,
    adil,
    bant: { alt: Math.floor(adil * PAZAR_ADIL_ALT), ust: Math.ceil(adil * PAZAR_ADIL_UST) },
    /** Fiyatın NPC tabanına oranı (yüzde). */
    tabanOrani: taban > 0 ? Math.round((birimFiyat / taban) * 100) : null,
  };
}

export interface PompaDokumu {
  /** Hediye sayılan akçe değeri (kümede çarpanlı) ve yönü. */
  hediye: number;
  yon: "alicidan" | "saticidan" | null;
  ayniKume: boolean;
  bant: { alt: number; ust: number };
  /** Verenin ve alanın bu ayki kalan armağan tavanı (işlemden önce). */
  verenKalan: number;
  alanKalan: number;
  /** Bu işlemin adil değerden sapması ve bu kişiyle bu ay kalan serbest sapma (işlemden sonra). */
  sapma: number;
  kisiKalan: number;
  /** Sapmanın yönü (armağan olmasa da) ve armağan sayılmayan kısmı: alanın aylık AKTARIM_TOPLAM sınırına yazılır. */
  sapmaYon: "alicidan" | "saticidan" | null;
  serbest: number;
  /** Aynı ay alıcısına geri satılan mal: serbest pay yok, her sapma armağandır. */
  geriSatis: boolean;
}

/** İstemciye giden döküm: hesap kümesi bilgisi verilmez. */
export function pompaGorunumu(d: PompaDokumu): Omit<PompaDokumu, "ayniKume"> {
  const { ayniKume: _gizli, ...acik } = d;
  return acik;
}

/** Bu işlemin hediye sayılan kısmı ve tavan denetimi (değiştirmez). */
export function pompaDenetle(satici: Karakter, alici: Karakter, mal: MalId, q: Kalite, adet: number, tutar: number, ay: number, ustCarpan = PAZAR_ADIL_UST, bekleyen = 0): Sonuc<PompaDokumu> {
  return adilPompaDenetle(satici, alici, adilBirim(mal, q) * adet, tutar, ay, ustCarpan, mal, bekleyen);
}

/**
 * Adil değeri verilmiş bir el değiştirmenin hediye payı ve tavan denetimi (pazar malı, hizmet ilanı; değiştirmez).
 * Aynı kümede (hesap, ocak ya da ortak cihaz/IP izi) bant adil değere kilitlenir; sapma çarpanla tavana sayılır.
 * Küme dışında bant içi sapma da aynı kişiyle ayda AKTARIM_SERBEST akçeye kadar serbesttir, üstü tavana sayılır (Y1).
 * Serbest pay, alanın bütün oyunculardan aylık toplamıyla da sınırlıdır (AKTARIM_TOPLAM); aşan kısım armağandır.
 * `bekleyen`: aynı iki kişinin henüz kabul edilmemiş ısmarlamalarındaki sapma (açılışta hesaba katılır).
 */
export function adilPompaDenetle(satici: Karakter, alici: Karakter, adil: number, tutar: number, ay: number, ustCarpan = PAZAR_ADIL_UST, mal?: MalId, bekleyen = 0): Sonuc<PompaDokumu> {
  const kume = ayniKume(satici, alici);
  const geriSatis = mal !== undefined && geriSatisMi(satici, alici, mal, ay);
  const kapali = kume || geriSatis;
  // `ustCarpan`: hediye sayılmayan üst sınır (pazar 3×; dükkân rafı NPC tavanı, tezgah-uclar.ts).
  const tam = { alt: Math.floor(adil), ust: Math.ceil(adil) };
  const bant = kapali ? tam : { alt: Math.floor(adil * PAZAR_ADIL_ALT), ust: Math.ceil(adil * ustCarpan) };
  const carpan = kume ? PAZAR_KUME_CARPANI : 1;
  const sapma = tutar > tam.ust ? tutar - tam.ust : tutar < tam.alt ? tam.alt - tutar : 0;
  const yonu: PompaDokumu["yon"] = sapma === 0 ? null : tutar > tam.ust ? "alicidan" : "saticidan";
  const once = aktarimSapmasi(satici, alici, ay);
  const bantDisi = tutar > bant.ust ? tutar - bant.ust : tutar < bant.alt ? bant.alt - tutar : 0;
  const serbestUstu = sapma === 0 ? 0 : Math.max(0, once + bekleyen + sapma - Math.max(AKTARIM_SERBEST, once));
  const kisiHediye = Math.max(bantDisi * carpan, serbestUstu);
  const kazanan = yonu === "saticidan" ? alici : satici;
  const hediye = kisiHediye + Math.max(0, sapma - kisiHediye - toplamSerbestKalan(kazanan, ay));
  const yon = hediye > 0 ? yonu : null;
  const veren = yon === "saticidan" ? satici : alici;
  const alan = yon === "saticidan" ? alici : satici;
  const d: PompaDokumu = {
    hediye,
    yon,
    ayniKume: kume,
    bant,
    verenKalan: HEDIYE_VERME_AYLIK - aylik(veren.hv, ay),
    alanKalan: HEDIYE_ALMA_AYLIK - aylik(alan.ha, ay),
    sapma,
    kisiKalan: Math.max(0, AKTARIM_SERBEST - once - bekleyen - sapma),
    geriSatis,
    sapmaYon: yonu,
    serbest: Math.max(0, sapma - hediye),
  };
  if (hediye > 0 && (hediye > d.verenKalan || hediye > d.alanKalan)) return hata("pompa_siniri");
  return basarili(d);
}

/** Denetimden geçen işlemi kişi sayacına, hediye payını armağan tavanlarına yazar. */
export function pompaYaz(satici: Karakter, alici: Karakter, d: PompaDokumu, ay: number, mal?: MalId): void {
  aktarimYaz(satici, alici, d.sapma, mal, ay);
  if (d.serbest > 0) {
    const kazanan = d.sapmaYon === "saticidan" ? alici : satici;
    kazanan.ss = [ay, aylik(kazanan.ss, ay) + d.serbest];
  }
  if (d.hediye <= 0 || !d.yon) return;
  const veren = d.yon === "saticidan" ? satici : alici;
  const alan = d.yon === "saticidan" ? alici : satici;
  veren.hv = [ay, aylik(veren.hv, ay) + d.hediye];
  alan.ha = [ay, aylik(alan.ha, ay) + d.hediye];
}

/** Şenlik/Panayır etkinlikleri (src/etkinlik/) bacı düşürür ve ilan tavanını artırır; etkinlik yoksa sabitler. */
export const pazarBacOrani = (k: Pick<Kasaba, "pr">): number => Math.min(PAZAR_BAC_ORANI, k.pr?.ETK?.bac ?? PAZAR_BAC_ORANI);
export const pazarIlanTavani = (k: Pick<Kasaba, "pr">): number => PAZAR_ILAN_EN_COK + (k.pr?.ETK?.ilanEk ?? 0);

/** Bacı ve satıcıya kalanı hesaplar. */
export function bacHesapla(tutar: number, oran = PAZAR_BAC_ORANI): { bac: number; net: number } {
  const bac = Math.floor(tutar * oran);
  return { bac, net: tutar - bac };
}

function olay(t: string, k: string, n: number, p: OlayTaslagi["p"], w: string, h = "", g = ""): OlayTaslagi {
  return { t, w, h, g, n, k, p };
}

export function acikIlanlar(ek: EkonomiKaydi | undefined, o?: string): Ilan[] {
  return (ek?.il ?? []).filter((x) => x.d === "acik" && (o === undefined || x.o === o));
}

/** POST /v1/pazar/ilan {tur, mal, adet, fiyat, sure?, kalite?}: emanet hemen kilitlenir. */
export function ilanAc(k: Kasaba, kar: Karakter, g: Record<string, unknown>, ay: number): Sonuc<{ ilan: Ilan; olay: OlayTaslagi }> {
  const tur = g.tur;
  if (tur !== "sat" && tur !== "al") return hata("ilan_gecersiz");
  const mal = malBul(g.mal);
  if (!mal || MALLAR[mal].taban <= 0) return hata("mal_gecersiz");
  if (!tamsayi(g.adet, 1, PAZAR_ADET_EN_COK) || !tamsayi(g.fiyat, 1, PAZAR_FIYAT_EN_COK)) return hata("ilan_gecersiz");
  const sure = g.sure === undefined ? PAZAR_SURE_VARSAYILAN : g.sure;
  if (!tamsayi(sure, 1, PAZAR_SURE_EN_COK)) return hata("ilan_gecersiz");
  const q = g.kalite === undefined ? 0 : g.kalite;
  if (!kaliteMi(q)) return hata("ilan_gecersiz");
  if (karakterYasi(kar, ay) < TEKLIF_YASI) return hata("yas_kapisi");
  const ek = ekonomiAl(k);
  if (acikIlanlar(ek, kar.o).length >= pazarIlanTavani(k)) return hata("ilan_siniri");
  const adet = g.adet;
  const fiyat = g.fiyat;
  let p: KaliteParti[] | undefined;
  let e = 0;
  if (tur === "sat") {
    // Adlı eşya yalnız `esya` kimliğiyle (adet 1) ilana çıkar; kimliksiz ilan onu hiç seçmez.
    const esya = esyaKimligi(g.esya);
    if (esya === null || (esya !== undefined && adet !== 1)) return hata("ilan_gecersiz");
    const eksik = secimNedeni(kar, mal, q, adet, esya);
    if (eksik) return hata(eksik);
    p = kaliteliCikar(kar, mal, adet, q, esya)!;
  } else {
    e = adet * fiyat;
    if (kar.pa < e) return hata("para_yok");
    kar.pa -= e;
  }
  const ilan: Ilan = { i: ek.n++, t: tur, o: kar.o, oa: kar.ad, ml: mal, q, n: adet, n0: adet, f: fiyat, ac: ay, sa: ay + sure - 1, e, d: "acik", ...(p ? { p } : {}) };
  ek.il.push(ilan);
  return basarili({
    ilan,
    olay: olay("pazar", `olay.pazar.ilan.${tur}`, 2, { kim: oyuncuRef(kar), mal, adet, fiyat, kalite: KALITE_ADLARI[q] }, kar.o),
  });
}

export function ilanBul(k: Kasaba, idHam: unknown): Ilan | undefined {
  const i = ilanCoz(idHam);
  return i === undefined ? undefined : k.ek?.il.find((x) => x.i === i);
}

export interface IlanIslemSonucu {
  ilan: Ilan;
  adet: number;
  kalite: Kalite;
  tutar: number;
  /** Satıcının bacı ve eline geçen. */
  bac: number;
  net: number;
  karsilastirma: ReturnType<typeof karsilastirma>;
  pompa: PompaDokumu;
}

/** Partilerin baştan `adet` kadarını ayırır (ilan emanetinden). */
function partiAyir(p: KaliteParti[], adet: number): KaliteParti[] {
  const cikan: KaliteParti[] = [];
  let kalan = adet;
  for (const x of p) {
    if (kalan <= 0) break;
    const d = Math.min(kalan, x[1]);
    x[1] -= d;
    kalan -= d;
    cikan.push(partiParca(x, d));
  }
  for (let i = p.length - 1; i >= 0; i--) if (p[i]![1] <= 0) p.splice(i, 1);
  return cikan;
}

/** Gövdedeki isteğe bağlı `esya` kimliği (geçersizse null; yoksa undefined). */
export function esyaKimligi(ham: unknown): string | undefined | null {
  if (ham === undefined || ham === null) return undefined;
  return typeof ham === "string" && /^e[0-9a-z]{1,16}$/.test(ham) ? ham : null;
}

/** Seçimin eksik nedeni: adlı eşya yüzünden yetmiyorsa esya_kilitli, yoksa mal_yok (yetiyorsa null). */
export function secimNedeni(kar: Envanterli, mal: MalId, q: Kalite, adet: number, esya?: string): "mal_yok" | "esya_kilitli" | null {
  if (secilebilirAdet(kar, mal, q, esya) >= adet) return null;
  return esya === undefined && kaliteAdedi(kar, mal, q) >= adet ? "esya_kilitli" : "mal_yok";
}

/**
 * En az `q` kalitede elde olan en düşük kalite (yoksa null). Adlı eşya yalnız `esya` kimliğiyle verilir (o zaman
 * kalite de açıkça istenmelidir); kendiliğinden seçimde hiç verilmez.
 */
function teslimKalitesi(kar: Karakter, mal: MalId, q: Kalite, adet: number, istenen: unknown, esya?: string): Kalite | null {
  if (istenen !== undefined) return kaliteMi(istenen) && istenen >= q && secilebilirAdet(kar, mal, istenen, esya) >= adet ? istenen : null;
  if (esya !== undefined) return null;
  for (let x = q; x <= KALITE_NADIDE; x++) if (secilebilirAdet(kar, mal, x as Kalite) >= adet) return x as Kalite;
  return null;
}

/**
 * POST /v1/pazar/islem {ilan, adet, kalite?}: satış ilanından alır ya da alım ilanına satar. `ben` karşı taraf,
 * `sahip` ilan sahibi (yüklü). Bacı hazineye; hediye payı armağan tavanlarına yazılır.
 */
export function ilanIsle(
  k: Kasaba,
  ben: Karakter,
  sahip: Karakter | undefined,
  idHam: unknown,
  adetHam: unknown,
  kaliteHam: unknown,
  ay: number,
  esyaHam?: unknown,
): Sonuc<{ sonuc: IlanIslemSonucu; olaylar: OlayTaslagi[] }> {
  const ilan = ilanBul(k, idHam);
  if (!ilan) return hata("ilan_yok");
  if (ilan.d !== "acik" || ay > ilan.sa) return hata("ilan_kapandi");
  if (ilan.o === ben.o) return hata("kendine");
  if (!sahip) return hata("kisi_yok");
  if (engelliMi(k.tp, ben.o, sahip.o)) return hata("engelli");
  if (karakterYasi(ben, ay) < TEKLIF_YASI) return hata("yas_kapisi");
  if (!tamsayi(adetHam, 1, ilan.n)) return hata("ilan_gecersiz");
  const adet = adetHam;
  const tutar = adet * ilan.f;
  const satis = ilan.t === "sat";
  const satici = satis ? sahip : ben;
  const alici = satis ? ben : sahip;
  let q: Kalite = ilan.q;
  const esya = satis ? undefined : esyaKimligi(esyaHam);
  if (esya === null || (esya !== undefined && adet !== 1)) return hata("ilan_gecersiz");
  if (!satis) {
    const tq = teslimKalitesi(ben, ilan.ml, ilan.q, adet, kaliteHam, esya);
    if (tq === null) return hata(kaliteHam !== undefined && kaliteMi(kaliteHam) && esya === undefined ? (secimNedeni(ben, ilan.ml, kaliteHam, adet) ?? "mal_yok") : "mal_yok");
    q = tq;
  }
  // Pompa sınırı paradan önce denetlenir (kural akçeden bağımsızdır).
  const pompa = pompaDenetle(satici, alici, ilan.ml, q, adet, tutar, ay);
  if (!pompa.ok) return pompa;
  if (satis && ben.pa < tutar) return hata("para_yok");
  // --- değişiklikler (bütün denetimlerden sonra) ---
  pompaYaz(satici, alici, pompa.deger, ay, ilan.ml);
  const { bac, net } = bacHesapla(tutar, pazarBacOrani(k));
  if (satis) {
    ben.pa -= tutar;
    kaliteliEkle(ben, ilan.ml, elDegistir(partiAyir(ilan.p ?? [], adet), ay, "satis", ben.ad));
  } else {
    ilan.e -= tutar;
    kaliteliEkle(sahip, ilan.ml, elDegistir(kaliteliCikar(ben, ilan.ml, adet, q, esya)!, ay, "satis", sahip.ad));
  }
  satici.pa += net;
  if (bac > 0) hanedanKasabasi(k).hz += bac;
  ilan.n -= adet;
  (ilan.h ??= []).push([ay, ben.o, adet, tutar]);
  if (ilan.h.length > PAZAR_ISLEM_TUTULAN) ilan.h.splice(0, ilan.h.length - PAZAR_ISLEM_TUTULAN);
  if (ilan.n === 0) {
    ilan.d = "bitti";
    ilan.kp = ay;
    if (!satis && ilan.e > 0) {
      sahip.pa += ilan.e; // yuvarlama artığı olmaz (e = n × f), yine de emanet boşalır
      ilan.e = 0;
    }
  }
  const p = { kim: oyuncuRef(ben), mal: ilan.ml, adet, tutar, kalite: KALITE_ADLARI[q] };
  return basarili({
    sonuc: { ilan, adet, kalite: q, tutar, bac, net, karsilastirma: karsilastirma(ilan.ml, q, ilan.f), pompa: pompa.deger },
    olaylar: [olay("pazar", `olay.pazar.islem.${ilan.t}`, 3, p, ben.o, sahip.o, sahip.o)],
  });
}

/**
 * Emaneti sahibine iade eder (sahip yoksa akçe hazineye, mal kasaba stoğuna). Stok tavanını aşan sahipsiz mal yok
 * olur (B11): hazineye akçe yazılmaz, toplam akçe değişmezi korunur (mal akçeye çevrilip basılmaz). Döner: yok olan adet.
 */
export function iadeEt(k: Kasaba, ilan: Ilan, sahip: Karakter | undefined): number {
  let tasan = 0;
  if (sahip) {
    if (ilan.e > 0) sahip.pa += ilan.e;
    if (ilan.p && ilan.p.length > 0) kaliteliEkle(sahip, ilan.ml, ilan.p);
  } else {
    if (ilan.e > 0) hanedanKasabasi(k).hz += ilan.e;
    const n = (ilan.p ?? []).reduce((a, x) => a + x[1], 0);
    if (n > 0) {
      const st = (k.st ??= {}) as KasabaStogu;
      const once = st[ilan.ml] ?? 0;
      stogaEkle(st, ilan.ml, n);
      tasan = n - ((st[ilan.ml] ?? 0) - once);
    }
  }
  ilan.e = 0;
  ilan.p = [];
  return tasan;
}

/** POST /v1/pazar/geri {ilan}: sahibi ilanı kapatır, kalan emanet iade edilir. */
export function ilanGeri(k: Kasaba, kar: Karakter, idHam: unknown, ay: number): Sonuc<{ ilan: Ilan; iade: { akce: number; adet: number } }> {
  const ilan = ilanBul(k, idHam);
  if (!ilan) return hata("ilan_yok");
  if (ilan.o !== kar.o) return hata("taraf_degil");
  if (ilan.d !== "acik") return hata("ilan_kapandi");
  const iade = { akce: ilan.e, adet: (ilan.p ?? []).reduce((a, x) => a + x[1], 0) };
  iadeEt(k, ilan, kar);
  ilan.d = "geri";
  ilan.kp = ay;
  return basarili({ ilan, iade });
}

/** Ay dönümü: süresi dolan ilanlar düşer, emanet iade edilir; eski kapalılar temizlenir. */
export function ilanDonumu(k: Kasaba, ay: number): OlayTaslagi[] {
  const ek = k.ek;
  if (!ek) return [];
  const olaylar: OlayTaslagi[] = [];
  for (const ilan of ek.il) {
    if (ilan.d !== "acik" || ay <= ilan.sa) continue;
    const sahip = k.kar.get(ilan.o);
    const iade = { akce: ilan.e, adet: (ilan.p ?? []).reduce((a, x) => a + x[1], 0) };
    iadeEt(k, ilan, sahip);
    if (sahip) defterYaz(sahip, ay, "pazarIade", iade.akce);
    ilan.d = "dustu";
    ilan.kp = ay;
    olaylar.push(olay("pazar", "olay.pazar.dustu", 2, { mal: ilan.ml, adet: iade.adet, akce: iade.akce }, ilan.o, "", ilan.o));
  }
  ek.il = ek.il.filter((x) => x.d === "acik" || ay - (x.kp ?? ay) < PAZAR_KAPALI_TUTMA_AY);
  return olaylar;
}

/** Emanetteki toplam akçe (değişmez denetimi ve defter görünümü için). */
export function pazarEmaneti(ek: EkonomiKaydi | undefined, o?: string): number {
  return (ek?.il ?? []).filter((x) => x.d === "acik" && (o === undefined || x.o === o)).reduce((a, x) => a + x.e, 0);
}

/** İlan görünümü (karşılaştırma dökümüyle). */
export function ilanGorunumu(ilan: Ilan, ben: string, ay: number, taraf?: { kar: Karakter; hesap: (o: string) => string | undefined }) {
  const n = ilan.p?.reduce((a, x) => a + x[1], 0) ?? 0;
  const yapanlar = [...new Set((ilan.p ?? []).map((x) => x[2]).filter((x): x is string => x !== undefined))];
  return {
    id: ilanKimlik(ilan.i),
    tur: ilan.t,
    sahip: { id: ilan.o, ad: ilan.oa },
    benim: ilan.o === ben,
    mal: ilan.ml,
    kalite: KALITE_ADLARI[ilan.q],
    kademe: ilan.q,
    kalan: ilan.n,
    ilk: ilan.n0,
    birimFiyat: ilan.f,
    toplam: ilan.n * ilan.f,
    emanet: ilan.t === "sat" ? { adet: n, akce: 0 } : { adet: 0, akce: ilan.e },
    yapanlar,
    acilis: ilan.ac,
    son: ilan.sa,
    kalanAy: Math.max(0, ilan.sa - ay + 1),
    durum: ilan.d,
    karsilastirma: karsilastirma(ilan.ml, ilan.q, ilan.f),
    // Y1: bu ay bu kişiyle kalan serbest sapma (yalnız başkasının ilanında).
    ...(taraf && ilan.o !== ben ? { kisi: aktarimGorunumu(taraf.kar, taraf.hesap(ilan.o), ay, ilan.ml, ilan.t === "sat" ? "al" : "sat") } : {}),
    islemler: (ilan.h ?? []).map(([a, kim, adet, tutar]) => ({ ay: a, kim, adet, tutar })),
    // Adlı eşyanın herkese açık görünümü (alıcı satın almadan görür; yadigâr geçmişi yok). Yoksa alan eklenmez.
    ...(ilanEsyalari(ilan).length ? { esyalar: ilanEsyalari(ilan) } : {}),
  };
}

function ilanEsyalari(ilan: Ilan) {
  return (ilan.p ?? []).filter((x) => x[4] && x[1] > 0).map((x) => esyaKamuGorunumu(ilan.ml, x[0], x[4]!));
}
