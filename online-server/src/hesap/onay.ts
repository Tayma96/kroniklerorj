// Kullanım koşulları/gizlilik onayı ve yaş beyanı (Play UGC + çocuk güvenliği; docs/yayin/denetim-online.md ENGEL 4).
// Onay HesapDO'da tutulur (profil dünya kaydına girmez): kabul edilen koşul sürümü ve doğum yılı. Yaş, beyan edilen
// yıldan "en küçük olası yaş" olarak hesaplanır (doğum günü bilinmez; çocuk güvenliği için temkinli taraf).
//   - EN_AZ_YAS altı çevrimiçine giremez (profil kurulamaz).
//   - Sesli sohbet (masa sesi) için yaş eşiği wrangler değişkeni `SES_ASGARI_YAS` (varsayılan SES_ASGARI_YAS_VARSAYILAN).
//     Yaş beyanı olmayan hesapta ses KAPALIDIR (`ses_beyan`); eşik altı `ses_yas`. Sunucu `hanSes` uçlarında doğrular.
//   - KOSULLAR_SURUMU artınca eski onay geçersizdir; istemci yeniden onay ister (`POST /v1/onay`).

import { basarili, hata, type Sonuc } from "../tipler.ts";

/** [PARAMETRE] Yürürlükteki Kullanım Koşulları + Gizlilik Politikası sürümü (metin değişince artırılır). */
export const KOSULLAR_SURUMU = 1;
/** [PARAMETRE] Çevrimiçi mod için en az yaş. */
export const EN_AZ_YAS = 13;
/** [PARAMETRE] Sesli sohbet için en az yaşın varsayılanı (Berkay, 17 Aralık: 13 ve üstü serbest). */
export const SES_ASGARI_YAS_VARSAYILAN = 13;
/** [PARAMETRE] `SES_ASGARI_YAS` için kabul edilen aralık (dışı varsayılana düşer; çevrimiçi en az yaşın altına inemez). */
export const SES_ASGARI_YAS_EN_COK = 99;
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

/** `SES_ASGARI_YAS` wrangler değişkeni → eşik. Boş/biçimsiz/aralık dışı → varsayılan. */
export function sesAsgariYas(ham: string | undefined): number {
  const n = Number((ham ?? "").trim());
  if (!(ham ?? "").trim() || !Number.isInteger(n) || n < EN_AZ_YAS || n > SES_ASGARI_YAS_EN_COK) return SES_ASGARI_YAS_VARSAYILAN;
  return n;
}

/** Ses kapısı: yaş beyanı yoksa `ses_beyan`, eşik altıysa `ses_yas`, değilse açık (undefined). */
export function sesEngeli(k: OnayKaydi | undefined, simdi: number, asgari: number): "ses_beyan" | "ses_yas" | undefined {
  if (!k) return "ses_beyan";
  return enKucukYas(k.y, simdi) >= asgari ? undefined : "ses_yas";
}

export function sesAcik(k: OnayKaydi | undefined, simdi: number, asgari: number): boolean {
  return sesEngeli(k, simdi, asgari) === undefined;
}

/** İstemciye dönen onay durumu (profil ve onay yanıtlarında). Doğum yılı istemciye geri gönderilmez; eşik döner. */
export function onayDurumu(k: OnayKaydi | undefined, simdi: number, asgari: number) {
  return { surum: KOSULLAR_SURUMU, gecerli: onayGecerli(k), yasBeyani: k !== undefined, sesAcik: sesAcik(k, simdi, asgari), sesYas: asgari };
}
