// İnsan sesi kapısının ve mikser eklerinin denetimi: node scripts/ses/insan_check.cjs (depo kökünden ya da mobile/ içinden).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const mobile = path.resolve(__dirname, '../../mobile'), esbuild = require(path.join(mobile, 'node_modules/esbuild'));
function saat() {
  let now = 1e6, id = 0; const g = new Map(), ekle = (fn, ms, t) => { g.set(++id, { fn, at: now + ms, ms, t }); return id; };
  return { now: () => now, later: (f, ms) => ekle(f, ms, false), repeat: (f, ms) => ekle(f, ms, true), cancel: k => g.delete(k), stopRepeat: k => g.delete(k), g,
    adim(ms) { const son = now + ms; for (;;) { const n = [...g].filter(([, t]) => t.at <= son).sort((a, b) => a[1].at - b[1].at)[0]; if (!n) break; const [k, t] = n; now = t.at; if (t.t) t.at += t.ms; else g.delete(k); t.fn(); } now = son; } };
}
async function paket(giris, taklit, s) {
  const r = await esbuild.build({ entryPoints: [path.join(mobile, giris)], bundle: true, platform: 'node', format: 'cjs', write: false, plugins: [{ name: 't', setup(b) {
    for (const ad of Object.keys(taklit)) b.onResolve({ filter: new RegExp('^\\./' + ad + '$') }, () => ({ path: ad, namespace: 't' }));
    b.onLoad({ filter: /.*/, namespace: 't' }, a => ({ contents: `module.exports = taklit[${JSON.stringify(a.path)}]`, loader: 'js' }));
    b.onLoad({ filter: /\.m4a$/ }, a => { assert(fs.existsSync(a.path), a.path); return { contents: 'module.exports = 1', loader: 'js' }; }); } }] });
  const m = { exports: {} }; new Function('module', 'exports', 'require', 'taklit', 'Date', 'setTimeout', 'clearTimeout', r.outputFiles[0].text)(m, m.exports, require, taklit, { now: s.now }, s.later, s.cancel); return m.exports;
}
(async () => {
  // Mikser: anlatıcı efekt yağmurunda yaşar; müzik nefes alır; sessizlik gelir ve gider; geride saat kalmaz.
  { const s = saat(), { SesMikser } = await paket('lib/ses-mikser.ts', {}, s), hepsi = [];
    const m = new SesMikser(id => { const p = { id, volume: 0, loop: false, hiz: 1, sil: 0, play() {}, pause() {}, remove() { this.sil++; }, seekTo: () => Promise.resolve(), setRate(h) { this.hiz = h; } }; hepsi.push(p); return p; }, s);
    m.nefesAl(150000, 50000); m.setPreferences({ music: true, ambiance: true, effects: true }); m.setPlan({ music: 'm', ambiance: 'o' }); m.setActive(true); s.adim(900);
    const muz = hepsi[0], ort = hepsi[1], yakin = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
    yakin(muz.volume, .23); s.adim(153000); yakin(muz.volume, 0); yakin(ort.volume, .2); s.adim(50000); yakin(muz.volume, .23);
    m.sus(2000); s.adim(400); assert(muz.volume < .03 && ort.volume < .03); s.adim(5000); yakin(muz.volume, .23);
    m.effect('soz', 9000, true, 'narration'); s.adim(850); yakin(ort.volume, .055); yakin(muz.volume, .085); // söz varken ikisi de çekilir
    for (let i = 0; i < 9; i++) { s.adim(120); m.effect('v' + i, 300, false); } assert(m.konusuyor()); assert.equal(m.snapshot().voices, 4);
    m.effect('ince', 300, false, 'effect', 0, { ses: .4, hiz: 1.04 }); await Promise.resolve(); await Promise.resolve(); const p = hepsi.at(-1); assert.equal(p.volume, .4); assert.equal(p.hiz, 1.04);
    m.setPlan({ music: null, ambiance: 'o' }); s.adim(400); assert(muz.volume > .02 && muz.volume < .2 && !muz.sil, 'müzik çekilerek susar'); s.adim(600); assert.equal(muz.sil, 1);
    m.setPlan({ music: 'm2', ambiance: 'o' }); s.adim(300); m.setPlan({ music: null, ambiance: 'o' }); m.setPlan({ music: 'm3', ambiance: 'o' }); s.adim(900); assert.equal(hepsi.filter(x => x.loop && !x.sil).length, 2);
    m.sus(3000); m.dispose(); assert.equal(s.g.size, 0); assert(hepsi.every(x => x.sil === 1)); }
  // Kapı: yaş ve cinsiyet, susma, aylık sınır, kişi arası, söz önceliği.
  const s = saat(), calan = []; let soz = false, var_ = new Set(['rica_e', 'rica_k', 'rica_ye', 'gulus_M_genc', 'kizgin_e', 'aci_e', 'hamle_e', 'agir_e', 'dusus_e', 'sonnefes_n', 'bekci_e', 'irkil_e', 'selam_ye']);
  const sound = { insanCal: (h, a) => { calan.push({ h, ...a }); return true; }, insanVarMi: h => var_.has(h), ortamiSus: ms => calan.push({ sus: ms }), sozVarMi: () => soz, playNarration() {} };
  const I = await paket('lib/ses-insan.ts', { sound }, s), son = () => calan.at(-1)?.h;
  const genc = { id: 'a1', gender: 'erkek', age: 30 }, kadin = { seed: 'b2', cins: 'kadın', yas: 60 }, yasli = { id: 'c3', gender: 'erkek', age: 70 }, cocuk = { id: 'd4', gender: 'erkek', age: 9 };
  I.insanSesiAyi(1); assert(I.insanSesi('rica', genc)); assert.equal(son(), 'rica_e'); assert(!I.insanSesi('kizgin', genc), 'aynı kişi 20 sn');
  s.adim(21000); assert(I.insanSesi('rica', yasli)); assert.equal(son(), 'rica_ye'); s.adim(21000); assert(!I.insanSesi('rica', kadin), 'ayda iki'); I.insanSesiAyi(2);
  assert(I.insanSesi('rica', kadin)); assert.equal(son(), 'rica_k'); assert(calan.at(-1).hiz < 1.03); s.adim(21000);
  assert(!I.insanSesi('rica', cocuk), 'çocuk yetişkin sesi almaz'); assert(!I.insanSesi('irkil', kadin), 'yanlış cinsiyet çalmaz'); assert.equal(I.insanHavuzu('rica', genc).hiz, I.kisiPerdesi('a1')); assert.equal(I.kisiPerdesi('a1'), I.kisiPerdesi('a1'));
  soz = true; assert(!I.insanSesi('bekci')); soz = false; assert(I.insanSesi('bekci')); assert.equal(son(), 'bekci_e');
  let n = calan.length; I.dovusSesi({ vuran: genc, yiyen: yasli, isabet: true, agir: true }); assert.equal(son(), 'agir_e'); assert.equal(calan.length, n + 1, 'tek karede tek insan');
  I.dovusSesi({ vuran: genc, yiyen: yasli, isabet: true, dustu: true }); assert.equal(son(), 'dusus_e');
  let matem = 0; I.olumSesi(() => matem++); assert.equal(matem, 0); s.adim(1600); assert.equal(matem, 1); var_ = new Set(); s.adim(60000); I.olumSesi(() => matem++); s.adim(1); assert.equal(matem, 2, 'kayıt yoksa matem beklemez');
  n = calan.length; assert(!I.insanSesi('hucum')); assert.equal(calan.length, n);
  // Kart eşlemesi ve kasabanın derdi
  const P = await paket('lib/ses-plan.ts', {}, s); assert.equal(P.dertSesi([{ k: 'epoch.salgin' }]), 'oksuruk'); assert.equal(P.dertSesi([{ k: 'evj.scarcity' }]), 'cocuk_agla'); assert.equal(P.dertSesi([{ k: 'x' }]), null); assert.equal(P.ekranSes({ path: '/meydan', age: 30, season: 'Yaz' }).music, 'akin');
  // Dosyalar: ölçü ve boyut
  const d = path.join(mobile, 'assets/ses/insan'), f = fs.readdirSync(d).filter(x => x.endsWith('.m4a')), top = f.reduce((a, x) => a + fs.statSync(path.join(d, x)).size, 0), kat = fs.readFileSync(path.join(mobile, 'lib/ses-insan-katalog.ts'), 'utf8');
  assert(top <= 1.5 * 1048576, 'insan sesi 1,5 MB üstünde'); for (const x of f) assert(kat.includes('/' + x), 'katalogda yok: ' + x);
  console.log(`İNSAN SESİ: TEMİZ · ${f.length} kayıt · ${Math.round(top / 1024)} KB`);
})().catch(e => { console.error(e); process.exitCode = 1; });
