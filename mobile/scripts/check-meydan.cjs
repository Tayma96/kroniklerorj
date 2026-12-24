// Meydan muharebesi: denge, tohum kararlılığı, yarıda kapanma, tek sefer, kancalar, vâris ve altı dil.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
(async () => {
  const built = await esbuild.build({ stdin: { contents: 'export * as g from "./lib/game"; export * as a from "./lib/army"; export * as m from "./lib/meydan"; export * as sh from "./lib/meydan-sahne"; export {MEYDAN_METIN} from "./lib/i18n-meydan"; export {hayatRomani} from "./lib/roman";', resolveDir: root, loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@react-native-async-storage/async-storage': path.join(root, 'scripts/_smoke/as-stub.cjs') },
    plugins: [{ name: 'meydan-check-only', setup(b) { b.onLoad({ filter: /[/\\]lib[/\\]game\.ts$/ }, ({ path: file }) => ({ contents: fs.readFileSync(file, 'utf8') + '\nexport {realmArmyTick, crownCampaignTick, warEconomyTick, completeRealmAccord};', loader: 'ts' })); } }] });
  const box = { exports: {} }; new Function('module', 'exports', 'require', built.outputFiles[0].text)(box, box.exports, require);
  const { g, a, m, sh, MEYDAN_METIN, hayatRomani } = box.exports, copy = structuredClone, json = (x) => JSON.parse(JSON.stringify(x));
  const kalem = [];

  // ── Denge ──
  const savas = (i, o = {}) => {
    const w = { id: 'w' + i, a: a.makeArmy(o.a ?? 500 + (i * 7919) % 900), b: a.makeArmy(o.b ?? 500 + (i * 104729) % 900) };
    w.a.morale = 30 + (i * 31) % 45; w.b.morale = o.es ? w.a.morale : 30 + (i * 17) % 45; w.a.supplies = 20 + (i * 13) % 60; if (o.es) w.b.supplies = w.a.supplies;
    w.meydan = m.meydanAc(w, { rng_state: (i * 2654435761 >>> 0) || 1 }, { taraf: 'a', rol: o.rol || 'komutan', tur: 1, nesil: 1, kesif: o.kesif ?? i % 3, duzen: o.duzen || m.DUZENLER[i % 6] });
    return w;
  };
  const USTA = 0.04, enIyi = {}, N = 3000; let safha = 0;
  for (let i = 1; i <= N; i++) { const w = savas(i), d = w.meydan; while (!d.son) { const e = m.enIyiEmir(d, w.a.supplies, USTA); enIyi[e] = (enIyi[e] || 0) + 1; safha++; m.safhaCoz(d, w.a, e, USTA); } }
  for (const e of m.EMIRLER) { const pay = (enIyi[e] || 0) / safha; assert(pay >= 0.05 && pay <= 0.45, `${e}: en iyi olduğu safha payı ${(pay * 100).toFixed(1)}`); }
  kalem.push('en iyi emir payı ' + m.EMIRLER.map(e => `${e} %${(enIyi[e] / safha * 100).toFixed(0)}`).join(' '));
  const oran = (pol, o, n = 1500) => { let biz = 0; for (let i = 1; i <= n; i++) { const w = savas(i, o); while (!w.meydan.son) pol(w, w.meydan, i); if (w.meydan.son.galip === 'biz') biz++; } return biz / n; };
  const iyi = (w, d) => m.safhaCoz(d, w.a, m.enIyiEmir(d, w.a.supplies, USTA), USTA);
  const rast = (w, d, i) => { const acik = m.EMIRLER.filter(e => !m.emirKilit(d, e, w.a.supplies)); m.safhaCoz(d, w.a, acik[(i * 31 + d.gunluk.length * 17) % acik.length], USTA); };
  const tek = (e) => (w, d) => m.safhaCoz(d, w.a, m.emirKilit(d, e, w.a.supplies) ? 'hat' : e, USTA);
  const esit = { a: 900, b: 900, es: true }, zayif = { a: 600, b: 1000, es: true }, yarim = { a: 600, b: 1400, es: true };
  const u = oran(iyi, esit), r = oran(rast, esit), zu = oran(iyi, zayif), zr = oran(rast, zayif);
  assert(u > r + 0.25, 'okumak işe yaramıyor'); assert(u < 0.95 && r > 0.2 && r < 0.5, `eşit ordu: usta ${u} rastgele ${r}`); assert(zu > 0.2 && zu < 0.6 && zr < 0.15, `zayıf ordu: usta ${zu} rastgele ${zr}`);
  for (const e of m.EMIRLER) assert(oran(tek(e), esit) < 0.5, 'tek emir ezberi kazandırıyor: ' + e);
  kalem.push(`eşit orduda usta %${(u * 100).toFixed(0)} / rastgele %${(r * 100).toFixed(0)}, 0,6 kat orduda %${(zu * 100).toFixed(0)} / %${(zr * 100).toFixed(0)}`);
  // Er: kişisel başarı bütün savaşı kazandırmaz.
  const erYok = (w, d) => m.safhaCoz(d, w.a, m.subayEmri(d, w.a.supplies)), er = (h) => (w, d) => m.erSafha(d, w.a, h, 4, 4);
  for (const o of [esit, zayif]) { const t = oran(erYok, { ...o, rol: 'er' }, 4000); for (const h of ['hold', 'advance', 'rescue']) assert(Math.abs(oran(er(h), { ...o, rol: 'er' }, 4000) - t) < 0.06, 'manga ordunun yerine geçti: ' + h); }
  assert(oran(er('hold'), { ...yarim, rol: 'er' }) < 0.05, 'manga iki kat orduyu yendi');
  // Düzen: her düzen en az bir düşman düzeninde en iyi; hiçbiri hepsinde değil.
  const duzenIyi = {};
  for (const yer of m.ARAZILER) for (const on of m.DUZENLER) { let en = null; for (const d of m.DUZENLER) { let t = 0; for (let i = 1; i <= 250; i++) { const w = savas(i, { ...esit, duzen: d }), x = w.meydan; x.arazi = yer; x.dusman = on; while (!x.son) iyi(w, x); t += m.ortSaf(x.saf, x.duzen) - m.ortSaf(x.dsaf, x.dusman); } if (!en || t > en[1]) en = [d, t]; } duzenIyi[en[0]] = (duzenIyi[en[0]] || 0) + 1; }
  for (const d of m.DUZENLER) assert((duzenIyi[d] || 0) >= 1 && duzenIyi[d] <= 10, `düzen ${d}: ${duzenIyi[d]}`);
  // Kesin işarette her niyetin karşılığı farklı bir emirdir; işaret gerçek niyeti hep içerir.
  for (let i = 1; i < 400; i++) { const d = savas(i).meydan; assert(d.isaret.includes(d.niyet) && d.isaret.length <= 2); }

  // ── Sahne: sonucu değiştirmez, aynı kayıt aynı kareyi verir, safhalar arasında sıçrama ve çizim sınırı aşımı yoktur ──
  let enCokParca = 0; const kare = (s, u) => { const c = []; const n = sh.kareHesapla(s, s.no + u, 3.2, 0, 390, 440, c); assert(n <= 300 && c.slice(0, n * 9).every(Number.isFinite), 'bozuk kare'); enCokParca = Math.max(enCokParca, n); return c.slice(0, n * 9); };
  const gorulen = new Set();
  for (let i = 1; i <= 240; i++) { const w = savas(i), d = w.meydan; let onceki = null;
    while (!d.son) { const acik = m.EMIRLER.filter(e => !m.emirKilit(d, e, w.a.supplies)); const bekle = sh.sahneKur(d, d.gunluk.length, 'bekle', { onceki }); const s = m.safhaCoz(d, w.a, acik[(i * 13 + d.gunluk.length * 5) % acik.length], USTA), once = JSON.stringify(d), no = d.gunluk.length - 1;
      const oyun = sh.sahneKur(d, no, 'safha', { onceki: bekle }); assert.equal(JSON.stringify(d), once, 'sahne kaydı değiştirdi'); assert.deepEqual(oyun, sh.sahneKur(copy(d), no, 'safha', { onceki: bekle }), 'sahne kararsız');
      gorulen.add(s.emir + s.niyet); for (const u of [0, 0.2, 0.42, 0.5, 0.62, 0.8, 1]) kare(oyun, u);
      // safhanın son karesindeki ayakta figürler bir sonraki sahnenin ilk karesiyle aynı yerde durur (işaret duruşu hariç)
      const sonra = sh.sahneKur(d, no + 1, 'bekle', { isaretli: false }), diri = oyun.ol.map((x, j) => x >= 9 && !((x) => (x < 4 ? s.kirB || [] : s.kirD || []).includes(x % 4))(oyun.grup[j]) ? j : -1).filter(j => j >= 0); assert.equal(diri.length, sonra.n, 'figür sayısı tutmuyor');
      for (let g = 0; g < 8; g++) for (const k of [0, 1]) if (sonra.sancak[g * 3] === 1) assert(Math.abs(oyun.yol[(g * 8 + 7) * 7 + k] - sonra.yol[(g * 8) * 7 + k]) < 1e-6, 'sıçrama'); onceki = sonra; }
    for (const u of [0, 0.5, 1]) kare(sh.sahneKur(d, d.gunluk.length, 'son'), u); }
  { let o = -1; for (let i = 0; i <= 200; i++) { const x = sh.akis(i / 200); assert(x > o, 'zaman geri aktı'); o = x; } assert.equal(o, 1); assert(Math.abs(sh.akis(sh.TEMAS_ANI) - sh.TEMAS) < 1e-6, 'çarpışma sesi görüntüden ayrı');
    for (let i = 1; i <= 60; i++) { const w = savas(i), d = w.meydan; while (!d.son) { m.safhaCoz(d, w.a, m.enIyiEmir(d, w.a.supplies, USTA), USTA); const s = sh.sahneKur(d, d.gunluk.length - 1, 'safha'); for (const u of [0, 1]) { const k = sh.kameraAn(s, s.no + u, 390, 440); assert(Math.abs(k.k - 1) + Math.abs(k.x) + Math.abs(k.y) < 1e-6, 'kamera safha ucunda sıçrıyor'); }
        for (let u = 0; u <= 1; u += 0.01) { const k = sh.kameraAn(s, s.no + u, 390, 440); assert(Math.abs(k.x) <= 195 * (k.k - 1) + 1 && Math.abs(k.y) <= 220 * (k.k - 1) + 1, 'kamera zeminin kenarını gösteriyor'); } }
      if (d.son.galip === 'biz') assert.equal(sh.sahneKur(d, d.gunluk.length, 'son').dik.length, 2, 'galip sancak dikilmedi'); } }
  assert.equal(gorulen.size, 30, 'oynanmayan emir × niyet eşi'); kalem.push('sahne 30 eş, en çok ' + enCokParca + ' parça');

  // ── Oyuna bağlı akış ──
  const fresh = (o = {}) => {
    const s = g.newGame('Meydan', 'Kontrol', 'erkek'); s.rng_state = 7; s.turn = 24;
    Object.assign(s.player, { age: 25, base_age: 23, profession: 'asker', health: 100, home_name: 'Demirhan', location_name: 'Demirhan', kademe: 1 }, o.p);
    s.realmArmyWar = { id: 'realm:1:22:demirhan:aksehir', attacker: 'demirhan', defender: 'aksehir', started: 22, lastTick: 24, month: 2, goal: 'raid', a: a.makeArmy(900), b: a.makeArmy(900), service: o.p?.crowned ? undefined : { side: 'a', generation: s.player.generation || 1, joined: 22, rounds: 0, enemy: 'press' } };
    return s;
  };
  const erS = fresh(); assert.equal(g.meydanRol(erS), 'er'); assert.equal(g.meydanHali(erS), 'acik'); assert(g.canMeydan(erS));
  const sip = fresh({ p: { kademe: 3 } }); assert.equal(g.meydanRol(sip), 'komutan');
  for (const yama of [{ profession: 'çiftçi' }, { health: 10 }, { dead: true }, { jail: { left: 2 } }, { battle_turn: 24 }]) { const s = fresh(); Object.assign(s.player, yama); assert(!g.canMeydan(s), JSON.stringify(yama)); assert.equal(g.meydanBaslat(s), s); }
  for (const ay of [0, 1]) { const s = fresh(); s.realmArmyWar.month = ay; assert(!g.canMeydan(s)); assert.equal(g.meydanHali(s), ay ? 'yakin' : null); }
  assert.equal(g.meydanEmir(erS, 'hucum'), erS); assert.equal(g.meydanManga(g.meydanBaslat(sip), 'hold').realmArmyWar.meydan.gunluk.length, 0, 'komutan manga kararı verdi');
  assert.equal(g.meydanEmir(g.meydanBaslat(erS), 'hucum').realmArmyWar.meydan.gunluk.length, 0, 'er orduya emir verdi');
  // Yarıda kapanma: kaydedip açmak zarı yenilemez, önceki kayıt değişmez.
  let s1 = g.meydanBaslat(sip, 'hilal'), s2 = json(s1); assert(!sip.realmArmyWar.meydan); assert.deepEqual(json(g.meydanBaslat(sip, 'hilal')), json(s1), 'açılış zarı kararsız'); assert.equal(g.meydanBaslat(s1, 'kama'), s1, 'ikinci kez açıldı');
  for (const e of ['hat', 'ok', 'kanat', 'hucum']) { if (s1.realmArmyWar.meydan.son) break; s1 = g.meydanEmir(s1, e); s2 = g.meydanEmir(g.migrate(json(s2)), e); assert.deepEqual(json(s1.realmArmyWar), json(s2.realmArmyWar), 'yeniden açınca sonuç değişti'); }
  const son = s1.realmArmyWar.meydan.son; assert(son); assert.equal(g.meydanEmir(s1, 'hat'), s1, 'biten gün yeniden oynandı'); assert(!g.canMeydan(s1)); assert(!g.canServeArmy(s1), 'meydandan sonra aynı ay cephe görevi'); assert.equal(g.meydanHali(s1), 'bitti');
  assert(s1.realmArmyWar.a.troops < 900 && s1.realmArmyWar.b.troops < 900 && s1.realmArmyWar.a.supplies < 80);
  assert(s1.history.some(e => e.type === 'meydan' && e.k === 'md.ev.' + son.galip) && s1.history.some(e => (e.k || '').startsWith('md.haber') && e.scope === 'makro'), 'günlük/haber izi yok');
  // Roman yalnız en çok anılan üç seçimi yazar; muharebe izi başka büyük iz yokken görünür.
  assert(s1.hafiza.some(x => x.k.startsWith('meydan:'))); { const tekIz = copy(s1); tekIz.hafiza = tekIz.hafiza.filter(x => x.k.startsWith('meydan:')); assert(hayatRomani(tekIz).satirlar.some(x => x.k === 'roman.donum' && JSON.stringify(x.p).includes('md.title')), 'hayat romanında iz yok'); }
  // Ay dönümü: meydanı kazanan savaşı kazanır, sicil bir kez işler, hasar dünyaya geçer, ikinci muharebe açılmaz.
  let kazanilan = 0, kayip = 0;
  for (let i = 1; i <= 60; i++) {
    let s = fresh({ p: { kademe: 3 } }); s.rng_state = i * 7919; g.warEconomyTick(s); s.turn = 24; s = g.meydanBaslat(s, m.DUZENLER[i % 6]);
    while (!s.realmArmyWar.meydan.son) { const d = s.realmArmyWar.meydan; s = g.meydanEmir(s, i % 2 ? m.enIyiEmir(d, s.realmArmyWar.a.supplies) : m.subayEmri(copy(d), s.realmArmyWar.a.supplies)); }
    assert(s.player.health >= 1 && !s.player.dead); const d = s.realmArmyWar.meydan.son, once = copy(s), eskiHasar = g.warReportAt(s, 'Akşehir').region.damage;
    s.turn++; g.realmArmyTick(s); g.warEconomyTick(s);
    if (d.galip !== 'yok') { assert.equal(s.realmArmyWar.winner, d.galip === 'biz' ? 'a' : 'b'); assert.equal((s.player.zafer || 0) - (once.player.zafer || 0), d.galip === 'biz' ? 1 : 0); d.galip === 'biz' ? kazanilan++ : kayip++; assert.equal(s.realmArmyWar.a.troops, once.realmArmyWar.a.troops, 'kayıp iki kez alındı'); }
    else assert(s.realmArmyWar.winner, 'berabere günden sonra savaş sonuçlanmadı');
    assert(g.warReportAt(s, 'Akşehir').region.damage > eskiHasar || g.warReportAt(s, 'Akşehir').region.manpowerLoss > 0, 'bölge hasarı işlenmedi');
    const iki = copy(s); g.realmArmyTick(s); assert.equal(s.player.zafer, iki.player.zafer); assert(!g.canMeydan(s));
  }
  assert(kazanilan > 5 && kayip > 5);
  // Yarım kalan gün ay dönünce kapanır (kaçış yok), barışta da.
  let yarida = g.meydanEmir(g.meydanBaslat(sip), 'hat'); const barista = copy(yarida); yarida.turn++; g.realmArmyTick(yarida); assert(yarida.realmArmyWar.meydan.son && yarida.realmArmyWar.winner && yarida.history.some(e => e.type === 'meydan'));
  g.completeRealmAccord(barista, 'demirhan', 'aksehir', 'baris'); assert(barista.realmArmyWar.meydan.son && barista.realmArmyWar.peace && barista.realmArmyWar.a.troops < 900);
  // Er: üç karar, yara önceden yazılan aralıkta, ölüm yok, ay başına bir görev.
  for (let i = 1; i <= 60; i++) { let s = fresh({ p: { health: i % 3 ? 100 : 22 } }); s.rng_state = i * 104729; s = g.meydanBaslat(s); let n = 0;
    while (!s.realmArmyWar.meydan.son) { const h = ['hold', 'advance', 'rescue'][(i + n) % 3], [lo, hi] = m.erYaraAraligi(s.realmArmyWar.meydan, h, g.cepheKoruma(s.player), g.cepheBecerisi(s.player)), can = s.player.health; s = g.meydanManga(s, h); const y = s.realmArmyWar.meydan.gunluk[n].er.yara; assert(y >= lo && y <= hi, 'yara aralık dışı'); assert(s.player.health >= 1 && s.player.health === Math.max(1, can - y)); n++; }
    assert(n <= 3 && !s.player.dead); assert.equal(g.meydanManga(s, 'hold'), s); assert(!g.canServeArmy(s)); }
  // Silah arkadaşı: taşınırsa minnet, taşınmazsa yaralı döner; ölmez.
  const esli = fresh(); const es = Object.values(esli.pop.k).find(k => k.g === 'erkek' && k.ol == null && k.prof !== 'asker' && 2 - k.dy > 18); esli.player.silah_id = es.id; esli.relationships[es.id] = 15;
  const tasi = ['hold', 'rescue', 'hold'].reduce((s, h) => g.meydanManga(s, h), g.meydanBaslat(esli)), birak = ['hold', 'hold', 'hold'].reduce((s, h) => g.meydanManga(s, h), g.meydanBaslat(esli));
  assert(tasi.relationships[es.id] >= 25 && tasi.npc_state[es.id].anilar.some(x => x.tur === 'hayat_kurtarma')); assert(birak.pop.k[es.id].gz != null && birak.pop.k[es.id].ol == null); assert(esli.pop.k[es.id].gz == null, 'önceki kayıt değişti');
  // Hükümdar: sefer defteri meydanı izler; kazanılan gün fethe döner.
  let fetih = 0; for (let i = 1; i <= 20; i++) { let c = fresh({ p: { crowned: true, crownSeat: 'demirhan', money: 20000, crownAuthority: 75 } }); c.realmArmyWar = null; c.rng_state = i * 7919; c = g.launchCampaign(c, 'aksehir').state; c.crownCampaign.armies.a = a.makeArmy(1000, 65); c.crownCampaign.supplies = 100; for (let ay = 0; ay < 2; ay++) { c.turn++; g.crownCampaignTick(c); } assert(c.history.some(e => e.k === 'md.ev.yakin'), 'haber verilmedi'); assert(g.canMeydan(c)); c = g.meydanBaslat(c, 'kama'); while (!c.crownCampaign.armies.meydan.son) c = g.meydanEmir(c, m.enIyiEmir(c.crownCampaign.armies.meydan, c.crownCampaign.armies.a.supplies)); const gun = c.crownCampaign.armies.meydan.son.galip; c.turn++; g.crownCampaignTick(c); assert.equal(c.crownCampaign, null); const aldi = (c.player.crownConquests || []).includes('aksehir'); if (gun !== 'yok') assert.equal(aldi, gun === 'biz'); if (aldi) fetih++; }
  assert(fetih > 0);
  // Vâris: yarım muharebe temiz kapanır, aynı savaşta yeniden açılmaz.
  const ata = g.meydanEmir(g.meydanBaslat(sip), 'hat'), mir = m.meydanMiras(ata.realmArmyWar, ata.turn); assert.equal(mir.son.galip, 'yok'); assert.equal(mir.tur, 0); assert.equal(m.meydanMiras({ ...ata.realmArmyWar, meydan: undefined }, 5), undefined);
  // Bozuk kayıt yalnız muharebeyi düşürür.
  for (const boz of [{}, { ...s1.realmArmyWar.meydan, saf: [1, NaN, 3] }, { ...s1.realmArmyWar.meydan, niyet: 'yok' }, 5]) { const s = copy(s1); s.realmArmyWar.meydan = boz; const t = g.migrate(s); assert(t.realmArmyWar && !t.realmArmyWar.meydan); }
  // Metin: altı dil, aynı değişkenler, kısalık sınırı.
  for (const lang of ['tr', 'en', 'es', 'pt', 'ar', 'ru']) for (const [k, v] of Object.entries(MEYDAN_METIN.tr)) { const x = MEYDAN_METIN[lang][k]; assert(x, lang + ':' + k); assert.deepEqual([...new Set(x.match(/%\d/g) || [])].sort(), [...new Set(v.match(/%\d/g) || [])].sort(), lang + ':' + k); const soz = x.split(/\s+/).length; if (/^md\.(emir\..+\.a|er\.)/.test(k)) assert(soz <= 8, `${lang}:${k} uzun`); if (k.startsWith('md.s.')) assert(soz <= 12, `${lang}:${k} uzun`); }
  console.log('MEYDAN: ' + kalem.join(' · ') + ' · tohum, yarıda kapanma, tek sefer, er sınırı, silah arkadaşı, sefer, barış, vâris, onarım ve altı dil temiz.');
})().catch(e => { console.error(e); process.exitCode = 1; });
