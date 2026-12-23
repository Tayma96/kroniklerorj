// Suç sicili (çevrimiçi asayiş): hükümle açılan süreli kayıttır. Sicil sürerken yalnız GÜVEN isteyen
// kapılar kapanır (makam adaylığı: siyaset/makam.ts; asayiş işleri: suc.ts). Geçim, ev, pazar, sohbet ve öteki her şey
// açık kalır. Süre kendiliğinden biter; emek kısaltır: kamu görevi, ortak dert katkısı, hayrat ve meydan sofrası (her
// biri bir ay, ayda en çok SICIL_EMEK_AYLIK). Vârise geçmez; göçte karakterle taşınır.
// Yaprak modül: yalnız tipleri okur.

import type { Karakter } from "./tipler.ts";

/** [PARAMETRE] Emekle bir ayda silinebilecek en çok sicil ayı. */
export const SICIL_EMEK_AYLIK = 2;
/** [PARAMETRE] Sicilin bugünden en çok uzayacağı süre (ay): üst üste hükümde de aşılmaz. */
export const SICIL_EN_COK_AY = 12;

/** `b` bitiş ayı (o ay artık yok), `n` toplam hüküm, `e` bu ay emekle silinen [ay, sayı]. */
export interface SicilKaydi {
  b: number;
  n: number;
  e?: [ay: number, n: number];
}

type Sicilli = Pick<Karakter, "sl">;

export const sicilVar = (k: Sicilli, ay: number): boolean => k.sl !== undefined && k.sl.b > ay;

/** Hüküm yazar: süre varsa üstüne eklenir (bugünden en çok SICIL_EN_COK_AY). */
export function sicilYaz(k: Sicilli, ay: number, sure: number): void {
  const bas = sicilVar(k, ay) ? k.sl!.b : ay;
  k.sl = { b: Math.min(ay + SICIL_EN_COK_AY, bas + sure), n: (k.sl?.n ?? 0) + 1, ...(k.sl?.e ? { e: k.sl.e } : {}) };
}

/** Kasabaya verilen emek sicili kısaltır; silinen ay (0: sicil yok ya da bu ayın payı doldu). */
export function sicilEmegi(k: Sicilli, ay: number): number {
  if (!sicilVar(k, ay)) return 0;
  const s = k.sl!;
  const bu = s.e && s.e[0] === ay ? s.e[1] : 0;
  if (bu >= SICIL_EMEK_AYLIK) return 0;
  s.e = [ay, bu + 1];
  s.b -= 1;
  return 1;
}

export function sicilGorunumu(k: Sicilli, ay: number) {
  if (!sicilVar(k, ay)) return null;
  const s = k.sl!;
  return {
    bitis: s.b,
    kalanAy: s.b - ay,
    hukum: s.n,
    emekKalan: Math.max(0, SICIL_EMEK_AYLIK - (s.e && s.e[0] === ay ? s.e[1] : 0)),
  };
}
