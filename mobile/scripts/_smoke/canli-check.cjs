// Canlı anlar denetimi (lib/canli). MÜHÜR: yarım basış söz vermez, tam basış bir kez işler, sonrası sözü bozamaz; söz gösteriden önce kayda geçer.
// USTALIK, GECE İŞİ: gösteri sonucu değiştirmez, her yolla bir kez biter.
// KÜL ANISI: yalnız iki yıldan eski ağır kararın döndüğü ay, yılda en çok bir; kapanıp açılınca yinelemez; hesaba dokunmaz.
// Kullanım: node scripts/_smoke/canli-check.cjs  [CC_HAYAT=6] [CC_AY=500] → "CANLI ANLAR: TEMİZ"
const fs = require("fs"), path = require("path"), os = require("os");
const mobile = path.join(__dirname, "..", ".."), esbuild = require(require.resolve("esbuild", { paths: [mobile] }));
const hata = new Set(), oku = (p) => fs.readFileSync(path.join(mobile, p), "utf8");
// Motor ve sahne modeli gerçek; arayüz bağımlılıkları boş vekille değişir.
const giris = path.join(os.tmpdir(), `kronikler-canli-${process.pid}.ts`), paket = giris.replace(/ts$/, "cjs");
fs.writeFileSync(giris, ["lib/game", "lib/month-scene", "lib/events", "lib/sayfa/ana/karar-sirasi", "lib/sayfa/ana/sahne-model", "lib/sayfa/ana/duyuru", "lib/sayfa/ana/kul-anisi", "lib/canli/muhur-basi", "lib/canli/cekis", "lib/canli/gece-ciz"].map((x, i) => `export * as m${i} from ${JSON.stringify(path.join(mobile, x))};`).join("\n") + `\nexport { tFor } from ${JSON.stringify(path.join(mobile, "lib/i18n"))};`);
const VEKIL = `const f=function(){return v};const v=new Proxy(f,{getPrototypeOf:()=>v,get:(t,k)=>k==='__esModule'?true:k===Symbol.toPrimitive?()=>'':k==='default'?v:k==='then'?undefined:v,apply:()=>v,construct:()=>v});module.exports=v;`;
(async () => {
  await esbuild.build({ entryPoints: [giris], bundle: true, platform: "node", format: "cjs", outfile: paket, logLevel: "error", jsx: "transform", loader: { ".webp": "empty", ".png": "empty", ".m4a": "empty", ".mp3": "empty", ".mp4": "empty", ".ttf": "empty", ".jpg": "empty", ".json": "json" },
    plugins: [{ name: "vekil", setup(b) {
      b.onResolve({ filter: /async-storage$/ }, () => ({ path: path.join(__dirname, "as-stub.cjs") }));
      b.onResolve({ filter: /^(react-native|expo|@expo|@shopify|@react)/ }, () => ({ path: "vekil", namespace: "vekil" }));
      b.onLoad({ filter: /.*/, namespace: "vekil" }, () => ({ contents: VEKIL }));
    } }] });
  const { m0: g, m1: ms, m2: ev, m3: sira, m4: model, m5: duyuru, m6: ani, m7: basi, m8: cek, m9: gece, tFor } = require(paket); fs.unlinkSync(giris); fs.unlinkSync(paket);
  const DILLER = ["tr", "en", "es", "pt", "ar", "ru"];
  const dil = (lang) => { const t = (k) => tFor(lang, k), disil = (k) => { const v = t(k + ".f"); return v === k + ".f" ? "" : v; }; return { t, tg: (k, kad) => (kad && disil(k)) || t(k), lang }; };
  // ── 1) Mührün basışı (sahte saat) ──
  const dene = (ad, adimlar, bek) => {
    let an = 0, kuyruk = []; const ol = []; const saat = { simdi: () => an, kur: (f, ms) => { const x = { f, t: an + ms }; kuyruk.push(x); return x; }, iptal: (x) => { kuyruk = kuyruk.filter((y) => y !== x); } };
    const b = basi.muhurBasisi(saat, 620, { bastir: () => ol.push("bastir"), gevset: () => ol.push("gevset"), vur: () => ol.push("vur"), vazgec: () => ol.push("vazgec") });
    for (const a of adimlar) if (typeof a === "number") { const son = an + a; for (;;) { const x = kuyruk.filter((y) => y.t <= son).sort((p, q) => p.t - q.t)[0]; if (!x) break; an = x.t; kuyruk = kuyruk.filter((y) => y !== x); x.f(); } an = son; } else b[a]();
    if (ol.join() !== bek) hata.add(`mühür/${ad}: ${ol.join() || "boş"} (beklenen ${bek})`);
  };
  dene("tam basış", ["bas", 700, "birak", 2000], "bastir,vur");
  dene("tam sınırda bırakış", ["bas", 620, "birak"], "bastir,vur");
  dene("yarım basış", ["bas", 400, "birak", 2000, "bas", 900], "bastir,vazgec");
  dene("kısa dokunuş, sonra tam", ["bas", 90, "birak", 300, "bas", 700, "birak"], "bastir,gevset,bastir,vur");
  dene("çift dokunuş", ["bas", "bas", 700, "bas", 700, "vur"], "bastir,vur");
  dene("vurduktan sonra geri tuşu", ["bas", 700, "vazgec", "birak", "kes", 2000], "bastir,vur");
  dene("basarken geri tuşu", ["bas", 300, "vazgec", 2000, "birak"], "bastir,vazgec");
  dene("basarken arka plan", ["bas", 500, "kes", 5000, "birak"], "bastir,gevset");
  dene("ekran kapandı", ["bas", 300, "bitir", 2000], "bastir");
  dene("erişilebilir tek eylem", ["vur", "vur", 1000], "vur");
  const mk = oku("lib/canli/muhur.tsx"), ts = oku("lib/sayfa/ana/tek-sahne.tsx");
  if (!/vur: \(\) => \{\s*basilan\+\+; son\.current\.onVur\(\);/.test(mk)) hata.add("mühür: söz gösteriden önce kayda geçmiyor");
  if (!/onayAni && !sade && !okuyucu/.test(ts)) hata.add("Tek Sahne: sade modda ve ekran okuyucuda onay tek dokunuş olmalı");
  if (/\bapply\(/.test(mk + oku("lib/canli/ani.tsx"))) hata.add("lib/canli kayda kendisi yazıyor");

  // ── 1b) Düğün kuşağı ve beşik (sahte saat): söz bir kez bağlanır, yarım çekiş kaybolmaz, erken dokunuş anı kapatmaz ──
  const oynat = (ad, kurucu, adimlar, bek) => {
    let an = 0, kuyruk = []; const ol = []; const m = kurucu({ simdi: () => an, kur: (f, ms) => { const x = { f, t: an + ms }; kuyruk.push(x); return x; }, iptal: (x) => { kuyruk = kuyruk.filter((y) => y !== x); } }, ol);
    for (const a of adimlar) if (typeof a === "number") { const son = an + a; for (;;) { const x = kuyruk.filter((y) => y.t <= son).sort((p, q) => p.t - q.t)[0]; if (!x) break; an = x.t; kuyruk = kuyruk.filter((y) => y !== x); x.f(); } an = son; } else m[a[0]](...a.slice(1));
    if (ol.join() !== bek) hata.add(`${ad}: ${ol.join() || "boş"} (beklenen ${bek})`);
  };
  const kusak = (s, ol) => cek.cekis(s, 390, 9000, { basla: () => ol.push("basla"), q: () => {}, kademe: () => {}, dur: () => ol.push("dur"), kendi: () => ol.push("kendi"), bagla: () => ol.push("bagla"), bitir: () => ol.push("bitir") });
  const besik = (s, ol) => cek.uzanis(s, 9000, 2750, { uzan: () => ol.push("uzan"), bitir: () => ol.push("bitir") });
  oynat("kuşak/tek dokunuş", kusak, [["ac"], ["bas", 200, 500], ["birak"], 1200, ["bas", 200, 500], ["birak"], 2000, ["bas", 200, 500], ["birak"]], "kendi,bagla,bitir");
  oynat("kuşak/kenardan çekiş", kusak, [["ac"], ["bas", 320, 600], ["surukle", 350, 600], ["surukle", 384, 600], ["birak"], 3000], "basla,bagla");
  oynat("kuşak/sola çekiş", kusak, [["ac"], ["bas", 200, 600], ["surukle", 120, 600], ["surukle", 30, 600], ["birak"]], "basla,bagla");
  oynat("kuşak/yarım kalır, sürer", kusak, [["ac"], ["bas", 200, 600], ["surukle", 270, 600], ["birak"], 3000, ["bas", 200, 600], ["surukle", 290, 600], ["surukle", 362, 600], ["birak"]], "basla,dur,basla,bagla");
  oynat("kuşak/hiç dokunulmaz", kusak, [["ac"], 12000, 9000], "kendi,bagla");
  oynat("kuşak/geri tuşuyla kapandı", kusak, [["ac"], ["bas", 200, 600], ["birak"], 300, ["kapat"], 12000], "kendi");
  oynat("beşik/çift dokunuş", besik, [["ac"], ["dokun"], ["dokun"], 500, ["dokun"], 3000, ["dokun"]], "uzan,bitir");
  oynat("beşik/hiç dokunulmaz", besik, [["ac"], 20000], "uzan"); oynat("beşik/kapandı", besik, [["ac"], 100, ["kapat"], 20000, ["dokun"]], "");
  const taht = (s, ol) => cek.basamak(s, 4, 84, 620, 5000, 6200, { adim: (i) => ol.push(i), bitir: () => ol.push("bitir") });
  oynat("taç/hızlı dokunuş tek basamak", taht, [["ac"], ["bas", 700], ["birak"], 100, ["bas", 700], ["birak"], 700, ["bas", 700], ["birak"]], "0,1");
  oynat("taç/yukarı sürükleyiş", taht, [["ac"], ["bas", 700], ["surukle", 610], 700, ["surukle", 520], 700, ["surukle", 430], 700, ["surukle", 340], ["birak"], 8000, ["bas", 300], ["birak"]], "0,1,2,3,bitir");
  oynat("taç/aşağı çekiş ilerletmez", taht, [["ac"], ["bas", 300], ["surukle", 600], 200, ["kapat"], 9000], "");
  oynat("taç/hiç dokunulmaz", taht, [["ac"], 21000], "0,1,2,3"); oynat("taç/erken dokunuş kapatmaz", taht, [["ac"], 20000, 3000, ["bas", 300], ["birak"], 4000, ["bas", 300], ["birak"]], "0,1,2,3,bitir");
  const as = oku("lib/an-sahnesi.tsx");
  if (!/okuyucu \? null/.test(as) || !/useState\(canli\)/.test(as)) hata.add("düğün/evlat: sade modda ve ekran okuyucuda durağan sahne kalmalı");
  for (const f of ["dugun", "evlat", "tac"]) { const m = oku(`lib/canli/${f}.tsx`); if (!/useAnKapisi\(/.test(m)) hata.add(f + ": geri tuşu ve arka plan bağlı değil"); if (/\bapply\(|useGame/.test(m)) hata.add(f + ": gösteri kayda dokunuyor"); }

  // ── 1c) Üç vuruş: tam üç kez vurur, hızlı dokunuş vuruş kaçırmaz da çoğaltmaz da; dokunulmazsa kendi biter ──
  const orse = (s, ol) => cek.vuruslar(s, { dus: 240, tur: 740, son: 760, bos: 3200, erken: 1000 }, { indir: () => {}, vur: (n) => ol.push(n), son: () => ol.push("son"), bitir: () => ol.push("bitir") });
  oynat("örs/ritimle", orse, [["ac"], ["dokun"], 800, ["dokun"], 800, ["dokun"], 1200, ["dokun"], 1200, ["dokun"]], "1,2,3,son,bitir");
  oynat("örs/art arda hızlı", orse, [["ac"], ["dokun"], ["dokun"], ["dokun"], ["dokun"], 700, ["dokun"], ["dokun"], 700, ["dokun"], 5000], "1,2,3,son");
  oynat("örs/hiç dokunulmaz", orse, [["ac"], 20000], "1,2,3,son"); oynat("örs/kapandı", orse, [["ac"], ["dokun"], 100, ["kapat"], 20000, ["dokun"]], "");

  // ── 1d) Gece işi: her yolla kapıya varılır; bekçi beklerken duran fark edilmez, yürüyen bir kez durdurulur; tek kare atlamada da ışık geçer ──
  const sokak = (ad, hedef, bas, kisa, parmak, kare, bek) => {
    const h = gece.HEDEF[hedef], nob = gece.nobetler(bas, h.x, kisa), s = gece.yuruBas(bas, kisa), o = [0, 0, 0, 0, 0]; let ms = 0;
    for (; ms < 60000 && o[4] < 1; ms += kare) o[gece.yuruAdim(s, kare, parmak(s, ms), h, nob)]++;
    for (let i = 0; i < 90; i++) o[gece.yuruAdim(s, kare, null, h, nob)]++;
    const r = bek === "yakalanır" ? (o[2] >= 1 && o[2] <= o[1] && o[4] === 1 ? bek : o.join()) : `${o[1]},${o[2]},${o[3]},${o[4]}`; if (r !== bek || Math.abs(s.x - h.x) > 0.3) hata.add(`gece/${ad}: ${r} (beklenen ${bek}; ${(ms / 1000).toFixed(1)} sn)`); return ms / 1000;
  };
  const sag = (s) => ({ x: s.x + 1, z: 0.7 }), uslu = (s) => (s.b >= 0 ? null : { x: s.x + 1, z: 0.7 });
  for (const kare of [16, 32, 80]) {
    sokak("hep yürür", "konak", 0.62, false, sag, kare, "yakalanır"); const u = sokak("ışıkta durur", "konak", 0.62, false, uslu, kare, "2,0,2,1"); if (u > 15) hata.add(`gece: uzun yol ${u.toFixed(1)} sn`);
    sokak("dükkân", "dukkan", 0.30, false, uslu, kare, "1,0,1,1"); sokak("dokunulmaz", "konak", 0.62, false, () => null, kare, "2,0,2,1");
    const k = sokak("kısa", "dukkan", 1.21, true, () => null, kare, "0,0,0,1"); if (k > 1.2) hata.add(`gece: kısa yol ${k.toFixed(1)} sn`);
  }
  if (!/okuyucu \? null : ustaMi/.test(as)) hata.add("ustalık/gece: ekran okuyucuda canlı an açılmamalı");
  for (const f of ["ustalik", "gece"]) { const m = oku(`lib/canli/${f}.tsx`); if (!/useAnKapisi\(/.test(m)) hata.add(f + ": geri tuşu ve arka plan bağlı değil"); if (/\bapply\(|useGame/.test(m)) hata.add(f + ": gösteri kayda dokunuyor"); }
  const su = oku("lib/suc-ui.tsx"), ka = oku("lib/sayfa/meslek/kariyer.tsx");
  if (!/uygula\(\); \/\/ önce kayıt[^\n]*\n\s*anSun\(/.test(su)) hata.add("gece işi kayıttan önce oynuyor");
  if (!/apply\(\(s\) => \{ const q = ustalikSinavi[\s\S]{0,700}anSun\(/.test(ka) || !/saheserYap\(s, sec\.id\)\)[^\n]*anSun\(/.test(ka)) hata.add("ustalık anı kayıttan önce oynuyor");

  // ── 2) Mühürlü şıklar: vazgeçilirse hiçbir şey değişmez, tam basınca söz bir kez işler ──
  const gorulen = new Set();
  const muhurDene = (s0, k, D, yer) => {
    const m = model.sahneModeli(s0, k, () => {}, D); if (!m) return;
    m.siklar.forEach((c, i) => {
      if (!c.onayAni || c.kapali) return; gorulen.add(yer);
      let s = JSON.parse(JSON.stringify(s0)), n = 0; const m2 = model.sahneModeli(s, k, (f) => { const y = f(s); if (y !== s) n++; s = y; }, D), once = JSON.stringify(s);
      const el = m2.siklar[i].onayAni({ w: 390, h: 760, sahneH: 480, rtl: D.lang === "ar", sade: false, bitti() {}, vazgec() {}, onayla: () => m2.sec(i) }), p = el.props;
      if (!p.soz || !p.hane || /undefined|NaN|\[object/.test(p.soz + (p.alt || ""))) hata.add(`${yer}/${D.lang}: mühür yazısı "${p.soz}"`);
      p.onVazgec(); if (JSON.stringify(s) !== once) hata.add(`${yer}: vazgeçmek kaydı değiştirdi`);
      p.onVur(); if (n !== 1) hata.add(`${yer}: mühür ${n} kez işledi`); const imza = JSON.stringify([s.player.money, s.history.length, s.hseq]);
      p.onVur(); if (JSON.stringify([s.player.money, s.history.length, s.hseq]) !== imza) hata.add(`${yer}: ikinci vuruş yeniden işledi`);
    });
  };

  // ── 3) Yaşam boyu: Kül Anısı'nın sıklığı ve kaydı ──
  const HAYAT = +(process.env.CC_HAYAT || 6), AY = +(process.env.CC_AY || 500), say = { ay: 0, ani: 0, kok: 0, tema: {} };
  for (let h = 0; h < HAYAT; h++) {
    let s = g.newGame("Deneme", "Oyuncu", h % 2 ? "kadın" : "erkek"), sonAni = -1e9; const apply = (f) => { s = f(s); };
    for (let a = 0; a < AY && !s.player.dead; a++) {
      const p = s.player; if (p.hunger < 40) s = g.eat(s); if (s.player.health < 60) s.player.health = 90; if (s.player.money < 60) s.player.money = 200; if (s.player.crime_case) s.player.crime_case = undefined; if (g.inJail(s.player)) s.player.jail = undefined;
      s = ms.advanceWithMonthScene(s, 1); say.ay++; const D = dil(DILLER[a % 6]);
      if (s.history.some((e) => e.day === s.turn && e.kok != null)) say.kok++;
      const x = ani.kulAnisi(s, D.lang, D.t);
      if (x) {
        say.ani++; say.tema[x.tema] = (say.tema[x.tema] || 0) + 1;
        const e = s.history.find((y) => y.q === x.q), iz = s.hafiza.find((y) => y.n === e.kok);
        if (s.turn - sonAni < 12) hata.add(`iki anı arasında ${s.turn - sonAni} ay`); if (s.turn - iz.t < 24) hata.add("iz iki yıldan genç"); sonAni = s.turn;
        if (/%\d|undefined|NaN|^ani\.|^(dil|arc|kir)\./.test(x.ust + x.ad)) hata.add(`${D.lang}: "${x.ust}" / "${x.ad}"`);
        const y = ani.aniGoruldu(s, x.q), { ani_gor, ...kalan } = y, { ani_gor: _, ...once } = s;
        if (duyuru.ayDuyurulari(y, D.lang, D.t)[0]?.key !== x.olay) hata.add("anının çözüleceği duyuru satırı yok: " + e.k);
        if (duyuru.ayDuyurulari(y, D.lang, D.t).some((d) => d.ulak) || duyuru.ayinDuyurulari(s, D.lang, D.t, true).satir.some((d) => d.ulak)) hata.add("aynı ay hem Kül Anısı hem Ulak mektubu: " + e.k);
        if (JSON.stringify(kalan) !== JSON.stringify(once)) hata.add("anı kaydı başka alanı değiştirdi");
        if (ani.aniGoruldu(y, x.q) !== y) hata.add("anı kaydı yinelendi");
        const geri = g.migrate(JSON.parse(JSON.stringify(y))); if (ani.kulAnisi(geri, D.lang, D.t)) hata.add("kapanıp açılınca anı yineledi");
        if (geri.ani_gor?.q !== x.q) hata.add("ani_gor kayıttan dönmedi"); s = y;
      }
      let n = 0, k; while ((k = sira.siradakiKarar(s)) && n++ < 6) { muhurDene(s, k, D, k.tur + "/" + (s.npcTeklif?.tur ?? "")); const m = model.sahneModeli(s, k, apply, D); if (!m) break; const acik = m.siklar.map((c, i) => (c.kapali ? -1 : i)).filter((i) => i >= 0); m.sec(acik[(a + h) % acik.length]); }
    }
  }
  const bozuk = g.migrate({ ...g.newGame("Deneme", "Oyuncu", "erkek"), ani_gor: { q: "x", t: 9e9 } }); if (bozuk?.ani_gor) hata.add("bozuk ani_gor ayıklanmadı");
  console.log(`canlı anlar: ${HAYAT} hayat, ${say.ay} ay · dönen karar ${say.kok} · kül anısı ${say.ani} (${(say.ani / HAYAT).toFixed(1)}/hayat) · yer ${JSON.stringify(say.tema)} · mühür görülen ${[...gorulen].join(", ") || "yok"}`);
  if (!say.ani) hata.add("hiç kül anısı oynamadı"); if (!gorulen.size) hata.add("hiç mühürlü şık görülmedi");
  if (hata.size) { console.log("HATALAR:\n - " + [...hata].slice(0, 30).join("\n - ")); process.exit(1); }
  console.log("CANLI ANLAR: TEMİZ");
})().catch((e) => { console.error(e); process.exit(1); });
