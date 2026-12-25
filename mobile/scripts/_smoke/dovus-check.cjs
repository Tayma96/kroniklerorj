// Dövüş: denge sınırları, seçim anlamı, sonuç ↔ metin ↔ görüntü eşleşmesi. Hayat simülasyonu yok (~15 sn).
const assert = require("node:assert/strict"), path = require("node:path"), root = path.resolve(__dirname, "../..");
const box = { exports: {} };
const built = require("esbuild").buildSync({ stdin: { contents: 'export * as g from "./lib/game"; export * as cb from "./lib/combat"; export * as k from "./lib/dovus-koreografi"; export * as klip from "./lib/dovus-klip"; export {duelloTemsili} from "./lib/online/duello-temsil"; export {DOVUS_METIN} from "./lib/i18n-dovus"; export {tFor} from "./lib/i18n";', resolveDir: root, loader: "ts" },
  bundle: true, write: false, platform: "node", format: "cjs", logLevel: "error", alias: { "@react-native-async-storage/async-storage": path.join(__dirname, "as-stub.cjs") } });
new Function("module", "exports", "require", built.outputFiles[0].text)(box, box.exports, require);
const { g, cb, k, klip, duelloTemsili, DOVUS_METIN, tFor } = box.exports;

// ── 1. Tek hamleyi tekrarlamak yol değildir; okuyan oyuncu sallayandan belirgin iyidir ──
const oyuncu = (yas, guc, daya, esya) => { const s = g.newGame("Sınama", "Dövüş", "erkek"); Object.assign(s.player, { age: yas, base_age: yas, health: 100, hunger: 100, energy: 100, fame: 40 }); Object.assign(s.player.stats, { strength: guc, stamina: daya }); Object.assign(s.player.equipped, esya); for (const x of Object.values(esya)) if (x) s.player.inventory[x] = 1; return s.player; };
const YENEN = { ozel: "hamle", hamle: "savustur", savustur: "ozel" }; // değer anahtarı yener: hamle özeli, savuştur hamleyi, özel savuşturmayı
const oku = (bs) => { const a = bs.intentShown, b = bs.intentAlt; let m = !b ? YENEN[a] : YENEN[b] === a ? a : YENEN[a] === b ? b : YENEN[a]; return bs.breath < cb.battleMoveCost(m) && bs.breath < bs.breathMax ? "toparlan" : m; };
const dovus = (p, e, tohum, sec) => { let bs = cb.startBattle(p, e, (tohum * 7919 + 13) >>> 0); while (!bs.over && bs.round < 120) { const y = cb.stepBattle(bs, p, sec(bs)); bs = y === bs ? cb.stepBattle(bs, p, "hamle") : y; } return bs; };
const N = 80, oran = (p, e, sec) => { let w = 0, t = 0; for (let n = 0; n < N; n++) { const b = dovus(p, e, n, sec); assert(b.over, "Dövüş bitmedi: " + e.id); w += +b.won; t += b.round - 1; } return { w: w / N, t: t / N }; };
const kur = [["acemi", oyuncu(17, 3, 3, { silah: "bicak" })], ["usta", oyuncu(38, 8, 7, { silah: "kilic", zirh: "zincir_zirh" })]];
let hucre = 0, turlar = [];
for (const [ad, p] of kur) for (const id of ["ayi", "duello", "reis", "kusatma"]) {
  const e = g.ENCOUNTERS.find((x) => x.id === id), iyi = oran(p, e, oku); turlar.push(iyi.t); hucre++;
  assert(iyi.t >= 2 && iyi.t <= 13, `${ad}/${id}: ${iyi.t.toFixed(1)} tur`);
  for (const m of ["hamle", "ozel"]) { const tek = oran(p, e, () => m); assert(tek.w <= Math.max(0.45, iyi.w - 0.35), `${ad}/${id}: hep ${m} %${Math.round(tek.w * 100)}, okuyan %${Math.round(iyi.w * 100)}`); }
}
// ── 2. Aylık çiftlik yok: aynı ay ikinci dövüş başlamaz ──
const s = g.newGame("Sınama", "Dövüş", "erkek"); s.player.age = s.player.base_age = 30; s.player.health = 100;
const bir = g.startBattleAttempt(s, "haydut"); assert.equal(bir.player.battle_turn, s.turn, "İlk dövüş başlamadı"); const iki = g.startBattleAttempt(bir, "ayi"); assert.equal(iki.player.battle_pending.id, "haydut"); assert.equal(iki.rng_state, bir.rng_state, "Aynı ay ikinci dövüş açıldı");

// ── 3. Motorun verdiği her sonucun altı dilde satırı ve görüntüde temas anı vardır; düşen can temaslarla aynıdır ──
const SONUC = ["isabet", "savusturma", "kirma", "bitiris", "karsilikli", "siyirma", "iska", "savusturuldu", "kirildi", "nefes"];
for (const x of [...SONUC, "kalkan", "kalkanIki"]) for (const [dil, d] of Object.entries(DOVUS_METIN)) { assert(d["cb.son." + x], `${dil}: cb.son.${x} yok`); assert.equal(tFor(dil, "cb.son." + x), d["cb.son." + x]);
  const uc = ["", ".2", ".3"].map((c) => d["cb.son." + x + c]), delik = (m) => (m.match(/%\d/g) || []).sort().join(); assert.equal(new Set(uc).size, 3, `${dil}: cb.son.${x} çeşitleri aynı ya da eksik`); for (const m of uc) assert.equal(delik(m), delik(uc[0]), `${dil}: cb.son.${x} çeşidinde sayı eksik`); }
const gorulen = new Set(); let tur = 0;
const HAMLE = ["hamle", "ozel", "savustur", "toparlan"];
let yerKaz = 0, sikis = 0, diz = 0, ustUste = 0;
for (const [, p0] of kur) for (const kalkan of [false, true]) { const p = { ...p0, equipped: { ...p0.equipped, ...(kalkan ? { kalkan: "kalkan" } : {}) } };
  for (const e of g.ENCOUNTERS) for (let n = 0; n < 6; n++) { let bs = cb.startBattle(p, e, n * 104729 + 7), i = n, m = k.ilkMeydan(1, 0.42, 0.42, 0.68);
    while (!bs.over && bs.round < 60) { const once = bs, sec = n % 2 ? oku(bs) : HAMLE[(i++ * 7 + n) % 4]; let y = cb.stepBattle(bs, p, sec); if (y === bs) y = cb.stepBattle(bs, p, "hamle"); bs = y; const v = bs.son; tur++;
      assert(v && SONUC.includes(v.sonuc), "Sonuç adı yok"); gorulen.add(v.blok ? "kalkan" : v.sonuc);
      assert.equal(bs.log.some((l) => l.k === cb.sonSatiri(v).k), true, "Satır günlükte yok");
      if (once.son && once.son.sonuc === v.sonuc && !!once.son.blok === !!v.blok) { ustUste++; assert.notEqual(cb.sonSatiri(once.son).k, cb.sonSatiri(v).k, v.sonuc + ": aynı cümle üst üste"); }
      const c = k.koreografi({ v, no: bs.round, solAzami: bs.playerMax, sagAzami: bs.enemyMax, bitti: bs.over ? (bs.won ? "sag" : "sol") : null, meydan: m });
      { // süreklilik: tur kalınan yerden başlar, yazılan yerde biter; vurulan yer kaybeder, kimse meydandan taşmaz
        const S = (t) => c.once.sol + k.govdeAni(c.solGovde, t).ileri * c.olc.sol, R = (t) => c.once.sag - k.govdeAni(c.sagGovde, t).ileri * c.olc.sag, son = c.zaman.at(-1).o, yakin = (a, b) => Math.abs(a - b) < 1e-6;
        assert(yakin(S(0), m.sol) && yakin(R(0), m.sag) && k.govdeAni(c.solGovde, 0).coker === m.dSol.coker, "Tur kalınan yerden başlamadı");
        if (!bs.over) { assert(yakin(S(son), c.sonra.sol) && yakin(R(son), c.sonra.sag), v.sonuc + ": tur bıraktığı yerde bitmedi"); assert(yakin(k.govdeAni(c.solGovde, son).coker, c.sonra.dSol.coker), "Duruş taşınmadı"); }
        for (let t = 0; t <= son; t += 40) assert(S(t) > 0.09 && R(t) < m.dunya - 0.09 && R(t) - S(t) > 0.2, `${v.sonuc}@${t}: iç içe ya da dışarıda`);
        if (["isabet", "savusturma", "kirma", "bitiris"].includes(v.sonuc)) assert(c.sonra.sag >= m.sag - 1e-6 || bs.over, "Vurulan rakip yer kazandı");
        if (["iska", "savusturuldu", "kirildi", "nefes"].includes(v.sonuc)) assert(c.sonra.sol <= m.sol + 1e-6 || bs.over, "Vurulan oyuncu yer kazandı");
        if (Math.abs(c.sonra.sol - m.sol) > 0.03) yerKaz++; if (c.sonra.sol <= 0.1301 || c.sonra.sag >= m.dunya - 0.1301) sikis++; if (Math.max(c.sonra.dSol.coker, c.sonra.dSag.coker) > 0.5) diz++; m = c.sonra;
      }
      assert(c.temaslar.length && c.toplam > 500 && c.toplam < 3200, `${v.sonuc}: süre ${c.toplam}`);
      assert.equal(c.temaslar.reduce((a, t) => a + t.sol, 0), v.alinan, v.sonuc + ": oyuncunun canı"); assert.equal(c.temaslar.reduce((a, t) => a + t.sag, 0), v.sonuc === "nefes" ? 0 : v.verilen, v.sonuc + ": rakibin canı");
      if (v.sonuc !== "nefes") assert.equal(Math.max(0, once.enemyHp - v.verilen), bs.enemyHp, "Verilen vuruş canla uyuşmuyor"); // nefeste `verilen` toplanan nefestir
    } } }
for (const x of ["isabet", "savusturma", "kirma", "bitiris", "karsilikli", "siyirma", "iska", "savusturuldu", "kirildi", "nefes", "kalkan"]) assert(gorulen.has(x), "Hiç görülmeyen sonuç: " + x);
assert(ustUste > 50, "Üst üste aynı sonuç hiç sınanmadı");
assert(yerKaz > tur * 0.5 && sikis > 0 && diz > 0, `Meydan durgun: ${yerKaz}/${sikis}/${diz}`);

// ── 4. Geçişte sıçrama yok: art arda iki karede poz ve gövde sınırlı değişir, zaman geri gitmez ──
const D = { isabet: ["hamle", "ozel", 18, 0], savusturma: ["savustur", "hamle", 15, 0], kirma: ["ozel", "savustur", 25, 0], bitiris: ["ozel", "hamle", 30, 0], karsilikli: ["hamle", "hamle", 7, 8], siyirma: ["savustur", "savustur", 5, 6], iska: ["ozel", "hamle", 0, 14], savusturuldu: ["hamle", "savustur", 0, 12], kirildi: ["savustur", "ozel", 0, 14], nefes: ["toparlan", "hamle", 26, 8] };
let enHizli = 0;
for (const [sonuc, [mv, em, verilen, alinan]] of Object.entries(D)) for (const bitti of [null, ...(verilen && sonuc !== "nefes" ? ["sag"] : []), ...(alinan ? ["sol"] : [])]) for (const kez of [undefined, 0, 1, 2]) for (let no = 1; no < 7; no++) {
  const c = k.koreografi({ v: { mv, em, sonuc, verilen, alinan, ...(kez === undefined ? {} : { kez }) }, no, solAzami: 100, sagAzami: 100, bitti });
  for (const y of ["sol", "sag"]) { let o = null, og = null, ot = -1; for (let r = 0; r <= c.toplam; r += 8) { const t = k.oyunAni(c.zaman, r), p = k.tarafPozu(c[y], t, c.cesit, false), gv = k.govdeAni(c[y + "Govde"], t); assert(t >= ot, "Zaman geri gitti");
    if (o) { const d = Math.max(...p.map((a, i) => Math.abs(a - o[i]))); enHizli = Math.max(enHizli, d); assert(d < 40 && Math.abs(gv.ileri - og.ileri) * c.olc[y] < 0.045, `${sonuc}/${y}@${r}: sıçrama ${d.toFixed(0)}`); } o = p; og = gv; ot = t; } }
}
// Aynı sonuç üst üste gelince görüntü de değişir: üç çeşidin gövde yolu birbirinden ayrıdır.
for (const [sonuc, [mv, em, verilen, alinan]] of Object.entries(D)) { if (sonuc === "bitiris" || sonuc === "nefes") continue;
  const yol = [0, 1, 2].map((kez) => { const c = k.koreografi({ v: { mv, em, sonuc, verilen, alinan, kez }, no: 3, solAzami: 100, sagAzami: 100, bitti: null }); return Array.from({ length: 40 }, (_, i) => { const t = k.oyunAni(c.zaman, (c.toplam * i) / 39); return [...k.tarafPozu(c.sol, t, c.cesit, false), ...k.tarafPozu(c.sag, t, c.cesit, false), k.govdeAni(c.solGovde, t).ileri * 60, k.govdeAni(c.sagGovde, t).ileri * 60]; }); });
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const fark = Math.max(...yol[a].map((x, i) => Math.max(...x.map((v, j) => Math.abs(v - yol[b][i][j]))))); assert(fark > 12, `${sonuc}: ${a + 1}. ve ${b + 1}. vuruş aynı görünüyor (${fark.toFixed(1)})`); } }
// ── 4c. Sonuç canı: çubuk, sayı ve satır kayda geçen candır; zafer ve yenilgi aynı tabanda, ölüm yalnız hasımda ve sıfırda ──
{ const p0 = kur[1][1], giris = Math.round(p0.health), durum = (id) => { const x = g.newGame("Sınama", "Dövüş", "erkek"); Object.assign(x.player, JSON.parse(JSON.stringify(p0))); return g.startBattleAttempt(x, id); };
  for (const id of ["haydut", "ayi", "turnuva", "gures", "duello"].filter((x) => g.ENCOUNTERS.some((e) => e.id === x))) for (const kazandi of [true, false]) for (const hp of kazandi ? [1, 20, 60, giris] : [0]) {
    const st = durum(id), a = g.applyBattleOutcome(st, id, kazandi, hp).player, taban = g.dovusTabani(st.player, id, giris);
    assert(!a.dead && a.health >= 1 && a.health <= giris, `${id}: sonuç canı ${a.health}`); if (kazandi) assert(a.health >= Math.min(taban, giris), `${id}: zafer canı ${a.health} < taban ${taban}`);
    assert.equal(g.applyBattleOutcome(st, id, kazandi, hp).player.health, a.health, "Önizleme ile kayıt ayrı can veriyor"); }
  const hasim = () => { const x = durum("haydut"); delete x.player.battle_pending; delete x.player.battle_turn; x.story = { ...(x.story || {}), nemesis: { name: "Hasım", power: 40 } }; return x; };
  const nz = g.applyNemesisOutcome(hasim(), true, 1).player, no = g.applyNemesisOutcome(hasim(), false, 0).player, nk = g.applyNemesisOutcome(hasim(), false, 12).player;
  assert(!nz.dead && nz.health >= 1, "Hasım zaferi"); assert(no.dead && no.health <= 0, "Hasım ölümünde can sıfır değil"); assert(!nk.dead && nk.health > 0, "Hasım yenilgisi");
  const fs = require("node:fs"), ekran = fs.readFileSync(path.join(root, "lib/sayfa/savas/dovus.tsx"), "utf8"), giris_ = fs.readFileSync(path.join(root, "app/oyun/savas.tsx"), "utf8");
  assert.equal((ekran.match(/applyBattleOutcome\(state/g) || []).length, 1, "Sonuç ekranda birden çok yerde hesaplanıyor"); assert(ekran.includes("sonCan = bitti && son ? Math.round(son.player.health) : null") && ekran.includes("sonCan={sonCan}"), "Çubuk kayda geçen cana dolmuyor");
  assert(ekran.includes('applyParams(t("cb.can"), [Math.round(q.health)])') && !/Math\.round\(p\.health\)\} →/.test(ekran), "Sonuç satırında iki can yazıyor");
  assert(giris_.includes("setPerde(null)") && (giris_.match(/setPerde\(\{/g) || []).length >= 3, "Arena yüklenmeden önceki kare kalkıyor");
}
// ── 4b. Klip kapısı: figürler klibin ilk karesindeki yere gelir, bitince son karesindeki yerde bekler; klip yoksa figürler oynar ──
{ const kl = { video: 1, oran: 0.75, sure: 2600, temas: 900, bas: { sol: 0.24, sag: 0.76 }, bit: { sol: 0.2, sag: 0.35 } }, W = 374, H = 520;
  const m0 = { ...k.ilkMeydan(W, 150, 150, 250), sol: 150, sag: 350, kam: 90, dSol: { egim: 9, coker: 0.6, dusuk: 0.85 } }, b = klip.kapiYeri(kl, kl.bas, W, H), kp = k.kapiyaGit(m0, b);
  const yer = (c, t) => [c.once.sol + k.govdeAni(c.solGovde, t).ileri * c.olc.sol, c.once.sag - k.govdeAni(c.sagGovde, t).ileri * c.olc.sag], es = (a, x) => a.forEach((v, i) => assert(Math.abs(v - x[i]) < 1e-6, "Klip kapısı yeri tutmuyor"));
  es(yer(kp, 0), [150, 350]); es(yer(kp, kp.toplam), [90 + b.sol * W, 90 + b.sag * W]); assert.equal(k.govdeAni(kp.solGovde, kp.toplam).coker, 0, "Kapıda gard yok");
  const v = { mv: "ozel", em: "hamle", sonuc: "bitiris", verilen: 40, alinan: 0 }, tam = k.koreografi({ v, no: 3, solAzami: 100, sagAzami: 100, bitti: "sag", meydan: kp.sonra }), son = klip.kapiYeri(kl, kl.bit, W, H), c = k.kapidanCik(tam, son);
  es([yer(c, c.zaman.at(-1).o)[0], c.sonra.sag], [c.kam[1] + son.sol * W, c.kam[1] + son.sag * W]);
  assert.deepEqual(klip.turKlibi(v, "sag", false, 100, 100), { adlar: ["bitiris", "dusus"], vuran: "sol" }); assert.equal(klip.turKlibi(v, null, false, 100, 100).adlar[0], "agir"); assert.equal(klip.turKlibi(v, null, true, 100, 100), null, "Ağır klip dövüşte birden çok");
  assert.equal(klip.turKlibi({ ...v, sonuc: "isabet", verilen: 12 }, null, false, 100, 100), null, "Sıradan hamle klip açıyor"); assert.equal(klip.klipBul("oyuncu_e-kilic_kalkan", "rakip-kilic_kalkan", klip.turKlibi(v, "sag", false, 100, 100), {}), null);
  assert.equal(klip.klipBul("oyuncu_e-kilic_kalkan", "rakip-kilic_kalkan", klip.turKlibi(v, "sag", false, 100, 100), { "oyuncu_e-kilic_kalkan|rakip-kilic_kalkan|dusus-sol": kl }), kl); assert.equal(klip.klipBul(null, "rakip-kilic_kalkan", "giris", {}), null);
}
// ── 5. Çevrimiçi düello: sahne sunucunun kazananını gösterir, aynı olay hep aynı oynar ──
for (const kazandi of [true, false]) for (const [a, b] of [[40, 40], [41, 40], [60, 22], [22, 60], [0, 0], [99, 87]]) {
  const d = duelloTemsili(kazandi, a, b), son = d.at(-1); assert.deepEqual(duelloTemsili(kazandi, a, b), d); assert.equal(d.length, 3);
  assert.equal(kazandi ? son.sag : son.sol, 0, "Kaybeden ayakta"); assert(kazandi ? son.sol > 0 : son.sag > 0, "Kazanan düştü"); assert.equal(son.bitti, kazandi ? "sag" : "sol");
  for (const x of d.slice(0, 2)) assert(x.sol > 0 && x.sag > 0 && !x.bitti, "Düello erken bitti");
}
console.log(`DÖVÜŞ: TEMİZ · ${hucre} denge hücresi, ort. ${(turlar.reduce((a, b) => a + b, 0) / turlar.length).toFixed(1)} tur · ${tur} tur sonuç=metin=görüntü · ${gorulen.size} ayrı tepki · yer değişen tur %${Math.round((yerKaz / tur) * 100)}, sıkışma ${sikis}, diz çökme ${diz} · en hızlı ${enHizli.toFixed(0)}°/kare`);
