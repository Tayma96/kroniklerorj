// Çevrimiçi sayfaların üst bant resimleri tek yerde: her sayfa işini anlatan sahneyi gösterir. Kasaba manzarası yalnız
// yerin kendisini anlatan sayfalarda (yaşam, sokak, mahalle, karakter) kalır; aynı resim her sayfada yinelenmez.
import type { ImageSourcePropType } from "react-native";

export type SayfaGorselId = "isler" | "meslek" | "lonca" | "siparisler" | "ismarlama" | "mulk" | "pazar" | "kervan" | "goc" | "defter" | "gelen" | "levha" | "cevrem" | "siyaset" | "topluluk" | "hizmet";
export const SAYFA_GORSEL: Record<SayfaGorselId, ImageSourcePropType> = {
  isler: require("../../assets/arka/is_ambar.webp"),
  meslek: require("../../assets/arka/atolye_demirci.webp"),
  lonca: require("../../assets/arka/lonca_avlu.webp"),
  siparisler: require("../../assets/arka/ahi_tekke.webp"),
  ismarlama: require("../../assets/arka/atolye_demirci.webp"),
  mulk: require("../../assets/arka/arazi_tapu.webp"),
  pazar: require("../../assets/arka/pazar_yeri.webp"),
  kervan: require("../../assets/arka/gurbet_yol.webp"),
  goc: require("../../assets/arka/gurbet_yol.webp"),
  defter: require("../../assets/arka/medrese.webp"),
  gelen: require("../../assets/arka/yazi_masasi.webp"),
  levha: require("../../assets/arka/tellal_meydan.webp"),
  cevrem: require("../../assets/arka/komsu_sofra.webp"),
  siyaset: require("../../assets/arka/kadi_divan.webp"),
  topluluk: require("../../assets/arka/hayrat_cesme.webp"),
  hizmet: require("../../assets/arka/lonca_avlu.webp"),
};
/** İşletme sayfası: işletmenin türüne göre. */
export const ISLETME_GORSEL: Record<"han" | "dukkan" | "atolye", ImageSourcePropType> = {
  han: require("../../assets/mulk/han.webp"),
  dukkan: require("../../assets/mulk/dukkan.webp"),
  atolye: require("../../assets/arka/atolye_demirci.webp"),
};
