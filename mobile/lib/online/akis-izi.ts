// Akışın "yaptıkların" izi: başarılı her yazma yanıtından bir satır (ne yaptın, sonucu ne oldu). Sayılar yanıttan okunur;
// yanıt farkı ayrıca vermiyorsa işten önceki ve sonraki akçe/takat arasındaki fark o işe bağlanır (tek oyunculudaki
// useIsSonuclari ile aynı yol). İstemci hiçbir sonucu kendisi hesaplamaz, hiçbir şey göndermez.
// Metin değil anahtar saklanır: dil değişince satırlar yeni dilde okunur. Hesap başına son EN_COK satır cihazda durur.
import { useEffect, useSyncExternalStore } from "react";
import { akisIziOku, akisIziYaz } from "./depo";
import type { Ozet } from "./protokol";

/** `a`: çevrilecek sözlük anahtarı (mal, iş, meslek adı); düz değer olduğu gibi yazılır. */
export type IzDegeri = string | number | { a: string };
export type EtkiTuru = "gorus" | "akce" | "takat";
export interface IzSatiri {
  no: string;
  an: number;
  ay: number;
  /** Yerleşim: olay sırası yalnız kendi yerleşiminde anlamlıdır. */
  y: string;
  /** Aynı işin sunucudaki olayı (varsa): akışta yinelenmez. */
  olay?: number;
  /** Akıştaki yeri: olayın sırası ya da işten önce bilinen son sıra + yarım. */
  sira: number;
  ikon: string;
  k: string;
  p: IzDegeri[];
  /** Sunucunun kendi özeti (eylem sonucu, olay): metni ozetYaz ile yazılır. */
  ozet?: Ozet;
  ad?: string;
  etki: Partial<Record<EtkiTuru, number>>;
  /** Dokununca gidilecek kişi ya da ekran. */
  kisi?: string;
  yol?: string;
}

const EN_COK = 120;
type Nesne = Record<string, unknown>;
const nesne = (v: unknown): v is Nesne => typeof v === "object" && v !== null && !Array.isArray(v);
const metin = (v: unknown): string => (typeof v === "string" ? v : "");
const sayi = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const ic = (v: unknown, ...yol: string[]): unknown => yol.reduce<unknown>((x, a) => (nesne(x) ? x[a] : undefined), v);

// ---------------------------------------------------------------- hangi istek nasıl anlatılır

type Anlatim = Pick<IzSatiri, "k" | "p" | "ikon"> & Partial<Pick<IzSatiri, "ozet" | "ad" | "kisi" | "yol" | "etki">>;
const iz = (k: string, ikon: string, p: IzDegeri[] = [], ek: Partial<Anlatim> = {}): Anlatim => ({ k: "onl.akis.iz." + k, p, ikon, ...ek });
const mal = (v: unknown): IzDegeri => ({ a: "onl.mal." + metin(v) });

/** Düğmede emir kipiyle duran işler ("Odun kes"); akışta kendi cümlesiyle anlatılır. */
const EMIR_ADLI = new Set(["odun", "ot", "su", "tas", "yun"]);

const ANLAT: Record<string, (g: Nesne, y: Nesne) => Anlatim | null> = {
  "/v1/eylem": (g, y) => {
    const tur = metin(y.tur), o = y.sonuc;
    if (!nesne(o) || typeof o.k !== "string") return null;
    return {
      k: "", p: [], ikon: "eylem:" + tur, ozet: { k: o.k, p: nesne(o.p) ? (o.p as Ozet["p"]) : {} }, ad: metin(y.hedefAd),
      ...(metin(y.hedef) ? { kisi: metin(y.hedef) } : {}), etki: { gorus: sayi(ic(y, "degisim", "gorus")), akce: sayi(ic(y, "degisim", "para")) },
    };
  },
  "/v1/temel-is": (_g, y) => (y.is === "onarim" ? iz("onarim", "anvil", [mal(ic(y, "onarim", "mal"))])
    : EMIR_ADLI.has(metin(y.is)) && y.mal && sayi(y.adet) ? iz("is." + metin(y.is), "saw", [sayi(y.adet)])
    : y.mal && sayi(y.adet) ? iz("isMal", "saw", [{ a: "onl.is." + metin(y.is) }, mal(y.mal), sayi(y.adet)]) : iz("is", "saw", [{ a: "onl.is." + metin(y.is) }], { etki: { akce: sayi(y.ucret) } })),
  "/v1/ayak-isi": (_g, y) => {
    if (y.is === "ortak") return iz(y.bitti ? "ortakBitti" : "ortak", "family", [metin(ic(y, "kisi", "ad"))], { kisi: metin(ic(y, "kisi", "id")), etki: { akce: sayi(y.akce) } });
    const ad = metin(ic(y, "komsu", "ad"));
    return { ...iz("is", "bucket", [{ a: "onl.ai." + metin(y.is) }]), ...(ad ? { kisi: metin(ic(y, "komsu", "id")) } : {}), etki: { akce: sayi(y.akce), gorus: sayi(ic(y, "komsu", "gorus")) } };
  },
  "/v1/tarif": (_g, y) => iz("yap", "anvil", [mal(ic(y, "cikti", "mal")), sayi(ic(y, "cikti", "adet"))]),
  "/v1/sat": (_g, y) => iz("sat", "scales", [mal(y.mal), sayi(y.adet)], { etki: { akce: sayi(y.tutar) } }),
  "/v1/taban-al": (g, y) => iz("al", "scales", [mal(g.mal), sayi(y.adet)]),
  "/v1/siparis/teslim": (_g, y) => {
    const g = nesne(y.gorus) ? Object.values(y.gorus).map(sayi) : [];
    return iz("teslim", "medal", [mal(y.mal), sayi(y.adet)], { yol: "/online/siparisler", etki: { akce: sayi(y.odul), gorus: g.length ? Math.max(...g) : 0 } });
  },
  "/v1/meslek": (g) => (g.islem === "sec" ? iz("meslek", "anvil", [{ a: "onl.mes." + metin(g.meslek) }], { yol: "/online/meslek" }) : null),
  "/v1/pazar/ilan": (g) => iz(g.tur === "al" ? "ilanAl" : "ilanSat", "scales", [mal(g.mal), sayi(g.adet)], { yol: "/online/pazar" }),
  "/v1/pazar/islem": (_g, y) => iz(ic(y, "islem", "ilan", "tur") === "al" ? "sat" : "al", "scales", [mal(ic(y, "islem", "ilan", "mal")), sayi(ic(y, "islem", "adet"))], { yol: "/online/pazar" }),
  "/v1/ismarlama": (g) => iz("ismarla", "scroll-open", [mal(g.mal), sayi(g.adet)], { yol: "/online/ismarlama" }),
  "/v1/isletme/*/satinal": (_g, y) => iz("al", "scales", [mal(ic(y, "satis", "mal")), sayi(ic(y, "satis", "adet"))]),
  "/v1/hizmet/satin-al": (_g, y) => iz("hizmet", "scroll-open", [metin(ic(y, "islem", "ilan", "ad"))], { yol: "/online/hizmet" }),
  "/v1/hizmet/gorev": () => iz("gorev", "medal", [], { yol: "/online/hizmet" }),
  "/v1/barinma/kira": (_g, y) => iz("oda", "house", [{ a: "onl.br.oda." + metin(ic(y, "kira", "oda")) }]),
  "/v1/barinma/tesis": (_g, y) => iz("tesis", "house", [{ a: "onl.br.tesis." + metin(ic(y, "tesis", "tur")) }]),
  "/v1/han/ikram": (_g, y) => iz("ikram", "beer", [{ a: "onl.han.ikram." + metin(y.ikram) }], { yol: "/online/han" }),
  "/v1/han/ziyafet": () => iz("ziyafet", "bread", [], { yol: "/online/han" }),
  "/v1/han/masa/kur": () => iz("masa", "beer", [], { yol: "/online/han" }),
  "/v1/mulk/edin": (_g, y) => iz("mulk", "house", [{ a: "onl.mk.tur." + metin(ic(y, "edinim", "tur")) }], { yol: "/online/mulk" }),
  "/v1/kervan": () => iz("kervan", "camel", [], { yol: "/online/kervan" }),
  "/v1/goc": () => iz("goc", "camel"),
  "/v1/etkinlik": () => iz("etkinlik", "banner"),
  "/v1/evlilik/ayril": () => iz("ayril", "ring"),
  "/v1/dostluk": (g) => {
    const id = metin(g.hedef), ad = baglam?.ad(id);
    return ad && (g.islem === "iste" || g.islem === "kabul") ? iz(g.islem === "iste" ? "dostIste" : "dostKabul", "family", [ad], { kisi: id }) : null;
  },
  "/v1/teklif": (g, y) => iz("teklif", "scroll", [metin(ic(y, "teklif", "alici", "ad")), { a: "onl.tp.tur." + metin(g.tur) }], { kisi: metin(g.hedef) }),
  "/v1/teklif/*/cevap": (g, y) => (g.cevap === "kabul" || g.cevap === "ret"
    ? iz(g.cevap === "kabul" ? "teklifKabul" : "teklifRet", "scroll", [metin(ic(y, "teklif", "gonderen", "ad")), { a: "onl.tp.tur." + metin(ic(y, "teklif", "tur")) }], { kisi: metin(ic(y, "teklif", "gonderen", "id")) }) : null),
};
const kalip = (yol: string) => yol.replace(/\?.*$/, "").replace(/^\/v1\/(isletme|teklif)\/[^/]+\//, "/v1/$1/*/");

// ---------------------------------------------------------------- depo (bellek + cihaz)

interface Baglam {
  hesap: string; kalici: boolean; y: string; ay: number; sira: number; para: number; takat: number;
  /** Sıradaki ay dönümünün yerel anı: geçtiyse eldeki akçe ve takat eskimiştir, fark alınmaz. */
  donum: number;
  ad: (id: string) => string | undefined;
}
let baglam: Baglam | null = null;
let satirlar: IzSatiri[] = [];
let yuklenen = "";
const dinleyen = new Set<() => void>();
const yay = (yeni: IzSatiri[]) => { satirlar = yeni; dinleyen.forEach((f) => f()); };
const satirMi = (v: unknown): v is IzSatiri =>
  nesne(v) && typeof v.no === "string" && typeof v.an === "number" && typeof v.ay === "number" && typeof v.sira === "number" && typeof v.y === "string"
  && typeof v.ikon === "string" && typeof v.k === "string" && Array.isArray(v.p) && nesne(v.etki);

/** Son bilinen yerleşim durumu: işin ayı, yeri ve işten önceki akçe/takat. Durum her değiştiğinde yazılır. */
export function izBaglami(b: Baglam | null): void {
  baglam = b;
  if (!b || yuklenen === b.hesap) return;
  const hesap = (yuklenen = b.hesap);
  yay([]);
  if (!b.kalici) return;
  void akisIziOku(hesap).then((l) => {
    if (yuklenen !== hesap) return;
    const eski = l.filter(satirMi), var_ = new Set(satirlar.map((x) => x.no));
    if (eski.length) yay([...eski.filter((x) => !var_.has(x.no)), ...satirlar].slice(-EN_COK));
  });
}
/** Hesap silindi ya da oturum kapandı: bellekteki iz bırakılır. */
export function izUnut(): void { baglam = null; yuklenen = ""; yay([]); }

/** Başarılı yazma yanıtı (iki HTTP taşıyıcısı ve geliştirici istemcisi çağırır). */
export function izDus(yol: string, govde: unknown, yanit: unknown): void {
  const b = baglam;
  if (!b || !nesne(govde) || !nesne(yanit) || typeof govde.istekNo !== "string") return;
  const no = govde.istekNo;
  if (satirlar.some((x) => x.no === no)) return; // aynı isteğin tekrar yanıtı
  const olay = nesne(yanit.olay) && typeof yanit.olay.sira === "number" && nesne(yanit.olay.ozet) ? (yanit.olay as { sira: number; ozet: unknown; kim?: unknown; hedef?: unknown }) : null;
  const a = ANLAT[kalip(yol)]?.(govde, yanit) ?? null;
  // Sonraki işin farkı buradan başlar: satır yazılmasa da son bilinen akçe ve takat ilerler.
  const takat = nesne(yanit.takat) ? yanit.takat.kalan : yanit.takat;
  const eski = Date.now() >= b.donum;
  const dTakat = typeof takat === "number" && !eski ? takat - b.takat : 0;
  const akceYanitta = a?.etki?.akce;
  const dAkce = akceYanitta ?? (typeof yanit.para === "number" && !eski ? yanit.para - b.para : 0);
  if (typeof takat === "number") b.takat = takat;
  b.para = typeof yanit.para === "number" ? yanit.para : b.para + (akceYanitta ?? 0);
  if (!a && !olay) return;
  const etki: IzSatiri["etki"] = {};
  if (a?.etki?.gorus) etki.gorus = Math.round(a.etki.gorus);
  if (dAkce) etki.akce = Math.round(dAkce);
  if (dTakat < 0) etki.takat = Math.round(dTakat);
  const satir: IzSatiri = {
    no, an: Date.now(), ay: b.ay + Number(eski), y: b.y, sira: olay ? olay.sira : b.sira + 0.5, ...(olay ? { olay: olay.sira } : {}),
    ...(a ?? { k: "", p: [], ikon: "", ozet: olay!.ozet as Ozet }), etki,
  };
  yay([...satirlar, satir].slice(-EN_COK));
  if (b.kalici) void akisIziYaz(b.hesap, satirlar);
}

export const izSatirlari = () => satirlar;
export function useAkisIzi(): IzSatiri[] {
  return useSyncExternalStore((f) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; }, izSatirlari, izSatirlari);
}

// ---------------------------------------------------------------- geliştirici istemcisi (önizleme, sahte oturum)

type Uc = (istek: Record<string, unknown>) => Promise<{ ok: boolean; deger?: unknown }>;
const SAHTE_YOL: Record<string, string> = {
  eylem: "/v1/eylem", ayakIsi: "/v1/ayak-isi", ortakIs: "/v1/ayak-isi", temelIs: "/v1/temel-is", tabanAl: "/v1/taban-al", tarif: "/v1/tarif", sat: "/v1/sat", siparisTeslim: "/v1/siparis/teslim", meslek: "/v1/meslek",
};
/** Sahte istemcinin yazma uçları da aynı izi bırakır; HTTP katmanından geçmedikleri için burada sarılır. */
export function izliIstemci<T extends object>(i: T): T {
  const y = { ...i } as Record<string, unknown>;
  for (const [ad, yol] of Object.entries(SAHTE_YOL)) {
    const f = (i as Record<string, unknown>)[ad];
    if (typeof f !== "function") continue;
    y[ad] = async (istek: Record<string, unknown>) => { const s = await (f as Uc).call(i, istek); if (s.ok) izDus(yol, istek, s.deger); return s; };
  }
  return y as T;
}

/** Yerleşim durumunu ize bağlar (OnlineDurumSaglayici). */
export function useIzBaglami(b: Baglam | null): void {
  useEffect(() => { izBaglami(b); }, [b?.hesap, b?.kalici, b?.y, b?.ay, b?.sira, b?.para, b?.takat, b?.donum]); // eslint-disable-line react-hooks/exhaustive-deps
}
