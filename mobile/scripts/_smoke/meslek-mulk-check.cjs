// Tek oyunculu meslek ve mülk kuralları: kervan yol payı, bekçi, yükseltme bedeli, adil miras, meslek değiştirme tavanı,
// zindan kapıları, usta kapısı, satış etiketi, iki imza yolu ve hafif iş. Ekrandaki her sayı motorun uyguladığı sayıdır.
const assert = require("node:assert/strict"), path = require("node:path"), esbuild = require("esbuild");
const root = path.resolve(__dirname, "../.."), copy = (x) => structuredClone(x);
(async () => {
  const build = await esbuild.build({ stdin: { contents: "export * from './lib/game'; export { marketGoods, locSeed } from './lib/world';", resolveDir: root, loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false });
  const module = { exports: {} }; new Function("module", "exports", "require", build.outputFiles[0].text)(module, module.exports, require); const g = module.exports;
  let cases = 0; const ok = (x, m) => { assert(x, m); cases++; }, esit = (a, b, m) => { assert.deepEqual(a, b, m); cases++; };
  const base = g.newGame("Usta", "Ocak", "kadın");
  const usta = (prof, xp = 200, ek = {}) => { const s = copy(base); Object.assign(s.player, { age: 35, base_age: 35, profession: prof, kademe: 3, capstones: [prof], career_xp: xp, money: 5000, hunger: 80, health: 90, tezgah_turn: s.turn, yol_emek: {}, yol_toren: [], ...ek }); return s; };
  const mulk = (type, ek = {}) => ({ type, loc: base.player.location_name, cond: 100, level: 1, ...ek });

  // Ö1 tüccar: pay boşa gitmez; baskın payı + kâr payı ustalıkla azalmaz, kervan yola çıkarken kilitlenir.
  { let once = -1; for (const [kademe, xp] of [[1, 40], [3, 95], [3, 130], [3, 200]]) { const s = usta("tüccar", xp, { kademe, capstones: kademe === 3 ? ["tüccar"] : [], meslek_pirleri: xp >= 180 ? ["tüccar"] : [] });
      const y = g.kervanYolPayi(s), v = y.baskin / 100 + y.kar / 50; ok(v >= once - 1e-9, "tüccar payı küçülmez " + xp); once = v; }
    const s = usta("tüccar", 200, { meslek_pirleri: ["tüccar"], reputation: 60 }); const r = g.caravanRouteChoices(s)[0], pay = g.kervanYolPayi(s, r?.dest), y = g.launchCaravan(s, 1000, false, r); esit(y.caravan.yolKar || 0, pay.kar, "kâr payı önizlemesi = kervan"); ok(pay.kar > 0, "pir tüccarın taşan payı kâra döner");
    esit(g.kervanYolPayi(usta("demirci")), { baskin: 0, kar: 0, enCok: 0 }, "başka meslekte pay yok"); }

  // Ö3 yükseltme: çarpan 1 · 1,3 · 1,6 · 2, enflasyonla yürür; tahmin gerçek farktır.
  { const s = usta("demirci"); s.player.properties = [mulk("tarla")]; const b1 = g.propUpgradeCost(s, s.player.properties[0]), b2 = g.propUpgradeCost(s, mulk("tarla", { level: 2 })); ok(Math.abs(b2 / b1 - 1.3) < 0.02, "ikinci yükseltme 1,3 kat");
    const e = copy(s); e.world.inflation = (s.world.inflation || 1) * 2; ok(g.propUpgradeCost(e, e.player.properties[0]) > b1 * 1.5, "bedel enflasyonla"); ok(g.repairCost(e, mulk("tarla", { cond: 50 })) > g.repairCost(s, mulk("tarla", { cond: 50 })) * 1.5, "onarım enflasyonla");
    const t = g.propYukseltmeTahmini(s, s.player.properties[0]), n0 = g.propAylikTahmin(s, s.player.properties[0]), y = g.upgradeProperty(s, 0); esit(s.player.money - y.player.money, t.bedel, "yükseltme bedeli"); esit(g.propAylikTahmin(y, y.player.properties[0]) - n0, t.ek, "yükseltme katkısı");
    ok(!g.propYukseltmeTahmini(s, mulk("han", { level: 2 })).yer, "handa artmayan işçi yeri söylenmez"); }

  // Küçük 5: zindanda mülk ve meslek kapalı.
  { const s = usta("demirci", 200, { jail: { left: 5 } }); s.player.properties = [mulk("tarla", { cond: 50 })];
    esit(g.buyProperty(s, "ev").player.properties.length, 1, "zindanda alım"); esit(g.upgradeProperty(s, 0).player.properties[0].level, 1, "zindanda yükseltme"); esit(g.repairProperty(s, 0).player.properties[0].cond, 50, "zindanda onarım"); esit(g.changeProfession(s, "çiftçi").player.profession, "demirci", "zindanda meslek"); }

  // Ö4 miras: alım sırası etkisiz, vakıf hep geçer, pay oranı değerle tutarlı, önizleme = motor.
  { const props = [mulk("han"), mulk("tarla"), mulk("ev", { tenant: true }), mulk("degirmen", { vakif: true }), mulk("bag", { cond: 60 })];
    const imza = (l) => l.map((p) => p.type).sort().join(); let ref;
    for (let k = 0; k < props.length; k++) { const s = usta("demirci"); s.player.properties = [...props.slice(k), ...props.slice(0, k)].map(copy); s.player.children = ["Vâris"];
      for (const w of ["esit", "tek", "hayir"]) { const on = g.mirasOnizleme(s, w), v = g.continueAsHeir({ ...copy(s), player: { ...copy(s.player), dead: true } }, w, "Vâris"); esit(imza(v.player.properties), imza(g.mirasMulkleri(s.player, w)), "önizleme = motor " + w); esit(on.gecen, v.player.properties.length, "sayı " + w); ok(v.player.properties.some((p) => p.vakif), "vakıf geçer");
        if (w === "esit") { if (ref) esit(imza(v.player.properties), ref, "alım sırası etkisiz"); else ref = imza(v.player.properties); } } }
    const tek = usta("demirci"); tek.player.properties = [mulk("ev")]; esit(g.mirasMulkleri(tek.player, "hayir").length, 1, "tek mülk vârise kalır"); }

  // Ö7 meslek değiştirme: en çok 45 ay; ekran = motor.
  { const s = usta("demirci", 400); const b = g.meslekDegisimBedeli(s, "çiftçi"); esit(b.xpSonra, 45, "tavan"); esit(g.changeProfession(s, "çiftçi").player.career_xp, b.xpSonra, "taşınan ay"); const k = usta("demirci", 60); esit(g.meslekDegisimBedeli(k, "çiftçi").xpSonra, 18, "tavan altında %30"); }

  // Ö2 bekçi: iki sabotaj da aynı süzgeçten geçer; bekçili mülkte olay yarı, hasar yarı.
  { let olay = [0, 0], hasar = [0, 0]; for (const guard of [0, 1]) for (let i = 1; i <= 1500; i++) { const s = usta("demirci"); s.player.properties = [mulk("ev", { guard: !!guard })]; const h = g.ensureRivals(s)[0]; for (const x of s.rivals) x.tutum = 0; h.tutum = -60; s.feud = undefined; s.rng_state = Math.imul(i, 2654435761) >>> 0 || 1;
      if (i === 1) esit(g.mulkHusumetleri(s).length, 1, "husumet uyarısı"); const y = g.advance(s, 1); const e = y.history.filter((x) => (x.q ?? 0) > (s.hseq ?? 0) && x.k === "evj.houseSabotage"); if (e.length) { olay[guard]++; hasar[guard] += 100 - y.player.properties[0].cond; } }
    const oran = olay[1] / olay[0], hs = hasar[1] / olay[1] / (hasar[0] / olay[0]); ok(oran > 0.35 && oran < 0.68, "bekçi ihtimali yarılar " + oran.toFixed(2)); ok(hs > 0.4 && hs < 0.75, "bekçi hasarı yarılar " + hs.toFixed(2)); }

  // Küçük 2 ve 4: etiket = ele geçen akçe; demirci buçuğu yuvarlanmaz.
  { const s = usta("kuyumcu", 200, { meslek_pirleri: ["kuyumcu"], perks: ["dilbaz"] }); for (const m of g.marketGoods(g.locSeed(s.player.location_name))) { s.player.inventory[m.id] = 1; const kal = g.bestQualityTier(s.player, m.id), y = g.sellItem(s, m.id); esit(y.player.money - s.player.money, g.satisFiyati(s, m.id, m.sell, kal), "etiket " + m.id); } esit(g.meslekYoluEtkiDegeri("demirci", 1), 1.5, "demirci 1,5"); }

  // Küçük 6: kapı açıkken sekmeden seçen de karttan seçenle aynı puanla başlar.
  { let s = g.newGame("Çırak", "Ocak", "erkek"), n = 0; while (!g.ustaKapisiAcik(s) && n++ < 260 && !s.player.dead) s = g.advance(g.eat(s), 1); ok(g.ustaKapisiAcik(s), "kapı açılır"); const prof = s.player.usta_kapisi.adaylar[0].prof, puan = (x) => Object.values(x.player.stats).reduce((a, b) => a + b, 0) + (x.player.stat_points || 0);
    s.player.money = 5000; for (const k in s.player.stats) s.player.stats[k] = 8; for (const k in s.player.skill_xp) s.player.skill_xp[k] = 900; const kart = g.ustaKapisiSec(s, 0), sekme = g.changeProfession(s, prof); esit(puan(sekme), puan(kart), "aynı başlangıç puanı"); esit(sekme.player.profession, prof, "aynı meslek"); ok(!g.ustaKapisiAcik(sekme), "kapı kapanır");
    const baska = g.PROFESSIONS.find((p) => !s.player.usta_kapisi.adaylar.some((a) => a.prof === p.id) && g.meslegeUygun(s, p.id)); if (baska) { const y = g.changeProfession(s, baska.id); esit(y.player.profession, baska.id, "aday dışı meslek de aynı kapıdan"); ok(puan(y) >= puan(s) + 3 && y.history.some((e) => e.k === "ms.kapi.secti"), "aday dışı da başlangıç puanını alır"); /* çocukluk izi mesleğe göre ±1 değişir */ } }

  // İki imza yolu: önizleme = sonuç; iddialı daha zor, daha kârlı, bedeli yazılı.
  for (const pr of g.PROFESSIONS) for (const yol of ["saglam", "iddiali"]) { const s = usta(pr.id, 95); s.player.fame = s.player.reputation = 0; const o = g.imzaOnizleme(s, yol);
    if (yol === "iddiali") { const a = g.imzaOnizleme(s, "saglam"); ok(o.zar.oran < a.zar.oran && o.akce[0] > a.akce[0] && o.sohret > a.sohret && o.itibar === a.itibar && o.kayip.akce < 0 && o.kayip.itibar > a.kayip.itibar, pr.id + " yollar ayrışır"); }
    let kazan = false, kayip = false; for (let i = 1; i < 400 && !(kazan && kayip); i++) { const c = copy(s); c.rng_state = Math.imul(i, 2654435761) >>> 0 || 1; const y = g.professionAction(c, yol), e = y.history.filter((x) => (x.q ?? 0) > (c.hseq ?? 0)).map((x) => x.k), para = y.player.money - c.player.money;
      if (!kayip && (e.includes("prof.actLose") || e.includes("prof.iddiaLose"))) { kayip = true; esit(para, o.kayip.akce, pr.id + yol + " kayıp akçe"); esit(y.player.reputation, -o.kayip.itibar, pr.id + yol + " kayıp itibar"); }
      else if (!kazan && !e.includes("prof.actLose") && !e.includes("prof.iddiaLose") && !e.includes("prof.actCrit")) { kazan = true; ok(para >= o.akce[0], pr.id + yol + " kazanç en az yazılan"); } } }

  // Hafif iş: ücret 3/4, sağlık gitmez, kazanç sofrayı tutar; çırağı olan yaşlı ustada tam ücret.
  { const saglam = usta("demirci"), f0 = g.workForecast(saglam); for (const [ek, ad, oran] of [[{ health: 10 }, "hasta", 0.75], [{ hunger: 5 }, "ac", 0.75], [{ age: 75, base_age: 75 }, "yasli", 0.75]]) for (const tarz of ["normal", "hirsli", "garantici"]) { const s = usta("demirci", 200, ek), f = g.workForecast(s, tarz); esit(f.hafif, ad); esit(f.styleMult, oran); esit(f.fail, 0, ad + " kaza yok"); ok(f.min >= g.HAFIF_TABAN, "sofra tutar");
      for (let i = 1; i < 40; i++) { const c = copy(s); c.rng_state = i * 7919; const y = g.work(c, tarz); assert(y.player.health >= c.player.health, ad + " iş sağlık götürmez"); } cases++; }
    ok(g.workForecast(usta("demirci", 200, { health: 10 })).min >= Math.floor(f0.min * 0.74), "ücret yaklaşık 3/4");
    const y = usta("demirci", 200, { age: 75, base_age: 75, cirak: { prof: "demirci", seed: 1, g: "erkek", huy: "hevesli", ilerleme: 10, ihmal: 0 } }); esit(g.workForecast(y).styleMult, 1, "çırağı olan yaşlı usta tam ücret"); esit(g.workForecast(saglam).hafif, null, "sağlam oyuncu olağan iş");
    const yoksul = usta("çoban", 0, { kademe: 0, capstones: [], health: 5, money: 0 }); ok(g.workForecast(yoksul).min >= 4, "en düşük ücret bir aylık yemeği (2 akçe) karşılar"); }

  // Küçük 9: zarlı seçeneğin kazancı riskine değer (kazanan sonuç güvenli seçenekten iyi).
  { const deg = (e) => (e.para || 0) + (e.itibar || 0) + (e.nam || 0) * 0.1; for (const id of ["muhtesip", "zam", "siparis"]) { const z = g.islKararZarSecimi(id), sec = g.ISL_KARAR_SECIM[id]; ok(sec[z].bas, id + " kaybı tanımlı"); ok(deg(sec[z].ok) > deg(sec[1 - z].ok) + 0.4, id + " kazanınca değer"); } }
  console.log(`MESLEK-MÜLK: TEMİZ · ${cases} denetim · kervan payı · bekçi · yükseltme · miras · meslek değiştirme · zindan · usta kapısı · etiket · iki imza yolu · hafif iş`);
})().catch((e) => { console.error(e); process.exitCode = 1; });
