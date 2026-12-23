// Derleme öncesi çevrimiçi ortam denetimi (APK/AAB iş akışları). Çevrimiçi açık seçilip sunucu adresi verilmezse
// istemci profil onayında kilitlenirdi (Koşul/Gizlilik adresi sunucudan türetilir); derleme burada durur.
// Kullanım: node scripts/online-env-kontrol.cjs [--magaza]   (--magaza: sahte oturum ve test girişi de yasak)
const e = process.env, magaza = process.argv.includes("--magaza");
const acik = e.EXPO_PUBLIC_ONLINE_GELISTIRME === "1";
const url = (e.EXPO_PUBLIC_ONLINE_SUNUCU_URL || "").trim();
const hatalar = [];
if (acik && !url) hatalar.push("Çevrimiçi açık (EXPO_PUBLIC_ONLINE_GELISTIRME=1) ama EXPO_PUBLIC_ONLINE_SUNUCU_URL boş: profil onayı kilitlenir.");
if (url && !/^https:\/\//.test(url)) hatalar.push("EXPO_PUBLIC_ONLINE_SUNUCU_URL https:// ile başlamalı.");
// Mağazada tek giriş yolu Google'dır (sahte oturum ve test girişi yasak): kimlik yoksa kimse giremez.
if (magaza && acik && !(e.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || "").trim()) hatalar.push("Mağazada çevrimiçi açık ama EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID boş: hiç kimse giriş yapamaz.");
if (magaza && e.EXPO_PUBLIC_ONLINE_SAHTE_OTURUM === "1") hatalar.push("Mağaza derlemesinde sahte oturum açık olamaz.");
if (magaza && e.EXPO_PUBLIC_ONLINE_TEST_GIRIS === "1") hatalar.push("Mağaza derlemesinde test girişi açık olamaz.");
for (const h of hatalar) console.log(`::error::${h}`);
if (hatalar.length) process.exit(1);
console.log(acik ? `Çevrimiçi açık, sunucu: ${url.replace(/^https:\/\/([^/]+).*$/, "https://$1")}` : "Çevrimiçi kapalı (menüde Yakında).");
