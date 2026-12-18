// Oyuncu şikayeti kuralları (saf): girdi doğrulama ve günlük sınır. Şikayet yalnız eklenir; karar yöneticidedir.

import { istekNoCoz } from "../mantik.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { GUN_MS, hesapIdCoz, metinTemizle, type Kaldirma } from "./yaptirim.ts";

export const SIKAYET_NEDENLERI = ["kufur", "taciz", "uygunsuzAd", "hile", "dolandiricilik", "spam", "cocukGuvenligi", "diger"] as const;
export type SikayetNedeni = (typeof SIKAYET_NEDENLERI)[number];
/** [PARAMETRE] Oyuncu başına günlük (TR günü) şikayet sınırı; parametre katmanı ile değiştirilebilir. */
export const SIKAYET_GUNLUK = 5;
/** [PARAMETRE] Açıklamanın en uzun hali (karakter). */
export const ACIKLAMA_EN_UZUN = 500;
/** [PARAMETRE] Açık kuyruğun en çok uzunluğu (hedef sayısı); dolunca YENİ hedefe şikayet `kuyruk_dolu` döner,
 *  zaten kuyrukta olan hedefe gelen şikayet yine birleşir. */
export const ACIK_KUYRUK_EN_COK = 2000;
/** [PARAMETRE] Şikayetçi başına aynı anda açık şikayet sınırı (sahte hesaplarla kuyruk doldurmayı yavaşlatır). */
export const SIKAYETCI_ACIK_EN_COK = 10;
/**
 * [PARAMETRE] Güvenlik D6: hesap küme izi (tuzlu IP özeti; kume-izi.ts) başına günlük yeni şikâyet sınırı. Çoklu hesapla
 * kuyruk doldurmayı keser; ortak ağdaki (okul, kafe, mobil NAT) birkaç gerçek oyuncuya yetecek kadar geniştir.
 */
export const SIKAYET_KUME_GUNLUK = 20;
/** [PARAMETRE] Kuyruk dolunca budama için taranan en eski açık kayıt sayısı. */
export const KUYRUK_BUDAMA_TARAMA = 128;
/** [PARAMETRE] Bir şikayet kaydında saklanan bildirim sayısı; fazlası yalnız `sayi`ya eklenir. */
export const BILDIRIM_EN_COK = 50;
/** Türkiye sürekli UTC+3. */
const TR_FARK_MS = 3 * 60 * 60 * 1000;

export type SikayetDurumu = "acik" | "reddedildi" | "yaptirim";
export const SIKAYET_DURUMLARI = ["acik", "reddedildi", "yaptirim"] as const;

/** H4: han masasından yapılan şikâyetin masa kimliği (MasaDO adı ve masa numarası; yalnız sunucu yazar). */
export interface MasaKimligi {
  ad: string;
  no: number;
}

/** H10: han panosundaki ilan şikâyetinde ilan kimliği ve şikâyet anındaki metni (yalnız sunucu yazar). */
export interface IlanKimligi {
  id: string;
  metin: string;
}

export interface Bildirim {
  sikayetci: string;
  neden: SikayetNedeni;
  aciklama?: string;
  zaman: number;
  masa?: MasaKimligi;
  ilan?: IlanKimligi;
  /** Masadan gelen şikâyette hedefin son iletileri (filtreden geçmiş metin; yalnız MasaDO koyar). */
  kanit?: KanitIletisi[];
}

/** [PARAMETRE] Şikâyete eklenen en çok masa iletisi ve ileti başına en uzun metin. */
export const KANIT_EN_COK = 5;
export const KANIT_METIN_EN_UZUN = 300;

export interface KanitIletisi {
  m: string;
  z: number;
}

/** İç iletiden gelen kanıtı doğrular ve kısaltır (bozuk öğeler atılır). */
export function kanitCoz(ham: unknown): KanitIletisi[] | undefined {
  if (!Array.isArray(ham)) return undefined;
  const r: KanitIletisi[] = [];
  for (const x of ham.slice(-KANIT_EN_COK)) {
    if (typeof x !== "object" || x === null) continue;
    const { m, z } = x as Record<string, unknown>;
    if (typeof m !== "string" || typeof z !== "number" || !Number.isFinite(z)) continue;
    r.push({ m: [...m].slice(0, KANIT_METIN_EN_UZUN).join(""), z });
  }
  return r.length ? r : undefined;
}

export function ilanKimligiCoz(ham: unknown): IlanKimligi | undefined {
  if (typeof ham !== "object" || ham === null) return undefined;
  const { id, metin } = ham as Record<string, unknown>;
  if (typeof id !== "string" || !/^p[1-9][0-9]{0,8}$/.test(id) || typeof metin !== "string") return undefined;
  return { id, metin: [...metin].slice(0, 400).join("") };
}

/** İç iletiden gelen masa kimliğini doğrular (bozuksa yok sayılır; şikâyet yine kaydedilir). */
export function masaKimligiCoz(ham: unknown): MasaKimligi | undefined {
  if (typeof ham !== "object" || ham === null) return undefined;
  const { ad, no } = ham as Record<string, unknown>;
  if (typeof ad !== "string" || !ad.startsWith("masa:") || ad.length > 128) return undefined;
  if (typeof no !== "number" || !Number.isInteger(no) || no < 1 || no > 99) return undefined;
  return { ad, no };
}

/**
 * Hedef başına tek açık şikayet: aynı hedefe farklı şikayetçilerden gelenler bu kayıtta birleşir (`sayi`).
 * `sikayetci`, `neden`, `aciklama` ilk bildirimdir.
 */
export interface Sikayet {
  id: number;
  sikayetci: string;
  hedef: string;
  neden: SikayetNedeni;
  aciklama?: string;
  zaman: number;
  /** İlk bildirimin masa kimliği (masadan geldiyse). */
  masa?: MasaKimligi;
  /** İlk bildirimin ilan kimliği (panodan geldiyse). */
  ilan?: IlanKimligi;
  durum: SikayetDurumu;
  /** Birleşen farklı şikayetçi sayısı (ilk dahil). */
  sayi: number;
  /** İlk BILDIRIM_EN_COK bildirim. */
  bildirimler: Bildirim[];
  karar?: Kaldirma & { yaptirim?: number };
}

/** Saf: aynı hedefe yeni bir şikayetçinin bildirimini birleştirir. */
export function bildirimBirlestir(s: Sikayet, b: Bildirim): Sikayet {
  const bildirimler = s.bildirimler.length < BILDIRIM_EN_COK ? [...s.bildirimler, b] : s.bildirimler;
  return { ...s, sayi: s.sayi + 1, bildirimler };
}

export interface SikayetGirdisi {
  hedef: string;
  neden: SikayetNedeni;
  aciklama?: string;
  istekNo: string;
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function sikayetGirdisiCoz(govde: unknown): Sonuc<SikayetGirdisi> {
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const istekNo = istekNoCoz(govde);
  if (!istekNo.ok) return istekNo;
  const hedef = hesapIdCoz(govde.hedef);
  if (!hedef) return hata("kisi_yok");
  const neden = govde.neden;
  if (typeof neden !== "string" || !(SIKAYET_NEDENLERI as readonly string[]).includes(neden)) {
    return hata("sikayet_gecersiz");
  }
  const girdi: SikayetGirdisi = { hedef, neden: neden as SikayetNedeni, istekNo: istekNo.deger };
  if (govde.aciklama !== undefined && govde.aciklama !== null) {
    if (typeof govde.aciklama !== "string") return hata("sikayet_gecersiz");
    const a = metinTemizle(govde.aciklama);
    if ([...a].length > ACIKLAMA_EN_UZUN) return hata("sikayet_gecersiz");
    if (a) girdi.aciklama = a;
  }
  return basarili(girdi);
}

/** TR günü numarası. */
export function trGunu(simdi: number): number {
  return Math.floor((simdi + TR_FARK_MS) / GUN_MS);
}

export interface GunlukSayac {
  gun: number;
  n: number;
}

/** Saf: bugünkü sayaç sınırın altındaysa bir artırılmış hali; değilse izin yok. */
export function gunlukSay(onceki: GunlukSayac | undefined, simdi: number, sinir: number): { izin: boolean; durum: GunlukSayac } {
  const gun = trGunu(simdi);
  const n = onceki && onceki.gun === gun ? onceki.n : 0;
  return n < sinir ? { izin: true, durum: { gun, n: n + 1 } } : { izin: false, durum: { gun, n } };
}
