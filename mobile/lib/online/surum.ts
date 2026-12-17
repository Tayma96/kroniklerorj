// İstemci sürümü: Android versionCode (app.json). Her isteğe `x-istemci-surum` başlığı olarak gider; sunucu
// ISTEMCI_EN_AZ altındaysa 426 `guncelleme_gerekli` döner (online-server/src/index.ts surumEngeli).
import Constants from "expo-constants";

function oku(): number {
  try {
    const v = Constants.expoConfig?.android?.versionCode;
    return typeof v === "number" && Number.isSafeInteger(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export const ISTEMCI_SURUMU = oku();
export const SURUM_BASLIGI = "x-istemci-surum";
export const surumBasligi = (): Record<string, string> => (ISTEMCI_SURUMU > 0 ? { [SURUM_BASLIGI]: String(ISTEMCI_SURUMU) } : {});
