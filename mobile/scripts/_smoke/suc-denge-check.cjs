// Suç dengesi: tohumlu kariyer ölçümü (dürüst iş geliri = 1; zindanda yitirilen iş geliri maliyete katılır) ve seçeneklerin
// baskın/ölü olmadığının denetimi. Karar veren "iyi oyuncu" yalnız ekranda görünen sayılara bakar.
const assert = require("node:assert/strict"), path = require("node:path"), esbuild = require("esbuild");
const TABLO = process.argv.includes("--tablo"), basla = Date.now();
(async () => {
  const b = await esbuild.build({ stdin: { contents: 'export * as g from "./lib/game"; export {FESTIVALS} from "./lib/events"; export * as r from "./lib/suc-kural";', resolveDir: path.resolve(__dirname, "../.."), loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false });
  const box = { exports: {} }; new Function("module", "exports", "require", b.outputFiles[0].text)(box, box.exports, require); const { g, r, FESTIVALS } = box.exports;
  assert.deepEqual(r.SENLIK_AYLARI, FESTIVALS.map((f) => f.month), "şenlik ayları tabloyla uyuşmuyor");
  const ISLER = ["yankesicilik", "dukkan_soyma", "soygun", "konak_soygunu"], WINS = { yankesicilik: 0, dukkan_soyma: 3, soygun: 7, konak_soygunu: 13 };
  const tohumlu = (seed, fn) => { const o = Math.random; let a = seed >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = o; } };
  const taban = {}; for (const seed of [11, 23, 37]) taban[seed] = tohumlu(seed, () => g.newGame("A", "B", "erkek"));
  const kur = (seed, { stat = 7, lonca = null, wins = 0, sekil, ...ek }) => {
    const s = structuredClone(taban[seed]); const st = sekil || { strength: stat, intelligence: stat, charisma: stat, stamina: stat };
    Object.assign(s.player, { age: 28, base_age: 28, money: 1500, health: 100, hunger: 90, fear: 10, crime_wins: wins, faction: lonca, profession: "demirci", stats: { ...st }, ...ek }); s.rng_state = seed * 7919; return s;
  };
  // Değerler: bir ay iş geliri ve bir sicil kademesinin yıllara yayılan bedeli (akçe, enflasyonsuz).
  const SICIL = 26, sec = (xs, f) => xs.reduce((a, x) => (f(x) > f(a) ? x : a));
  const isGeliri = (s) => { const f = g.workForecast(s); return (f.min + f.max) / 2 / f.sicil; }, sicilPay = (s) => 1 - g.workForecast(s).sicil;
  const cezaDeger = (s, h, is) => h.ceza + h.dayak * 0.4 + h.ay * h.oran * is + (g.sabikaLeke(s.player, s.turn) >= 3 ? 5 : SICIL) * g.inflationFactor(s);
  const planDeger = (s, kind, a, is) => { const d = g.crimePlanPreview(s, kind, a), t = g.CRIME_TYPES[kind], inf = g.inflationFactor(s); return d.success * d.loot * (t.lootMin + t.lootMax) / 2 * inf * (t.sev >= 3 ? 0.86 : 1) - (1 - d.success) * cezaDeger(s, g.crimeVerdict(s, kind), is) * 0.45 - d.heatGain * 0.2 * t.sev * inf; };
  const kesintiDeger = (s, o, is) => { const c = s.pendingScene.ctx, h = g.crimeVerdict(s, c.crime), inf = g.inflationFactor(s), ceza = cezaDeger(s, h, is); return o.kapali ? -1e9 : o.oran * ((o.ganimet || 0) - (o.yara ? (o.yara[0] + o.yara[1]) * 0.4 : 0) - o.iz * 0.45 * ceza) - (o.bedel || 0) - (o.sizma || 0) * 12 * inf - (1 - o.oran) * ceza * (g.CRIME_TYPES[c.crime].sev >= 3 ? 0.8 : 1); };
  const davaDeger = (s, id, is) => {
    const inf = g.inflationFactor(s), tam = cezaDeger(s, g.trialVerdict(s), is), yum = cezaDeger(s, g.trialVerdict(s, true), is), od = g.trialDefenseOdds(s), w = g.trialWitnessInfo(s), u = g.trialSettlementCost(s), o = g.trialOrtak(s), f = g.CRIME_TYPES[s.pendingScene.ctx.crime].fine * inf;
    if (id === "savun") return -(od * (f * 0.5 + 6 * inf) + (1 - od) * tam);
    if (id === "tanik") return w ? -((1 - w.chance) * tam + 14 * inf) : -1e9;
    if (id === "uzlas") return u != null && s.player.money >= u ? -(u + 6 * inf) : -1e9;
    if (id === "ortak") return o ? (o.tavir === "ele" ? -yum : o.tavir === "ustlen" ? -(55 * inf) : -(o.oran * 45 * inf + (1 - o.oran) * (tam + 30 * inf))) : -1e9;
    return -yum;
  };
  const sayac = { yol: {}, kesinti: {}, dava: {} }; let yapiAdi = ""; const say = (t, k) => { for (const a of [t, t + "/" + yapiAdi]) { const o = (sayac[a] = sayac[a] || {}); o[k] = (o[k] || 0) + 1; } };
  // Dünya bir kez gerçekten yürütülür (olay, piyasa, savaş); kariyerler bu fotoğrafların üstünde yalnız suç ayını yürütür.
  const DUNYA = {}; const AY = 120;
  for (const seed of [11, 23, 37]) { let s = kur(seed, {}); DUNYA[seed] = []; for (let i = 0; i <= AY; i++) { DUNYA[seed].push({ locEvents: s.locEvents, econ: s.econ, warWorld: s.warWorld, realmArmyWar: s.realmArmyWar }); Object.assign(s.player, { health: 100, hunger: 90, money: 1500, dead: false }); s.pendingScene = null; const t = s.turn; s = g.advance(s, 1); if (s.turn === t) s.turn++; } }
  const kariyer = (ay, seeds, ayar, kind, zorla = {}) => {
    let net = 0, isT = 0, n = 0, hapis = 0, yil = [];
    for (const [seed, tur] of seeds) {
      let s = kur(seed, ayar), yn = 0; s.rng_state = (seed * 7919 + tur * 104729) >>> 0;
      for (let m = 0; m < ay; m++) {
        Object.assign(s, DUNYA[seed][m]);
        const inf = g.inflationFactor(s), is = isGeliri(s); n++; isT += is / inf; const p0 = s.player.money; let x = -sicilPay(s) * is / inf;
        if (g.inJail(s.player)) { hapis++; x -= is / inf; const z = g.zindanSecenekleri(s).find((q) => q.id === "iyihal"); s = g.zindanKarar(s, z.kapali ? "zanaat" : "iyihal"); }
        else {
          const c = s.player.crime_case, kac = !zorla.hep && ((g.crimeHeat(s.player) >= 52 && g.CRIME_TYPES[kind].sev >= 2) || (c && c.left <= 2 && c.evidence >= 30));
          if (kac) s = c && g.crimeInvestigationMisdirectOdds(s) >= 0.5 ? g.misdirectInvestigation(s) : g.layLow(s);
          else {
            const a = zorla.yol || sec(g.CRIME_APPROACHES, (q) => planDeger(s, kind, q, is)); if (!zorla.yol) say("yol", a);
            s = g.doCrime(s, kind, a);
            if (s.pendingScene?.kind === "crime") { const os = g.crimeSceneOptions(s); let id = zorla.kesinti && os.find((o) => o.id === zorla.kesinti && !o.kapali)?.id; if (!id) { id = zorla.kesinti ? "kac" : sec(os, (o) => kesintiDeger(s, o, is)).id; if (!zorla.kesinti) say("kesinti", id); } s = g.resolveCrimeScene(s, id); }
          }
        }
        const dava = () => { if (s.pendingScene?.kind !== "trial") return; let id = zorla.dava; if (id) { if (davaDeger(s, id, is) < -1e8) id = "boyun"; } else { id = sec(["savun", "tanik", "uzlas", "boyun", "ortak"], (q) => davaDeger(s, q, is)); say("dava", id); } s = g.resolveTrial(s, id); };
        dava(); if ((s.player.hotGoods || 0) > 0 && !g.inJail(s.player)) s = g.fenceHotGoods(s);
        s = g.sucAyTiki(s); dava();
        x += (s.player.money - p0) / inf; s.player.health = 100; s.player.money = Math.round(1500 * inf); if (ayar.sabit !== false) s.player.crime_wins = ayar.wins || 0; s.player.fear = 10; if (s.history.length > 40) s.history = s.history.slice(-5);
        net += x; yn += x; if (m % 12 === 11) { yil.push(yn); yn = 0; }
      }
    }
    const ort = net / n; const yo = yil.reduce((a, q) => a + q, 0) / (yil.length || 1); const sap = Math.sqrt(yil.reduce((a, q) => a + (q - yo) ** 2, 0) / (yil.length || 1));
    return { oran: ort / (isT / n), hapis: hapis / n, sapma: sap / 12 / (isT / n) };
  };
  const yuv = (x) => x.toFixed(2).padStart(6);
  const T = [11, 23, 37].flatMap((x) => [1, 2, 3].map((y) => [x, y])); const sonuc = {};
  const YAPI = { zayıf: { stat: 4 }, orta: { stat: 7 }, zeki: { profession: "katip", sekil: { strength: 5, intelligence: 10, charisma: 6, stamina: 7 } }, dilbaz: { profession: "tüccar", sekil: { strength: 5, intelligence: 7, charisma: 11, stamina: 5 } }, güçlü: { sekil: { strength: 11, intelligence: 5, charisma: 4, stamina: 8 } }, usta: { stat: 10 } };
  for (const lonca of [null, "golge"]) for (const [ad, y] of Object.entries(YAPI)) { if (lonca && !["zayıf", "orta", "usta"].includes(ad)) continue; yapiAdi = ad; for (const kind of ISLER) sonuc[`${lonca || "loncasız"}/${ad}/${kind}`] = kariyer(60, T, { ...y, lonca, wins: WINS[kind] }, kind); }
  if (TABLO) for (const a of [...new Set(Object.keys(sonuc).map((k) => k.slice(0, k.lastIndexOf("/"))))]) console.log(a.padEnd(18), ISLER.map((k) => { const v = sonuc[a + "/" + k]; return `${yuv(v.oran)} ±${v.sapma.toFixed(2)} z%${Math.round(v.hapis * 100)}`.padEnd(20); }).join(" "));
  const pay = {}; for (const [t, o] of Object.entries(sayac)) { const top = Object.values(o).reduce((a, x) => a + x, 0); pay[t] = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v / top).toFixed(3)])); }
  if (TABLO) for (const [k, v] of Object.entries(pay)) console.log(k.padEnd(18), JSON.stringify(v));
  if (process.argv.includes("--zorla")) for (const [t, ids] of [["yol", g.CRIME_APPROACHES], ["kesinti", ["saklan", "rusvet", "kac"]], ["dava", ["savun", "tanik", "uzlas", "boyun"]]]) for (const id of ids) console.log((t + " " + id).padEnd(18), ISLER.map((k) => yuv(kariyer(60, T, { stat: 7, wins: WINS[k] }, k, { [t]: id }).oran)).join(" "));
  // ── Bantlar: kilidini hak etmiş uygun yapılar (orta/zeki/dilbaz/güçlü/usta) ──
  const UYGUN = ["orta", "zeki", "dilbaz", "güçlü", "usta"], BANT = { yankesicilik: [0.08, 0.35], dukkan_soyma: [0.35, 0.7], soygun: [0.5, 1.0], konak_soygunu: [0.65, 1.5] };
  const o = (l, y, k) => sonuc[`${l}/${y}/${k}`].oran, ortalama = (xs) => xs.reduce((a, x) => a + x, 0) / xs.length;
  for (const k of ISLER) { for (const y of UYGUN) assert(o("loncasız", y, k) >= BANT[k][0] && o("loncasız", y, k) <= BANT[k][1], `${y}/${k} bandın dışında: ${o("loncasız", y, k).toFixed(2)}`); for (const y of ["orta", "usta"]) assert(o("golge", y, k) <= BANT[k][1] * 1.15, `golge/${y}/${k} bandı aşıyor`); }
  const ort = Object.fromEntries(ISLER.map((k) => [k, ortalama(UYGUN.map((y) => o("loncasız", y, k)))]));
  assert(ort.yankesicilik < ort.dukkan_soyma && ort.dukkan_soyma < ort.soygun && ort.soygun < ort.konak_soygunu, "suç merdiveni sıralı değil");
  assert(sonuc["loncasız/orta/konak_soygunu"].sapma > 2 * sonuc["loncasız/orta/dukkan_soyma"].sapma, "konak yüksek oynaklıklı değil");
  assert(o("loncasız", "zayıf", "konak_soygunu") < 0 && o("loncasız", "zayıf", "soygun") < o("loncasız", "zayıf", "dukkan_soyma"), "zayıf karakterde ağır iş zarar etmiyor");
  // ── Baskın/ölü seçenek yok: genel payda her biri %5–%75; her yaklaşım en az bir yapının ilk tercihi ──
  for (const t of ["yol", "kesinti", "dava"]) for (const [k, v] of Object.entries(pay[t])) if (k !== "ortak" && k !== "tanik") assert(v >= 0.05 && v <= 0.75, `${t}/${k} payı ${v}`);
  for (const [t, n] of [["yol", 3], ["kesinti", 3], ["dava", 3]]) assert(Object.keys(pay[t]).length >= n, t + " seçeneği hiç seçilmedi");
  for (const [y, k] of [["zeki", "sessiz"], ["dilbaz", "hile"], ["güçlü", "zor"]]) assert(Object.entries(pay["yol/" + y]).sort((a, b) => b[1] - a[1])[0][0] === k, `${y} yapının ilk tercihi ${k} değil`);
  console.log(`SUÇ DENGESİ: TEMİZ · yankesicilik ${yuv(ort.yankesicilik)} · dükkân ${yuv(ort.dukkan_soyma)} · yol ${yuv(ort.soygun)} · konak ${yuv(ort.konak_soygunu)} (dürüst iş = 1)`);
  console.log("süre", ((Date.now() - basla) / 1000).toFixed(1));
})().catch((e) => { console.error(e); process.exitCode = 1; });
