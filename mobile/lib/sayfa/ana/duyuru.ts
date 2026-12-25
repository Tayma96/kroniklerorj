// Ayın duyuruları: büyük an, yaş günü, başarım, ün kademesi. Pencere açmaz; Ayın Hesabı'nda en çok üç tek satırdır, dokununca yerinde açılır.
// Kayıttan türetilir (uygulama kapanıp açılsa da o ayın satırları durur); yalnız başarım ve ün kademesi oturumda tutulur.
import { useSyncExternalStore } from "react";
import { achievementsOf, pencereAni, UN_ETKI, type GameEvent, type GameState, type UnEksen } from "../../game";
import { applyParams, renderEvt } from "../../i18n";
import type { Lang } from "../../locale-data";
import { kokSatiri } from "../../kok-ui";

export type DuyuruEtki = { icon: string; ad: string; v: number };
/** `metin` kapalıyken tek satır görünür; `alt` ancak dokununca açılır. */
export type Duyuru = { key: string; icon: string; metin: string; alt?: string; etki?: DuyuruEtki[]; iyi: boolean; /** mühürlü mektup olarak gelir (ulak.tsx) */ ulak?: boolean };
const EN_COK = 3;
/** Uzaktan gelen söz: yıllar önce ekilen tohumun dönüşü ve cepheden gelen haber. Ayın yalnız ilk satırı mektup olur. */
const ulakla = (e: GameEvent) => e.type === "tohum" || !!e.k?.startsWith("f6.savas.olum");

// ── Oturum kayıtları ──
type Oturum = { ay: string; basarim: { id: string; icon: string }[]; kademe: { eksen: UnEksen; tier: number; dustu: boolean }[] };
let o: Oturum = { ay: "", basarim: [], kademe: [] };
const dinleyen = new Set<() => void>();
const ayi = (s: GameState) => `${s.seed}:${s.player.generation || 1}:${s.turn}`;
const yaz = (s: GameState, y: Partial<Oturum>) => { const a = ayi(s); o = { ...(o.ay === a ? o : { ay: a, basarim: [], kademe: [] }), ...y }; dinleyen.forEach((f) => f()); };
const oku = (s: GameState): Oturum => (o.ay === ayi(s) ? o : { ay: "", basarim: [], kademe: [] });
export function kademeBildir(s: GameState, eksen: UnEksen, tier: number, dustu: boolean): void { yaz(s, { kademe: [...oku(s).kademe.filter((x) => x.eksen !== eksen), { eksen, tier, dustu }] }); }
/** Kayıtta görülmemiş başarımlar: satıra eklenir, kayda yazılacak kimlikler döner. */
export function yeniBasarimlar(s: GameState): string[] {
  const gor = s.ach_gor || [], yeni = achievementsOf(s).filter((x) => x.done && !gor.includes(x.a.id)).map((x) => ({ id: x.a.id, icon: x.a.icon }));
  if (yeni.length) { const var_ = oku(s).basarim; yaz(s, { basarim: [...var_, ...yeni.filter((x) => !var_.some((y) => y.id === x.id))] }); }
  return yeni.map((x) => x.id);
}
/** Sahnede sonucu okunan olay Ayın Hesabı'nda ikinci kez satır olmaz (oturumda; kayıt değişmez). */
let sahnede: { ay: string; metin: string } = { ay: "", metin: "" };
export function sahnedeOkundu(s: GameState, metin: string): void { const a = ayi(s); sahnede = { ay: a, metin: (sahnede.ay === a ? sahnede.metin + "\n" : "") + metin }; }
export function useDuyuruSurumu(): Oturum { return useSyncExternalStore((f) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; }, () => o, () => o); }

const DONUM_IKON: Record<string, string> = { evlilik: "ring", "doğum": "baby", dogum: "baby", taht: "crown", kariyer_terfi: "meslek", terfi: "meslek", hapis: "prisoner", ceza: "prisoner", "savaş": "crossed-swords", savas: "crossed-swords", yerlesim: "castle", "mülk": "house" };
const YIL: readonly ["m" | "r" | "f" | "st" | "sk", string, string][] = [["m", "akce", "char.money"], ["r", "karakter", "soc.reputation.l"], ["f", "crown", "soc.fame.l"], ["st", "fist", "yr.st"], ["sk", "medal", "yr.sk"]];

function donum(s: GameState, e: GameEvent, lang: Lang, t: (k: string) => string, kad: boolean): Duyuru {
  const etki = e.etki ? ([["akce", "char.money", e.etki.money], ["karakter", "soc.reputation.l", e.etki.reputation], ["saglik", "char.health", e.etki.health]] as const).filter((x) => x[2]).map(([icon, ad, v]) => ({ icon, ad: t(ad), v: v! })) : undefined;
  return { key: anAnahtari(e), icon: DONUM_IKON[e.type] ?? "star", metin: renderEvt(e.k, e.text, e.p, lang, t, kad), alt: kokSatiri(s, e, t) || undefined, etki, iyi: true, ulak: ulakla(e) };
}
/** Ayın satırları ve sığmayan büyük anlar. Mektup yer tuttuğu için o ay iki satır olur; sığmayan an Son Gelişmeler'e yazılır, kaybolmaz. */
export function ayinDuyurulari(s: GameState, lang: Lang, t: (k: string) => string, /** Kül Anısı bu ay oynayacak: mektup gelmez */ aniVar = false): { satir: Duyuru[]; sigmayan: Set<string> } {
  const tum = butunDuyurular(s, lang, t).map((d) => (d.ulak && (aniVar || s.ani_gor?.t === s.turn) ? { ...d, ulak: false } : d)), n = tum[0]?.ulak ? EN_COK - 1 : EN_COK;
  return { satir: tum.slice(0, n), sigmayan: new Set(tum.slice(n).map((d) => d.key)) };
}
export const anAnahtari = (e: GameEvent) => `an:${e.q ?? e.k ?? e.text}`;
export const ayDuyurulari = (s: GameState, lang: Lang, t: (k: string) => string): Duyuru[] => ayinDuyurulari(s, lang, t).satir;
function butunDuyurular(s: GameState, lang: Lang, t: (k: string) => string): Duyuru[] {
  const p = s.player; if (p.dead) return [];
  const kad = p.gender === "kadın", ot = oku(s), buAy: GameEvent[] = [];
  for (let i = s.history.length - 1; i >= 0 && s.history[i].day >= s.turn; i--) if (s.history[i].day === s.turn) buAy.push(s.history[i]);
  const once = (e: GameEvent) => Number(e.q != null && e.q === s.ani_gor?.q); // Kül Anısı bu olaya çözüldüyse satırı en üsttedir
  const anlar = buAy.filter(pencereAni).sort((a, b) => once(b) - once(a)).map((e) => donum(s, e, lang, t, kad)).filter((d) => sahnede.ay !== ayi(s) || !sahnede.metin.includes(d.metin)), out: Duyuru[] = anlar.slice(0, 1);
  const yil = buAy.find((e) => e.type === "yıl_dönümü");
  if (yil) {
    // Yaş günü: en çok üç sayı (geçen yıla göre) ve dokununca bir cümle.
    const yk = s.yil_karne?.t === yil.day ? s.yil_karne : undefined;
    const etki = yk?.once ? YIL.map(([k, icon, ad]) => ({ icon, ad: t(ad), v: yk.simdi[k] - yk.once![k] })).filter((x) => x.v).slice(0, 3) : undefined;
    const alt = yk?.kalfa ? applyParams(t(yk.kalfa.para < 0 ? "isl.kalfaOzetEksi" : "isl.kalfaOzet"), [yk.kalfa.n, Math.abs(yk.kalfa.para)], lang) : yk?.gider ? applyParams(t("evj.yearGider"), [yk.gider], lang) : renderEvt(yil.k, yil.text, yil.p, lang, t, kad);
    out.push({ key: `yil:${p.generation || 1}:${yil.day}`, icon: "hourglass", metin: applyParams(t("yr.age"), [p.age]), etki, alt, iyi: true });
  }
  if (ot.basarim.length) out.push({ key: "basarim:" + ot.basarim.map((x) => x.id).join(), icon: ot.basarim[0].icon, metin: applyParams(t("ana.duyuru.basarim"), [ot.basarim.map((x) => t(`ach.${x.id}.l`)).join(lang === "ar" ? "، " : ", ")]), iyi: true });
  for (const k of ot.kademe) out.push({ key: `kademe:${k.eksen}:${k.tier}`, icon: { reputation: "karakter", honor: "medal", fame: "crown", fear: "skull" }[k.eksen], metin: `${t(`soc.${k.eksen}.l`)}: ${t(`soc.${k.eksen}.t${k.tier}`)}`, alt: UN_ETKI[k.eksen].includes(k.tier) ? t(`un.${k.eksen}.${k.tier}`) : t("un.etkisiz"), iyi: !k.dustu });
  return [...out, ...anlar.slice(1).map((d) => ({ ...d, ulak: false }))];
}
