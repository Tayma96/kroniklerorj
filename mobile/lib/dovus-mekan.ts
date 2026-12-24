// Karşılaşmaya göre dövüş yeri, ışık ve rakibin görünüşü. Yeni karşılaşma eklenirse satırı yoksa GENEL kullanılır.
import type { ImageSourcePropType } from "react-native";
import { SAHNE_GORSEL } from "./sahne-tema";

export type Baslik = "migfer" | "sarik" | "kalpak" | "kukulet";
export interface Kiyafet { kumas: string; koyu: string; sus: string; baslik: Baslik; zirhli: boolean; bez?: string }  // bez: sarığın rengi
export interface Mekan { gorsel: ImageSourcePropType; isik: string; ton: string; rakip: Kiyafet; hayvan?: "ayi" | "canavar" }

const HAYDUT: Kiyafet = { kumas: "#6A3026", koyu: "#3A1611", sus: "#B9803A", baslik: "sarik", zirhli: false, bez: "#8E5A36" };
const ASKER: Kiyafet = { kumas: "#4B4A44", koyu: "#26251F", sus: "#9A3B2A", baslik: "migfer", zirhli: true };
const TOZ = "rgba(48,26,10,0.34)", GECE = "rgba(8,14,30,0.52)", SIS = "rgba(20,26,30,0.42)";
const G = SAHNE_GORSEL;
const GENEL: Mekan = { gorsel: G.gurbet_yol, isik: "#F6C578", ton: TOZ, rakip: HAYDUT };
const MEKAN: Record<string, Mekan> = {
  haydut: GENEL,
  ayi: { gorsel: G.arazi_tapu, isik: "#F0BE72", ton: TOZ, rakip: { ...HAYDUT, kumas: "#5B3C22", koyu: "#2F1D0F", sus: "#8F6236" }, hayvan: "ayi" },
  duello: { gorsel: G.tellal_meydan, isik: "#F7CF86", ton: TOZ, rakip: { kumas: "#5A3E6B", koyu: "#2C1D38", sus: "#C9A24E", baslik: "sarik", zirhli: false } },
  turnuva: { gorsel: G.cami_avlu, isik: "#F5DDA6", ton: "rgba(30,28,20,0.28)", rakip: { kumas: "#9A4A2C", koyu: "#552312", sus: "#E3C27A", baslik: "kalpak", zirhli: false } },
  korsan: { gorsel: G.nehir, isik: "#A9C8D6", ton: SIS, rakip: { ...HAYDUT, kumas: "#33505A", koyu: "#18292F", sus: "#B34A34" } },
  sinir: { gorsel: G.mogol_baskin, isik: "#F0A766", ton: TOZ, rakip: ASKER },
  reis: { gorsel: G.gurbet_yol, isik: "#EE9A54", ton: "rgba(44,14,8,0.46)", rakip: { kumas: "#3F2A1E", koyu: "#1F130C", sus: "#C28A3C", baslik: "kalpak", zirhli: true } },
  akin: { gorsel: G.gurbet_yol, isik: "#9DB4DA", ton: GECE, rakip: ASKER },
  kusatma: { gorsel: G.mogol_baskin, isik: "#FF9A4E", ton: "rgba(46,14,6,0.4)", rakip: ASKER },
  nemesis: { gorsel: G.mahalle_sokak, isik: "#F0A35C", ton: "rgba(36,12,10,0.44)", rakip: { kumas: "#571E22", koyu: "#2A0D10", sus: "#C9A24E", baslik: "sarik", zirhli: false } },
  canavar: { gorsel: G.cenaze, isik: "#8FB0C8", ton: GECE, rakip: { ...HAYDUT, kumas: "#23262B", koyu: "#0E1013", sus: "#46505A" }, hayvan: "canavar" },
  kara_alp: { gorsel: G.kitlik, isik: "#C9DAE6", ton: SIS, rakip: { kumas: "#25262B", koyu: "#0F1013", sus: "#8C8F98", baslik: "migfer", zirhli: true } },
  bozkir_kurdu: { gorsel: G.gurbet_yol, isik: "#FFD08A", ton: "rgba(60,30,8,0.3)", rakip: { kumas: "#7A5A34", koyu: "#40301A", sus: "#D8C7A0", baslik: "kalpak", zirhli: false } },
  golge_okcusu: { gorsel: G.mahalle_sokak, isik: "#9AA6D6", ton: GECE, rakip: { kumas: "#2A2F45", koyu: "#121524", sus: "#6C779E", baslik: "kukulet", zirhli: false } },
  cansiz_bey: { gorsel: G.cenaze, isik: "#B7C6CF", ton: SIS, rakip: { kumas: "#1A1A1D", koyu: "#08080A", sus: "#6E6A62", baslik: "migfer", zirhli: true } },
  yanik_yuzlu: { gorsel: G.mogol_baskin, isik: "#FF8A3C", ton: "rgba(40,10,4,0.5)", rakip: { kumas: "#5E3A2A", koyu: "#2D1A12", sus: "#D0803C", baslik: "migfer", zirhli: true } },
  kirk_yamali: { gorsel: G.tellal_meydan, isik: "#F2C98C", ton: "rgba(30,30,14,0.36)", rakip: { kumas: "#6E6440", koyu: "#3A341F", sus: "#A8583A", baslik: "kalpak", zirhli: false } },
  kayip_sancaktar: { gorsel: G.cenaze, isik: "#E6D3A6", ton: SIS, rakip: { kumas: "#4A4C50", koyu: "#232427", sus: "#A6312A", baslik: "migfer", zirhli: true } },
  han: { gorsel: G.ahi_tekke, isik: "#FFB766", ton: "rgba(30,12,4,0.42)", rakip: { kumas: "#3C4A63", koyu: "#1C2433", sus: "#C9A24E", baslik: "sarik", zirhli: false } }, // çevrimiçi han düellosu
};
export function dovusMekani(encId: string): Mekan { return MEKAN[encId] || GENEL; }
export const OYUNCU_KIYAFET: Kiyafet = { kumas: "#24615A", koyu: "#123733", sus: "#DDB45A", baslik: "sarik", zirhli: false };
