// Hayrat ve meydan sofrası (ekonomi denetimi O1): geç oyunda biriken akçenin karşılığı olan harcamalar. Akçe dünyadan
// çıkar, kimseye geçmez; karşılığı akçe değildir (akçe döngüsü yok). Vergi değildir: isteyen yaptırır, yaptırmayan
// hiçbir şey yitirmez.
//   Hayrat (çeşme, imaret, sokak feneri; üçer kademe): yaptıranın adıyla kalıcıdır, ölünce de durur. Kasabanın ilgili
//   göstergesinin dengesini yükseltir (topluluk-kayit.ts `gostergeDengesi`); yaptırana cömertlik namı ve her ay hayır
//   duası (gönül) getirir.
//   Meydan sofrası: moral hemen yükselir, ay dönümünde bütün kasabalıların gönlü artar; sofrayı kuran nam kazanır.
// Saf fonksiyonlar; uç topluluk-uclar.ts hayratUc (istekNo'lu).

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { halDegistir } from "./hal.ts";
import { olduMu } from "./hanedan.ts";
import { karakterYasi, namEkle } from "./karakter.ts";
import { HAYRATLAR, HAYRAT_DENGE_KADEME, HAYRAT_TURLERI, gostergeDegistir, toplulukAl, type HayratTuru } from "./topluluk-kayit.ts";
import type { Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

/** [PARAMETRE] Kademe bedelleri (akçe): bir türün üç kademesi 620, üç tür 1.860. */
export const HAYRAT_BEDEL: readonly number[] = [80, 180, 360];
export const HAYRAT_YASI = 16;
/** [PARAMETRE] Kademe başına cömertlik namı (aylık nam tavanı ayrıca) ve tür başına aylık gönül. */
export const HAYRAT_NAM = 3;
export const HAYRAT_GONUL = 2;
/** [PARAMETRE] Kasabada tutulan en çok hayrat; dolunca en düşük kademeli, en eski ve sahibi yaşamayan düşer. */
export const HAYRAT_TUTULAN = 90;
/** [PARAMETRE] Meydan sofrası: bedel, kişi aralığı (ay), moral, herkesin gönlü, kuranın namı. Kasabada ayda bir sofra. */
export const SOFRA_BEDEL = 35;
export const SOFRA_ARALIK_AY = 3;
export const SOFRA_MORAL = 3;
export const SOFRA_GONUL = 3;
export const SOFRA_NAM = 2;

function turCoz(ham: unknown): HayratTuru | undefined {
  return HAYRAT_TURLERI.find((x) => x === ham);
}

function yasiyorMu(k: Kasaba, o: string): boolean {
  const c = k.kar.get(o);
  return c ? !olduMu(c) : k.sakin.some((s) => s.o === o);
}

type HayratSonucu = Sonuc<{ yanit: Record<string, unknown>; olaylar: OlayTaslagi[] }>;

/** POST /v1/hayrat {islem: "yaptir", tur} | {islem: "sofra"}. Hata olursa hiçbir şey değişmez. */
export function hayratIslem(k: Kasaba, kar: Karakter, govde: Record<string, unknown>, ay: number): HayratSonucu {
  if (karakterYasi(kar, ay) < HAYRAT_YASI) return hata("yas_kapisi");
  if (govde.islem === "sofra") return sofraKur(k, kar, ay);
  if (govde.islem !== "yaptir") return hata("gecersiz_istek");
  const tur = turCoz(govde.tur);
  if (!tur) return hata("gecersiz_istek");
  const tl = toplulukAl(k);
  const liste = (tl.hy ??= []);
  const eski = liste.find((x) => x.o === kar.o && x.t === tur);
  const bedel = HAYRAT_BEDEL[eski?.k ?? 0];
  if (bedel === undefined) return hata("hayrat_tamam");
  if (kar.pa < bedel) return hata("para_yok");
  if (!eski && liste.length >= HAYRAT_TUTULAN) {
    const aday = liste.filter((x) => !yasiyorMu(k, x.o)).sort((a, b) => a.k - b.k || a.ay - b.ay)[0];
    if (!aday) return hata("hayrat_dolu");
    liste.splice(liste.indexOf(aday), 1);
  }
  kar.pa -= bedel;
  const kayit = eski ?? { o: kar.o, ad: kar.ad, t: tur, k: 0, ay };
  kayit.k += 1;
  kayit.ad = kar.ad;
  if (!eski) liste.push(kayit);
  const nam = namEkle(kar, ay, "comertlik", HAYRAT_NAM);
  return basarili({
    yanit: { islem: "yaptir", tur, kademe: kayit.k, bedel, nam },
    olaylar: [{ t: "hayrat", w: kar.o, h: "", g: "", n: 5, k: "olay.hayrat.yapildi", p: { kisi: { i: kar.o, ad: kar.ad }, hayrat: tur, kademe: kayit.k } }],
  });
}

/** Kişinin bir sonraki sofrayı kurabileceği ay (engel yoksa bugün). */
function sofraAyi(k: Kasaba, o: string, ay: number): number {
  const sf = k.tl?.sf;
  const benim = sf?.k[o];
  return Math.max(ay, benim === undefined ? ay : benim + SOFRA_ARALIK_AY, sf && sf.ay === ay ? ay + 1 : ay);
}

function sofraKur(k: Kasaba, kar: Karakter, ay: number): HayratSonucu {
  if (sofraAyi(k, kar.o, ay) > ay) return hata("sofra_erken");
  if (kar.pa < SOFRA_BEDEL) return hata("para_yok");
  const tl = toplulukAl(k);
  kar.pa -= SOFRA_BEDEL;
  const eski = Object.entries(tl.sf?.k ?? {}).filter(([, a]) => ay - a < SOFRA_ARALIK_AY);
  tl.sf = { ay, o: kar.o, ad: kar.ad, k: { ...Object.fromEntries(eski), [kar.o]: ay } };
  const moral = gostergeDegistir(tl, "moral", SOFRA_MORAL);
  const nam = namEkle(kar, ay, "comertlik", SOFRA_NAM);
  return basarili({
    yanit: { islem: "sofra", bedel: SOFRA_BEDEL, moral, nam },
    olaylar: [{ t: "hayrat", w: kar.o, h: "", g: "", n: 5, k: "olay.hayrat.sofra", p: { kisi: { i: kar.o, ad: kar.ad }, moral } }],
  });
}

/** Ay dönümü: geçen ayın sofrası bütün yaşayan sakinlere, hayratlar yaptıranına gönül getirir. */
export function hayratDonumu(k: Kasaba, ay: number): void {
  const tl = k.tl;
  if (!tl?.sf && !tl?.hy?.length) return;
  const sofra = tl.sf?.ay === ay - 1;
  for (const s of k.sakin) {
    const kar = k.kar.get(s.o);
    if (!kar || olduMu(kar)) continue;
    if (sofra) halDegistir(kar, ay, { gonul: SOFRA_GONUL }, "hal.neden.sofra");
    const n = (tl.hy ?? []).filter((x) => x.o === s.o).length;
    if (n > 0) halDegistir(kar, ay, { gonul: HAYRAT_GONUL * n }, "hal.neden.hayrat");
  }
}

/** GET /v1/topluluk `hayrat` bölümü: türler (benim kademem, sıradaki bedel, etki), kitabeler ve sofra. */
export function hayratGorunumu(k: Kasaba, kar: Karakter, ay: number) {
  const liste = k.tl?.hy ?? [];
  const sf = k.tl?.sf;
  return {
    turler: HAYRAT_TURLERI.map((tur) => {
      const benim = liste.find((x) => x.o === kar.o && x.t === tur)?.k ?? 0;
      return { tur, gosterge: HAYRATLAR[tur], kademe: benim, enCok: HAYRAT_BEDEL.length, bedel: HAYRAT_BEDEL[benim] ?? null };
    }),
    kitabeler: [...liste].sort((a, b) => b.k - a.k || a.ay - b.ay).slice(0, 12).map((x) => ({ ad: x.ad, tur: x.t, kademe: x.k, ay: x.ay })),
    sofra: { bedel: SOFRA_BEDEL, acilisAy: sofraAyi(k, kar.o, ay), son: sf ? { ad: sf.ad, ay: sf.ay } : null },
    kurallar: { yas: HAYRAT_YASI, denge: HAYRAT_DENGE_KADEME, nam: HAYRAT_NAM, gonul: HAYRAT_GONUL, sofraMoral: SOFRA_MORAL, sofraGonul: SOFRA_GONUL, sofraNam: SOFRA_NAM, sofraAralik: SOFRA_ARALIK_AY },
  };
}
