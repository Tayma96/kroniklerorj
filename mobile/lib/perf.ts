// Sade mod (animasyonları azalt) — pil dostu. Kalıcı aç/kapa.
// Oyuncu hiç seçmediyse her açılışta cihaza bakılır (kayda yazılmaz): telefonda "animasyonları kaldır" açıksa ya da
// Android 8.1 ve öncesiyse (API ≤ 27, eski/zayıf telefon) sade başlar. Ayarlar'daki seçim kaydedilir ve hep o geçer.
// Açıkken: sürekli dönen dekoratif animasyonlar (hero zoom, ortam parçacıkları, düğme tozu) durur.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AccessibilityInfo, Platform } from "react-native";

const KEY = "kronikler_reducemotion_v1";
let reduced = false;
const listeners = new Set<() => void>();

const ESKI_ANDROID = 27;
let sistemdenSade = false;

const eskiCihaz = () => Platform.OS === "android" && Number(Platform.Version) <= ESKI_ANDROID;
async function sistemHareketsiz(): Promise<boolean> {
  try { return !!(await AccessibilityInfo.isReduceMotionEnabled()); } catch { return false; }
}

export async function loadReduceMotion(): Promise<boolean> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    sistemdenSade = false;
    if (v !== null) reduced = v === "1";
    else if (eskiCihaz()) reduced = true;
    else reduced = sistemdenSade = await sistemHareketsiz();
  } catch {}
  listeners.forEach((l) => { try { l(); } catch {} });
  return reduced;
}
/** Sade mod yalnız telefonun "animasyonları kaldır" ayarından geldiyse müzik ve ortam sesi kapalı başlamaz. */
export function sesKapaliBaslar(): boolean { return reduced && !sistemdenSade; }
export function isReduceMotion(): boolean { return reduced; }
export async function setReduceMotion(on: boolean): Promise<void> {
  reduced = on; sistemdenSade = false;
  try { await AsyncStorage.setItem(KEY, on ? "1" : "0"); } catch {}
  listeners.forEach((l) => { try { l(); } catch {} });
}
// Anlık değişimde animasyonlu bileşenlerin yeniden çizilmesi için abonelik.
export function onReduceMotionChange(fn: () => void): () => void { listeners.add(fn); return () => listeners.delete(fn); }
