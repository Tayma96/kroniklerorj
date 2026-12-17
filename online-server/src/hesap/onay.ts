// Kullanım koşulları/gizlilik onayı (Play UGC). Onay HesapDO'da tutulur (profil dünya kaydına girmez): kabul edilen
// koşul sürümü ve anı. Yaş beyanı istenmez (Berkay, 17 Aralık): oyun "13 yaş ve üstü kullanım içindir" der, yaş
// sorulmaz, sesli sohbet herkese açıktır (susturma/engelleme/şikâyet geçerli). Eski kayıtlardaki doğum yılı okunmaz.
//   - KOSULLAR_SURUMU artınca eski onay geçersizdir; istemci yeniden onay ister (`POST /v1/onay`).

import { basarili, hata, type Sonuc } from "../tipler.ts";

/** [PARAMETRE] Yürürlükteki Kullanım Koşulları + Gizlilik Politikası sürümü (metin değişince artırılır). */
export const KOSULLAR_SURUMU = 1;

export interface OnayKaydi {
  /** Kabul edilen koşul sürümü. */
  s: number;
  /** Kabul anı (ms). */
  z: number;
  /** Eski kayıtlarda kalmış doğum yılı: okunmaz, yeni onayda yazılmaz. */
  y?: number;
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Gövdedeki onay alanı: `{onay: KOSULLAR_SURUMU}`. Eksik/eski → `onay_gerekli`. Başka alan (eski `dogumYili`) yok sayılır. */
export function onayCoz(govde: unknown, simdi: number): Sonuc<OnayKaydi> {
  if (!nesneMi(govde) || govde.onay !== KOSULLAR_SURUMU) return hata("onay_gerekli");
  return basarili({ s: KOSULLAR_SURUMU, z: simdi });
}

/** Gövde onay alanı taşıyor mu (eski istemci taşımaz). */
export function onayAlaniVar(govde: unknown): boolean {
  return nesneMi(govde) && govde.onay !== undefined;
}

export function onayGecerli(k: OnayKaydi | undefined): boolean {
  return k?.s === KOSULLAR_SURUMU;
}

/** İstemciye dönen onay durumu (profil ve onay yanıtlarında). */
export function onayDurumu(k: OnayKaydi | undefined) {
  return { surum: KOSULLAR_SURUMU, gecerli: onayGecerli(k) };
}
