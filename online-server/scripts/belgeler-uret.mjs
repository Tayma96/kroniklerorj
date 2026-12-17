// mobile/store/GIZLILIK.md ve KOSULLAR.md → src/web/belgeler.ts (Worker dosya okuyamaz; metin gömülür).
// Kullanım: node scripts/belgeler-uret.mjs   (test/web.test.ts eşitliği denetler)
import { readFileSync, writeFileSync } from "node:fs";
const kok = new URL("../../mobile/store/", import.meta.url);
const g = readFileSync(new URL("GIZLILIK.md", kok), "utf8");
const k = readFileSync(new URL("KOSULLAR.md", kok), "utf8");
const cikti = `// OTOMATİK ÜRETİLDİ: node scripts/belgeler-uret.mjs (kaynak mobile/store/*.md). Elle düzenleme.\nexport const GIZLILIK_MD = ${JSON.stringify(g)};\nexport const KOSULLAR_MD = ${JSON.stringify(k)};\n`;
writeFileSync(new URL("../src/web/belgeler.ts", import.meta.url), cikti);
console.log("src/web/belgeler.ts yazıldı");
