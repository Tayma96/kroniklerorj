// Han masası (Faz 10) istemci biçimleri: online-server/src/han/tipler.ts ve ikram.ts ile birebir (WebSocket iletileri,
// masa görünümü, olay, anons, GET /v1/han, POST /v1/han/eylem, POST /v1/han/ikram). İstemci sonuç hesaplamaz: koltuk,
// sıra, masa başı, olay ve katılım listesi sunucudan gelir; burada yalnız biçim denetlenir ve niyet gönderilir.
import { useMemo } from "react";
import type { YolcuKarti } from "./tezgah-veri";
import { useOnline } from "./durum";
import { ekCagir, soketAdresi, metinMi, nesneMi, sayiMi, type EkSonuc } from "./ek-istemci";
import { oturumOku } from "./depo";
import { sahteHanIstemci } from "./sahte-han";
import type { Dil, KisiAdi } from "./protokol";
import { oyunGorunumuMu, type OyunGorunumu, type OyunIletisi } from "./masa-oyun-veri";

/** [sunucu kurallar.ts] Varsayılan koltuk sayısı (GET /v1/han `koltuk` alanı esastır). */
export const KOLTUK_SAYISI = 6;
/** [sunucu kurallar.ts] Hanın salonu: bağlanma numarası, konuşma yeri (0 baş köşe) ve dinleyen sınırı. */
export const SALON_NO = 90;
export const SALON_KOLTUK = 9;
export const SALON_DINLEYICI = 60;
/** [sunucu kurallar.ts] Bir masaya en çok çağrılan ve iki saz arası süre (ms). */
export const DAVET_EN_COK = 12;
export const SAZ_ARALIK_MS = 90_000;
/** [sunucu kurallar.ts] Sohbet iletisi ve söz/şart metninin en çok harfi. */
export const ILETI_EN_UZUN = 240;
export const SART_EN_UZUN = 240;
/** WebSocket kapanış kodları (sunucu kurallar.ts KAPANIS). Bu kodlarda kendiliğinden yeniden bağlanılmaz. */
export const KAPANIS = { baskaBaglanti: 4001, uzaklastirildi: 4003, atildi: 4004, baskaMasa: 4005, hesapSilindi: 4006, oturumKapandi: 4007 } as const;
/** Şikâyet nedenleri (sunucu yonetim/sikayet.ts). */
export const SIKAYET_NEDENLERI = ["kufur", "taciz", "uygunsuzAd", "hile", "dolandiricilik", "spam", "cocukGuvenligi", "diger"] as const;
export type SikayetNedeni = (typeof SIKAYET_NEDENLERI)[number];

export type HanTuru = "han" | "kucukHan" | "menzil";
export type MasaTuru = "acik" | "ozel" | "meclis" | "tuccar";
/** `kilitli`: masa başı yeni oturan ve sıraya gireni kabul etmiyor (ayakta dinleme sürer; eski sunucuda yok). */
/** `hk`: kilidi hancı koydu (masa başı açamaz; masa boşalınca da sürer). */
export interface MasaAyari { tur: MasaTuru; acik: boolean; sesli: boolean; kavgaYasak: boolean; kilitli?: boolean; davet?: string[]; hk?: true }
/** İsim plakası. `cerceve` sunucunun sahiplikten eklediği Debdebe süsüdür; oyun mantığı okumaz. */
/** `mudavim`: bu yerleşimin müdavim rozeti; `ozan`: ana mesleği ozan (salonda saz çalabilir). */
/** `kisi`: karakter kimliği ("o123"; /v1/oyuncu/:id) ve `nam` (0–400): kişi kartı için; yoksa profil/engel kapalı kalır. */
/** `hanci`: bu hanın masa yetkilisi (tapu sahibi, vekil ya da `masa` yetkili çalışan); masada moderasyon yapabilir. */
export interface Plaka { hesap: string; ad: string; cerceve?: string; mudavim?: true; ozan?: true; balon?: string; masaSusu?: string; kisi?: string; nam?: number; hanci?: true }
/** Boş masada oturur görünen NPC müdavim (sunucu han/npc-mudavim.ts): koltuk tutmaz, hiçbir eylemin hedefi olmaz.
 *  `soz.k` i18n anahtarıdır (`onl.han.npc.*`), `soz.p` söylentideki oyuncunun adı (%1). */
export interface NpcMudavim { id: string; adlar: Record<Dil, string>; soz: { k: string; p?: string } }
/** Ücretli özel masanın içeridekilere giden bilgisi. `pay`: yeni oturacak kişinin payı (0: pay yok). */
export interface OzelMasaGorunumu { sahip: string; sahipAd: string; pay: number; odeyen: string[]; gizli: boolean; istek: { hesap: string; ad: string }[] }
/** Salondaki özel masa sırasının satırı. Gizli odadan yalnız varlığı gelir. */
export type OzelMasaSatiri =
  | { gizli: true }
  | { gizli?: undefined; masa: number; sahipAd: string; kisiler: Plaka[]; oturan: number; dolu: boolean; oyun?: string; pay: number };
export interface MasaGorunumu {
  ozel?: OzelMasaGorunumu;
  no: number;
  koltuklar: (Plaka | null)[];
  masaBasi: string | null;
  sira: Plaka[];
  ayakta: number;
  ayar: MasaAyari;
  npc?: NpcMudavim[];
}
export const HAN_EYLEMLERI = ["yemin", "sozlesme", "ittifak", "ihbar", "meydanOku", "kabul"] as const;
export type HanEylemi = (typeof HAN_EYLEMLERI)[number];
export type MasaOlayTuru = HanEylemi | "atma";
export type TeklifTuru = "sozlesme" | "ittifak" | "meydanOku";
export interface MasaOlayi {
  no: number;
  masa: string;
  tur: MasaOlayTuru;
  kim: string;
  hedef?: string;
  olay?: number;
  sart?: string;
  zaman: number;
  katilim: string[];
  durum?: "teklif" | "kabul";
  kabulOlay?: number;
  /** Kabul olayında onaylanan teklifin türü. */
  teklifTur?: TeklifTuru;
  /** `atma`: hancı yetkisiyle çıkarıldı. */
  hanci?: true;
}

export type AnonsTuru = "ikram" | "armagan" | "debdebe" | "ziyafet";
/** Ziyafet anonsu hedefsizdir (bütün masaya). */
export interface MasaAnonsu {
  tur: AnonsTuru; kim: string; hedef?: string; oge: string; zaman: number;
  /** Debdebe armağanı: büyüklük (1 masadaki an, 2 bütün masa, 3 bütün han, 4 tören), verildiği masa, not, iki kişi (yerleşim
   *  kimliği ve adı; başka masadakiler plakayı görmez) ve alanda süren süsler. */
  olcek?: 1 | 2 | 3 | 4; masa?: number; not?: string; veren?: KisiAdi; alan?: KisiAdi; sus?: Record<string, unknown>;
}

/** İstemci → sunucu (WebSocket metin çerçevesi). */
export type IstemciIletisi =
  /** `pay`: oyuncunun düğmede görüp onayladığı pay. */
  | { t: "otur"; koltuk?: number; pay?: number }
  | { t: "gizli"; acik: boolean }
  | { t: "yerYanit"; hedef: string; kabul: boolean }
  | { t: "kalk" }
  | { t: "yaz"; metin: string }
  | { t: "sustur"; hedef: string }
  | { t: "susturKaldir"; hedef: string }
  | { t: "at"; hedef: string }
  | { t: "oneAl"; hedef: string }
  | { t: "rapor"; hedef: string; neden: SikayetNedeni; aciklama?: string; istekNo: string }
  // Faz 16 ses (sunucu han/tipler.ts): konuşma göstergesi, masa başının ses kesmesi, söz isteme
  | { t: "konus"; acik: boolean }
  | { t: "sesKapat"; hedef: string }
  | { t: "sesAc"; hedef: string }
  | { t: "sozIste" }
  | { t: "sozGeri" }
  | { t: "sozVer"; hedef: string; kabul?: boolean }
  /** Masa başının masa ayarı (yalnız masa başı; sunucu doğrular). */
  | { t: "ayar"; kavgaYasak?: boolean; kilitli?: boolean; sesli?: boolean; tur?: "acik" | "ozel" }
  /** Salonda ozan saz çalar. */
  | { t: "saz" }
  /** Özel masaya davet (yalnız masa başı); `kaldir` daveti geri alır. */
  | { t: "davet"; hedef: string; kaldir?: true }
  /** Han masa oyunları (src/han/oyun/masa-oyun.ts). */
  | OyunIletisi;

/** Masanın ses durumu (sunucu SesDurumu). Yalnız kimlikler; ses kaydedilmez. */
export interface SesDurumu {
  acik: boolean;
  neden?: "yapilandirilmadi" | "masa_sessiz";
  yayin: { hesap: string; iz: string }[];
  konusan: string[];
  kapali: string[];
  soz: Plaka[];
}
export type SesAlt = "oturum" | "yayin" | "dinle" | "anlas" | "kapat";
export interface IceSunucusu { urls: string[] | string; username?: string; credential?: string }
export interface SdpYaniti { type: "offer" | "answer"; sdp: string }

/** Sunucu → istemci. */
export type SunucuIletisi =
  | { t: "hosgeldin"; ben: Plaka; susturma: { bitis: number | null } | null; masa: MasaGorunumu; ses?: SesDurumu; /** Salonda: içerideki herkes; sonrası `giren`/`cikan`. */ kisiler?: Plaka[]; /** Salonda: özel masalar sırası; sonrası `ozelMasalar`. */ ozelMasalar?: OzelMasaSatiri[]; oyun?: OyunGorunumu | null }
  /** Masa oyunu görünümü (kişiye özel; oyun yoksa null). */
  | { t: "oyun"; oyun: OyunGorunumu | null }
  /** Salona biri geldi (`yeni`: "hana girdi" diye duyurulur) ya da ayrıldı. */
  | { t: "giren"; kisi: Plaka; yeni?: true }
  | { t: "cikan"; hesap: string }
  | { t: "saz"; hesap: string; ad: string; ezgi: number; zaman: number }
  /** Biri beni masasına çağırdı. */
  | { t: "masaDaveti"; kim: string; ad: string; masa: number; /** Otururken ödeyeceğim pay. */ pay?: number; /** Yer isteğim kabul edildi. */ kabul?: true }
  | { t: "ozelMasalar"; liste: OzelMasaSatiri[] }
  | { t: "sesDurum"; ses: SesDurumu }
  | { t: "durum"; masa: MasaGorunumu }
  | { t: "ileti"; hesap: string; ad: string; koltuk: number; metin: string; zaman: number; balon?: string }
  | { t: "olay"; olay: MasaOlayi }
  | { t: "anons"; anons: MasaAnonsu }
  | { t: "sessiz"; liste: string[] }
  | { t: "rapor"; sonuc: unknown }
  | { t: "hata"; hata: string; istek?: string; bitis?: number | null };

/** `tanidik`: o masada oturan dost/hane üyesi sayısı (kimlik gelmez). Liste sunucuda bu sayıya göre sıralı. */
export interface MasaOzeti { no: number; oturan: number; ayakta: number; sira: number; ayar: MasaAyari; tanidik?: number; /** Bu özel masaya davetliyim. */ davetli?: true }
export const IKRAMLAR = ["ekmek", "serbet", "yemek", "gulSuyu"] as const;
export type IkramId = (typeof IKRAMLAR)[number];
export interface MenuSatiri { id: IkramId; fiyat: number }
/**
 * 4.9 Çoklu han kartı (sunucu han/tipler.ts HanKarti): `no` istemcinin `han` parametresidir (1 = NPC'nin işlettiği ya da
 * devralınmış 1. han). `oda` NPC hanında null; `masa` seçili olmayan hanlarda bir değişim gecikmeli olabilir.
 */
export interface HanKarti {
  no: number;
  isletme: string;
  sahip: "npc" | "oyuncu";
  sahipKisi?: { id: string; ad: string };
  /** İşletme adı (oyuncu koyar; boşsa tür adı gösterilir). */
  ad: string;
  seviye: number;
  /** Fiyat çarpanı (%): menü, ziyafet ve oda fiyatı. NPC hanında 100. */
  fc: number;
  acik: boolean;
  oda: { dolu: number; kapasite: number } | null;
  /** Benim bu handaki müdavim rozetim ("tanidik" | "mudavim" | "demirbas") ya da null. */
  mudavim: string | null;
  masa?: { sayi: number; acik: number; oturan: number; salon?: number };
  /** Tezgâh modeli: son ay dönümündeki yolcu payı (yalnız hanın sahibi ve oyuncu çalışanı görür). */
  yolcu?: YolcuKarti;
  /** Bu handa özel masa kursam ödeyeceğim (kendi hanımda 0; öğrenilemediyse yok). */
  ucret?: number;
}
/** GET /v1/han?han=N. `menu` taban fiyatlardır (oyuncu hanında `fc` ile çarpılır); `hanlar` eski sunucuda yok. */
export interface HanOzeti {
  yerlesim: { id: string; ad: string };
  /** `ad` her zaman hanın tür adıdır (Han, Küçük Han, Menzil); işletme adı `hanlar[].ad`. `no` eski sunucuda yok. */
  han: { tur: HanTuru; ad: string; no?: number; isletme?: string };
  koltuk: number;
  /** Hanın salonu (eski sunucuda yok). */
  salon?: { no: number; koltuk: number; dinleyici: number; kisi: number };
  masalar: MasaOzeti[];
  menu?: MenuSatiri[];
  hanlar?: HanKarti[];
}
/** [sunucu mulk/tapu.ts HAN_NO_EN_COK] Han numarası 1..9; geçersiz parametre 1. hana düşer. */
export const HAN_NO_EN_COK = 9;
export function hanNoCoz(ham: unknown): number {
  const n = typeof ham === "number" ? ham : typeof ham === "string" && /^[1-9]$/.test(ham) ? Number(ham) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= HAN_NO_EN_COK ? n : 1;
}
/** Seçili hanın kartı (eski sunucuda ya da liste gelmezse undefined). */
export const seciliKart = (o: HanOzeti | null | undefined): HanKarti | undefined => o?.hanlar?.find((k) => k.no === (o.han.no ?? 1));
/**
 * Görünen menü fiyatı: oyuncu hanında sunucunun ödeme formülüyle (mulkluHanOdemesi: tavan, en az 1) çarpanlı; NPC hanında
 * taban. Yalnız gösterim içindir; ödenen tutar ikram/ziyafet yanıtından okunur.
 */
export function hanMenusu(o: HanOzeti | null | undefined): MenuSatiri[] | undefined {
  if (!o?.menu) return undefined;
  const k = seciliKart(o);
  if (!k || k.sahip !== "oyuncu") return o.menu;
  return o.menu.map((m) => ({ ...m, fiyat: Math.max(1, Math.ceil((m.fiyat * k.fc) / 100 - 1e-9)) }));
}
export interface HanEylemGirdisi { masa: number; tur: HanEylemi; hedef?: string; olay?: number; sart?: string; istekNo: string }
export interface IkramGirdisi { masa: number; hedef: string; ikram: IkramId; istekNo: string }
export interface IkramSonucu { ikram: string; fiyat: number; para: number; anons: MasaAnonsu }

// ---------------------------------------------------------------- biçim denetimi

const ayarMi = (v: unknown): v is MasaAyari => nesneMi(v) && metinMi(v.tur) && typeof v.acik === "boolean" && typeof v.kavgaYasak === "boolean";
const plakaMi = (v: unknown): v is Plaka => nesneMi(v) && metinMi(v.hesap) && metinMi(v.ad);
const ozelGorunumMu = (v: unknown): v is OzelMasaGorunumu =>
  nesneMi(v) && metinMi(v.sahip) && metinMi(v.sahipAd) && sayiMi(v.pay) && typeof v.gizli === "boolean" && Array.isArray(v.odeyen) && v.odeyen.every(metinMi) && Array.isArray(v.istek) && v.istek.every(plakaMi);
const ozelSatirMi = (v: unknown): v is OzelMasaSatiri =>
  nesneMi(v) && (v.gizli === true || (sayiMi(v.masa) && metinMi(v.sahipAd) && Array.isArray(v.kisiler) && v.kisiler.every(plakaMi) && sayiMi(v.oturan) && typeof v.dolu === "boolean" && sayiMi(v.pay)));
const NPC_DILLERI = ["tr", "en", "es", "pt", "ar", "ru"] as const;
export const npcMudavimMi = (v: unknown): v is NpcMudavim =>
  nesneMi(v) && metinMi(v.id) && /^n[0-9]+$/.test(v.id) && nesneMi(v.adlar) && NPC_DILLERI.every((d) => metinMi((v.adlar as Record<string, unknown>)[d]))
  && nesneMi(v.soz) && metinMi(v.soz.k) && v.soz.k.startsWith("onl.han.npc.") && (v.soz.p === undefined || metinMi(v.soz.p));
export const masaGorunumuMu = (v: unknown): v is MasaGorunumu =>
  nesneMi(v) && sayiMi(v.no) && Array.isArray(v.koltuklar) && v.koltuklar.every((k) => k === null || plakaMi(k))
  && (v.masaBasi === null || metinMi(v.masaBasi)) && Array.isArray(v.sira) && v.sira.every(plakaMi) && sayiMi(v.ayakta) && ayarMi(v.ayar)
  && (v.npc === undefined || (Array.isArray(v.npc) && v.npc.every(npcMudavimMi))) && (v.ozel === undefined || ozelGorunumMu(v.ozel));
export const masaOlayiMi = (v: unknown): v is MasaOlayi =>
  nesneMi(v) && sayiMi(v.no) && metinMi(v.tur) && metinMi(v.kim) && sayiMi(v.zaman) && Array.isArray(v.katilim);
const anonsKisisiMi = (v: unknown) => v === undefined || (nesneMi(v) && typeof v.id === "string" && metinMi(v.ad));
export const anonsMu = (v: unknown): v is MasaAnonsu =>
  nesneMi(v) && metinMi(v.kim) && metinMi(v.oge) && sayiMi(v.zaman) && (v.olcek === undefined || sayiMi(v.olcek)) && (v.not === undefined || typeof v.not === "string")
  && anonsKisisiMi(v.veren) && anonsKisisiMi(v.alan) && (v.sus === undefined || nesneMi(v.sus))
  && ((v.tur === "ikram" || v.tur === "armagan" || v.tur === "debdebe") ? metinMi(v.hedef) : v.tur === "ziyafet" && (v.hedef === undefined || metinMi(v.hedef)));
const masaOzetiMi = (v: unknown): v is MasaOzeti => nesneMi(v) && sayiMi(v.no) && sayiMi(v.oturan) && sayiMi(v.ayakta) && sayiMi(v.sira) && ayarMi(v.ayar);
const hanKartiMi = (v: unknown): v is HanKarti =>
  nesneMi(v) && sayiMi(v.no) && metinMi(v.isletme) && (v.sahip === "npc" || v.sahip === "oyuncu") && typeof v.ad === "string"
  && sayiMi(v.seviye) && sayiMi(v.fc) && typeof v.acik === "boolean" && (v.oda === null || (nesneMi(v.oda) && sayiMi(v.oda.dolu) && sayiMi(v.oda.kapasite)))
  && (v.mudavim === null || metinMi(v.mudavim)) && (v.sahipKisi === undefined || (nesneMi(v.sahipKisi) && metinMi(v.sahipKisi.id) && typeof v.sahipKisi.ad === "string"))
  && (v.masa === undefined || (nesneMi(v.masa) && sayiMi(v.masa.sayi) && sayiMi(v.masa.acik) && sayiMi(v.masa.oturan)));
const hanOzetiHamMi = (v: unknown): v is HanOzeti =>
  nesneMi(v) && nesneMi(v.yerlesim) && metinMi(v.yerlesim.ad) && nesneMi(v.han) && metinMi(v.han.ad) && metinMi(v.han.tur)
  && sayiMi(v.koltuk) && Array.isArray(v.masalar) && v.masalar.every(masaOzetiMi)
  && (v.menu === undefined || (Array.isArray(v.menu) && v.menu.every((m) => nesneMi(m) && metinMi(m.id) && sayiMi(m.fiyat))));
/** Bozuk kartlar listeden düşer (liste bozulursa yalnız seçili han görünür; masalar yine açılır). */
const hanOzetiMi = (v: unknown): v is HanOzeti => {
  if (!hanOzetiHamMi(v)) return false;
  const ham = (v as { hanlar?: unknown }).hanlar;
  if (ham !== undefined) (v as { hanlar?: HanKarti[] }).hanlar = Array.isArray(ham) ? ham.filter(hanKartiMi) : undefined;
  return true;
};
export const sesDurumuMu = (v: unknown): v is SesDurumu =>
  nesneMi(v) && typeof v.acik === "boolean" && Array.isArray(v.yayin) && v.yayin.every((y) => nesneMi(y) && metinMi(y.hesap) && metinMi(y.iz))
  && Array.isArray(v.konusan) && v.konusan.every(metinMi) && Array.isArray(v.kapali) && v.kapali.every(metinMi) && Array.isArray(v.soz) && v.soz.every(plakaMi);
const eylemYanitiMi = (v: unknown): v is { olay: MasaOlayi } => nesneMi(v) && masaOlayiMi(v.olay);
const ikramYanitiMi = (v: unknown): v is IkramSonucu => nesneMi(v) && metinMi(v.ikram) && sayiMi(v.fiyat) && sayiMi(v.para) && anonsMu(v.anons);

/** Sunucu çerçevesini çözer; tanınmayan ya da bozuk çerçeve undefined (sessizce atlanır). */
export function sunucuIletisiCoz(ham: unknown): SunucuIletisi | undefined {
  let v: unknown = ham;
  if (typeof ham === "string") {
    try { v = JSON.parse(ham); } catch { return undefined; }
  }
  if (!nesneMi(v) || !metinMi(v.t)) return undefined;
  switch (v.t) {
    case "hosgeldin": {
      if (!plakaMi(v.ben) || !masaGorunumuMu(v.masa) || !(v.ses === undefined || sesDurumuMu(v.ses))) return undefined;
      // Bozuk oyun ya da kişi alanı bağlantıyı düşürmez: yok sayılır.
      const { kisiler, ozelMasalar, oyun, ...geri } = v;
      return { ...geri, ...(Array.isArray(kisiler) ? { kisiler: kisiler.filter(plakaMi) } : {}), ...(Array.isArray(ozelMasalar) ? { ozelMasalar: ozelMasalar.filter(ozelSatirMi) } : {}), ...(oyunGorunumuMu(oyun) ? { oyun } : {}) } as SunucuIletisi;
    }
    case "oyun": return v.oyun === null || oyunGorunumuMu(v.oyun) ? (v as SunucuIletisi) : undefined;
    case "giren": return plakaMi(v.kisi) ? (v as SunucuIletisi) : undefined;
    case "cikan": return metinMi(v.hesap) ? (v as SunucuIletisi) : undefined;
    case "saz": return metinMi(v.hesap) && metinMi(v.ad) && sayiMi(v.ezgi) && sayiMi(v.zaman) ? (v as SunucuIletisi) : undefined;
    case "masaDaveti": return metinMi(v.kim) && typeof v.ad === "string" && sayiMi(v.masa) && (v.pay === undefined || sayiMi(v.pay)) ? (v as SunucuIletisi) : undefined;
    case "ozelMasalar": return Array.isArray(v.liste) ? ({ t: "ozelMasalar", liste: v.liste.filter(ozelSatirMi) }) : undefined;
    case "sesDurum": return sesDurumuMu(v.ses) ? (v as SunucuIletisi) : undefined;
    case "durum": return masaGorunumuMu(v.masa) ? (v as SunucuIletisi) : undefined;
    case "ileti": return metinMi(v.hesap) && metinMi(v.ad) && sayiMi(v.koltuk) && metinMi(v.metin) && sayiMi(v.zaman) ? (v as SunucuIletisi) : undefined;
    case "olay": return masaOlayiMi(v.olay) ? (v as SunucuIletisi) : undefined;
    case "anons": return anonsMu(v.anons) ? (v as SunucuIletisi) : undefined;
    case "sessiz": return Array.isArray(v.liste) && v.liste.every(metinMi) ? (v as SunucuIletisi) : undefined;
    case "rapor": return v as SunucuIletisi;
    case "hata": return metinMi(v.hata) ? (v as SunucuIletisi) : undefined;
    default: return undefined;
  }
}

/** Harf sayısı (birleşik karakterler dahil kod noktası); sunucu da kod noktası sayar. */
export const harfSayisi = (s: string) => [...s].length;
/** Gönderilecek tek satırlık metin (sunucu da aynı biçimde temizler; buradaki yalnız sayaç içindir). */
export const tekSatir = (s: string) => s.replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();

// ---------------------------------------------------------------- uçlar

/** Masaya bağlanacak soket (gerçek WebSocket ya da sahte); han-soket.ts yönetir. */
export interface HamSoket {
  gonder(ileti: IstemciIletisi): void;
  kapat(): void;
  /** Dinleyiciler bir kez bağlanır. */
  dinle(d: { acildi: () => void; ileti: (v: SunucuIletisi) => void; kapandi: (kod: number) => void }): void;
}

/**
 * Bir hana bağlı istemci (4.9): bütün çağrılar `hanNo`yu taşır (GET'te `?han=N`, POST gövdesinde `han`). Han değişince
 * yeni istemci alınır (useHanIstemci(hanNo)); böylece hiçbir çağrı sessizce 1. hana düşmez.
 */
export interface HanIstemci {
  readonly hanNo: number;
  han(dil: Dil): Promise<EkSonuc<HanOzeti>>;
  eylem(g: HanEylemGirdisi): Promise<EkSonuc<{ olay: MasaOlayi }>>;
  ikram(g: IkramGirdisi): Promise<EkSonuc<IkramSonucu>>;
  /** Masaya yeni bağlantı açar; adres yoksa undefined. */
  soket(no: number): HamSoket | undefined;
  /** Faz 16 ses uçları (POST /v1/han/masa/:no/ses/<alt>); sunucu Realtime'a vekildir. */
  ses(no: number, alt: SesAlt, govde: Record<string, unknown>): Promise<EkSonuc<Record<string, unknown>>>;
  /** Boş bir masayı özel açar, salondakileri çağırır. `ucret`: düğmede görünen tutar (sunucu karşılaştırır). */
  masaKur(g: { davet: string[]; ucret: number; bolus?: boolean; gizli?: boolean; istekNo: string }): Promise<EkSonuc<MasaKurSonucu>>;
  /** Oturduğum masaya salondakileri çağırır. */
  masayaCagir(g: { masa: number; davet: string[]; istekNo: string }): Promise<EkSonuc<MasaKurSonucu>>;
  /** Açık özel masadan yer ister; yanıtı masanın sahibi içeriden verir. */
  yerIste(g: { masa: number; istekNo: string }): Promise<EkSonuc<Record<string, unknown>>>;
  /** H7: masaya akçeyle ziyafet (cömertlik namı; bedel sunucuda). */
  ziyafet(g: { masa: number; istekNo: string }): Promise<EkSonuc<ZiyafetSonucu>>;
  /** H10: han ilan panosu. */
  pano(): Promise<EkSonuc<PanoYaniti>>;
  panoAs(g: { metin: string; tur: PanoTuru; istekNo: string }): Promise<EkSonuc<PanoYaniti>>;
  /** Kendi ilanını siler; hancı (pano yanıtında `hanci`) kendi hanındaki başkasının ilanını da kaldırır. */
  panoSil(g: { ilan: string; istekNo: string }): Promise<EkSonuc<PanoYaniti>>;
  ilanSikayet(g: { ilan: string; neden: SikayetNedeni; aciklama?: string; istekNo: string }): Promise<EkSonuc<Record<string, unknown>>>;
  /** Önizleme/geliştirici hanı: ses yerel modül olmadan taklit edilir. */
  sahte?: boolean;
}

export const PANO_TURLERI = ["etkinlik", "is", "ozan"] as const;
export type PanoTuru = (typeof PANO_TURLERI)[number];
export interface PanoIlani { id: string; tur: PanoTuru; metin: string; kisi: { id: string; ad: string }; zaman: number; bitis: number; benim: boolean }
/** Pano yanıtı: `hanci` isteyen bu hanın masa yetkilisiyse true (başkasının ilanını kaldırabilir). */
export interface PanoYaniti { ilanlar: PanoIlani[]; hanci?: boolean }
export interface MasaKurSonucu { masa: number; davetli: number; ucret?: number; pay?: number; para?: number }
const masaKurMu = (v: unknown): v is MasaKurSonucu => nesneMi(v) && sayiMi(v.masa) && sayiMi(v.davetli);
export interface ZiyafetSonucu { bedel: number; para: number; nam: number }
/** [sunucu han/pano.ts ile aynı] İlan metni sınırı. */
export const PANO_METIN_EN_UZUN = 200;
const ilanMi = (v: unknown): v is PanoIlani => nesneMi(v) && metinMi(v.id) && metinMi(v.metin) && metinMi(v.tur) && nesneMi(v.kisi) && sayiMi(v.zaman);
const ilanlarMi = (v: unknown): v is PanoYaniti => nesneMi(v) && Array.isArray(v.ilanlar) && v.ilanlar.every(ilanMi) && (v.hanci === undefined || typeof v.hanci === "boolean");
const ziyafetMi = (v: unknown): v is ZiyafetSonucu => nesneMi(v) && sayiMi(v.bedel) && sayiMi(v.para) && sayiMi(v.nam);

export function httpHanIstemci(soketAc: (no: number, han: number) => HamSoket | undefined, hanNo = 1): HanIstemci {
  const han = hanNoCoz(hanNo);
  return {
    hanNo: han,
    han: (dil) => ekCagir({ yontem: "GET", yol: `/v1/han?dil=${dil}&han=${han}`, tekrar: true }, hanOzetiMi),
    // istekNo ile tekrar güvenli (sunucu aynı istekNo'ya aynı olayı döndürür; ikram ikinci kez ödetmez).
    eylem: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/eylem", govde: { ...g, han }, tekrar: true }, eylemYanitiMi),
    ikram: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/ikram", govde: { ...g, han }, tekrar: true }, ikramYanitiMi),
    soket: (no) => soketAc(no, han),
    // Ses çağrıları tekrar edilmez: her biri SFU durumunu değiştirir (yanıtı kaybolan istek yeniden kurulur).
    ses: (no, alt, govde) => ekCagir({ yontem: "POST", yol: `/v1/han/masa/${no}/ses/${alt}?han=${han}`, govde, tekrar: false }, nesneMi),
    masaKur: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/masa/kur", govde: { ...g, han }, tekrar: true }, masaKurMu),
    masayaCagir: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/masa/davet", govde: { ...g, han }, tekrar: true }, masaKurMu),
    yerIste: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/masa/yer", govde: { ...g, han }, tekrar: true }, nesneMi),
    ziyafet: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/ziyafet", govde: { ...g, han }, tekrar: true }, ziyafetMi),
    pano: () => ekCagir({ yontem: "GET", yol: `/v1/han/pano?han=${han}`, tekrar: true }, ilanlarMi),
    panoAs: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/pano", govde: { ...g, han }, tekrar: true }, ilanlarMi),
    panoSil: (g) => ekCagir({ yontem: "POST", yol: "/v1/han/pano/sil", govde: { ...g, han }, tekrar: true }, ilanlarMi),
    // Şikâyet hana bağlı değildir: ilan kimliği yerleşimde tekildir (sunucu hanPanoIlan bütün hanlarda arar).
    ilanSikayet: (g) => ekCagir({ yontem: "POST", yol: "/v1/sikayet", govde: g, tekrar: true }, nesneMi),
  };
}

/**
 * Gerçek WebSocket: GET /v1/han/masa/:no/baglan, Bearer oturumu başlıkta (React Native WebSocket üçüncü bağımsız
 * değişkenle başlık taşır). Belirteç depodan okunana kadar gönderilenler sıraya alınır.
 */
export function gercekSoket(no: number, han = 1): HamSoket | undefined {
  const adres = soketAdresi(`/v1/han/masa/${no}/baglan?han=${hanNoCoz(han)}`);
  if (!adres) return undefined;
  let ws: WebSocket | null = null;
  let kapali = false;
  const bekleyen: string[] = [];
  let d: Parameters<HamSoket["dinle"]>[0] | null = null;
  void oturumOku().then((belirtec) => {
    if (kapali) return;
    const Kurucu = WebSocket as unknown as new (u: string, p?: string[] | null, o?: { headers: Record<string, string> }) => WebSocket;
    try {
      ws = new Kurucu(adres, null, { headers: belirtec ? { Authorization: `Bearer ${belirtec}` } : {} });
    } catch {
      d?.kapandi(1006);
      return;
    }
    ws.onopen = () => {
      for (const c of bekleyen.splice(0)) ws?.send(c);
      d?.acildi();
    };
    ws.onmessage = (e) => {
      const v = sunucuIletisiCoz(e.data);
      if (v) d?.ileti(v);
    };
    ws.onclose = (e) => { if (!kapali) d?.kapandi(e.code); };
  });
  return {
    gonder(ileti) {
      const c = JSON.stringify(ileti);
      if (ws && ws.readyState === 1) ws.send(c);
      else bekleyen.push(c);
    },
    kapat() {
      kapali = true;
      try { ws?.close(1000); } catch { /* yut */ }
    },
    dinle(x) { d = x; },
  };
}

const gercekler = new Map<number, HanIstemci>();
/**
 * Oturum türüne göre seçili hana bağlı istemci: geliştirici/önizleme oturumunda sahte han, yoksa sunucu. `hanNo`
 * verilmezse 1. han (köy ve tek hanlı yerleşim).
 */
export function useHanIstemci(hanNo = 1): HanIstemci {
  const o = useOnline();
  const sahte = o.oturum?.tur === "gelistirici";
  const hesap = o.profil?.hesapId ?? "ben";
  const ad = o.profil?.ad ?? "—";
  const han = hanNoCoz(hanNo);
  return useMemo(() => {
    if (sahte) return sahteHanIstemci(hesap, ad, han);
    let g = gercekler.get(han);
    if (!g) { g = httpHanIstemci(gercekSoket, han); gercekler.set(han, g); }
    return g;
  }, [sahte, hesap, ad, han]);
}
