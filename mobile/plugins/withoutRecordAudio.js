// Android bildirimi: istenmeyen izinleri kaldırır (ekran-üstü, eski depolama, kamera) ve uygulamayı "oyun" olarak işaretler.
// Ses çalma için gerekenler (MODIFY_AUDIO_SETTINGS) ve INTERNET/VIBRATE bırakılır.
// Mikrofon (RECORD_AUDIO) yalnız çevrimiçi açık derlemede kalır: handa sesli sohbet (react-native-webrtc) ister,
// izin oyuncu masada mikrofonu açınca sorulur, ses kaydedilmez. Çevrimdışı derlemede sesli sohbet hiç yoktur;
// izin blockedPermissions ile engellenir ki kütüphanelerin kendi bildirimlerinden de geri gelmesin.
// Dosya adı geriye uyum için korunur. Kalıcı denetim: scripts/_smoke/yayin-check.cjs
const { withAndroidManifest } = require("@expo/config-plugins");
const MIKROFON = "android.permission.RECORD_AUDIO";
const TEMEL = [
  "android.permission.CAMERA",
  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
];

module.exports = function withoutUnneededPermissions(config) {
  const cevrimici = process.env.EXPO_PUBLIC_ONLINE_GELISTIRME === "1";
  const STRIP = cevrimici ? TEMEL : [...TEMEL, MIKROFON];
  const bare = STRIP.map((p) => p.replace("android.permission.", ""));
  if (config.android && Array.isArray(config.android.permissions)) {
    config.android.permissions = config.android.permissions.filter(
      (p) => !STRIP.includes(p) && !bare.includes(p)
    );
  }
  if (!cevrimici) {
    config.android = config.android || {};
    config.android.blockedPermissions = [...new Set([...(config.android.blockedPermissions || []), MIKROFON])];
  }
  return withAndroidManifest(config, (cfg) => {
    const m = cfg.modResults;
    if (m.manifest && Array.isArray(m.manifest["uses-permission"])) {
      m.manifest["uses-permission"] = m.manifest["uses-permission"].filter(
        (p) => !(p && p.$ && STRIP.includes(p.$["android:name"]) && p.$["tools:node"] !== "remove")
      );
    }
    const uygulama = m.manifest && m.manifest.application && m.manifest.application[0];
    if (uygulama) uygulama.$ = { ...uygulama.$, "android:appCategory": "game" };
    return cfg;
  });
};
