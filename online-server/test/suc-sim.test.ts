// Suç ve asayiş benzetimi (24 ay, çok tohum): (1) gelir: her ay iki gece işi yapan suçlu ile aynı takati bütünüyle dürüst
// işe veren oyuncu — suçlunun cezadan sonraki geliri dürüstünkini belirgin geçmez; altı tipik ağaç yapısı ayrı ayrı;
// (2) çözme oranı: tek başına çalışan bir asayişçi karşısında her yapının dosyaları ne kapalı kutu ne kesin yakalanmadır;
// (3) tek oyunculu kasaba: NPC'lerle bile suç risksiz değildir, asayişçiye de iş düşer; (4) yan hesapla iki rolü birden
// oynamak ne akçe ne ödül kazandırır.
import test from "node:test";
import assert from "node:assert/strict";
import { MALLAR, type MalId } from "../src/icerik/mallar.ts";
import { seviyeVer } from "../src/yerlesim/beceri.ts";
import { BECERILER, NAMLAR, takatTazele } from "../src/yerlesim/karakter.ts";
import { oyuncuSayaci } from "../src/yerlesim/lonca.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { npcyeSat, npcSatisKotasi, satilan } from "../src/yerlesim/pazar.ts";
import { DUGUM_YAPILARI, isler, type Yapi } from "./suc-yardimci.ts";
import { dosyaKimlik, kademeBul, IZLER, IZ_CEVAPLARI, dosyaAcik, type SucDosyasi } from "../src/yerlesim/suc-dosya.ts";
import { sucDonumu } from "../src/yerlesim/suc-hukum.ts";
import { asayisIslem, izBitti, izCozuldu, kurguIzleri } from "../src/yerlesim/suc-iz.ts";
import { failKarari } from "../src/yerlesim/suc-karar.ts";
import { sucIsle } from "../src/yerlesim/suc.ts";
import { temelIsOnizleme, temelIsYap } from "../src/yerlesim/temel-is.ts";
import { gostergeDonumu, toplulukAl } from "../src/yerlesim/topluluk-kayit.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const AY = 24;
const BAS = 30;
/** Zar tohumu yerleşim adından gelir: aynı kasaba, ayrı adlarla ayrı kader. */
const TOHUM = Array.from({ length: 24 }, (_, i) => `kader${i}`);

function yetiskin(k: Kasaba, no: number, beceri = 25): Karakter {
  const c = oyuncuEkle(k, no, k.ay - 20 * 12);
  k.sakin.find((s) => s.o === c.o)!.gi = k.ay - 20;
  c.e = 9000 + no;
  c.pa = 80;
  for (const b of ["gizlilik", "soz", "dovus", "ilim", "zanaat", "ticaret"] as const) c.be[BECERILER.indexOf(b)] = beceri;
  meslekSec(c, "ciftci", k.ay);
  seviyeVer(c, "ciftci.ekinBilgisi", 2);
  return c;
}

/** Kalan takati en kârlı temel işe verir, sonra satılabilen her malı NPC'ye satar. */
function durustAy(k: Kasaba, c: Karakter, ay: number): void {
  const sayac = oyuncuSayaci(k);
  for (let i = 0; i < 20 && c.tk > 0; i++) {
    const en = temelIsOnizleme(c, sayac, ay)
      .map((v) => ({ id: v.is, d: v.ucret && v.ucret.kalan > 0 ? v.ucret.birim : v.acik && v.mal && v.adet > 0 && v.is !== "onarim" ? v.adet * MALLAR[v.mal].taban : 0 }))
      .sort((a, b) => b.d - a.d)[0];
    if (!en || en.d <= 0 || !temelIsYap(c, en.id, sayac, ay).ok) break;
  }
  satHepsini(k, c, ay);
}
function satHepsini(k: Kasaba, c: Karakter, ay: number): void {
  const sayac = oyuncuSayaci(k);
  for (const [mal, n] of Object.entries(c.ev ?? {}) as [MalId, number][]) {
    if (!MALLAR[mal].taban) continue;
    const adet = Math.min(n, npcSatisKotasi(mal, Math.max(0, sayac(MALLAR[mal].meslek) - (c.ms?.a === MALLAR[mal].meslek ? 1 : 0))) - satilan(c, mal, ay));
    if (adet > 0) npcyeSat(c, mal, adet, sayac, ay, (k.st ??= {}));
  }
}

/** Akıllı asayişçi: ayda en çok `takat` harcar; önce çözülmemiş güçlü ize bakar, cevaplar belli olunca kurguyu anlatır. */
export function asayisciAy(k: Kasaba, c: Karakter, ay: number, takat = 4): void {
  const t0 = c.tk;
  for (const d of [...(k.su?.d ?? [])].filter((x) => x.d === "acik").sort((a, b) => b.gd - a.gd)) {
    for (let i = 0; i < 2 && t0 - c.tk < takat; i++) {
      const aday = d.z.flatMap((z, n) => (z && !izBitti(z, n) ? [{ n, d: (z[1] > 0 ? 10 + z[1] : 0) + (n < 4 && !izCozuldu(z) ? 8 : 0) }] : [])).sort((a, b) => b.d - a.d)[0];
      if (!aday || !asayisIslem(k, c, { islem: "izSur", dosya: dosyaKimlik(d.i), iz: [...IZLER, "nam"][aday.n] }, ay).ok) break;
    }
    if (d.d !== "acik" || d.kc !== undefined || t0 - c.tk >= takat) continue;
    const kesin = kurguIzleri(d).filter((iz) => izCozuldu(d.z[IZLER.indexOf(iz)]!)).length;
    if (kesin < kurguIzleri(d).length - 1) continue;
    const kurgu = Object.fromEntries(kurguIzleri(d).map((iz) => [iz, IZ_CEVAPLARI[iz].find((_, n) => !(d.z[IZLER.indexOf(iz)]![2] & (1 << n)))]));
    asayisIslem(k, c, { islem: "kurgu", dosya: dosyaKimlik(d.i), kurgu }, ay);
  }
}

/** Makul suçlu: ısınan dosyada iz kaybettirir, kadı çağırınca yapısının elindeki hamleyi kullanır. */
function suclununKararlari(k: Kasaba, c: Karakter, ay: number, s: Yapi | "dikkatsiz" | undefined): void {
  for (const d of (k.su?.d ?? []).filter((x) => dosyaAcik(x) && x.f.includes(c.o))) {
    const g = (islem: string, ek = {}) => failKarari(k, c, { islem, dosya: dosyaKimlik(d.i), ...ek }, ay);
    if (d.d === "celp") g("siyril");
    else if (s !== "dikkatsiz" && (kademeBul(d.dl) === "sicak" || (kademeBul(d.dl) === "ilik" && d.dl > d.on + 5))) {
      g("gozdagi");
      const n = d.z.map((z, i) => [z?.[1] ?? -1, i] as const).slice(0, 4).sort((a, b) => b[0] - a[0])[0]![1];
      g("izSil", { iz: IZLER[n] });
    }
  }
}

interface Sonuc { gelir: number; is: number; kapanan: number; hukum: number; asayisNam: number; asayisGelir: number; gezgin: number }
function kos(tohum: string, s: { yapi?: Yapi; suclu: boolean; asayisci: number; beceri?: number; ay?: number; dikkatsiz?: boolean; ayniKume?: boolean; asayisciDurust?: boolean }): Sonuc {
  const k = testKasabasi("develi", BAS);
  k.y = tohum;
  const c = yetiskin(k, 1, s.beceri);
  if (s.yapi) c.sg = { m: [], d: [...DUGUM_YAPILARI[s.yapi].d] };
  const polis = Array.from({ length: s.asayisci }, (_, i) => yetiskin(k, 2 + i));
  if (s.ayniKume) for (const x of [c, ...polis]) x.kk = ["iz-1"];
  const dolandi = polis.length > 0 && s.asayisciDurust;
  const pa0 = c.pa;
  let is = 0;
  let hukum = 0;
  let kapanan = 0;
  let gezgin = 0;
  const benim = new Set<SucDosyasi>();
  for (let ay = BAS + 1; ay <= BAS + (s.ay ?? AY); ay++) {
    k.ay = ay;
    gostergeDonumu(toplulukAl(k), ay);
    for (const o of sucDonumu(k, ay)) if (o.w === c.o && o.k.startsWith("olay.suc.hukum")) hukum++;
    gezgin += (k.su?.d ?? []).filter((d) => d.np && d.ka === ay).length;
    takatTazele(c, ay);
    if (s.suclu) {
      suclununKararlari(k, c, ay, s.dikkatsiz ? "dikkatsiz" : s.yapi);
      const yuruyen = (k.su?.d ?? []).filter((d) => dosyaAcik(d) && d.f.includes(c.o)).length;
      for (const g of yuruyen < 3 ? isler(s.yapi) : []) if (sucIsle(k, c, g, ay).ok) is++;
      for (const d of k.su?.d ?? []) if (d.f.includes(c.o)) benim.add(d);
    }
    durustAy(k, c, ay);
    for (const p of polis) {
      takatTazele(p, ay);
      asayisciAy(k, p, ay);
      if (dolandi) durustAy(k, p, ay);
    }
  }
  for (const d of benim) if (!dosyaAcik(d)) kapanan++;
  const p = polis[0];
  return { gelir: c.pa - pa0, is, kapanan, hukum, asayisNam: p ? p.nm[NAMLAR.indexOf("mertlik")]! : 0, asayisGelir: p ? p.pa - 80 : 0, gezgin };
}

const ortalama = (x: Parameters<typeof kos>[1]): Sonuc & { oran: number } => {
  const l = TOHUM.map((t) => kos(t, x));
  const o = (a: keyof Sonuc) => l.reduce((t, y) => t + y[a], 0) / l.length;
  const kapanan = o("kapanan");
  return { gelir: o("gelir") / AY, is: o("is"), kapanan, hukum: o("hukum"), asayisNam: o("asayisNam"), asayisGelir: o("asayisGelir") / AY, gezgin: o("gezgin"), oran: kapanan ? o("hukum") / kapanan : 0 };
};
const durust = ortalama({ suclu: false, asayisci: 1, asayisciDurust: true });
const yaz = (ad: string, x: Sonuc & { oran: number }) =>
  console.log(`${ad.padEnd(26)} gelir/ay ${x.gelir.toFixed(1)} (dürüstün ${(x.gelir / durust.gelir).toFixed(2)} katı), iş ${x.is.toFixed(1)}, çözme ${x.oran.toFixed(2)}`);

/** [PARAMETRE] Cezadan sonra suçlunun geliri dürüst oyuncununkinin en çok bu katı (asayişçi yokken / varken). */
const GELIR_NPC = 1.3;
const GELIR_ASAYIS = 0.95;

test("24 ay gelir: suçlu dürüst oyuncuyu belirgin geçmez; asayişçi varken geride kalır (bütün yapılar)", () => {
  yaz("dürüst", durust);
  assert.ok(durust.gelir > 5);
  for (const yapi of [undefined, ...(Object.keys(DUGUM_YAPILARI) as Yapi[])]) {
    const ek = yapi ? { yapi } : {};
    const npc = ortalama({ suclu: true, asayisci: 0, ...ek });
    const as = ortalama({ suclu: true, asayisci: 1, ...ek });
    yaz(`${yapi ?? "ağaçsız"} / NPC`, npc);
    yaz(`${yapi ?? "ağaçsız"} / asayişçi`, as);
    assert.ok(npc.gelir <= durust.gelir * GELIR_NPC, `${yapi}: asayişçisiz kasabada bile çok kazandırıyor`);
    assert.ok(npc.gelir >= durust.gelir * 0.8, `${yapi}: hiç denenmeyecek kadar kötü`);
    assert.ok(as.gelir <= durust.gelir * GELIR_ASAYIS, `${yapi}: asayişçi varken kazandırıyor`);
    assert.ok(as.oran >= 0.35 && as.oran <= 0.95, `${yapi}: çözme oranı ${as.oran}`);
    assert.ok(npc.oran < as.oran, `${yapi}: asayişçinin emeği fark etmiyor`);
  }
});

test("tek oyunculu kasaba: iz temizlemeyen suçlu NPC'lere yakalanır, asayişçiye gezgin hırsız düşer", () => {
  const x = ortalama({ suclu: true, asayisci: 0, dikkatsiz: true });
  yaz("dikkatsiz / NPC", x);
  assert.ok(x.oran >= 0.3 && x.oran <= 0.85);
  assert.ok(durust.gezgin >= 1.5 && durust.gezgin <= 6, `24 ayda ${durust.gezgin} gezgin işi`);
  assert.ok(durust.asayisNam > 0, "suçlu oyuncu yokken de asayiş işi var");
});

test("yan hesapla iki rol: akçe kazandırmaz; küme tanınınca ödül de yok", () => {
  const tek = ortalama({ suclu: true, asayisci: 1, asayisciDurust: true });
  const kume = ortalama({ suclu: true, asayisci: 1, asayisciDurust: true, ayniKume: true });
  console.log(`iki rol geliri ${(tek.gelir + tek.asayisGelir).toFixed(1)}, iki dürüst hesap ${(durust.gelir + durust.asayisGelir).toFixed(1)}; nam ${tek.asayisNam.toFixed(1)} / aynı kümede ${kume.asayisNam.toFixed(1)}`);
  assert.ok(tek.gelir + tek.asayisGelir < durust.gelir + durust.asayisGelir);
  assert.ok(kume.asayisNam < tek.asayisNam);
});
