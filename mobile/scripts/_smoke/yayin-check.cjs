// Yayın hazırlığının kalıcı denetimi: yazı tavanı, geri tuşu, mağaza dosyaları, Android bildirimi, AAB denetleyicisi.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const kok = path.resolve(__dirname, '../..');
const oku = p => fs.readFileSync(path.join(kok, p), 'utf8');
const adim = (ad, is) => { const r = is(); console.log(`yayin-check: ${ad} tamam${r ? ` (${r})` : ''}`); };

adim('yazı tavanı', () => {
  const babel = require('@babel/core'), gez = require('@babel/traverse').default;
  const dosyalar = [];
  const tara = d => { for (const g of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, g.name); if (g.isDirectory()) tara(p); else if (p.endsWith('.tsx')) dosyalar.push(p); } };
  tara(path.join(kok, 'app')); tara(path.join(kok, 'lib'));
  const api = { cache: Object.assign(() => {}, { using() {}, forever() {}, never() {} }), caller: f => f({ isDev: false }) };
  const ayar = require(path.join(kok, 'babel.config.js'))(api);
  assert((ayar.plugins || []).flat().includes('./scripts/babel/yazi-tavani.cjs'), 'yazı tavanı eklentisi babel.config.js içinde değil');
  let yazi = 0;
  for (const dosya of dosyalar) {
    const { ast } = babel.transformFileSync(dosya, { cwd: kok, babelrc: false, configFile: false, code: false, ast: true,
      parserOpts: { plugins: ['typescript', 'jsx'] }, plugins: [path.join(kok, 'scripts/babel/yazi-tavani.cjs')] });
    const baska = new Set(); // svg/skia yazıları kapsam dışı
    for (const n of ast.program.body) if (n.type === 'ImportDeclaration' && n.source.value !== 'react-native') for (const s of n.specifiers) baska.add(s.local.name);
    gez(ast, { JSXOpeningElement(y) {
      const n = y.node.name, ad = n.type === 'JSXMemberExpression' ? `${n.object.name}.${n.property.name}` : n.name;
      if (!['Text', 'TextInput', 'RNText', 'Animated.Text', 'Animated.TextInput', 'AnimatedText', 'AnimatedTextInput'].includes(ad) || (n.type === 'JSXIdentifier' && baska.has(ad))) return;
      assert(y.node.attributes.some(a => a.name?.name === 'maxFontSizeMultiplier'), `${path.relative(kok, dosya)}:${y.node.loc?.start.line} <${ad}> yazı tavanı almıyor`);
      yazi++;
    } });
  }
  assert(yazi > 1000, 'yazı sayısı beklenenden az: denetim körleşmiş');
  // Gerçek yapılandırmayla uçtan uca: ekranın kendi değeri geçer, svg yazısına dokunulmaz.
  const ornek = `import { Text as Y } from "react-native"; import { Text } from "react-native-svg"; export const a = <><Y/><Y maxFontSizeMultiplier={2}/><Text/></>;`;
  const cikti = babel.transformSync(ornek, { cwd: kok, filename: path.join(kok, 'app/ornek.tsx'), configFile: path.join(kok, 'babel.config.js'), caller: { name: 'metro', bundler: 'metro', platform: 'android' } }).code;
  assert.equal((cikti.match(/maxFontSizeMultiplier:\s*1\.25/g) || []).length, 1, 'ekranın kendi tavanı ezildi ya da ek yazılmadı: ' + cikti);
  assert.equal((cikti.match(/maxFontSizeMultiplier:\s*2/g) || []).length, 1);
  return `${dosyalar.length} dosya, ${yazi} yazı`;
});

adim('geri tuşu', () => {
  const { TabRouter } = require(path.join(kok, 'node_modules/expo-router/build/react-navigation/routers/TabRouter.js'));
  const kutu = { exports: {} };
  new Function('module', 'exports', require('esbuild').transformSync(oku('lib/geri-yolu.ts'), { loader: 'ts', format: 'cjs' }).code)(kutu, kutu.exports);
  // router.push sekme yönlendiricisine NAVIGATE diye gelir; sürüm yükseltmesinde değişirse kurallar da değişmeli.
  assert(fs.readFileSync(path.join(kok, 'node_modules/expo-router/build/global-state/getNavigationAction.js'), 'utf8').includes("type === 'PUSH' && navigationState.type !== 'stack'"));
  const cati = oku('app/oyun/_layout.tsx');
  assert(cati.includes('backBehavior="fullHistory" UNSTABLE_router={geriYolu}'), 'oyun çatısı geri yolunu kullanmıyor');
  assert(cati.includes('type: "JUMP_TO"'), 'sekme çubuğu yeni başlangıç eylemi göndermiyor');
  const routeNames = [...cati.matchAll(/<Tabs\.Screen name="([^"]+)"/g)].map(m => m[1]), o = { routeNames, routeParamList: {}, routeGetIdList: {} };
  const asil = TabRouter({ backBehavior: 'fullHistory' }), r = { ...asil, ...kutu.exports.geriYolu(asil) };
  let s; const basla = () => { s = r.getInitialState(o); };
  const git = (name, params, type = 'NAVIGATE') => { s = r.getStateForAction(s, { type, payload: { name, params } }, o); };
  const geri = () => { const n = r.getStateForAction(s, { type: 'GO_BACK' }, o); if (!n) return 'ÇIKIŞ'; s = n; const x = s.routes[s.index]; return x.name + (x.params?.id || x.params?.name ? ':' + (x.params.id || x.params.name) : ''); };
  const yol = (...beklenen) => beklenen.forEach(b => assert.equal(geri(), b));
  basla(); yol('ÇIKIŞ');
  git('iliskiler', undefined, 'JUMP_TO'); git('npc/[id]', { id: 'a' }); yol('iliskiler', 'index', 'ÇIKIŞ');
  git('npc/[id]', { id: 'a' }); git('npc/[id]', { id: 'b' }); git('npc/[id]', { id: 'c' }); git('npc/[id]', { id: 'c' }); yol('npc/[id]:b', 'npc/[id]:a', 'index', 'ÇIKIŞ');
  git('harita'); git('diyar/[name]', { name: 'Bursa' }); git('pazar'); yol('diyar/[name]:Bursa', 'harita', 'index');
  git('mektep'); git('karakter'); yol('mektep', 'index'); // ekran içinden sekmeye geçiş de geldiği yere döner
  for (const n of ['karakter', 'iliskiler', 'menu', 'karakter', 'menu']) git(n, undefined, 'JUMP_TO'); git('ayarlar'); git('sss'); yol('ayarlar', 'menu', 'index', 'ÇIKIŞ');
  for (let ay = 0; ay < 30; ay++) { git('sehir'); git('pazar'); git('index'); } yol('ÇIKIŞ'); // Ayı İlerlet geçmişi biriktirmez
  git('nesil'); git('index', undefined, 'REPLACE'); yol('ÇIKIŞ'); // vârisle devam / yeni ocak: kapanmış hayatın ekranına dönülmez
  git('roman'); git('ocak'); git('index', undefined, 'REPLACE'); yol('ÇIKIŞ');
  for (let k = 0; k < 200; k++) git('npc/[id]', { id: 'k' + k }); git('sehir'); assert(s.history.length <= 201); git('pazar'); assert(s.history.length <= 41); assert.equal(s.history[0].key, s.routes[0].key);
  return `${routeNames.length} ekran`;
});

adim('çevrimiçi geri tuşu', () => {
  const { StackRouter } = require(path.join(kok, 'node_modules/expo-router/build/react-navigation/routers/StackRouter.js'));
  const kutu = { exports: {} };
  new Function('module', 'exports', 'require', require('esbuild').transformSync(oku('lib/online/gezinme.ts'), { loader: 'ts', format: 'cjs' }).code)(kutu, kutu.exports, () => ({}));
  const { kokEylemi, geriYasamaMi } = kutu.exports;
  const routeNames = fs.readdirSync(path.join(kok, 'app/online'), { recursive: true }).filter(f => f.endsWith('.tsx') && f !== '_layout.tsx').map(f => f.replace(/\\/g, '/').slice(0, -4));
  const o = { routeNames, routeParamList: {}, routeGetIdList: {} }, r = StackRouter({ initialRouteName: 'index' });
  let s = r.getInitialState(o);
  const yap = a => { const n = r.getStateForAction(s, a, o); assert(n, 'eylem işlenmedi: ' + JSON.stringify(a)); s = n.stale === false ? n : r.getRehydratedState(n, o); };
  const it = (name, params) => yap({ type: 'PUSH', payload: { name, params } }), sekme = (ad, p) => yap(kokEylemi(ad, p));
  // AltMenu'lü ekranda önce bizim dinleyici, sonra yığının kendi geri adımı.
  const geri = () => { if (geriYasamaMi(s)) sekme('yasam'); else { const n = r.getStateForAction(s, { type: 'GO_BACK' }, o); if (!n) return 'ÇIKIŞ'; s = n; } return s.routes[s.index].name; };
  const yol = (...b) => b.forEach(x => assert.equal(geri(), x));
  it('profil'); it('yerlesim'); sekme('varis', { ilk: '1' }); assert.equal(s.routes[0].params.ilk, '1'); assert.equal(s.routes.length, 1); sekme('yasam'); yol('ÇIKIŞ'); // profil kurmaya dönülmez
  it('donus'); sekme('yasam'); yol('ÇIKIŞ');
  for (const a of ['sokak', 'isim', 'sokak', 'cevrem', 'karakter', 'sokak']) sekme(a); assert.equal(s.routes.length, 1); it('carsi'); it('kisi/[id]', { id: 'a' }); it('kisi/[id]', { id: 'b' }); yol('kisi/[id]', 'carsi', 'sokak', 'yasam', 'ÇIKIŞ');
  it('goc'); sekme('yasam'); yol('ÇIKIŞ');
  const kaynak = []; const tara = d => { for (const g of fs.readdirSync(path.join(kok, d), { withFileTypes: true })) { const p = `${d}/${g.name}`; if (g.isDirectory()) tara(p); else if (/\.tsx?$/.test(p)) kaynak.push(p); } }; tara('app/online'); tara('lib/online');
  for (const p of kaynak) for (const m of oku(p).matchAll(/router\.replace\("\/online\/(yasam|sokak|isim|cevrem|karakter|varis\?ilk=1)"\)/g)) assert(p === 'app/online/kisi/[id].tsx' && m[1] === 'karakter', `${p}: ${m[0]} eski ekranları yığında bırakır (useKokeGit)`);
  return `${routeNames.length} ekran`;
});

adim('pencerelerde geri', () => {
  // Geri tuşu istisnasız her pencereyi kapatır; sinematikte "Atla"dır.
  const zorunlu = {}; let n = 0;
  const tara = d => { for (const g of fs.readdirSync(path.join(kok, d), { withFileTypes: true })) { const p = `${d}/${g.name}`; if (g.isDirectory()) { tara(p); continue; } if (!p.endsWith('.tsx')) continue;
    const s = oku(p), acik = (s.match(/<Modal\s/g) || []).length; if (!acik) continue; n += acik;
    assert.equal((s.match(/onRequestClose=/g) || []).length, acik, `${p}: geri tuşu bağlanmamış pencere`);
    assert.equal((s.match(/onRequestClose=\{\(\) => (\{\}|undefined)\}/g) || []).length, zorunlu[p] || 0, `${p}: geri tuşu etkisiz pencere`); } };
  tara('app'); tara('lib'); assert(n >= 8, 'pencere denetimi körleşmiş');
  assert(oku('lib/sinematik/oynatici.tsx').includes('"hardwareBackPress"'), 'sinematikte geri tuşu altındaki ekranı kapatıyor');
  return `${n} pencere`;
});

adim('süs animasyonları', () => {
  // Sekmeler ekranı kaldırmaz: sonsuz dönen her süs odağı ve sade modu izlemeli.
  const serbest = new Set(['lib/acilis.tsx', 'lib/sinematik/oynatici.tsx']); // açılış perdesi ve tam ekran sinematik kendiliğinden kapanır
  let n = 0;
  const tara = d => { for (const g of fs.readdirSync(path.join(kok, d), { withFileTypes: true })) { const p = `${d}/${g.name}`; if (g.isDirectory()) { tara(p); continue; } if (!p.endsWith('.tsx')) continue;
    const src = oku(p); if (!/withRepeat\([\s\S]*?, -1, (true|false)\)/.test(src) || serbest.has(p)) continue; n++;
    assert(/useCanli\(\)|useIsFocused\(\)/.test(src), `${p}: sonsuz animasyon odak dışında da dönüyor (lib/use-canli.ts)`); assert(src.includes('cancelAnimation('), `${p}: animasyon iptal edilmiyor`); } };
  tara('app'); tara('lib'); assert(n >= 9, 'animasyon denetimi körleşmiş');
  assert(/if \(bitti\) dur\(\)/.test(oku('lib/acilis.tsx')), 'açılış közü perde kalktıktan sonra da dönüyor');
  // Ekrandaki sayaçlar da örtülünce durur. Masa oyununun sabır denetimi ve sinematiğin daktilosu kendi koşuluyla kapanır.
  const sayac = new Set(['lib/online/masa-oyun-ui.tsx', 'lib/sinematik/oynatici.tsx']);
  const tara2 = d => { for (const g of fs.readdirSync(path.join(kok, d), { withFileTypes: true })) { const p = `${d}/${g.name}`; if (g.isDirectory()) { tara2(p); continue; } if (!p.endsWith('.tsx') || sayac.has(p)) continue;
    const src = oku(p); assert(!src.includes('setInterval(') || /useIsFocused\(\)/.test(src), `${p}: sayaç örtülü ekranda da çalışıyor (lib/use-simdi.ts)`); } };
  tara2('app'); tara2('lib');
  return `${n} dosya`;
});

adim('mağaza simgesi', () => {
  const ikon = ['store/icon-512.png', 'store/icon-online-512.png'].map(f => fs.readFileSync(path.join(kok, f)));
  for (const b of ikon) {
    assert.equal(b.readUInt32BE(16), 512); assert.equal(b.readUInt32BE(20), 512);
    assert.equal(b[24], 8); assert.equal(b[25], 6, 'simge 32 bit (RGBA) PNG olmalı');
    assert(b.length <= 1048576, 'simge 1 MB sınırını aşıyor');
  }
  assert(!ikon[0].equals(ikon[1]), 'iki oyunun simgesi aynı');
});

adim('mağaza metinleri', () => {
  const diller = ['tr', 'en', 'es', 'pt', 'ar', 'ru'], cevrimici = { tr: /çevrimiçi|sesli sohbet/i, en: /online|voice chat/i, es: /en línea|chat de voz/i, pt: /online|chat de voz/i, ar: /عبر الإنترنت|صوتية/, ru: /онлайн|голосов/i };
  for (const klasor of ['store/listing/cevrimici', 'store/listing/tek']) for (const d of diller) {
    const m = oku(`${klasor}/${d}.md`), b = m.split(/^## .*\n/m).slice(1).map(x => [...x.trim()].length), yer = `${klasor}/${d}.md`;
    assert.equal(b.length, 3, yer); assert(b[0] <= 30 && b[1] <= 80 && b[2] <= 4000, `${yer}: Play karakter sınırı aşıldı ${b}`);
    assert(m.includes(`Sayım: ad ${b[0]}/30 · kısa ${b[1]}/80 · tam ${b[2]}/4000 karakter.`), `${yer}: sayım satırı eski (${b})`);
    assert(!/\b30 ?TL|₺|\$ ?1\b|1 ?(USD|dolar)/i.test(m), `${yer}: açıklamada fiyat yazılmaz`);
    if (klasor.endsWith('tek')) assert(!cevrimici[d].test(m), `${yer}: tek oyunculu sayfa çevrimiçi özellik vaat ediyor`);
    else assert(!/internetsiz oyna|playable offline|sin conexión|jogue offline|офлайн/i.test(m) && /13/.test(m), `${yer}: "13 yaş ve üstü" notu yok`);
  }
  // Uygulama yaş sormaz, sesli sohbet herkese açıktır: hiçbir yayın belgesi aksini söylememeli.
  const beyan = fs.readFileSync(path.join(kok, '../docs/yayin/play-konsol-cevaplari.md'), 'utf8');
  assert(!/yaş beyanı vardır|sesli sohbet yalnız 18|18 yaş altına kapalı/i.test(beyan));
});

// İki oyunun gerçek yapılandırması ayrı süreçte okunur (config eklentileri süreçte önbelleklenir).
const yapilandir = (oyun, ek = {}) => JSON.parse(require('node:child_process').execFileSync(process.execPath, ['node_modules/expo/bin/cli', 'config', '--type', 'introspect', '--json'],
  { cwd: kok, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26, env: { ...process.env, EXPO_OFFLINE: '1', KRONIKLER_GELISTIRME: '', EAS_BUILD_PROFILE: '', KRONIKLER_OYUN: oyun, ...ek } }));
const izinler = c => { const m = c._internal.modResults.android.manifest.manifest, ad = x => x.$['android:name'].split('.').pop();
  return { var: (m['uses-permission'] || []).filter(x => x.$['tools:node'] !== 'remove').map(ad), yok: (m['uses-permission'] || []).filter(x => x.$['tools:node'] === 'remove').map(ad) }; };

adim('iki uygulamanın kimliği ve izinleri', () => {
  const t = yapilandir('tek'), o = yapilandir('cevrimici'), g = yapilandir('tek', { KRONIKLER_GELISTIRME: '1' });
  assert.deepEqual([t.android.package, t.scheme, t.name], ['com.kronikler.app', 'kronikler', 'Kronikler']);
  assert.deepEqual([o.android.package, o.scheme, o.name], ['com.kronikler.online', 'kronikleronline', 'Kronikler Online']);
  assert.equal(yapilandir('').android.package, 'com.kronikler.app', 'seçici verilmeyince tek oyunculu derlenmeli');
  assert.equal(t.version, o.version); assert.notEqual(t.icon, o.icon);
  const it = izinler(t), io = izinler(o);
  for (const y of ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'POST_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE']) assert(it.yok.includes(y) && !it.var.includes(y), `tek oyunculuda ${y} kaldırılmıyor`);
  for (const y of ['INTERNET', 'RECORD_AUDIO']) assert(io.var.includes(y) && !io.yok.includes(y), `çevrimiçide ${y} yok`);
  assert(io.yok.includes('CAMERA')); assert(izinler(g).var.includes('INTERNET'), 'geliştirme derlemesi Metro\'ya bağlanamaz');
  for (const f of [t.icon, t.android.adaptiveIcon.foregroundImage, o.icon, ...['foregroundImage', 'backgroundImage', 'monochromeImage'].map(k => o.android.adaptiveIcon[k])]) assert(fs.existsSync(path.join(kok, f)), `${f} yok`);
  assert(oku('lib/online/ayar.ts').includes(`PLAY_PAKET = "${o.android.package}"`), 'güncelleme düğmesi yanlış mağaza sayfasını açıyor');
  return `tek: ${it.var.join(', ')} · çevrimiçi: ${io.var.join(', ')}`;
});

adim('öbür oyunun kodu sızmıyor', () => {
  const { graf, rotalar } = require(path.join(kok, 'scripts/oyun/graf.cjs')), { YALNIZ_CEVRIMICI } = require(path.join(kok, 'scripts/oyun/secici.cjs'));
  const g = Object.fromEntries(['tek', 'cevrimici'].map(o => { const x = graf(o), k = f => path.relative(kok, f).replace(/\\/g, '/'); return [o, { kod: [...x.kod].map(k), varlik: [...x.varlik].map(k), paket: [...x.paket] }]; }));
  const yok = (oyun, liste, re, ne) => { const s = liste.filter(f => re.test(f)); assert(!s.length, `${oyun} pakete ${ne} giriyor: ${s.slice(0, 5).join(', ')}`); };
  yok('tek oyunculu', g.tek.kod.filter(f => f !== 'lib/i18n-sayfa-online.tek.ts'), /online|\.cevrimici\.|ses-masa/i, 'çevrimiçi kod');
  yok('tek oyunculu', g.tek.varlik, /assets\/online\/|armagan|han_sofra/, 'çevrimiçi görsel');
  yok('tek oyunculu', g.tek.paket, new RegExp([...YALNIZ_CEVRIMICI.expo, ...YALNIZ_CEVRIMICI.reactNative].join('|')), 'çevrimiçi yerel modül');
  yok('çevrimiçi', g.cevrimici.kod, /^app\/(oyun|meydan|yeni-oyun|sinematik)|^lib\/(game|store|events|month-scene|meydan|faq|giris|kabuk|ses-yonetmen|ekran-tek)\.tsx?$|^lib\/(uc|kart|meydan)\/|\.tek\./, 'tek oyunculu kod');
  yok('çevrimiçi', g.cevrimici.varlik, /assets\/ses\/(anlar|npc)\//, 'tek oyunculu ses');
  // Ağ: tek oyunculunun internet izni yok; kodunda çağrı da olmamalı.
  for (const f of g.tek.kod.filter(f => /\.tsx?$/.test(f))) assert(!/\bfetch\(|new (WebSocket|XMLHttpRequest|EventSource)\b/.test(oku(f)), `${f}: tek oyunculuda ağ çağrısı`);
  // Ölü bağlantı: her sabit rota kendi oyununda var olmalı.
  const metro = o => rotalar(o).map(f => path.relative(path.join(kok, 'app'), f).replace(/\\/g, '/').replace(/\.tsx$/, '')).filter(f => !/_layout$/.test(f)).map(f => ('/' + f).replace(/\/index$/, '') || '/');
  let bag = 0;
  for (const o of ['tek', 'cevrimici']) { const r = metro(o); assert(r.includes('/'), `${o}: kök ekran yok`);
    for (const f of g[o].kod.filter(f => /\.tsx?$/.test(f) && !/i18n/.test(f))) for (const m of oku(f).matchAll(/["'`](\/(?:oyun|online|meydan|yeni-oyun|sinematik)(?:\/[\w-]+)*)(?=["'`?])/g)) {
      bag++; assert(r.some(x => new RegExp('^' + x.replace(/\[[^\]]+\]/g, '[^/]+') + '$').test(m[1])), `${o}: ${f} olmayan ekrana gidiyor: ${m[1]}`); } }
  return `tek ${g.tek.kod.length} kod/${g.tek.varlik.length} varlık · çevrimiçi ${g.cevrimici.kod.length}/${g.cevrimici.varlik.length} · ${bag} bağlantı`;
});

adim('Android bildirimi', () => {
  const eklenti = require(path.join(kok, 'plugins/withoutRecordAudio.js'));
  assert(oku('plugins/withoutRecordAudio.js').includes('"android:appCategory": "game"'));
  // Ekran yakalama servisi: iki derlemede de atılır; oyun ekran paylaşmadıkça ve kütüphane servisi seçime bağladıkça güvenlidir.
  const b = eklenti.ekranServisiniAt({ manifest: { $: {}, application: [{ $: {}, service: [{ $: { 'android:name': eklenti.EKRAN_SERVISI } }, { $: { 'android:name': 'baska' } }] }] } });
  assert(b.manifest.$['xmlns:tools']);
  assert.deepEqual(b.manifest.application[0].service.map(s => s.$), [{ 'android:name': 'baska' }, { 'android:name': eklenti.EKRAN_SERVISI, 'tools:node': 'remove' }]);
  const tara = d => fs.readdirSync(path.join(kok, d), { withFileTypes: true }).flatMap(g => g.isDirectory() ? tara(`${d}/${g.name}`) : /\.(ts|tsx|js)$/.test(g.name) ? [`${d}/${g.name}`] : []);
  for (const d of [...tara('app'), ...tara('lib')]) assert(!/getDisplayMedia/.test(oku(d)), `${d}: ekran paylaşımı için MediaProjectionService gerekir, bildirimden atılıyor`);
  const rtc = path.join(path.dirname(require.resolve('react-native-webrtc/package.json', { paths: [kok] })), 'android/src/main');
  assert(fs.readFileSync(path.join(rtc, 'AndroidManifest.xml'), 'utf8').includes('MediaProjectionService'), 'servis adı kütüphanede değişmiş');
  const servis = fs.readFileSync(path.join(rtc, 'java/com/oney/WebRTCModule/MediaProjectionService.java'), 'utf8');
  assert.equal((servis.match(/if \(!WebRTCModuleOptions\.getInstance\(\)\.enableMediaProjectionService\)/g) || []).length, 2, 'kütüphane servisi artık koşulsuz başlatıyor olabilir');
});

for (const dosya of ['lib/faq.ts', 'lib/faq.cevrimici.ts']) adim(`oyun içi SSS (${dosya})`, () => {
  const ts = require('typescript'), m = { exports: {} };
  new Function('module', 'exports', ts.transpileModule(oku(dosya), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(m, m.exports);
  // Kaldırılan eski çok oyunculunun adları (Kasım 2026): yeniden yazılırsa oyunda olmayan şeyi anlatır.
  const eski = /Dönüş Parşömeni|Meclis Reisi|Meclis şeridi|ortak kumpas|gözcü nöbeti|Yılın Beyi|omuz ver|Çok Oyunculu/i;
  const obur = dosya === 'lib/faq.ts' ? /çevrimiçi|online|onlayn|онлайн/i : /tek oyunculu|yakında|coming soon|single.player/i;
  let soru = 0;
  for (const dil of ['tr', 'en', 'es', 'pt', 'ar', 'ru']) {
    const b = m.exports.faqFor(dil), sorular = b.flatMap(x => x.items.map(i => i.q)); soru = sorular.length;
    assert.equal(new Set(b.map(x => x.title)).size, b.length, `${dil}: bölüm adı yineleniyor`);
    assert.equal(new Set(sorular).size, soru, `${dil}: aynı soru iki kez`);
    for (const { q, a } of b.flatMap(x => x.items)) {
      const cumle = a.replace(/(\d+)\. (?=seviye)/g, '$1 ').split(/[.!?؟…]+(?:\s|$)/).filter(x => x.trim()).length;
      assert(cumle <= 2 && a.length <= 200, `${dil} "${q}": cevap uzun (${cumle} cümle, ${a.length} karakter)`);
      assert(!eski.test(q + a), `${dil} "${q}": kaldırılmış özelliği anlatıyor`); assert(!obur.test(q + a), `${dil} "${q}": öbür oyunu anlatıyor`);
    }
  }
  return `${soru} soru × 6 dil`;
});

adim('AAB denetleyicisi', () => {
  const { elfHizasi } = require(path.join(kok, 'scripts/aab-kontrol.cjs'));
  const elf = hiza => { const b = Buffer.alloc(64 + 56 * 2); b.writeUInt32BE(0x7f454c46, 0); b[4] = 2; b.writeBigUInt64LE(64n, 32); b.writeUInt16LE(56, 54); b.writeUInt16LE(2, 56);
    b.writeUInt32LE(1, 64); b.writeBigUInt64LE(BigInt(hiza), 64 + 48); b.writeUInt32LE(4, 120); b.writeBigUInt64LE(4n, 120 + 48); return b; };
  assert.equal(elfHizasi(elf(16384)), 16384); assert.equal(elfHizasi(elf(4096)), 4096);
  assert.throws(() => elfHizasi(Buffer.alloc(80)));
});

// En sonda: öbür adımlar yine koşar. Yalnız bu betikte (yayın öncesi, elle) durdurur; günlük denetimler çağırmaz.
adim('dövüş figürleri', () => {
  const m = { exports: {} }, b = require('esbuild').buildSync({ entryPoints: [path.join(kok, 'lib/dovus-figur.ts')], bundle: true, write: false, platform: 'node', format: 'cjs', logLevel: 'error', loader: { '.webp': 'empty', '.png': 'empty' } });
  new Function('module', 'exports', 'require', b.outputFiles[0].text)(m, m.exports, require);
  const { figurBul, figurSeti } = m.exports, eksik = [];
  // Hayvan (pençe) bilerek çizimdir; insan her silahla gerçek figür bulmalı (yakın set sayılır).
  const setler = [...new Set([...['yumruk', 'hizli', 'menzilli', 'delici', 'kesici'].map(x => figurSeti(x)), figurSeti('kesici', { kalkan: true }), figurSeti('kesici', { ikiElli: true })])];
  for (const taraf of ['oyuncu_e', 'oyuncu_k', 'rakip']) for (const set of setler) if (!figurBul(taraf, set)) eksik.push(`${taraf}-${set}`);
  assert(!eksik.length, `çizim figürü yayına çıkmaz; gerçek set yok (${eksik.length}): ${eksik.join(', ')}`);
});
console.log('yayin-check: TEMİZ');
