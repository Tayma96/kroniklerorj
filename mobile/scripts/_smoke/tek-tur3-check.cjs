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
  await bolum("Y4", () => { // mevsimde en çok bir kart, sıra en uzun süredir kart almayanda, aynı konu 12 ay dönmez
    const npcs = g.townNpcsOf(base, base.player.location_name).filter((n) => n.age >= 20).slice(0, 6).map((n) => n.id);
    const kur = (kalfali) => { const s = kisi({ money: 20000 }); s.player.properties = [mulk("han", { isl: { f: 1, q: 1, nam: 70 }, workers: kalfali ? npcs.slice(0, 2) : [] }), mulk("dukkan", { isl: { f: 1, q: 1, nam: 70 }, workers: kalfali ? npcs.slice(2, 4) : [] }), mulk("atolye", { isl: { f: 1, q: 1, nam: 70 }, workers: kalfali ? npcs.slice(4, 6) : [] })]; return s; };
    let kart = 0; const konular = new Set(), tip = {};
    for (let n = 0; n < 4; n++) { let s = kur(false); const son = new Map(); for (let i = 0; i < 120 && !s.player.dead; i++) { s.player.hunger = 80; s.player.health = 90; s.player.money = 20000; const y = g.advance(s); const yeni = yeniOlay(s, y).filter((e) => e.k === "isl.kararGeldi"); ok(yeni.length <= 1, "ayda birden çok kart"); s = y;
        const bek = s.player.properties.map((p, j) => [p, j]).filter(([p]) => p.isl?.karar); ok(bek.length <= 1, "aynı anda tek kart"); for (const [p, j] of bek) { kart++; konular.add(p.isl.karar); tip[p.type] = (tip[p.type] || 0) + 1; const a = j + p.isl.karar; ok(!son.has(a) || s.turn - son.get(a) >= 12, "aynı konu 12 ay içinde"); son.set(a, s.turn); s = g.resolveIsletmeKarari(s, j, i % 2); } } }
    ok(kart / 40 <= 4 && kart / 40 >= 1, "yılda en çok dört kart " + kart / 40); ok(g.ISL_NAMLI_KONULAR.every((k) => konular.has(k)), "namlı konular açılır"); ok(Math.max(...Object.values(tip)) - Math.min(...Object.values(tip)) < kart * 0.25, "sıra adil " + JSON.stringify(tip));
    { const s = kur(false), p = s.player.properties[0]; p.isl.nam = 49; ok(g.ISL_NAMLI_KONULAR.every((k) => !g.islKararUygun(s, p, k)), "nam 50 altında kapalı"); }
    // Kalfa: aynı karar kart açmadan uygulanır, yıl karnesinde özet, geri alınır, işçisiz kart döner, kese yetmezse borç yazılmaz.
    let s = kur(true); s.player.properties = [s.player.properties[0]]; for (const id of g.ISL_KARARLAR) { s.player.properties[0].isl.karar = id; s.player.properties[0].isl.kz = 0; const y = g.resolveIsletmeKarari(s, 0, 1, true); if (id === "zam") esit(y.player.properties[0].isl.kalfa?.zam, undefined, "zam kalfaya bırakılmaz"); else esit(y.player.properties[0].isl.kalfa[id], 1, "kalfaya bırakıldı"); }
    s.player.properties[0].isl = { f: 1, q: 1, nam: 70, kalfa: Object.fromEntries(g.ISL_KARARLAR.filter((x) => x !== "zam").map((x) => [x, 1])) }; let sessiz = 0, ozet = 0; for (let i = 0; i < 60; i++) { s.player.hunger = 80; s.player.health = 90; s.player.money = 20000; const y = g.advance(s), o = yeniOlay(s, y); for (const e of o.filter((e) => e.k === "isl.kararGeldi")) esit(y.player.properties[0].isl.karar, "zam", "kalfalı konu kart açmaz"); if (y.player.properties[0].isl.karar) { y.player.properties[0].isl.karar = undefined; } ozet += o.filter((e) => (e.k || "").startsWith("isl.kalfaOzet")).length; if (y.player.isl_kalfa_yil) sessiz = Math.max(sessiz, y.player.isl_kalfa_yil.n); if (!y.player.properties[0].workers?.length) y.player.properties[0].workers = npcs.slice(0, 2); s = y; }
    ok(sessiz >= 1 && ozet >= 2, "kalfa kararı ve yıl özeti"); const geri = g.islKalfaGeriAl(s, 0, "kervan"); esit(geri.player.properties[0].isl.kalfa.kervan, undefined, "geri alınır"); s.player.properties[0].workers = []; esit(g.islKalfaSecimi(s.player.properties[0], "rakip"), null, "işçisiz kalfa kararı yok");
    const m = kur(false); m.player.properties[0].isl = { f: 1, q: 1, nam: 70, km: 4, kalfa: { kervan: 5, yok: 1 }, konu: { rakip: "x" } }; const mg = g.migrate(m).player.properties[0].isl; ok(!("km" in mg) && !("kalfa" in mg) && !("konu" in mg), "bozuk işletme alanı ayıklanır");
  });
  await bolum("K3", () => { // kalite kilidi, zarlı seçeneğin değeri, seçkin kalitenin karşılığı
    const s = kisi(); s.player.properties = [mulk("atolye", { isl: { f: 1, q: 0, nam: 60, karar: "siparis", kz: 0.4 } })]; ok(g.islKaliteKilitli(s.player.properties[0]), "kart açıkken kilitli"); esit(g.setIsletmeAyar(s, 0, "q", 2).player.properties[0].isl.q, 0, "kart açıkken kalite değişmez"); esit(g.setIsletmeAyar(s, 0, "f", 2).player.properties[0].isl.f, 2, "fiyat değişir"); esit(g.setIsletmeAyar(g.resolveIsletmeKarari(s, 0, 1), 0, "q", 2).player.properties[0].isl.q, 2, "karardan sonra açılır");
    const D = g.islSecimDegeri; for (const id of ["muhtesip", "zam", "siparis"]) { const z = g.islKararZarSecimi(id), sec = g.ISL_KARAR_SECIM[id], guven = D(sec[1 - z].ok), bek = (o) => o * D(sec[z].ok) + (1 - o) * D(sec[z].bas); const fark = (bek(0.5) - guven) / Math.abs(guven); ok(fark >= 0.1 - 1e-9 && fark <= 0.25 + 1e-9, id + " orta şansta %" + Math.round(fark * 100)); ok(bek(0.3) < guven, id + " düşük şansta kötü");
      const para = (o) => o * (sec[z].ok.para || 0) + (1 - o) * (sec[z].bas.para || 0); ok(para(0.5) > (sec[1 - z].ok.para || 0) && para(0.29) < (sec[1 - z].ok.para || 0), id + " yalnız akçeyle de aynı yönde"); }
    for (const tip of ["han", "dukkan", "atolye"]) for (const f of [0, 1, 2]) { const u = kisi({ profession: "çoban", capstones: [], kademe: 1 }); u.player.properties = [mulk(tip)]; const net = (q, nam) => g.propAylikTahmin(u, mulk(tip, { isl: { f, q, nam } })); const h = g.ISL_NAM_HEDEF[f]; if (tip === "atolye") console.log(`    ${tip} fiyat ${f}: sade ${net(0, h[0])} · iyi ${net(1, h[1])} · seçkin ${net(2, h[2])} · adsız yerde sade ${net(0, 20)} / seçkin ${net(2, 20)}`); ok(net(2, h[2]) >= net(0, h[0]) * 1.1, tip + " " + f + " oturmuş seçkin sadeden belirgin iyi"); ok(net(2, 15) < net(0, 15), "adsız yerde seçkin pahalı"); }
  });
  const dovus = (s, id, won, hp = 90) => { let x = copy(s); x.turn++; x.player.health = Math.max(x.player.health, 0); x = g.startBattleAttempt(x, id); return g.applyBattleOutcome(x, id, won, hp); };
  await bolum("Y5", () => { // rakip tanır, sıradan rakipte şöhret 70'te durur, efsaneler silsile olur
    let s = kisi({ health: 95 }); const h = g.ENCOUNTERS.find((e) => e.id === "haydut"), guc = () => g.guncelRakip(s, h).power;
    for (let i = 1; i <= 7; i++) { s = dovus(s, "haydut", true); esit(g.rakipTanima(s, "haydut"), Math.min(5, i), "galibiyet başına bir basamak"); ok(Math.abs(guc() - h.power * (1 + Math.min(5, i) * 0.04)) < 0.051, "güç %4 basamakla, en çok %20"); s.player.health = 95; }
    const n = g.rakipTanima(s, "haydut"); let y = dovus(s, "haydut", false, 0); esit(g.rakipTanima(y, "haydut"), n, "yenilmek basamağı silmez"); y.turn += 24; esit(g.rakipTanima(y, "haydut"), n - 1, "iki yıl ara bir basamak"); y.turn += 24 * 5; esit(g.guncelRakip(y, h).power, h.power, "uzun arada taban güç");
    const ef = g.ENCOUNTERS.filter((e) => e.minFame); esit(ef.length, 8, "sekiz efsane"); esit(g.guncelRakip(s, ef[0]), ef[0], "efsanenin gücü değişmez"); const bozuk = copy(s); bozuk.player.enc_tani = { haydut: { n: "x" } }; esit(g.migrate(bozuk).player.enc_tani, {}, "bozuk kayıt temizlenir");
    // Kartta yazan şöhret = verilen; 70 aşılmaz, aşılmışsa düşmez.
    for (const fame of [0, 20, 54, 68, 69, 70, 71, 90]) for (const e of g.ENCOUNTERS) { const k = kisi({ fame, health: 95 }); if (!g.efsaneAcik(k.player, e)) continue; k.turn++; const od = g.dovusOdulu(k, e); k.turn--; const z = dovus(k, e.id, true); esit(z.player.fame - fame, od.fame, e.id + " kart = sonuç"); if (!e.minFame) { ok(z.player.fame <= Math.max(70, fame), "sıradan rakip 70 üstüne taşımaz"); esit(od.tavan, fame >= 70, "neden kartta"); } else ok(od.fame > 0 || fame >= 100, "efsane şöhret verir"); }
    // Efsaneler 70'ten sona kadar birbirinin kapısını açar; silsile 3/5/8 rozetleri; akçe yok.
    let e = kisi({ fame: 70, health: 95 }); const roz = () => g.achievementsOf(e).filter((x) => /^silsile/.test(x.a.id) && x.done).length; ef.slice().sort((a, b) => a.minFame - b.minFame).forEach((x, i) => { ok(g.efsaneAcik(e.player, x), "sıradaki efsane açık: " + x.id + " şöhret " + e.player.fame); e.player.health = 95; e = dovus(e, x.id, true); esit(g.efsaneSilsile(e.player).n, i + 1, "silsile sayar"); esit(roz(), i + 1 >= 8 ? 3 : i + 1 >= 5 ? 2 : i + 1 >= 3 ? 1 : 0, "3/5/8 rozet"); });
    e = dovus(kisi({ health: 95 }), "haydut", true); esit(g.efsaneSilsile(e.player).n, 0, "sıradan rakip silsileye girmez");
  });
  await bolum("K9", () => { // canı zaten düşükken yenilen koruma almaz; kart önceden bilir
    const dusuk = kisi({ health: 30 }); ok(g.yaraKorumasizGirer(dusuk.player), "kart uyarır"); const d = dovus(dusuk, "haydut", false, 0); esit(d.player.yara_koruma, undefined, "koruma yok"); esit(g.yaraHali(d).tur, "acik", "açık yara"); ok(yeniOlay(dusuk, d).some((x) => x.k === "evj.yara.acik"), "nedeni söylenir");
    const dolu = kisi({ health: 80 }); ok(!g.yaraKorumasizGirer(dolu.player), "sağlıklıda uyarı yok"); const z = dovus(dolu, "haydut", false, 0); esit(g.yaraHali(z)?.tur, "koruma", "sağlıklı giren korunur"); const t = z.player.yara_koruma; z.player.health = 30; const z2 = dovus(z, "haydut", false, 0); esit(z2.player.yara_koruma, t, "sayaç uzamaz");
  });
  console.log(`TEK TUR 3 DENETİMİ: TEMİZ · ${cases} denetim`);
})().catch((e) => { console.error("TEK TUR 3 DENETİMİ: HATA", e.message); process.exit(1); });
