// Mesleklerin tahttan bağımsız uzun ömür yolu: 15/15 tanım, eşikler, ücret ve imza etkileri.
const assert = require("node:assert/strict"), path = require("node:path"), esbuild = require("esbuild");
const root = path.resolve(__dirname, "../..");
const copy = (x) => JSON.parse(JSON.stringify(x));

(async () => {
  const build = await esbuild.build({ entryPoints: [path.join(root, "lib/game.ts")], bundle: true, platform: "node", format: "cjs", write: false });
  const module = { exports: {} }; new Function("module", "exports", "require", build.outputFiles[0].text)(module, module.exports, require); const g = module.exports;
  assert.equal(Object.keys(g.MESLEK_YOLLARI).length, g.PROFESSIONS.length); for (const pr of g.PROFESSIONS) assert(g.MESLEK_YOLLARI[pr.id], pr.id + ' yol tanımı');
  const base = g.newGame("Usta", "Ocak", "kadın"); let cases = 0;
  for (const pr of g.PROFESSIONS) {
    const s = copy(base), p = s.player;
    p.age = p.base_age = 35; p.profession = pr.id; p.kademe = 3; p.capstones = [pr.id]; p.career_xp = 90; p.money = 1000; p.hunger = 60;
    assert.equal(g.meslekYoluKademesi(p), 1, pr.id + " usta");
    const g1 = g.meslekYoluGucu(p), e1 = g.meslekYoluEtkiDegeri(pr.id, g1); assert.equal(g1, 2, pr.id + " usta gücü");
    p.career_xp = 126; assert.equal(g.meslekYoluKademesi(p), 2, pr.id + " ocak"); assert(g.meslekYoluGucu(p) > g1 && g.meslekYoluEtkiDegeri(pr.id, g.meslekYoluGucu(p)) > e1, pr.id + " yol etkisi büyür");
    assert(g.MESLEK_YOLLARI[pr.id].etki && g.MESLEK_YOLLARI[pr.id].oran > 0, pr.id + " özgün etki"); cases++;
    p.career_xp = 179; p.work_turn = undefined; p.tezgah_turn = s.turn;
    // Yeni kural: ay tek başına pir yapmaz; zirvede süre ve bir emek (çırak · şaheser · imza) gerekir, üçü de tek başına yeter.
    { const emeksiz = copy(s); emeksiz.player.yol_emek = { [pr.id]: { ay: g.PIR_ZIRVE_AY, imza: g.PIR_IMZA - 1 } }; const y = g.work(emeksiz); assert(!(y.player.meslek_pirleri || []).includes(pr.id), pr.id + " emeksiz pir olmaz");
      const acele = copy(s); acele.player.yol_emek = { [pr.id]: { ay: g.PIR_ZIRVE_AY - 1, imza: g.PIR_IMZA, cirak: 1 } }; assert(!(g.work(acele).player.meslek_pirleri || []).includes(pr.id), pr.id + " zirvede süre dolmadan pir olmaz");
      for (const emek of [{ cirak: 1 }, { saheser: 1 }]) { const o = copy(s); o.player.yol_emek = { [pr.id]: { ay: g.PIR_ZIRVE_AY, imza: 0, ...emek } }; assert(g.work(o).player.meslek_pirleri.includes(pr.id), pr.id + " " + Object.keys(emek)[0] + " emeği yeter"); } cases += 4; }
    p.yol_emek = { [pr.id]: { ay: g.PIR_ZIRVE_AY, imza: g.PIR_IMZA } };
    const oldRandom = Math.random; Math.random = () => .99;
    let pir;
    try { pir = g.work(s); } finally { Math.random = oldRandom; }
    assert.equal(pir.player.career_xp, 180); assert(pir.player.meslek_pirleri.includes(pr.id), pr.id + " pir kaydı"); assert.equal(g.meslekYoluKademesi(pir.player), 3);
    assert(pir.history.some((e) => e.k === "my.pir"), pr.id + " pir dönüm noktası");

    const imza = copy(pir); imza.player.prof_action_turn = undefined; imza.player.hunger = 60; imza.player.health = 50;
    if (pr.id === "marangoz") imza.player.properties = [{ type: "ev", loc: imza.player.location_name, cond: 40 }];
    const before = JSON.stringify({ money: imza.player.money, hunger: imza.player.hunger, health: imza.player.health, honor: imza.player.honor, fame: imza.player.fame, reputation: imza.player.reputation, inventory: imza.player.inventory, skill_xp: imza.player.skill_xp, properties: imza.player.properties });
    Math.random = () => 0; globalThis.__kronikTestZar = () => 0; // imza zarı tohumlu: başarıyı sabitle (tohuma bağlı titreme olmasın)
    let after;
    try { after = g.professionAction(imza); } finally { Math.random = oldRandom; delete globalThis.__kronikTestZar; }
    assert(after.history.some((e) => e.k === "my.effect"), pr.id + " özgün ustalık etkisi");
    const now = JSON.stringify({ money: after.player.money, hunger: after.player.hunger, health: after.player.health, honor: after.player.honor, fame: after.player.fame, reputation: after.player.reputation, inventory: after.player.inventory, skill_xp: after.player.skill_xp, properties: after.player.properties });
    assert.notEqual(now, before, pr.id + " imza karşılığı"); cases += 5;
  }
  const eski = copy(base); eski.player.age = eski.player.base_age = 50; eski.player.profession = "demirci"; eski.player.kademe = 3; eski.player.career_xp = 240; eski.player.capstones = ["demirci"];
  const goc = g.migrate(eski); assert(goc.player.meslek_pirleri.includes("demirci"), "eski ustanın pirliği korunur"); cases++;
  assert.deepEqual(g.migrate(copy(goc)), g.migrate(g.migrate(copy(goc))), "göç idempotent");
  // Hiç yaşanmamış tören (eski kuralla hak edilmiş, sessiz eklenen pirlik) ödülüyle bir kez gelir; ikinci ay tekrarlanmaz.
  const say = (x, k) => x.history.filter((e) => e.k === k).length;
  const ay1 = g.advance(goc, 1), ay2 = g.advance(ay1, 1); assert.equal(say(ay1, "my.pir"), 1, "kaçan pirlik töreni"); assert.equal(say(ay1, "my.root"), 1, "kaçan ocak töreni"); assert.equal(say(ay2, "my.pir"), 1, "tören iki kez verilmez"); cases += 3;
  // Zirve geç gelince (hizmet 126'yı aşmışken) kök salma töreni sınavda yaşanır.
  const gec = copy(base); Object.assign(gec.player, { age: 40, base_age: 40, profession: "demirci", kademe: 2, career_xp: 150, money: 1000, hunger: 80 }); gec.player.stats.strength = 12; gec.player.stats.stamina = 12;
  let zirve = null; for (let i = 1; i < 400 && !zirve; i++) { const d = copy(gec); d.rng_state = i * 7919; const y = g.ustalikSinavi(d); if (y.basari) zirve = y.state; }
  assert(zirve, "sınav geçilebilir"); assert.equal(say(zirve, "my.root"), 1, "geç zirvede kök salma töreni"); assert.equal(say(g.work(zirve), "my.root"), 1, "çalışınca yinelenmez"); cases += 2;
  console.log(`MESLEK YOLU: TEMİZ · ${cases} denetim · ${g.PROFESSIONS.length} meslek · usta/ocak/pir · pirlik emeği · kaçan tören bir kez · özgün yol etkisi büyür · imza karşılıkları`);
})().catch((e) => { console.error(e); process.exitCode = 1; });
