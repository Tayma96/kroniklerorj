// İpucu şeridi (lib/sayfa/ana/rehber.tsx): kalıcı aç/kapa ayarı (varsayılan açık). Görülen ipuçları kayıttadır (GameState.ipucu).
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kronikler_ogretici_v1";
let enabled = true;
const dinleyenler = new Set<() => void>();
const bildir = () => dinleyenler.forEach((f) => f());
/** Ayar değişince (yükleme ya da ayarlar ekranı) ana ekran ipucu şeridi yeniden çizilsin. */
export function subscribeOgretici(f: () => void): () => void { dinleyenler.add(f); return () => { dinleyenler.delete(f); }; }

export async function loadOgreticiSetting(): Promise<boolean> {
  try { const v = await AsyncStorage.getItem(KEY); if (v !== null && enabled !== (v === "1")) { enabled = v === "1"; bildir(); } } catch {}
  return enabled;
}
export function isOgreticiEnabled(): boolean { return enabled; }
export async function setOgreticiEnabled(on: boolean): Promise<void> {
  if (enabled !== on) { enabled = on; bildir(); }
  try { await AsyncStorage.setItem(KEY, on ? "1" : "0"); } catch {}
}
