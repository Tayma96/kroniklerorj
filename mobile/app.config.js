// app.json ortak tabandır (sürüm, renkler, ortak eklentiler); oyuna özgü ad, paket, simge, izin ve eklentiler burada eklenir.
// Seçici: KRONIKLER_OYUN=tek|cevrimici (yoksa tek). Ayrıntı: scripts/oyun/secici.cjs, YAYIN.md
const { oyun } = require('./scripts/oyun/secici.cjs');

const MIKROFON = 'android.permission.RECORD_AUDIO';
const DEPOLAMA_VE_KAMERA = ['android.permission.CAMERA', 'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE'];

/** Kabloyla/ağdan geliştirme derlemesi: telefon paketi bilgisayardan alır, internet izni kalmak zorundadır. */
const gelistirmeMi = () => process.env.KRONIKLER_GELISTIRME === '1' || process.env.EAS_BUILD_PROFILE?.startsWith('development');

const OYUN = {
  tek: () => ({
    name: 'Kronikler', slug: 'kronikler', scheme: 'kronikler', paket: 'com.kronikler.app',
    // Tek oyunculu ağa çıkmaz: internet, mikrofon ve bildirim izinleri kütüphanelerden de geri gelmesin.
    engelli: [...DEPOLAMA_VE_KAMERA, MIKROFON, 'android.permission.POST_NOTIFICATIONS', 'android.permission.RECEIVE_BOOT_COMPLETED', ...(gelistirmeMi() ? [] : ['android.permission.INTERNET'])],
    simge: null, eklentiler: [['./plugins/tekOyunculu', {}]],
  }),
  cevrimici: () => ({
    name: 'Kronikler Online', slug: 'kronikler-online', scheme: 'kronikleronline', paket: 'com.kronikler.online',
    engelli: DEPOLAMA_VE_KAMERA,
    simge: 'online',
    eklentiler: [
      ['@config-plugins/react-native-webrtc', { microphonePermission: 'Kronikler Online uses the microphone only for voice chat at inn tables; audio is never recorded.' }],
      'expo-secure-store', 'expo-notifications',
    ],
  }),
};

module.exports = ({ config }) => {
  const o = oyun(), s = OYUN[o]();
  const k = s.simge ? `./assets/${s.simge}/` : './assets/';
  // EAS projesi oyuna özgüdür; çevrimiçininki ilk `eas init` sonrası değişkenle verilir (kimlik gizli değildir).
  const { eas, ...ek } = config.extra ?? {};
  const easKimlik = o === 'tek' ? eas?.projectId : process.env.KRONIKLER_ONLINE_EAS_PROJE;
  return {
    ...config,
    name: s.name, slug: s.slug, scheme: s.scheme, icon: `${k}icon.png`,
    ios: { ...config.ios, bundleIdentifier: s.paket },
    android: {
      ...config.android, package: s.paket,
      adaptiveIcon: { ...config.android.adaptiveIcon, foregroundImage: `${k}android-icon-foreground.png`, backgroundImage: `${k}android-icon-background.png`, monochromeImage: `${k}android-icon-monochrome.png` },
      blockedPermissions: s.engelli,
    },
    // withoutRecordAudio en sonda: önceki eklentilerin eklediği kamera ve ekran üstü izinlerini siler.
    plugins: [...config.plugins, ...s.eklentiler, './plugins/withoutRecordAudio'],
    extra: { ...ek, oyun: o, ...(easKimlik ? { eas: { projectId: easKimlik } } : {}) },
  };
};
