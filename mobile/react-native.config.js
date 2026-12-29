// React Native kütüphaneleri de oyuna göre bağlanır: tek oyunculuda sesli sohbet ve Google girişi yoktur.
// (Expo modülleri plugins/tekOyunculu.js ile settings.gradle'da dışarıda bırakılır.)
const { oyun, YALNIZ_CEVRIMICI } = require('./scripts/oyun/secici.cjs');
const kapali = oyun() === 'tek' ? YALNIZ_CEVRIMICI.reactNative : [];
module.exports = { dependencies: Object.fromEntries(kapali.map((p) => [p, { platforms: { android: null, ios: null } }])) };
