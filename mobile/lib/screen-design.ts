import { SAHNE_GORSEL } from "./sahne-tema";
import { SCREEN_DESIGNS } from "./ekran-listesi";
import type { ScreenDesign } from "./ekran-tipi";

export { SCREEN_DESIGNS };
export type { DesignFamily, ScreenDesign } from "./ekran-tipi";
export function screenDesign(path: string): ScreenDesign {
  const route = path.replace(/\/$/, "") || "/";
  // Önce tam yol, sonra değişkenli rota ("/oyun/npc/[id]").
  return SCREEN_DESIGNS.find(d => d.route === route) || SCREEN_DESIGNS.find(d => d.route.includes("[") && route.startsWith(d.route.slice(0, d.route.indexOf("[")))) || SCREEN_DESIGNS[2];
}
/** Sayfanın üst bant resmi; ayar ve yardım sayfalarında yoktur. */
export function screenArt(path: string) { const s = screenDesign(path).scene; return s ? SAHNE_GORSEL[s] : null; }
