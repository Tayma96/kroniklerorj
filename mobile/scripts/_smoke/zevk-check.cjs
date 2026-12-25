// Oyun zevki denetimi: hayatları arayüzün gerçek ay akışıyla (lib/month-scene.ts) oynar ve "bunu gördüm" hissini ölçer.
// Ölçer: 13 yaşa dokunuş, kart tekrarı (24 ay / hayat / vâris), ay notu çeşitliliği, boş ay, kese.
// Kullanım: node scripts/_smoke/zevk-check.cjs  [ZVK_HAYAT=4] [ZVK_TOHUM=7] [ZVK_KOK=<mobile klasörü>] [ZVK_AYRINTI=1]
const path = require("path");
const KOK = process.env.ZVK_KOK || path.join(__dirname, "..", "..");
const esbuild = require(path.join(__dirname, "..", "..", "node_modules", "esbuild"));
const paket = esbuild.buildSync({
  stdin: { contents: 'export * as g from "./lib/game"; export * as ms from "./lib/month-scene"; export { tFor, renderEvt } from "./lib/i18n";', resolveDir: KOK, loader: "ts" },
  bundle: true, platform: "node", format: "cjs", write: false, jsx: "automatic", logLevel: "error",
  external: ["react", "react-native", "react-native-*", "expo*", "@expo/*", "@shopify/*"],
  loader: { ".webp": "empty", ".png": "empty", ".jpg": "empty", ".mp3": "empty", ".m4a": "empty", ".mp4": "empty", ".ttf": "empty" },
});
const bos = new Proxy(function () { return bos; }, { get: (t, k) => (k === "__esModule" ? false : k === Symbol.toPrimitive ? () => "" : bos), apply: () => bos, construct: () => bos });
const kutu = { exports: {} };
new Function("module", "exports", "require", paket.outputFiles[0].text)(kutu, kutu.exports, (n) => (/^(react|react-native|expo|@expo|@shopify)/.test(n) ? bos : require(n)));
const { g, ms, tFor, renderEvt } = kutu.exports;
let z = (+process.env.ZVK_TOHUM || 7) >>> 0; // tohumlu zar: aynı kaynak aynı ölçümü verir
Math.random = () => { z = (z + 0x6d2b79f5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tr = (k) => tFor("tr", k), metin = (k, f) => { const x = tr(k); return x === k ? f || "" : x; };
const kelime = (s) => (String(s || "").match(/[\p{L}\p{N}]+/gu) || []).length, sec = (n) => Math.floor(Math.random() * n), R = (a) => a[sec(a.length)];
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

// Ayın kartını okur ve rastgele cevaplar: { s, id, w: kelime, d: dokunuş }
function kart(s) {
  const m = ms.pendingMonthScene(s); if (!m) return { s, id: null, w: 0, d: 0 };
  const q = s.hseq || 0; let s2 = s, id = "", b = "", d = 1;
  const dene = (fn, n) => { const ilk = sec(n); for (let i = 0; i < n; i++) { const y = fn((ilk + i) % n); if (y !== s && ms.pendingMonthScene(y)?.id !== m.id) return y; } return s; };
  if (m.dilemma) { const k = m.dilemma; id = k.id; b = [metin(`dil.${k.id}.t`, k.title), metin(`dil.${k.id}.x`, k.text), ...k.choices.map((c, i) => metin(`dil.${k.id}.c${i}`, c.label))].join(" "); s2 = dene((i) => ms.chooseMonthDilemma(s, m.id, i), k.choices.length); }
  else if (m.mek) { const k = m.mek.id; id = "mek." + k; b = (k === "yol" ? ["mek.yol.t", "mek.yol.x", "mek.yol.cirak", "mek.yol.medrese"] : ["t", "x", "a", "ad", "b", "bd"].map((x) => `mek.kart.${k}.${x}`)).map((x) => metin(x)).join(" "); s2 = dene((i) => ms.chooseMonthMektep(s, m.id, i), 2); }
  else if (m.hus) { id = "husumet"; b = metin("f6.hus.x"); s2 = dene((i) => ms.chooseMonthHusumet(s, m.id, i), 3); }
  else if (m.kir) { id = "kir." + m.kir.tip; b = metin(`kir.${m.kir.tip}.x`); s2 = dene((i) => ms.chooseMonthKirilma(s, m.id, i), 2); }
  else if (m.kan) { id = "kan." + m.kan.id; s2 = dene((i) => ms.chooseMonthKanca(s, m.id, i), 2); }
  else if (m.opp) { id = "opp." + m.opp.key; b = metin(`opp.${m.opp.key}.t`, m.opp.title) + " " + metin(`opp.${m.opp.key}.x`, m.opp.desc); if (sec(2)) { let x = ms.progressMonthOpportunity(s, m.id, "play"); x = ms.progressMonthOpportunity(x, m.id, "result", sec(2) === 0); s2 = ms.resolveMonthOpportunity(x, m.id); d = 3; } else s2 = ms.resolveMonthOpportunity(s, m.id, true); }
  for (let k = 0, x; k < 3 && m.dilemma && /^gures_/.test(m.dilemma.id) && (x = ms.pendingMonthScene(s2)); k++) { b += " " + metin(`dil.${x.dilemma.id}.x`); const y = x; s2 = ms.chooseMonthDilemma(s2, y.id, sec(3)); d++; } // akran güreşi: üç hamleye kadar
  if (ms.pendingMonthScene(s2)) s2 = { ...s2, monthScene: { id: m.id, generation: m.generation, turn: m.turn, kind: m.kind, done: true }, _takildi: 1 };
  const son = s2.history.filter((e) => (e.q || 0) > q && g.onemliMi(e)).map((e) => renderEvt(e.k, e.text, e.p, "tr", tr, false)).join(" ");
  return { s: s2, id, w: kelime(b) + kelime(son), d };
}
// Ana ekranın açtığı öbür kararlar (kapı, hesap, mikro an, tezgâh, destan…): kimlik metin kalıbına kadar iner.
function digerleri(s) {
  const ad = []; const yap = (id, fn) => { const y = fn(s); if (y && y !== s) { s = y; ad.push(id); } };
  const n = s.npcTeklif; if (n && n.turn === s.turn) yap(["npc", n.tur, n.alt, n.tur === "borc" || n.tur === "yardim" || n.tur === "imece" ? n.sebep : ""].filter(Boolean).join("."), (x) => g.npcTeklifYanit(x, sec(2) === 0, 0));
  if (s.hesap) yap("hesap", (x) => g.hesapKarari(x, sec(2) === 0));
  if (s.micro) yap("mikro." + s.micro.id, (x) => g.resolveMicro(x, sec(2)));
  if (s.player.tezgah) yap("tezgah." + ((g.tezgahKart(s.player) || {}).id || ""), (x) => g.resolveTezgah(x, sec(2)));
  if (s.saga && s.saga.scene) yap("destan." + (typeof s.saga.scene === "string" ? s.saga.scene : s.saga.scene.id), (x) => g.resolveSaga(x, sec(2)));
  if (s.bloodline && s.bloodline.scene) yap("soy." + s.bloodline.scene, (x) => g.resolveBloodline(x, sec(2)));
  return { s, ad };
}
function ilk() { return ms.ilkAySahnesi(g.applyBirthHouse(g.applyTemperament(g.newGame("Ali", "Kaya", R(["erkek", "kadın"])), R(["yigit", "kurnaz", "merhametli", "hirsli"])), R(["koylu", "esnaf", "hekim", "sipahi"]))); }

const HAYAT = +process.env.ZVK_HAYAT || 4, C = [], notlar = {}, sik = {}, sikV = {}, yankilar = [];
let v24 = 0, k1 = 0, t24 = 0, t1 = 0, k2 = 0, ata2 = 0, ic2 = 0, ay = 0, bosAy = 0, notAy = 0, notAyni = 0, notYok = 0, notSeri = 0, takildi = 0, kelimeT = 0, kararT = 0, mikro = 0, hayatN = 0, pencere = 0, hedefAy = 0, hedefVar = 0;
const servet = {}, bant = {};
for (let h = 0; h < HAYAT; h++) {
  let s = ilk(), q = 0; const ata = new Set();
  for (let nesil = 1; nesil <= 2; nesil++) {
    const son = {}; let tap = 0, w = 0, basla = true, onceki = null, seri = 0, c = nesil === 1 ? { kart: new Set() } : null; hayatN++; const sv = new Set();
    while (!s.player.dead && s.player.age < 90) {
      const t0 = s.turn; if (!basla) s = ms.advanceWithMonthScene(s, 1); tap++; const gecen = basla ? 1 : Math.max(1, s.turn - t0); basla = false;
      for (let i = 0; i < 6 && s.player.stat_points > 0; i++) s = g.allocateStat(s, ["intelligence", "stamina", "charisma", "strength"][i % 4]);
      const yeni = s.history.filter((e) => (e.q || 0) > q), pen = yeni.filter(g.pencereAni).length ? 1 : 0, yil = yeni.some((e) => e.type === "yıl_dönümü") ? 1 : 0;
      w += yeni.filter(g.onemliMi).slice(-3).reduce((a, e) => a + kelime(renderEvt(e.k, e.text, e.p, "tr", tr, false)), 0);
      const r = kart(s); s = r.s; if (s._takildi) { takildi++; delete s._takildi; } const d = digerleri(s); s = d.s;
      const ids = [r.id, ...d.ad].filter(Boolean), p = s.player; tap += r.d + d.ad.length; pencere += pen + yil; w += r.w;
      const b = p.age < 13 ? "7-12" : p.age < 18 ? "13-17" : p.age < 30 ? "18-29" : p.age < 50 ? "30-49" : "50+", B = (bant[b] = bant[b] || { ay: 0, bos: 0 });
      ay += gecen; B.ay += 1; if (!ids.length && !pen) { bosAy++; B.bos++; } kararT += ids.length; mikro += ids.filter((x) => x.startsWith("mikro.")).length;
      for (const id of ids) {
        if (nesil === 1) { k1++; if (id in son) { t1++; if (s.turn - son[id] <= 24) { t24++; sik[id] = (sik[id] || 0) + 1; } } ata.add(id); if (c && p.age < 13) c.kart.add(id); }
        else { k2++; if (ata.has(id)) { ata2++; sikV[id] = (sikV[id] || 0) + 1; } else if (id in son) ic2++; if (id in son && s.turn - son[id] <= 24) { v24++; sik[id] = (sik[id] || 0) + 1; } }
        son[id] = s.turn;
      }
      if (!p.dead) { const n = g.ayNotu(s), tur = n ? n.k.replace(/\d+$/, "") : null; notAy++; if (!tur) notYok++; seri = tur && tur === onceki ? seri + 1 : 1; if (tur && tur === onceki) notAyni++; notSeri = Math.max(notSeri, tur ? seri : 0); onceki = tur; notlar[tur] = (notlar[tur] || 0) + 1; }
      if (p.age >= 30 && !p.dead && g.hedefAdimi) { hedefAy++; if (g.hedefAdimi(s)) hedefVar++; }
      if (process.env.ZVK_YANKI) for (const e of s.history) if ((e.q || 0) > q && /^yanki\./.test(e.k || "")) yankilar.push(`${r.id || d.ad[0]} | ${renderEvt(e.k, e.text, e.p, "tr", tr, false)}`);
      if (c && p.age >= 13 && c.tap == null) { Object.assign(c, { tap, dk: (tap * 1.6 + w / 3.6) / 60, akce: Math.round(p.money), hun: Object.values(p.skills || {}).reduce((a, x) => a + (typeof x === "number" ? x : (x && x.level) || 0), 0), stat: Object.values(p.stats).reduce((a, x) => a + x, 0) }); C.push(c); }
      for (const y of [20, 30, 40, 50]) if (nesil === 1 && p.age === y && !sv.has(y)) { sv.add(y); (servet[y] = servet[y] || []).push(Math.round(p.money)); }
      q = s.hseq || 0;
    }
    kelimeT += w;
    if (nesil === 2 || !s.player.dead) break;
    const v = g.varisAdaylari(s); if (!v.length) break; const n = g.continueAsHeir(s, "esit", v[0]); if (n === s) break; s = n; q = s.hseq || 0;
  }
}
const yuz = (a, b) => (b ? +((100 * a) / b).toFixed(1) : 0);
const SONUC = { dokunus13: med(C.map((c) => c.tap)), dk13: +med(C.map((c) => c.dk)).toFixed(1), sahne13: med(C.map((c) => c.kart.size)), akce13: med(C.map((c) => c.akce)), huner13: med(C.map((c) => c.hun)), stat13: med(C.map((c) => c.stat)), tekrar24: yuz(t24 + v24, k1 + k2), tekrarHayat: yuz(t1, k1), varisAta: yuz(ata2, k2), varisToplam: yuz(ata2 + ic2, k2), notAyni: yuz(notAyni, notAy), notYok: yuz(notYok, notAy), notSeri, bos: yuz(bosAy, Object.values(bant).reduce((a, b) => a + b.ay, 0)), mikroHayat: +(mikro / hayatN).toFixed(1), hedef30: g.hedefAdimi ? yuz(hedefVar, hedefAy) : null, servet: Object.fromEntries(Object.entries(servet).map(([y, a]) => [y, med(a)])), takildi };
console.log(JSON.stringify(SONUC));
// Eşikler (tasarım hedefi): aşılırsa denetim kırmızıdır; eşik gevşetilmez, neden düzeltilir.
const ESIK = [["dokunus13", 45, -1], ["tekrar24", 5, -1], ["varisAta", 45, -1], ["notAyni", 30, -1], ["notSeri", 2, -1], ["hedef30", 80, 1], ["takildi", 0, -1]];
const asan = ESIK.filter(([k, v, y]) => SONUC[k] != null && (y < 0 ? SONUC[k] > v : SONUC[k] < v));
console.log(asan.length ? "ZEVK: " + asan.map(([k, v]) => `${k} ${SONUC[k]} (hedef ${v})`).join(" · ") : "ZEVK: TEMİZ · " + ESIK.map(([k]) => `${k} ${SONUC[k]}`).join(" · "));
if (asan.length && !process.env.ZVK_KOK) process.exitCode = 1;
if (process.env.ZVK_AYRINTI) {
  const ust = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 30).map((x) => x.join(" ")).join(", ");
  console.log("kart", k1, k2, "boş bandı", Object.entries(bant).map(([k, b]) => `${k} %${yuz(b.bos, b.ay)}`).join(" "), "karar/ay", (kararT / ay).toFixed(2));
  console.log("24 ay:", ust(sik)); console.log("vâris:", ust(sikV)); console.log("not:", ust(notlar)); console.log("çocukluk:", C.map((c) => [...c.kart].join(",")).join(" || "));
}
if (process.env.ZVK_YANKI) console.log(yankilar.slice(0, +process.env.ZVK_YANKI).join("\n"));
