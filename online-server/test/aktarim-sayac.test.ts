// Bağımsız test Y1: aynı iki kişi arasında pazar, hizmet, raf ve ısmarlamayla aylık akçe aktarımı sınırlı.
import test from "node:test";
import assert from "node:assert/strict";
import { AKTARIM_SERBEST, AKTARIM_TOPLAM, aktarimGorunumu, aktarimSapmasi, toplamSerbestKalan } from "../src/yerlesim/aktarim-sayac.ts";
import { ismarla, ismarlamaCevap, ismarlamaDonumu, ismarlamaSicili } from "../src/yerlesim/ismarlama.ts";
import { devirKabul, devirPompa, devirTeklif, edin } from "../src/mulk/tapu.ts";
import { AY_MS, DUNYA_BASLANGICI_MS } from "../src/saat.ts";
import { kaliteliEkle, type Kalite } from "../src/yerlesim/kalite.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { adilBirim, ekonomiAl, ilanAc, ilanGorunumu, ilanIsle, pompaGorunumu } from "../src/yerlesim/pazar-tahta.ts";
import { HEDIYE_ALMA_AYLIK, HEDIYE_VERME_AYLIK, teklifCevap, teklifOlustur } from "../src/yerlesim/teklif.ts";
import { hizmetHazirla, hizmetIlanAc, hizmetIlanIsle } from "../src/yerlesim/hizmet-pazari.ts";
import type { MalId } from "../src/icerik/mallar.ts";
import type { Karakter, Kasaba } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function kur(n = 2): { k: Kasaba; o: Karakter[] } {
  const k = testKasabasi("develi", 200);
  const o = Array.from({ length: n }, (_, i) => {
    const c = oyuncuEkle(k, i + 1, k.ay - 20 * 12);
    c.e = 9000 + i;
    c.pa = 5000;
    return c;
  });
  return { k, o };
}

const mal = (c: Karakter, m: MalId, q: Kalite, n: number) => kaliteliEkle(c, m, [[q, n]]);

function sat(k: Kasaba, satici: Karakter, alici: Karakter, m: MalId, q: Kalite, fiyat: number, adet = 1) {
  const i = ilanAc(k, satici, { tur: "sat", mal: m, adet, fiyat, kalite: q }, k.ay);
  assert.ok(i.ok, JSON.stringify(i));
  const r = ilanIsle(k, alici, satici, i.deger.ilan.i, adet, undefined, k.ay);
  if (!r.ok) {
    i.deger.ilan.d = "geri";
    kaliteliEkle(satici, m, i.deger.ilan.p ?? []);
  }
  return r;
}

test("Y1: tek zinciri ay boyunca dolaştırmak serbest pay + armağan tavanından çok akçe taşıyamaz", () => {
  const { k, o: [a, b] } = kur();
  mal(b!, "zincir", 0, 1);
  const adil = adilBirim("zincir", 0);
  let red = 0;
  for (let i = 0; i < 40; i++) {
    if (!sat(k, b!, a!, "zincir", 0, Math.ceil(adil * 3)).ok) red++;
    if ((a!.ev?.zincir ?? 0) > 0 && !sat(k, a!, b!, "zincir", 0, Math.floor(adil * 0.5)).ok) red++;
  }
  assert.ok(red > 0, "sınır dolunca reddedilir");
  assert.ok(b!.pa - 5000 <= AKTARIM_SERBEST + HEDIYE_ALMA_AYLIK, `aktarılan ${b!.pa - 5000}`);
  assert.ok((a!.hv?.[1] ?? 0) <= HEDIYE_VERME_AYLIK);
  // Yeni ay: sayaç sıfırdan.
  k.ay += 1;
  assert.equal(aktarimSapmasi(a!, b!, k.ay), 0);
});

test("Y1: mal elde kalarak üç kat fiyat da aynı sayaca takılır; farklı mallar ayrı pay açmaz", () => {
  const { k, o: [a, b] } = kur();
  for (const m of ["zincir", "alet", "nal", "bicak"] as MalId[]) mal(b!, m, 0, 20);
  for (const m of ["zincir", "alet", "nal", "bicak"] as MalId[]) for (let i = 0; i < 10; i++) sat(k, b!, a!, m, 0, Math.floor(adilBirim(m, 0) * 3));
  const deger = (["zincir", "alet", "nal", "bicak"] as MalId[]).reduce((t, m) => t + (a!.ev?.[m] ?? 0) * adilBirim(m, 0), 0);
  assert.ok(5000 - a!.pa - deger <= AKTARIM_SERBEST + HEDIYE_VERME_AYLIK + 1, `fazladan ${5000 - a!.pa - deger}`);
});

test("Y1: aynı ay alıcısına geri satılan malda yalnız adil fiyat serbest", () => {
  const { k, o: [a, b] } = kur();
  mal(b!, "alet", 0, 2);
  const adil = adilBirim("alet", 0);
  assert.ok(sat(k, b!, a!, "alet", 0, adil).ok);
  const i = ilanAc(k, a!, { tur: "sat", mal: "alet", adet: 1, fiyat: adil + 5 }, k.ay);
  assert.ok(i.ok);
  const g = ilanGorunumu(i.deger.ilan, b!.o, k.ay, { kar: b!, hesap: () => a!.h });
  assert.deepEqual(g.kisi, { serbest: AKTARIM_SERBEST, kalan: AKTARIM_SERBEST, geriSatis: true });
  const r = ilanIsle(k, b!, a!, i.deger.ilan.i, 1, undefined, k.ay);
  assert.ok(r.ok);
  assert.equal(r.deger.sonuc.pompa.hediye, 5);
  assert.equal(r.deger.sonuc.pompa.geriSatis, true);
});

test("Y1: farklı müşterilere yüksek kaliteli malı adilin üstünde satan usta etkilenmez", () => {
  const { k, o } = kur(7);
  const usta = o[0]!;
  mal(usta, "bicak", 3, 6);
  const f = Math.floor(adilBirim("bicak", 3) * 1.8);
  for (const m of o.slice(1)) {
    const r = sat(k, usta, m, "bicak", 3, f);
    assert.ok(r.ok, JSON.stringify(r));
    assert.equal(r.deger.sonuc.pompa.hediye, 0);
  }
  assert.equal(usta.ha, undefined, "armağan tavanına bir şey yazılmadı");
});

test("Y1: pazar, hizmet ve ısmarlama aynı sayacı okur; önizleme küme bilgisi vermez", () => {
  const { k, o: [a, b] } = kur();
  mal(b!, "alet", 0, 5);
  const adil = adilBirim("alet", 0);
  assert.ok(sat(k, b!, a!, "alet", 0, adil + 40).ok);
  assert.equal(aktarimGorunumu(a!, b!.h, k.ay).kalan, AKTARIM_SERBEST - 40);
  assert.equal(aktarimGorunumu(b!, a!.h, k.ay).kalan, AKTARIM_SERBEST - 40, "iki tarafta aynı");
  // Hizmet.
  const ek = ekonomiAl(k);
  b!.ms = { a: "sifaci", y: "", s: { sifaci: { a: "sifaci", kd: 0, hz: 0, cy: 0, sv: { "sifaci.sargiMerhem": 2 } } } } as unknown as Karakter["ms"];
  mal(b!, "sifaliOt", 0, 5);
  b!.tk = 12;
  a!.hl = [30, 50, 50, k.ay];
  const h = hizmetHazirla(ek, b!, "yaraBak", 1, k.ay);
  assert.ok(h.ok, JSON.stringify(h));
  const ilan = hizmetIlanAc(ek, b!, `h${h.deger.stok.i}`, 1, h.deger.stok ? 12 : 0, k.ay);
  assert.ok(ilan.ok, JSON.stringify(ilan));
  assert.ok(hizmetIlanIsle(ek, a!, b!, `hi${ilan.deger.i}`, 1, k.ay).ok);
  const kalan = aktarimGorunumu(a!, b!.h, k.ay).kalan;
  assert.ok(kalan < AKTARIM_SERBEST - 40, `hizmet sapması yazıldı (${kalan})`);
  // Ismarlama: bekleyen ısmarlamanın sapması da sayılır.
  delete b!.ms;
  assert.ok(meslekSec(b!, "demirci", k.ay).ok);
  const x = ismarla(k, a!, b!, { mal: "alet", adet: 1, sure: 2, ucret: adil + 40 }, k.ay);
  assert.ok(x.ok, JSON.stringify(x));
  assert.ok(!("ayniKume" in pompaGorunumu(x.deger.pompa)));
  assert.deepEqual(ismarla(k, a!, b!, { mal: "alet", adet: 2, sure: 2, ucret: adil * 2 + 60 }, k.ay), { ok: false, hata: "pompa_siniri" });
  assert.ok(ismarlamaCevap(k, b!, a!, `i${x.deger.ismarlama.i}`, "kabul", undefined, k.ay).ok);
  assert.ok(ismarlamaCevap(k, b!, a!, `i${x.deger.ismarlama.i}`, "teslim", undefined, k.ay).ok);
  assert.equal(aktarimGorunumu(a!, b!.h, k.ay).kalan, 0);
  // Armağan tavanı da aynı tavanı paylaşır.
  const t = teklifOlustur(k, a!, b!, { tur: "hediye", tutar: 40 }, k.ay);
  if (t.ok) assert.equal(teklifCevap(k, b!, `t${t.deger.teklif.i}`, "kabul", {}, k.ay).ok, false);
});

const kabulEt = (k: Kasaba, usta: Karakter, m: Karakter, g: Record<string, unknown>) => {
  const x = ismarla(k, m, usta, g, k.ay);
  assert.ok(x.ok, JSON.stringify(x));
  const id = `i${x.deger.ismarlama.i}`;
  const c = ismarlamaCevap(k, usta, m, id, "kabul", undefined, k.ay);
  return { id, c, ism: x.deger.ismarlama };
};

test("O2: kabul edilen ısmarlamanın farkı hemen sayaca yazılır; müşterinin sonraki alımı ustanın teslimini engelleyemez", () => {
  const { k, o: [m, u] } = kur();
  assert.ok(meslekSec(u!, "demirci", k.ay).ok);
  mal(u!, "alet", 0, 10);
  const adil = adilBirim("alet", 0);
  const { id, c } = kabulEt(k, u!, m!, { mal: "alet", adet: 1, sure: 1, ucret: adil + 60 });
  assert.ok(c.ok);
  assert.equal(aktarimGorunumu(m!, u!.h, k.ay).kalan, 0, "pazar, raf ve hizmet aynı sayacı görür");
  const once = u!.pa;
  let ek = 0;
  for (let i = 0; i < 6; i++) if (sat(k, u!, m!, "alet", 0, Math.floor(adil * 3)).ok) ek += Math.floor(adil * 3) - adil;
  assert.ok(ek <= HEDIYE_ALMA_AYLIK, `ek fark ${ek}`);
  const t = ismarlamaCevap(k, u!, m!, id, "teslim", undefined, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  assert.ok(u!.pa - once > 0);
  assert.deepEqual(ismarlamaSicili(u!), { teslim: 1, gecikme: 0, guven: 100 });
});

test("O2: istenenden iyi kalite teslimi reddedilmez; müşteriye yalnız aylık paya sığan kalite geçer", () => {
  const { k, o: [m, u] } = kur();
  assert.ok(meslekSec(u!, "demirci", k.ay).ok);
  mal(u!, "nal", 3, 20);
  const ucret = Math.round(adilBirim("nal", 0) * 20);
  const { id, c } = kabulEt(k, u!, m!, { mal: "nal", adet: 20, sure: 2, ucret });
  assert.ok(c.ok);
  const t = ismarlamaCevap(k, u!, m!, id, "teslim", undefined, k.ay);
  assert.ok(t.ok, JSON.stringify(t));
  const gecen = t.deger.teslim!.kalite;
  assert.ok(gecen < 3 && t.deger.teslim!.verilen === 3);
  assert.ok(adilBirim("nal", gecen as 0) * 20 - ucret <= AKTARIM_SERBEST, "20 nalda fark aylık payı aşmaz");
  assert.ok(aktarimSapmasi(u!, m!, k.ay) <= AKTARIM_SERBEST);
  assert.equal(m!.ev!.nal, 20, "adet eksilmez");
  // Küçük iş: tek nalın farkı paya sığar, iyi mal olduğu gibi geçer.
  mal(u!, "nal", 3, 1);
  const y = kabulEt(k, u!, m!, { mal: "nal", adet: 1, sure: 2, ucret: Math.round(adilBirim("nal", 0)) });
  const t2 = ismarlamaCevap(k, u!, m!, y.id, "teslim", undefined, k.ay);
  assert.ok(t2.ok, JSON.stringify(t2));
  if (adilBirim("nal", 3) - adilBirim("nal", 0) <= AKTARIM_SERBEST - aktarimSapmasi(u!, m!, k.ay)) assert.equal(t2.deger.teslim!.kalite, 3);
});

test("O2: pay doluysa kabul `ismarlama_sinir` döner ve sicile yazılmaz; eski kayıtta da sınırdan kalan gecikme sayılmaz", () => {
  const { k, o: [m, u] } = kur();
  assert.ok(meslekSec(u!, "demirci", k.ay).ok);
  mal(u!, "alet", 0, 10);
  const adil = adilBirim("alet", 0);
  const x = ismarla(k, m!, u!, { mal: "alet", adet: 1, sure: 1, ucret: adil + 60 }, k.ay);
  assert.ok(x.ok);
  for (let i = 0; i < 8; i++) sat(k, u!, m!, "alet", 0, Math.floor(adil * 3));
  const id = `i${x.deger.ismarlama.i}`;
  assert.deepEqual(ismarlamaCevap(k, u!, m!, id, "kabul", undefined, k.ay), { ok: false, hata: "ismarlama_sinir" });
  // Eski kayıt: kabul edilmiş ama fark yazılmamış.
  x.deger.ismarlama.d = "surer";
  assert.deepEqual(ismarlamaCevap(k, u!, m!, id, "teslim", undefined, k.ay), { ok: false, hata: "ismarlama_sinir" });
  const pa = m!.pa;
  ismarlamaDonumu(k, k.ay + 1);
  assert.equal(x.deger.ismarlama.d, "dustu");
  assert.equal(m!.pa, pa + adil + 60, "emanet müşteriye döndü");
  assert.equal(ismarlamaSicili(u!).gecikme, 0);
});

test("Düşük 1: bir kişi bütün oyunculardan ayda en çok AKTARIM_TOPLAM serbest fark toplar, üstü armağan tavanına sayılır", () => {
  const { k, o } = kur(13);
  const ana = o[0]!;
  mal(ana, "zincir", 0, 60);
  const adil = adilBirim("zincir", 0);
  let kazanc = 0;
  for (const yan of o.slice(1)) for (let i = 0; i < 4; i++) {
    const r = sat(k, ana, yan, "zincir", 0, adil + 30);
    if (r.ok) kazanc += 30;
  }
  assert.ok(kazanc <= AKTARIM_TOPLAM + HEDIYE_ALMA_AYLIK, `12 hesaptan ${kazanc}`);
  assert.ok(kazanc >= AKTARIM_TOPLAM);
  assert.equal(toplamSerbestKalan(ana, k.ay), 0);
  k.ay++;
  assert.equal(toplamSerbestKalan(ana, k.ay), AKTARIM_TOPLAM, "yeni ay sıfırdan");
  assert.ok(sat(k, ana, o[1]!, "zincir", 0, adil + 30).ok);
});

test("Kuşku 1: mülk devri aynı kişi sayacını okur ve yazar; tek başına bant içi devir eskisi gibi serbest", () => {
  const AN = DUNYA_BASLANGICI_MS + 200 * AY_MS + 1000;
  const ID = "develi.dukkan.1";
  const dunya = () => {
    const x = kur();
    for (const c of x.o) c.nm = [30, 30, 0, 0];
    assert.ok(edin(x.k, x.o[0]!, { tur: "dukkan" }, AN, "e-0000001").ok);
    const bos = devirPompa(x.k, x.o[0]!, x.o[1]!, ID, 0);
    assert.ok(bos.ok);
    return { ...x, ust: bos.deger.bant.ust };
  };
  const t = dunya();
  const tek = devirPompa(t.k, t.o[0]!, t.o[1]!, ID, t.ust);
  assert.ok(tek.ok);
  assert.equal(tek.deger.hediye, 0);
  assert.ok(devirTeklif(t.k, t.o[0]!, ID, { islem: "teklif", alici: t.o[1]!.o, fiyat: t.ust }, ).ok);
  assert.ok(devirKabul(t.k, t.o[1]!, ID, AN, "dv-0000001").ok);
  assert.equal(aktarimGorunumu(t.o[0]!, t.o[1]!.h, t.k.ay).kalan, 0, "devir payı öteki kanallarda da harcanmış sayılır");
  // Önce pazarda harcanan pay devrin serbest payından düşer.
  const y = dunya();
  mal(y.o[0]!, "alet", 0, 1);
  assert.ok(sat(y.k, y.o[0]!, y.o[1]!, "alet", 0, adilBirim("alet", 0) + 40).ok);
  const sonra = devirPompa(y.k, y.o[0]!, y.o[1]!, ID, y.ust);
  assert.ok(sonra.ok, JSON.stringify(sonra));
  assert.equal(sonra.deger.hediye, 40);
});
