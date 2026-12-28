// Oyun durumundan diyar maketinin girdisi (saf; oyun kuralı ya da kayıt değiştirmez).
import { BEYLIKS, PLACES, regionOf, type GameState } from "../game";
import { currentCalendar } from "../calendar";
import { warRegion } from "../war-world";
import type { DiyarDurum } from "./diyar-sahne";

const MEVSIM: Record<string, 0 | 1 | 2 | 3> = { "İlkbahar": 0, "Yaz": 1, "Sonbahar": 2, "Kış": 3 };
const TURLER: Record<string, string> = {}, BOLGE: Record<string, number> = {};
for (const p of PLACES) { TURLER[p.name] = p.kind; BOLGE[p.name] = BEYLIKS.findIndex((b) => b.id === p.region); }
/** Beylik merkezleri, BEYLIKS sırasıyla: adını taşıyan yerleşim; Karahisar'da ova şehri Beyşehir. */
export const MERKEZ = ["Demirhan", "Yenişehir", "Gümüşhisar", "Akşehir", "Beyşehir"] as const;
/** Uzak bakışta adı yazılan öteki şehirler (beylik adıyla aynı adı taşıyan merkez zaten yazılı). */
export const SEHIRLER: readonly string[] = PLACES.filter((p) => p.kind === "şehir" && !["Yenişehir", "Gümüşhisar", "Akşehir"].includes(p.name)).map((p) => p.name);
export const bolgeNo = (ad: string) => BOLGE[ad] ?? -1;

export function mevsimNo(turn: number): 0 | 1 | 2 | 3 { return MEVSIM[currentCalendar(turn).season] ?? 1; }
/** Oyuncunun haritadaki yeri; zindan ya da kendi kurduğu yurt haritada yoksa memleketi, o da yoksa beyliğinin merkezi. */
export function haritaYeri(s: GameState): string {
  const p = s.player; for (const ad of [p.location_name, p.home_name]) if (ad && ad in TURLER) return ad;
  return MERKEZ[Math.max(0, BEYLIKS.findIndex((b) => b.id === regionOf(p.location_name)))];
}
export function diyarDurumu(s: GameState): DiyarDurum {
  const mulk: Record<string, number> = {}; for (const m of s.player.properties || []) if (m.loc && m.loc in TURLER) mulk[m.loc] = (mulk[m.loc] || 0) + 1;
  const c = s.caravan, w = s.realmArmyWar, no = (id: string) => BEYLIKS.findIndex((b) => b.id === id);
  return {
    mevsim: mevsimNo(s.turn), ay: currentCalendar(s.turn).month_no, ev: haritaYeri(s), tonlar: BEYLIKS.map((b) => b.tone), turler: TURLER, bolge: BOLGE, mulk,
    ...(c ? { kervan: { duraklar: c.route ?? [s.player.location_name, c.dest], adim: c.step ?? 0 } } : {}),
    hasar: BEYLIKS.map((b) => warRegion(s.warWorld, b.id).damage / 100),
    cephe: w && !w.winner ? [no(w.attacker), no(w.defender)].filter((i) => i >= 0) : [],
  };
}
