// Tek Sahne modeli: her karar türü (ay kararı, fırsat, yarış, teklif, hesap, tezgâh) aynı kalıba çevrilir; görünüm lib/sayfa/ana/tek-sahne.tsx.
// Motor çağrıları ve kilitler eskisiyle aynıdır; sonuç, uygulanan kaydın öncesi ve sonrası karşılaştırılarak okunur.
import { createElement, type ReactNode } from "react";
import { pendingMonthScene, chooseMonthDilemma, chooseMonthKirilma, chooseMonthMektep, chooseMonthHusumet, chooseMonthKanca, progressMonthOpportunity, resolveMonthOpportunity } from "../../month-scene";
import type { MonthScene } from "../../month-scene-state";
import { sahneYeri, type SahneTema } from "../../sahne-tema";
import { etkiler, ETKI, yonOku, canYazi } from "../../kart3d";
import { applyParams, renderEvt, type EvtParam } from "../../i18n";
import { kirSahneIcerik } from "../../kirilma-ui";
import { rakipKartVerisi } from "../../rakip-ui";
import { kancaGovde } from "../../tehlike-ui";
import { yolEtkiMetni, meslekIkonu } from "../meslek/ortak";
import { professionNameL, traitL, type Lang } from "../../locale-data";
import { kisiIlkAd } from "../../nufus";
import { nufusOf, zarOrani, husumetZar, mektepKartZar, kilicBedeli, kancaSecenekleri, kancaSecilebilir, ustaAdayOzeti, meslekSarti, meslekSermaye, USTA_KAPISI_ERTELEME, worldYears, effEtki, tezgahKart, tezgahHuner, tezgahHunerStat, tezgahSans, tezgahBasari, resolveTezgah, TEZGAH_HUNER, hesapBilgi, hesapKarari, kisiProfil, rakipYarisi, gorus, gorusSebebi, echoWorkBlock, npcTeklifYanit, kapiMetni, hakemIpucu, araciSansi, type Opportunity, type GameState, type GameEvent, type ZarOnizleme } from "../../game";
import { currentCalendar } from "../../calendar";
import type { Choice } from "../../events";
import { MuhurAni } from "../../canli/muhur";
import { sahnedeOkundu } from "./duyuru";
import { ertele, kararOynandi, type Karar, type KararTur } from "./karar-sirasi";

export type SahneEtki = { k: string; icon: string; renk: string; yazi: string; ad: string };
/**
 * Sahnenin içine dışarıdan bir an çizme yuvası (Mühür, Kül Anısı…). TekSahne çizimi sahnenin üstüne tam alan olarak koyar.
 * - `bitti()` bir kez çağrılır: giriş anında metin belirir, onay anında seçim o anda motora işlenir (kayıt gösteriden önce değilse kaybolmaz: çağrılmadan hiçbir şey yazılmaz).
 * - `onayla()` onay anında kararı HEMEN motora işler, an sürer (mühür tam basıldığında): gösterinin kalanında uygulama kapansa da karar kayıttadır. Sonra `bitti()` yalnız anı kaldırır.
 * - `vazgec()` yalnız onay anında: şıklar geri gelir, hiçbir şey işlenmez. Geri tuşu da bunu yapar; giriş anında geri tuşu ve pusula anı atlar.
 * - Giriş anı 4 sn'de kendiliğinden biter. Sade modda ve ekran okuyucuda hiçbir an çizilmez: onay şıkkı tek dokunuşla işlenir.
 */
export type SahneAni = (x: { w: number; h: number; sahneH: number; rtl: boolean; sade: boolean; bitti: () => void; onayla: () => void; vazgec: () => void }) => ReactNode;
export type SahneKisi = { ad: string; yas: number; cins: "erkek" | "kadın"; seed: string; alt?: string };
export type SahneSik = {
  etiket: string; alt?: string; uyari?: string; vaat?: string; ikon?: string; sag?: string; etki?: SahneEtki[]; sans?: number; zar?: ZarOnizleme;
  kapali?: boolean; /** Bu şık seçilince önce bu an oynar (ör. mühür basma). */ onayAni?: SahneAni; ogut?: SahneKisi[]; /** asıl şık değil, geri çekilme: sönük yazılır */ sonuk?: boolean;
};
export type SahneSonuc = { secilen: string; metin: string; etki: { k: string; icon: string; renk: string; v: number; ad: string }[]; iz?: boolean; kok?: string;
  /** Şanslı yol: önce ibre tartar, sonra sonuç yazılır. `sans` görünen yüzde, `iyi` motorun verdiği sonuç. */ sans?: number; iyi?: boolean;
  /** Olay doğurmayan seçim (geç, sonra): sonuç okunmadan sahne kapanır. */ sessiz?: boolean };
export type SahneModel = { /** Metin belirmeden önce oynayan an (ör. kül anısı). */ girisAni?: SahneAni;
  id: string; tur: KararTur; tur2?: string; /** ikilemin adı: yaşayan sahne buradan seçilir */ olay?: string; /** oyuncunun yaşı: sahnede kendi eli buna göre seçilir */ benYas?: number; ay: number; gorsel: SahneTema; baslik?: string; metin: string; notlar?: { metin: string; renk?: "ember" | "sage" | "dim" }[];
  kisi?: SahneKisi; siklar: SahneSik[]; sec: (i: number) => SahneSonuc | null;
  /** Android geri tuşu: "olagan" (kayıp yok, ekranın kendi geri yolu), "yut" (karar zorunlu) ya da vazgeçme işi. */
  geri: "olagan" | "yut" | (() => void);
};
export type Uygula = (fn: (s: GameState) => GameState) => void;
export type Dil = { t: (k: string) => string; tg: (k: string, female: boolean) => string; lang: Lang };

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
  if (!once || !sonra || once === sonra) return null;
  kararOynandi(once);
  const o = sonucOku(once, sonra, secilen, d, anahtar);
  if (o.metin) sahnedeOkundu(once, o.metin);
  return o.metin || o.etki.length ? o : { ...o, sessiz: true };
}
/** Büyük söz mühürle kesinleşir: `soz` kâğıtta yazan, `alt` üstündeki küçük satır. Mühür hanenindir, nesiller aynısını basar. */
const muhurAni = (s: GameState, soz: string, alt?: string): SahneAni => (x) => createElement(MuhurAni, { w: x.w, h: x.h, soz, alt, hane: s.player.surname, onVur: x.onayla, onBitti: x.bitti, onVazgec: x.vazgec });
const MUHURLU: Record<string, number> = { kefil_imzasi: 0, kervan_ortak: 0, yetiskin_ortaklik: 0, orta_dukkan: 0 }; // imza ve ortaklık isteyen ikilemlerin söz veren şıkkı
const sessiz = (secilen: string): SahneSonuc => ({ secilen, metin: "", etki: [], sessiz: true });
export function sikEtkisi(s: GameState, c: Choice, t: (k: string) => string): SahneEtki[] {
  return etkiler(c).sort((a, b) => Number(b.big) - Number(a.big)).map((e) => ({ k: e.k, icon: ETKI[e.k].icon, renk: ETKI[e.k].color, yazi: (e.k === "health" && canYazi(s, c)) || yonOku(e), ad: t(ETKI_AD[e.k]) }));
}
const kisi = (s: GameState, id: string, lang: Lang, alt?: string): SahneKisi | undefined => {
  const k = nufusOf(s).k[id]; return k ? { ad: kisiIlkAd(k, lang), yas: Math.max(1, worldYears(s) - k.dy), cins: k.g, seed: id, alt } : undefined;
};

function ayModeli(s: GameState, m: MonthScene, apply: Uygula, d: Dil): SahneModel | null {
  const { t, tg, lang } = d, p = s.player, kadin = p.gender === "kadın", kok = { id: m.id, tur: "ay" as const, ay: s.turn, geri: "olagan" as const };
  const r = (k: string, prm?: EvtParam[]) => renderEvt(k, "", prm, lang, t, kadin);
  // `iyi`: şanslı şıkkın tutup tutmadığı, motorun yazdığı olay anahtarından okunur (yalnız kayıttaki gerçek; arayüz zar atmaz).
  const ikinci = (is: (x: GameState, i: number) => GameState, siklar: SahneSik[], re: RegExp, iyi?: (k: string, i: number) => boolean) => (i: number) => {
    const c = siklar[i], sans = c?.sans ?? (c?.zar ? Math.round(c.zar.oran * 100) : undefined); let olay = "";
    const o = uygulaVeOku(apply, (x) => { const y = is(x, i); olay = y.history.find((e) => (e.q ?? 0) > (x.hseq ?? 0) && re.test(e.k || ""))?.k || ""; return y; }, c?.etiket ?? "", d, re);
    return o && sans != null && iyi && olay ? { ...o, sans, iyi: iyi(olay, i) } : o;
  };
  if (m.dilemma) {
    const k = m.dilemma, yazi = (key: string, yedek: string) => { const v = tg(key, kadin); return v === key ? yedek : v; };
    const siklar: SahneSik[] = k.choices.map((c, i) => {
      const ogut = (m.danis || []).filter((x) => x.i === i).flatMap((x) => { const o = kisi(s, x.id, lang, t(x.r)); return o ? [o] : []; });
      return { etiket: yazi(`dil.${k.id}.c${i}`, c.label), etki: sikEtkisi(s, c as Choice, t), sans: c.sans, ...(ogut.length ? { ogut } : {}) };
    });
    return { ...kok, tur2: m.kind, olay: k.id, gorsel: sahneYeri(k.id, k.icon), baslik: yazi(`dil.${k.id}.t`, k.title), metin: yazi(`dil.${k.id}.x`, k.text), siklar, sec: ikinci((x, i) => chooseMonthDilemma(x, m.id, i), siklar, /^dil\./, (_k, i) => !k.choices[i].rk) };
  }
  if (m.kir) {
    const ic = kirSahneIcerik(s, m.kir.tip, m.kir.kisi, r); if (!ic) return null;
    const siklar: SahneSik[] = ic.secenekler.map((c, i) => ({ etiket: c.etiket, alt: c.yol, sans: c.sans, ...((m.kir!.tip === "teklif" || m.kir!.tip === "ikinci") && i < 2 ? { onayAni: muhurAni(s, ic.baslik) } : {}) }));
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
    return { ...kok, tur2: "mek", gorsel: id === "kilic" ? "konak_avlu" : "medrese", baslik: t(yol ? "mek.yol.t" : `mek.kart.${id}.t`), metin: t(yol ? "mek.yol.x" : `mek.kart.${id}.x`), siklar, sec: ikinci((x, i) => chooseMonthMektep(x, m.id, i), siklar, /^(sch|mek\.(kart|yol|icazet))\./, (k) => !/\.(lose|al)$/.test(k)) };
  }
  if (m.hus) {
    const { a, b } = m.hus, A = kisi(s, a, lang), B = kisi(s, b, lang);
    const siklar: SahneSik[] = [
      { etiket: applyParams(t("f6.hus.yan"), [A?.ad ?? "?"]), alt: t("f6.hus.yanD"), ...(A ? { ogut: [A] } : {}) }, { etiket: applyParams(t("f6.hus.yan"), [B?.ad ?? "?"]), alt: t("f6.hus.yanD"), ...(B ? { ogut: [B] } : {}) },
      { etiket: t("f6.hus.arabulucu"), alt: t("f6.hus.arabulucuD"), zar: zarOrani(s, husumetZar(s, a, b)) },
    ];
    return { ...kok, tur2: "hus", gorsel: "kasaba", baslik: t("f6.hus.baslik"), metin: applyParams(t("f6.hus.x"), [A?.ad ?? "?", B?.ad ?? "?"]), siklar, sec: ikinci((x, i) => chooseMonthHusumet(x, m.id, i), siklar, /^f6\.hus\./, (k) => k === "f6.hus.baris") };
  }
  if (m.kan) {
    const k = m.kan, baslik = t(`f6b.k.${k.id}.baslik`), yer: Record<string, SahneTema> = { soz: "kasaba", suphe: "kadi_divan", borc: "pazar_yeri", yara: "ev_yoksul", elci: "konak_avlu", muhbir: "mahzen" };
    if (!kancaSecilebilir(s, k)) { // dayanağı ay içinde düştü: tek yol kapatmak, ay kilitli kalmasın
      const siklar: SahneSik[] = [{ etiket: t("f6b.kapat"), sonuk: true }];
      return { ...kok, tur2: "kan", gorsel: yer[k.id], baslik, metin: t("f6b.kapandi"), siklar, sec: ikinci((x) => chooseMonthKanca(x, m.id, 0), siklar, /^f6b\.k\./) };
    }
    const siklar: SahneSik[] = kancaSecenekleri(s, k).map((o) => ({ etiket: t(`f6b.k.${k.id}.s.${o.key}`), alt: o.kapali ? t("f6b.kapali") : renderEvt(`f6b.k.${k.id}.s.${o.key}D`, "", o.p ?? (o.bedel != null ? [o.bedel] : []), lang, t, kadin), kapali: o.kapali, zar: o.zar && !o.kapali ? zarOrani(s, o.zar) : undefined }));
    return { ...kok, tur2: "kan", gorsel: yer[k.id], baslik, metin: r(`f6b.k.${k.id}.x`, kancaGovde(s, k.id, k.h)), siklar, sec: ikinci((x, i) => chooseMonthKanca(x, m.id, i), siklar, /^f6b\.k\./, (k) => !/\.(no|dava)$/.test(k)) };
  }
  if (m.opp) {
    const o = m.opp, yazi = (k: string, yedek: string) => { const v = t(k); return v === k ? yedek : v; }, sans = firsatSansi(s, o);
    const siklar: SahneSik[] = [
      { etiket: t("ana.sahne.ustlen"), alt: t("st." + o.stat), sans, etki: [{ k: "money", icon: ETKI.money.icon, renk: ETKI.money.color, yazi: "+" + o.reward, ad: t("frs.reward") }] },
      { etiket: t("ana.sahne.gec"), sonuk: true },
    ];
    // Teklif kabul edilince zar bir kez atılır ve aynı işlemde kayda yazılır: uygulama tartı sırasında kapansa da ikinci zar ya da ikinci ödül olmaz.
    const oyna = (x: GameState): GameState => {
      const a = progressMonthOpportunity(x, m.id, "play"), b = progressMonthOpportunity(a, m.id, "result", Math.random() * 100 < sans);
      return resolveMonthOpportunity(b, m.id);
    };
    const gec = () => { apply((x) => { kararOynandi(x); return resolveMonthOpportunity(x, m.id, true); }); return sessiz(siklar[1].etiket); };
    return { ...kok, tur2: "firsat", gorsel: sahneYeri(o.key), baslik: yazi(`opp.${o.key}.t`, o.title), metin: yazi(`opp.${o.key}.d`, o.desc), siklar, geri: gec, sec: (i) => {
      if (i !== 0) return gec();
      let iyi = false;
      const r = uygulaVeOku(apply, (x) => { const y = oyna(x); iyi = (y.player.money ?? 0) > (x.player.money ?? 0); return y; }, siklar[0].etiket, d);
      return r && { ...r, sans, iyi };
    } };
  }
  return null;
}
/** Fırsatın şansı: hüner (özellik puanı) her puanda +5, risk en çok −30; %15–90 arası. */
export function firsatSansi(s: GameState, o: Opportunity): number { return Math.max(15, Math.min(90, Math.round(35 + effEtki(s.player, o.stat) * 5 - o.risk * 30))); }

export const TEZGAH_YERI: Record<string, SahneTema> = { "çiftçi": "hasat", demirci: "atolye_demirci", "tüccar": "pazar_yeri", "balıkçı": "nehir", "avcı": "arazi_tapu", marangoz: "is_ambar", "çoban": "arazi_tapu", "fırıncı": "ev_yoksul", asker: "konak_avlu", "müzisyen": "dugun", "şifacı": "ev_yoksul", katip: "yazi_masasi", kuyumcu: "lonca_avlu", "dokumacı": "lonca_avlu", "hancı": "komsu_sofra" };
function tezgahModeli(s: GameState, id: string, apply: Uygula, d: Dil): SahneModel | null {
  const { t, tg } = d, p = s.player, kart = tezgahKart(p); if (!kart) return null;
  const kadin = p.gender === "kadın", huner = tezgahHuner(p, kart), sans = tezgahSans(p, kart);
  const siklar: SahneSik[] = kart.s.filter((_, i) => i < 2 || huner).map((c, i) => ({ etiket: tg(`dil.${kart.id}.c${i}`, kadin), etki: sikEtkisi(s, { delta: c.d } as Choice, t), sans: c.risk ? sans : undefined }));
  return { id, tur: "tezgah", ay: s.turn, gorsel: TEZGAH_YERI[kart.prof] ?? "lonca_avlu", baslik: tg(`dil.${kart.id}.t`, kadin), metin: tg(`dil.${kart.id}.x`, kadin), siklar, geri: "yut",
    notlar: huner ? undefined : [{ metin: applyParams(t("tz.lock"), [t("st." + tezgahHunerStat(p, kart)), TEZGAH_HUNER]) }],
    sec: (i) => { const r = uygulaVeOku(apply, (x) => (x.player.tezgah === kart.id ? resolveTezgah(x, i) : x), siklar[i]?.etiket ?? "", d, /^dil\.tz_/); return r && kart.s[i]?.risk ? { ...r, sans, iyi: tezgahBasari(p, kart, i) } : r; } };
}

function hesapModeli(s: GameState, id: string, apply: Uygula, d: Dil): SahneModel | null {
  const { t, lang } = d, b = hesapBilgi(s), pr = b && kisiProfil(s, b.id, lang); if (!b || !pr) return null;
  const siklar: SahneSik[] = [{ etiket: t("hesap.bagisla"), ikon: "leaf", vaat: t("ana.hesap.bagis") }, { etiket: t("hesap.oldur"), ikon: "skull", uyari: t("ana.hesap.can") }];
  const sec = (i: number) => uygulaVeOku(apply, (x) => (x.hesap ? hesapKarari(x, i === 1) : x), siklar[i]?.etiket ?? "", d);
  return { id, tur: "hesap", ay: s.turn, gorsel: "gurbet_yol", kisi: { ad: pr.npc.name, yas: pr.npc.age, cins: pr.npc.gender, seed: pr.npc.id, alt: `${traitL(pr.npc.trait, lang)} · ${b.yakin ? applyParams(t("hesap.yakin"), [b.yakin]) : t("hesap.yakinYok")}` },
    metin: applyParams(t("hesap.metin"), [pr.npc.name.split(" ")[0]]), siklar, sec, geri: () => { sec(0); } };
}

function yarisModeli(s: GameState, id: string, apply: Uygula, d: Dil): SahneModel | null {
  const { t, lang } = d, v = rakipKartVerisi(s, t, lang, true), o = v?.ozel, r = s.player.rakip; if (!v || !o || !r) return null;
  const siklar: SahneSik[] = v.yollar.map((st, i) => ({ etiket: o.yolAd[i], alt: t("st." + st), sans: Math.round(v.oranlar[i] * 100) }));
  if (o.sonra) siklar.push({ etiket: o.sonra, sonuk: true });
  const sonra = () => { ertele(id); return sessiz(o.sonra ?? ""); };
  return { id, tur: "yaris", ay: s.turn, gorsel: "lonca_avlu", baslik: o.baslik, metin: o.sahne, siklar, geri: sonra, sec: (i) => {
    if (i >= v.yollar.length) return sonra();
    let iyi: boolean | null = null;
    const q = uygulaVeOku(apply, (x) => { const y = rakipYarisi(x, i); iyi = y.basari; return y.state; }, siklar[i].etiket, d);
    return q && iyi != null ? { ...q, sessiz: undefined, metin: iyi ? o.ok[i] : o.no[i], kok: iyi ? o.okAlt : o.noAlt, sans: siklar[i].sans, iyi } : q;
  } };
}

// Kapıdaki insan: kim, ne istiyor, sana bakışı ve en büyük sebebi (döküm motorla aynı).
const TEKLIF_YERI: Record<string, SahneTema> = { dunur: "ev_varlikli", dugun: "dugun", cenaze: "cenaze", hakem: "kadi_divan", mahkeme: "kadi_divan", araci: "kadi_divan", imece: "hasat", tanidik: "lonca_avlu", kefil: "yazi_masasi", miras: "yazi_masasi", helal: "ev_yoksul", canborcu: "gurbet_yol", kirgin: "kasaba", yardim: "ev_yoksul", kardes: "ev_yoksul" };
function teklifModeli(s: GameState, id: string, apply: Uygula, d: Dil): SahneModel | null {
  const { t, lang } = d, p = s.player, kadin = p.gender === "kadın", tk = s.npcTeklif, pr = tk && kisiProfil(s, tk.id, lang); if (!tk || !pr) return null;
  const r = (k: string, prm?: EvtParam[]) => renderEvt(k, "", prm, lang, t, kadin);
  const g = gorus(s, tk.id).toplam, echo = tk.sebep === "sahit_sadaka", engel = echo ? echoWorkBlock(s) : null, km = kapiMetni(s);
  const metin = km ? r(km.k, km.p) : tk.tur === "kardes" || tk.tur === "miras" ? r("npct." + tk.tur + (pr.npc.gender === "kadın" ? ".k" : ""), [pr.npc.name.split(" ")[0], tk.tutar || 0]) // kardeşin isteği: anahtar cinsine göre, adı ilk adıyla
    : r(tk.tur === "dunur" ? "npct.dunur" : "npct.borc" + (tk.sebep ? "." + tk.sebep : ""), tk.tur === "dunur" ? [pr.npc.name] : [pr.npc.name, tk.tutar || 0, tk.ay || 12]);
  const bedelsiz = ["dunur", "kefil", "hakem", "imece", "canborcu", "tanidik", "mahkeme"].includes(tk.tur), yetmez = !!engel || !bedelsiz && p.money < (tk.tutar || 0); // kesede yoksa verilemez (ret her zaman açık)
  const red = echo ? t("echo.decline") : tk.tur === "tanidik" && tk.alt === "haber" ? t("npct.bosver") : tk.tur === "dugun" || tk.tur === "cenaze" || tk.tur === "imece" || (tk.tur === "helal" && tk.alt === "olum") ? t("npct.gitme") : tk.tur === "hakem" ? t("npct.karisma") : tk.tur === "canborcu" ? t("npct.canborcuHelalBtn") : tk.tur === "araci" ? t("npct.araciRedBtn") : tk.tur === "mahkeme" ? t("npct.mahkemeRedBtn") : tk.tur === "kirgin" ? t("f6.npct.kirginRedBtn") : t("npct.red");
  const kabul = echo ? t("echo.accept") : tk.tur === "dugun" ? applyParams(t("npct.dugunBtn"), [tk.tutar || 0]) : tk.tur === "cenaze" ? applyParams(t("npct.cenazeBtn"), [tk.tutar || 0]) : tk.tur === "kefil" ? t("npct.kefilBtn") : tk.tur === "imece" ? t("npct.imeceBtn") : tk.tur === "tanidik" ? t(tk.alt === "haber" ? "npct.tanidikHaberBtn" : tk.alt === "tanistir" ? "npct.tanistirBtn" : "npct.tanidikBtn") : tk.tur === "canborcu" ? t("npct.canborcuAlBtn") : tk.tur === "helal" ? t("npct.helalBtn") : tk.tur === "araci" ? applyParams(t("cb.diyet"), [tk.tutar || 0]) : tk.tur === "mahkeme" ? t("npct.mahkemeBtn") : tk.tur === "kirgin" ? applyParams(t("f6.npct.kirginBtn"), [tk.tutar || 0]) : tk.tur === "yardim" ? applyParams(t("f6.npct.yardimBtn"), [tk.tutar || 0]) : t("npct.kabul");
  const bAdi = tk.tur === "hakem" && tk.ek ? kisiProfil(s, tk.ek, lang)?.npc.name || "" : "", ipucu = hakemIpucu(s), araci = tk.tur === "araci" ? araciSansi(s) : null;
  const notlar: NonNullable<SahneModel["notlar"]> = [...(echo ? [{ metin: t("echo.cost") }] : []), ...(engel ? [{ metin: t("echo.block." + engel), renk: "ember" as const }] : []), ...(ipucu ? [{ metin: r("npct.hakemIpucu", [ipucu]), renk: "sage" as const }] : [])];
  const is: { sik: SahneSik; yap: () => SahneSonuc | null }[] = [];
  const yanit = (e: string, ok: boolean, secim?: 0 | 1) => () => uygulaVeOku(apply, (x) => (x.npcTeklif?.id === tk.id && x.npcTeklif.turn === tk.turn ? npcTeklifYanit(x, ok, secim) : x), e, d);
  if (tk.tur === "hakem") [pr.npc.name, bAdi].forEach((ad, i) => { const e = applyParams(t("npct.hakemYan"), [ad.split(" ")[0]]); is.push({ sik: { etiket: e }, yap: yanit(e, true, i as 0 | 1) }); });
  else is.push({ sik: { etiket: kabul, kapali: yetmez, sans: araci ?? undefined, ...(tk.tur === "dunur" ? { onayAni: muhurAni(s, `${p.name} · ${pr.npc.name.split(" ")[0]}`, t("muhur.nikah")) } : tk.tur === "kefil" ? { onayAni: muhurAni(s, pr.npc.name, t("muhur.kefil")) } : {}) }, yap: yanit(kabul, true) });
  is.push({ sik: { etiket: red, sonuk: tk.tur !== "canborcu" }, yap: yanit(red, false) });
  const park = () => { ertele(id); return sessiz(t("echo.later")); };
  if (echo) is.push({ sik: { etiket: t("echo.later"), sonuk: true }, yap: park });
  return { id, tur: "teklif", tur2: tk.tur, ay: s.turn, gorsel: TEKLIF_YERI[tk.tur] ?? "komsu_sofra",
    kisi: { ad: pr.npc.name, yas: pr.npc.age, cins: pr.npc.gender, seed: pr.npc.id, alt: tk.tur !== "hakem" && !echo ? r("npct.why", [(g > 0 ? "+" : "") + g, gorusSebebi(s, tk.id, g >= 0 ? 1 : -1)]) : undefined },
    metin, notlar: notlar.length ? notlar : undefined, siklar: is.map((x) => x.sik), sec: (i) => is[i]?.yap() ?? null, geri: () => { if (echo) park(); else yanit(red, false)(); } };
}

function modelSec(s: GameState, karar: Karar, apply: Uygula, d: Dil): SahneModel | null {
  const ayM = karar.tur === "ay" ? pendingMonthScene(s) : null;
  const m = karar.tur === "ay" ? ayM && ayModeli(s, ayM, apply, d) : { tezgah: tezgahModeli, hesap: hesapModeli, teklif: teklifModeli, yaris: yarisModeli }[karar.tur](s, karar.key, apply, d);
  return m ? { ...m, benYas: s.player.age } : null;
}
/** Kışın kasaba karlı görünür. */
export function sahneModeli(s: GameState, karar: Karar, apply: Uygula, d: Dil): SahneModel | null {
  const m = modelSec(s, karar, apply, d);
  return m?.gorsel === "kasaba" && currentCalendar(s.turn).season === "Kış" ? { ...m, gorsel: "kasaba_kis" } : m;
}
