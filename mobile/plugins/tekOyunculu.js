// Tek oyunculu APK'ya yalnız çevrimiçinin kullandığı Expo modülleri (bildirim, güvenli depo, şifreleme) bağlanmaz.
// Hem boyut hem izin için: expo-notifications kendi bildirimiyle POST_NOTIFICATIONS ve açılışta uyanma iznini getirir.
const { withSettingsGradle } = require('@expo/config-plugins');
const { YALNIZ_CEVRIMICI } = require('../scripts/oyun/secici.cjs');
const SATIR = `expoAutolinking.exclude = [${YALNIZ_CEVRIMICI.expo.map((p) => `'${p}'`).join(', ')}]`;

function disaridaBirak(metin) {
  if (metin.includes(SATIR)) return metin;
  if (!metin.includes('expoAutolinking.useExpoModules()')) throw new Error('settings.gradle beklenen biçimde değil: expoAutolinking.useExpoModules() yok');
  return metin.replace('expoAutolinking.useExpoModules()', `${SATIR}\nexpoAutolinking.useExpoModules()`);
}
module.exports = (config) => withSettingsGradle(config, (c) => { c.modResults.contents = disaridaBirak(c.modResults.contents); return c; });
module.exports.disaridaBirak = disaridaBirak;
