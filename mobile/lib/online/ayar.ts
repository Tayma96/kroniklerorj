// Kronikler Online istemci ayarları.

/**
 * Yeni çevrimiçi akışın (/online) geliştirici kapısı. Kapalıyken /online rotaları "Yakında" gösterir; açıkken
 * geliştirici oturumu sahte veriyle sunucusuz denenebilir. Ana menüdeki "beta"/"yakında" etiketi de bu kapıya bakar.
 */
export const ONLINE_GELISTIRME = process.env.EXPO_PUBLIC_ONLINE_GELISTIRME === "1";

/**
 * Sahte verili geliştirici oturumu düğmesi. Rota kapısından (ONLINE_GELISTIRME) ayrıdır: test girişi açık APK'da
 * rotalar açılır ama sahte oturum yalnız bu bayrak (iş akışında online_gelistirme girdisi) ya da __DEV__ ile görünür.
 */
export const ONLINE_SAHTE_OTURUM = process.env.EXPO_PUBLIC_ONLINE_SAHTE_OTURUM === "1";

/** Davet kodlu Google'sız test girişi; yalnız test APK derlemesinde açılır. */
export const ONLINE_TEST_GIRIS = process.env.EXPO_PUBLIC_ONLINE_TEST_GIRIS === "1";

/**
 * online-server Worker adresi (örn. "https://kronikler-online.<hesap>.workers.dev"). Berkay ilk dağıtımdan sonra
 * doldurur. Boşken istemci hiçbir isteği göndermez, "sunucu_yok" hatası döner; arayüz dostça bir not gösterir.
 */
export const ONLINE_SUNUCU_URL = process.env.EXPO_PUBLIC_ONLINE_SUNUCU_URL ?? "";

/** Test girişi davet kodunun uzunluk alt sınırı (sunucu TEST_GIRIS_KODU en az 32 karakter ister). */
export const TEST_KOD_EN_AZ = 32;

/** Tek bir HTTP isteğinin zaman aşımı. */
export const ZAMAN_ASIMI_MS = 10_000;
/** Yeniden denenebilir isteklerde toplam deneme sayısı (ilk istek dahil). */
export const DENEME_SAYISI = 3;

/** Sondaki eğik çizgiyi atar; boşsa undefined. */
export function sunucuAdresi(ham: string = ONLINE_SUNUCU_URL): string | undefined {
  const adres = ham.trim().replace(/\/+$/, "");
  return adres ? adres : undefined;
}

// ---- Play uyumu (docs/yayin/denetim-online.md ENGEL 2–4)

/** Google Sign-In web istemci kimliği (build-time). Boşsa Google düğmesi "Yakında" kalır. */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "";

/** Play paket adı (app.json android.package); "Güncelle" bağlantısı. */
export const PLAY_PAKET = "com.kronikler.app";
export const PLAY_MARKET_URL = `market://details?id=${PLAY_PAKET}`;
export const PLAY_WEB_URL = `https://play.google.com/store/apps/details?id=${PLAY_PAKET}`;

/** Yürürlükteki koşul sürümü (sunucu online-server/src/hesap/onay.ts KOSULLAR_SURUMU ile aynı). */
export const KOSULLAR_SURUMU = 2;

/**
 * Gizlilik Politikası, Kullanım Koşulları ve web hesap silme adresleri. Ayrı bir adres verilmezse (EXPO_PUBLIC_*_URL)
 * çevrimiçi sunucunun kendi sayfaları kullanılır (Worker: /gizlilik, /kosullar, /hesap-sil). İkisi de yoksa boş.
 */
function sayfaAdresi(ozel: string | undefined, yol: string): string {
  const o = (ozel ?? "").trim();
  if (o) return o;
  const taban = sunucuAdresi();
  return taban ? taban + yol : "";
}
export const GIZLILIK_URL = sayfaAdresi(process.env.EXPO_PUBLIC_GIZLILIK_URL, "/gizlilik");
export const KOSULLAR_URL = sayfaAdresi(process.env.EXPO_PUBLIC_KOSULLAR_URL, "/kosullar");
export const HESAP_SIL_URL = sayfaAdresi(process.env.EXPO_PUBLIC_HESAP_SIL_URL, "/hesap-sil");
/**
 * Koşul/gizlilik adresi çözülemedi (sunucu adresi de özel adres de yok): kabul kutusu kilitli kalır. Derleme/açılışta
 * geliştiriciye uyarı yazılır (EXPO_PUBLIC_ONLINE_SUNUCU_URL ya da EXPO_PUBLIC_KOSULLAR_URL/GIZLILIK_URL verilmeli).
 */
export const BELGE_URL_EKSIK = !GIZLILIK_URL || !KOSULLAR_URL;
if (BELGE_URL_EKSIK && typeof console !== "undefined") {
  console.warn("[online] Gizlilik/Kullanım Koşulları adresi yok: EXPO_PUBLIC_ONLINE_SUNUCU_URL ya da EXPO_PUBLIC_KOSULLAR_URL ve EXPO_PUBLIC_GIZLILIK_URL tanımlanmalı; onay kutusu kilitli.");
}
