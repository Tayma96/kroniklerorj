// Bağımsız test Y3: hane bütçesi fiyatı karşılanabilen mallara bölünür, artan öteki mallara, kalanı bir ay sonraya geçer.
import test from "node:test";
import assert from "node:assert/strict";
import type { YerlesimTuru } from "../src/dunya-veri.ts";
import { MALLAR, type MalId } from "../src/icerik/mallar.ts";
import { TARIFLER } from "../src/icerik/tarifler.ts";
import type { MeslekId } from "../src/icerik/meslekler.ts";
import { npcTavani, talepCoz, type Dukkan, type TalepSatiri } from "../src/mulk/hane-butcesi.ts";
import { BAKIM } from "../src/mulk/kurallar.ts";
import { HANE_BUTCESI } from "../src/mulk/tezgah-kurallar.ts";
import { MESLEK_TAKAT_DEGERI } from "../src/yerlesim/temel-is.ts";

const DUKKAN = new Map<string, Dukkan>([["d", { id: "d", itibar: 20, tavan: 60 }]]);
const satir = (mal: MalId, fiyat = MALLAR[mal].taban, adet = 12, dukkan = "d", n = 1): TalepSatiri => ({ id: `${dukkan}#${mal}${n}`, dukkan, mal, q: 0, adet, fiyat });

/** Aynı raf `ay` ay boyunca her ay doldurulur; ayların hasılatları ve aktarılan bütçe. */
function surdur(tur: YerlesimTuru, raf: TalepSatiri[], ay = 18, dukkanlar: ReadonlyMap<string, Dukkan> = DUKKAN) {
  let hb: Partial<Record<MeslekId, number>> = {};
  const aylar: number[] = [];
  const B = HANE_BUTCESI[tur];
  for (let i = 0; i < ay; i++) {
    const r = talepCoz(tur, raf, dukkanlar, () => 1, "butce", hb);
    const m = r.meslekler.find((x) => x.meslek === "demirci")!;
    assert.ok(m.devir <= B, "en çok bir aylık bütçe aktarılır");
    assert.ok(m.harcanan <= m.B + m.gelen);
    aylar.push(r.harcanan);
    hb = { demirci: m.devir };
  }
  assert.ok(aylar.reduce((a, b) => a + b, 0) <= B * ay, "aylar toplamında ΣB aşılmaz");
  return aylar.reduce((a, b) => a + b, 0) / ay;
}

test("Y3: çeşit koyan, tek mal koyandan az kazanmaz (kasaba, köy, şehir; taban ve tavan fiyatıyla)", () => {
  for (const tur of ["koy", "kasaba", "sehir"] as const) {
    for (const f of [(m: MalId) => MALLAR[m].taban, (m: MalId) => npcTavani(m, 0)]) {
      const tek = surdur(tur, [satir("nal", f("nal"))]);
      for (const l of [["nal", "bicak"], ["nal", "bicak", "alet"], ["nal", "kilic"], ["nal", "bicak", "civi", "mizrak", "alet", "kilic"]] as MalId[][]) {
        const cok = surdur(tur, l.map((m) => satir(m, f(m))));
        assert.ok(cok >= tek - 0.5, `${tur} ${l.join("+")}: ${cok.toFixed(1)} < ${tek.toFixed(1)}`);
      }
    }
  }
  assert.ok(surdur("kasaba", [satir("nal"), satir("bicak"), satir("alet")]) >= 23.5, "önce ayda 14 (tavan fiyatıyla 0) akçeydi");
});

test("Y3: bütçe paydan pahalı mal iki ayda bir satılır; stoku biten malın payı ötekine geçer", () => {
  // Kılıç 38 > kasabanın aylık 24 akçesi: tek başına iki ayda bir.
  assert.equal(surdur("kasaba", [satir("kilic")]), 19);
  // Az nal + kılıç: önce kılıç denenir; ne nal tek başına (16) ne kılıç tek başına (19) altında kalır.
  assert.ok(surdur("kasaba", [satir("nal", 8, 2), satir("kilic")]) >= 19);
});

test("Y3: iki aylık bütçeyi aşan mal NPC'ye satılmaz ve nedeni söylenir; ötekilerin bütçesini bölmez", () => {
  const r = talepCoz("koy", [satir("nal", 8), satir("kilic")], DUKKAN, () => 1);
  const kilic = r.satirlar.find((x) => x.mal === "kilic")!;
  assert.deepEqual([kilic.adet, kilic.neden], [0, "pahali"]);
  assert.equal(r.meslekler.find((x) => x.meslek === "demirci")!.malSayisi, 1);
  assert.equal(r.satirlar.find((x) => x.mal === "nal")!.adet, 1);
  // Rafta satılabilir mal yoksa bütçe yanar (aktarılmaz).
  assert.equal(talepCoz("koy", [satir("kilic")], DUKKAN, () => 1).meslekler.find((x) => x.meslek === "demirci")!.devir, 0);
});

test("Y3: iki dükkân arasında pay korunur: eşit raf eşit satar, sıra değişse de sonuç aynı", () => {
  const iki = new Map<string, Dukkan>([["a", { id: "a", itibar: 20, tavan: 60 }], ["b", { id: "b", itibar: 20, tavan: 60 }]]);
  const raf = [satir("nal", 8, 12, "a"), satir("nal", 8, 12, "b"), satir("bicak", 6, 12, "a"), satir("bicak", 6, 12, "b")];
  const r = talepCoz("sehir", raf, iki, () => 1);
  const top = (d: string) => r.satirlar.filter((x) => x.dukkan === d).reduce((t, x) => t + x.hasilat, 0);
  assert.ok(Math.abs(top("a") - top("b")) <= 8, `${top("a")} / ${top("b")}`);
  assert.deepEqual(talepCoz("sehir", [...raf].reverse(), iki, () => 1), r);
});

test("Y3: dükkân, aynı emekle temel işten belirgin iyi (kasaba, kalfa; bakım ve girdi düşülür)", () => {
  // Ayda üç nal ya da bir alet, taban fiyatla: hasılat 24 − bakım − girdi, harcanan takate bölünür.
  for (const id of ["nal", "alet"] as const) {
    const t = TARIFLER[id];
    const [mal, adet] = t.cikti;
    const ay = surdur("kasaba", [satir(mal)]);
    const yapim = ay / (MALLAR[mal].taban * adet);
    const girdi = Object.entries(t.girdi).reduce((s, [m, n]) => s + MALLAR[m as MalId].taban * n, 0) * yapim;
    const takatBasi = (ay - BAKIM.dukkan - girdi) / (yapim * t.takat);
    assert.ok(takatBasi >= MESLEK_TAKAT_DEGERI[1]! * 1.5, `${id}: takat başına ${takatBasi.toFixed(1)}`);
  }
});

test("Y3: alet tarifi emsali kadar kazandırır (takat başına net, demircinin temel tarifleri)", () => {
  const net = (id: keyof typeof TARIFLER) => {
    const t = TARIFLER[id];
    const girdi = Object.entries(t.girdi).reduce((s, [m, n]) => s + MALLAR[m as MalId].taban * (n as number), 0);
    return (MALLAR[t.cikti[0]].taban * t.cikti[1] - girdi) / t.takat;
  };
  const emsal = (["civi", "bicak", "mizrak", "kalkan", "kilic"] as const).map(net);
  const ort = emsal.reduce((a, b) => a + b, 0) / emsal.length;
  for (const id of ["alet", "saban", "orak"] as const) {
    assert.ok(net(id) > Math.min(...emsal), `${id}: ${net(id)}`);
    assert.ok(net(id) >= ort - 0.5, `${id}: ${net(id)} < ${ort.toFixed(1)}`);
  }
});
