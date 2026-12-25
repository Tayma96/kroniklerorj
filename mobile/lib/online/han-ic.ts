// Hanın içi: tek resim, tek yuva. Resmi değiştirmek için dosyayı ve noktaları (0..1, resmin sol üstünden) yenilemek yeter;
// canlı ışık, duman ve koltuk düzeni yerini buradan okur. Kaynak: scripts/blender/han-ici.py (nokta.json'u da o yazar).
import { hanNoCoz } from "./han-veri";

export const HAN_IC = {
  gorsel: require("../../assets/arka/han_ic.webp") as number,
  /** boy / en */
  oran: 2.1,
  ocak: { x: 0.5, y: 0.262, r: 0.12 },
  kandil: [{ x: 0.125, y: 0.098, r: 0.075 }, { x: 0.875, y: 0.098, r: 0.075 }, { x: 0.2994, y: 0.136, r: 0.042 }, { x: 0.7006, y: 0.136, r: 0.042 }],
  sofra: { x: 0.5, y: 0.4027 },
  pencere: [{ x: 0.271, y: 0.108 }, { x: 0.729, y: 0.108 }],
} as const;

/** Resmin ekrana oturuşu: yukarıdan hizalı, ekranı tam kaplar. `yakin`: özel masa; orta sofraya yaklaşılır. */
export function icOlcusu(en: number, boy: number, yakin = false) {
  const taban = Math.max(en, boy / HAN_IC.oran), w = yakin ? taban * 1.62 : taban, h = w * HAN_IC.oran;
  const y = yakin ? Math.max(boy - h, Math.min(0, sofraY(boy) - HAN_IC.sofra.y * h)) : 0;
  return { w, h, x: (en - w) / 2, y, ocakY: y + HAN_IC.ocak.y * h, sofraY: y + HAN_IC.sofra.y * h };
}
const sofraY = (boy: number) => Math.min(boy * 0.315, 290);

/** Her hanın kendi havası: ışığın rengi ve vurgu. Sıra han numarasıdır. */
export interface HanHavasi { ton: string; vurgu: string }
const HAVA: HanHavasi[] = [
  { ton: "rgba(0,0,0,0)", vurgu: "#F3D27A" },
  { ton: "rgba(32,92,72,0.30)", vurgu: "#8FE0B4" },
  { ton: "rgba(120,24,52,0.28)", vurgu: "#F5A3A0" },
  { ton: "rgba(34,58,128,0.32)", vurgu: "#A9C4FF" },
  { ton: "rgba(140,84,20,0.24)", vurgu: "#FFC27A" },
];
export const hanHavasi = (no: number): HanHavasi => HAVA[(hanNoCoz(no) - 1) % HAVA.length]!;
