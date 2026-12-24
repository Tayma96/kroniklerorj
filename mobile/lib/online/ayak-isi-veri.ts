// Ayak işi veri biçimi ve denetimi (React'sız: istemci-uyum testi de kullanır).
export const AYAK_ISI_IDLERI = ["su", "supur", "haber", "suru"] as const;
export type AyakIsiId = (typeof AYAK_ISI_IDLERI)[number];
/** GET /v1/yerlesim ben.ayakIsleri satırı. */
export interface AyakIsiSatiri { is: AyakIsiId; takat: number; akce: number; yapildi: boolean; beceri?: string; nam?: string; tanisik: boolean }
export interface AyakIsiIstegi { is: AyakIsiId; istekNo: string; dil?: string }
/** POST /v1/ayak-isi yanıtı. */
export interface AyakIsiYaniti {
  is: AyakIsiId; akce: number; beceri: Record<string, number>; nam: Record<string, number>;
  komsu: { id: string; ad: string; gorus: number } | null;
  envanter: Record<string, number>; para: number; takat: number;
}

const nesne = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** GET /v1/yerlesim ben.ortakIsler: davetli ile davet edenin ilk ortak işi (online-server yerlesim/ortak-is.ts). */
export interface OrtakIsSatiri { kisi: { id: string; ad: string }; davetli: boolean; benim: boolean; onun: boolean; takat: number; akce: number }
const kisiMi = (v: unknown) => nesne(v) && typeof v.id === "string" && typeof v.ad === "string";
const ortakMi = (v: unknown): v is OrtakIsSatiri =>
  nesne(v) && kisiMi(v.kisi) && typeof v.davetli === "boolean" && typeof v.benim === "boolean" && typeof v.onun === "boolean" && typeof v.takat === "number" && typeof v.akce === "number";
export const ortakIsleriOku = (v: unknown): OrtakIsSatiri[] => (Array.isArray(v) ? v.filter(ortakMi) : []);
export interface OrtakIsIstegi { is: "ortak"; kisi: string; istekNo: string; dil?: string }
/** POST /v1/ayak-isi {is: "ortak"} yanıtı: iki yarı da bittiyse `bitti` ve alınan ücret. */
export interface OrtakIsYaniti { is: "ortak"; kisi: { id: string; ad: string }; bitti: boolean; akce: number; envanter: Record<string, number>; para: number; takat: number }
export const ortakIsYanitiMi = (v: unknown): v is OrtakIsYaniti =>
  nesne(v) && v.is === "ortak" && kisiMi(v.kisi) && typeof v.bitti === "boolean" && typeof v.akce === "number" && nesne(v.envanter) && typeof v.para === "number" && typeof v.takat === "number";
const isMi = (v: unknown): v is AyakIsiId => (AYAK_ISI_IDLERI as readonly unknown[]).includes(v);
const satirMi = (v: unknown): v is AyakIsiSatiri =>
  nesne(v) && isMi(v.is) && typeof v.takat === "number" && typeof v.akce === "number" && typeof v.yapildi === "boolean" && typeof v.tanisik === "boolean";
/** Eski sunucuda alan yok, 13 yaşında null: ikisinde de null. */
export const ayakIsleriOku = (v: unknown): AyakIsiSatiri[] | null => (Array.isArray(v) ? v.filter(satirMi) : null);
/** Şu an yapılabilecek ayak işi sayısı (rehber yalnız gerçekten açık işe götürür). */
export const acikAyakIsi = (v: unknown, takat: number): number => (ayakIsleriOku(v) ?? []).filter((x) => !x.yapildi && x.takat <= takat).length;
export const ayakIsiYanitiMi = (v: unknown): v is AyakIsiYaniti =>
  nesne(v) && isMi(v.is) && typeof v.akce === "number" && nesne(v.beceri) && nesne(v.nam) && nesne(v.envanter)
  && typeof v.para === "number" && typeof v.takat === "number" && (v.komsu === null || (nesne(v.komsu) && typeof v.komsu.ad === "string"));
