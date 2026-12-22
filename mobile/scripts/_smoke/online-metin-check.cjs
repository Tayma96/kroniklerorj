// Sunucu ↔ istemci metin uyumu (çevrimiçi): sunucunun üretebildiği her `olay.*`, `kayit.*`, `hal.*`, `donus.*`, şans/görüş/
// güven kalemi, hata kodu, tarif, mal ve meslek kimliği istemcinin 6 dildeki sözlüğünde karşılığını buluyor mu?
//  - Sunucu anahtarları kaynaktan TypeScript denetleyicisiyle toplanır (üçlü, şablon, önek + değişken; bkz. anahtar-coz.cjs).
//  - Metin istemcinin KENDİ `ozetYaz` ve `kayitMetni` işlevleriyle basılır: genel cümleye ("Yerleşimde bir şey oldu.") düşen,
//    ham anahtar, doldurulmamış %N ya da boş parametre bırakan her anahtar HATA sayılır.
// Tek başına: `node scripts/_smoke/online-metin-check.cjs`; i18n-icon-check.cjs ve online-server/test/istemci-metin.test.ts de çağırır.
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");
const { ts, programKur, cozucu, gez, yer } = require("./anahtar-coz.cjs");

const ROOT = path.resolve(__dirname, "../..");
const SUNUCU = path.resolve(ROOT, "../online-server");
const SRC = path.join(SUNUCU, "src");
const LANGS = ["tr", "en", "es", "pt", "ar", "ru"];
const ONEK = /^(olay|kayit|hal|donus|kronik|sans|gorus|sonuc|guven|haber|ortakDert|teveccuh|ogrenme)\./;
/** Oyuncuya {k, p} olarak hiç gitmeyen ya da başka yolla çizilen anahtarlar (neden zorunlu). */
const HARIC = [
  [/^olay\.han\.\*$|^donus\.\*$/, "açıklama metni"],
  [/^olay\.ucgen\.(laf|kiskirtma)$/, "haberVer bu türlerle yalnız NPC alıcıya çağrılır; olay yazılmaz"],
  [/^olay\.han\.(atismaSonuc|kabul\.meydanOku)$/, "atışma sonucu atismaKazandi/atismaBerabere, meydan okuma kabulü duello olayıyla yazılır"],
];

/** İstemcinin gerçek metin işlevlerini paketler; React Native ve benzeri paketler boş vekildir. */
function istemciPaketi() {
  const esbuild = require(require.resolve("esbuild", { paths: [ROOT] }));
  const cikti = path.join(ROOT, "node_modules/.cache", `kronikler-online-metin-${process.pid}.cjs`);
  const vekil = `const f=function(){};const p=new Proxy(f,{get:(_,k)=>k==="__esModule"?false:k===Symbol.toPrimitive?()=>"":k==="prototype"?f.prototype:k==="then"?undefined:p,getPrototypeOf:()=>p,apply:()=>p,construct:()=>p});module.exports=p;`;
  fs.mkdirSync(path.dirname(cikti), { recursive: true });
  return esbuild.build({
    stdin: {
      contents: `export { ozetYaz, etkiYaz, kalemYaz, paramSirasi, sablon, olayIkonu, olayYolu, yanitBekler } from "./lib/online/metin";
        export { kayitMetni } from "./lib/online/siyaset-ui"; export { hataAnahtari } from "./lib/online/hata";
        export { ekHataAnahtari, ekHataMi, bilinenHata } from "./lib/online/ek-istemci"; export { kunyeHataAnahtari } from "./lib/online/kunye-veri";
        export * as protokol from "./lib/online/protokol"; export * as i18n from "./lib/i18n";`,
      resolveDir: ROOT, loader: "ts", sourcefile: "online-metin-giris.ts",
    },
    bundle: true, platform: "node", format: "cjs", outfile: cikti, logLevel: "silent", jsx: "automatic", define: { __DEV__: "false" },
    plugins: [{ name: "vekil", setup(b) {
      b.onResolve({ filter: /^[^./]|\.(png|mp3|jpg|webp|ttf)$/ }, (a) => (a.kind === "entry-point" ? undefined : { path: a.path, namespace: "vekil" }));
      b.onLoad({ filter: /.*/, namespace: "vekil" }, () => ({ contents: vekil, loader: "js" }));
    } }],
    footer: { js: "module.exports.__DICTS = Object.fromEntries(Object.keys(DICT_BUILDERS).map(k=>[k,dictFor(k)]));" },
  }).then(() => { const m = require(cikti); fs.unlinkSync(cikti); return m; });
}

/** Sunucudaki {k, p} anahtarları: Map(anahtar → {yer, p: Set|null}) ve türetilemeyenler. */
function sunucuAnahtarlari(program) {
  const kaynakMi = (f) => f.startsWith(SRC);
  const c = cozucu(program, { kaynakli: true, dosya: kaynakMi }); // anahtar: çağrı ve atamalar izlenir
  const cp = cozucu(program); // parametre değeri: yalnız tür
  const bulunan = new Map(), acik = new Map();
  const soyUst = (n) => { let u = n; while (u.parent && (ts.isParenthesizedExpression(u.parent) || ts.isAsExpression(u.parent) || ts.isNonNullExpression(u.parent) || ts.isConditionalExpression(u.parent) && u.parent.condition !== u)) u = u.parent; return u; };
  const pAdlari = (ifade) => {
    // Aynı nesnedeki `p: {…}` ya da çağrıda anahtardan sonra gelen nesne.
    const u = soyUst(ifade), ata = u.parent;
    let o = null;
    if (ata && ts.isPropertyAssignment(ata) && ts.isObjectLiteralExpression(ata.parent)) {
      for (const x of ata.parent.properties) if (x.name && x.name.getText() === "p") o = ts.isPropertyAssignment(x) ? x.initializer : x.name;
    } else if (ata && ts.isCallExpression(ata)) o = ata.arguments.slice(ata.arguments.indexOf(u) + 1).find((x) => ts.isObjectLiteralExpression(x)) ?? null;
    while (o && (ts.isAsExpression(o) || ts.isParenthesizedExpression(o) || ts.isSatisfiesExpression(o))) o = o.expression;
    if (!o || !ts.isObjectLiteralExpression(o)) return null; // değişkenle gelen p: adları burada bilinemez
    const s = new Map(); // ad → bilinen değerler ya da null
    s.acik = o.properties.some((x) => ts.isSpreadAssignment(x) || x.name && ts.isComputedPropertyName(x.name));
    for (const x of c.d.getTypeAtLocation(o).getProperties()) s.set(x.name, null);
    for (const x of o.properties) {
      if (!ts.isPropertyAssignment(x) && !ts.isShorthandPropertyAssignment(x)) continue;
      const r = cp.coz(ts.isPropertyAssignment(x) ? x.initializer : x.name);
      if (r.tam && r.degerler.size <= 40) s.set(x.name.text, [...r.degerler]);
    }
    return s;
  };
  for (const sf of program.getSourceFiles()) {
    if (!sf.fileName.startsWith(SRC) || /\/src\/(web|yonetim)\//.test(sf.fileName)) continue;
    gez(sf, (n) => {
      const dizgi = ts.isStringLiteralLike(n) || ts.isTemplateExpression(n) || (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken);
      if (!dizgi) return;
      const u = n.parent;
      if (ts.isBinaryExpression(u) && u.operatorToken.kind === ts.SyntaxKind.PlusToken) return; // büyük parçada
      if (ts.isTemplateSpan(u) || ts.isLiteralTypeNode(u) || ts.isImportDeclaration(u)) return;
      // Karşılaştırma ve önek yoklaması anahtar üretmez.
      if (ts.isBinaryExpression(u) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(u.operatorToken.kind)) return;
      if (ts.isCallExpression(u) && ts.isPropertyAccessExpression(u.expression) && /^(startsWith|endsWith|includes|slice|replace|has|get|indexOf)$/.test(u.expression.name.text)) return;
      if (ts.isPropertyAssignment(u) && u.name === n) return;
      const r = c.coz(n);
      for (const k of r.degerler) {
        if (!ONEK.test(k)) continue;
        if (HARIC.some(([re]) => re.test(k))) continue;
        const hedef = k.includes("*") || k.endsWith(".") ? acik : bulunan;
        const e = { yer: yer(sf, n, SUNUCU), p: pAdlari(n) };
        const l = hedef.get(k);
        if (l) l.push(e); else hedef.set(k, [e]);
      }
    });
  }
  return { bulunan, acik, c };
}

/** online-anahtar-kaynak.cjs satırını değer listesine çevirir (sunucu programı ve modülleriyle). */
async function kaynakDegerleri(k, { program, c, S }) {
  if (Array.isArray(k)) return k;
  const modul = (f) => c.d.getSymbolAtLocation(program.getSourceFile(path.join(SRC, f)));
  const disari = (yol) => { const [f, ad] = yol.split(":"); const m = modul(f); return { ad, s: m && c.d.getExportsOfModule(m).find((e) => e.name === ad.split(".")[0]) }; };
  const dizgiler = (tur) => (tur.isUnion() ? tur.types : [tur]).filter((x) => x.isStringLiteral()).map((x) => x.value);
  if (typeof k === "string") {
    const { ad, s } = disari(k);
    if (!s) return null;
    const alan = ad.split(".")[1];
    if (alan) { const p = c.d.getDeclaredTypeOfSymbol(s).getProperty(alan); return p ? dizgiler(c.d.getTypeOfSymbol(p)) : null; }
    if (s.flags & ts.SymbolFlags.TypeAlias) return dizgiler(c.d.getDeclaredTypeOfSymbol(s));
    const tur = c.d.getTypeOfSymbol(s);
    const deger = (await S(k.split(":")[0]))[ad];
    if (Array.isArray(deger)) return deger.map((x) => (typeof x === "string" ? x : x.id));
    if (deger && typeof deger === "object") return Object.keys(deger);
    return dizgiler(tur);
  }
  if (k.kos) return k.kos(S);
  if (k.cagri) {
    const { s } = disari(k.cagri[0]);
    const dosyalar = program.getSourceFiles().filter((f) => f.fileName.startsWith(SRC));
    const v = new Set(k.ek ?? []);
    const b = s?.valueDeclaration ?? program.getSourceFile(path.join(SRC, k.cagri[0].split(":")[0]))?.statements.find((x) => ts.isFunctionDeclaration(x) && x.name?.text === k.cagri[0].split(":")[1]);
    if (!b) return null;
    for (const f of dosyalar) gez(f, (n) => {
      if (ts.isCallExpression(n) && n.arguments[k.cagri[1]] && c.d.getResolvedSignature(n)?.declaration === b) for (const x of c.coz(n.arguments[k.cagri[1]]).degerler) v.add(x);
    });
    return [...v];
  }
  return null;
}

async function denetle({ yaz = console.log, dicts } = {}) {
  const sorunlar = [];
  const rapor = (tur, m) => { sorunlar.push(`[${tur}] ${m}`); };
  const I = await istemciPaketi();
  const D = dicts ?? I.__DICTS;
  const t = (l) => (k) => D[l][k] ?? k;
  const program = programKur(SUNUCU);
  const { bulunan, acik, c } = sunucuAnahtarlari(program);
  const S = (f) => import(pathToFileURL(path.join(SRC, f)).href);
  const { HATA_DURUMU } = await S("tipler.ts");
  const { MAL_IDLERI } = await S("icerik/mallar.ts");
  const { MESLEK_IDLERI } = await S("icerik/meslekler.ts");
  const { HIZMET_TARIFLERI } = await S("yerlesim/hizmet-tarif.ts");
  const { TARIFLER } = await S("icerik/tarifler.ts");

  // Anı türleri diziye (`iliski.an.push([tur, …])`) yazılır; görüş dökümünde `gorus.ani.<tur>` olur.
  for (const sf of program.getSourceFiles()) if (sf.fileName.startsWith(SRC)) gez(sf, (n) => {
    if (!ts.isCallExpression(n) || !/\.an\.push$/.test(n.expression.getText()) || !n.arguments[0] || !ts.isArrayLiteralExpression(n.arguments[0])) return;
    for (const v of c.coz(n.arguments[0].elements[0]).degerler) if (!v.includes("*") && !bulunan.has("gorus.ani." + v)) bulunan.set("gorus.ani." + v, [{ yer: yer(sf, n, SUNUCU), p: null }]);
  });
  acik.delete("gorus.ani.*");
  for (const [k, l] of acik) rapor("TURETILEMEDI", `${k} (${l[0].yer}): değişkenin değerleri bilinmiyor; türü birleşim yap ya da HARIC'e nedeniyle ekle`);

  // Örnek değer: kimlik beklenen parametreye tanınan bir kimlik verilir; değerleri bilinen parametrede hepsi denenir.
  const ornek = {
    mal: "bugday", meslek: "demirci", makam: "vali:konya", kisi: { id: "o1", ad: "Ayşe" }, sayi: 3, hal: 1, secim: "zanaat", huy: "mert", nam: "mertlik", beceri: "soz", ozellik: "guc",
    hizmet: HIZMET_TARIFLERI[0].id, gerekce: "ihmal", hakem: "divan", neden: "olum", sart: "ittifak", karar: "red", kademe: "uyari", lakap: 1, tesis: "imaret", dert: "kitlik", senlik: "hidrellez", mekan: "carsi", gundem: "gecim", bitis: 5, ay: 5,
    sebep: "gorus.ani.laf", urun: "kaftan_kadife", dugum: "demirci.aletcilik", asama: "kademe", rozet: "mudavim", kalite: "iyi", kim: { id: "o1", ad: "Ayşe" }, yeni: "memnun", onceki: "sinirli",
  };
  const ORNEK_OZEL = { "olay.ucgen.casusBitti": { neden: "sure" } };
  // Kayıt yazılırken sonradan eklenen parametre (devir.ts: varis, miras belli olunca konur).
  const SONRADAN = { "kronik.devir": ["varis"] };
  let genel = 0;
  const bicimsiz = (m) => m.includes("onl.") || m.includes("undefined") || m.includes("[object") || /%[1-9](?!\d)/.test(m);
  for (const [k, yerler] of [...bulunan].sort((a, b) => a[0].localeCompare(b[0]))) {
    // hal.neden ve donus.* ekranlarda doğrudan "onl." + k ile yazılır; öbürleri ozetYaz / kayitMetni'nden geçer.
    const dogrudan = /^(hal\.neden|donus\.(baslik|hal|secenek|barinma|otomatik|toparlanma))\./.test(k);
    const kayit = k.startsWith("kayit.");
    const yazdir = (p, l) => dogrudan ? t(l)("onl." + k) : kayit ? I.kayitMetni({ n: 1, ay: 1, tur: "x", kim: "o1", m: { k, p } }, t(l), (x) => x) : I.ozetYaz({ k, p }, t(l), l);
    let bitti = false;
    for (const e of yerler) {
      if (bitti) break;
      const taban = {};
      for (const [ad, v] of e.p ?? []) taban[ad] = ORNEK_OZEL[k]?.[ad] ?? v?.find((x) => x !== "") ?? ornek[ad] ?? "x";
      const denemeler = [taban];
      for (const [ad, v] of e.p ?? []) for (const x of v ?? []) if (x !== "" && x !== taban[ad]) denemeler.push({ ...taban, [ad]: x === "true" ? true : x === "false" ? false : x });
      dongu: for (const p of denemeler) for (const l of LANGS) {
        const m = yazdir(p, l);
        if (m === "onl." + k || m === t(l)("onl.olay.bilinmeyen") || (kayit && m === t(l)("onl.sy.kayitGenel"))) {
          genel++; bitti = true; rapor(kayit ? "KAYIT-YOK" : "OLAY-YOK", `${k} (${e.yer}) → ${dogrudan ? "ham anahtar" : "genel cümle"}`); break dongu;
        }
        if (!dogrudan && e.p && bicimsiz(m)) { bitti = true; rapor("PARAM", `${k} (${e.yer}, ${l}) → "${m.slice(0, 110)}" ${JSON.stringify(p)}`); break dongu; }
      }
      if (!bitti && !dogrudan && !kayit && e.p && !e.p.acik) {
        const eksik = I.paramSirasi(k, taban).filter((ad, i) => !e.p.has(ad) && !SONRADAN[k]?.includes(ad) && (I.sablon ?? (() => ""))(k, taban, t("tr")).includes("%" + (i + 1)));
        if (eksik.length) rapor("PARAM", `${k} (${e.yer}) istemcinin beklediği parametre sunucuda yok: ${eksik.join(", ")}`);
      }
    }
  }

  // Kimlikler: her dilde kendi adı.
  const kimlik = (onek, l, tur) => { for (const id of l) for (const d of LANGS) if (!D[d][onek + id]) { rapor(tur, `${onek}${id} (${d})`); break; } };
  kimlik("onl.mal.", MAL_IDLERI, "MAL-YOK");
  kimlik("onl.mes.", MESLEK_IDLERI, "MESLEK-YOK");
  // Tarif adı yoksa ekran çıktı malının adını yazar (tarif-ui.tsx tarifAdi); aynı malı veren iki adsız tarif ayırt edilemez.
  const adsiz = new Map();
  for (const [id, x] of Object.entries(TARIFLER)) if (LANGS.some((l) => !D[l]["onl.tarif." + id])) (adsiz.get(x.cikti[0]) ?? adsiz.set(x.cikti[0], []).get(x.cikti[0])).push(id);
  for (const [mal, l] of adsiz) if (l.length > 1) rapor("TARIF-BELIRSIZ", `${l.join(", ")} hepsi "${mal}" adıyla görünür; onl.tarif.<id> ekle`);

  // Hata kodları: istemcinin ortak çözümü her ekranda kendi metnini vermeli (uygulamayı güncelle / bir aksilik oldu değil).
  const HATA_HARIC = require("./online-hata-haric.cjs");
  for (const kod of Object.keys(HATA_DURUMU)) {
    if (HATA_HARIC[kod]) continue;
    const a = I.ekHataMi(kod) ? I.ekHataAnahtari(kod) : I.hataAnahtari(kod);
    const b = I.hataAnahtari(kod);
    const taninir = I.bilinenHata(kod);
    if (!taninir) rapor("HATA-TANINMAZ", `${kod}: istemci tanımıyor, oyuncu "gecersiz_istek" görür`);
    for (const x of new Set([a, b])) if (x === "onl.h.genel" || LANGS.some((l) => !D[l][x])) { rapor("HATA-YOK", `${kod} → ${x}`); break; }
  }
  if (yaz) yaz(`(bilgi) sunucu anahtarı: ${bulunan.size} · genel cümleye/ham anahtara düşen: ${genel} · hata kodu: ${Object.keys(HATA_DURUMU).length} · tarif: ${Object.keys(TARIFLER).length}`);
  return { sorunlar, bulunan, program, c, S, I, D };
}

module.exports = { denetle, kaynakDegerleri, ROOT, SUNUCU, SRC, LANGS };
if (require.main === module) {
  denetle().then(({ sorunlar }) => {
    for (const s of sorunlar) console.log(s);
    console.log(sorunlar.length ? `\nSONUÇ: ${sorunlar.length} sorun` : "\nSONUÇ: TEMİZ (0 sorun)");
    process.exit(sorunlar.length ? 1 : 0);
  }, (e) => { console.error(e); process.exit(2); });
}
