// i18n anahtarı çözücüsü: bir ifadenin üretebileceği BÜTÜN dizgileri TypeScript denetleyicisiyle bulur.
// Üçlü ifade, `??`/`||`, şablon ve toplama (önek + değişken) açılır; değişkenin değerleri birleşim türünden
// (ör. "sat" | "al"), sabit tablodan ya da `const` başlangıcından türetilir. Türetilemeyen parça "*" olur ve `tam` false döner.
const ts = require("typescript");
const path = require("path");
const fs = require("fs");

/** tsconfig'i okuyup verilen dosyalarla program kurar. */
function programKur(kok, dosyalar) {
  const cfg = ts.readConfigFile(path.join(kok, "tsconfig.json"), ts.sys.readFile);
  const p = ts.parseJsonConfigFileContent(cfg.config, ts.sys, kok);
  return ts.createProgram(dosyalar ?? p.fileNames, { ...p.options, noEmit: true, skipLibCheck: true, incremental: false });
}

const SINIR = 4000;
const carp = (a, b) => {
  const s = new Set();
  for (const x of a.degerler) for (const y of b.degerler) { s.add(x + y); if (s.size > SINIR) return { degerler: new Set(["*"]), tam: false }; }
  return { degerler: s, tam: a.tam && b.tam };
};
const birlestir = (...l) => ({ degerler: new Set(l.flatMap((x) => [...x.degerler])), tam: l.every((x) => x.tam) });
const tek = (v) => ({ degerler: new Set([v]), tam: true });
const YILDIZ = () => ({ degerler: new Set(["*"]), tam: false });

/**
 * `kaynakli`: değer türden çıkmazsa programdaki atamalara bakılır — fonksiyon parametresi için bütün çağrılar, nesne alanı
 * için o alanı dolduran bütün nesne yazımları. Hepsi çözülürse kesin sayılır.
 */
function cozucu(program, { kaynakli = false, dosya = () => true } = {}) {
  const d = program.getTypeChecker();
  let dizin = null;
  function dizinKur() {
    dizin = { cagri: new Map(), alan: new Map() };
    const koy = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
    for (const sf of program.getSourceFiles()) {
      if (sf.isDeclarationFile || sf.fileName.includes("node_modules") || !dosya(sf.fileName)) continue;
      gez(sf, (n) => {
        if (ts.isCallExpression(n)) {
          const b = d.getResolvedSignature(n)?.declaration;
          if (b) koy(dizin.cagri, b, n);
        } else if (ts.isObjectLiteralExpression(n)) {
          const ct = d.getContextualType(n);
          if (!ct) return;
          for (const p of n.properties) {
            if (!ts.isPropertyAssignment(p) && !ts.isShorthandPropertyAssignment(p)) continue;
            for (const x of ct.isUnion() ? ct.types : [ct]) for (const b of x.getProperty(p.name.text ?? "")?.declarations ?? []) koy(dizin.alan, b, ts.isPropertyAssignment(p) ? p.initializer : p.name);
          }
        }
      });
    }
    return dizin;
  }
  const yolda = new Set(), bellek = new Map();
  function kaynaktan(n, derinlik) {
    const sembol = ts.isShorthandPropertyAssignment(n.parent) && n.parent.name === n ? d.getShorthandAssignmentValueSymbol(n.parent) : d.getSymbolAtLocation(n);
    const b = sembol?.declarations?.[0];
    if (!b || yolda.has(b)) return null;
    if (bellek.has(b)) return bellek.get(b);
    dizin ??= dizinKur();
    let l = null;
    if (ts.isParameter(b)) { const i = b.parent.parameters.indexOf(b); l = (dizin.cagri.get(b.parent) ?? []).map((c) => c.arguments[i]).filter(Boolean); if (b.initializer) l.push(b.initializer); }
    else if (ts.isPropertySignature(b) || ts.isPropertyDeclaration(b)) l = dizin.alan.get(b) ?? [];
    if (!l?.length || l.length > 400) { bellek.set(b, null); return null; }
    yolda.add(b);
    let r = { degerler: new Set(), tam: true };
    // Bir kaynak çözülemezse sonuç zaten bilinmezdir: erken çık (dallanma patlamasın).
    for (const x of l) { const y = coz(x, derinlik + 1); if (!y.tam) { r = null; break; } r = birlestir(r, y); }
    yolda.delete(b);
    bellek.set(b, r);
    return r;
  }
  function turden(tur) {
    if (!tur) return null;
    const t2 = d.getBaseConstraintOfType(tur) ?? tur;
    const l = t2.isUnion() ? t2.types : [t2];
    const s = new Set();
    for (const x of l) {
      if (x.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Never | ts.TypeFlags.Void)) continue;
      if (x.isStringLiteral() || x.isNumberLiteral()) s.add(String(x.value));
      else if (x.flags & ts.TypeFlags.BooleanLiteral) s.add(d.typeToString(x));
      else return null;
    }
    return s.size ? { degerler: s, tam: true } : null;
  }
  const soy = (n) => { while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isSatisfiesExpression?.(n) || ts.isTypeAssertionExpression?.(n))) n = n.expression; return n; };
  function coz(ham, derinlik = 0) {
    const n = soy(ham);
    if (!n || derinlik > 12) return YILDIZ();
    if (ts.isStringLiteralLike(n) || ts.isNumericLiteral(n)) return tek(n.text);
    if (ts.isConditionalExpression(n)) return birlestir(coz(n.whenTrue, derinlik + 1), coz(n.whenFalse, derinlik + 1));
    if (ts.isTemplateExpression(n)) {
      let r = tek(n.head.text);
      for (const p of n.templateSpans) r = carp(carp(r, coz(p.expression, derinlik + 1)), tek(p.literal.text));
      return r;
    }
    if (ts.isBinaryExpression(n)) {
      const o = n.operatorToken.kind;
      if (o === ts.SyntaxKind.PlusToken) return carp(coz(n.left, derinlik + 1), coz(n.right, derinlik + 1));
      if (o === ts.SyntaxKind.QuestionQuestionToken || o === ts.SyntaxKind.BarBarToken) return birlestir(coz(n.left, derinlik + 1), coz(n.right, derinlik + 1));
      if (o === ts.SyntaxKind.AmpersandAmpersandToken) return coz(n.right, derinlik + 1);
    }
    // İfade metni `as` ile daraltılmışsa (ör. x as Kademe) daraltılmış tür kullanılır.
    const t1 = turden(d.getTypeAtLocation(ham)) ?? turden(d.getTypeAtLocation(n));
    if (t1) return t1;
    if (ts.isIdentifier(n)) {
      let s = d.getSymbolAtLocation(n);
      if (s && s.flags & ts.SymbolFlags.Alias) s = d.getAliasedSymbol(s);
      const b = s?.valueDeclaration;
      if (b && ts.isVariableDeclaration(b) && b.initializer && (ts.getCombinedNodeFlags(b) & ts.NodeFlags.Const)) return coz(b.initializer, derinlik + 1);
      // Dizi üstünde map/forEach/for-of değişkeni: kaynak dizinin öğe türü zaten yukarıda denendi; dizi sabitse öğeleri okunur.
      if (b && ts.isParameter(b)) { const o = diziKaynagi(b); if (o) return o; }
    }
    if (kaynakli && (ts.isIdentifier(n) || ts.isPropertyAccessExpression(n))) { const r = kaynaktan(ts.isIdentifier(n) ? n : n.name, derinlik); if (r) return r; }
    // Sabit tabloya erişim: TABLO[x] ya da TABLO[x] ?? "..." → tablodaki bütün dizgi değerleri.
    if (ts.isElementAccessExpression(n)) {
      const tablo = sabitNesne(n.expression);
      if (tablo) { const l = tablo.map((v) => coz(v, derinlik + 1)); if (l.length) return birlestir(...l); }
    }
    return YILDIZ();
  }
  function sabitIfade(n) {
    n = soy(n);
    if (!n) return null;
    if (ts.isObjectLiteralExpression(n) || ts.isArrayLiteralExpression(n)) return n;
    if (!ts.isIdentifier(n)) return null;
    let s = d.getSymbolAtLocation(n);
    if (s && s.flags & ts.SymbolFlags.Alias) s = d.getAliasedSymbol(s);
    const b = s?.valueDeclaration;
    return b && ts.isVariableDeclaration(b) && b.initializer ? sabitIfade(b.initializer) : null;
  }
  function sabitNesne(n) {
    const o = sabitIfade(n);
    if (!o) return null;
    if (ts.isArrayLiteralExpression(o)) return o.elements.every((e) => !ts.isSpreadElement(e)) ? [...o.elements] : null;
    const v = [];
    for (const p of o.properties) { if (!ts.isPropertyAssignment(p)) return null; v.push(p.initializer); }
    return v;
  }
  function diziKaynagi(param) {
    const f = param.parent, c = f?.parent;
    if (!c || !ts.isCallExpression(c) || !ts.isPropertyAccessExpression(c.expression) || f.parameters[0] !== param) return null;
    const kaynak = soy(c.expression.expression);
    const l = sabitNesne(kaynak);
    if (l && l.length && l.every((e) => ts.isStringLiteralLike(soy(e)))) return { degerler: new Set(l.map((e) => soy(e).text)), tam: true };
    return null;
  }
  return { coz, d, ts };
}

/** Dosyadaki her düğümü gezer. */
function gez(sf, f) { const g = (n) => { f(n); ts.forEachChild(n, g); }; g(sf); }
const yer = (sf, n, kok) => `${path.relative(kok, sf.fileName)}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`;

module.exports = { ts, programKur, cozucu, gez, yer, fs };
