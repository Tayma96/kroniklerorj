// Çevrimiçi pakete tek oyunculunun metinleri (olaylar, ikilemler, destan; ~8 MB kaynak) girmesin.
// Sözlük dosyaları ortak kalır ve bölünmez: bu babel eklentisi, çevrimiçi kodun kullanmadığı anahtarları yayın paketinden
// düşürür. Hangi anahtarların kullanıldığı koddan okunur: tam yazılmış anahtar, önek ("x." + ad) ve şablon (`x.${ad}.y`).
// Şüphede kalan anahtar tutulur. Geliştirme sunucusunda (dev) budama yoktur. Denetim: scripts/_smoke/yayin-check.cjs
// Tek oyunculuda budama gerekmez: çevrimiçi metinler ayrı dosyadadır ve hiç alınmaz (lib/i18n-sayfa-online.tek.ts).
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const { KOK, oyun } = require('./secici.cjs');
const { graf } = require('./graf.cjs');

const SOZLUK = /^lib\/(i18n\.tsx|i18n-[\w-]+\.ts|story-arc-locales\.ts|i18n-sayfa\/(?!online)[\w-]+\.ts)$/;
const sozlukMu = g => SOZLUK.test(g) && !/i18n-sayfa-online/.test(g);
const kacis = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ANAHTAR = /^[\w-]+(\.[\w-]+)+$/;

let bellek;
/** Çevrimiçi kodun kullanabileceği anahtarlar: { tam: Set, on: string[], desen: RegExp[] } */
function kullanilan() {
  if (bellek) return bellek;
  const tam = new Set(), on = new Set(), desen = new Set();
  const topla = s => {
    for (const m of s.matchAll(/(["'])([\w-]+(?:\.[\w-]*)+)\1(\s*\+)?/g)) {
      if (m[2].endsWith('.') || m[3]) on.add(m[2]); else tam.add(m[2]);
    }
    for (const m of s.matchAll(/`([\w-]*\.?[\w.-]*(?:\$\{[^`]*?\}[\w.-]*)*)`/g)) {
      if (!m[1].includes('${')) { if (ANAHTAR.test(m[1])) tam.add(m[1]); continue; }
      const p = m[1].split(/\$\{[^`]*?\}/);
      if (p[0].includes('.')) desen.add('^' + p.map(kacis).join('.+') + '$');
    }
  };
  for (const g of graf('cevrimici').kod) {
    if (!/\.tsx?$/.test(g)) continue;
    const s = fs.readFileSync(path.join(KOK, g), 'utf8');
    if (!sozlukMu(g)) topla(s);
    // Sözlük dosyasının kendi işlevleri (lakap, çekim, sayı): yalnız t(...) çağrıları ve önekler.
    else if (g === 'lib/i18n.tsx') topla(s.slice(s.indexOf('const DICT_CACHE')));
  }
  return bellek = { tam, on: [...on], desen: [...desen].map(x => new RegExp(x)) };
}
function kalirMi(k) {
  const { tam, on, desen } = kullanilan();
  if (tam.has(k) || on.some(x => k.startsWith(x)) || desen.some(x => x.test(k))) return true;
  // `anahtar + ".f"` gibi sonekler: kökü kullanılan anahtar da kalır.
  for (let i = k.lastIndexOf('.'); i > 0; i = k.lastIndexOf('.', i - 1)) if (tam.has(k.slice(0, i))) return true;
  return false;
}

/** Metro önbellek anahtarı: kullanılan anahtar kümesi değişince sözlükler yeniden çevrilir. */
function parmakIzi(o = oyun()) {
  if (o === 'tek') return 'tek';
  const { tam, on, desen } = kullanilan();
  return createHash('sha256').update(JSON.stringify([[...tam].sort(), on.sort(), desen.map(String).sort()])).update(fs.readFileSync(__filename)).digest('hex').slice(0, 16);
}

module.exports = function metinBudama({ types: t }) {
  const metinMi = d => t.isStringLiteral(d) || t.isTemplateLiteral(d) || (t.isArrayExpression(d) && d.elements.length > 0 && d.elements.every(x => t.isStringLiteral(x) || t.isTemplateLiteral(x)));
  return {
    name: 'metin-budama',
    visitor: {
      Program(yol, durum) {
        const g = path.relative(KOK, durum.filename ?? '').replace(/\\/g, '/');
        if (!sozlukMu(g)) return;
        yol.traverse({ ObjectExpression(y) {
          y.node.properties = y.node.properties.filter(p => !(t.isObjectProperty(p) && t.isStringLiteral(p.key) && ANAHTAR.test(p.key.value) && metinMi(p.value) && !kalirMi(p.key.value)));
        } });
      },
    },
  };
};
Object.assign(module.exports, { parmakIzi, kullanilan, kalirMi, sozlukMu });
