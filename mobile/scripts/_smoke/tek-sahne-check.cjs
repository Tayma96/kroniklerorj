// Tek Sahne denetimi: ana sayfada kendiliğinden açılan pencere yoktur; kararlar tek sahnede, duyurular tek satırdadır.
// 1) Kaynak: ana sayfada Modal yok, uygulamadaki pencerelerin listesi sabit (yenisi nedenini buraya yazar).
// 2) Gerçek model: sahne sırası ve seçimleri yaşam boyu oynatılır — ayda en çok iki karar, tek dokunuşta sonuç, çift seçim
//    ikinci kez ödemez, yarıda kapanan karar kayıttan aynı döner, metinler altı dilde tamdır.
// Kullanım: node scripts/_smoke/tek-sahne-check.cjs  [TS_HAYAT=4] [TS_AY=330]
const fs = require("fs"), path = require("path"), os = require("os");
const mobile = path.join(__dirname, "..", ".."), esbuild = require(require.resolve("esbuild", { paths: [mobile] }));
const hata = new Set(), oku = (p) => fs.readFileSync(path.join(mobile, p), "utf8");

// ── 1) Kaynak ──
const ana = oku("app/oyun/index.tsx");
if (/<Modal[\s>]/.test(ana)) hata.add("ana sayfa doğrudan <Modal> açıyor");
for (const m of ana.matchAll(/<(\w*(?:Modal|Toast|Popup|Dialog))\b/g)) if (m[1] !== "EulogyModal") hata.add("ana sayfada pencere bileşeni: " + m[1]);
for (const m of ana.matchAll(/<GameSheet visible=\{([^}]*)\}/g)) if (!/^sheet === "\w+"$/.test(m[1])) hata.add("ana sayfa çekmecesi yalnız dokunuşla açılır: " + m[1]);
for (const m of ana.matchAll(/setSheet\((?!null)([^)]*)\)/g)) if (!/^(alert|a)\.id$/.test(m[1])) hata.add("çekmece dokunuş dışında açılıyor: " + m[1]);
if (!/<TekSahne\b/.test(ana)) hata.add("ana sayfa Tek Sahne'yi kullanmıyor");
const IZINLI = { // dosya: [sayı, neden]
  "app/index.tsx": [1, "ayarlar, oyuncu açar"], "lib/ui.tsx": [1, "mersiye (ölüm, tam ekran an)"], "lib/kart3d.tsx": [1, "meslek ekranında oyuncunun açtığı sınav ve meydan okuma"],
  "lib/home-hud.tsx": [1, "oyuncunun açtığı çekmece"], "lib/emek-ui.tsx": [1, "oyuncunun açtığı döküm"], "lib/sayfa/pazar/pazarlik.tsx": [1, "oyuncunun başlattığı pazarlık"],
  "lib/sayfa/mulkler/isletme-karti.tsx": [2, "oyuncunun açtığı işletme panelleri"], "lib/online/yasam-ui.tsx": [1, "oyuncunun açtığı alt panel"], "lib/online/play-ui.tsx": [1, "zorunlu koşul onayı / güncelleme"],
};
const gez = (d) => fs.readdirSync(path.join(mobile, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? gez(d + "/" + e.name) : /\.tsx$/.test(e.name) ? [d + "/" + e.name] : []));
for (const f of [...gez("app"), ...gez("lib")]) { const n = (oku(f).match(/<Modal\s/g) || []).length; if (n > (IZINLI[f]?.[0] ?? 0)) hata.add(`${f}: ${n} pencere (izinli ${IZINLI[f]?.[0] ?? 0}); kendiliğinden açılan iş sahneye, sonuç satıra`); }

// ── 2) Gerçek model ── (arayüz bağımlılıkları boş vekille değişir)
const giris = path.join(os.tmpdir(), `kronikler-ts-${process.pid}.ts`), paket = giris.replace(/ts$/, "cjs");
fs.writeFileSync(giris, ["lib/game", "lib/month-scene", "lib/events", "lib/sayfa/ana/karar-sirasi", "lib/sayfa/ana/sahne-model", "lib/sayfa/ana/duyuru"].map((x, i) => `export * as m${i} from ${JSON.stringify(path.join(mobile, x))};`).join("\n") + `\nexport { tFor } from ${JSON.stringify(path.join(mobile, "lib/i18n"))};`);
const VEKIL = `const f=function(){return v};const v=new Proxy(f,{getPrototypeOf:()=>v,get:(t,k)=>k==='__esModule'?true:k===Symbol.toPrimitive?()=>'':k==='default'?v:k==='then'?undefined:v,apply:()=>v,construct:()=>v});module.exports=v;`;
(async () => {
  await esbuild.build({ entryPoints: [giris], bundle: true, platform: "node", format: "cjs", outfile: paket, logLevel: "error", jsx: "transform", loader: { ".webp": "empty", ".png": "empty", ".m4a": "empty", ".mp3": "empty", ".mp4": "empty", ".ttf": "empty", ".jpg": "empty", ".json": "json" },
    plugins: [{ name: "vekil", setup(b) {
      b.onResolve({ filter: /async-storage$/ }, () => ({ path: path.join(__dirname, "as-stub.cjs") }));
      b.onResolve({ filter: /^(react-native|expo|@expo|@shopify|@react)/ }, () => ({ path: "vekil", namespace: "vekil" }));
      b.onLoad({ filter: /.*/, namespace: "vekil" }, () => ({ contents: VEKIL }));
    } }] });
  const { m0: g, m1: ms, m2: ev, m3: sira, m4: model, m5: duyuru, tFor } = require(paket); fs.unlinkSync(giris); fs.unlinkSync(paket);
  const DILLER = ["tr", "en", "es", "pt", "ar", "ru"];
  const dil = (lang) => { const t = (k) => tFor(lang, k), disil = (k) => { const v = t(k + ".f"); return v === k + ".f" ? "" : v; }; return { t, tg: (k, kad) => (kad && disil(k)) || t(k), lang }; };
  const HAYAT = +(process.env.TS_HAYAT || 4), AY = +(process.env.TS_AY || 330), say = { ay: 0, karar: {}, ikincil: 0, tasan: 0, duyuru: 0, ulak: 0, eskiDokunus: 0, yeniDokunus: 0, eskiPencere: 0, uzunSik: new Set(), uzunMetin: 0 };
  const kirik = (x) => typeof x === "string" && /(^|\s)"?(dil|opp|npct|hesap|sch|mek|kir|f6b?|evj|ana|frs|echo|rk|tz)\.[\w.]+|%[1-4](?!\d)|undefined|NaN|\[object/.test(x);
  const denetle = (m, yer) => {
    const yazilar = [m.baslik, m.metin, m.kisi?.ad, m.kisi?.alt, ...(m.notlar || []).map((n) => n.metin), ...m.siklar.flatMap((c) => [c.etiket, c.alt, c.uyari, c.vaat, c.sag, ...(c.etki || []).flatMap((e) => [e.ad, e.yazi])])];
    for (const y of yazilar) if (kirik(y)) hata.add(`${yer}: çözülmemiş metin "${y}"`);
    if (!m.metin || !m.siklar.length || m.siklar.length > 4) hata.add(`${yer}: ${m.siklar.length} şık, metin ${m.metin ? "var" : "yok"}`);
    if (m.siklar.every((c) => c.kapali)) hata.add(`${yer}: bütün şıklar kapalı`);
    for (const c of m.siklar) if (c.sans != null && !(c.sans >= 0 && c.sans <= 100)) hata.add(`${yer}: şans ${c.sans}`);
  };
  for (let h = 0; h < HAYAT; h++) {
    let s = g.newGame("Deneme", "Oyuncu", h % 2 ? "kadın" : "erkek"); const apply = (f) => { s = f(s); };
    const profs = g.ALL_PROFS.filter((x) => x !== "işsiz"), hedef = profs[(h * 5) % profs.length], hs = g.meslekSarti(hedef);
    for (let a = 0; a < AY && !s.player.dead; a++) {
      if (s.player.hunger < 40) s = g.eat(s); if (s.player.health < 60) s.player.health = 90; if (s.player.money < 60) s.player.money = 200; if (s.player.crime_case) s.player.crime_case = undefined;
      while (s.player.stat_points > 0 && s.player.stats[hs.stat] < g.statCapOf(s.player)) s = g.allocateStat(s, hs.stat);
      if (s.player.age >= 13 && s.player.profession !== hedef) s = g.changeProfession(s, hedef);
      if (s.player.profession !== "işsiz" && s.player.age >= 13 && !g.inJail(s.player)) s = g.work(s);
      const onceSeq = s.hseq ?? 0, t0 = s.turn; s = ms.advanceWithMonthScene(s, 1); say.ay++;
      if (s.turn === t0) { if (s.player.dead) break; hata.add("ay ilerlemedi: " + (sira.siradakiKarar(s)?.key ?? "bekleyen yok")); break; }
      const D = dil(DILLER[a % 6]); let n = 0, k;
      while ((k = sira.siradakiKarar(s)) && n < 6) {
        const m = model.sahneModeli(s, k, apply, D), yer = `${k.tur}/${m?.tur2 ?? ""}/${D.lang}`;
        if (!m) { hata.add(`${yer}: model yok (${k.key})`); break; }
        denetle(m, yer); n++; say.karar[k.tur + (m.tur2 === "firsat" ? ":firsat" : "")] = (say.karar[k.tur + (m.tur2 === "firsat" ? ":firsat" : "")] || 0) + 1;
        if (m.metin.length > 230) say.uzunMetin++;
        for (const c of m.siklar) if (c.etiket.split(/\s+/).length > 8) say.uzunSik.add(c.etiket);
        // Yarıda kapanma: kayıt diske yazılıp okununca aynı karar aynı şıklarla döner.
        const geri = g.migrate ? g.migrate(JSON.parse(JSON.stringify(s))) : JSON.parse(JSON.stringify(s)), k2 = geri && sira.siradakiKarar(geri);
        if (!k2 || k2.key !== k.key || JSON.stringify(model.sahneModeli(geri, k2, () => {}, D)?.siklar) !== JSON.stringify(m.siklar)) hata.add(`${yer}: kayıttan aynı karar dönmüyor`);
        const acik = m.siklar.map((c, i) => (c.kapali ? -1 : i)).filter((i) => i >= 0), i = acik[(a + h) % acik.length];
        const r = m.sec(i); if (!r) { hata.add(`${yer}: seçim işlemedi (${i})`); break; }
        if (kirik(r.metin) || kirik(r.kok)) hata.add(`${yer}: sonuç metni "${r.metin}"`);
        if (!r.sessiz && !r.metin && !r.etki.length) hata.add(`${yer}: boş sonuç`);
        if ((r.sans != null) !== (r.iyi != null)) hata.add(`${yer}: tartı yarım`);
        const imza = JSON.stringify([s.player.money, s.player.stats, s.player.health, s.history.length, s.hseq]); // çift dokunuş: aynı sahne ikinci kez hiçbir şey vermez
        m.sec(i); if (JSON.stringify([s.player.money, s.player.stats, s.player.health, s.history.length, s.hseq]) !== imza) hata.add(`${yer}: çift seçim ikinci kez işledi`);
        if (sira.siradakiKarar(s)?.key === k.key) hata.add(`${yer}: karar kapanmadı`);
        const carpan = m.tur2 === "firsat" && !r.sessiz ? 2 : (k.tur === "tezgah" || k.tur === "yaris") && !r.sessiz ? 2 : 1; say.eskiDokunus += carpan; say.yeniDokunus += 1; if (k.tur !== "ay" || m.tur2 === "firsat") say.eskiPencere++;
      }
      if (n > 1) say.ikincil++; if (n > sira.AYDA_EN_COK + 1) hata.add(`bir ayda ${n} karar`);
      say.tasan += Math.max(0, sira.bekleyenKararlar(s).length ? 1 : 0);
      // Duyurular: en çok üç satır; altı dilde metni tam.
      duyuru.yeniBasarimlar(s).forEach((id) => { (s.ach_gor ||= []).push(id); });
      const d = duyuru.ayDuyurulari(s, D.lang, D.t); if (d.length > 3) hata.add("ay özetinde " + d.length + " duyuru");
      if (d.some((x, i) => x.ulak && i > 0)) hata.add("ulak mektubu ayın ilk satırı değil"); if (d[0]?.ulak) { say.ulak++; if (!s.history.some((e) => e.landmark && e.day === s.turn && g.pencereAni(e))) hata.add("ulak mektubunun kaydı yok: ertesi ay satıra dönemez"); }
      for (const x of d) if (kirik(x.metin) || kirik(x.alt)) hata.add(`duyuru/${D.lang}: "${x.metin}" / "${x.alt}"`);
      const yeni = s.history.filter((e) => (e.q ?? 0) > onceSeq), pencere = (yeni.some(g.pencereAni) ? 1 : 0) + (yeni.some((e) => e.type === "yıl_dönümü") ? 1 : 0) + d.filter((x) => x.key.startsWith("basarim")).length; say.duyuru += pencere; say.eskiDokunus += pencere; say.eskiPencere += pencere;
    }
  }
  // Seyrek türler: hesap, yarış, hakemlik ve üst üste binen ay elle kurulur; geri tuşu her türde kayıpsız kapanır.
  let b = g.newGame("Deneme", "Oyuncu", "kadın"); while (b.player.age < 24 && !b.player.dead) { b = ms.advanceWithMonthScene(b, 1); const m = ms.pendingMonthScene(b); if (m) b = { ...b, monthScene: { ...m, done: true } }; b.npcTeklif = undefined; if (b.player.hunger < 50) b.player.hunger = 80; b.player.health = 90; }
  const kisiler = Object.values(g.nufusOf(b).k).filter((k) => k.ol == null && k.loc === b.player.location_name && g.hesapUygun(b, k.id)).map((k) => k.id), T = b.turn;
  const temel = { ...b, monthScene: b.monthScene ? { ...b.monthScene, done: true } : undefined, hesap: undefined, npcTeklif: undefined, player: { ...b.player, profession: "demirci", money: 500, tezgah: undefined, jail: undefined, rakip: undefined } };
  const rakip = { id: kisiler[2], seed: 1, g: "erkek", prof: "demirci", huner: 40, mizac: "mert", galip: 0, maglup: 0, dogum: T - 300, next: T + 12, yaris: T };
  const kur = {
    hesap: { hesap: { id: kisiler[0], turn: T } }, yaris: { player: { rakip } }, hakem: { npcTeklif: { id: kisiler[0], tur: "hakem", ek: kisiler[1], turn: T } }, sahit: { npcTeklif: { id: kisiler[0], tur: "tanidik", sebep: "sahit_sadaka", tutar: 20, turn: T } },
    tezgah: { player: { tezgah: "tz_demirci_a", tezgah_zar: 0.99 } }, dolu: { npcTeklif: { id: kisiler[0], tur: "dugun", tutar: 12, turn: T }, player: { rakip, tezgah: "tz_demirci_a", tezgah_zar: 0.5 } },
  };
  let tohum = 90000;
  for (const [ad, ek] of Object.entries(kur)) for (const lang of DILLER) {
    const yeni = () => JSON.parse(JSON.stringify({ ...temel, ...ek, seed: ++tohum, player: { ...temel.player, ...ek.player } })), D = dil(lang);
    let s = yeni(), n = 0, k; const apply = (f) => { s = f(s); };
    k = sira.siradakiKarar(s); if (!k) { hata.add(ad + ": karar sahneye çıkmadı"); break; }
    // geri tuşu
    const m0 = model.sahneModeli(s, k, apply, D), once = JSON.stringify(s); denetle(m0, `${ad}/${lang}`);
    if (typeof m0.geri === "function") { m0.geri(); if (sira.siradakiKarar(s)?.key === k.key) hata.add(`${ad}: geri tuşu sahneyi kapatmadı`); if (["yaris", "sahit"].includes(ad) && JSON.stringify(s) !== once) hata.add(`${ad}: "sonra" kaydı değiştirdi`); sira.geriAl(k.key); }
    else if (JSON.stringify(s) !== once) hata.add(ad + ": geri tuşu kaydı değiştirdi");
    s = yeni(); while ((k = sira.siradakiKarar(s)) && n < 5) { const m = model.sahneModeli(s, k, apply, D); denetle(m, `${ad}/${lang}`); const r = m.sec(0); if (!r || kirik(r.metin)) { hata.add(`${ad}/${lang}: sonuç "${r?.metin}"`); break; } n++; }
    if (ad === "dolu" && (n !== sira.AYDA_EN_COK || sira.bekleyenKararlar(s).length !== 1)) hata.add(`dolu ay: ${n} karar oynandı, ${sira.bekleyenKararlar(s).length} kaldı (beklenen ${sira.AYDA_EN_COK} ve 1)`);
    if (ad === "dolu") { s.turn++; if (!sira.siradakiKarar(s)) hata.add("dolu ay: kalan karar sonraki ay gelmedi"); }
  }
  const o = (n) => Math.round((n / say.ay) * 330);
  console.log(`tek sahne: ${HAYAT} hayat, ${say.ay} ay · ulak ${say.ulak} · karar ${JSON.stringify(say.karar)} · aynı ayda ikinci karar ${say.ikincil} · sonraki aya kalan ${say.tasan} · 330 ayda dokunuş (ay düğmesi hariç) ${o(say.eskiDokunus)} → ${o(say.yeniDokunus)}, pencere ${o(say.eskiPencere)} → 0 · uzun metin ${say.uzunMetin}, 8 kelimeyi aşan şık ${say.uzunSik.size}`);
  if (hata.size) { console.log("TEK SAHNE: İHLAL\n" + [...hata].slice(0, 30).join("\n")); process.exit(1); }
  console.log("TEK SAHNE: TEMİZ");
})().catch((e) => { console.error(e); process.exit(1); });
