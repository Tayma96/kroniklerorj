// Suç testlerinin ortak kurucuları: tipik ağaç yapıları ve o yapının seçeceği işler.
import type { SucDugumu } from "../src/yerlesim/suc-agac.ts";

export type Yapi = "temizAdsiz" | "yerineKoyanAdsiz" | "sahteAdsiz" | "sahtePerde" | "sozPerde" | "kacakNam" | "yolNam";
/** Altı puanlık yapılar: bir dal sonuna kadar, bir dalın yarısı, üçüncünün kökü. */
export const DUGUM_YAPILARI: Record<Yapi, { d: SucDugumu[] }> = {
  temizAdsiz: { d: ["hafifAdim", "temizIs", "adsiz", "gozKulak", "sahteIz", "gozdagi"] },
  yerineKoyanAdsiz: { d: ["hafifAdim", "yerineKoyan", "adsiz", "gozdagi", "disDis", "gozKulak"] },
  sahteAdsiz: { d: ["hafifAdim", "temizIs", "adsiz", "gozKulak", "sahteIz", "gozdagi"] },
  sahtePerde: { d: ["gozKulak", "sahteIz", "perdeArkasi", "hafifAdim", "temizIs", "gozdagi"] },
  sozPerde: { d: ["gozKulak", "agizBirligi", "perdeArkasi", "gozdagi", "disDis", "hafifAdim"] },
  kacakNam: { d: ["gozdagi", "disDis", "namiYurur", "gozKulak", "sahteIz", "hafifAdim"] },
  yolNam: { d: ["gozdagi", "yolBilen", "namiYurur", "hafifAdim", "temizIs", "gozKulak"] },
};

type Is = Record<string, unknown>;
/** Yapının bir ayda deneyeceği işler (sırayla; tutmayan atlanır, ayda en çok ikisi tutar). */
export function isler(yapi: Yapi | undefined): Is[] {
  const kese = { islem: "isle", is: "kese", plan: "hileli" };
  const ambar = { islem: "isle", is: "ambar", plan: "hileli" };
  const kervan = { islem: "isle", is: "kervansaray", plan: "zor" };
  switch (yapi) {
    case undefined: return [kese, ambar];
    case "temizAdsiz": return [{ ...kervan, plan: "hileli", ortak: "npc", usul: "adsiz" }, { ...kese, usul: "temiz" }, { ...ambar, usul: "temiz" }];
    case "yerineKoyanAdsiz": return [{ ...kervan, ortak: "npc", usul: "adsiz" }, { ...kese, usul: "gec" }, { ...ambar, usul: "gec" }];
    case "sahteAdsiz": return [{ ...kervan, ortak: "npc", usul: "adsiz" }, { ...kese, usul: "sahte" }, { ...ambar, usul: "sahte" }];
    case "sahtePerde": return [{ ...kervan, usul: "vekil" }, { ...kese, usul: "sahte" }];
    case "sozPerde": return [{ ...kervan, usul: "vekil" }, { ...kervan, ortak: "npc", usul: "soz" }];
    case "kacakNam": return [{ ...kervan, usul: "tek" }, { ...kese, plan: "zor" }];
    case "yolNam": return [{ ...kervan, usul: "tek" }, { ...ambar, plan: "zor" }];
  }
}
