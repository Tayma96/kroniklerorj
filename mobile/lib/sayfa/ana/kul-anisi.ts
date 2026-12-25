// Kül Anısı'nın seçimi: ağır bir karar yıllar sonra döndüğü ay, o günün sahnesi ana sayfada bir kez dumandan geçer.
// Hesaba dokunmaz; tek kaydı `ani_gor` (son oynayan anının olayı ve ayı) ve an başlamadan ÖNCE yazılır: yarıda kapanan an yeniden oynamaz.
import { izBaslik, pencereAni, type GameState } from "../../game";
import { applyParams } from "../../i18n";
import type { Lang } from "../../locale-data";
import { ARCS } from "../../arcs";
import { DILEMMAS } from "../../events";
import { sahneYeri, type SahneTema } from "../../sahne-tema";

export const ANI_ESKI = 24, ANI_ARA = 12, ANI_OKUMA = 3200; // iz en az iki yıllık olmalı · iki anı arasında en az bir yıl · an bitince satırın okunma payı (ms)
/** `olay`: duyuru satırının anahtarı (an çözülünce o satır açılır). */
export type KulAni = { q: number; olay: string; tema: SahneTema; ust: string; ad: string };
// Hikâyenin ikonu yerini söylemiyorsa: gizli sevda düğün evi değildir.
const YER: Record<string, SahneTema> = { gizli_ask: "nehir", yasak_ask: "nehir", gec_sevda: "nehir", define: "gurbet_yol", veba: "ev_yoksul", son_sefer: "gurbet_yol", namus_duello: "tellal_meydan", kan_davasi: "mahalle_sokak", sahte_dervis: "ahi_tekke", panayir_pehlivani: "tellal_meydan" };

export function kulAnisi(s: GameState | null | undefined, lang: Lang, t: (k: string) => string): KulAni | null {
  if (!s || s.player.dead || !s.hafiza?.length) return null;
  const g = s.ani_gor; if (g && Number.isFinite(g.t) && s.turn - g.t < ANI_ARA) return null;
  for (let i = s.history.length - 1; i >= 0 && s.history[i].day >= s.turn; i--) {
    const e = s.history[i]; if (e.day !== s.turn || e.kok == null || e.q == null || !e.landmark || !pencereAni(e)) continue;
    const iz = s.hafiza.find((x) => x.n === e.kok); if (!iz || iz.ata || s.turn - iz.t < ANI_ESKI) continue;
    const b = izBaslik(iz), sfx = b && typeof b === "object" && "sfx" in b ? b.sfx : "", ad = sfx ? t(sfx) : ""; if (!ad || ad === sfx) continue;
    const [tur, id] = iz.k.split(":"), ikon = (tur === "arc" ? ARCS.find((x) => x.id === id)?.icon : DILEMMAS.find((x) => x.id === id)?.icon) ?? "";
    return { q: e.q, olay: `an:${e.q}`, tema: YER[id] ?? (tur === "kir" ? "gurbet_yol" : sahneYeri(id, ikon)), ust: applyParams(t("ani.ust"), [Math.max(0, s.player.age - Math.floor((s.turn - iz.t) / 12))], lang), ad };
  }
  return null;
}
export function aniGoruldu(s: GameState, q: number): GameState { return s.ani_gor?.q === q ? s : { ...s, ani_gor: { q, t: s.turn } }; }
