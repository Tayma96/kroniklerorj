// Topluluk kaydı (Ek A §3, E6–E7): yerleşim başına tek kayıt (depo anahtarı "tl"; eski kayıtta yok → ilk yazımda
// kurulur). Hami bağları, ortak dertler, şenlik katkıları, zaviyeler ve bölge göstergeleri (arz, moral). Yalnız veri
// biçimi ve gösterge yardımcıları; kurallar hami.ts, ortak-dert.ts, senlik.ts, lonca-grup.ts'dedir.
//
// Bölge göstergeleri (D-35): ortak dert başarısızlığı OYUNCU KARAKTERİNİ değil yalnız bunları düşürür; tabanı ve
// aylık dönüşü vardır. Etkisiz gösterge olmasın diye kasaba olayı olasılığına çarpan olarak döner
// (`gostergeTetikCarpani`: düşük arz kıtlığı, düşük moral haydudu sıklaştırır; tavanlı, görünümde yazılı).

import type { HamiBagi } from "./hami.ts";
import type { OrtakDert } from "./ortak-dert.ts";
import type { SenlikKaydi } from "./senlik.ts";
import type { Zaviye } from "./lonca-grup.ts";
import type { Kasaba } from "./tipler.ts";

export const GOSTERGELER = ["arz", "moral", "asayis"] as const;
export type Gosterge = (typeof GOSTERGELER)[number];
/** [PARAMETRE] Gösterge dengesi, tabanı, tavanı ve aylık dengeye dönüşü. */
export const GOSTERGE_DENGE = 50;
export const GOSTERGE_TABAN = 20;
export const GOSTERGE_TAVAN = 80;
export const GOSTERGE_AYLIK_DONUS = 2;
/** [PARAMETRE] Dengenin altındaki her puan kasaba olayı olasılığını bu oranda artırır; çarpan tavanı. */
export const GOSTERGE_TETIK_ORANI = 0.01;
export const GOSTERGE_TETIK_TAVAN = 1.3;

/** Hayrat türleri ve dengesini yükselttikleri gösterge (O1; kurallar hayrat.ts). */
export const HAYRATLAR = { cesme: "moral", imaret: "arz", fener: "asayis" } as const satisfies Record<string, Gosterge>;
export type HayratTuru = keyof typeof HAYRATLAR;
export const HAYRAT_TURLERI = Object.keys(HAYRATLAR) as readonly HayratTuru[];
/** [PARAMETRE] Kasabadaki en yüksek kademeli hayratın kademesi başına gösterge dengesi artışı (üç kademe: +12). */
export const HAYRAT_DENGE_KADEME = 4;

export interface ToplulukKaydi {
  /** Hami bağları (açık teklifler, sürenler, son kapananlar). */
  hb: HamiBagi[];
  /** Ortak dertler ve sonraki kimlik. */
  od: OrtakDert[];
  on: number;
  /** Derdi açılmış canlı etkinlik kimlikleri (src/yerlesim/ortak-dert.ts etkinlikDertleri). */
  ea?: string[];
  /** Şenlik katkı kayıtları (açık ve son kapananlar). */
  sn: SenlikKaydi[];
  /** Zaviyeler ve sonraki kimlik. */
  zv: Zaviye[];
  zn: number;
  /** Bölge göstergeleri: [arz, moral]. Eski kayıtlardaki iki eleman korunur. */
  gs: [arz: number, moral: number];
  /** Kasaba asayiş göstergesi (eski kayıtlarda yoksa denge 50 kabul edilir). */
  as?: number;
  /** Son salgın ayı (aralık). */
  ss?: number;
  /** Kanca partisi 2 (hak s–z): ay dönümünde yazılan barınma hakları izi [ay, zaviye, yoksul çorbası] (barinma.ts). */
  bh?: [ay: number, zaviye: 0 | 1, corba: 0 | 1];
  /** Kanca partisi 2 `gencTalimi`: gençlerin talim edildiği son ay (o ayın dönümünde asayiş yarı aşınır). */
  gt?: number;
  /** Kanca partisi 2 `hazineDefteri`: kasaba hazinesinin ay başı bakiyeleri [ay, bakiye, defteri tutanın adı]. */
  hk?: [ay: number, bakiye: number, ad: string][];
  /** Kanca partisi 2: ozanın kronik kalemi izi (src/yerlesim/kronik.ts). */
  kl?: { y: Record<string, [number, number]>; s: number[]; n: Record<string, number> };
  /** Hayratlar (O1): yaptıran, adı, tür, kademe (1–3), ilk yapım ayı. Ölünce de durur. */
  hy?: { o: string; ad: string; t: HayratTuru; k: number; ay: number }[];
  /** Son meydan sofrası (ay, kuran) ve kişi → son sofra ayı. */
  sf?: { ay: number; o: string; ad: string; k: Record<string, number> };
  /** Kanca partisi 2 `koruDikimi`: son koru dikimi ayı (src/yerlesim/koru.ts). */
  ko?: number;
}

export function toplulukAl(k: Kasaba): ToplulukKaydi {
  k.tl ??= { hb: [], od: [], on: 1, sn: [], zv: [], zn: 1, gs: [GOSTERGE_DENGE, GOSTERGE_DENGE], as: GOSTERGE_DENGE };
  k.tl.as ??= GOSTERGE_DENGE;
  return k.tl;
}

export function gostergeOku(k: Pick<Kasaba, "tl">, g: Gosterge): number {
  if (g === "asayis") return k.tl?.as ?? GOSTERGE_DENGE;
  return k.tl?.gs[g === "arz" ? 0 : 1] ?? GOSTERGE_DENGE;
}

/** Göstergenin dengesi: olağan 50, o göstergeye bağlı en yüksek hayrat kademesi kadar yüksek. */
export function gostergeDengesi(tl: Pick<ToplulukKaydi, "hy"> | undefined, g: Gosterge): number {
  const kademe = (tl?.hy ?? []).reduce((a, x) => (HAYRATLAR[x.t] === g ? Math.max(a, x.k) : a), 0);
  return GOSTERGE_DENGE + HAYRAT_DENGE_KADEME * kademe;
}

/** Göstergeyi değiştirir (taban/tavan içinde); gerçekte uygulanan farkı döndürür. */
export function gostergeDegistir(tl: ToplulukKaydi, g: Gosterge, d: number): number {
  const once = g === "asayis" ? (tl.as ?? GOSTERGE_DENGE) : (tl.gs[g === "arz" ? 0 : 1] ?? GOSTERGE_DENGE);
  const yeni = Math.max(GOSTERGE_TABAN, Math.min(GOSTERGE_TAVAN, once + d));
  if (g === "asayis") tl.as = yeni;
  else tl.gs[g === "arz" ? 0 : 1] = yeni;
  return yeni - once;
}

/**
 * [PARAMETRE] Kanca partisi 2 `gencTalimi` ("gençleri talim eder; garnizon gücü aşınmaz"): talim görevi o hakla
 * yapılan ayın dönümünde dengenin üstündeki asayiş bu kadar aşınır (olağanı GOSTERGE_AYLIK_DONUS).
 */
export const GENC_TALIMI_ASINMA = 1;

/** Aylık dengeye dönüş (`ay`: yeni ay; verilirse genç talimi bir önceki ayın talimine bakar). */
export function gostergeDonumu(tl: ToplulukKaydi, ay?: number): void {
  for (const g of GOSTERGELER) {
    const v = gostergeOku({ tl }, g);
    const asinma = g === "asayis" && ay !== undefined && tl.gt === ay - 1 ? GENC_TALIMI_ASINMA : GOSTERGE_AYLIK_DONUS;
    const denge = gostergeDengesi(tl, g);
    const hedef = v > denge ? Math.max(denge, v - asinma) : Math.min(denge, v + GOSTERGE_AYLIK_DONUS);
    gostergeDegistir(tl, g, hedef - v);
  }
}

/** Kasaba olayı olasılık çarpanı: kıtlık ← arz; haydut ← moral veya asayiş (düşük olan belirler; tavanlı). */
export function gostergeTetikCarpani(k: Pick<Kasaba, "tl">, tetik: string): number {
  if (tetik !== "kitlik" && tetik !== "haydut") return 1;
  const deger = tetik === "kitlik"
    ? gostergeOku(k, "arz")
    : Math.min(gostergeOku(k, "moral"), gostergeOku(k, "asayis"));
  const eksik = Math.max(0, GOSTERGE_DENGE - deger);
  return Math.min(GOSTERGE_TETIK_TAVAN, 1 + eksik * GOSTERGE_TETIK_ORANI);
}

/** Okunur görünüm (siyaset ve istemci): değerler ve etkileri. */
export function gostergeGorunumu(k: Pick<Kasaba, "tl">) {
  return {
    arz: gostergeOku(k, "arz"),
    moral: gostergeOku(k, "moral"),
    asayis: gostergeOku(k, "asayis"),
    denge: GOSTERGE_DENGE,
    /** Gösterge başına denge (hayratla yükselir; istemci bunu gösterir). */
    dengeler: { arz: gostergeDengesi(k.tl, "arz"), moral: gostergeDengesi(k.tl, "moral"), asayis: gostergeDengesi(k.tl, "asayis") },
    taban: GOSTERGE_TABAN,
    tavan: GOSTERGE_TAVAN,
    etkiler: [
      { k: "topluluk.gosterge.kitlik", p: { carpan: gostergeTetikCarpani(k, "kitlik") } },
      { k: "topluluk.gosterge.haydut", p: { carpan: gostergeTetikCarpani(k, "haydut") } },
    ],
  };
}
