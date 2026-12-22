// Kapsam: t()/tFor() argümanları TypeScript denetleyicisiyle çözülür (üçlü, tablo, önek + değişken; anahtar-coz.cjs); çevrimiçi
// "onl.*" dizgileri nerede durursa dursun aranır; sunucu ↔ istemci metin uyumu online-metin-check.cjs ile birlikte koşar.
// Tam tarama: (1) 6 dil anahtar tamlığı, (2) %N placeholder tutarlılığı, (3) kullanılan k/t anahtarlarının varlığı, (4) GameIcon ad geçerliliği.
const ESBUILD = require("./esbuild-yolu.cjs");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = require("path").resolve(__dirname, "../..");
const BUNDLE = path.join(ROOT, "node_modules/.cache/kronikler-i18n-bundle.cjs");

// 1) i18n.tsx'i DICTS'i dışa açan footer ile paketle (react vb. external — bundle node_modules içinde olduğundan çözülür)
execSync(
  `${ESBUILD} lib/i18n.tsx --bundle --platform=node --format=cjs ` +
    `--external:react --external:react-native --external:@react-native-async-storage/async-storage ` +
    `--footer:js="module.exports.__DICTS = Object.fromEntries(Object.keys(DICT_BUILDERS).map(k=>[k,dictFor(k)]));" --outfile=${BUNDLE}`,
  { cwd: ROOT, stdio: "pipe" }
);
const I = require(BUNDLE);
const DICTS = I.__DICTS;
if (!DICTS || !DICTS.tr) { console.error("DICTS alınamadı"); process.exit(1); }
const LANGS = ["tr", "en", "es", "pt", "ar", "ru"];

let problems = 0;
function report(cat, msg) { problems++; console.log(`[${cat}] ${msg}`); }

// ── A) Dil tamlığı: birleşik anahtar kümesi ↔ her dil ──
// Tasarım gereği hariç: ".f" dişil varyantları (renderEvt fallback'li — yalnız gramer gerektiren dillerde tanımlı),
// "dil.*" (Türkçe metin events.ts verisinde; sözlük yalnız çeviri taşır → tr'de olmaması normal).
const union = new Set();
for (const l of LANGS) for (const k of Object.keys(DICTS[l])) union.add(k);
for (const l of LANGS) {
  const missing = [...union].filter((k) => !(k in DICTS[l]) && !k.endsWith(".f") && !(l === "tr" && (k.startsWith("dil.") || k.startsWith("arc.")))); // arc.* TR metni arcs.ts'te satır içi (gt fallback)
  if (missing.length) report("DIL-EKSIK", `${l}: ${missing.length} anahtar eksik → ${missing.slice(0, 40).join(", ")}${missing.length > 40 ? " …" : ""}`);
}
// dil.* anahtarları tr dışındaki 5 dilde birbiriyle tam mı? (tr hariç kendi aralarında)
{
  const dilUnion = new Set();
  for (const l of LANGS.slice(1)) for (const k of Object.keys(DICTS[l])) if (k.startsWith("dil.") && !k.endsWith(".f")) dilUnion.add(k); // .f dişil varyantları dile özgüdür (cinsiyetsiz dillerde olmaması normal)
  for (const l of LANGS.slice(1)) {
    const m = [...dilUnion].filter((k) => !(k in DICTS[l]));
    if (m.length) report("DIL-EKSIK", `dil.* ${l}: ${m.length} eksik → ${m.slice(0, 20).join(", ")}`);
  }
}

// ── B) Placeholder tutarlılığı: her anahtarın %N kümesi dillerde aynı olmalı ──
function phSet(str) { const s = new Set(); for (const m of str.matchAll(/%([1-9])(?!\.?\d)/g)) s.add(m[1]); return [...s].sort().join(","); } // %25 / %2.5 gibi yüzdeler yer tutucu sayılmaz
for (const k of union) {
  const sets = new Map();
  for (const l of LANGS) { const v = DICTS[l][k]; if (v != null) sets.set(l, phSet(v)); }
  const uniq = new Set(sets.values());
  if (uniq.size > 1) {
    const detail = [...sets.entries()].map(([l, s]) => `${l}:[${s || "-"}]`).join(" ");
    report("PH-UYUMSUZ", `${k} → ${detail}`);
  }
}

// ── B2) Yer tutucu biçimi: applyParams yalnız %N doldurur; {0}/{1} biçimi oyuncuya ham görünür ──
for (const l of LANGS) for (const [k, v] of Object.entries(DICTS[l])) if (typeof v === "string" && /\{\d+\}/.test(v)) report("PH-BICIM", `${l}:${k} → "{n}" yer tutucusu; %1/%2 kullan`);
{
  const sd = path.join(ROOT, "lib/i18n-sayfa");
  // Aynı anahtar iki sayfa dosyasında olursa son yüklenen sessizce kazanır; metin değişikliği boşa düşer.
  const anahtarYeri = new Map();
  for (const f of fs.readdirSync(sd)) for (const m of fs.readFileSync(path.join(sd, f), "utf8").matchAll(/^\s*"([^"]+)":\s*(?:v\(|\[)/gm)) {
    if (anahtarYeri.has(m[1])) report("CIFT", `"${m[1]}": lib/i18n-sayfa/${anahtarYeri.get(m[1])} ve ${f}`); else anahtarYeri.set(m[1], f);
  }
  for (const f of fs.readdirSync(sd).filter((x) => x.endsWith(".ts"))) {
    const txt = fs.readFileSync(path.join(sd, f), "utf8");
    for (const m of txt.matchAll(/"((?:[^"\\]|\\.)*\{\d+\}(?:[^"\\]|\\.)*)"/g)) report("PH-BICIM", `lib/i18n-sayfa/${f}: "${m[1].slice(0, 50)}" — %1/%2 kullan`);
  }
}

// ── C) Kullanılan anahtarlar mevcut mu? ──
function walk(dir, exts, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}
const srcFiles = [...walk(path.join(ROOT, "lib"), [".ts", ".tsx"]), ...walk(path.join(ROOT, "app"), [".ts", ".tsx"])];
const { ts, programKur, cozucu, gez, yer } = require("./anahtar-coz.cjs");
const { denetle, kaynakDegerleri } = require("./online-metin-check.cjs");
const usedKeys = new Map(); // key -> ilk kullanım yeri

// Tür denetleyicisi koşulla daraltmayı göremez: bu değerler o satıra hiç ulaşmaz (neden zorunlu).
const ULASMAZ = {
  "onl.tp.c.ode": "ödeme düğmesi ayrı çizilir (toplum-ui cevaplar)", "onl.br.sonraki.uyari": "zincirin ilk aşaması 'sonraki' olmaz",
  "cb.tel.hayvan.toparlan": "", "cb.tel.caresiz.toparlan": "", "cb.tel.asker.toparlan": "", "cb.tel.usta.toparlan": "", "cb.tel.kaba.toparlan": "", "cb.tel.vahsi.toparlan": "",
};
const ULASMAZ_KALIP = [
  [/^onl\.eko\.q\.[456]$|^onl\.es\.q\.[0-3]$/, "kademeAdi 0–3 ve 4–6'yı ayrı tablodan okur"],
  [/^onl\.han\.olay\.(sozlesme|ittifak|ihbar|meydanOku|atisma)Yalniz$/, "bu eylemlerde hedef zorunlu"],
  [/^onl\.han\.sartIpucu\.(ittifak|ihbar|meydanOku|atisma)$/, "şart alanı yalnız yemin ve sözleşmede"],
  [/^onl\.ug\.sonuc\.(\w+\.(evet|hayir)|arabulucu|kiskirt|katil)$/, "evet/hayır yalnız katil'de; öbür türler kendi sonucuyla"],
  [/^dlg\.cb\..*1(\.f)?$|^(dlg\.cb|mem\.witness)\..*\.f$/, "varyant numarası 2'den başlar; .f yoksa ortak metin"],
  [/^isl\.k\..*\.r[01]x$/, "zarsız karar başarısız olmaz"],
  [/^crimesc\.(hideLose|runLose)$/, "not yalnız kaçınca yazılır"],
  [/^evj\.kir\.kazanc\.satti$/, "kiracı satılan evde kazanç satırı yazılmaz"],
  [/^kan\.yak\.kardes$/, "kardeş .k/.e ekiyle yazılır"],
];
const ulasmaz = (k) => k in ULASMAZ || ULASMAZ_KALIP.some(([re]) => re.test(k));

async function kullanilanlar() {
  const program = programKur(ROOT);
  const c = cozucu(program);
  const eksik = new Map(), acik = new Map(), yedekli = new Map();
  const ekle = (m, k, y) => { const l = m.get(k); if (l) l.push(y); else m.set(k, [y]); };
  let kaynaksiz = 0;
  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile || sf.fileName.includes("node_modules") || /\/(i18n-sayfa|scripts)\//.test(sf.fileName)) continue;
    const cevrimici = /\/online[\/.-]/.test(sf.fileName.slice(ROOT.length));
    // Bu çağrının sonucu anahtarla karşılaştırılıyorsa kod eksik anahtara hazırlıklıdır ("yedekli").
    const yedekVar = (a) => {
      let f = a.parent;
      while (f && !ts.isFunctionLike(f)) f = f.parent;
      if (!f) return false;
      const metin = a.getText(sf);
      let v = false;
      gez(f, (n) => { if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(n.operatorToken.kind) && (n.left.getText(sf) === metin || n.right.getText(sf) === metin)) v = true; });
      return v;
    };
    gez(sf, (n) => {
      if (ts.isCallExpression(n)) {
        const ad = ts.isIdentifier(n.expression) ? n.expression.text : "";
        const a = ad === "t" ? n.arguments[0] : ad === "tFor" ? n.arguments[1] : null;
        if (!a) return;
        const y = yer(sf, n, ROOT);
        for (const k of c.coz(a).degerler) {
          if (k === "*") { kaynaksiz++; continue; } // bütünüyle değişken: anahtar başka yerde dizgi olarak durur (aşağıdaki tarama)
          if (k.includes("*")) { ekle(acik, k, y); if (yedekVar(a)) ekle(yedekli, k, y); continue; }
          if (!usedKeys.has(k)) usedKeys.set(k, y);
          if (k && !union.has(k) && !ulasmaz(k) && !/^(dil|arc)\./.test(k)) ekle(yedekVar(a) ? yedekli : eksik, k, y);
        }
      } else if (ts.isPropertyAssignment(n) && n.name.getText(sf) === "k" && !cevrimici) { // motor olayları: k: "anahtar"
        for (const k of c.coz(n.initializer).degerler) if (/^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/.test(k)) {
          if (!usedKeys.has(k)) usedKeys.set(k, yer(sf, n, ROOT));
          if (!union.has(k) && !ulasmaz(k) && !/^(dil|arc)\./.test(k)) ekle(eksik, k, yer(sf, n, ROOT));
        }
      } else if (ts.isStringLiteralLike(n) && /^onl\.[\w.]*\w$/.test(n.text)) { // tabloda, dizide ya da üçlüde duran anahtar
        const u = n.parent;
        const onek = ts.isBinaryExpression(u) && u.operatorToken.kind === ts.SyntaxKind.PlusToken;
        const yoklama = ts.isCallExpression(u) && ts.isPropertyAccessExpression(u.expression);
        if (onek || yoklama) return;
        if (!usedKeys.has(n.text)) usedKeys.set(n.text, yer(sf, n, ROOT));
        if (!union.has(n.text) && !ulasmaz(n.text) && !eksik.has(n.text)) ekle(eksik, n.text, yer(sf, n, ROOT));
      }
    });
  }
  return { eksik, acik, yedekli, kaynaksiz };
}

// ── D) GameIcon adları çözülüyor mu? (GameIcon: ICON[name] || name → ICON_PATHS; bulunamazsa SESSİZCE null döner) ──
const iconSrc = fs.readFileSync(path.join(ROOT, "lib/icon-paths.ts"), "utf8");
const iconKeys = new Set();
for (const m of iconSrc.matchAll(/^\s{2}"([^"]+)":\s*\[/gm)) iconKeys.add(m[1]);
const iconsSrc = fs.readFileSync(path.join(ROOT, "lib/icons.tsx"), "utf8");
const alias = {};
for (const m of iconsSrc.matchAll(/(?:"([\w-]+)"|(\w+)):\s*"([^"]+)"/g)) alias[m[1] || m[2]] = m[3];
const resolves = (n) => iconKeys.has(alias[n] || n);
console.log(`(bilgi) ICON_PATHS: ${iconKeys.size} ikon · alias: ${Object.keys(alias).length} · sözlük: ${union.size} anahtar`);
// alias haritasının kendisi geçerli mi?
for (const [k, v] of Object.entries(alias)) if (!iconKeys.has(v)) report("ALIAS-KIRIK", `ICON.${k} → "${v}" ICON_PATHS'te yok`);
const badIcons = [];
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, "utf8");
  const rel = path.relative(ROOT, f);
  for (const m of txt.matchAll(/<GameIcon[^>]*\bname="([^"]+)"/g)) if (!resolves(m[1])) badIcons.push(`${m[1]} (${rel})`);
  for (const m of txt.matchAll(/\bicon(?::\s*|=\{?)"([^"]+)"/g)) if (!resolves(m[1])) badIcons.push(`icon:${m[1]} (${rel})`);
  // icon={kosul ? "a" : "b"}: Madalyon, düğme ve rozet gibi sarmalayıcılar da adı GameIcon'a verir
  for (const m of txt.matchAll(/\bicon=\{([^}\n]*)\}/g)) for (const k of m[1].matchAll(/[?:|]\s*"([\w-]+)"/g)) if (!resolves(k[1])) badIcons.push(`icon=${k[1]} (${rel})`);
}
if (badIcons.length) report("IKON-YOK", `${badIcons.length} geçersiz ikon adı:\n  ${[...new Set(badIcons)].join("\n  ")}`);

(async () => {
  const { eksik, acik, yedekli, kaynaksiz } = await kullanilanlar();
  if (eksik.size) report("KULLANILAN-YOK", `${eksik.size} anahtar sözlükte yok:\n  ${[...eksik].map(([k, l]) => `${k} (${l.slice(0, 3).join(", ")})`).join("\n  ")}`);

  // Sunucu ↔ istemci: olay, kayıt, neden, hata kodu, mal, meslek, tarif.
  const s = await denetle({ dicts: DICTS });
  if (s.sorunlar.length) report("SUNUCU-METIN", `${s.sorunlar.length} sorun:\n  ${s.sorunlar.join("\n  ")}`);

  // Önek + değişken: değerler veri kaynağından (online-anahtar-kaynak.cjs) türetilir.
  const KAYNAK = require("./online-anahtar-kaynak.cjs");
  const degerYok = [], kaynakYok = [], yedekYok = [], tekOyunculu = [];
  let denenen = 0;
  for (const [kalip, l] of acik) {
    if (!kalip.startsWith("onl.")) { // tek oyunculu: değerler motorda; en az bir karşılığı olmalı
      const re = new RegExp("^" + kalip.split("*").map((x) => x.replace(/[.]/g, "\\.")).join(".*") + "$");
      if (ulasmaz(kalip)) continue;
      if (![...union].some((k) => re.test(k))) degerYok.push(`${kalip} (${l[0]}): bu biçimde tek anahtar yok`); else tekOyunculu.push(kalip);
      continue;
    }
    let k = KAYNAK[kalip];
    if (k?.ayni) k = KAYNAK[k.ayni];
    if (!k) { kaynakYok.push(`${kalip} (${l[0]})`); continue; }
    if (k.ozet) continue;
    const v = await kaynakDegerleri(k, s);
    if (!v) { kaynakYok.push(`${kalip} (${l[0]}): kaynak okunamadı`); continue; }
    for (const x of v) {
      const anahtar = k.tam ? x : kalip.replace("*", x);
      denenen++;
      if (!usedKeys.has(anahtar)) usedKeys.set(anahtar, l[0]);
      if (LANGS.some((d) => DICTS[d][anahtar] === undefined) && !ulasmaz(anahtar)) (yedekli.has(kalip) ? yedekYok : degerYok).push(`${anahtar} (${l[0]})`);
    }
  }
  if (degerYok.length) report("DEGISKENLI-YOK", `${degerYok.length} anahtar sözlükte yok:\n  ${degerYok.join("\n  ")}`);
  if (kaynakYok.length) report("TURETILEMEDI", `${kaynakYok.length} önek + değişken anahtarın kaynağı bilinmiyor (online-anahtar-kaynak.cjs'e ekle):\n  ${kaynakYok.join("\n  ")}`);
  console.log(`(bilgi) kullanılan anahtar: ${usedKeys.size} · önek + değişken: ${acik.size} kalıp, ${denenen} değer denendi · bütünüyle değişken çağrı: ${kaynaksiz}`);
  if (yedekYok.length) console.log(`(liste) metni yok ama ekran yedek ada düşüyor (${yedekYok.length}):\n  ${yedekYok.join("\n  ")}`);
  if (tekOyunculu.length) console.log(`(liste) tek oyunculu önek + değişken, değerleri motorda (${tekOyunculu.length}; türetilmedi, yalnız önek arandı): ${tekOyunculu.join(", ")}`);

  console.log(problems === 0 ? "\nSONUÇ: TEMİZ (0 sorun)" : `\nSONUÇ: ${problems} sorun kategorisi`);
  process.exit(problems === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
