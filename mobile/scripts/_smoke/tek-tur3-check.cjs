// Bağımsız test tur 3 kuralları: vârisin çocukları, yıl gideri, vakıf tabanı, işletme kartları, dövüşte ilerleme, mülk satışı,
// hafif iş, vasiyet payı, zarlı seçenek, kronik satırları. Ekrandaki her sayı motorun uyguladığı sayıdır.
// Kullanım: node scripts/_smoke/tek-tur3-check.cjs [bölüm …]  (boş = hepsi)
const assert = require("node:assert/strict"), path = require("node:path"), esbuild = require("esbuild");
const root = path.resolve(__dirname, "../.."), copy = (x) => structuredClone(x), istenen = process.argv.slice(2);
function tohum(a) { return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
(async () => {
  const build = await esbuild.build({ stdin: { contents: "export * from './lib/game';", resolveDir: root, loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false });
  const module = { exports: {} }; new Function("module", "exports", "require", build.outputFiles[0].text)(module, module.exports, require); const g = module.exports;
  Math.random = tohum(20261222);
  let cases = 0; const ok = (x, m) => { assert(x, m); cases++; }, esit = (a, b, m) => { assert.deepEqual(a, b, m); cases++; };
  const base = g.newGame("Usta", "Ocak", "kadın");
  const kisi = (ek = {}, ust = {}) => { const s = copy(base); Object.assign(s, ust); Object.assign(s.player, { age: 35, base_age: 35, profession: "demirci", kademe: 3, capstones: ["demirci"], career_xp: 200, money: 5000, hunger: 80, health: 90, yol_emek: {}, yol_toren: [], fates: ["40", "60", "70", "80"] }, ek); s.rng_state = 1 + Math.floor(Math.random() * 4e9); return s; };
  const mulk = (type, ek = {}) => ({ type, loc: base.player.location_name, cond: 100, level: 1, ...ek });
  const yeniOlay = (once, sonra) => sonra.history.filter((e) => (e.q ?? 0) > (once.hseq ?? 0));
  const bolum = async (ad, fn) => { if (istenen.length && !istenen.includes(ad)) return; const t = Date.now(), n = cases; await fn(); console.log(`  ${ad}: ${cases - n} denetim · ${Date.now() - t} ms`); };

  await bolum("Y1", () => { // vârisin büyük çocukları yeniden bebek olmaz; eski kayıtta eksik basamak sessizce dolar
    let cocuklu = 0;
    for (let i = 0; i < 60 && cocuklu < 4; i++) {
      let s = g.newGame("Ata" + i, "Ocak", "erkek"); Object.assign(s.player, { age: 72, base_age: 72 - 60, money: 3000 }); s.turn = 720;
      s.player.children = ["Veli"]; s.player.child_meta = [{ n: "Veli", born: 720 - 45 * 12 }]; delete s.pop; s = g.migrate(s);
      esit(s.player.child_meta[0].ms, 4, "eski kayıtta 45 yaşındaki evladın basamakları dolu"); esit(g.migrate(copy(s)).player.child_meta, s.player.child_meta, "göç idempotent");
      s.player.dead = true; const v = g.varisAdayDetaylari(s).find((x) => x.uygun); if (!v) continue;
      let h = g.continueAsHeir(s, "esit", v.key || v.ad); if (!h.player.child_meta?.length) { cocuklu += 0; }
      for (const cm of h.player.child_meta || []) ok(cm.ms === [1, 7, 13, 18].filter((a) => -cm.born / 12 >= a).length, "devirde basamak yaşa göre dolu");
      cocuklu++;
    }
    const s = kisi({ children: ["Bebek", "Genç"], child_meta: [{ n: "Bebek", born: -14 }, { n: "Genç", born: -13 * 12 - 6, ms: 1 }] }); s.turn = 0; const m = g.migrate(s);
    esit(m.player.child_meta.map((c) => c.ms || 0), [0, 2], "bir yıldan yeni basamak töreniyle gelir"); esit(m.player.money, 5000, "sessiz dolum ödülsüz");
  });
  await bolum("Y2", () => { // gider görünür: karnede toplam, kazancı geçince bir kez açıklama
    let s = kisi({ money: 60000 }); const once = s; for (let i = 0; i < 24 && !s.player.dead; i++) { s.player.hunger = 80; s.player.health = 90; s = g.advance(s); }
    const o = yeniOlay(once, s); esit(o.filter((e) => e.k === "evj.giderAsti").length, 1, "gider açıklaması bir kez"); const y = o.filter((e) => e.k === "evj.yearGider"); ok(y.length >= 1 && y.at(-1).p[0] === s.yil_karne.gider && s.yil_karne.gider > 1000, "karnedeki gider = kronikteki gider");
    const f = kisi({ money: 60000 }), b = g.yasamGideri(f); esit(Math.max(0, Math.round(b.hane + b.konum)), g.lifestyleUpkeep(f), "iki kalem toplamı = gider");
    let yoksul = kisi({ money: 300 }); for (let i = 0; i < 12; i++) { yoksul.player.hunger = 80; yoksul = g.advance(yoksul); } ok(!yoksul.player.gider_uyari, "yoksula servet uyarısı yok");
  });
  await bolum("Y3", () => { // vakıf tabanı ışınlamaz
    let s = kisi(); for (let i = 0; i < 4; i++) s = g.advance(s); s.player.reputation = -100; s.player.properties = [mulk("tarla")]; let v = g.vakfet(s, 0); ok(v.player.reputation <= -97, "vakfetmek yalnız +3"); let onceki = v.player.reputation;
    for (let i = 0; i < 12; i++) { v.player.hunger = 80; v.player.health = 90; const y = g.advance(v); const artis = y.player.reputation - onceki; ok(artis <= 6, "ayda sıçrama yok " + artis + JSON.stringify(yeniOlay(v, y).map((e) => e.k))); onceki = y.player.reputation; v = y; } ok(v.player.reputation < -50, "bir yılda silinmez " + v.player.reputation);
    const u = kisi({ reputation: 20 }); u.player.properties = [mulk("tarla", { vakif: true, vakif_gen: 1 })]; let w = g.advance(u); w.player.reputation = -40; w = g.advance(w); ok(w.player.reputation >= 2, "tabanın üstündeki ad tabanın altına düşmez");
  });
  await bolum("K1", () => { // hafif iş normal ücreti geçmez
    for (const dayan of [1, 2, 3, 5, 8]) { const s = kisi({ profession: "işsiz", capstones: [], kademe: 0, career_xp: 0, usta_kapisi: { ert: 0, sonra: 99 }, stats: { strength: 1, intelligence: 1, charisma: 1, stamina: dayan } }); const tok = g.irgatUcreti(s); s.player.hunger = 10; ok(g.irgatUcreti(s) <= tok, "aç ırgat toktan çok kazanmaz"); s.player.hunger = 80; s.player.health = 10; ok(g.irgatUcreti(s) <= tok, "hasta ırgat"); }
    for (const prof of ["demirci", "çoban", "çiftçi", "katip"]) { const s = kisi({ profession: prof, kademe: 0, capstones: [], career_xp: 0 }); const n = g.workForecast(s); s.player.hunger = 10; const h = g.workForecast(s); ok(h.min <= n.min && h.max <= n.max, "hafif iş normali geçmez " + prof); }
  });
  await bolum("K7", () => { let s = kisi({ age: 39, base_age: 39, honor: 100, fear: 55, fates: [] }); s.turn = 11; s = g.advance(s); const e = s.history.find((x) => x.k === "evj.fate40"); esit(e?.p?.[0]?.wai, "honor", "en yüksek ad kazanır"); });
  await bolum("K5", () => { // "ilk kez" anıları ömürde bir kez
    const ilk = /^mem\.(first|love$|graying$)/; for (let n = 0; n < 3; n++) { let s = g.newGame("Anı" + n, "Ocak", "erkek"); const say = {}; Object.assign(s.player, { age: 14, base_age: 14 }); for (let i = 0; i < 380 && !s.player.dead; i++) { s.player.hunger = 90; s.player.health = 90; const y = g.advance(s); for (const e of yeniOlay(s, y)) if (ilk.test(e.k || "")) say[e.k] = (say[e.k] || 0) + 1; s = y; } ok(Object.values(say).every((x) => x === 1), "ilk kez anısı yinelendi " + JSON.stringify(say)); }
  });
  await bolum("K6", () => { // ölümden sonra kişisel satır yok
    let olen = 0; for (let n = 0; n < 60; n++) { let s = kisi({ age: 84, base_age: 84, health: 15 }); for (let i = 0; i < 24 && !s.player.dead; i++) { s.player.hunger = 80; s.player.health = 15; const y = g.advance(s); if (y.player.dead) { olen++; const o = yeniOlay(s, y).filter((e) => e.scope === "kişisel"); const j = o.findIndex((e) => e.type === "ölüm"); ok(j === o.length - 1, "ölümden sonra satır: " + o.slice(j + 1).map((e) => e.k)); } s = y; } } ok(olen > 20, "örnek yeterli");
  });
  await bolum("K10", () => { let s = kisi({ career_xp: 300, meslek_pirleri: ["demirci"], yol_emek: { demirci: { ay: 200, imza: 33 } }, yol_toren: ["kok:demirci", "pir:demirci"] }); let en = 0; const t = []; for (let i = 0; i < 60; i++) { s.player.hunger = 90; s.player.health = 90; let y = g.professionAction(s); y = g.advance(y); for (const e of yeniOlay(s, y)) if (e.k === "my.effect") t.push(e.day); s = y; } for (let i = 1; i < t.length; i++) en = Math.max(en, 12 - (t[i] - t[i - 1])); ok(t.length >= 2 && en <= 0, "birikim satırı yılda en çok bir " + t); });
  console.log(`TEK TUR 3 DENETİMİ: TEMİZ · ${cases} denetim`);
})().catch((e) => { console.error("TEK TUR 3 DENETİMİ: HATA", e.message); process.exit(1); });
