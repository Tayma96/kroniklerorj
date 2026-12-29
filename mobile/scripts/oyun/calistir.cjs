// Bir komutu seçilen oyunla koşar (Windows dahil): node scripts/oyun/calistir.cjs <tek|cevrimici> <komut> [değişkenler]
const { spawnSync } = require("node:child_process");
const { OYUNLAR } = require("./secici.cjs");
const [oyun, ...komut] = process.argv.slice(2);
if (!OYUNLAR.includes(oyun) || !komut.length) { console.error(`Kullanım: calistir.cjs <${OYUNLAR.join("|")}> <komut…>`); process.exit(1); }
const s = spawnSync("npx", ["--no-install", ...komut], { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, KRONIKLER_OYUN: oyun } });
process.exit(s.status ?? 1);
