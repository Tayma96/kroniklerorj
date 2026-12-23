// Suç dengesi: tohumlu kariyer ölçümü (dürüst iş geliri = 1; zindanda yitirilen iş geliri maliyete katılır) ve seçeneklerin
// baskın/ölü olmadığının denetimi. Karar veren "iyi oyuncu" yalnız ekranda görünen sayılara bakar.
const assert = require("node:assert/strict"), path = require("node:path"), esbuild = require("esbuild");
const TABLO = process.argv.includes("--tablo"), basla = Date.now();
(async () => {
  const b = await esbuild.build({ stdin: { contents: 'export * as g from "./lib/game"; export {FESTIVALS} from "./lib/events"; export * as r from "./lib/suc-kural"; export * as ag from "./lib/suc-agac";', resolveDir: path.resolve(__dirname, "../.."), loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false });
  const box = { exports: {} }; new Function("module", "exports", "require", b.outputFiles[0].text)(box, box.exports, require); const { g, r, ag, FESTIVALS } = box.exports;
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
  const secilen = {}; const isaret = (k) => { secilen[k] = (secilen[k] || 0) + 1; };
  const planDeger = (s, kind, a, is, tarz) => {
    const d = g.crimePlanDetay(s, kind, a, true, false, tarz), t = g.CRIME_TYPES[kind], inf = g.inflationFactor(s), k = g.ortakKatilir(s, kind), pay = k ? g.ortakPayi(k, s.player) : 0;
    const kayip = tarz === "perde" ? 28 * inf : tarz === "plan" ? is * 0.6 : cezaDeger(s, g.crimeVerdict(s, kind), is) * 0.45, ek = tarz === "sahte" ? -(4 + 2 * t.sev) * 0.2 * t.sev * inf : tarz === "cifte" ? Math.min(10, g.crimeHeat(s.player)) * 0.2 * t.sev * inf : 0;
    return d.success * (d.loot * (t.lootMin + t.lootMax) / 2 * inf * (1 - pay) * (t.sev >= 3 ? 0.86 : 1) + ek) - (1 - d.success) * kayip - d.heatGain * 0.2 * t.sev * inf;
  };
  const secenekler = (s, kind) => { const out = []; for (const a of g.CRIME_APPROACHES) { if (g.crimeBlock(s, kind, a)) continue; out.push([a]); for (const t of g.tarzlar(s, kind)) if (!t.blok && !g.tarzBlok(s, kind, t.id, true, a)) out.push([a, t.id]); } return out; };
  const kesintiDeger = (s, o, is) => { const c = s.pendingScene.ctx, h = g.crimeVerdict(s, c.crime), inf = g.inflationFactor(s), ceza = cezaDeger(s, h, is); return o.kapali ? -1e9 : o.oran * ((o.ganimet || 0) - (o.yara ? (o.yara[0] + o.yara[1]) * 0.4 : 0) - o.iz * 0.45 * ceza) - (o.bedel || 0) - (o.sizma || 0) * 12 * inf - (o.id === "cekil" ? Math.max(0, ...secenekler({ ...s, pendingScene: null, player: { ...s.player, last_crime_turn: -1 } }, c.crime).map((q) => planDeger(s, c.crime, q[0], is, q[1]))) : 0) - (1 - o.oran) * ceza * (g.CRIME_TYPES[c.crime].sev >= 3 ? 0.8 : 1); };
  const davaDeger = (s, id, is) => {
    const inf = g.inflationFactor(s), tam = cezaDeger(s, g.trialVerdict(s), is), yum = cezaDeger(s, g.trialVerdict(s, true), is), od = g.trialDefenseOdds(s), w = g.trialWitnessInfo(s), u = g.trialSettlementCost(s), o = g.trialOrtak(s), f = g.CRIME_TYPES[s.pendingScene.ctx.crime].fine * inf;
    if (id === "savun") return -(od * (f * 0.5 + 6 * inf) + (1 - od) * tam);
    if (id === "tanik") return w ? -((1 - w.chance) * tam + 14 * inf) : -1e9;
    if (id === "uzlas") return u != null && s.player.money >= u ? -(u + 6 * inf) : -1e9;
    if (id === "sahit") { const h = g.trialSahit(s); return h && s.player.money >= h.bedel ? -(h.bedel + (1 - h.oran) * (tam + SICIL * inf)) : -1e9; }
    if (id === "ortak") return o ? (o.tavir === "ele" ? -yum : o.tavir === "ustlen" ? -(55 * inf) : -(o.oran * 45 * inf + (1 - o.oran) * (tam + 30 * inf))) : -1e9;
    return -yum;
  };
  const sayac = { yol: {}, kesinti: {}, dava: {} }; let yapiAdi = ""; const say = (t, k) => { for (const a of [t, t + "/" + yapiAdi]) { const o = (sayac[a] = sayac[a] || {}); o[k] = (o[k] || 0) + 1; } };
  // Dünya bir kez gerçekten yürütülür (olay, piyasa, savaş); kariyerler bu fotoğrafların üstünde yalnız suç ayını yürütür.
  const DUNYA = {}; const AY = 120;
  for (const seed of [11, 23, 37]) tohumlu(seed, () => { let s = kur(seed, {}); DUNYA[seed] = []; for (let i = 0; i <= AY; i++) { DUNYA[seed].push({ locEvents: s.locEvents, econ: s.econ, warWorld: s.warWorld, realmArmyWar: s.realmArmyWar }); Object.assign(s.player, { health: 100, hunger: 90, money: 1500, dead: false }); s.pendingScene = null; const t = s.turn; s = g.advance(s, 1); if (s.turn === t) s.turn++; } });
  const kariyer = (ay, seeds, ayar, kind, zorla = {}) => {
    let net = 0, isT = 0, n = 0, hapis = 0, yil = [];
    for (const [seed, tur] of seeds) {
      let s = kur(seed, ayar), yn = 0; const dugum = new Set(ayar.agac || []); if (ayar.agac) s.player.suc_agac = { d: [...ayar.agac], m: ag.DONUM.slice(0, 9) }; s.rng_state = (seed * 7919 + tur * 104729) >>> 0;
      for (let m = 0; m < ay; m++) {
        Object.assign(s, DUNYA[seed][m]);
        const inf = g.inflationFactor(s), is = isGeliri(s); n++; isT += is / inf; const p0 = s.player.money; let x = -sicilPay(s) * is / inf;
        if (ayar.ortakli && !s.player.suc_ortak) { const wy = g.worldYears(s), k = Object.values(g.nufusOf(s).k).find((q) => q.ol == null && q.loc === s.player.location_name && wy - q.dy >= 20 && wy - q.dy < 55 && ![s.player.father_id, s.player.mother_id, ...(s.player.sibling_ids || [])].includes(q.id)); if (k) { s.player.suc_ortak = { id: k.id, t: s.turn, is: 0, sad: 55, ...(dugum.has("agiz_birligi") ? { soz: "sus" } : {}) }; s.relationships[k.id] = Math.max(40, s.relationships[k.id] || 0); } }
        if (g.inJail(s.player)) { hapis++; x -= is / inf; const z = g.zindanSecenekleri(s).find((q) => q.id === "iyihal"); s = g.zindanKarar(s, z.kapali ? "zanaat" : "iyihal"); }
        else {
          const c = s.player.crime_case, kac = !zorla.hep && ((g.crimeHeat(s.player) >= 52 && g.CRIME_TYPES[kind].sev >= 2) || (c && c.left <= 2 && c.evidence >= 30));
          if (kac && c && g.kozKisi(s)) { s = g.kozKullan(s); isaret("koz"); }
          const acil = kac && (s.player.crime_case || g.crimeHeat(s.player) >= 52);
          if (acil && kind === "konak_soygunu" && g.eskiDefterBlok(s) === null) { s = g.eskiDefter(s); isaret("eski_defter"); }
          else if (g.crimeBlock(s, kind)) s = g.layLow(s);
          else if (!acil && dugum.has("koz") && !g.kozKisi(s) && !s.player.crime_intel && g.crimeHeat(s.player) >= 25) s = g.scoutCrime(s, kind);
          else if (!acil && dugum.has("baskin_plani") && kind !== "dukkan_soyma" && !s.player.crime_intel && g.tarzKalan(s, "plan") === 0) s = g.scoutCrime(s, kind);
          else if (acil) s = c && g.crimeInvestigationMisdirectOdds(s) >= 0.5 ? g.misdirectInvestigation(s) : g.layLow(s);
          else {
            const nb = g.nobetAdaylari(s); if (nb.length) { const enIyi = (q) => Math.max(...secenekler(q, kind).map((y) => planDeger(q, kind, y[0], is, y[1]))); const d0 = enIyi(s), x1 = nb.map((q) => g.nobetBekle(s, q.id)).map((q) => [q, enIyi(q)]).sort((p, q) => q[1] - p[1])[0]; if (x1[1] > d0 + 1) { s = x1[0]; isaret("sabirli_el"); } }
            const [a, tz] = zorla.yol ? [zorla.yol] : sec(secenekler(s, kind), (q) => planDeger(s, kind, q[0], is, q[1])); if (!zorla.yol && !ayar.agac) say("yol", a); if (tz) isaret(tz);
            s = g.doCrime(s, kind, a, true, false, tz);
            if (s.pendingScene?.kind === "crime") { const os = g.crimeSceneOptions(s); let id = zorla.kesinti && os.find((o) => o.id === zorla.kesinti && !o.kapali)?.id; if (!id) { id = zorla.kesinti ? "kac" : sec(os, (o) => kesintiDeger(s, o, is)).id; if (!zorla.kesinti) { if (ayar.agac) isaret(id); else say("kesinti", id); } } s = g.resolveCrimeScene(s, id); }
          }
        }
        const dava = () => { if (s.pendingScene?.kind !== "trial") return; let id = zorla.dava; if (id) { if (davaDeger(s, id, is) < -1e8) id = "boyun"; } else { id = sec(["savun", "tanik", "uzlas", "boyun", "ortak", "sahit"], (q) => davaDeger(s, q, is)); if (ayar.agac) isaret(id); else say("dava", id); } s = g.resolveTrial(s, id); };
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
  // ── Dolu ağaç: dokuz puanla kurulabilen tipik yapılar; her biri kendi karakteriyle, ortağı olanlar ortakla ──
  const DAL = { ince: (c) => ["hafif_adim", "arka_kapi", c, "sabirli_el"], akil: (c) => ["goz_kulak", "agiz_birligi", c, "koz"], kara: (c) => ["gozdagi", "dis_dis", c, "donup_al"] };
  const KURULUM = {
    "gölge hırsız": { y: "zeki", a: [...DAL.ince("temiz_is"), "adsiz", "goz_kulak", "agiz_birligi", "cifte_oyun"] },
    "sahteci": { y: "dilbaz", a: [...DAL.ince("yerine_koyan"), "adsiz", ...DAL.akil("kiralik_sahit").slice(0, 3), "cifte_oyun"] },
    "perdeci": { y: "dilbaz", o: 1, a: [...DAL.akil("kiralik_sahit"), "perde", "hafif_adim", "arka_kapi", "cifte_oyun"] },
    "dosyacı": { y: "zeki", o: 1, a: [...DAL.akil("eski_defter"), "perde", ...DAL.ince("temiz_is").slice(0, 3)] },
    "eşkıya": { y: "güçlü", a: [...DAL.kara("yol_kesen"), "nami_yurur", "hafif_adim", "arka_kapi", "gece_baskini"] },
    "koğuş ağası": { y: "güçlü", o: 1, a: [...DAL.kara("demir_bilek"), "nami_yurur", "goz_kulak", "agiz_birligi", "baskin_plani"] },
    "baskıncı": { y: "usta", o: 1, a: [...DAL.akil("eski_defter").slice(0, 3), ...DAL.kara("yol_kesen"), "baskin_plani"] },
    "usta el": { y: "usta", a: [...DAL.ince("temiz_is"), "adsiz", "gozdagi", "dis_dis", "gece_baskini"] },
  };
  const dolu = {}; for (const [ad, k] of Object.entries(KURULUM)) {
    const kontrol = { d: [], m: ag.DONUM.slice(0, 9) }; for (const id of k.a) { assert.equal(ag.dugumKilidi(kontrol, id), null, `${ad}: ${id} kurulamıyor`); kontrol.d.push(id); }
    dolu[ad] = {}; for (const kind of ISLER) dolu[ad][kind] = kariyer(60, T.filter((_, i) => i % 2 === 0), { ...YAPI[k.y], wins: Math.max(20, WINS[kind]), agac: k.a, ortakli: k.o }, kind).oran;
    if (TABLO) console.log(ad.padEnd(18), ISLER.map((q) => yuv(dolu[ad][q])).join(" "), " (" + k.y + (k.o ? ", ortaklı)" : ")"));
  }
  if (TABLO) console.log("ağaçla seçilenler", JSON.stringify(secilen));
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
  // ── Dolu ağaç: hiçbir kurulum bandı %15'ten çok aşmaz, hiçbiri çökmez, her usul birinin işine yarar ──
  const enUst = Object.fromEntries(ISLER.map((k) => [k, BANT[k][1] * 1.15])); for (const [ad, x] of Object.entries(dolu)) for (const k of ISLER) assert(x[k] <= enUst[k], `${ad}/${k} bandı aşıyor: ${x[k].toFixed(2)}`);
  const kon = Object.values(dolu).map((x) => x.konak_soygunu); assert(Math.min(...kon) >= 0.8 && Math.max(...kon) / Math.min(...kon) < 2, "kurulumlar arası fark büyük");
  for (const id of [...ag.TARZLAR.map((t) => t.id), "cekil", "hazir", "yar", "sahit", "eski_defter", "koz", "sabirli_el"]) assert(secilen[id] > 0, `ölü düğüm: ${id}`);
  // ── Tekrar ölçüsü: 36 ay boyunca bütün işler, yaklaşımlar ve iz kaybettirme arasında en iyi hamle aydan aya değişiyor mu? ──
  let degisen = 0, ayS = 0; const farkli = new Set(), metin = {}; let isSay = 0;
  for (const seed of [11, 23, 37]) for (const tur of [1, 2]) {
    let s = kur(seed, { stat: 7, wins: 14 }), once = null; s.rng_state = seed * 7919 + tur; for (let m = 0; m < 36; m++) {
      Object.assign(s, DUNYA[seed][m]); const is = isGeliri(s); if (g.inJail(s.player)) { s = g.sucAyTiki(s); continue; }
      const hs = ISLER.flatMap((k) => secenekler(s, k).map((q) => [k, q[0], planDeger(s, k, q[0], is)])); if (!hs.length) { s = g.sucAyTiki(s); continue; }
      const c = s.player.crime_case; let h = sec(hs, (q) => q[2] - 0.004 * g.crimeHeat(s.player) ** 1.6 * g.CRIME_TYPES[q[0]].sev); if (g.crimeHeat(s.player) >= 52 || (c && c.left <= 2 && c.evidence >= 30)) h = ["iz", "", 0];
      const ad = h[0] + "/" + h[1]; if (once !== null) { ayS++; if (once !== ad) degisen++; } once = ad; farkli.add(ad);
      if (h[0] === "iz") s = g.layLow(s); else { const q0 = s.hseq || 0; s = g.doCrime(s, h[0], h[1]); const e = s.history.find((x) => (x.q || 0) > q0 && x.k === "evj.crimeWin"); if (e) { const y = JSON.stringify([e.p[3], e.p[4]]); metin[y] = (metin[y] || 0) + 1; isSay++; } if (s.pendingScene?.kind === "crime") s = g.resolveCrimeScene(s, sec(g.crimeSceneOptions(s), (o) => kesintiDeger(s, o, is)).id); }
      if (s.pendingScene?.kind === "trial") s = g.resolveTrial(s, "savun"); s = g.sucAyTiki(s); if (s.pendingScene?.kind === "trial") s = g.resolveTrial(s, "savun"); Object.assign(s.player, { health: 100, money: 1500, crime_wins: 14, fear: 10 });
    }
  }
  const enCok = Math.max(...Object.values(metin)) / isSay, degisim = degisen / ayS; console.log(`TEKRAR · en iyi hamle ayların %${Math.round(degisim * 100)}'inde değişti · ${farkli.size} ayrı hamle · ${isSay} başarıda ${Object.keys(metin).length} ayrı anlatı · en sık anlatı %${Math.round(enCok * 100)}`);
  assert(degisim >= 0.35 && farkli.size >= 5 && enCok <= 0.15, "suç hayatı tekdüze");
  console.log(`SUÇ DENGESİ: TEMİZ · yankesicilik ${yuv(ort.yankesicilik)} · dükkân ${yuv(ort.dukkan_soyma)} · yol ${yuv(ort.soygun)} · konak ${yuv(ort.konak_soygunu)} (dürüst iş = 1)`);
  console.log("süre", ((Date.now() - basla) / 1000).toFixed(1));
})().catch((e) => { console.error(e); process.exitCode = 1; });
