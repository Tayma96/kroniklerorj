// Olay metni bekçisi: gerçek hayatlar oynatılır, kroniğe düşen HER olay 6 dilde ekranda göründüğü gibi yazdırılır.
// Artakalan yer tutucu (%1, %b, %n…), "undefined", "NaN", "[object" ya da boş metin → hata. (Geçmişte dünya haberlerinde
// "%b kadısı…" oyuncuya sızmıştı.) Kullanım: node scripts/_smoke/olay-metin.cjs [hayat sayısı, varsayılan 40]
const ESBUILD = require("./esbuild-yolu.cjs");
const path = require("path"); const fs = require("fs"); const os = require("os"); const { execSync } = require("child_process");
const kok = path.join(__dirname, "..", ".."); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "olay-"));
const giris = path.join(kok, "_olay_giris.ts");
fs.writeFileSync(giris, 'export * as g from "./lib/game";\nexport { renderEvt, tFor } from "./lib/i18n";\nexport { ARCS } from "./lib/arcs";\n');
try { execSync(`${ESBUILD} "${giris}" --bundle --format=cjs --platform=node --outfile="${tmp}/o.cjs" --log-level=error`, { cwd: kok, stdio: "inherit" }); }
finally { fs.unlinkSync(giris); }
const { g, renderEvt, tFor, ARCS } = require(`${tmp}/o.cjs`);
// Çevrilmemiş ham anahtar (ör. "wev.balıkçı.5.lose") metne sızmasın
const HAM_ANAHTAR = /\b(dil|arc|yanki|soy|roman|ip|wev|evj|ev|npct|npca|npci|npclife|flav|kan|mem|seed|prof|chip|rumor|sans|sk|cember|ah|kd|hesap|saga|bl|epoch|crown|horse|fsig|cb|mev|pp|soc)\.[A-Za-zçğıöşüÇĞİÖŞÜ0-9_]+(\.[A-Za-zçğıöşü0-9_]+)*/;
const LANGS = ["tr", "en", "es", "pt", "ar", "ru"]; const R = (a) => a[Math.floor(Math.random() * a.length)];
const HAYAT = +(process.argv[2] || 40); let sorun = 0, toplam = 0; const ornek = []; const goruldu = new Set();
for (let h = 0; h < HAYAT; h++) {
  let s = g.newGame("Deneme", "Kişi", h % 2 ? "erkek" : "kadın"); let i = 0;
  while (!s.player.dead && i++ < 12 * 70) {
    const p = s.player; p.health = Math.max(p.health, 40);
    if (p.hunger < 35) s = g.eat(s);
    if (p.age >= 13 && p.profession !== "işsiz") s = g.work(s);
    const ns = g.npcsOf(s);
    if (p.age >= 13 && ns.length && Math.random() < 0.3) { try { s = g.talkWith(s, R(ns), R(["hosbes", "iltifat", "dert", "saka", "is", "aile", "dunya", "hedef"])).state; } catch (e) {} }
    if (Math.random() < 0.1) { try { s = g.mekanaGit(s, R(g.MEKANLAR)); s = g.aksamSofrasi(s); } catch (e) {} }
    if (s.npcTeklif && Math.random() < 0.5) s = g.npcTeklifYanit(s, Math.random() < 0.5);
    const n0 = s.history.length; s = g.advance(s, 1);
    for (const e of s.history.slice(Math.max(0, n0 - 1))) {
      if (goruldu.has(e)) continue; goruldu.add(e);
      for (const L of LANGS) {
        toplam++;
        const female = s.player.gender === "kadın";
        const x = renderEvt(e.k, e.text, e.p, L, (k) => tFor(L, k), female);
        if (!x || /%[0-9a-z]|undefined|NaN|\[object/.test(x) || HAM_ANAHTAR.test(x) || /^\s|\s\s|\(\s*\)/.test(x)) { sorun++; if (ornek.length < 12) ornek.push(`${L} ${e.k}: ${String(x).slice(0, 90)}`); }
      }
    }
  }
}
// Türkçe ek uyumu: yer ve beylik adlarına gelen -daki/-nde/-nden/-miş, bağımsız yazılmış kurala göre her adda doğru mu?
{ const t = (k) => tFor("tr", k), goster = (k, p) => renderEvt(k, "", p, "tr", t); let ek = 0;
  const kalin = (ad) => "aıouâû".includes(ad.toLocaleLowerCase("tr").match(/[aeıioöuüâîû]/g).at(-1)), sert = (ad) => /[fstkçşhp]$/.test(ad);
  const bekle = (k, p, parca) => { ek++; const x = goster(k, p); if (!x.includes(parca)) { sorun++; ornek.push(`ek ${k}: "${parca}" yok → ${x.slice(0, 90)}`); } };
  for (const l of g.LOCATIONS) { const d = `${l}'${sert(l) ? "t" : "d"}${kalin(l) ? "a" : "e"}ki `; bekle("evj.propBuy2", [{ pl: l }, { pt2: "ev" }], d); bekle("evj.propRepair2", [{ pt2: "ev" }, { pl: l }, 5], d); bekle("evj.propUp2", [{ pt2: "ev" }, { pl: l }, 2, 5], d); bekle("npct.tanidikIsOk", ["Ali", { pl: l }, 5], d); bekle("npct.tanidikHaberOk", ["Ali", { pl: l }, { il: "et" }], d); }
  for (const b of g.BEYLIKS) { const ad = t("beylik." + b.id), a = kalin(ad) ? "a" : "e"; bekle("wnews.46", [{ bl: b.id }, { bl: b.id }], `${ad}'nd${a}n `); bekle("wnews.47", [{ bl: b.id }, { bl: b.id }], `${ad}'nd${a} `); }
  for (const [ad, mis] of [["Ali", "ymiş"], ["Murat", "mış"], ["Uğur", "muş"], ["Gül", "müş"], ["Ayşe", "ymiş"], ["Fatma", "ymış"]]) bekle("rumor.alay.1", [ad, "Veli"], `${ad}'${mis}`);
  for (const d of ["hat", "kilic"]) for (const k of ["mek.icazet.aldi", "mek.icazet.kaldi"]) { ek++; const x = goster(k, [{ tk: "mek.ders." + d }, { tk: "mek.derece.1" }, 60]); if (x[0] !== x[0].toLocaleUpperCase("tr")) { sorun++; ornek.push(`${k}: cümle küçük harfle başlıyor → ${x.slice(0, 60)}`); } }
  console.log(`Türkçe ek uyumu: ${ek} yazım denendi`); }
// Parametreyle giden ad ve cümle de oyuncunun dilinde: hikâye adı, lonca avantajı (eski kayıtta düz Türkçe metin olarak duruyor).
{ const yaz = (e, L) => renderEvt(e.k, e.text, e.p, L, (k) => tFor(L, k)), dene = (e, L, tr) => { const x = yaz(e, L); toplam++; if (!x || HAM_ANAHTAR.test(x) || (L !== "tr" && x.includes(tr))) { sorun++; ornek.push(`${L} ${e.k}: ${String(x).slice(0, 90)}`); } };
  for (const a of ARCS) { const s = g.newGame("Deniz", "Ocak", "kadın"), e = g.beginArc(s, a.id).history.at(-1); for (const L of LANGS) { dene(e, L, a.title); dene({ ...e, p: [a.title] }, L, a.title); dene({ ...e, k: "evj.arcKnock2", p: [a.title] }, L, a.title); } }
  for (const f of g.FACTIONS) { const s = g.newGame("Deniz", "Ocak", "kadın"); s.player.age = 30; s.player.faction_standing[f.id] = 200; const e = g.joinFaction(s, f.id).history.at(-1); for (const L of LANGS) { dene(e, L, f.perk); dene({ ...e, p: [e.p[0], f.perk] }, L, f.perk); } } }
ornek.forEach((o) => console.log("  " + o));
console.log(sorun ? `OLAY METNİ: ${sorun} sorun / ${toplam} yazım` : `OLAY METNİ: TEMİZ (${toplam} yazım, 0 sorun)`);
process.exit(sorun ? 1 : 0);
