// Hanın içi: iki kadraj (salon ve sofra), kadraj başına dört resim: gece/gündüz × sönük/harlı ateş. Ekran harlı resmi sönüğün
// üstünde ateşin gücü kadar gösterir; böylece ocak titreyince duvar, halı ve bakır gerçekten birlikte ışır (han-mekan.tsx).
// Noktalar 0..1, resmin sol üstünden. Kaynak: scripts/blender/han-ici.py (<kök>_nokta.json'u da o yazar) ve han-isik.py.
import { hanNoCoz } from "./han-veri";

interface Nokta { x: number; y: number }
export interface HanKadraji {
  gorsel: { gece: [number, number]; gunduz: [number, number] };
  /** boy / en */
  oran: number;
  /** Yerleşimin dayandığı yer: salonda ocak, özel masada sofra. */
  eksen: number;
  /** Alevin dibi, eni ve boyu (en, resmin enine; boy, boyuna oranla). */
  alev: Nokta & { en: number; boy: number };
  kandil: (Nokta & { r: number })[];
  /** Pencereden (x, y) halıya (vx, vy) inen gök ışığı. */
  pencere: (Nokta & { vx: number; vy: number })[];
  mum?: Nokta & { boy: number };
}
export const HAN_IC: { salon: HanKadraji; sofra: HanKadraji } = {
  salon: {
    gorsel: {
      gece: [require("../../assets/arka/han_ic_gece.webp") as number, require("../../assets/arka/han_ic_gece_har.webp") as number],
      gunduz: [require("../../assets/arka/han_ic_gunduz.webp") as number, require("../../assets/arka/han_ic_gunduz_har.webp") as number],
    },
    oran: 2.1, eksen: 0.262, alev: { x: 0.5, y: 0.2925, en: 0.15, boy: 0.084 },
    kandil: [{ x: 0.125, y: 0.098, r: 0.075 }, { x: 0.875, y: 0.098, r: 0.075 }, { x: 0.2994, y: 0.136, r: 0.042 }, { x: 0.7006, y: 0.136, r: 0.042 }],
    pencere: [{ x: 0.271, y: 0.108, vx: 0.434, vy: 0.385 }, { x: 0.729, y: 0.108, vx: 0.566, vy: 0.385 }],
  },
  sofra: {
    gorsel: {
      gece: [require("../../assets/arka/han_sofra_gece.webp") as number, require("../../assets/arka/han_sofra_gece_har.webp") as number],
      gunduz: [require("../../assets/arka/han_sofra_gunduz.webp") as number, require("../../assets/arka/han_sofra_gunduz_har.webp") as number],
    },
    oran: 2.1, eksen: 0.378, alev: { x: 0.5, y: 0.099, en: 0.26, boy: 0.095 }, kandil: [],
    pencere: [{ x: 0.0, y: -0.06, vx: 0.392, vy: 0.298 }, { x: 1.0, y: -0.06, vx: 0.608, vy: 0.298 }],
    mum: { x: 0.492, y: 0.3005, boy: 0.024 },
  },
};
/** Sofranın çevresindeki altı minder (sofra kadrajında); portreler bunların üstüne oturur. */
export const SOFRA_YERI: [number, number][] = [[0.155, 0.337], [0.5, 0.208], [0.845, 0.337], [0.145, 0.452], [0.5, 0.507], [0.855, 0.452]];

/** Resmin ekrana oturuşu: yukarıdan hizalı, ekranı tam kaplar. */
export function icOlcusu(en: number, boy: number, sofra = false) {
  const k = sofra ? HAN_IC.sofra : HAN_IC.salon, w = Math.max(en, boy / k.oran), h = w * k.oran;
  return { k, w, h, x: (en - w) / 2, y: 0, eksenY: k.eksen * h };
}

/** Ateşin titremesi (0,68..1,06): birbirine karışan yavaş dalgalar; saniyede üçten az, dikişsiz. */
export function titre(t: number, k: number) {
  "worklet";
  return 0.87 + 0.09 * Math.sin(t * 7.1 + k * 2.3) + 0.05 * Math.sin(t * 12.7 + k * 5.1) + 0.05 * Math.sin(t * 2.3 + k);
}

/** Her hanın kendi havası: ışığın rengi ve vurgu. Sıra han numarasıdır. */
export interface HanHavasi { ton: string; vurgu: string }
const HAVA: HanHavasi[] = [
  { ton: "rgba(0,0,0,0)", vurgu: "#F3D27A" },
  { ton: "rgba(32,92,72,0.26)", vurgu: "#8FE0B4" },
  { ton: "rgba(120,24,52,0.24)", vurgu: "#F5A3A0" },
  { ton: "rgba(34,58,128,0.26)", vurgu: "#A9C4FF" },
  { ton: "rgba(140,84,20,0.20)", vurgu: "#FFC27A" },
];
export const hanHavasi = (no: number): HanHavasi => HAVA[(hanNoCoz(no) - 1) % HAVA.length]!;
