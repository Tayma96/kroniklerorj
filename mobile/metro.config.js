// İki uygulama tek depodan paketlenir (scripts/oyun/secici.cjs):
//  1) blockList öbür oyunun rotalarını dosya haritasından çıkarır; expo-router'ın require.context'i onları hiç görmez.
//  2) resolveRequest `x.ts` yerine varsa `x.<oyun>.ts` verir.
//  3) cacheVersion oyunu ve budanan metinleri taşır; iki oyunun Metro önbelleği karışmaz.
const { getDefaultConfig } = require('expo/metro-config');
const { oyun, rotaYasagi, dosyaSec } = require('./scripts/oyun/secici.cjs');
const { parmakIzi } = require('./scripts/oyun/metin-budama.cjs');

const o = oyun(), ayar = getDefaultConfig(__dirname), r = ayar.resolver;
ayar.cacheVersion = `${ayar.cacheVersion ?? ''}:${o}:${parmakIzi(o)}`;
r.blockList = [...[r.blockList ?? []].flat(), rotaYasagi(o, __dirname)];
const once = r.resolveRequest;
r.resolveRequest = (baglam, istek, platform) => {
  const s = (once ?? baglam.resolveRequest)(baglam, istek, platform);
  return s?.type === 'sourceFile' ? { ...s, filePath: dosyaSec(s.filePath, o) } : s;
};
module.exports = ayar;
