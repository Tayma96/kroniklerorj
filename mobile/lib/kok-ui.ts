// Geri dönen sonucun kökü (Hissiyat 3): "↺ N yaşındaki kararın: …" satırı. Ana ekran penceresi ve Yaşam Defteri aynı satırı basar.
import { izBaslik, type GameEvent, type GameState } from "./game";
import { applyParams } from "./i18n";
export function kokSatiri(state: GameState, e: GameEvent, t: (k: string) => string): string | undefined {
  const iz = e.kok != null ? (state.hafiza || []).find((x) => x.n === e.kok) : undefined; if (!iz) return undefined;
  const yas = Math.max(0, state.player.age - Math.floor((state.turn - iz.t) / 12)); const b = izBaslik(iz);
  const ad = b && typeof b === "object" && "sfx" in b ? t(b.sfx) : "";
  return ad && ad !== (b as { sfx: string }).sfx ? applyParams(t("kok.satir"), [yas, ad]) : t("kok.genel");
}
