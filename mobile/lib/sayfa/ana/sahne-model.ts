// Tek Sahne modeli: her karar türü (ay kararı, fırsat, yarış, teklif, hesap, tezgâh) aynı kalıba çevrilir; görünüm lib/sayfa/ana/tek-sahne.tsx.
// Motor çağrıları ve kilitler eskisiyle aynıdır; sonuç, uygulanan kaydın öncesi ve sonrası karşılaştırılarak okunur.
import { pendingMonthScene, chooseMonthDilemma, chooseMonthKirilma, chooseMonthMektep, chooseMonthHusumet, chooseMonthKanca } from "../../month-scene";
import type { MonthScene } from "../../month-scene-state";
import { sahneYeri, type SahneTema } from "../../sahne-tema";
import { etkiler, ETKI, yonOku, canYazi } from "../../kart3d";
import { applyParams, renderEvt, type EvtParam } from "../../i18n";
import { kirSahneIcerik } from "../../kirilma-ui";
import { kancaGovde } from "../../tehlike-ui";
import { yolEtkiMetni, meslekIkonu } from "../meslek/ortak";
import { professionNameL, traitL, type Lang } from "../../locale-data";
import { kisiIlkAd } from "../../nufus";
import { nufusOf, zarOrani, husumetZar, mektepKartZar, kilicBedeli, kancaSecenekleri, kancaSecilebilir, ustaAdayOzeti, meslekSarti, meslekSermaye, USTA_KAPISI_ERTELEME, worldYears, type GameState, type GameEvent, type ZarOnizleme } from "../../game";
import type { Choice } from "../../events";
import type { Karar, KararTur } from "./karar-sirasi";

export type SahneEtki = { k: string; icon: string; renk: string; yazi: string; ad: string };
export type SahneKisi = { ad: string; yas: number; cins: "erkek" | "kadın"; seed: string; alt?: string };
export type SahneSik = {
  etiket: string; alt?: string; uyari?: string; vaat?: string; ikon?: string; sag?: string; etki?: SahneEtki[]; sans?: number; zar?: ZarOnizleme;
  kapali?: boolean; ogut?: SahneKisi[]; /** asıl şık değil, geri çekilme: sönük yazılır */ sonuk?: boolean;
};
export type SahneSonuc = { secilen: string; metin: string; etki: { k: string; icon: string; renk: string; v: number; ad: string }[]; iyi?: boolean; iz?: boolean; kok?: string };
export type SahneModel = {
  id: string; tur: KararTur; tur2?: string; ay: number; gorsel: SahneTema; baslik?: string; metin: string; notlar?: { metin: string; renk?: "ember" | "sage" | "dim" }[];
  kisi?: SahneKisi; siklar: SahneSik[]; sec: (i: number) => SahneSonuc | null;
  /** Android geri tuşu: "olagan" (kayıp yok, ekranın kendi geri yolu), "yut" (karar zorunlu) ya da vazgeçme işi. */
  geri: "olagan" | "yut" | (() => void);
};
export type Uygula = (fn: (s: GameState) => GameState) => void;
export type Dil = { t: (k: string) => string; tg: (k: string, kadin?: boolean) => string; lang: Lang };

export const ETKI_AD: Record<string, string> = { money: "char.money", reputation: "soc.reputation.l", honor: "soc.honor.l", fear: "soc.fear.l", fame: "soc.fame.l", health: "char.health", stat_points: "char.attrs" };
const OLCU = ["money", "health", "reputation", "honor", "fame", "fear", "stat_points"] as const;

/** Uygulanan kararın gerçekte ne yaptığı: göstergelerdeki fark ve bu karardan doğan günlük cümlesi. */
export function sonucOku(once: GameState, sonra: GameState, secilen: string, d: Dil, anahtar?: RegExp): SahneSonuc {
  const { t, lang } = d, kadin = sonra.player.gender === "kadın", esik = once.hseq ?? 0;
  const etki = OLCU.flatMap((k) => { const v = Math.round((sonra.player[k] as number) || 0) - Math.round((once.player[k] as number) || 0); return v ? [{ k, icon: ETKI[k].icon, renk: ETKI[k].color, v, ad: t(ETKI_AD[k]) }] : []; });
  const yeni = sonra.history.filter((e) => (e.q ?? 0) > esik);
  const olay: GameEvent | undefined = (anahtar && yeni.find((e) => anahtar.test(e.k || ""))) || yeni[0];
  const tohum = new Set((once.seeds || []).map((x) => x.id));
  return { secilen, metin: olay ? renderEvt(olay.k, olay.text, olay.p, lang, t, kadin) : "", etki, iz: (sonra.seeds || []).some((x) => !tohum.has(x.id)) || undefined };
}
/** Kararı uygular ve sonucunu okur. `apply` eşzamanlıdır; işlem kaydı değiştirmediyse (bayat sahne, çift dokunuş) null döner. */
export function uygulaVeOku(apply: Uygula, is: (s: GameState) => GameState, secilen: string, d: Dil, anahtar?: RegExp): SahneSonuc | null {
  let once: GameState | null = null, sonra: GameState | null = null;
  apply((s) => { once = s; sonra = is(s); return sonra; });
  return once && sonra && once !== sonra ? sonucOku(once, sonra, secilen, d, anahtar) : null;
}
export function sikEtkisi(s: GameState, c: Choice, t: (k: string) => string): SahneEtki[] {
  return etkiler(c).sort((a, b) => Number(b.big) - Number(a.big)).map((e) => ({ k: e.k, icon: ETKI[e.k].icon, renk: ETKI[e.k].color, yazi: (e.k === "health" && canYazi(s, c)) || yonOku(e), ad: t(ETKI_AD[e.k]) }));
}
const kisi = (s: GameState, id: string, lang: Lang, alt?: string): SahneKisi | undefined => {
  const k = nufusOf(s).k[id]; return k ? { ad: kisiIlkAd(k, lang), yas: Math.max(1, worldYears(s) - k.dy), cins: k.g, seed: id, alt } : undefined;
};

function ayModeli(s: GameState, m: MonthScene, apply: Uygula, d: Dil): SahneModel | null {
  const { t, tg, lang } = d, p = s.player, kadin = p.gender === "kadın", kok = { id: m.id, tur: "ay" as const, ay: s.turn, geri: "olagan" as const };
  const r = (k: string, prm?: EvtParam[]) => renderEvt(k, "", prm, lang, t, kadin);
  const ikinci = (is: (x: GameState, i: number) => GameState, siklar: SahneSik[], re: RegExp) => (i: number) => uygulaVeOku(apply, (x) => is(x, i), siklar[i]?.etiket ?? "", d, re);
  if (m.dilemma) {
    const k = m.dilemma, yazi = (key: string, yedek: string) => { const v = tg(key, kadin); return v === key ? yedek : v; };
    const siklar: SahneSik[] = k.choices.map((c, i) => {
      const ogut = (m.danis || []).filter((x) => x.i === i).flatMap((x) => { const o = kisi(s, x.id, lang, t(x.r)); return o ? [o] : []; });
      return { etiket: yazi(`dil.${k.id}.c${i}`, c.label), etki: sikEtkisi(s, c as Choice, t), sans: c.sans, ...(ogut.length ? { ogut } : {}) };
    });
    return { ...kok, tur2: m.kind, gorsel: sahneYeri(k.id, k.icon), baslik: yazi(`dil.${k.id}.t`, k.title), metin: yazi(`dil.${k.id}.x`, k.text), siklar, sec: ikinci((x, i) => chooseMonthDilemma(x, m.id, i), siklar, /^dil\./) };
  }
  if (m.kir) {
    const ic = kirSahneIcerik(s, m.kir.tip, m.kir.kisi, r); if (!ic) return null;
    const siklar = ic.secenekler.map((c) => ({ etiket: c.etiket, alt: c.yol, sans: c.sans }));
    return { ...kok, tur2: "kir", gorsel: m.kir.tip === "alacakli" ? "kadi_divan" : m.kir.tip === "haber" ? "gurbet_yol" : "pazar_yeri", baslik: ic.baslik, metin: ic.metin, siklar, sec: ikinci((x, i) => chooseMonthKirilma(x, m.id, i), siklar, /^evj\.kir\./) };
  }
  if (m.mek?.id === "usta") {
    const kalan = Math.max(0, USTA_KAPISI_ERTELEME - (p.usta_kapisi?.ert || 0) - 1);
    const siklar: SahneSik[] = ustaAdayOzeti(s, lang).map((a) => {
      const ms = meslekSarti(a.aday.prof);
      const eksik = ms && !a.tamam ? [a.eksik.stat && ms.statMin > 0 ? `${t("st." + ms.stat)} ${ms.statMin}` : "", a.eksik.xp && ms.xpMin > 0 ? t("skill." + ms.skill) : "", a.eksik.sermaye && meslekSermaye(s, a.aday.prof) > 0 ? applyParams(t("mes.capital"), [meslekSermaye(s, a.aday.prof)], lang) : ""].filter(Boolean).join(", ") : "";
      return { etiket: professionNameL(a.aday.prof, lang, kadin), ikon: meslekIkonu(a.aday.prof), sag: t("ms.kapi.kaynak." + a.aday.kaynak), alt: a.npc ? applyParams(t("ms.kapi.usta"), [a.npc.name, traitL(a.npc.trait, lang)], lang) : undefined,
        uyari: a.tamam ? undefined : applyParams(t("ms.kapi.eksikNot"), [eksik], lang), vaat: yolEtkiMetni(t, lang, a.aday.prof, 1, s), kapali: !a.npc };
    });
    siklar.push({ etiket: t("ms.kapi.henuz"), alt: applyParams(t("ms.kapi.henuz.d"), [kalan], lang), sonuk: true });
    return { ...kok, tur2: "usta", gorsel: "lonca_avlu", baslik: t("ms.kapi.baslik"), metin: t("ms.kapi.x"), siklar, sec: ikinci((x, i) => chooseMonthMektep(x, m.id, i), siklar, /^ms\.kapi\./) };
  }
  if (m.mek) {
    const id = m.mek.id, yol = id === "yol", zg = yol ? null : mektepKartZar(s, id);
    const siklar: SahneSik[] = yol
      ? [{ etiket: t("mek.yol.cirak"), alt: t("mek.yol.cirak.d") }, { etiket: t("mek.yol.medrese"), alt: t("mek.yol.medrese.d") }]
      : [{ etiket: id === "kilic" ? applyParams(t("mek.kart.kilic.a"), [kilicBedeli(s)]) : t(`mek.kart.${id}.a`), alt: t(`mek.kart.${id}.ad`), zar: zg ? zarOrani(s, zg) : undefined }, { etiket: t(`mek.kart.${id}.b`), alt: t(`mek.kart.${id}.bd`) }];
    return { ...kok, tur2: "mek", gorsel: id === "kilic" ? "konak_avlu" : "medrese", baslik: t(yol ? "mek.yol.t" : `mek.kart.${id}.t`), metin: t(yol ? "mek.yol.x" : `mek.kart.${id}.x`), siklar, sec: ikinci((x, i) => chooseMonthMektep(x, m.id, i), siklar, /^(sch|mek\.(kart|yol|icazet))\./) };
  }
  if (m.hus) {
    const { a, b } = m.hus, A = kisi(s, a, lang), B = kisi(s, b, lang);
    const siklar: SahneSik[] = [
      { etiket: applyParams(t("f6.hus.yan"), [A?.ad ?? "?"]), alt: t("f6.hus.yanD"), ...(A ? { ogut: [A] } : {}) }, { etiket: applyParams(t("f6.hus.yan"), [B?.ad ?? "?"]), alt: t("f6.hus.yanD"), ...(B ? { ogut: [B] } : {}) },
      { etiket: t("f6.hus.arabulucu"), alt: t("f6.hus.arabulucuD"), zar: zarOrani(s, husumetZar(s, a, b)) },
    ];
    return { ...kok, tur2: "hus", gorsel: "mahalle_sokak", baslik: t("f6.hus.baslik"), metin: applyParams(t("f6.hus.x"), [A?.ad ?? "?", B?.ad ?? "?"]), siklar, sec: ikinci((x, i) => chooseMonthHusumet(x, m.id, i), siklar, /^f6\.hus\./) };
  }
  if (m.kan) {
    const k = m.kan, baslik = t(`f6b.k.${k.id}.baslik`), yer: Record<string, SahneTema> = { soz: "mahalle_sokak", suphe: "kadi_divan", borc: "pazar_yeri", yara: "ev_yoksul", elci: "konak_avlu", muhbir: "mahzen" };
    if (!kancaSecilebilir(s, k)) { // dayanağı ay içinde düştü: tek yol kapatmak, ay kilitli kalmasın
      const siklar: SahneSik[] = [{ etiket: t("f6b.kapat"), sonuk: true }];
      return { ...kok, tur2: "kan", gorsel: yer[k.id], baslik, metin: t("f6b.kapandi"), siklar, sec: ikinci((x) => chooseMonthKanca(x, m.id, 0), siklar, /^f6b\.k\./) };
    }
    const siklar: SahneSik[] = kancaSecenekleri(s, k).map((o) => ({ etiket: t(`f6b.k.${k.id}.s.${o.key}`), alt: o.kapali ? t("f6b.kapali") : renderEvt(`f6b.k.${k.id}.s.${o.key}D`, "", o.p ?? (o.bedel != null ? [o.bedel] : []), lang, t, kadin), kapali: o.kapali, zar: o.zar && !o.kapali ? zarOrani(s, o.zar) : undefined }));
    return { ...kok, tur2: "kan", gorsel: yer[k.id], baslik, metin: r(`f6b.k.${k.id}.x`, kancaGovde(s, k.id, k.h)), siklar, sec: ikinci((x, i) => chooseMonthKanca(x, m.id, i), siklar, /^f6b\.k\./) };
  }
  return null;
}

export function sahneModeli(s: GameState, karar: Karar, apply: Uygula, d: Dil): SahneModel | null {
  if (karar.tur === "ay") { const m = pendingMonthScene(s); return m ? ayModeli(s, m, apply, d) : null; }
  return null;
}
