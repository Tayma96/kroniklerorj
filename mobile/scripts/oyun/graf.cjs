// Bir oyunun paketine giren kaynak dosyalar: rotalardan başlayıp içe aktarmaları izler (Metro'nun gördüğü yolla aynı:
// kapalı rotalar yok, x.<oyun>.ts seçilir). Metin budaması ve yayin-check'in sızıntı denetimi kullanır.
const fs = require('node:fs'), path = require('node:path');
const { KOK, rotaKapaliMi, dosyaSec } = require('./secici.cjs');

const yuru = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(g => g.isDirectory() ? yuru(path.join(d, g.name)) : [path.join(d, g.name)]);
const rotalar = o => yuru(path.join(KOK, 'app')).filter(f => /\.tsx?$/.test(f) && !rotaKapaliMi(path.relative(path.join(KOK, 'app'), f), o));

const ICE = /(?:^|[\s;}])(?:import|export)\s+(?!type\b)(?:[^"'`;]*?\sfrom\s*)?["']([^"']+)["']|(?:require|import)\(\s*["']([^"']+)["']\s*\)/g;
function coz(kimden, istek, o) {
  const t = path.resolve(path.dirname(kimden), istek);
  for (const a of [t, `${t}.ts`, `${t}.tsx`, path.join(t, 'index.ts'), path.join(t, 'index.tsx')]) if (fs.existsSync(a) && fs.statSync(a).isFile()) return dosyaSec(a, o);
  throw new Error(`${path.relative(KOK, kimden)}: "${istek}" bulunamadı`);
}

/** { kod: göreli yollar, varlik: göreli yollar, paket: npm paketleri } */
function graf(o, girisler = rotalar(o)) {
  const kod = new Set(), varlik = new Set(), paket = new Set(), sira = [...girisler];
  while (sira.length) {
    const f = sira.pop(), g = path.relative(KOK, f).replace(/\\/g, '/');
    if (!/\.(tsx?|json)$/.test(f)) { varlik.add(g); continue; }
    if (kod.has(g)) continue;
    kod.add(g);
    if (f.endsWith('.json')) continue;
    const s = fs.readFileSync(f, 'utf8').replace(/(^|\s)\/\/.*$/gm, '$1');
    for (const m of s.matchAll(ICE)) { const i = m[1] || m[2]; if (i.startsWith('.')) sira.push(coz(f, i, o)); else paket.add(i); }
  }
  return { kod: [...kod].sort(), varlik: [...varlik].sort(), paket: [...paket].sort() };
}
module.exports = { graf, rotalar };
