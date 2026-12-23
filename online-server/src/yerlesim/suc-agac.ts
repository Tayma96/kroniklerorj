// Gece işinin yetenek ağacı: üç dal, dal başına kök → çatal (iki yoldan biri) → doruk. Meslek ağacından ayrı bir
// kayıttır: meslek puanına, hizmet pazarına, dükkâna ya da makama etkisi yoktur. Hiçbir düğüm oran ya da akçe çarpanı
// vermez; yeni bir usul, hamle ya da bilgi açar ve her birinin asayişçinin eline geçen bir karşılığı vardır.
//
// Puan tekrar eden işten değil, dönüm noktasından gelir (her biri ömürde bir kez, en çok AGAC_PUAN_TAVAN). Parayla ya da
// Debdebe ile alınmaz. GİZLİLİK: ağaç, puan ve "ağacı var" bilgisi yalnız sahibine döner (suc-gorunum.ts); başka hiçbir
// yanıtta yoktur. Vârise geçmez, göçte karakterle taşınır, hesap silinince silinir.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { SUC_PLANLARI, type SucIsi, type SucPlani, type Usul } from "./suc-dosya.ts";
import type { Karakter } from "./tipler.ts";

export const SUC_DUGUMLERI = [
  "hafifAdim", "temizIs", "yerineKoyan", "adsiz",
  "gozKulak", "agizBirligi", "sahteIz", "perdeArkasi",
  "gozdagi", "disDis", "yolBilen", "namiYurur",
] as const;
export type SucDugumu = (typeof SUC_DUGUMLERI)[number];
export const SUC_DALLARI = {
  inceEl: { kok: "hafifAdim", catal: ["temizIs", "yerineKoyan"], doruk: "adsiz" },
  kurucuAkil: { kok: "gozKulak", catal: ["agizBirligi", "sahteIz"], doruk: "perdeArkasi" },
  gozuKara: { kok: "gozdagi", catal: ["disDis", "yolBilen"], doruk: "namiYurur" },
} as const satisfies Record<string, { kok: SucDugumu; catal: readonly [SucDugumu, SucDugumu]; doruk: SucDugumu }>;
export type SucDali = keyof typeof SUC_DALLARI;

/** [PARAMETRE] Bir karakterin kazanabileceği en çok puan (12 düğümün hepsi alınamaz). */
export const AGAC_PUAN_TAVAN = 6;
/** [PARAMETRE] Adsız usulü bu kadar ayda bir. */
export const ADSIZ_ARA_AY = 6;

/** Dönüm noktaları: hepsi tek başına da kazanılabilir sayıdadır, ortaklık şart değildir. */
export const DONUM_NOKTALARI = ["ilkKese", "ilkAmbar", "ilkKervansaray", "ucPlan", "soguyanIz", "yerineKonan", "ortakIs", "dirilis"] as const;
export type DonumNoktasi = (typeof DONUM_NOKTALARI)[number];

/** `m` geçilen dönüm noktaları, `d` alınan düğümler, `p` becerilen planlar, `a` Adsız'ın son kullanıldığı ay. */
export interface SucAgaci {
  m: DonumNoktasi[];
  d: SucDugumu[];
  p?: SucPlani[];
  a?: number;
}

type Agacli = Pick<Karakter, "sg">;

/** Usulü açan düğüm. */
export const USUL_DUGUMU: Readonly<Record<Usul, SucDugumu>> = {
  cekil: "hafifAdim", temiz: "temizIs", gec: "yerineKoyan", adsiz: "adsiz", soz: "agizBirligi", sahte: "sahteIz", vekil: "perdeArkasi", tek: "namiYurur",
};

export const dugumVar = (k: Agacli, d: SucDugumu): boolean => !!k.sg?.d.includes(d);
export const agacPuani = (k: Agacli): number => Math.min(AGAC_PUAN_TAVAN, k.sg?.m.length ?? 0) - (k.sg?.d.length ?? 0);

/** Dönüm noktası: ilk kez geçildiyse true (tavan dolduktan sonra yazılmaz). */
export function donumNoktasi(k: Agacli, n: DonumNoktasi): boolean {
  const g = (k.sg ??= { m: [], d: [] });
  if (g.m.includes(n) || g.m.length >= AGAC_PUAN_TAVAN) return false;
  g.m.push(n);
  return true;
}

const ILK_IS = { kese: "ilkKese", ambar: "ilkAmbar", kervansaray: "ilkKervansaray" } as const satisfies Record<SucIsi, DonumNoktasi>;

/** Becerilen iş: işin ilk kezi ve üç planın üçü de. */
export function isNoktalari(k: Agacli, is: SucIsi, plan: SucPlani): void {
  donumNoktasi(k, ILK_IS[is]);
  const g = k.sg!;
  if (!g.p?.includes(plan)) (g.p ??= []).push(plan);
  if (g.p!.length === SUC_PLANLARI.length) donumNoktasi(k, "ucPlan");
}

const yer = (d: SucDugumu) => Object.values(SUC_DALLARI).find((x) => x.kok === d || x.doruk === d || (x.catal as readonly string[]).includes(d))!;

export type DugumHali =
  | "alindi"
  | "acik"
  /** Puan yok. */
  | "puan"
  /** Önce alttaki düğüm. */
  | "once"
  /** Çatalın öteki yolu ya da başka dalın doruğu seçilmiş. */
  | "kapali";

export function dugumHali(k: Agacli, d: SucDugumu): DugumHali {
  if (dugumVar(k, d)) return "alindi";
  const x = yer(d);
  if (d === x.doruk) {
    if (Object.values(SUC_DALLARI).some((y) => y !== x && dugumVar(k, y.doruk))) return "kapali";
    if (!x.catal.some((c) => dugumVar(k, c))) return "once";
  } else if (d !== x.kok) {
    if (x.catal.some((c) => c !== d && dugumVar(k, c))) return "kapali";
    if (!dugumVar(k, x.kok)) return "once";
  }
  return agacPuani(k) > 0 ? "acik" : "puan";
}

/** POST {islem:"dugum", dugum}: geri dönüşü yoktur; bütün dışlamalar burada zorlanır. */
export function dugumAl(k: Agacli, ham: unknown): Sonuc<{ dugum: SucDugumu }> {
  const d = SUC_DUGUMLERI.find((x) => x === ham);
  if (!d) return hata("dugum_gecersiz");
  const h = dugumHali(k, d);
  if (h === "puan") return hata("puan_yok");
  if (h !== "acik") return hata("dugum_kapali");
  k.sg!.d.push(d);
  return basarili({ dugum: d });
}

export function agacGorunumu(k: Agacli) {
  return {
    puan: agacPuani(k),
    kazanilan: Math.min(AGAC_PUAN_TAVAN, k.sg?.m.length ?? 0),
    tavan: AGAC_PUAN_TAVAN,
    noktalar: DONUM_NOKTALARI.map((n) => ({ id: n, gecti: !!k.sg?.m.includes(n) })),
    dallar: (Object.keys(SUC_DALLARI) as SucDali[]).map((id) => {
      const x = SUC_DALLARI[id];
      return { id, dugumler: [x.kok, ...x.catal, x.doruk].map((d) => ({ id: d as SucDugumu, hal: dugumHali(k, d) })) };
    }),
  };
}
