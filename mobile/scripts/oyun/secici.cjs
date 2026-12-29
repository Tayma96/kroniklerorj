// Tek depo, iki uygulama. Hangi oyunun derlendiğini yalnız KRONIKLER_OYUN söyler: "tek" (varsayılan) ya da "cevrimici".
// app.config.js, metro.config.js, react-native.config.js, babel eklentisi, önizleme ve denetimler buradan okur.
//
// Dosya seçimi: `x.ts` yanında `x.<oyun>.ts` varsa o oyunun paketine o girer (x.tek.ts / x.cevrimici.ts). Yalın dosya
// tsc'nin ve betiklerin gördüğü ortak hâldir. Rotalar (app/) bu yolla değil, öbür oyunun ekranları kapatılarak ayrılır.
const fs = require('node:fs'), path = require('node:path');
const KOK = path.resolve(__dirname, '../..');
const OYUNLAR = ['tek', 'cevrimici'];

function oyun(env = process.env) {
  const o = (env.KRONIKLER_OYUN || 'tek').trim();
  if (!OYUNLAR.includes(o)) throw new Error(`KRONIKLER_OYUN "${o}" tanınmıyor; "tek" ya da "cevrimici" olmalı.`);
  return o;
}

/** Öbür oyunun ekranları: bu yollar pakete hiç girmez (app/ köküne göre). */
const KAPALI_ROTA = { tek: /^online(\/|$)/, cevrimici: /^(oyun(\/|$)|(meydan|sinematik|yeni-oyun)\.tsx$)/ };
const rotaKapaliMi = (goreli, o = oyun()) => KAPALI_ROTA[o].test(goreli.replace(/\\/g, '/'));
/** Metro blockList: aynı kural, mutlak yol üstünde. */
function rotaYasagi(o = oyun(), kok = KOK) {
  const ka = path.join(kok, 'app').replace(/[/\\^$.*+?()[\]{}|-]/g, '\\$&'), ay = '[/\\\\]';
  return o === 'tek' ? new RegExp(`^${ka}${ay}online${ay}.*`) : new RegExp(`^${ka}${ay}(oyun${ay}.*|(meydan|sinematik|yeni-oyun)\\.tsx)$`);
}

/** `x.ts` → `x.<oyun>.ts` (varsa). */
function dosyaSec(tam, o = oyun()) {
  const e = path.extname(tam);
  if (!/^\.(tsx?|json)$/.test(e) || tam.includes('node_modules')) return tam;
  const aday = `${tam.slice(0, -e.length)}.${o}${e}`;
  return fs.existsSync(aday) ? aday : tam;
}

/** Yerel modüller: yalnız çevrimiçi oyun kullanır; tek oyunculunun APK'sına bağlanmaz. */
const YALNIZ_CEVRIMICI = {
  expo: ['expo-notifications', 'expo-secure-store', 'expo-crypto'],
  reactNative: ['react-native-webrtc', '@react-native-google-signin/google-signin'],
};

module.exports = { KOK, OYUNLAR, oyun, rotaKapaliMi, rotaYasagi, dosyaSec, YALNIZ_CEVRIMICI };
