// Canlı meydan benzetimi: belirlenimcilik, süreklilik ve denge eşikleri (UI'sız, ~40 sn).
const esbuild = require('esbuild'), path = require('path'), assert = require('assert/strict');
const out = esbuild.buildSync({ entryPoints: [path.join(__dirname, '../lib/meydan-sim.ts')], bundle: true, platform: 'node', format: 'cjs', write: false }).outputFiles[0].text;
const M = { exports: {} }; new Function('module', 'exports', 'require', out)(M, M.exports, require); const q = M.exports, H = q.HUYLAR, YER = ['ova', 'tepe', 'dere', 'orman'];
const kur = (t, o = {}) => ({ tohum: (t * 2654435761) >>> 0 || 1, yer: YER[t % 4], er: [900, 900], moral: [70, 70], ikmal: [80, 80], huy: ['kurnaz', H[t % 3]], kesif: t % 3, saldiran: t >> 2 & 1, oyuncu: 'yok', ...o });
const ar = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), yaz = [];
// Belirlenimcilik ve süreklilik
for (let t = 1; t <= 12; t++) {
  const k = kur(t, { oyuncu: 'ordu' }), g = [{ t: 60, b: [1, 2, 6], e: 'git', x: 4, y: -8 }, { t: 300, b: [3], e: 'saldir', h: 12 }, { t: 700, b: [3], e: 'cekil' }, { t: 900, b: [1, 2, 3, 4, 5, 6, 7], e: 'serbest' }];
  const a = q.simOyna(k, g), b = q.simOyna(JSON.parse(JSON.stringify(k)), JSON.parse(JSON.stringify(g))); assert.deepEqual(a, b, 'aynı günlük başka muharebe verdi');
  const yari = q.simOyna(k, g, 500), s = q.simKur(k); let j = 0;
  while (!s.son) { const once = s.b.map(x => [x.x, x.y, x.er]); while (j < g.length && g[j].t <= s.t) q.emirVer(s, g[j++]); q.simAdim(s); if (s.t === 500) assert.deepEqual(s, yari, 'yarıda kapanan gün başka yerden sürüyor');
    s.b.forEach((x, i) => { assert([x.x, x.y, x.er, x.moral, x.yorgun, x.duzen].every(Number.isFinite)); assert(Math.hypot(x.x - once[i][0], x.y - once[i][1]) < 1.7, 'birlik sıçradı'); assert(x.er <= once[i][2] && x.er >= 0); }); }
  assert.deepEqual(s.son, a.son); assert(s.t <= q.GECE);
}
// Tek taktik betikleri: başta bir karar, gün boyu aynısı
const T = {
  subay: null, tut: () => {},
  hucum: (s, v) => { for (const b of s.b) if (b.oyuncu && q.sagMi(b) && b.emir !== 'saldir') { const e = s.b.filter(e => e.yan && q.sagMi(e) && e.gorunur).sort((x, y) => ar(x, b) - ar(y, b))[0]; if (e) v(b, 'saldir', { h: e.i }); else if (s.t < 20) v(b, 'git', { x: b.x, y: 20 }); } },
  atis: (s, v) => { for (const b of s.b) if (b.oyuncu && q.sagMi(b) && q.NITELIK[b.tur].menzil && b.emir !== 'atis') v(b, 'atis'); },
};
const oyna = (k, ad) => { const s = q.simKur(k), f = T[ad]; while (!s.son) { if (f && s.t % 10 === 0) f(s, (b, e, o = {}) => q.emirVer(s, { t: s.t, b: [b.i], e, ...o })); q.simAdim(s); } return s; };
const oran = (n, k, ad = 'subay') => { let w = 0, sure = 0; for (let t = 1; t <= n; t++) { const s = oyna(kur(t, typeof k === 'function' ? k(t) : k), ad); if (s.son.galip === 'biz') w++; sure += s.t / q.ADIM; } return { w: Math.round(100 * w / n), sure: Math.round(sure / n) }; };
const huy = {}; for (const h of H) { let w = 0; for (const o of H) w += oran(48, { huy: [h, o] }).w / 6 + (100 - oran(48, { huy: [o, h] }).w) / 6; huy[h] = Math.round(w); assert(w >= 35 && w <= 65, `huy dengesiz: ${h} %${w}`); }
yaz.push('huy ' + H.map(h => `${h} %${huy[h]}`).join(' '));
for (const ad of ['hucum', 'tut', 'atis']) { const w = oran(72, { oyuncu: 'ordu' }, ad).w; assert(w <= 60, `tek taktik yetiyor: ${ad} %${w}`); yaz.push(`hep ${ad} %${w}`); }
{ const g = oran(60, t => ({ er: [1800, 900], huy: [H[t % 3], H[(t / 3 | 0) % 3]] })), z = oran(60, t => ({ er: [900, 1800], huy: [H[t % 3], H[(t / 3 | 0) % 3]] })), y = oran(60, t => ({ er: [900, 1200], huy: [H[t % 3], H[(t / 3 | 0) % 3]] }));
  assert(g.w >= 85 && z.w <= 15, 'iki kat ordu yetmiyor'); assert(y.w >= 8 && y.w <= 40, 'dörtte üç ordu ' + y.w); yaz.push(`2:1 %${g.w} · 1:2 %${z.w} · 3:4 %${y.w}`); }
{ const e = oran(72, {}); assert(e.sure >= 110 && e.sure <= 170, 'süre ' + e.sure); yaz.push(`süre ${e.sure} sn`); }
// Sarmak işe yarar: aynı atlı, saflar çarpışınca kanattan dolanıp yandan girerse cepheden yüklenmekten belirgin iyidir
{ const at = s => s.b.filter(b => !b.yan && b.tur === 'agiratli' && q.sagMi(b)), yakin = (s, b, f) => s.b.filter(e => e.yan && q.sagMi(e) && e.gorunur && f(e)).sort((x, y) => ar(x, b) - ar(y, b))[0];
  T.cephe = (s, v) => { if (s.t >= 60 && s.t % 60 === 0) for (const b of at(s)) if (!(b.emir === 'saldir' && b.temas)) { const e = yakin(s, b, e => e.tur === 'mizrak') || yakin(s, b, () => true); if (e) v(b, 'saldir', { h: e.i }); } };
  T.sar = (s, v) => { s.az ||= {}; for (const b of at(s)) { if (s.t === 10) v(b, 'tut'); const hat = s.b.filter(x => x.yan && x.temas && q.sagMi(x)), bas = s.az[b.i];
    if (bas == null) { if (hat.length >= 2) { s.az[b.i] = s.t; v(b, 'git', { x: Math.sign(b.x || 1) * 24, y: Math.min(36, Math.max(...hat.map(e => e.y)) + 7) }); } } else if (s.t - bas > 70 && s.t % 30 === 0 && !(b.emir === 'saldir' && b.temas)) { const e = yakin(s, b, e => e.temas && e.tur !== 'agiratli') || yakin(s, b, () => true); if (e) v(b, 'saldir', { h: e.i }); } } };
  const kos = ad => { let w = 0, vur = 0; for (let t = 1; t <= 120; t++) { const k = kur(t, { oyuncu: 'ordu', huy: [H[(t / 3 | 0) % 3], H[t % 3]] }), s = q.simKur(k); q.komutaVer(s, q.komutaBirlikleri(s), true); while (!s.son) { if (s.t % 10 === 0) T[ad](s, (b, e, o = {}) => q.emirVer(s, { t: s.t, b: [b.i], e, ...o })); q.simAdim(s); } if (s.son.galip === 'biz') w++; for (const b of s.b) if (!b.yan && b.tur === 'agiratli') vur += b.vurdu / b.er0 / 120; } return [Math.round(w / 1.2), vur]; };
  const c = kos('cephe'), k = kos('sar'); assert(k[0] >= c[0] + 8 && k[1] > c[1] * 1.5, `sarmak işe yaramıyor: cephe ${c} sarma ${k}`); yaz.push(`atlı cepheden %${c[0]} kanattan %${k[0]} (vuruşu ${(k[1] / c[1]).toFixed(1)} kat)`); }
// İyi oyuncu: 6 saniyede bir emir (durdurarak oynar), kısa ufku deneyerek seçer; muharebenin gerçek zarını bilmez
const kop = s => ({ ...s, b: s.b.map(b => ({ ...b })), plan: s.plan.map(p => ({ ...p })), olay: [], son: undefined, rng_state: (s.rng_state * 48271 + 11) >>> 0 || 1 });
const deger = s => s.son && s.son.galip !== 'yok' ? s.son.galip === 'biz' ? 9 : -9 : s.b.reduce((d, b) => d + (b.yan ? -1 : 1) * (q.sagMi(b) ? b.er / 110 * (0.35 + Math.min(b.moral, 80) / 125) : 0), 0);
const iyi = (k, sec) => { const s = q.simKur(k), el = sec(s); q.komutaVer(s, el); q.emirVer(s, { t: 0, b: el, e: 'serbest' });
  while (!s.son) { if (s.t % 60 === 0 && s.t) { const on = s.b.filter(b => b.yan && q.sagMi(b) && b.gorunur), ad = [null];
    for (const i of el) { const b = s.b[i]; if (!q.sagMi(b) || b.tur === 'sancak') continue; const y = [...on].sort((a, c) => ar(a, b) - ar(c, b)).slice(0, 3); if (!y.length || ar(y[0], b) > 30) continue; for (const h of y) ad.push({ t: s.t, b: [i], e: 'saldir', h: h.i }); if (b.temas || b.moral < 35) ad.push({ t: s.t, b: [i], e: 'cekil' }); if (!b.subay) ad.push({ t: s.t, b: [i], e: 'serbest' }); if (!b.temas) ad.push({ t: s.t, b: [i], e: 'git', x: y[0].x + (b.x < y[0].x ? -12 : 12), y: y[0].y + 4 }); }
    let en = null, p = -1e9; for (const a of ad) { const c = kop(s); if (a) q.emirVer(c, a); for (let j = 0; j < 110 && !c.son; j++) q.simAdim(c); const v = deger(c) + (a ? 0 : 0.05); if (v > p) { p = v; en = a; } } if (en) q.emirVer(s, en); } q.simAdim(s); } return s.son.galip === 'biz'; };
const say = (n, o, sec) => { let w = 0; for (let t = 1; t <= n; t++) if (iyi(kur(t, o), sec)) w++; return Math.round(100 * w / n); };
{ const hep = s => s.b.filter(b => !b.yan).map(b => b.i), bir = s => [s.b.find(b => !b.yan && b.tur === 'agiratli').i], yok = () => [];
  const zayif = say(16, { er: [900, 1200], oyuncu: 'ordu' }, hep), tek = say(36, { oyuncu: 'birlik' }, bir), subay = say(36, { oyuncu: 'birlik' }, yok);
  assert(zayif >= 45, 'iyi komutan zayıf orduyla kazanamıyor'); assert(tek - subay <= 26 && tek >= subay - 5, `sipahi etkisi ${subay}→${tek}`); yaz.push(`iyi komutan 3:4 %${zayif} · sipahi %${subay}→%${tek}`); }
console.log('MEYDAN BENZETİMİ:', yaz.join(' · '), '· aynı günlük aynı muharebe, sıçrama yok.');
