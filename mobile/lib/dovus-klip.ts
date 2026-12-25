// Dövüşün tam sahne klipleri: aynı karakterlerin önceden işlenmiş giriş, ağır vuruş, bitiriş ve düşüş anları (sessiz video).
// Klip yoksa arena aynı turu figürlerle (lib/dovus-figur.ts), figür de yoksa çizimle oynatır; sonuç hiçbirinde değişmez.
// Giriş klibi arenanın açılış yerinde biter: `bit` = { sol: 0.225, sag: 0.775 }.
// Kapı: klibin ilk karesi iki figürün `bas` yerinde gard, son karesi `bit` yerinde gard ya da zafer/düşmüş duruşudur.
// Çekim ölçüsü: kare 3:4, zemin karenin üstünden %85'te, ayakta figür karenin boyunun %48'i, göz hizası düz (arenayla aynı kadraj).
import type { ImageSourcePropType } from "react-native";
import type { SonVurus } from "./combat";
import type { FigurSeti, FigurTarafi } from "./dovus-figur";
import type { YonTaraf } from "./dovus-koreografi";

export type KlipAdi = "giris" | "agir" | "bitiris" | "dusus";
export interface KlipYeri { sol: number; sag: number } // figürlerin ayağı, klip karesinin enine oran (0–1)
export interface KlipKaydi {
  video: number; // require("../assets/dovus/klip/....mp4")
  oran: number; // karenin eni / boyu
  sure: number; temas: number; // ms; `temas`: darbenin değdiği an (girişte 0)
  bas: KlipYeri; bit: KlipYeri;
  son?: ImageSourcePropType; // son kare: sade modda tek görüntü
}
type Figur = `${FigurTarafi}-${FigurSeti}`;
/** `giris` ortaktır; ötekilerde sonek vuran taraftır (oyuncu `sol`, rakip `sag`). */
export type KlipAnahtari = `${Figur}|${Figur}|giris` | `${Figur}|${Figur}|${"agir" | "bitiris" | "dusus"}-${YonTaraf}`;

/** Teslim edilen klipler. Boşken bütün dövüş figürlerle oynar. */
export const DOVUS_KLIPLERI: Partial<Record<KlipAnahtari, KlipKaydi>> = {};

/** Bu turun klibi: düşüren vuruş her zaman, ağır vuruş dövüşte bir kez. Bitiriş klibi yoksa düşüş klibi oynar. */
export function turKlibi(v: SonVurus, bitti: YonTaraf | null, agirOynadi: boolean, solAzami: number, sagAzami: number): { adlar: ("agir" | "bitiris" | "dusus")[]; vuran: YonTaraf } | null {
  if (bitti) return { adlar: v.sonuc === "bitiris" || v.sonuc === "kirma" ? ["bitiris", "dusus"] : ["dusus"], vuran: bitti === "sag" ? "sol" : "sag" };
  if (agirOynadi || v.sonuc === "karsilikli" || v.sonuc === "siyirma" || v.sonuc === "nefes" || v.blok) return null;
  const sag = v.verilen >= sagAzami * 0.25, sol = v.alinan >= solAzami * 0.25;
  return v.sonuc === "bitiris" || sag ? { adlar: ["agir"], vuran: "sol" } : sol ? { adlar: ["agir"], vuran: "sag" } : null;
}
export function klipBul(sol: Figur | null, sag: Figur | null, k: { adlar: string[]; vuran: YonTaraf } | "giris", klipler: typeof DOVUS_KLIPLERI = DOVUS_KLIPLERI): KlipKaydi | null {
  if (!sol || !sag) return null;
  if (k === "giris") return klipler[`${sol}|${sag}|giris`] ?? null;
  for (const a of k.adlar) { const x = klipler[`${sol}|${sag}|${a}-${k.vuran}` as KlipAnahtari]; if (x) return x; }
  return null;
}
/** Klip arenayı doldurur (kırparak); kapı yerleri kırpılmış karedeki oranlarına çevrilir. */
export function kapiYeri(k: KlipKaydi, y: KlipYeri, W: number, H: number): KlipYeri {
  const en = Math.max(W, H * k.oran), f = (x: number) => 0.5 + ((x - 0.5) * en) / W;
  return { sol: f(y.sol), sag: f(y.sag) };
}
