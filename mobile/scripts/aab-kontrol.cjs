// AAB denetimi (yayın iş akışı): Play'in geri çevireceği şeyi yüklemeden önce yakalar.
// 1) 64 bit yerel kitaplıklar 16 KB bellek sayfasına hizalı mı  2) istenmeyen izin var mı  3) indirme boyutu ne kadar.
// Kullanım: node scripts/aab-kontrol.cjs <dosya.aab>
const fs = require("node:fs"), zlib = require("node:zlib");
const SAYFA = 16384, MB = 1048576;
const TABAN_SINIR = 200 * MB; // Play'in temel modül indirme sınırı
const UYARI = 150 * MB;

// Küçük ZIP okuyucu: merkezi dizini gezer (yeni bağımlılık yok).
function zipOku(b) {
  let son = b.length - 22;
  while (son >= 0 && b.readUInt32LE(son) !== 0x06054b50) son--;
  if (son < 0) throw new Error("ZIP sonu bulunamadı");
  const adet = b.readUInt16LE(son + 10), liste = [];
  let p = b.readUInt32LE(son + 16);
  for (let i = 0; i < adet; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("ZIP dizini bozuk");
    const adUz = b.readUInt16LE(p + 28), ekUz = b.readUInt16LE(p + 30), yorumUz = b.readUInt16LE(p + 32), yer = b.readUInt32LE(p + 42);
    const g = { ad: b.toString("utf8", p + 46, p + 46 + adUz), yontem: b.readUInt16LE(p + 10), sikisik: b.readUInt32LE(p + 20) };
    g.oku = () => {
      const bas = yer + 30 + b.readUInt16LE(yer + 26) + b.readUInt16LE(yer + 28), ham = b.subarray(bas, bas + g.sikisik);
      return g.yontem === 0 ? ham : zlib.inflateRawSync(ham);
    };
    liste.push(g);
    p += 46 + adUz + ekUz + yorumUz;
  }
  return liste;
}

// ELF64: yüklenen (PT_LOAD) parçaların en küçük hizası.
function elfHizasi(b) {
  if (b.length < 64 || b.readUInt32BE(0) !== 0x7f454c46 || b[4] !== 2) throw new Error("ELF64 değil");
  const tablo = Number(b.readBigUInt64LE(32)), boy = b.readUInt16LE(54), adet = b.readUInt16LE(56);
  let enKucuk = Infinity;
  for (let i = 0; i < adet; i++) {
    const p = tablo + i * boy;
    if (b.readUInt32LE(p) === 1) enKucuk = Math.min(enKucuk, Number(b.readBigUInt64LE(p + 48)));
  }
  return enKucuk;
}

function denetle(buf, cevrimici) {
  const girdiler = zipOku(buf), hatalar = [], uyarilar = [];
  const kitaplik = girdiler.filter((g) => /^[^/]+\/lib\/(arm64-v8a|x86_64)\/.+\.so$/.test(g.ad));
  if (!kitaplik.some((g) => g.ad.includes("/arm64-v8a/"))) hatalar.push("arm64-v8a kitaplığı yok (Play 64 bit ister).");
  for (const g of kitaplik) {
    const h = elfHizasi(g.oku());
    if (!(h >= SAYFA)) hatalar.push(`${g.ad}: hiza ${h} bayt, 16 KB (${SAYFA}) olmalı; Play bu paketi geri çevirir.`);
  }
  const bildirim = girdiler.find((g) => g.ad === "base/manifest/AndroidManifest.xml");
  if (!bildirim) hatalar.push("Android bildirimi bulunamadı.");
  else {
    const metin = bildirim.oku().toString("latin1");
    const yasak = ["CAMERA", "SYSTEM_ALERT_WINDOW", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", ...(cevrimici ? [] : ["RECORD_AUDIO", "INTERNET", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "BLUETOOTH"])];
    for (const y of yasak) if (metin.includes(`android.permission.${y}`)) hatalar.push(`İstenmeyen izin: ${y}`);
  }
  // Paket adı bildirimdedir (protobuf): yanlış oyunun AAB'si yanlış sayfaya yüklenmesin.
  const paket = cevrimici ? "com.kronikler.online" : "com.kronikler.app";
  if (bildirim && !bildirim.oku().toString("latin1").includes(paket)) hatalar.push(`Paket adı ${paket} değil: yanlış oyun derlenmiş.`);
  // Tek telefona inen yaklaşık boyut: ortak dosyalar + arm64 kitaplıkları (sıkışık).
  const inen = girdiler.filter((g) => !/\/lib\//.test(g.ad) || g.ad.includes("/lib/arm64-v8a/")).filter((g) => !g.ad.startsWith("BUNDLE-METADATA/")).reduce((t, g) => t + g.sikisik, 0);
  if (inen > TABAN_SINIR) hatalar.push(`Yaklaşık indirme ${(inen / MB).toFixed(1)} MB; Play sınırı ${TABAN_SINIR / MB} MB.`);
  else if (inen > UYARI) uyarilar.push(`Yaklaşık indirme ${(inen / MB).toFixed(1)} MB; sınıra (${TABAN_SINIR / MB} MB) yaklaşıyor.`);
  return { hatalar, uyarilar, inen, kitaplik: kitaplik.length };
}

module.exports = { zipOku, elfHizasi, denetle };
if (require.main === module) {
  const dosya = process.argv[2];
  if (!dosya || !fs.existsSync(dosya)) { console.log("::error::AAB bulunamadı: " + (dosya || "(yol verilmedi)")); process.exit(1); }
  const s = denetle(fs.readFileSync(dosya), require("./oyun/secici.cjs").oyun() === "cevrimici");
  for (const u of s.uyarilar) console.log(`::warning::${u}`);
  for (const h of s.hatalar) console.log(`::error::${h}`);
  console.log(`AAB ${(fs.statSync(dosya).size / MB).toFixed(1)} MB; bir telefona inen yaklaşık ${(s.inen / MB).toFixed(1)} MB; denetlenen 64 bit kitaplık: ${s.kitaplik}.`);
  process.exit(s.hatalar.length ? 1 : 0);
}
