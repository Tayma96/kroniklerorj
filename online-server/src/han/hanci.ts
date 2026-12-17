// Hancı moderasyonu (yayın öncesi 2. tur; docs/yayin/han-dukkan.md ÖNEMLİ 3–4): hanın tapu sahibi, vekili ve `masa`
// yetkisi verilmiş çalışanı kendi hanındaki masalarda kilidi açıp kapar, oyuncuyu masadan çıkarır (ATMA_SURE_MS dönüş
// yasağı), sesini keser/açar ve han panosundan ilan kaldırır. Masa başının yetkileri sürer; hancının kararı masa
// başını geçer (hancı kilidi ve hancının ses kesmesi masa başınca geri alınamaz).
//
// Kötüye kullanım sınırları: kişi başı hız sınırı (YonetimDO, bütün masalar ve pano ortak), kendini ve başka han
// yetkilisini hedefleyemez, kurucu/moderatör hesapları (YonetimDO korunan kaydı) hedef olamaz; her işlem yönetim
// panelindeki masa moderasyon kaydına düşer. Yetki her işlemde yerleşimden taze okunur (bilet yalnız arayüz içindir).
// Saf kurallar; DO bağları masa-do.ts, yerlesim-do.ts ve yonetim-do.ts'tedir.

import { isletmeKimligi } from "../mulk/kurallar.ts";
import type { MulkDefteri } from "../mulk/tapu.ts";
import { pencereSay, type Pencere } from "./kurallar.ts";

export const HANCI_ISLEMLERI = ["kilit", "kilitAc", "at", "sesKapat", "sesAc", "ilanKaldir"] as const;
export type HanciIslemi = (typeof HANCI_ISLEMLERI)[number];

/** [PARAMETRE] Hancı moderasyonu hız sınırı: kişi başı pencerede en çok işlem (kurucuya uygulanmaz). */
export const HANCI_MOD_SINIRI = 12;
/** [PARAMETRE] Hız sınırı penceresi (ms). */
export const HANCI_MOD_PENCERE_MS = 60 * 60 * 1000;

export function hanciIslemiMi(v: unknown): v is HanciIslemi {
  return typeof v === "string" && (HANCI_ISLEMLERI as readonly string[]).includes(v);
}

/**
 * Bu han numarasının işletmesinde `o` (yerel kimlik) masa yetkilisi mi: tapu sahibi, vekâlet ya da `masa` yetkisi
 * olan oyuncu çalışan. NPC hanının (tapusuz) yetkilisi yoktur.
 */
export function hanMasaYetkilisi(md: Pick<MulkDefteri, "t"> | undefined, yerlesim: string, han: number, o: string): boolean {
  const t = md?.t[isletmeKimligi(yerlesim, "han", han)];
  if (!t || !o) return false;
  if (t.s === o) return true;
  const y = t.y?.py?.find(([x]) => x === o)?.[1] ?? [];
  return y.includes("masa") || y.includes("vekalet");
}

/** Hız sınırı sayacı (YonetimDO'da kişi başı). Kurucu sınırsızdır (Berkay kuralı). */
export function hanciHizSay(onceki: Pencere | undefined, simdi: number, kurucu: boolean): { izin: boolean; durum: Pencere } {
  const r = pencereSay(onceki, simdi, HANCI_MOD_SINIRI, HANCI_MOD_PENCERE_MS);
  return kurucu ? { izin: true, durum: r.durum } : r;
}
