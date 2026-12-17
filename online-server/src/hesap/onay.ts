// Kullanım koşulları/gizlilik onayı ve yaş beyanı (Play UGC + çocuk güvenliği; docs/yayin/denetim-online.md ENGEL 4).
// Onay HesapDO'da tutulur (profil dünya kaydına girmez): kabul edilen koşul sürümü ve doğum yılı. Yaş, beyan edilen
// yıldan "en küçük olası yaş" olarak hesaplanır (doğum günü bilinmez; çocuk güvenliği için temkinli taraf).
//   - EN_AZ_YAS altı çevrimiçine giremez (profil kurulamaz).
//   - SES_EN_AZ_YAS altı sesli sohbete (masa sesi) katılamaz; sunucu `hanSes` uçlarında doğrular.
//   - KOSULLAR_SURUMU artınca eski onay geçersizdir; istemci yeniden onay ister (`POST /v1/onay`).

import { basarili, hata, type Sonuc } from "../tipler.ts";

/** [PARAMETRE] Yürürlükteki Kullanım Koşulları + Gizlilik Politikası sürümü (metin değişince artırılır). */
export const KOSULLAR_SURUMU = 1;
/** [PARAMETRE] Çevrimiçi mod için en az yaş. */
export const EN_AZ_YAS = 13;
/** [PARAMETRE] Sesli sohbet için en az yaş. */
export const SES_EN_AZ_YAS = 18;
/** [PARAMETRE] Kabul edilen en eski doğum yılı. */
export const EN_ESKI_DOGUM_YILI = 1900;

export interface OnayKaydi {
  /** Kabul edilen koşul sürümü. */
  s: number;
  /** Beyan edilen doğum yılı (bir kez yazılır; sonradan değiştirilemez). */
  y: number;
  /** Kabul anı (ms). */
  z: number;
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function yilBul(simdi: number): number {
  return new Date(simdi).getUTCFullYear();
}

/** Doğum yılından en küçük olası yaş (bu yılın doğum günü henüz gelmemiş sayılır). */
export function enKucukYas(dogumYili: number, simdi: number): number {
  return yilBul(simdi) - dogumYili - 1;
}

/**
 * Gövdedeki onay alanları: `{onay: KOSULLAR_SURUMU, dogumYili}`. `onceki` varsa doğum yılı ondan alınır (gövdedeki
 * yok sayılır). Hata: onay eksik/eski → `onay_gerekli`; yıl biçimsiz → `gecersiz_istek`; yaş altı → `yas_kucuk`.
 */
export function onayCoz(govde: unknown, simdi: number, onceki?: OnayKaydi): Sonuc<OnayKaydi> {
  if (!nesneMi(govde) || govde.onay !== KOSULLAR_SURUMU) return hata("onay_gerekli");
  const y = onceki?.y ?? govde.dogumYili;
  if (typeof y !== "number" || !Number.isInteger(y) || y < EN_ESKI_DOGUM_YILI || y > yilBul(simdi)) return hata("gecersiz_istek");
  if (enKucukYas(y, simdi) < EN_AZ_YAS) return hata("yas_kucuk");
  return basarili({ s: KOSULLAR_SURUMU, y, z: simdi });
}

/** Gövde onay alanı taşıyor mu (eski istemci taşımaz). */
export function onayAlaniVar(govde: unknown): boolean {
  return nesneMi(govde) && (govde.onay !== undefined || govde.dogumYili !== undefined);
}

export function onayGecerli(k: OnayKaydi | undefined): boolean {
  return k?.s === KOSULLAR_SURUMU;
}

/** Ses kapısı: kayıt varsa yaşa bakılır; kayıt yoksa yalnız onay zorunlu değilse (eski hesap, geçiş dönemi) açıktır. */
export function sesAcik(k: OnayKaydi | undefined, simdi: number, zorunlu: boolean): boolean {
  return k ? enKucukYas(k.y, simdi) >= SES_EN_AZ_YAS : !zorunlu;
}

/** İstemciye dönen onay durumu (profil ve giriş yanıtlarında). Doğum yılı istemciye geri gönderilmez. */
export function onayDurumu(k: OnayKaydi | undefined, simdi: number, zorunlu: boolean) {
  return { surum: KOSULLAR_SURUMU, gecerli: onayGecerli(k), yasBeyani: k !== undefined, sesAcik: sesAcik(k, simdi, zorunlu) };
}
