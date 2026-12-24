// Devir töreni: gerçek mağaza (lib/store.tsx) küçük bir kanca yürütücüsüyle koşar; depo bellektedir.
//  1) Vârisle devam: çift dokunuş tek devirdir; söz verildiğinde vâris kayda yazılmıştır (tören bundan sonra oynar).
//  2) Törenin ortasında kapanan uygulama vârisle açılır; yaşayan vâris ikinci kez devredilemez. Kayıt yazılmadan
//     kapanırsa kapanmış hayat olduğu gibi durur ve devir baştan yapılabilir.
//  3) Küllerden yeni ocak: çift dokunuş tek hayattır, yaşayan hayatın üstüne yakılmaz.
//  4) Önizleme = devir (para, puan, itibar, yaş); ekranlar kaydı geçişten önce bekler ve kilitlidir.
// Kullanım: node scripts/_smoke/devir-check.cjs → "DEVİR: TEMİZ"
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), esbuild = require("esbuild");
const kok = path.resolve(__dirname, "../.."), KEY = "kronikler_save_v1", kopya = structuredClone;
const oku = (p) => fs.readFileSync(path.join(kok, p), "utf8");
const bekle = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0)); };

(async () => {
  const sahte = {
    "react-native": "export const AppState={currentState:'active',addEventListener:()=>({remove(){}})},Platform={OS:'android',Version:34},AccessibilityInfo={};export default {};",
    "@react-native-async-storage/async-storage": "export default globalThis.__DEPO;",
    react: "module.exports=globalThis.__REACT;",
    "react/jsx-runtime": "const c=(t,p)=>globalThis.__REACT.createElement(t,p);module.exports={jsx:c,jsxs:c,Fragment:'f'};",
  };
  const paket = (await esbuild.build({
    stdin: { contents: 'export * from "./lib/store";export * as g from "./lib/game";', resolveDir: kok, loader: "ts" }, bundle: true, platform: "node", format: "cjs", write: false, logLevel: "error",
    plugins: [{ name: "sahte", setup(b) {
      b.onResolve({ filter: /^(react|react\/jsx-runtime|react-native|@react-native-async-storage\/async-storage)$/ }, (a) => ({ path: a.path, namespace: "sahte" }));
      b.onLoad({ filter: /.*/, namespace: "sahte" }, (a) => ({ contents: sahte[a.path], loader: "js" }));
      b.onLoad({ filter: /[/\\]lib[/\\]i18n\.tsx$/ }, (a) => ({ contents: fs.readFileSync(a.path, "utf8") + '\n;(globalThis as any).__DIL = LangContext;', loader: "tsx" }));
    } }],
  })).outputFiles[0].text;

  // Uygulamanın bir açılışı: taze modüller, aynı depo. Kapat = bir daha hiçbir geri çağrı işlenmez.
  async function ac(depo) {
    const yuva = []; let sira = 0, etkiler = [], canli = true, saglanan = null, kirli = false;
    const cizim = () => { do { kirli = false; sira = 0; etkiler = []; M.GameProvider({ children: null }); for (const f of etkiler) f(); } while (kirli); };
    let cizimde = false;
    const iste = () => { if (!canli) return; if (cizimde) { kirli = true; return; } cizimde = true; try { cizim(); } finally { cizimde = false; } };
    const degisti = (a, b) => !a || !b || a.length !== b.length || a.some((x, i) => !Object.is(x, b[i]));
    globalThis.__DEPO = { getItem: async (k) => depo.get(k) ?? null, multiGet: async (l) => l.map((k) => [k, depo.get(k) ?? null]), removeItem: async (k) => { if (canli) depo.delete(k); },
      setItem: async (k, v) => { await new Promise((r) => setTimeout(r, 0)); if (canli && !depo.kilit) depo.set(k, v); else if (depo.kilit) await new Promise(() => {}); } };
    globalThis.__REACT = {
      createContext: (v) => { const c = { deger: v }; c.Provider = c; return c; }, useContext: (c) => (c === globalThis.__DIL ? { lang: "tr", t: (k) => k, rtl: false } : c.deger),
      useState: (v) => { const i = sira++; if (!(i in yuva)) yuva[i] = typeof v === "function" ? v() : v; return [yuva[i], (n) => { const y = typeof n === "function" ? n(yuva[i]) : n; if (!Object.is(y, yuva[i])) { yuva[i] = y; iste(); } }]; },
      useRef: (v) => { const i = sira++; return (yuva[i] ??= { current: v }); },
      useCallback: (f, d) => { const i = sira++; if (!yuva[i] || degisti(yuva[i].d, d)) yuva[i] = { f, d }; return yuva[i].f; },
      useMemo: (f, d) => { const i = sira++; if (!yuva[i] || degisti(yuva[i].d, d)) yuva[i] = { v: f(), d }; return yuva[i].v; },
      useEffect: (f, d) => { const i = sira++; if (!yuva[i] || degisti(yuva[i].d, d)) { yuva[i] = { d }; etkiler.push(f); } },
      useSyncExternalStore: (_a, al) => al(), Fragment: "f",
      createElement: (tur, props) => { if (props && props.value) { tur.deger = props.value; saglanan = props.value; } return null; },
    };
    globalThis.__REACT.default = globalThis.__REACT;
    const m = { exports: {} }; new Function("module", "exports", "require", paket)(m, m.exports, require); const M = m.exports;
    iste(); await bekle();
    return { g: M.g, get c() { return saglanan; }, kapat() { canli = false; } };
  }
  const olu = (g) => { const s = g.newGame("Ata", "Ocak", "erkek"); Object.assign(s.player, { age: 62, base_age: 58, money: 900, reputation: 40, dead: true, children: ["Ayşe", "Kaya"], child_ids: {}, child_meta: [{ n: "Ayşe", born: s.turn - 240 }, { n: "Kaya", born: s.turn - 200 }] }); s.turn = 48; return s; };
  const kayit = (d) => JSON.parse(d.get(KEY));

  // 1) Çift dokunuş, kayıt sırası, parite
  let d = new Map(), a = await ac(d); const eski = olu(a.g); d.set(KEY, JSON.stringify(eski)); a.kapat(); a = await ac(d);
  assert.equal(a.c.state.player.dead, true);
  const aday = a.g.varisAdayDetaylari(a.c.state)[1], on = a.g.heirPreview(a.c.state, aday.key, "hayir", "kalem_ehli", "helalles");
  const [ilk, ikinci] = await Promise.all([a.c.varisleDevam("hayir", aday.key, "helalles", "kalem_ehli"), a.c.varisleDevam("hayir", aday.key, "helalles", "kalem_ehli")]);
  assert.deepEqual([ilk, ikinci], [true, false], "ikinci dokunuş da devretti");
  assert.equal(a.c.state.player.generation, 2);
  assert.equal(kayit(d).player.generation, 2, "tören kayıttan önce başlıyor");
  const v = a.c.state.player; assert.deepEqual([v.money, v.stat_points, v.reputation, v.age], [on.money, on.points, on.rep, on.age], "önizleme ile devir ayrıştı");
  // 2) Törenin ortasında kapandı
  a.kapat(); a = await ac(d); assert.equal(a.c.state.player.name, v.name); assert.equal(a.c.state.player.dead, false);
  assert.equal(await a.c.varisleDevam("esit"), false, "yaşayan vâris devredildi"); assert.equal(a.c.state.player.generation, 2); a.kapat();
  // Kayıt diske inmeden kapandı: kapanmış hayat aynen durur, devir yeniden yapılır.
  d = new Map([[KEY, JSON.stringify(eski)]]); a = await ac(d); await bekle(); d.kilit = true; let soz = false; void a.c.varisleDevam("esit", aday.key).then(() => { soz = true; }); await bekle();
  assert.equal(soz, false, "yazılmamış kayıt için söz verildi"); a.kapat(); d.kilit = false; a = await ac(d);
  assert.equal(a.c.state.player.dead, true); assert.equal(await a.c.varisleDevam("esit", aday.key), true); assert.equal(kayit(d).player.generation, 2); a.kapat();
  // 3) Yeni ocak
  d = new Map([[KEY, JSON.stringify(eski)]]); a = await ac(d);
  const [bir, iki] = await Promise.all([a.c.yeniOcak("kadın", "ocak_eli"), a.c.yeniOcak("kadın", "ocak_eli")]);
  assert(bir && iki === null); assert.equal(kayit(d).player.name, bir.player.name); assert.equal(await a.c.yeniOcak("erkek"), null); assert.equal(a.c.state.player.name, bir.player.name);
  a.kapat(); a = await ac(d); assert.equal(a.c.state.player.name, bir.player.name); a.kapat();

  // 4) Ekranlar: kilit + önce kayıt, sonra tören
  const varis = oku("lib/sayfa/toren/toren.tsx"), ocak = oku("app/oyun/ocak.tsx");
  assert(/if \(kilit\.current\) return;\s*kilit\.current = true;[\s\S]{0,900}varisleDevam\([\s\S]{0,300}\.then\([\s\S]{0,120}setGecis/.test(varis), "vâris ekranı kaydı beklemiyor ya da kilitsiz");
  assert(/if \(kilit\.current\) return;\s*kilit\.current = true;[\s\S]{0,300}await yeniOcak\([\s\S]{0,300}setGecis/.test(ocak), "ocak ekranı kaydı beklemiyor ya da kilitsiz");
  console.log("DEVİR: TEMİZ · çift dokunuş tek devir · kayıt törenden önce · yarıda kapanma iki yönde · yeni ocak kilidi · önizleme paritesi");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
