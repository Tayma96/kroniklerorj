// GET /v1/sakinler: aynı yerleşimin OYUNCU sakinleri (zaviye daveti ve hamilik için seçim listesi). Yalnız yerel
// kimlik, ad ve meslek döner; hesap kimliği, küme izi, yaş ve son görülme asla dönmez. NPC'ler bu listede yoktur.
import { silinmisMi } from "../hesap/silme.ts";
import type { MeslekId } from "../icerik/meslekler.ts";
import { engelliMi } from "./engel.ts";
import { olduMu } from "./hanedan.ts";
import type { Karakter, Kasaba, Sakin } from "./tipler.ts";

/** [PARAMETRE] Sayfa başına kişi. */
export const SAKIN_SAYFA = 30;

export interface SakinSatiri { id: string; ad: string; meslek: MeslekId | null }

const no = (o: string): number => Number(o.slice(1));

/** İmleç: önceki sayfanın son kimliği ("o12"); bozuksa undefined. */
export function sakinImleci(ham: unknown): number | undefined {
  if (ham === null || ham === undefined || ham === "") return 0;
  return typeof ham === "string" && /^o[1-9][0-9]{0,8}$/.test(ham) ? no(ham) : undefined;
}

/** İmleçten sonraki aday sakinler (en çok bir sayfa); kendisi, silinmiş hesap ve iki yönde engelli kişi yok. */
export function sakinSayfasi(k: Kasaba, ben: string, imlec: number): { sayfa: Sakin[]; sonraki: string | null } {
  const adaylar = k.sakin
    .filter((s) => s.o !== ben && no(s.o) > imlec && !silinmisMi(s.h) && !engelliMi(k.tp, ben, s.o))
    .sort((a, b) => no(a.o) - no(b.o));
  const sayfa = adaylar.slice(0, SAKIN_SAYFA);
  return { sayfa, sonraki: adaylar.length > SAKIN_SAYFA ? sayfa.at(-1)!.o : null };
}

/** Satırlar (sayfanın karakterleri yüklü olmalı): ölenler düşer. */
export function sakinSatirlari(sayfa: readonly Sakin[], kar: ReadonlyMap<string, Karakter>): SakinSatiri[] {
  return sayfa.filter((s) => { const c = kar.get(s.o); return c !== undefined && !olduMu(c); }).map((s) => ({ id: s.o, ad: s.ad, meslek: s.ms ?? null }));
}
