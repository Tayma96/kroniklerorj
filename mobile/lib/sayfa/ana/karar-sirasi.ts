// Tek Sahne: ayın kararları hangi sırayla sahneye çıkar? Ayda en çok iki karar akar; fazlası durumda bekler, sonraki aya kalır.
// Kural kayıttan türetilir; yalnız "bu ay kaçı oynandı" ve "şimdi değil" bilgisi oturumda tutulur (uygulama kapanırsa karar geri gelir).
import { useSyncExternalStore } from "react";
import { pendingMonthScene } from "../../month-scene-state";
import { tezgahKart, rakipAktif, type GameState } from "../../game";

export type KararTur = "ay" | "hesap" | "tezgah" | "teklif" | "yaris";
export type Karar = { tur: KararTur; key: string };
export const AYDA_EN_COK = 2;

let ay = "", oynanan = 0, surum = 0;
const ertelenen = new Set<string>();
const dinleyen = new Set<() => void>(), durten = new Set<() => void>();
const duyur = () => { surum++; dinleyen.forEach((f) => f()); };
const ayAnahtari = (s: GameState) => `${s.seed}:${s.player.generation || 1}:${s.turn}`;

/** Bekleyen kararlar, sahneye çıkış sırasıyla. Hesap ertelenemez (bir sonraki ay kendiliğinden kapanır); önceki aydan kalan öne geçer. */
export function bekleyenKararlar(s: GameState): Karar[] {
  const p = s.player; if (p.dead) return [];
  const g = p.generation || 1, m = pendingMonthScene(s), tz = tezgahKart(p), tk = s.npcTeklif, r = rakipAktif(p);
  const sira: (Karar & { bas: number })[] = [];
  if (tz) sira.push({ tur: "tezgah", key: `tezgah:${g}:${tz.id}:${s.turn}`, bas: s.turn });
  if (tk) sira.push({ tur: "teklif", key: `teklif:${g}:${tk.id}:${tk.turn}`, bas: tk.turn });
  // Meydan okumayla başlayan yarış meslek ekranında oynanır; burada yalnız yıllık yarış vakti gelir.
  if (r && r.yaris != null && r.meydan !== r.yaris) sira.push({ tur: "yaris", key: `yaris:${g}:${r.yaris}`, bas: r.yaris });
  sira.sort((a, b) => a.bas - b.bas);
  return [...(m ? [{ tur: "ay" as const, key: m.id }] : []), ...(s.hesap ? [{ tur: "hesap" as const, key: `hesap:${g}:${s.turn}` }] : []), ...sira.map(({ tur, key }) => ({ tur, key }))]
    .filter((k) => !ertelenen.has(k.key));
}
export function siradakiKarar(s: GameState | null | undefined): Karar | null {
  if (!s) return null;
  const k = bekleyenKararlar(s)[0]; if (!k) return null;
  const n = ay === ayAnahtari(s) ? oynanan : 0;
  return n < AYDA_EN_COK || k.tur === "ay" || k.tur === "hesap" ? k : null;
}
export function kararOynandi(s: GameState): void { const a = ayAnahtari(s); if (a !== ay) { ay = a; oynanan = 0; } oynanan++; duyur(); }
/** "Şimdi değil": karar kaybolmaz; gündemden ya da kendi ekranından geri açılır. */
export function ertele(key: string): void { ertelenen.add(key); duyur(); }
export function geriAl(key: string): void { if (ertelenen.delete(key)) { oynanan = Math.min(oynanan, AYDA_EN_COK - 1); duyur(); } }
export const ertelendiMi = (key: string): boolean => ertelenen.has(key);
export function useKararSurumu(): number { return useSyncExternalStore((f) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; }, () => surum, () => surum); }

// Karar beklerken pusulaya basılınca sahne "buradayım" der: şıklar bir kez parlar; sonuç okunuyorsa sıradaki sahneye geçilir.
export function durt(): void { durten.forEach((f) => f()); }
export function durtuDinle(f: () => void): () => void { durten.add(f); return () => { durten.delete(f); }; }

// Sahne açıkken genel katmanlar (kenar gölgesi, değer hapları) çekilir: değer kendi göstergesine uçar, iki kez duyurulmaz.
let sahnede = false; const sahneDinleyen = new Set<() => void>();
export function sahneBildir(acik: boolean): void { if (sahnede !== acik) { sahnede = acik; sahneDinleyen.forEach((f) => f()); } }
export const sahnedeMi = (): boolean => sahnede;
// Ana sayfa önde ve sırada karar var: sahne birazdan açılacak (anlatıcı söze başlamaz).
let gelecek = false;
export function sahneGelecek(v: boolean): void { gelecek = v; }
export const sahneGelecekMi = (): boolean => gelecek;
/** `izle` kapalıyken sahne açılıp kapanınca bileşen yeniden çizilmez. */
export function useSahnede(izle = true): boolean { const al = () => izle && sahnede; return useSyncExternalStore((f) => { sahneDinleyen.add(f); return () => { sahneDinleyen.delete(f); }; }, al, al); }
