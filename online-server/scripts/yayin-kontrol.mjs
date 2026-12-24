// Üretim dağıtımından önceki yerel denetim: herkese açık gizlilik/koşul sayfalarında iletişim adresi boş kalamaz
// (Play ve KVKK/GDPR iletişim yolu ister; boşken sayfada yer tutucu görünür). Ağa çıkmaz, değeri yazdırmaz.
// Kullanım: node scripts/yayin-kontrol.mjs [wrangler.toml]   (npm run deploy öncesinde ve üretim iş akışında kendiliğinden)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @param {string} toml @returns {string[]} */
export function yayinHatalari(toml) {
  const satir = toml.split(/\r?\n/).find((s) => /^\s*ILETISIM_EPOSTA\s*=/.test(s));
  const deger = (satir?.match(/=\s*"([^"]*)"/)?.[1] ?? "").trim();
  if (!deger) return ['ILETISIM_EPOSTA boş: gizlilik ve koşul sayfalarında iletişim adresi görünmez. online-server/wrangler.toml içine herkese açık bir adres yaz.'];
  // src/web/sayfa.ts ile aynı kural: uymayan değer sayfaya basılmaz.
  if (!/^[^\s<>"]+@[^\s<>"]+\.[^\s<>"]+$/.test(deger)) return ["ILETISIM_EPOSTA geçerli bir e-posta adresi değil."];
  return [];
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dosya = process.argv[2] ?? fileURLToPath(new URL("../wrangler.toml", import.meta.url));
  const hatalar = yayinHatalari(readFileSync(dosya, "utf8"));
  for (const h of hatalar) console.log(`::error::${h}`);
  if (hatalar.length) process.exit(1);
  console.log("Yayın denetimi: iletişim adresi tanımlı.");
}
