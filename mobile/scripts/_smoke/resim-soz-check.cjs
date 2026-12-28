// Söz–resim denetimi: ana sahnede oynayan her kartın yeri elle seçilmiştir ve konusuyla ters düşmez.
// Kullanım: node scripts/_smoke/resim-soz-check.cjs [--dok]  (--dok: resim → kart listesi)
const fs = require("fs"), path = require("path"), os = require("os");
const mobile = path.join(__dirname, "..", ".."), esbuild = require(require.resolve("esbuild", { paths: [mobile] }));
const dosya = path.join(os.tmpdir(), `kronikler-rs-${process.pid}.cjs`), y = (p) => JSON.stringify(path.join(mobile, p)), stub = path.join(__dirname, "react-stub.cjs");
esbuild.buildSync({ stdin: { contents: `export * as ev from ${y("lib/events")}; export { tFor } from ${y("lib/i18n")}; export * as tema from ${y("lib/sahne-tema")};`, resolveDir: mobile, loader: "ts" }, bundle: true, platform: "node", format: "cjs", outfile: dosya, logLevel: "error", jsx: "transform",
  loader: { ".webp": "empty", ".png": "empty", ".jpg": "empty", ".m4a": "empty" }, alias: { react: stub, "react-native": stub, "react/jsx-runtime": stub, "@react-native-async-storage/async-storage": path.join(__dirname, "as-stub.cjs") } });
const { ev, tFor, tema } = require(dosya); fs.unlinkSync(dosya);
const { KART_YERI, SAHNE_GORSEL, SEVINCLI, sahneYeri } = tema, hata = [], kart = new Map();
const ekle = (id, metin, icon) => kart.set(id, { metin, icon });
const tara = (v) => { if (Array.isArray(v)) v.forEach(tara); else if (v && typeof v === "object") { if (typeof v.id === "string" && Array.isArray(v.choices)) { const k = `dil.${v.id}.x`, t = tFor("tr", k); ekle(v.id, `${v.title ?? ""} ${t === k ? v.text : t}`, v.icon); } else Object.values(v).forEach(tara); } };
for (const v of Object.values(ev)) if (typeof v !== "function") tara(v);
for (const [id, g] of Object.entries(ev.GURES_YAZI)) ekle(id, g.x, "fist"); // güreşin üç tutuşu kimliğini anahtarında taşır
const gm = fs.readFileSync(path.join(mobile, "lib/game.ts"), "utf8"), firsat = [...gm.matchAll(/\{ ?key: ?"([a-z_]+)",[^\n]*?title: ?"([^"]*)", desc: ?"([^"]*)"/g)];
for (const [, k, ad, x] of firsat) ekle(k, ad + " " + x);
if (kart.size < 160 || firsat.length < 20) hata.push(`kart taraması körleşmiş (${kart.size} kart, ${firsat.length} fırsat)`);
// Konu → yeri: söz bunu anlatıyorsa resim de anlatır.
const KONU = [
  [/yangın|tutuşmuş|alev(ler)? (yüksel|bir yanda)/i, ["yangin"], "yangın"],
  [/ölüm döşeğinde/i, ["ev_yoksul", "ocak_gece", "gurbet_yol", "cenaze"], "ölüm döşeği"],
  [/haydut|eşkıya/i, ["gurbet_yol"], "yol kesen"],
  [/kadı huzurunda|davada/i, ["kadi_divan", "mahzen"], "mahkeme"],
  [/Nevruz/, ["dugun", "tellal_meydan"], "bahar şenliği"],
];
// Dert varsa sevinçli yüzler görünmez.
const DERT = /ateşler içinde|hasta(?!ne)|yetim|kıtlık|küs(?!t)|kavga|iflas|zindan|haraç|tefeci|soğukluk|yas |ölmüş|öldü|ağlayan|zor durumda|darda|eli boş|kovul|yangın/i, GULER = { iki_evin_kedisi: "sevilen kedi", son_gelin: "yeni gelin", adini_tasiyan: "adını alan bebek" };
for (const [id, k] of kart) {
  const yer = sahneYeri(id, k.icon);
  if (!KART_YERI[id]) hata.push(`${id}: yeri seçilmemiş (şimdilik ${yer}); lib/sahne-tema.ts YERLER'e ekle — "${k.metin.slice(0, 80)}"`);
  if (!(yer in SAHNE_GORSEL)) hata.push(`${id}: ${yer} resmi yok`);
  for (const [re, izin, ad] of KONU) if (re.test(k.metin) && !izin.includes(yer)) hata.push(`${id}: söz "${ad}", resim ${yer} (beklenen ${izin.join("/")})`);
  if (SEVINCLI.includes(yer) && DERT.test(k.metin) && !GULER[id]) hata.push(`${id}: dertli söz, sevinçli resim (${yer}) — "${k.metin.slice(0, 80)}"`);
}
const yazilan = [...fs.readFileSync(path.join(mobile, "lib/sahne-tema.ts"), "utf8").matchAll(/^ {2}\w+: '([a-z_0-9 ]+)',$/gm)].flatMap((m) => m[1].split(" "));
for (const id of new Set(yazilan)) { if (!kart.has(id)) hata.push(`${id}: haritada var, oyunda yok`); if (yazilan.filter((x) => x === id).length > 1) hata.push(`${id}: iki yerde yazılı`); }
if (process.argv.includes("--dok")) for (const yer of Object.keys(SAHNE_GORSEL)) console.log(yer + ": " + [...kart.keys()].filter((id) => sahneYeri(id) === yer).join(" "));
if (hata.length) { console.log(`SÖZ–RESİM: İHLAL (${hata.length})\n` + hata.join("\n")); process.exit(1); }
console.log(`SÖZ–RESİM: TEMİZ · ${kart.size} kart · ${new Set(Object.values(KART_YERI)).size} yer`);
