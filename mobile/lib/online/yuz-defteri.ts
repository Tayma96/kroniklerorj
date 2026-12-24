// Bulunduğun yerleşimdeki kişilerin yüz bilgisi (yaş, cinsiyet): GET /v1/yerlesim ile gelir, portre çizen her liste buradan okur.
import type { Cinsiyet, YerlesimDurumu, Yuz } from "./protokol";

let defter = new Map<string, Yuz>();

/** Her yerleşim yanıtında baştan yazılır: kimlikler (n12, o3) yalnız o yerleşimde anlamlıdır. */
export function yuzDefteriYaz(y: YerlesimDurumu): void {
  const yeni = new Map<string, Yuz>();
  for (const k of [...y.harita.flatMap((m) => m.kisiler), ...y.ben.hane, ...y.ben.tanidiklar]) {
    if (Array.isArray(k.yuz) && Number.isFinite(k.yuz[0])) yeni.set(k.id, k.yuz);
  }
  defter = yeni;
}

export function yuzDefteri(id: string): { yas: number; cinsiyet: Cinsiyet } | null {
  const k = defter.get(id);
  return k ? { yas: k[0], cinsiyet: k[1] ? "kadın" : "erkek" } : null;
}
