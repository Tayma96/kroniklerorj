// Divan dileği: Divan temsilcisinin gerçek işi. Temsilci ayda bir, halkın üç dileğinden birini (arz, moral, asayiş)
// Divan'a taşır; karar ay dönümünde açık puanla verilir ve kayda düşer. Akçe, nam ya da beceri kazandırmaz; etki
// göstergede en çok +3'tür ve aynı dileği üst üste taşımak puan kaybettirir (çiftçilik yolu yok). Saf fonksiyonlar.

import type { HataKodu } from "../tipler.ts";
import { DIVAN_DILEK, GOSTERGE } from "./sabitler.ts";
import type { BolgeDurumu, DilekSonucu, Koltuk, Neden } from "./tipler.ts";

type Hedef = (typeof DIVAN_DILEK.hedefler)[number];
const hedefMi = (x: unknown): x is Hedef => typeof x === "string" && (DIVAN_DILEK.hedefler as readonly string[]).includes(x);

/** Divan'ın kararı ve açık dökümü (ekran, dileği taşımadan önce aynı hesabı gösterir). */
export function dilekPuani(d: BolgeDurumu, k: Koltuk, hedef: Hedef, ay: number): { puan: number; dokum: Neden[]; sonuc: DilekSonucu["sonuc"]; etki: number } {
  const t = DIVAN_DILEK.ihtiyacTavan;
  const ihtiyac = Math.max(-t, Math.min(t, Math.round((GOSTERGE.guclu - d.g[hedef]) / DIVAN_DILEK.ihtiyacBolen)));
  const tekrar = (k.dilekler ?? []).filter((x) => x.hedef === hedef && x.sonuc !== "ret" && ay - x.ay <= DIVAN_DILEK.tekrarAy).length;
  const dokum: Neden[] = [
    { k: "dilek.ihtiyac", d: ihtiyac },
    { k: d.gecikme > 0 ? "dilek.haracGecikme" : "dilek.haracDuzenli", d: d.gecikme > 0 ? DIVAN_DILEK.haracGecikme : DIVAN_DILEK.haracDuzenli },
    { k: "dilek.tekrar", d: tekrar * DIVAN_DILEK.tekrar },
  ].filter((n) => n.d !== 0);
  const puan = dokum.reduce((a, n) => a + n.d, 0);
  const sonuc = puan >= DIVAN_DILEK.kabul ? "kabul" : puan >= DIVAN_DILEK.kismi ? "kismi" : "ret";
  return { puan, dokum, sonuc, etki: DIVAN_DILEK.etki[sonuc] };
}

/** Dileği taşır; ayda bir. */
export function dilekTasi(k: Koltuk, hedef: unknown, ay: number): HataKodu | null {
  if (!hedefMi(hedef)) return "deger_sinir_disi";
  if (k.dilek || k.ayar.dilekAy === ay) return "sinir_asildi";
  k.dilek = { hedef, ay };
  k.ayar.dilekAy = ay;
  return null;
}

/** Ay dönümü: bekleyen dilek karara bağlanır. Etkiyi çağıran uygular. */
export function dilekKarari(d: BolgeDurumu, k: Koltuk, ay: number): (DilekSonucu & { hedef: Hedef }) | null {
  const x = k.dilek;
  if (!x) return null;
  delete k.dilek;
  if (!hedefMi(x.hedef)) return null;
  const r = dilekPuani(d, k, x.hedef, ay);
  const s = { hedef: x.hedef, ay, sonuc: r.sonuc, puan: r.puan, etki: r.etki };
  k.dilekler = [...(k.dilekler ?? []), s].slice(-DIVAN_DILEK.sakla);
  return s;
}

export function dilekGorunumu(d: BolgeDurumu, k: Koltuk) {
  return {
    bekleyen: k.dilek ? { hedef: k.dilek.hedef, kararAyi: d.ay + 1 } : null,
    buAyTasindi: k.ayar.dilekAy === d.ay,
    secenekler: DIVAN_DILEK.hedefler.map((hedef) => ({ hedef, ...dilekPuani(d, k, hedef, d.ay + 1) })),
    sonuclar: k.dilekler ?? [],
  };
}
