// Han masası kuralları (saf): sabitler, han düzeni, ileti metni doğrulama, hız sınırı.
// Sohbet metni yalnız temizlenip bağlı istemcilere yayınlanır; hiçbir fonksiyon onu saklamaz.

import type { YerlesimTuru } from "../dunya-veri.ts";
import type { Dil } from "../icerik/adlar.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { metinTemizle } from "../yonetim/yaptirim.ts";
import { sohbetMaskele } from "./filtre.ts";
import type { HanTuru, MasaAyari, MasaOzeti } from "./tipler.ts";

/** [PARAMETRE] Masa başına koltuk sayısı (GDD §16: 4–8). */
export const KOLTUK_SAYISI = 6;
/** [PARAMETRE] Bir handa en çok masa (GDD §13: han başına masa sayısı üst sınırlıdır). */
export const HAN_MASA_EN_COK = 8;
/** [PARAMETRE] Yerleşim türüne göre mekân ve masa sayısı. */
export const HAN_DUZENI: Readonly<Record<YerlesimTuru, { tur: HanTuru; masa: number }>> = {
  sehir: { tur: "han", masa: 8 },
  kasaba: { tur: "kucukHan", masa: 4 },
  koy: { tur: "menzil", masa: 2 },
};
/** [PARAMETRE] Masa başına koltuksuz (ayakta) dinleyici sınırı. */
export const AYAKTA_EN_COK = 24;
/**
 * Hanın salonu: masalarla aynı DO deseni, ayrı numara ("masa:<y>:<tür>[han]:90"). Ad kalıbı 1..99 kabul ettiğinden
 * doluluk, engel, yaptırım ve hesap silme yolları değişmeden çalışır; masa numaraları 1..HAN_MASA_EN_COK kalır.
 */
export const SALON_NO = 90;
/** [PARAMETRE] Salonda konuşma yeri: baş köşe (0) ve sekiz yer. */
export const SALON_KOLTUK = 9;
/** [PARAMETRE] Salonda en çok dinleyen. Yük hesabı: test/han-salon-yuk.test.ts. */
export const SALON_DINLEYICI_EN_COK = 60;
/** [PARAMETRE] Kopup bu süre içinde dönen, salona "yeni girdi" sayılmaz. */
export const GIRIS_ARALIK_MS = 60_000;
/** [PARAMETRE] Salonda iki saz arası en az süre ve ezgi sayısı (istemcideki kayıtlar). */
export const SAZ_ARALIK_MS = 90_000;
export const SAZ_EZGI_SAYISI = 3;
/** [PARAMETRE] Kurulan özel masa, kuranı bu süre bekler; oyuncu başına günlük kurma ve çağırma sınırı. */
export const KUR_SURE_MS = 3 * 60_000;
export const KUR_GUNLUK = 12;
export const CAGRI_GUNLUK = 60;

/** Odanın koltuk ve ayakta dinleyen sınırı (salon ya da masa). */
export const koltukSayisi = (no: number): number => (no === SALON_NO ? SALON_KOLTUK : KOLTUK_SAYISI);
export const ayaktaSiniri = (no: number): number => (no === SALON_NO ? SALON_DINLEYICI_EN_COK : AYAKTA_EN_COK);

/** [PARAMETRE] Sohbet iletisinin en çok uzunluğu (harf, temizlikten sonra). */
export const ILETI_EN_UZUN = 240;
/** [PARAMETRE] İleti hız sınırı: pencere başına en çok ileti. */
export const ILETI_PENCERESI_MS = 10_000;
export const ILETI_SINIRI = 5;
/** [PARAMETRE] Her tür WebSocket komutu için genel sınır (otur/kalk ile yayın taşkınını önler). */
export const KOMUT_SINIRI = 20;
/** [PARAMETRE] Ham çerçevenin en çok boyutu (karakter). */
export const CERCEVE_EN_BUYUK = 2048;
/** [PARAMETRE] Masa başının çıkardığı oyuncu bu süre bu masaya dönemez (tek oturumluk çıkarma). */
export const ATMA_SURE_MS = 30 * 60 * 1000;
/** [PARAMETRE] Oyuncu başına günlük (TR günü) butonlu eylem tavanı; oyun etkisi gelince farm tavanı olur. */
export const HAN_EYLEM_GUNLUK = 20;
/** [PARAMETRE] Söz/şart metninin en çok uzunluğu. */
export const SART_EN_UZUN = 240;
/** [PARAMETRE] Bir bağlantıdaki yerel sessize alma listesi sınırı. */
export const SESSIZ_EN_COK = 50;
/** [PARAMETRE] H3 yeni hesap koruması: hesap bu süreden gençse sohbet iletisi en çok YENI_HESAP_ILETI harf. */
export const YENI_HESAP_MS = 24 * 60 * 60 * 1000;
export const YENI_HESAP_ILETI = 120;
/** [PARAMETRE] H9 özel masada en çok davetli. */
export const DAVET_EN_COK = 12;

/** WebSocket kapanış kodları. */
export const KAPANIS = {
  baskaBaglanti: 4001,
  uzaklastirildi: 4003,
  atildi: 4004,
  baskaMasa: 4005,
  hesapSilindi: 4006,
  /** Güvenlik D1: "her yerden çık" (oturum sürümü arttı); eski belirteçle açılmış soket düşer, yeniden bağlanmaz. */
  oturumKapandi: 4007,
} as const;

/** Yeni masanın varsayılan ayarı (hancı Faz 13'te değiştirecek). Ses varsayılan açık (Faz 16; Realtime yoksa kapalı). */
export const VARSAYILAN_AYAR: Readonly<MasaAyari> = { tur: "acik", acik: true, sesli: true, kavgaYasak: false, kilitli: false };

/** Mekân türünün 6 dilde adı (yerleşim adı istemcide eklenir). */
export const HAN_TURU_ADLARI: Readonly<Record<HanTuru, Readonly<Record<Dil, string>>>> = {
  han: { tr: "Han", en: "Inn", es: "Posada", pt: "Estalagem", ar: "خان", ru: "Постоялый двор" },
  kucukHan: { tr: "Küçük Han", en: "Small Inn", es: "Posada pequeña", pt: "Pequena estalagem", ar: "خان صغير", ru: "Малый постоялый двор" },
  menzil: { tr: "Menzil", en: "Way Station", es: "Casa de postas", pt: "Posto de muda", ar: "منزل", ru: "Ямская станция" },
};

export function masaSayisi(tur: YerlesimTuru): number {
  return Math.min(HAN_DUZENI[tur].masa, HAN_MASA_EN_COK);
}

/** MasaDO adı: idFromName("masa:<yerlesim>:<han>:<no>"). */
export function masaAdi(yerlesim: string, han: HanTuru, no: number): string {
  return `masa:${yerlesim}:${han}:${no}`;
}

/**
 * 4.9 Çoklu han: `han`. hanın masa adı. 1. han bugünkü adı korur ("masa:<y>:<tür>:<no>"); diğerleri
 * "masa:<y>:<tür><han>:<no>" (ör. "masa:demirhan:han3:2"). Masa sayısı yerleşim türünden (HAN_DUZENI).
 */
export function hanMasaAdi(yerlesim: string, tur: HanTuru, han: number, no: number): string {
  return han === 1 ? masaAdi(yerlesim, tur, no) : `masa:${yerlesim}:${tur}${han}:${no}`;
}

/** 1..sayi aralığında masa numarası; sayı ya da rakam dizisi kabul edilir. */
export function masaNoCoz(ham: unknown, sayi: number): number | undefined {
  const n = typeof ham === "number" ? ham : typeof ham === "string" && /^\d{1,2}$/.test(ham) ? Number(ham) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= sayi ? n : undefined;
}

/** Masa numarası ya da salon (bağlanma, ses, ikram, armağan, ziyafet; butonlu eylemler yalnız masadadır). */
export function odaNoCoz(ham: unknown, sayi: number): number | undefined {
  return masaNoCoz(ham, SALON_NO) === SALON_NO ? SALON_NO : masaNoCoz(ham, sayi);
}

/** Tek satırlık metin: görünmez/bidi karakterleri atar, satır sonlarını boşluğa çevirir, boşlukları daraltır. */
export function tekSatir(ham: string): string {
  return metinTemizle(ham.replace(/[\r\n]+/g, " ")).replace(/\s{2,}/g, " ");
}

/** Hesabın yeni hesap korumasındaki en çok ileti uzunluğu (oluşturma anı bilinmiyorsa tam sınır). */
export function iletiSiniri(olusturma: number | undefined, simdi: number): number {
  return olusturma !== undefined && simdi - olusturma < YENI_HESAP_MS ? YENI_HESAP_ILETI : ILETI_EN_UZUN;
}

/** Sohbet iletisi: temizlenmiş, 1..enCok harf (uzunluk maskeden önce sayılır); küfür sözcükleri maskelenir (H3). */
export function iletiMetniCoz(ham: unknown, enCok = ILETI_EN_UZUN): Sonuc<string> {
  if (typeof ham !== "string" || ham.length > CERCEVE_EN_BUYUK) return hata("metin_gecersiz");
  const m = tekSatir(ham);
  const uzunluk = [...m].length;
  return uzunluk >= 1 && uzunluk <= enCok ? basarili(sohbetMaskele(m)) : hata("metin_gecersiz");
}

/** H1 keşif sırası kümesi: 0 tanıdık oturan, 1 oturanı var ve boş koltuk var, 2 boş masa, 3 dolu masa. */
function kesifKumesi(o: MasaOzeti): number {
  if (o.tanidik > 0) return 0;
  if (o.oturan === 0) return 2;
  return o.oturan < KOLTUK_SAYISI ? 1 : 3;
}

/**
 * H1 keşif sırası (saf): tanıdığı oturan masa (çoktan aza) → oturanı olup yeri olan → boş → dolu; eşitlikte masa
 * numarası. Sırada para/Debdebe yoktur: yalnız doluluk ve tanıdık sayısı.
 */
export function masaSirala(masalar: readonly MasaOzeti[]): MasaOzeti[] {
  return [...masalar].sort((a, b) => kesifKumesi(a) - kesifKumesi(b) || b.tanidik - a.tanidik || a.no - b.no);
}

export interface Pencere {
  pencere: number;
  sayi: number;
}

/** Sabit pencereli sayaç (saf). */
export function pencereSay(
  onceki: Pencere | undefined,
  simdi: number,
  sinir: number,
  pencereMs: number,
): { izin: boolean; durum: Pencere } {
  const pencere = Math.floor(simdi / pencereMs);
  const sayi = onceki && onceki.pencere === pencere ? onceki.sayi + 1 : 1;
  return { izin: sayi <= sinir, durum: { pencere, sayi } };
}

/** Süren yaptırım: bitiş yok (kalıcı) ya da gelecekte. */
export function surer(o: { bitis: number | null } | undefined, simdi: number): o is { bitis: number | null } {
  return o !== undefined && (o.bitis === null || o.bitis > simdi);
}
