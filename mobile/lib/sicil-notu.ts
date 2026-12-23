// Sabıkanın başka ekranlardaki tek satırlık izi: yalnız sicil varken ve o hesabı gerçekten değiştiriyorsa metin döner.
import { sabikaLeke, SICIL_ETKI, factionById, joinThreshold, type GameState } from "./game";
import { applyParams, yuzdeL } from "./i18n";
import type { Lang } from "./locale-data";

export function sicilNotu(s: GameState, alan: "gelir" | "xp" | "divan" | "vali" | "kredi" | "lonca", t: (k: string) => string, lang: Lang, lonca?: string): string {
  const l = sabikaLeke(s.player, s.turn); if (!l) return "";
  const yz = (x: number) => yuzdeL(Math.round(x * l * 100), lang); let v = "";
  if (alan === "gelir") v = "−" + yz(SICIL_ETKI.gelir); else if (alan === "xp") v = "+" + yz(SICIL_ETKI.xp); else if (alan === "kredi") v = "−" + yz(SICIL_ETKI.kredi);
  else if (alan === "divan") v = "+" + SICIL_ETKI.divan * l; else if (alan === "vali") v = "+" + SICIL_ETKI.vali * l;
  else { const f = lonca ? factionById(lonca) : undefined; if (!f) return ""; const d = joinThreshold(s.player, f, s.turn) - joinThreshold(s.player, f); if (!d) return ""; v = (d > 0 ? "+" : "−") + Math.abs(d); }
  return applyParams(t("suc.sicil.tek"), [v], lang);
}
