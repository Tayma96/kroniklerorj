// Google ile giriş (Play ENGEL 2'nin istemci kısmı): @react-native-google-signin/google-signin (ücretsiz, Expo uyumlu).
// İstemci kimliği build-time EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (Google Cloud "Web application" istemcisi; sunucu
// GOOGLE_CLIENT_ID listesinde de olmalı). Boşsa ya da yerel modül derlemede yoksa düğme "Yakında" kalır.
// Kimlik belirteci (idToken) sunucuya gider: POST /v1/giris (online-server src/google.ts doğrular).
import { Platform } from "react-native";
import { GOOGLE_WEB_CLIENT_ID } from "./ayar";

type Modul = typeof import("@react-native-google-signin/google-signin");
let modul: Modul | null | undefined;
let kuruldu = false;

function al(): Modul | null {
  if (modul === undefined) {
    try { modul = Platform.OS === "web" ? null : (require("@react-native-google-signin/google-signin") as Modul); } catch { modul = null; }
  }
  return modul;
}

/** Google girişi bu derlemede kullanılabilir mi (kimlik tanımlı ve yerel modül var). */
export function googleAcik(): boolean {
  return GOOGLE_WEB_CLIENT_ID.length > 0 && al() !== null;
}

export type GoogleSonuc = { tur: "tamam"; idToken: string } | { tur: "iptal" } | { tur: "hata" };

/** Google hesap seçicisini açar; idToken döner. */
export async function googleIleGiris(): Promise<GoogleSonuc> {
  const m = al();
  if (!m || !GOOGLE_WEB_CLIENT_ID) return { tur: "hata" };
  try {
    if (!kuruldu) {
      m.GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
      kuruldu = true;
    }
    await m.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await m.GoogleSignin.signIn();
    if (r.type !== "success") return { tur: "iptal" };
    return r.data.idToken ? { tur: "tamam", idToken: r.data.idToken } : { tur: "hata" };
  } catch (e) {
    const kod = (e as { code?: unknown })?.code;
    return kod === m.statusCodes?.SIGN_IN_CANCELLED ? { tur: "iptal" } : { tur: "hata" };
  }
}

/** Çıkışta Google oturumunu da kapatır (bir sonraki girişte hesap seçici yeniden açılır). En iyi çaba. */
export async function googleCikis(): Promise<void> {
  try { await al()?.GoogleSignin.signOut(); } catch { /* yoksay */ }
}
