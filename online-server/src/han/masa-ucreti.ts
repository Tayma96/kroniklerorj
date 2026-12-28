// Özel masa ücreti (28 Aralık, sahibin isteği): saf kurallar. Tutarı yalnız sunucu belirler; oyuncu hanında sahip üç
// kademeden seçer, serbest tutar yoktur (para aktarma aracı olmasın). Ödeme ve pay YerlesimDO'dadır
// (src/mulk/masa-kaydi.ts), masanın kaydı MasaDO'dadır (MasaAyari.oz). Masa yine para tutmaz.

import type { MasaAyari } from "./tipler.ts";

/**
 * [PARAMETRE] Ücret kademeleri (akçe): ucuz, olağan, pahalı. Dayanak: çırağın bir günü (2 oyun ayı) kapı ücretinden
 * 2 × 4 × 5 = 40 akçe, yarım günü 20; yalnız ayak işiyle geçinenin yarım günü 6. Pahalı kademe bile yarım çırak gününün
 * altında, ucuz kademe başlangıç parasıyla (5) ödenir. HAN_ODEME_SERBEST_AYLIK'ı (20) da aşmaz.
 */
export const MASA_UCRETLERI = [4, 8, 14] as const;
export type UcretKademesi = 0 | 1 | 2;
/** Oyuncu hanında sahip seçmediyse; sahipsiz (NPC) handa. */
export const VARSAYILAN_KADEME: UcretKademesi = 1;
export const NPC_KADEME: UcretKademesi = 0;

export function kademeCoz(ham: unknown): UcretKademesi | undefined {
  return ham === 0 || ham === 1 || ham === 2 ? ham : undefined;
}

export function masaUcreti(kademe: UcretKademesi): number {
  return MASA_UCRETLERI[kademe];
}

/** Bölüşümde kişi payı: ücret / (çağrılan + kuran), aşağı yuvarlanır (en az 1): oturan herkes aynı payı verir, küsurat kuranda kalır. Çağrılan yoksa pay yoktur (kuran öder). */
export function masaPayi(ucret: number, cagrilan: number): number {
  return ucret > 0 && cagrilan > 0 ? Math.max(1, Math.floor(ucret / (cagrilan + 1))) : 0;
}

/**
 * Oturacak bir sonraki kişinin ödeyeceği pay: kuran kendi payını da taşır, toplanan hiçbir zaman (ücret − pay)'ı
 * aşmaz (kuran kazançlı çıkmaz). Yalnız kişi sayısı ücretten çoksa son oturanların payı sıfırlanır.
 */
export function sonrakiPay(ucret: number, pay: number, toplanan: number): number {
  return pay > 0 ? Math.max(0, Math.min(pay, ucret - pay - toplanan)) : 0;
}

/** `hesap` bu masada şimdi otursa ne öder (kuran ve ödemiş olan: 0). */
export function odenecekPay(ayar: Pick<MasaAyari, "oz">, hesap: string): number {
  const oz = ayar.oz;
  if (!oz?.pay || oz.h === hesap || oz.od?.includes(hesap)) return 0;
  return sonrakiPay(oz.u, oz.pay, oz.tp ?? 0);
}
