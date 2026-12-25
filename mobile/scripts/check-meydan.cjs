// Meydan günü: oyuna bağlı akış (açılış, kayıt, yarıda sürdürme, tek sonuç, kancalar, vâris, eski kayıt göçü, altı dil).
// Muharebenin dengesi ve belirlenimciliği: check-meydan-sim.cjs.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
(async () => {
  const built = await esbuild.build({ stdin: { contents: 'export * as g from "./lib/game"; export * as a from "./lib/army"; export * as m from "./lib/meydan"; export * as q from "./lib/meydan-sim"; export {MEYDAN_METIN} from "./lib/i18n-meydan"; export {hayatRomani} from "./lib/roman";', resolveDir: root, loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@react-native-async-storage/async-storage': path.join(root, 'scripts/_smoke/as-stub.cjs') },
    plugins: [{ name: 'meydan-check-only', setup(b) { b.onLoad({ filter: /[/\\]lib[/\\]game\.ts$/ }, ({ path: file }) => ({ contents: fs.readFileSync(file, 'utf8') + '\nexport {realmArmyTick, crownCampaignTick, warEconomyTick, completeRealmAccord};', loader: 'ts' })); } }] });
  const box = { exports: {} }; new Function('module', 'exports', 'require', built.outputFiles[0].text)(box, box.exports, require);
  const { g, a, m, q, MEYDAN_METIN, hayatRomani } = box.exports, copy = structuredClone, json = (x) => JSON.parse(JSON.stringify(x));
  const fresh = (o = {}) => {
    const s = g.newGame('Meydan', 'Kontrol', 'erkek'); s.rng_state = o.rng || 7; s.turn = 24;
    Object.assign(s.player, { age: 25, base_age: 23, profession: 'asker', health: 100, home_name: 'Demirhan', location_name: 'Demirhan', kademe: 1 }, o.p);
    s.realmArmyWar = { id: 'realm:1:22:demirhan:aksehir', attacker: 'demirhan', defender: 'aksehir', started: 22, lastTick: 24, month: 2, goal: 'raid', a: a.makeArmy(900), b: a.makeArmy(900), service: o.p?.crowned ? undefined : { side: 'a', generation: s.player.generation || 1, joined: 22, rounds: 0, enemy: 'press' } };
    return s;
  };
  const mey = s => s.realmArmyWar.meydan;
  /** Ekranın yaptığı: kayıttan aç, emirleri zamanında ver, bitince yaz. karar(sim) → emir ya da null. */
  const oyna = (s, karar, kes) => {
    let sim = m.meydanYurut(mey(s)), gunluk = [...mey(s).gunluk];
    while (!sim.son) {
      const e = karar && karar(sim, gunluk); if (e) { gunluk.push(e); q.emirVer(sim, e); if (sim.son) break; }
      q.simAdim(sim);
      if (kes && sim.t % kes === 0 && !sim.son) { s = g.migrate(json(g.meydanKaydet(s, gunluk, sim.t))); assert(g.meydanSuren(s), 'yarım gün kayıptan sonra sürmüyor'); sim = m.meydanYurut(mey(s)); gunluk = [...mey(s).gunluk]; }
    }
    return { s: g.meydanBitir(s, sim, gunluk), sim, gunluk, once: s };
  };
  const mangaKarar = (h) => (sim, gu) => sim.t % 50 === 0 && sim.t && sim.t < 1200 ? { t: sim.t, b: [sim.ben], e: 'manga', h: h == null ? (gu.length % 3) : h } : null;
  const boruKarar = (sim) => sim.manga.cagri >= 0 && sim.t - sim.manga.son >= 30 ? { t: sim.t, b: [sim.ben], e: 'manga', h: sim.manga.cagri } : null; // boruyu dinleyen er
  const birlikKarar = (sim) => { const b = sim.b[sim.ben], on = sim.b.filter(e => e.yan && q.sagMi(e) && e.gorunur); return q.sagMi(b) && on.length && (sim.t === 200 || sim.t === 600) ? { t: sim.t, b: [b.i], e: 'saldir', h: on.sort((x, y) => Math.hypot(x.x - b.x, x.y - b.y) - Math.hypot(y.x - b.x, y.y - b.y))[0].i } : null; };
  const merkezKarar = (sim) => { if (sim.t === 20) return { t: 20, b: [sim.ben], e: 'git', x: 0, y: -14 }; const b = sim.b[sim.ben], e = sim.t >= 200 && sim.t % 80 === 0 && q.sagMi(b) && sim.b.filter(e => e.yan && q.sagMi(e) && e.gorunur && e.temas).sort((x, y) => Math.hypot(x.x - b.x, x.y - b.y) - Math.hypot(y.x - b.x, y.y - b.y))[0]; return e ? { t: sim.t, b: [b.i], e: 'saldir', h: e.i } : null; }; // beyin verdiği kanadı bırakıp ortaya yüklenen sipahi

  // ── Açılış, rütbe, kapılar ──
  const erS = fresh(), sip = fresh({ p: { kademe: 3 } }), bey = fresh({ p: { crowned: true, crownSeat: 'demirhan' } });
  assert.equal(g.meydanRol(erS), 'manga'); assert(['birlik', 'kol'].includes(g.meydanRol(sip))); assert.equal(g.meydanRol(bey), 'ordu'); assert.equal(g.meydanHali(erS), 'acik'); assert(g.canMeydan(erS));
  for (const yama of [{ profession: 'çiftçi' }, { health: 10 }, { dead: true }, { jail: { left: 2 } }, { battle_turn: 24 }]) { const s = fresh(); Object.assign(s.player, yama); assert(!g.canMeydan(s), JSON.stringify(yama)); assert.equal(g.meydanBaslat(s), s); assert.equal(g.meydanBirak(s), s); }
  for (const ay of [0, 1]) { const s = fresh(); s.realmArmyWar.month = ay; assert(!g.canMeydan(s)); assert.equal(g.meydanHali(s), ay ? 'yakin' : null); }
  const acik = g.meydanBaslat(sip); assert(!mey(sip), 'önceki kayıt değişti'); assert.deepEqual(json(g.meydanBaslat(sip)), json(acik), 'açılış zarı kararsız'); assert.equal(g.meydanBaslat(acik), acik, 'ikinci kez açıldı');
  // Yetki: er orduya, sipahi başkasının bölüğüne emir veremez; hükümdarın hepsi elinde.
  for (const [s, n] of [[erS, 0], [sip, 1]]) { const sim = m.meydanYurut(mey(g.meydanBaslat(s))), el = q.komutaBirlikleri(sim); if (!n) assert(el.length <= 1); else if (g.meydanRol(s) === 'birlik') assert.equal(el.length, 1); const el2 = sim.b.find(b => !b.yan && !el.includes(b.i) && b.i !== sim.ben), yer = [el2.emir, el2.hx, el2.hy]; q.emirVer(sim, { t: 0, b: [el2.i], e: 'git', x: 20, y: -30 }); assert.deepEqual([el2.emir, el2.hx, el2.hy], yer, 'yetkisiz birlik emir aldı'); }
  { const sim = m.meydanYurut(mey(g.meydanBaslat(bey))); assert.equal(q.komutaBirlikleri(sim).length, sim.b.filter(b => !b.yan).length); }

  // ── Kayıt: arada kapatıp açmak hiçbir şeyi değiştirmez, sonuç bir kez yazılır ──
  for (const [ad, s0, k] of [['er', erS, mangaKarar()], ['sipahi', sip, birlikKarar], ['izleyen', sip, null]]) {
    const b = g.migrate(json(g.meydanBaslat(s0))), tam = oyna(b, k), kesik = oyna(b, k, 330);
    assert.deepEqual(json(kesik.s.realmArmyWar), json(tam.s.realmArmyWar), ad + ': yeniden açınca sonuç değişti'); assert.deepEqual(json(kesik.s.player), json(tam.s.player), ad);
    assert.equal(g.meydanBitir(tam.s, tam.sim, tam.gunluk), tam.s, 'biten gün yeniden yazıldı'); assert.equal(g.meydanKaydet(tam.s, [], 9999), tam.s); assert.equal(g.meydanBirak(tam.s), tam.s); assert(!g.canMeydan(tam.s)); assert(!g.canServeArmy(tam.s), 'meydandan sonra aynı ay cephe görevi'); assert.equal(g.meydanHali(tam.s), 'bitti');
    assert(!mey(tam.s).k && !mey(tam.s).gunluk.length, 'biten günün günlüğü kayıtta kaldı'); assert(tam.s.realmArmyWar.a.troops < 900 && tam.s.realmArmyWar.b.troops < 900 && tam.s.realmArmyWar.a.supplies < 80);
  }
  { const k = g.meydanKaydet(acik, [], 300); assert.equal(g.meydanKaydet(k, [], 200), k, 'zaman geri alındı'); assert.equal(g.meydanKaydet(k, [], 300), k);
    const yabanci = m.subaylaraBirak(m.meydanYurut({ ...mey(acik), k: { ...mey(acik).k, tohum: 5 } })); assert.equal(g.meydanBitir(acik, yabanci, []), acik, 'başka muharebenin sonucu yazıldı'); assert.equal(g.meydanBitir(acik, m.meydanYurut(mey(acik)), []), acik, 'bitmemiş gün yazıldı'); }
  { const buyuk = json(g.meydanKaydet(acik, Array.from({ length: 900 }, (_, i) => ({ t: i, b: [1], e: 'tut' })), 900)); assert(mey(buyuk).gunluk.length <= m.EN_COK_EMIR && JSON.stringify(mey(buyuk)).length < 30000); assert(g.meydanSuren(g.migrate(buyuk)), 'uzun günlük düştü'); }

  // ── Günlük, haber, roman ──
  const son1 = oyna(acik, birlikKarar).s, r1 = mey(son1).son;
  assert(son1.history.some(e => e.type === 'meydan' && e.k === 'md.ev.' + r1.galip) && son1.history.some(e => (e.k || '').startsWith('md.haber') && e.scope === 'makro'), 'günlük/haber izi yok'); assert(son1.history.every(e => !(e.k || '').startsWith('md.') || MEYDAN_METIN.tr[e.k]), 'günlük anahtarı çevirisiz');
  { const tekIz = copy(son1); tekIz.hafiza = tekIz.hafiza.filter(x => x.k.startsWith('meydan:')); assert(tekIz.hafiza.length && hayatRomani(tekIz).satirlar.some(x => x.k === 'roman.donum' && JSON.stringify(x.p).includes('md.title')), 'hayat romanında iz yok'); }

  // ── Ay dönümü: meydanı kazanan savaşı kazanır; sicil bir kez; "Subaylara bırak" aynı yoldan ──
  const say = { biz: 0, dusman: 0, yok: 0 }, bes = { uydu: 0, iyi: 0, azar: 0 };
  for (let i = 1; i <= 24; i++) {
    let s = fresh({ rng: i * 7919, p: { kademe: 3 } }); g.warEconomyTick(s); s.turn = 24; const bas = copy(s.player); s = i % 3 ? oyna(g.meydanBaslat(s), i % 3 === 1 ? birlikKarar : merkezKarar).s : g.meydanBirak(s);
    const d = mey(s).son; say[d.galip]++; assert(s.player.health >= 1 && !s.player.dead); if (d.galip === 'biz') assert(s.player.fame >= bas.fame + 4 || s.player.fame >= 100); assert(s.player.career_xp > (bas.career_xp || 0));
    for (const k of Object.keys(bes)) if (s.history.some(e => e.k === 'md.ev.bey.' + k)) { bes[k]++; assert(i % 3, 'subaylara bırakana bey emri hükmü'); }
    const once = copy(s), eski = g.warReportAt(s, 'Akşehir').region.damage; s.turn++; g.realmArmyTick(s); g.warEconomyTick(s);
    if (d.galip !== 'yok') { assert.equal(s.realmArmyWar.winner, d.galip === 'biz' ? 'a' : 'b'); assert.equal((s.player.zafer || 0) - (once.player.zafer || 0), d.galip === 'biz' ? 1 : 0); assert.equal(s.realmArmyWar.a.troops, once.realmArmyWar.a.troops, 'kayıp iki kez alındı'); } else assert(s.realmArmyWar.winner, 'berabere günden sonra savaş sonuçlanmadı');
    assert(g.warReportAt(s, 'Akşehir').region.damage > eski || g.warReportAt(s, 'Akşehir').region.manpowerLoss > 0, 'bölge hasarı işlenmedi'); const iki = copy(s); g.realmArmyTick(s); assert.equal(s.player.zafer, iki.player.zafer); assert(!g.canMeydan(s));
  }
  assert(say.biz > 3 && say.dusman > 3, JSON.stringify(say)); assert(bes.uydu && bes.azar, JSON.stringify(bes));
  // Yarım kalan gün ay dönünce ve barışta subayların emriyle kapanır: kapatmak yenilgiden kaçış değildir.
  { let y = g.meydanKaydet(acik, [], 400); const baris = copy(y), beklenen = g.meydanBirak(y); y.turn++; g.realmArmyTick(y); assert(mey(y).son && y.realmArmyWar.winner && y.history.some(e => e.type === 'meydan')); assert.equal(mey(y).son.galip, mey(beklenen).son.galip, 'kapatmak sonucu değiştirdi'); g.completeRealmAccord(baris, 'demirhan', 'aksehir', 'baris'); assert(mey(baris).son && baris.realmArmyWar.peace && baris.realmArmyWar.a.troops < 900); }
  // Er: ölüm yok, çok basmak kazandırmaz.
  for (let i = 1; i <= 12; i++) { const s = oyna(g.meydanBaslat(fresh({ rng: i * 104729, p: { health: i % 3 ? 100 : 22 } })), mangaKarar(i % 4 === 3 ? undefined : i % 4)).s; assert(s.player.health >= 1 && !s.player.dead && !g.canServeArmy(s)); const [uyum, boru] = mey(s).son.manga; assert(uyum <= boru); }
  { const f = k => { const s = oyna(g.meydanBaslat(erS), k).s.player, e = erS.player; return s.honor + s.reputation + s.fame - e.honor - e.reputation - e.fame; }; const cok = f(sim => sim.t % 5 === 0 ? { t: sim.t, b: [sim.ben], e: 'manga', h: sim.t % 3 } : null); const dinle = f(boruKarar); assert(cok <= 5 && dinle >= cok, `çok basmak ${cok}, boruyu dinlemek ${dinle}`); }
  // Silah arkadaşı: taşınırsa minnet; bölük kan verdiyse yaralı döner; ölmez.
  { const esli = fresh(), es = Object.values(esli.pop.k).find(k => k.g === 'erkek' && k.ol == null && k.prof !== 'asker' && 2 - k.dy > 18); esli.player.silah_id = es.id; esli.relationships[es.id] = 15; const hal = {};
    for (let i = 1; i <= 14; i++) { const s0 = copy(esli); s0.rng_state = i * 7907; const s = oyna(g.meydanBaslat(s0), i % 2 ? boruKarar : mangaKarar(0)).s, h = mey(s).yoldasHal; hal[h] = (hal[h] || 0) + 1; assert.equal(s.pop.k[es.id].ol, undefined); if (h === 'kurtuldu') assert(s.relationships[es.id] >= 25 && s.npc_state[es.id].anilar.some(x => x.tur === 'hayat_kurtarma')); if (h === 'yarali') assert(s.pop.k[es.id].gz != null); assert(esli.pop.k[es.id].gz == null); }
    assert(hal.kurtuldu, 'taşınan yoldaş yok ' + JSON.stringify(hal)); }
  // Hükümdar: sefer defteri meydanı izler; kazanılan gün fethe döner; çekilme borusu günü düşmana verir.
  let fetih = 0; const SEFER = 10;
  for (let i = 1; i <= SEFER; i++) { let c = fresh({ rng: i * 7919, p: { crowned: true, crownSeat: 'demirhan', money: 20000, crownAuthority: 75 } }); c.realmArmyWar = null; c = g.launchCampaign(c, 'aksehir').state; c.crownCampaign.armies.a = a.makeArmy(i % 2 ? 1300 : 900, 65); c.crownCampaign.supplies = 100;
    for (let ay = 0; ay < 2; ay++) { c.turn++; g.crownCampaignTick(c); } assert(c.history.some(e => e.k === 'md.ev.yakin'), 'haber verilmedi'); assert(g.canMeydan(c)); c = g.meydanBaslat(c);
    if (i === SEFER) { const w = c.crownCampaign.armies, sim = m.meydanYurut(w.meydan, 0); for (let k = 0; k < 200; k++) q.simAdim(sim); q.boruCal(sim); c = g.meydanBitir(c, sim, []); assert.equal(c.crownCampaign.armies.meydan.son.galip, 'dusman'); } else c = g.meydanBirak(c);
    const gun = c.crownCampaign.armies.meydan.son.galip; assert(!c.player.dead); c.turn++; g.crownCampaignTick(c); assert.equal(c.crownCampaign, null); const aldi = (c.player.crownConquests || []).includes('aksehir'); if (gun !== 'yok') assert.equal(aldi, gun === 'biz'); if (aldi) fetih++; }
  assert(fetih > 0);
  // Vâris: yarım muharebe temiz kapanır, aynı savaşta yeniden açılmaz.
  { const mir = m.meydanMiras(copy(acik.realmArmyWar), acik.turn); assert.equal(mir.son.galip, 'yok'); assert.equal(mir.tur, 0); assert.equal(m.meydanMiras({ ...acik.realmArmyWar, meydan: undefined }, 5), undefined); }

  // ── Eski safhalı kayıt (v1) ve bozuk kayıt ──
  const eski = (o) => ({ v: 1, tur: 24, nesil: 1, taraf: 'a', rol: 'komutan', rng_state: 991, arazi: 'ova', duzen: 'hat', dusman: 'kama', kesif: 1, niyet: 'hucum', saf: [80, 70, 90], dsaf: [60, 80, 75], gunluk: [{ e: 'hat', n: 'hucum' }, { e: 'ok', n: 'kanat' }], ...o });
  for (const [s0, rol, yeni] of [[sip, 'komutan', g.meydanRol(sip)], [erS, 'er', 'manga']]) { const s = copy(s0); s.realmArmyWar.meydan = eski({ rol }); const t = g.migrate(json(s)); assert.equal(mey(t).v, 2); assert.equal(mey(t).rol, yeni); assert(g.meydanSuren(t), 'eski yarım savaş açılmadı'); assert.deepEqual(json(g.migrate(json(t)).realmArmyWar), json(t.realmArmyWar), 'göç kararsız'); const b = g.meydanBirak(t); assert(mey(b).son); b.turn++; g.realmArmyTick(b); assert(b.realmArmyWar.winner); }
  { const s = copy(sip); s.realmArmyWar.meydan = eski({ son: { galip: 'biz', bozgun: true, kayip: 0.08, dkayip: 0.2 } }); const t = g.migrate(json(s)); assert.equal(mey(t).son.galip, 'biz'); assert(!g.canMeydan(t)); t.turn++; g.realmArmyTick(t); assert.equal(t.realmArmyWar.winner, 'a', 'eski bitmiş gün savaşı bağlamadı'); }
  { const y = g.meydanKaydet(acik, [{ t: 10, b: [1], e: 'tut' }], 50); for (const boz of [{}, 5, eski({ rng_state: 'x' }), { ...mey(y), k: { ...mey(y).k, yer: 'ay' } }, { ...mey(y), t: NaN }, { ...mey(y), gunluk: [{ t: 1, b: 'x', e: 'tut' }] }, { ...mey(y), gunluk: [{ t: 99, b: [1], e: 'tut' }] }, { ...mey(y), k: { ...mey(y).k, er: [1, Infinity] } }]) { const s = copy(y); s.realmArmyWar.meydan = boz; const t = g.migrate(s); assert(t.realmArmyWar && !mey(t), JSON.stringify(boz).slice(0, 80)); } }

  // ── Metin: altı dil, aynı değişkenler, kısalık, cinsiyetsiz hitap ──
  let n = 0; for (const lang of ['tr', 'en', 'es', 'pt', 'ar', 'ru']) for (const [k, v] of Object.entries(MEYDAN_METIN.tr)) { const x = MEYDAN_METIN[lang][k]; n++; assert(x, lang + ':' + k); assert.deepEqual([...new Set(x.match(/%\d/g) || [])].sort(), [...new Set(v.match(/%\d/g) || [])].sort(), lang + ':' + k); const soz = x.split(/\s+/).length; assert(soz <= (k.startsWith('cm.e.') ? 2 : k.startsWith('cm.') ? 13 : 24), `${lang}:${k} uzun (${soz})`); }
  console.log(`MEYDAN GÜNÜ: 24 savaş (biz ${say.biz}, düşman ${say.dusman}, berabere ${say.yok}) · bey emri ${JSON.stringify(bes)} · ${fetih}/${SEFER} sefer fetih · yarıda sürdürme, tek sonuç, yetki, er sınırı, silah arkadaşı, barış, vâris, eski kayıt göçü, bozuk kayıt ve altı dil (${n} metin) temiz.`);
})().catch(e => { console.error(e); process.exitCode = 1; });
