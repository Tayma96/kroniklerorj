// Savaşın sonucu: ganimet meydandan çıkar, pay bir kez ödenir, her sonucun izi ve sonraki adımı vardır, ölü kanca yoktur.
//   node scripts/_smoke/savas-sonuc-check.cjs
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), esbuild = require('esbuild'), root = path.resolve(__dirname, '../..');
(async () => {
  const b = await esbuild.build({ stdin: { contents: 'export * as g from "./lib/game"; export * as a from "./lib/army"; export * as m from "./lib/meydan"; export * as q from "./lib/meydan-sim"; export * as n from "./lib/ganimet"; export * as ms from "./lib/month-scene"; export {FLOW_METIN} from "./lib/i18n-flow";', resolveDir: root }, absWorkingDir: root, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', alias: { '@react-native-async-storage/async-storage': path.join(root, 'scripts/_smoke/as-stub.cjs') },
    plugins: [{ name: 'x', setup(b) { b.onLoad({ filter: /[/\\]lib[/\\]game\.ts$/ }, ({ path: f }) => ({ contents: fs.readFileSync(f, 'utf8') + '\nexport {realmArmyTick, crownCampaignTick, warEconomyTick, crownArmies, askerGonlu, esaretTiki};', loader: 'ts' })); } }] });
  const box = { exports: {} }; new Function('module', 'exports', 'require', b.outputFiles[0].text)(box, box.exports, require); const { a, m, q, n, ms, FLOW_METIN } = box.exports, g = { ...box.exports.g, ...ms }, json = x => JSON.parse(JSON.stringify(x)), copy = structuredClone;
  const ROL = { er: { kademe: 1 }, sipahi: { kademe: 3 }, kol: { kademe: 3, reputation: 60, horse: true, horse_name: 'Yel' }, hukumdar: { crowned: true, crownSeat: 'demirhan', crownAuthority: 60, money: 4000 } };
  const fresh = (rng, p, bizA = 900, onB = 900) => {
    const s = g.newGame('Sonuç', 'Kontrol', 'erkek'); s.rng_state = rng * 7919; s.turn = 24; Object.assign(s.player, { age: 25, base_age: 23, profession: 'asker', health: 100, home_name: 'Demirhan', location_name: 'Demirhan', kademe: 1, money: 100 }, p);
    const sav = !!p.crowned; s.realmArmyWar = { id: 'realm:1:22:demirhan:aksehir', attacker: sav ? 'aksehir' : 'demirhan', defender: sav ? 'demirhan' : 'aksehir', started: 22, lastTick: 24, month: 2, goal: 'raid', a: a.makeArmy(sav ? onB : bizA), b: a.makeArmy(sav ? bizA : onB), service: sav ? undefined : { side: 'a', generation: s.player.generation || 1, joined: 22, rounds: 0, enemy: 'press' } };
    g.warEconomyTick(s); return s;
  };
  const war = s => s.realmArmyWar, hz = (s, id) => s.diplomacy.rulers[id].treasury, olay = (s, on) => s.history.slice(on.history.length).map(e => e.k), ozet = s => json([s.player.money, s.player.inventory, s.player.reputation, s.player.honor, s.player.crownAuthority, !!s.player.horse, s.player.asker_gonlu ?? 0]);
  const say = { biz: 0, dusman: 0, sancak: 0, at: 0, esya: 0 }, izler = new Set();

  // ── Rütbe × sonuç: pay sınırı, tek ödeme, kayıt, iz, sonraki adım ──
  for (const [rol, p] of Object.entries(ROL)) for (let i = 1; i <= 14; i++) {
    const s0 = fresh(i, p, i > 9 ? 1150 : 900), acik = g.meydanBaslat(s0), s = g.meydanBirak(acik), w = war(s), M = w.meydan, son = M.son, r = M.rol, ks = n.PAY_KARARLARI[r], [biz, on] = p.crowned ? [w.defender, w.attacker] : [w.attacker, w.defender], x = olay(s, s0);
    say[son.galip]++; x.forEach(k => izler.add(k)); assert(x.length, `${rol}/${son.galip}: iz yok`); assert.equal(s.player.savas_kan, son.kayip, 'günün kaybı yılın hesabına geçmedi');
    assert.deepEqual(json(g.meydanBirak(g.meydanBaslat(s0))), json(s), 'aynı gün başka ganimet verdi'); assert.equal(g.meydanBirak(s), s, 'aynı savaş ikinci kez kapandı');
    if (son.galip !== 'biz') { assert(!M.gan && !M.pay && !g.bekleyenPay(s), 'kazanılmayan gün ganimet verdi'); assert(!('silah_kaybi' in s.player)); assert.deepEqual(s.player.inventory, s0.player.inventory, 'yenilgi eşya aldı'); assert.equal(s.player.money, s0.player.money, 'yenilgi günü para aldı'); }
    else {
      const G = M.gan, P = M.pay, inf = g.inflationFactor(s0), hepsi = n.ganimetDegeri(G) * inf, kat = r === 'ordu' ? n.HAZINE_KATI : 1, bey = r === 'ordu' ? 0 : hz(s, biz) - hz(s0, biz);
      assert(G && P && P.akce > 0 && Object.values(G).every(v => v === true || v >= 0)); assert(P.akce * kat + Math.max(0, bey) <= hepsi, 'paylar ganimeti aştı'); assert(G.silah <= s0.realmArmyWar[p.crowned ? 'a' : 'b'].troops && G.at <= G.silah, 'ganimet ordudan büyük');
      assert(hz(s, on) >= 0 && hz(s, on) <= hz(s0, on), 'yenilen bey zenginleşti'); if (G.sancak) { say.sancak++; assert.equal(s.player.sancaklar || 0, r === 'manga' ? 0 : 1); assert(x.includes('sv.sancak')); } if (P.at) { say.at++; assert(!s0.player.horse && r !== 'manga'); } if (P.esya) { say.esya++; assert(!(s0.player.inventory[P.esya] > 0), 'elinde olan verildi'); }
      assert.equal(g.bekleyenPay(s), w); const y = g.migrate(json(s)); assert.deepEqual(json(war(y).meydan), json(M), 'kayıt payı değiştirdi');
      for (const k of ['al', 'aile', 'besli', 'asker', 'hazine']) {
        const t = g.ganimetKarari(s, k); if (!ks.includes(k)) { assert.equal(t, s, `${r} için ${k} geçmemeli`); continue; }
        izler.add(olay(t, s)[0]); assert.equal(olay(t, s).length, 1, 'kararın tek izi olmalı'); assert.deepEqual(ozet(g.ganimetKarari(y, k)), ozet(t), 'yüklenen kayıt başka ödedi');
        for (const k2 of ks) { assert.equal(g.ganimetKarari(t, k2), t, 'pay iki kez ödendi'); const t2 = g.migrate(json(t)); assert.deepEqual(json(g.ganimetKarari(t2, k2)), json(t2), 'yükleyince yeniden ödedi'); }
        assert.equal(t.player.money - s.player.money, k === 'al' || k === 'besli' ? P.akce : k === 'hazine' ? P.akce * n.HAZINE_KATI : 0); if (k === 'asker' || k === 'hazine') assert.equal(t.player.asker_gonlu, k === 'asker' ? 1 : -1);
        const son1 = copy(t); g.realmArmyTick(son1); assert(son1.player.inventory && olay(son1, t).every(e => !/^sv\.pay/.test(e)), 'ay dönümü ikinci kez ödedi');
      }
      // Karar verilmeden ay döner: olağan pay kendiliğinden, bir kez
      const d = copy(s); d.turn++; g.realmArmyTick(d); assert(war(d).winner, 'savaş kapanmadı'); assert.equal(olay(d, s).filter(k => /^sv\.pay/.test(k)).length, 1); assert.deepEqual(d.player.inventory, g.ganimetKarari(s, ks[0]).player.inventory);
      const v = copy(s); v.player.generation = (v.player.generation || 1) + 1; assert(!g.bekleyenPay(v)); assert.equal(g.ganimetKarari(v, ks[0]), v, 'vâris başkasının payını aldı');
    }
    // Sonraki adım: ay dönünce savaş kapanır, iki bey arasında bir yıl barış yazılır
    const d = copy(s); d.turn++; g.realmArmyTick(d); assert(war(d).winner && g.meydanSuren(d) === null); assert(d.warWorld.truces[[biz, on].sort().join('|')] >= d.turn + 11, 'savaştan sonra barış yok'); olay(d, s).forEach(k => izler.add(k));
    // Yarım gün: ayı çevirmek yenilgiden kaçış değildir
    const kac = copy(acik); kac.turn++; g.realmArmyTick(kac); assert.deepEqual(war(kac).meydan.son, son, 'ayı çevirince başka sonuç'); assert.equal(kac.player.health <= s0.player.health, true); assert.equal((kac.player.bozgun || 0) + (kac.player.zafer || 0) > 0 || !p.crowned, true, 'hükümdarın günü sicile yazılmadı');
  }
  assert(say.biz >= 12 && say.dusman >= 12 && say.at && say.esya, JSON.stringify(say));

  // ── Boru: düzenli çekiliş ordu, söz ve hazine kurtarır ──
  let boru = 0; for (let i = 1; i <= 12 && boru < 4; i++) {
    const s0 = fresh(i, ROL.hukumdar), s = g.meydanBaslat(s0), boz = g.meydanBirak(s); if (war(boz).meydan.son.galip !== 'dusman') continue;
    const sim = m.meydanYurut(war(s).meydan), gu = []; while (sim.t < 500 && !sim.son) q.simAdim(sim); if (sim.son) continue; q.boruCal(sim); const e = g.meydanBitir(s, sim, gu), M = war(e).meydan; if (M.son.sebep !== 'boru') continue; boru++; assert(!M.gan);
    const ay = z => { const d = copy(z); d.turn++; g.realmArmyTick(d); return d; }, x = ay(e), y = ay(boz); assert(olay(x, e).includes('sv.geri.sinir')); assert(x.player.crownAuthority > y.player.crownAuthority && x.player.money > y.player.money, 'boru bozgundan ucuz değil'); assert(hz(x, 'aksehir') > hz(e, 'aksehir'), 'akının akçesi buharlaştı'); olay(x, e).forEach(k => izler.add(k));
  }
  assert(boru >= 2, 'boru denenmedi');

  // ── Sefer: fethin akçesi yenilen beyin hazinesinden çıkar ──
  let fetih = 0, yarim = 0; for (let i = 1; i <= 8; i++) {
    let s = fresh(i, { ...ROL.hukumdar, money: 20000, crownAuthority: 75 }); s.realmArmyWar = null; s = g.launchCampaign(s, 'aksehir').state; s.crownCampaign.armies.a = a.makeArmy(1300, 65); s.crownCampaign.supplies = 100; if (i % 3 === 0) s.diplomacy.rulers.aksehir.treasury = 120;
    assert(s.marketEvent?.key === 'savas', 'sancak açıldı, pazar duymadı'); for (let ay = 0; ay < 2; ay++) { s.turn++; g.crownCampaignTick(s); } s = g.meydanBaslat(s);
    if (i === 8) { const sim = m.meydanYurut(s.crownCampaign.armies.meydan); while (sim.t < 300) q.simAdim(sim); q.boruCal(sim); s = g.meydanBitir(s, sim, []); } else s = g.meydanBirak(s);
    const gun = s.crownCampaign.armies.meydan, once = hz(s, 'aksehir'), para = s.player.money, y = s.player.crownConquests?.length || 0, ot = s.player.crownAuthority, on = copy(s); s.turn++; g.crownCampaignTick(s); olay(s, on).forEach(k => izler.add(k));
    if ((s.player.crownConquests?.length || 0) > y) { fetih++; const kazanc = s.player.money - para - (gun.pay && !on.crownCampaign.armies.meydan.karar ? gun.pay.akce : 0); assert(kazanc <= once, 'olmayan hazine yağmalandı'); assert.equal(once - hz(s, 'aksehir'), kazanc, 'fetih akçesi yoktan geldi'); }
    else if (gun.son.sebep === 'boru') { yarim++; assert(olay(s, on).includes('sv.geri.sefer')); assert.equal(ot - s.player.crownAuthority, 6); assert.equal(s.player.health, on.player.health, 'düzenli dönen hükümdar yaralandı'); }
  }
  assert(fetih >= 3 && yarim === 1, `fetih ${fetih}, yarım sefer ${yarim}`);

  // ── Bozgunun kişisel bedeli: yalnız dağılan birlikte, görünen ihtimalle; esaret tek karar, en çok üç ay ──
  let bozgun = 0, yitik = 0, esir = 0, geri = 0; const yollar = new Set(), don = { equipped: { silah: 'kilic', zirh: 'deri_zirh' }, equipped_q: { silah: 'usta' }, horse: true, horse_name: 'Yel', money: 400 };
  for (let i = 1; i <= 110 && (esir < 4 || geri < 1 || yitik < 5); i++) {
    const s0 = fresh(i, { kademe: 3, ...copy(don) }, 760, 1000), s = g.meydanBirak(g.meydanBaslat(s0)), M = war(s).meydan, P = s.player; if (M.son.galip !== 'dusman') { assert(!M.bedel && !P.tutsak); continue; }
    if (!(M.son.kirik && M.son.sebep === 'bozgun')) { assert(!M.bedel, 'düzenini koruyan bedel ödedi'); continue; } bozgun++; assert.deepEqual(json(g.migrate(json(s)).player.tutsak ?? null), json(P.tutsak ?? null)); if (!M.bedel) continue;
    if (M.bedel.at || M.bedel.esya) {
      yitik++; assert.equal([!P.horse, !P.equipped.silah, !P.equipped.zirh].filter(Boolean).length, 1, 'birden çok kayıp'); assert(P.yitik); izler.add(M.bedel.at ? 'sv.yitik.at' : 'sv.yitik.esya');
      const z = fresh(5, { kademe: 3, equipped: P.equipped, horse: P.horse, horse_name: P.horse_name, yitik: P.yitik }, 1500, 800), k = g.meydanBirak(g.meydanBaslat(z)); if (war(k).meydan.son.galip === 'biz') { const al = g.ganimetKarari(k, 'al'); geri++; izler.add(olay(al, k)[0]); assert(!al.player.yitik); if (M.bedel.at) assert.equal(al.player.horse_name, 'Yel'); else assert(al.player.inventory[M.bedel.esya] >= 1); }
      const ya = copy(s0); ya.player.yadigar = 'kilic'; ya.player.horse = false; ya.player.equipped.zirh = null; const yb = g.meydanBirak(g.meydanBaslat(ya)); assert(yb.player.equipped.silah === 'kilic', 'yadigâr yitirildi');
    }
    if (M.bedel.esir) {
      esir++; assert(P.tutsak && !P.dead); const w0 = copy(s); g.realmArmyTick(w0); assert(!g.canServeArmy(w0) && !g.canJoinArmy(w0)); let ay = g.advanceWithMonthScene(s, 1), sahne = ay.monthScene; assert.equal(sahne?.dilemma?.id, 'esir', 'esaret ayın kararı olmadı'); assert.deepEqual(json(g.migrate(json(ay)).monthScene), json(sahne));
      assert(sahne.dilemma.choices.length >= 2 && sahne.dilemma.choices.some(c => c.sans >= 25 && c.sans <= 65), 'kaçış şansı görünmüyor');
      for (const [no, y] of g.esirYollari(ay).entries()) { yollar.add(y); let t = g.chooseMonthDilemma(ay, sahne.id, no); assert.equal(g.chooseMonthDilemma(t, sahne.id, no), t, 'esaret iki kez karara bağlandı'); assert(t.player.health >= 1 && !t.player.dead); const e = olay(t, ay).filter(k => /esir/.test(k)); assert.equal(e.length, 1); izler.add(e[0]); if (y === 'fidye') assert.equal(ay.player.money - t.player.money, ay.player.tutsak.fidye); let n1 = 0; while (t.player.tutsak && n1 < 6) { n1++; t.turn++; g.esaretTiki(t); } assert(n1 <= 3, 'esaret üç ayı aştı'); }
      { const evli = copy(s), es = Object.values(evli.pop.k).find(k => k.ol == null && k.g !== evli.player.gender && evli.turn / 12 - k.dy > 18); es.es = '@'; const e1 = g.advanceWithMonthScene(evli, 1), no = g.esirYollari(e1).indexOf('hane'); assert(no >= 0 && e1.monthScene.dilemma.choices.length === 3, 'hane yolu kartta yok'); const t = g.chooseMonthDilemma(e1, e1.monthScene.id, no); assert(!t.player.tutsak && t.player.money === e1.player.money && olay(t, e1).includes('dil.esir.hane')); yollar.add('hane'); izler.add('dil.esir.hane'); }
      { const unut = copy(s); let n2 = 0; while (unut.player.tutsak && n2 < 9) { n2++; g.esaretTiki(unut); if (unut.player.tutsak) assert.deepEqual(json(g.migrate(json(unut)).player.tutsak), json(unut.player.tutsak)); } assert(n2 <= 4, 'karar verilmeyince esaret bitmedi'); }
      const fakir = copy(ay); fakir.player.money = 0; assert(g.esirYollari(fakir)[0] === 'emek'); const t = g.esirKarari(fakir, 0, false); assert.equal(t.player.tutsak.soz, 3); const c = g.work(t); if (c.player.money > 0) assert(olay(c, t).includes('sv.esir.pay')); izler.add('sv.esir.pay');
    }
  }
  assert(bozgun >= 12 && yitik >= 3 && esir >= 2 && geri >= 1, JSON.stringify({ bozgun, yitik, esir, geri }));

  // ── Yakının dönüşü, askerin gönlü, bozuk kayıt ──
  assert.equal(g.savasKayipSansi(undefined), 0.15); assert.equal(g.savasKayipSansi(0.15), 0.15); assert(g.savasKayipSansi(0.3) > 0.15 && g.savasKayipSansi(0.02) < 0.15 && g.savasKayipSansi(9) <= 0.27);
  for (const z of [1, -1]) { const s = fresh(3, ROL.hukumdar); s.player.asker_gonlu = z; let k = 0; g.askerGonlu(s, x => { k += x; }); g.askerGonlu(s, x => { k += x; }); assert.equal(k, z, 'gönül iki kez işledi'); assert(!s.player.asker_gonlu); izler.add(s.history.at(-1).k); }
  { const s = Array.from({ length: 14 }, (_, i) => g.meydanBirak(g.meydanBaslat(fresh(i + 1, ROL.sipahi)))).find(s => war(s).meydan.gan); for (const boz of [M => { M.gan.silah = -4; }, M => { M.gan = 'x'; }, M => { M.pay.akce = 1e9; }, M => { M.pay.akce = NaN; }]) { const t = json(s); boz(war(t).meydan); const y = g.migrate(t); assert(y && !g.bekleyenPay(y), 'bozuk pay ödendi'); assert(war(y).meydan.son); } const t = json(s); war(t).meydan.pay.esya = 'yok_boyle'; assert.equal(war(g.migrate(t)).meydan.pay.esya, undefined); const u = json(s); u.player.sancaklar = -3; u.player.asker_gonlu = 7; const y = g.migrate(u); assert(!(y.player.sancaklar < 0) && y.player.asker_gonlu === undefined); }

  // ── Ölü kanca ve altı dil ──
  const kod = ['lib', 'app'].flatMap(k => fs.readdirSync(path.join(root, k), { recursive: true }).map(f => path.join(root, k, String(f)))).filter(f => /\.tsx?$/.test(f) && !/i18n/.test(path.basename(f))).map(f => fs.readFileSync(f, 'utf8')).join('\n'), KALIP = [/^sv\.g\./, /^sv\.karar\.\w+(\.a)?$/, /^sv\.esir\.(t|x|c\.\w+)$/], sv = Object.keys(FLOW_METIN.tr).filter(k => k.startsWith('sv.'));
  assert(sv.length > 30); for (const k of sv) assert(kod.includes(`"${k}"`) || KALIP.some(r => r.test(k)) && kod.includes(k.startsWith('sv.g.') ? '"sv.g."' : k.startsWith('sv.esir.') ? '"sv.esir."' : 'sv.karar.'), 'kullanılmayan metin: ' + k);
  for (const k of kod.match(/"sv\.[a-z0-9.]+[a-z0-9]"/g) || []) assert(FLOW_METIN.tr[k.slice(1, -1)], 'metinsiz anahtar: ' + k);
  for (const k of [...sv, 'mev.ganimet', ...['fidye', 'hane', 'kacti', 'yakalandi', 'emek'].map(x => 'dil.esir.' + x)]) for (const d of ['tr', 'en', 'es', 'pt', 'ar', 'ru']) { const v = FLOW_METIN[d][k]; assert(v, d + ' ' + k); assert(v.length <= 118, `${d} ${k} uzun: ${v.length}`); for (const j of [1, 2]) assert.equal(v.includes('%' + j), FLOW_METIN.tr[k].includes('%' + j), d + ' ' + k + ' değişken'); }
  for (const alan of ['savas_kan', 'sancaklar', 'asker_gonlu', 'yitik', 'tutsak', 'yadigar']) assert((kod.match(new RegExp(`\\.${alan}\\b(?!\\s*=[^=])`, 'g')) || []).length > 1, alan + ' yazılıyor ama okunmuyor');
  const oyun = fs.readFileSync(path.join(root, 'lib/game.ts'), 'utf8'); assert(/PAZAR_ZARI = MARKET_EVENTS\.filter\(\(e\) => !e\.bagli\)/.test(oyun)); assert(/key: "savas",[^\n]*bagli: true/.test(oyun) && /key: "ganimet",[^\n]*bagli: true/.test(oyun), 'savaş söylentisi yine zarla geliyor');
  console.log(`SAVAŞ SONUCU: ${Object.keys(ROL).length * 14} gün (biz ${say.biz}, düşman ${say.dusman}; ${say.sancak} sancak, ${say.at} at, ${say.esya} parça), ${boru} boru, ${fetih} fetih · ${bozgun} bozgunda ${yitik} kayıp, ${esir} esaret (${[...yollar].join('/')}) · tek ödeme, kayıt, vâris, pay sınırı, hazine, barış, ${izler.size} ayrı iz ve altı dil temiz.`);
})().catch(e => { console.error('SAVAŞ SONUCU HATA:', e.message, '\n', (e.stack || '').split('\n').filter(l => /anonymous|check/.test(l)).slice(0, 3).join('\n')); process.exit(1); });
