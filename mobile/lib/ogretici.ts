// Öğretici (ilk ay b1–b3, 13 yaş b4–b6): kalıcı aç/kapa ayarı (varsayılan açık) ve görüldü işaretleri.
// Ayar kalıbı haptics.ts ile aynıdır; görüldü bilgisi hem cihazda hem kayıtta (GameState.ogretici bit alanı) tutulur.
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "kronikler_ogretici_v1";
export const OGRETICI_GORULDU = ["kronikler_sp_tut", "kronikler_sp_tut13"] as const; // 1: ilk ay, 2: 13 yaş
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
export async function ogreticiGoruldu(bit: 1 | 2): Promise<boolean> {
  try { return (await AsyncStorage.getItem(OGRETICI_GORULDU[bit - 1])) === "1"; } catch { return false; }
}
export function ogreticiIsaretle(bit: 1 | 2): void { AsyncStorage.setItem(OGRETICI_GORULDU[bit - 1], "1").catch(() => {}); }
