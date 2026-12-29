// Çevrimiçi ekranların kapısı: sunucu adresi olan derlemede açıktır.
//
// Tasarım önizlemesi istisnası: scripts/design-preview.cjs ekranları react-native-web ile tarayıcıda çizer ve
// çizimden önce window.__GAME / window.__PATH koyar. onizlemeMi() yalnız Platform.OS === "web" iken ve bu iki
// küresel varken doğrudur; telefondaki uygulamada Platform.OS hiçbir zaman "web" olmadığından açılamaz.
// Önizleme kapıyı açar ve sahte verili geliştirici oturumuyla başlar (lib/online/onizleme.ts).
import { Platform } from "react-native";
import { ONLINE_SAHTE_OTURUM, sunucuAdresi } from "./ayar";

export function onizlemeMi(): boolean {
  if (Platform.OS !== "web") return false;
  const g = globalThis as { __GAME?: unknown; __PATH?: unknown };
  return typeof g.__GAME === "object" && g.__GAME !== null && typeof g.__PATH === "string";
}

/**
 * Çevrimiçi ekranlar çizilebilir mi. Sunucu adresi olmayan derlemede (ve geliştirici/önizleme de değilse) oyuncu profil
 * ekranına girip kilitli onay kutusunda takılmaz, "Dünyaya ulaşılamıyor" ekranını görür. İş akışları bu durumu derlemede durdurur.
 */
export function onlineEkranAcik(): boolean {
  return onizlemeMi() || !!sunucuAdresi() || (typeof __DEV__ !== "undefined" && __DEV__) || ONLINE_SAHTE_OTURUM;
}

/** Sahte verili geliştirici oturumu sunulabilir mi: __DEV__, açık sahte oturum bayrağı ya da tasarım önizlemesi. */
export function sahteOturumAcik(): boolean {
  if (!onlineEkranAcik()) return false;
  return (typeof __DEV__ !== "undefined" && __DEV__) || ONLINE_SAHTE_OTURUM || onizlemeMi();
}
