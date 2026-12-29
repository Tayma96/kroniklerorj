// Ana sayfa akışının satırları: Dönüş Kartı + yerleşim defteri (sunucu olayları) + "yaptıkların" izi (akis-izi.ts), oyun
// ayına göre, en yenisi altta. Saf dönüşümdür: istek atmaz, sayı üretmez.
import { applyParams } from "../i18n";
import type { Lang } from "../locale-data";
import { C } from "../theme";
import { MK } from "../mk-sus";
import type { AkisSatiri, Etki } from "../sayfa/ana/akis-parca";
import { BASLANGIC_YILI, eylemIkonu, olayIkonu, olayYolu, ozetYaz, yanitBekler } from "./metin";
import { kisiYolu } from "./toplum-veri";
import type { EtkiTuru, IzSatiri } from "./akis-izi";
import type { Isaret, Olay, YerlesimDurumu } from "./protokol";

type Ceviri = (k: string) => string;
const ISARET_RENK: Record<Isaret, string> = { tanidik: C.gold, dost: C.sage, dusman: C.blood };
/** Seni doğrudan ilgilendirmeyen haberden ay başına görünen; gerisi tek satırda toplanır ve dokununca açılır. */
const HABER_EN_COK = 3;
const ETKI: readonly (readonly [EtkiTuru, string, string])[] = [["gorus", "family", "ana.akis.bag"], ["akce", "coins", "onl.ana.akce"], ["takat", "flame", "onl.ana.takat"]];

export interface OnlineSatir extends AkisSatiri {
  soluk: boolean;
  sira: number;
  /** Oyuncunun kendi yaptığı (defterden): "Sen yokken" ayracı buradan başlamaz. */
  benim?: boolean;
  yol?: string;
  /** Satır kişiye mi götürür (ekran okuyucu ipucu). */
  kisiye?: boolean;
  /** Sana bir şey yapan ya da tanıdığın kişi: simge yerine yüzü. */
  yuz?: { id: string; ad: string; isaret?: Isaret };
  /** Düello sahnesi (olay.han.duello) satırın altında açılır. */
  duello?: Olay["ozet"];
}
export interface OnlineAy { ay: number; yas: number | null; ad: string; satir: OnlineSatir[]; /** Toplanan küçük haber sayısı. */ gizli: number }

const kisiMi = (v: unknown): v is { id: string; ad: string } => typeof v === "object" && v !== null && typeof (v as { id?: unknown }).id === "string" && typeof (v as { ad?: unknown }).ad === "string";
const kisiler = (o: Olay) => Object.values(o.ozet.p).filter(kisiMi);
/** Kendi eylemin deftere üçüncü kişiyle yazılır ("Elif, Hasan ile sohbet etti."); akışta sana seslenir. */
const BEN_METNI: Record<string, string> = {
  "olay.eylem.sohbet": "onl.akis.ben.sohbet", "olay.eylem.yardim": "onl.akis.ben.yardim", "olay.eylem.hediye": "onl.akis.ben.hediye", "olay.eylem.ayakIsi": "onl.akis.ben.ayakIsi", "olay.eylem.mektep": "onl.akis.ben.mektep",
  "olay.eylem.cirakRed": "onl.akis.ben.cirakRed", "olay.ciraklik": "onl.akis.ben.cirak", "olay.ciraklik.oyuncu": "onl.akis.ben.cirak", "olay.ciraklik.kalfa": "onl.akis.ben.kalfa", "olay.yeniSakin": "onl.akis.ben.yeni",
};

function etkiler(e: IzSatiri["etki"], t: Ceviri, metin: string): Etki[] {
  const out: Etki[] = [];
  for (const [k, icon, ad] of ETKI) {
    const v = e[k];
    // Tek oyunculuyla aynı kural: akçe satırda yazıyorsa çipi yinelenmez.
    if (v && !(k === "akce" && new RegExp(`(^|\\D)${Math.abs(v)}(?=[^\\d.,]+(akçe|أقجة|акче))`).test(metin))) out.push({ icon, ad: t(ad), v });
  }
  return out;
}

export interface AkisGirdisi { y: YerlesimDurumu; defter: Olay[]; iz: IzSatiri[]; isaretler: Map<string, Isaret>; acik: ReadonlySet<number>; t: Ceviri; lang: Lang }

export function onlineAkis({ y, defter, iz, isaretler, acik, t, lang }: AkisGirdisi): OnlineAy[] {
  const ben = y.ben, buAy = y.saat.oyunAyi, yer = y.yerlesim.id;
  const olaylar = new Map<number, Olay>();
  for (const o of [...y.donusKarti, ...defter]) olaylar.set(o.sira, o);
  const izli = new Set(iz.filter((x) => x.y === yer && x.olay !== undefined).map((x) => x.olay));
  /** Vâris yeni bir hayattır: devirden önceki aylara onun yaşı yazılmaz. */
  let devirAyi = -Infinity;
  type Ham = { ay: number; sira: number; an: number; onem: number; r: OnlineSatir };
  const ham: Ham[] = [];

  for (const o of olaylar.values()) {
    const k = o.ozet.k, benim = o.kim === ben.id, bana = o.hedef === ben.id, devir = o.sira < 0;
    if (devir || (k === "olay.devir" && (benim || bana))) devirAyi = Math.max(devirAyi, o.ay);
    if (izli.has(o.sira)) continue;
    const kisi = kisiler(o), baska = [o.kim, o.hedef, kisi[0]?.id].find((x): x is string => !!x && x !== ben.id) ?? null;
    const isaret = (o.kim && isaretler.get(o.kim)) || (o.hedef && isaretler.get(o.hedef)) || undefined;
    const ilgili = devir || benim || bana || o.gorunurluk === "ozel" || kisi.some((x) => x.id === ben.id);
    const benKey = benim ? BEN_METNI[k] : undefined;
    const metin = benKey ? applyParams(t(benKey), [kisi.find((x) => x.id !== ben.id)?.ad ?? ""], lang) : ozetYaz(o.ozet, t, lang);
    const ekran = olayYolu(o), yapan = o.kim && o.kim !== ben.id && (bana || isaret) ? kisi.find((x) => x.id === o.kim) : undefined;
    ham.push({ ay: o.ay, sira: devir ? -1 : o.sira, an: 0, onem: o.onem, r: {
      key: "o" + o.sira, sira: o.sira, icon: olayIkonu(o), metin, soz: false, kac: 1, etki: [],
      renk: isaret ? ISARET_RENK[isaret] : ilgili ? C.goldBright : MK.gold,
      buyuk: devir || (ilgili && (yanitBekler(o, ben.id) || o.onem >= 6)), soluk: !ilgili && !isaret, ...(benim ? { benim } : {}),
      ...(ekran ? { yol: ekran } : baska ? { yol: kisiYolu(baska), kisiye: true } : {}),
      ...(yapan ? { yuz: { ...yapan, isaret } } : {}), ...(k === "olay.han.duello" ? { duello: o.ozet } : {}),
    } });
  }
  for (const x of iz) {
    const metin = x.ozet ? ozetYaz(x.ozet, t, lang, x.ad ? { hedef: { ad: x.ad } } : undefined) : applyParams(t(x.k), x.p.map((d) => (typeof d === "object" ? t(d.a) : d)), lang);
    const burada = x.y === yer;
    ham.push({ ay: x.ay, sira: burada ? x.sira : -0.5, an: x.an, onem: 9, r: {
      key: "i" + x.no, sira: burada ? x.sira : -0.5, metin, soz: false, kac: 1, buyuk: false, soluk: false, renk: C.goldBright, etki: etkiler(x.etki, t, metin),
      icon: x.ikon.startsWith("eylem:") ? eylemIkonu(x.ikon.slice(6)) : x.ikon || (x.ozet ? olayIkonu({ ozet: x.ozet, tur: "" }) : "scroll-open"),
      ...(x.yol ? { yol: x.yol } : x.kisi && burada ? { yol: kisiYolu(x.kisi), kisiye: true } : {}),
    } });
  }
  ham.sort((a, b) => a.ay - b.ay || a.sira - b.sira || a.an - b.an);

  const yasi = (ay: number) => ben.yas - (Math.floor((buAy - ben.dogumAyi) / 12) - Math.floor((ay - ben.dogumAyi) / 12));
  const aylar: OnlineAy[] = [];
  const ayAc = (ay: number) => {
    const yas = ay >= devirAyi ? yasi(ay) : -1, son = aylar[aylar.length - 1];
    const oncekiYas = son && son.ay >= devirAyi ? yasi(son.ay) : null;
    aylar.push({ ay, yas: yas >= 0 && yas !== oncekiYas ? yas : null, ad: `${t("cal.month." + (((ay % 12) + 12) % 12 + 1))} ${BASLANGIC_YILI + Math.floor(ay / 12)}`, satir: [], gizli: 0 });
  };
  for (let i = 0; i < ham.length;) {
    const ay = Math.min(ham[i].ay, buAy);
    let j = i;
    while (j < ham.length && Math.min(ham[j].ay, buAy) === ay) j++;
    const grup = ham.slice(i, j), haber = grup.filter((h) => h.r.soluk);
    const kalan = acik.has(ay) || haber.length <= HABER_EN_COK + 1 ? null : // tek haber için "daha" düğmesi açılmaz
      new Set([...haber].sort((a, b) => b.onem - a.onem || b.sira - a.sira).slice(0, HABER_EN_COK));
    ayAc(ay);
    const a = aylar[aylar.length - 1];
    for (const h of grup) {
      if (h.r.soluk && kalan && !kalan.has(h)) { a.gizli++; continue; }
      const son = a.satir[a.satir.length - 1];
      // Art arda aynı satır "×n" olur; çipler toplanır.
      if (son && son.metin === h.r.metin && !son.duello) {
        son.kac++; son.key = h.r.key;
        for (const e of h.r.etki) { const v = son.etki.find((z) => z.icon === e.icon); if (v) v.v += e.v; else son.etki.push({ ...e }); }
      } else a.satir.push(h.r);
    }
    i = j;
  }
  if (aylar[aylar.length - 1]?.ay !== buAy) ayAc(buAy);
  return aylar;
}
