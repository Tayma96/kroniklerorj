// İlk ortak iş: davetle gelen oyuncu ile davet edeni ilk günden birlikte yapabilecekleri tek küçük iş. İki yarısı
// vardır; herkes kendi yarısını istediği an yapar (aynı anda çevrimiçi olmak gerekmez), ikincisi bitince ikisi de
// küçük bir ücret alır. Farm kapısı değildir: davetli için ömürde bir kez; davet edene ayda bir kez ücret; aynı küme
// (hesap, ocak, ortak cihaz izi) ücret almaz; ücretin takat başına değeri temel işin altındadır. Süresi öğrenme
// dönemidir, yapılmazsa cezasız silinir.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { engelliMi } from "./engel.ts";
import { olduMu } from "./hanedan.ts";
import { takatHarca, takatTazele } from "./karakter.ts";
import { OGRENME_SURESI_AY } from "./ogrenme.ts";
import { oyuncuRef } from "./ortak.ts";
import { ayniKume } from "./teveccuh.ts";
import { toplumAl } from "./toplum.ts";
import type { Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

/** [PARAMETRE] Her yarının takat bedeli ve iş bitince iki tarafın ücreti (temel iş kapı ücreti 5 akçe/takat). */
export const ORTAK_IS_TAKAT = 1;
export const ORTAK_IS_AKCE = 3;
/** [PARAMETRE] Davet edenin aynı anda bekleyen ve bir ayda ücret alabileceği ortak iş sayısı. */
export const ORTAK_IS_ACIK_EN_COK = 5;
export const ORTAK_IS_AYLIK_UCRET = 1;

export interface OrtakIs {
  /** Davetli ve davet eden (yerel kimlik), açıldığı ay. */
  d: string;
  e: string;
  ay: number;
  /** Yapılan yarılar: 1 davetli, 2 davet eden. */
  b: number;
  /** Bittiği ay ve davet edenin aldığı ücret. */
  bt?: number;
  u?: number;
}

/** Davetle gelen yeni sakin yazılırken bir kez açılır (ad dünyada tekildir). Açılan işin olayını döndürür. */
export function ortakIsAc(k: Kasaba, davetli: { o: string; ad: string }, davetEdenAd: unknown, ay: number): OlayTaslagi | undefined {
  if (typeof davetEdenAd !== "string") return undefined;
  const e = k.sakin.find((s) => s.ad === davetEdenAd && s.o !== davetli.o);
  if (!e) return undefined;
  const liste = (toplumAl(k).oi ??= []);
  if (liste.some((x) => x.d === davetli.o) || liste.filter((x) => x.e === e.o && x.bt === undefined).length >= ORTAK_IS_ACIK_EN_COK) return undefined;
  liste.push({ d: davetli.o, e: e.o, ay, b: 0 });
  return { t: "ortakIs", w: davetli.o, h: e.o, g: e.o, n: 6, k: "olay.ortakIs.acildi", p: { kisi: oyuncuRef(davetli) } };
}

const acikMi = (k: Kasaba, x: OrtakIs, ay: number) =>
  x.bt === undefined && ay - x.ay < OGRENME_SURESI_AY && !engelliMi(k.tp, x.d, x.e) && k.sakin.some((s) => s.o === x.d) && k.sakin.some((s) => s.o === x.e);

/** GET yerleşim `ben.ortakIsler`: bekleyen ortak işler (karşıdaki kişi, kimin yarısı bitti). */
export function ortakIsGorunumu(k: Kasaba, ben: string, ay: number) {
  return (k.tp?.oi ?? []).filter((x) => (x.d === ben || x.e === ben) && acikMi(k, x, ay)).map((x) => {
    const davetli = x.d === ben;
    const kisi = k.sakin.find((s) => s.o === (davetli ? x.e : x.d))!;
    return { kisi: { id: kisi.o, ad: kisi.ad }, davetli, benim: (x.b & (davetli ? 1 : 2)) !== 0, onun: (x.b & (davetli ? 2 : 1)) !== 0, takat: ORTAK_IS_TAKAT, akce: ORTAK_IS_AKCE };
  });
}

/** Karşı tarafın kimliği (motor onu yükler). */
export function ortakIsKarsi(k: Kasaba, ben: string, kisi: unknown): string | undefined {
  const x = (k.tp?.oi ?? []).find((y) => y.bt === undefined && ((y.d === ben && y.e === kisi) || (y.e === ben && y.d === kisi)));
  return x ? (x.d === ben ? x.e : x.d) : undefined;
}

/** POST /v1/ayak-isi {is: "ortak", kisi, istekNo}: kendi yarısını yapar; ikinci yarıda iş biter ve iki taraf ücret alır. */
export function ortakIsYap(k: Kasaba, ben: Karakter, diger: Karakter | undefined, ay: number): Sonuc<{ yanit: Record<string, unknown>; olaylar: OlayTaslagi[] }> {
  const x = diger && (k.tp?.oi ?? []).find((y) => acikMi(k, y, ay) && ((y.d === ben.o && y.e === diger.o) || (y.e === ben.o && y.d === diger.o)));
  if (!x || !diger || olduMu(diger)) return hata("ortak_is_yok");
  const bit = x.d === ben.o ? 1 : 2;
  if (x.b & bit) return hata("ortak_is_yapildi");
  takatTazele(ben, ay);
  if (!takatHarca(ben, ay, ORTAK_IS_TAKAT)) return hata("takat_yok");
  x.b |= bit;
  let akce = 0;
  const olaylar: OlayTaslagi[] = [];
  if (x.b === 3) {
    x.bt = ay;
    const kume = ayniKume(ben, diger);
    const aldi = k.tp!.oi!.filter((y) => y.e === x.e && y.bt === ay && y.u).length;
    const ucret = (o: string) => (kume || (o === x.e && aldi >= ORTAK_IS_AYLIK_UCRET) ? 0 : ORTAK_IS_AKCE);
    akce = ucret(ben.o);
    const onun = ucret(diger.o);
    if (ucret(x.e) > 0) x.u = ORTAK_IS_AKCE;
    ben.pa += akce;
    diger.pa += onun;
    olaylar.push({ t: "ortakIs", w: ben.o, h: diger.o, g: diger.o, n: 6, k: "olay.ortakIs.bitti", p: { kisi: oyuncuRef(ben), akce: onun } });
  } else olaylar.push({ t: "ortakIs", w: ben.o, h: diger.o, g: diger.o, n: 5, k: "olay.ortakIs.sira", p: { kisi: oyuncuRef(ben) } });
  return basarili({ yanit: { is: "ortak", kisi: { id: diger.o, ad: diger.ad }, bitti: x.bt !== undefined, akce, ortakIsler: ortakIsGorunumu(k, ben.o, ay) }, olaylar });
}

/** Ay dönümü: biten (ücret ayı geçen), süresi dolan ve tarafı ayrılan işler cezasız silinir. */
export function ortakIsDonumu(k: Kasaba, ay: number): void {
  const tp = k.tp;
  if (!tp?.oi) return;
  tp.oi = tp.oi.filter((x) => (x.bt !== undefined ? x.bt >= ay : ay - x.ay < OGRENME_SURESI_AY && [x.d, x.e].every((o) => k.sakin.some((s) => s.o === o))));
  if (tp.oi.length === 0) delete tp.oi;
}
