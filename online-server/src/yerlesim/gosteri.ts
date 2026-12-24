// Gösterişli armağan (gelir kararı madde 8): gerçek parayla alınmış armağan alanın vitrinine yaldızlı yazılır, süreli bir
// süs bırakır (portrede ışık, adda sancak, hilatlı portre) ve vereni adıyla anar. Hepsi görünüştür: hiçbir hesap
// (teveccüh etkisi, nam, dövüş, ticaret, makam) bu alanları okumaz. Bu modül Debdebe (`cosmetic`) verisini içe aktarmaz;
// ölçek, süs türü ve süre HesapDO'dan değer olarak gelir. Süre gerçek saattir ve yalnız burada hesaplanır. Saf fonksiyonlar.

import type { Armagan } from "./toplum.ts";
import type { Karakter, Sakin } from "./tipler.ts";

/** Armağanın bıraktığı süreli süs: portrede ışık, adda sancak, hilatlı portre. */
export const SUS_TURLERI = ["isik", "sancak", "hilat"] as const;
export type SusTuru = (typeof SUS_TURLERI)[number];
/** Görünüş yerleri: başkalarının gördüğü kuşanılmış ürünler (HesapDO yazar) ve cömert el kademesi. */
export const GORUNUS_YERLERI = ["cerceve", "nisan", "sancak", "tabela", "comert"] as const;
export type GorunusYeri = (typeof GORUNUS_YERLERI)[number];
export type Gorunus = Partial<Record<GorunusYeri, string>>;

const GUN = 24 * 60 * 60 * 1000;
/** [PARAMETRE] Tek armağanın en uzun süsü ve üst üste gelen aynı süsün son armağandan sonra sürebileceği en uzun süre. */
export const SUS_EN_UZUN = 30 * GUN;
/** [PARAMETRE] Tutulan ücretsiz ve gerçek parayla alınmış armağan (ayrı sayılır; hilat en son düşer). */
export const UCRETSIZ_TUTULAN = 20;
export const GOSTERILI_TUTULAN = 60;
/** [PARAMETRE] Yerleşim yanıtında en çok süslü kişi. */
export const SUSLU_EN_COK = 200;
/** [PARAMETRE] Armağan notu (karakter). */
export const ARMAGAN_NOTU_EN_COK = 80;

/** Sakin dizinindeki süs özeti: liste ekranları karakterleri yüklemeden çizer. Armağan kaydından yeniden kurulur. */
export interface SusOzeti {
  /** Bitişler (ms). */
  i?: number;
  h?: number;
  /** Sancak: bitiş ve veren (adıyla). */
  s?: { b: number; v: { i: string; ad: string } };
  /** Kuşanılmış görünüş ve cömert el. */
  g?: Gorunus;
}

/** İstemciye giden süs (yalnız süresi geçmemiş olanlar). */
export interface Sus extends Gorunus {
  isik?: number;
  hilat?: number;
  flama?: { bitis: number; kimden: string };
}

export const gosterili = (a: Armagan): boolean => a.u !== undefined;

/** Süs bitişleri: aynı türden armağanların süreleri eklenir; son armağandan sonra en çok SUS_EN_UZUN sürer. */
export function susBitisleri(av: readonly Armagan[] | undefined): Partial<Record<SusTuru, { bitis: number; son: Armagan }>> {
  const r: Partial<Record<SusTuru, { bitis: number; son: Armagan }>> = {};
  for (const a of [...(av ?? [])].filter((x) => x.st && x.sm && x.z !== undefined).sort((x, y) => x.z! - y.z!)) {
    const tur = a.st!;
    const once = r[tur]?.bitis ?? 0;
    r[tur] = { bitis: Math.min(a.z! + SUS_EN_UZUN, Math.max(once, a.z!) + a.sm!), son: a };
  }
  return r;
}

/** Sakindeki özeti karakterin armağan kaydından yeniden kurar (armağan, iade, göç, devir sonrası). */
export function susTazele(s: Sakin, kar: Pick<Karakter, "av">): void {
  const b = susBitisleri(kar.av);
  const yeni: SusOzeti = {
    ...(b.isik ? { i: b.isik.bitis } : {}),
    ...(b.hilat ? { h: b.hilat.bitis } : {}),
    ...(b.sancak ? { s: { b: b.sancak.bitis, v: { i: b.sancak.son.v, ad: b.sancak.son.va } } } : {}),
    ...(s.gs?.g ? { g: s.gs.g } : {}),
  };
  if (Object.keys(yeni).length) s.gs = yeni;
  else delete s.gs;
}

/** Armağanı kayda ekler; ücretsizler ve gösterişliler ayrı tavanla tutulur. Dolu vitrin seçiminde ücretsizin yerini alır. */
export function armaganKaydet(kar: Karakter, a: Armagan, vitrinEnCok: number): void {
  const av = (kar.av ??= []);
  av.push(a);
  if (gosterili(a) && kar.vs?.length) {
    if (kar.vs.length >= vitrinEnCok) {
      const j = kar.vs.findIndex((i) => !av.some((x) => x.i === i && gosterili(x)));
      if (j >= 0) kar.vs.splice(j, 1);
    }
    if (kar.vs.length < vitrinEnCok) kar.vs.push(a.i);
  }
  const at = (kosul: (x: Armagan) => boolean, enCok: number, feda: (x: Armagan) => boolean) => {
    for (let fazla = av.filter(kosul).length - enCok; fazla > 0; fazla--) {
      const j = av.findIndex((x) => kosul(x) && feda(x));
      av.splice(j >= 0 ? j : av.findIndex(kosul), 1);
    }
  };
  at((x) => !gosterili(x), UCRETSIZ_TUTULAN, () => true);
  at(gosterili, GOSTERILI_TUTULAN, (x) => x.st !== "hilat");
}

/** İade: armağan kayıttan ve vitrinden çıkar. */
export function armaganCikar(kar: Karakter, kimlik: string): Armagan | undefined {
  const j = (kar.av ?? []).findIndex((x) => x.k === kimlik);
  if (j < 0) return undefined;
  const [a] = kar.av!.splice(j, 1);
  if (kar.vs) {
    kar.vs = kar.vs.filter((i) => i !== a!.i);
    if (!kar.vs.length) delete kar.vs;
  }
  return a;
}

/** Vâris: aileye verilmiş gösterişli armağanlar (ve süren süsleri) yeni kuşağa kalır. */
export function armaganMirasi(olu: Pick<Karakter, "av">, varis: Karakter): void {
  const l = (olu.av ?? []).filter(gosterili);
  if (l.length) varis.av = structuredClone(l);
}

/**
 * Göç: verenlerin yerel kimlikleri eski yerleşimindir, yenisinde başka birini gösterir → silinir (ad kalır). Armağan
 * numaraları da yeni yerleşimin sayacından yeniden verilir.
 */
export function armaganGocu(kar: Karakter, no: () => number): void {
  const yeni = new Map<number, number>();
  for (const a of kar.av ?? []) {
    const n = no();
    yeni.set(a.i, n);
    a.i = n;
    a.v = "";
    if (a.yp) a.yp = "";
  }
  if (kar.vs) kar.vs = kar.vs.map((i) => yeni.get(i)).filter((i): i is number => i !== undefined);
}

/** Süresi geçmemiş süs; yoksa undefined. `gizliVeren`: izleyenle engelli veren sancakta adıyla anılmaz. */
export function susGorunumu(s: Pick<Sakin, "gs"> | undefined, simdi: number, gizliVeren?: (o: string) => boolean): Sus | undefined {
  const g = s?.gs;
  if (!g) return undefined;
  const r: Sus = {
    ...(g.g ?? {}),
    ...((g.i ?? 0) > simdi ? { isik: g.i! } : {}),
    ...((g.h ?? 0) > simdi ? { hilat: g.h! } : {}),
    ...(g.s && g.s.b > simdi ? { flama: { bitis: g.s.b, kimden: g.s.v.i && gizliVeren?.(g.s.v.i) ? "" : g.s.v.ad } } : {}),
  };
  return Object.keys(r).length ? r : undefined;
}

/** Yerleşimin süslü kişileri (kişi kimliği → süs): bütün listeler ve portreler tek yerden okur. */
export function susDefteri(sakin: readonly Sakin[], simdi: number, engelli: (o: string) => boolean): Record<string, Sus> {
  const r: Record<string, Sus> = {};
  let n = 0;
  for (const s of sakin) {
    if (!s.gs || engelli(s.o)) continue;
    const x = susGorunumu(s, simdi, engelli);
    if (!x) continue;
    r[s.o] = x;
    if (++n >= SUSLU_EN_COK) break;
  }
  return r;
}

/** HesapDO'dan gelen görünüş (iç ileti; yine de alan alan denetlenir). */
export function gorunusCoz(ham: unknown): Gorunus | undefined {
  if (typeof ham !== "object" || ham === null || Array.isArray(ham)) return undefined;
  const r: Gorunus = {};
  for (const y of GORUNUS_YERLERI) {
    const v = (ham as Record<string, unknown>)[y];
    if (typeof v === "string" && /^[a-z0-9_]{1,40}$/.test(v)) r[y] = v;
  }
  return r;
}
