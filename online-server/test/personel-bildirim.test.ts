// Bağımsız test Y4: çalışan teklifi emanetle güvenceli; ödenemeyen ay önce uyarı, sonra fesih; iki taraf haber alır.
import test from "node:test";
import assert from "node:assert/strict";
import { isletmeKur, maasOde, maasYuku, panel, personel, type Baglam, type Isletme, type Kisi } from "../src/mulk/isletme.ts";
import { girisIsle, mulkDefteri } from "../src/mulk/tapu.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const SAHIP: Kisi = { h: "h1", o: "o1", ad: "Ayşe" };
const ISCI: Kisi = { h: "h2", o: "o2", ad: "Veli" };
const b = (x: Kisi): Baglam => ({ ...x, mk: {}, tv: 0 });
const olaylar = (is: Isletme) => is.cik.k.filter((x) => x.t === "personelOlay").map((x) => `${x.y.kime}:${x.y.k}`);
const teklifim = (is: Isletme, o: string) => (panel(is, o, 10, 1) as { teklifim?: unknown }).teklifim;
const odenen = (is: Isletme) => is.cik.k.filter((x) => x.t === "cuzdana").reduce((t, x) => t + x.a, 0);

function iseAlinmis(emanet = 10): Isletme {
  const is = isletmeKur("develi.dukkan.1", "develi", "dukkan", 1, SAHIP, 1, 10);
  is.emanet = 10;
  assert.ok(personel(is, b(SAHIP), { islem: "teklif", rol: "garson", maas: 10 }, { oyuncu: { ...ISCI, mk: {} } }, 10, 1, "t1").ok);
  assert.ok(personel(is, b(ISCI), { islem: "kabul" }, {}, 10, 1, "k1").ok);
  is.emanet = emanet;
  return is;
}

test("Y4: teklif için emanette bir aylık ücret şart; kabulde yeniden denetlenir; iki tarafa bildirim", () => {
  const is = isletmeKur("develi.dukkan.1", "develi", "dukkan", 1, SAHIP, 1, 10);
  const teklif = (n: string) => personel(is, b(SAHIP), { islem: "teklif", rol: "garson", maas: 10 }, { oyuncu: { ...ISCI, mk: {} } }, 10, 1, n);
  is.emanet = 9;
  assert.deepEqual(teklif("t1"), { ok: false, hata: "emanet_yetersiz" });
  is.emanet = 10;
  assert.ok(teklif("t2").ok);
  assert.deepEqual(teklifim(is, "o2"), { rol: "garson", maas: 10, kalanAy: 2, emanetVar: true, sicil: 0 });
  assert.equal(teklifim(is, "o3"), undefined, "üçüncü kişi görmez");
  is.emanet = 0;
  assert.deepEqual(personel(is, b(ISCI), { islem: "kabul" }, {}, 10, 1, "k1"), { ok: false, hata: "isveren_emaneti_bos" });
  is.emanet = 10;
  assert.ok(personel(is, b(ISCI), { islem: "kabul" }, {}, 10, 1, "k2").ok);
  assert.deepEqual(olaylar(is), ["o2:olay.is.teklif", "o1:olay.is.kabul"]);
});

test("Y4: ödenemeyen ilk ay uyarı ve borç, doldurulursa ikisi birden ödenir", () => {
  const is = iseAlinmis(4);
  assert.equal(maasOde(is, 11, 1), 0, "ilk ay bozulmaz");
  assert.equal(is.pr[0]!.gm, 11);
  assert.equal(is.emanet, 4);
  assert.equal(maasYuku(is), 20, "borç yüke eklenir, emanetten çekilemez");
  assert.deepEqual(olaylar(is).slice(2), ["o2:olay.is.gecikti", "o1:olay.is.gecikti.isveren"]);
  is.emanet = 25;
  assert.equal(maasOde(is, 12, 1), 0);
  assert.equal(odenen(is), 20);
  assert.equal(is.emanet, 5);
  assert.equal(is.pr[0]!.od, 2);
  assert.equal(is.pr[0]!.gm, undefined);
});

test("Y4: üst üste ikinci ödenemeyen ayda emanette kalan çalışana gider, sözleşme biter, iki taraf haber alır", () => {
  const is = iseAlinmis(4);
  maasOde(is, 11, 1);
  assert.equal(maasOde(is, 12, 1), 1);
  assert.equal(is.pr[0]!.d, "bozuldu");
  assert.equal(is.sicil, 1);
  assert.equal(odenen(is) + is.emanet, 4, "akçe korunur");
  assert.equal(is.emanet, 0);
  assert.deepEqual(olaylar(is).slice(4), ["o2:olay.is.fesih", "o1:olay.is.fesih.isveren"]);
});

test("Y4: bildirim yerleşimde ilgilisine özel olaya döner; bilinmeyen anahtar yok sayılır; ikinci teslim yazmaz", () => {
  const k = testKasabasi("develi", 10);
  oyuncuEkle(k, 2, 10 - 240);
  const md = mulkDefteri(k);
  const kayit = { i: "x1", t: "personelOlay", h: "develi", a: 0, y: { isletme: "develi.dukkan.1", k: "olay.is.teklif", kime: "o2", p: { ad: "Dükkân", maas: 10 } }, b: 0, d: 0, s: 0 };
  assert.equal(girisIsle(k, kayit, 1).durum, "kabul");
  girisIsle(k, kayit, 1);
  girisIsle(k, { ...kayit, i: "x2", y: { ...kayit.y, k: "olay.sahte" } }, 1);
  girisIsle(k, { ...kayit, i: "x3", y: { ...kayit.y, kime: "o77" } }, 1);
  assert.equal(md.ob?.length, 1);
  assert.deepEqual([md.ob![0]!.g, md.ob![0]!.h, md.ob![0]!.k, md.ob![0]!.p?.maas], ["o2", "o2", "olay.is.teklif", 10]);
});
