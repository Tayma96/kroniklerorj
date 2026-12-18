// Çevrimiçi Faz 1 ekranlarının kapısı. Uygulamada /online rotaları yalnız ONLINE_GELISTIRME açıkken çalışır;
// kapalıyken "Yakında" ekranı görünür.
//
// Tasarım önizlemesi istisnası: scripts/design-preview.cjs ekranları react-native-web ile tarayıcıda çizer ve
// çizimden önce window.__GAME / window.__PATH koyar. onizlemeMi() yalnız Platform.OS === "web" iken ve bu iki
// küresel varken doğrudur; telefondaki uygulamada Platform.OS hiçbir zaman "web" olmadığından açılamaz.
// Önizleme kapıyı açar ve sahte verili geliştirici oturumuyla başlar (lib/online/onizleme.ts).
import { Platform } from "react-native";
import { ONLINE_GELISTIRME, ONLINE_SAHTE_OTURUM, sunucuAdresi } from "./ayar";

export function onizlemeMi(): boolean {
  if (Platform.OS !== "web") return false;
  const g = globalThis as { __GAME?: unknown; __PATH?: unknown };
  return typeof g.__GAME === "object" && g.__GAME !== null && typeof g.__PATH === "string";
}

/**
 * /online ekranları açık mı (geliştirici bayrağı ya da tasarım önizlemesi). Çizim anında çağrılır.
 * Bayrak açık ama sunucu adresi yoksa (ve sahte oturum da yoksa) çevrimiçi açıkça kapalı sayılır: oyuncu profil
 * ekranına girip kilitli onay kutusunda takılmaz, menüde "Yakında" görür. İş akışları bu durumu derlemede de durdurur.
 */
export function onlineEkranAcik(): boolean {
  if (onizlemeMi()) return true;
  if (!ONLINE_GELISTIRME) return false;
  return !!sunucuAdresi() || (typeof __DEV__ !== "undefined" && __DEV__) || ONLINE_SAHTE_OTURUM;
}

/** Sahte verili geliştirici oturumu sunulabilir mi: __DEV__, açık sahte oturum bayrağı ya da tasarım önizlemesi. */
export function sahteOturumAcik(): boolean {
  if (!onlineEkranAcik()) return false;
  return (typeof __DEV__ !== "undefined" && __DEV__) || ONLINE_SAHTE_OTURUM || onizlemeMi();
}
