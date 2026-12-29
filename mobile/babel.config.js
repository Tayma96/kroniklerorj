const { oyun } = require('./scripts/oyun/secici.cjs');

module.exports = function (api) {
  const o = oyun();
  // Önbellek oyuna ve geliştirme/yayın ayrımına bağlı: metin budaması yalnız çevrimiçi yayın paketinde çalışır.
  const gelistirme = api.caller((c) => !!c?.isDev);
  api.cache.using(() => o);
  const plugins = ['./scripts/babel/yazi-tavani.cjs'];
  if (o === 'cevrimici' && !gelistirme) plugins.push('./scripts/oyun/metin-budama.cjs');
  return { presets: ['babel-preset-expo'], plugins };
};
