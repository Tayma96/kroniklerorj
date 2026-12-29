// Yaşayan karar sahneleri denetimi: sözlükteki her ikilem motorda var mı, şık sayısı ve kesedeki etkisi gösterilen eyleme uyuyor mu, her yüzün noktası ve maskesi var mı.
// Kullanım: node scripts/_smoke/yasayan-check.cjs → "YAŞAYAN SAHNELER: TEMİZ"
const fs = require("fs"), path = require("path"), os = require("os");
const mobile = path.join(__dirname, "..", ".."), esbuild = require(require.resolve("esbuild", { paths: [mobile] }));
const V = `const f=function(){return v};const v=new Proxy(f,{getPrototypeOf:()=>v,get:(t,k)=>k==='__esModule'?true:k===Symbol.toPrimitive?()=>'':k==='default'?v:k==='then'?undefined:v,apply:()=>v,construct:()=>v});module.exports=v;`;
const giris = path.join(os.tmpdir(), `yasayan-${process.pid}.ts`), paket = giris.replace(/ts$/, "cjs"), hata = [];
fs.writeFileSync(giris, ["lib/events", "lib/canli/yasayan/sozluk", "lib/canli/yasayan/kisi-ciz", "lib/canli/yasayan/kapi-ciz", "lib/canli/yasayan/kese-ciz"].map((x, i) => `export * as m${i} from ${JSON.stringify(path.join(mobile, x))};`).join("\n"));
(async () => {
  await esbuild.build({ entryPoints: [giris], bundle: true, platform: "node", format: "cjs", outfile: paket, logLevel: "error", jsx: "transform", loader: { ".webp": "empty", ".png": "empty", ".jpg": "empty", ".m4a": "empty", ".mp3": "empty", ".mp4": "empty", ".ttf": "empty" }, plugins: [{ name: "vekil", setup(b) {
    b.onResolve({ filter: /async-storage$/ }, () => ({ path: path.join(__dirname, "as-stub.cjs") })); b.onResolve({ filter: /^(react-native|expo|@expo|@shopify|@react)/ }, () => ({ path: "v", namespace: "v" })); b.onLoad({ filter: /.*/, namespace: "v" }, () => ({ contents: V })); } }] });
  const { m0: ev, m1: s, m2: kisi, m3: kapi, m4: kese } = require(paket); fs.unlinkSync(giris); fs.unlinkSync(paket);
  const hepsi = [...ev.DILEMMAS, ...(ev.FESTIVALS || []).flatMap((f) => f.cards || f.dilemmas || f.kartlar || [])], bul = (id) => hepsi.find((d) => d.id === id);
  const kaynak = fs.readFileSync(path.join(mobile, "lib/events.ts"), "utf8"); let ikilem = 0;
  for (const [id, sonuc] of [...Object.entries(s.KAPI_IKILEM).map(([k, v]) => [k, v[3]]), ...Object.entries(s.KESE_IKILEM).map(([k, v]) => [k, v.sonuc])]) {
    const d = bul(id); if (!d) { if (!kaynak.includes(`id: "${id}"`)) hata.push(`${id}: motorda böyle bir ikilem yok`); else ikilem++; continue; } ikilem++;
    if (d.choices.length !== sonuc.length) hata.push(`${id}: ${d.choices.length} şık var, sözlükte ${sonuc.length}`);
    d.choices.forEach((c, i) => { const p = c.delta?.money || 0, e = sonuc[i];
      if (["ver"].includes(e) && p > 0 || ["al"].includes(e) && p <= 0 || e === "reddet" && p !== 0 || e === "cebe" && p <= 0) hata.push(`${id}/${i}: ${e} gösteriliyor, kesede ${p}`);
      if (e !== "ver" && e !== "buyur" && p < 0 && id !== "mulk_kiraci_dert" /* kira silinir, kese el değiştirmez */) hata.push(`${id}/${i}: para gidiyor, sahnede ${e}`); });
  }
  for (const e of new Set([...Object.values(s.KAPI_IKILEM).flatMap((v) => v[3])])) if (!kapi.KV[e]) hata.push("kapıda süresi olmayan eylem: " + e);
  for (const e of new Set(Object.values(s.KESE_IKILEM).flatMap((v) => v.sonuc))) if (!kese.KSV[e]) hata.push("kesede süresi olmayan eylem: " + e);
  let yuz = 0; for (const cins of ["erkek", "kadın"]) for (const yas of [15, 25, 45, 70]) for (let i = 0; i < 60; i++) { const y = kisi.kisiYuzu({ yas, cins, seed: "t" + i }); if (!y || y.h[0] < 0 || y.n.length !== 39) hata.push(`yüz eksik: ${cins} ${yas} t${i}`); else yuz++; }
  for (const id in s.KAPI_IKILEM) if (!s.canliSahne({ tur: "ay", olay: id, id, siklar: [] })) hata.push(id + ": sahne kurulamadı");
  if (kisi.kisiYuzu({ yas: 8, cins: "erkek", seed: "x" })) hata.push("çocukta sahne eski hâliyle kalmalı");
  console.log(`${hepsi.length} ikilemden ${ikilem} tanesi, ${s.KAPI_TEKLIF.length} teklif türü yaşayan sahnede (kapı ${Object.keys(s.KAPI_IKILEM).length}, kese ${Object.keys(s.KESE_IKILEM).length}); ${yuz} yüz sınandı`);
  if (hata.length) { console.log("YAŞAYAN SAHNELER: " + hata.length + " HATA\n" + hata.join("\n")); process.exit(1); } console.log("YAŞAYAN SAHNELER: TEMİZ");
})();
