// Derleme öncesi ortam denetimi (APK/AAB iş akışları). KRONIKLER_OYUN hangi oyunun derlendiğini söyler.
// cevrimici: sunucu adresi yoksa oyuncu hiçbir yere giremez, derleme burada durur. tek: çevrimiçi değişkeni pakete girmemeli.
// Kullanım: node scripts/online-env-kontrol.cjs [--magaza]   (--magaza: sahte oturum ve test girişi de yasak)
const { oyun } = require("./oyun/secici.cjs");
const e = process.env, magaza = process.argv.includes("--magaza"), secili = oyun(e);
const al = (k) => (e[k] || "").trim();
const url = al("EXPO_PUBLIC_ONLINE_SUNUCU_URL"), hatalar = [];
if (secili === "cevrimici") {
  if (!url) hatalar.push("Kronikler Online derleniyor ama EXPO_PUBLIC_ONLINE_SUNUCU_URL boş: oyuncu dünyaya giremez.");
  else if (!/^https:\/\//.test(url)) hatalar.push("EXPO_PUBLIC_ONLINE_SUNUCU_URL https:// ile başlamalı.");
  // Mağazada tek giriş yolu Google'dır (sahte oturum ve test girişi yasak): kimlik yoksa kimse giremez.
  if (magaza && !al("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID")) hatalar.push("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID boş: hiç kimse giriş yapamaz.");
  if (magaza && e.EXPO_PUBLIC_ONLINE_SAHTE_OTURUM === "1") hatalar.push("Mağaza derlemesinde sahte oturum açık olamaz.");
  if (magaza && e.EXPO_PUBLIC_ONLINE_TEST_GIRIS === "1") hatalar.push("Mağaza derlemesinde test girişi açık olamaz.");
} else {
  for (const k of ["EXPO_PUBLIC_ONLINE_SUNUCU_URL", "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID"]) if (al(k)) hatalar.push(`Tek oyunculu derlemede ${k} verilmemeli.`);
}
for (const k of ["EXPO_PUBLIC_ONLINE_MAGAZA_URL", "EXPO_PUBLIC_TEK_MAGAZA_URL"]) if (al(k) && !/^(https|market):\/\//.test(al(k))) hatalar.push(`${k} https:// ya da market:// ile başlamalı.`);
if (magaza && e.KRONIKLER_GELISTIRME === "1") hatalar.push("Mağaza derlemesinde KRONIKLER_GELISTIRME açık olamaz (internet izni kalır).");
for (const h of hatalar) console.log(`::error::${h}`);
if (hatalar.length) process.exit(1);
console.log(secili === "cevrimici" ? `Kronikler Online, sunucu: ${url.replace(/^https:\/\/([^/]+).*$/, "https://$1")}` : "Kronikler (tek oyunculu): çevrimiçi ayar yok.");
