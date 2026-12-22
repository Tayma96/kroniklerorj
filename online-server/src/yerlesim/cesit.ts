// İş çeşidi (oyun testi Ö9): aynı kapı işini üst üste yapan erbabın müşterisi azalır, başka işler de yapanınki tam
// gelir. İz temel iş izinde (`tz`: iş → aylar) tutulur; tarif ve hizmet de kendi anahtarıyla ay ay yazılır.
// Ceza değil, eksilen müşteridir: hiçbir şey kaybedilmez, iki farklı iş yapınca aynı ay hepsi döner. Saf.
import type { Karakter } from "./tipler.ts";

/** [PARAMETRE] Çeşit penceresi (bu ay dahil geriye doğru ay) ve müşterinin tam gelmesi için gereken farklı iş sayısı. */
export const CESIT_PENCERE = 4;
export const CESIT_GEREKEN = 2;
/** [PARAMETRE] Üst üste yapmanın aylık müşteriden en çok eksilttiği (tek işle yetinen de geçinir: meslek makası). */
export const CESIT_EKSILEN_EN_COK = 1;
/** İzlerin tutulduğu en uzun süre (temel işin azalan getiri penceresiyle aynı). */
const IZ_AY = 6;

/** Tarif ya da hizmet yapıldığında çeşit izi (ayda bir kez yazılır, eskisi düşer). */
export function cesitYaz(k: Karakter, tur: "tarif" | "hizmet", id: string, ay: number): void {
  const tz = (k.tz ??= {});
  const anahtar = `${tur}:${id}`;
  if (tz[anahtar]?.includes(ay)) return;
  for (const [a, aylar] of Object.entries(tz)) if (a.includes(":") && !aylar.some((x) => ay - x < IZ_AY)) delete tz[a];
  tz[anahtar] = [...(tz[anahtar] ?? []).filter((x) => ay - x < IZ_AY), ay];
}

export interface KapiCesidi {
  /** Bu işin aralıksız yapıldığı önceki ay sayısı (en çok `gereken`). */
  ustUste: number;
  /** Penceredeki farklı iş sayısı (bu iş hariç, en çok `gereken`) ve gereken. */
  farkli: number;
  gereken: number;
  /** Bu ay eksilen müşteri. */
  eksilen: number;
}

export function kapiCesidi(k: Karakter, is: string, ay: number): KapiCesidi {
  const tz = k.tz ?? {};
  let ustUste = 0;
  while (ustUste < CESIT_GEREKEN && tz[is]?.includes(ay - 1 - ustUste)) ustUste++;
  let farkli = 0;
  for (const [a, aylar] of Object.entries(tz)) if (a !== is && aylar.some((x) => x <= ay && ay - x < CESIT_PENCERE)) farkli++;
  farkli = Math.min(CESIT_GEREKEN, farkli);
  return { ustUste, farkli, gereken: CESIT_GEREKEN, eksilen: Math.min(CESIT_EKSILEN_EN_COK, Math.max(0, ustUste - farkli)) };
}
