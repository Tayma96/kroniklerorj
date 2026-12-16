// Kanca partisi 2 denge denetimi düzeltmeleri (madde 1–10). Akçe korunur; her eklenen sınır testle kilitli.
import test from "node:test";
import assert from "node:assert/strict";
import { AY_MS, DUNYA_BASLANGICI_MS } from "../src/saat.ts";
import { ETKILER } from "../src/icerik/agaclar/index.ts";
import { MALLAR, type MalId } from "../src/icerik/mallar.ts";
import { kancaAnahtari } from "../src/icerik/kanca-kayit.ts";
import { seviyeVer } from "../src/yerlesim/beceri.ts";
import { dugumSeviyesi } from "../src/yerlesim/meslek.ts";
import { kaliteliEkle } from "../src/yerlesim/kalite.ts";
import type { Karakter, Kasaba, Olay } from "../src/yerlesim/tipler.ts";
import { edin, mulkDefteri } from "../src/mulk/tapu.ts";
import { tezgahDonumu } from "../src/mulk/tezgah-donum.ts";
import { depoTasi, komisyonGorunumu, konsinyeSatirSiniri, rafIslem } from "../src/mulk/tezgah-uclar.ts";
import { HILELI_TARTI_YAKALANMA_DENETCI, lekeliMi, tartiGorunumu } from "../src/mulk/carsi-hile.ts";
import { adil, npcTavani } from "../src/mulk/hane-butcesi.ts";
import { BAKIM } from "../src/mulk/kurallar.ts";
import { KONSINYE_RAF_YUZDE, KONSINYE_SATISSIZ_AY } from "../src/mulk/tezgah-kurallar.ts";
import { partiToplam } from "../src/mulk/depo.ts";
import { ekonomiAl } from "../src/yerlesim/pazar-tahta.ts";
import { ekonomiDonumu } from "../src/yerlesim/ekonomi-donum.ts";
import { GOREV_REZERV_YUZDE, KASABA_GOREV_ULUFESI, hizmetGorevAcilisi, hizmetGorevTeslim } from "../src/yerlesim/hizmet-gorev.ts";
import { hanedanKasabasi } from "../src/yerlesim/hanedan.ts";
import { toplulukAl } from "../src/yerlesim/topluluk-kayit.ts";
import { ORTAK_DERT_KAMU_YUZDE, ZAHIRE_ALIM_AKCE, dertBasarili, ortakDertDonumu, ortakDertKatki, type OrtakDert } from "../src/yerlesim/ortak-dert.ts";
import { NPC_TALEP_ONCELIK_SAAT, hizmetHazirla, hizmetIlanAc, hizmetIlanIsle, hizmetNpcTalepTeslim, hizmetNpcTalepleri } from "../src/yerlesim/hizmet-pazari.ts";
import { hizmetTarifiBul } from "../src/yerlesim/hizmet-tarif.ts";
import { kronikKalemi } from "../src/yerlesim/kronik.ts";
import { KORU_ARALIK_AY, koruOnDenetim } from "../src/yerlesim/koru.ts";
import { koruUc } from "../src/yerlesim/topluluk-uclar.ts";
import type { YerlesimMotoru } from "../src/yerlesim/motor.ts";
import { zarSirriAyarla } from "../src/yerlesim/zar-sirri.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

const AY = 10;
const AN = DUNYA_BASLANGICI_MS + AY * AY_MS + 1000;

function yetiskin(k: Kasaba, no: number): Karakter {
  const kar = oyuncuEkle(k, no, AY - 240);
  kar.pa = 2000;
  kar.nm = [30, 30, 30, 0];
  kar.tk = 60;
  kar.ta = AY;
  kar.e = 900 + no;
  k.sakin.find((s) => s.o === kar.o)!.e = 900 + no;
  return kar;
}

function ogret(c: Karakter, ...kancalar: string[]): Karakter {
  for (const x of kancalar) {
    const e = ETKILER.find((y) => kancaAnahtari(y.etki) === x);
    if (!e) throw new Error(`ağaçta yok: ${x}`);
    seviyeVer(c, e.dugum, Math.max(e.seviye, dugumSeviyesi(c, e.dugum)));
  }
  return c;
}

function dukkan(yer: string, seviye: number, ...sahipKancalari: string[]) {
  const k = testKasabasi(yer, AY);
  const sahip = ogret(yetiskin(k, 1), ...sahipKancalari);
  sahip.pa = 100000;
  const id = `${yer}.dukkan.1`;
  assert.ok(edin(k, sahip, { tur: "dukkan" }, AN, "e-10000001").ok);
  mulkDefteri(k).cik.k = [];
  const t = mulkDefteri(k).t[id]!;
  t.y = { isletme: id, ts: t.ts, ad: "T", fc: 100, seviye, durum: "acik", kapi: true, kapasite: 1, it: 40, kq: 0, py: [], pn: [], po: [], to: [], as: 1 } as never;
  return { k, sahip, id };
}

// ── 1. Konsinye raf işgali ──

test("1 konsinye: denetim senaryosu dükkânı artık kilitlemiyor (yarı raf, NPC tavanı, sahip iadesi, aç/kapa)", () => {
  const { k, sahip, id } = dukkan("demirhan", 0, "hak:komisyon");
  const md = mulkDefteri(k);
  const ust = Math.floor(MALLAR.ekmek.taban * 2);
  const tavan = npcTavani("ekmek", 0);
  const emanetciler: Karakter[] = [];
  const kondu: boolean[] = [];
  for (let i = 2; i <= 8; i++) {
    const g = yetiskin(k, i);
    kaliteliEkle(g, "ekmek", [[0, 1]]);
    emanetciler.push(g);
    // NPC tavanının üstü reddedilir (hiç satmayacak satır rafı işgal etmez).
    if (i === 2 && ust > tavan) assert.deepEqual(rafIslem(k, g, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: ust }), { ok: false, hata: "fiyat_bant_disi" });
    kondu.push(rafIslem(k, g, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: tavan }).ok);
  }
  const t = md.tz![id]!;
  const sinir = konsinyeSatirSiniri(k, md, id, 0);
  assert.equal(kondu.filter(Boolean).length, sinir, "konsinye satırları sınırda durur");
  // Sahip kendi malını koyabilir (raf işgal edilmedi).
  kaliteliEkle(sahip, "ekmek", [[0, 5]]);
  assert.ok(depoTasi(k, sahip, id, { yon: "koy", mal: "ekmek", adet: 5 }).ok);
  const koy = rafIslem(k, sahip, id, { islem: "koy", mal: "ekmek", adet: 5, fiyat: MALLAR.ekmek.taban });
  assert.ok(koy.ok, JSON.stringify(koy));
  // Raf sahibin satırlarıyla dolunca bile konsinye satırları rafın en çok KONSINYE_RAF_YUZDE'si.
  for (const m of ["un", "corba", "odun", "kereste", "bez"] as MalId[]) {
    kaliteliEkle(sahip, m, [[0, 1]]);
    assert.ok(depoTasi(k, sahip, id, { yon: "koy", mal: m, adet: 1 }).ok);
    if (!rafIslem(k, sahip, id, { islem: "koy", mal: m, adet: 1, fiyat: MALLAR[m].taban }).ok) break;
  }
  assert.ok(t.r.filter((x) => x.ko).length * 100 <= t.r.length * KONSINYE_RAF_YUZDE, `${t.r.filter((x) => x.ko).length}/${t.r.length}`);
  // Sahip konsinye satırını emanetçisine iade eder; yönetici olmayan edemez.
  const ks = t.r.find((x) => x.ko)!;
  const sahibi = emanetciler.find((g) => g.o === ks.ko!.o)!;
  const e0 = sahibi.ev?.ekmek ?? 0;
  assert.deepEqual(rafIslem(k, emanetciler.at(-1)!, id, { islem: "konsinyeIade", satir: ks.n }), { ok: false, hata: "yetki_yok" });
  const iade = rafIslem(k, sahip, id, { islem: "konsinyeIade", satir: ks.n });
  assert.ok(iade.ok, JSON.stringify(iade));
  assert.equal(sahibi.ev?.ekmek ?? 0, e0 + 1, "mal emanetçiye döndü");
  assert.ok(!t.r.includes(ks));
  // Sahip konsinyeyi kapatır: yeni konsinye yok, görünüm söyler; açınca yine olur.
  const kapa = rafIslem(k, sahip, id, { islem: "komisyon", acik: false });
  assert.ok(kapa.ok);
  const gor = komisyonGorunumu(k, md, id, t);
  assert.equal(gor.acik, false);
  assert.equal(gor.kapali, true);
  assert.equal(gor.hak, true);
  assert.equal(gor.satirEnCok, sinir);
  assert.deepEqual(rafIslem(k, sahibi, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: tavan }), { ok: false, hata: "dugum_kapali" });
  assert.ok(rafIslem(k, sahip, id, { islem: "komisyon", acik: true }).ok);
  assert.ok(rafIslem(k, sahibi, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: tavan }).ok);
  assert.deepEqual(rafIslem(k, sahip, id, { islem: "komisyon" }), { ok: false, hata: "gecersiz_istek" });
  assert.deepEqual(rafIslem(k, sahip, id, { islem: "komisyon", acik: "evet" }), { ok: false, hata: "gecersiz_istek" });
});

test("1 konsinye: aynı kümeden (küme izi) çok hesap tek emanetçi sayılır", () => {
  const { k, id } = dukkan("demirhan", 4, "hak:komisyon");
  const a = yetiskin(k, 2);
  const b = yetiskin(k, 3);
  a.kk = ["iz-ortak"];
  b.kk = ["iz-ortak"];
  for (const c of [a, b]) kaliteliEkle(c, "ekmek", [[0, 2]]);
  const f = npcTavani("ekmek", 0);
  assert.ok(rafIslem(k, a, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: f }).ok);
  assert.deepEqual(rafIslem(k, b, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: f }), { ok: false, hata: "teklif_var" });
  // Kümesiz üçüncü kişi koyabilir.
  const c = yetiskin(k, 4);
  kaliteliEkle(c, "ekmek", [[0, 1]]);
  assert.ok(rafIslem(k, c, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: f }).ok);
});

test("1 konsinye: üst üste KONSINYE_SATISSIZ_AY dönüm satmayan satır emanetçisine kendiliğinden döner (eski kayıt, tavan üstü)", () => {
  const { k, id } = dukkan("demirhan", 0, "hak:komisyon");
  const e = yetiskin(k, 2);
  const t = (mulkDefteri(k).tz ??= {})[id] ??= { r: [], n: 0, kk: 0 } as never;
  // Eski (denetim öncesi) kayıt: NPC tavanının üstünde fiyat, küme alanları yok.
  t.r.push({ n: ++t.n, m: "ekmek", q: 0, p: [[0, 3]], f: npcTavani("ekmek", 0) + 5, ko: { o: e.o, ad: e.ad, y: 10 } });
  const e0 = e.ev?.ekmek ?? 0;
  for (let i = 1; i < KONSINYE_SATISSIZ_AY; i++) {
    k.ay = AY + i - 1;
    tezgahDonumu(k, AY + i);
    assert.equal(t.r.filter((x) => x.ko).length, 1, `${i}. dönüm: henüz durur`);
  }
  k.ay = AY + KONSINYE_SATISSIZ_AY - 1;
  tezgahDonumu(k, AY + KONSINYE_SATISSIZ_AY);
  assert.equal(t.r.some((x) => x.ko), false);
  assert.equal((e.ev?.ekmek ?? 0) - e0, 3, "kayıpsız iade");
  assert.deepEqual((t.gs as { konsinyeIade: unknown[] }).konsinyeIade, [{ ad: e.ad, mal: "ekmek", kalite: 0, adet: 3 }]);
});

// ── 9. İflas ──

test("9 konsinye: iflas etmiş dükkân reddeder (isletme_kapali)", () => {
  const { k, id } = dukkan("demirhan", 0, "hak:komisyon");
  const e = yetiskin(k, 2);
  kaliteliEkle(e, "ekmek", [[0, 1]]);
  (mulkDefteri(k).t[id]!.y as { durum: string }).durum = "iflas";
  assert.deepEqual(rafIslem(k, e, id, { islem: "konsinye", mal: "ekmek", adet: 1, fiyat: npcTavani("ekmek", 0) }), { ok: false, hata: "isletme_kapali" });
});

// ── 2. Hileli tartı ──

test("2 hileli tartı: raftan düşmeyen adet en ucuz satırdan; pahalı satır tam düşer; tartı görünümü uygulanan olasılığı verir", () => {
  let bulundu = false;
  for (let ay = AY + 1; ay <= AY + 40 && !bulundu; ay++) {
    const { k, sahip, id } = dukkan("demirhan", 4, "hak:hileliTarti");
    const raf: [MalId, number][] = [["ekmek", 20], ["kereste", 10], ["kumas", 10]];
    for (const [m, n] of raf) {
      kaliteliEkle(sahip, m, [[0, n]]);
      assert.ok(depoTasi(k, sahip, id, { yon: "koy", mal: m, adet: n }).ok);
      assert.ok(rafIslem(k, sahip, id, { islem: "koy", mal: m, adet: n, fiyat: MALLAR[m].taban }).ok);
    }
    k.ay = ay - 1;
    const tarti = rafIslem(k, sahip, id, { islem: "tarti", hile: true });
    assert.ok(tarti.ok, JSON.stringify(tarti));
    const t = mulkDefteri(k).tz![id]!;
    const once = new Map(t.r.map((s) => [s.n, partiToplam(s.p)]));
    tezgahDonumu(k, ay);
    const gs = t.gs as { hileliTarti?: { kazanc: number }; satirlar?: { satir: number; fiyat: number; satilan: number }[] };
    const satan = (gs.satirlar ?? []).filter((x) => x.satilan > 0);
    if (!gs.hileliTarti || gs.hileliTarti.kazanc <= 0 || satan.length < 2) continue;
    bulundu = true;
    const ucuz = Math.min(...satan.map((x) => x.fiyat));
    let kes = 0;
    for (const x of satan) {
      const kalan = partiToplam(t.r.find((s) => s.n === x.satir)?.p ?? []);
      const fark = kalan - (once.get(x.satir)! - x.satilan);
      if (x.fiyat > ucuz && fark > 0) assert.ok(false, `pahalı satır (${x.fiyat}) kopyalandı`);
      kes += fark;
    }
    assert.equal(kes, gs.hileliTarti.kazanc, "kazanç adedi rafta kaldı");
  }
  assert.ok(bulundu, "yakalanmayan, iki satırlı bir hile ayı bulunmalı");
  // Denetçi yaşıyorsa uygulanan olasılık denetçili orandır.
  const { k, id } = dukkan("demirhan", 0, "hak:hileliTarti");
  ogret(yetiskin(k, 5), "hak:lekeliSatici");
  const md = mulkDefteri(k);
  assert.equal(tartiGorunumu(k, md, id, md.tz?.[id] ?? ({ r: [] } as never)).yakalanma.uygulanan, HILELI_TARTI_YAKALANMA_DENETCI);
});

/** [PARAMETRE] Kilit: bütün haklar açıkken en iyi dükkânın sahibine aylık neti (§5.4.1). */
const BILESIK_AYLIK_NET_TAVAN = 90;

test("2 bileşik dükkân sim: bütün haklar açıkken (tartı, konsinye, bakım, satış kalitesi, pazar günü, ozan) aylık net ≤ 90", () => {
  const YER = "demirhan";
  const AYLAR = 12;
  const satirlar: [MalId, number][] = [["arbalet", 1], ["ekmek", 1], ["corba", 1], ["odun", 1], ["kereste", 1], ["bez", 1], ["kumas", 1], ["un", 1]];
  const { k, sahip: s, id } = dukkan(YER, 4, "hak:hileliTarti", "hak:komisyon", "hizmet:yapiOnarimi", "hak:bakimDefteri", "kalite:satis", "hak:pazarGunu");
  const oz = ogret(yetiskin(k, 2), "hak:namYayma", "hak:ovguTaslama");
  const em = yetiskin(k, 3);
  let alim = 0;
  let net = 0;
  let bi = 0;
  for (let ay = AY + 1; ay <= AY + AYLAR; ay++) {
    k.ay = ay - 1;
    const t = mulkDefteri(k).tz?.[id];
    for (const [m, hedef] of satirlar) {
      const sr = t?.r.find((r) => r.m === m && !r.ko);
      const ek = hedef - (sr ? partiToplam(sr.p) : 0);
      if (ek <= 0) continue;
      alim += ek * adil(m, 0);
      kaliteliEkle(s, m, [[0, ek]]);
      assert.ok(depoTasi(k, s, id, { yon: "koy", mal: m, adet: ek }).ok);
      assert.ok(rafIslem(k, s, id, { islem: "koy", mal: m, adet: ek, ...(sr ? {} : { fiyat: MALLAR[m].taban }) }).ok);
    }
    const ks = t?.r.find((r) => r.ko);
    if (!ks || partiToplam(ks.p) < 6) {
      if (ks) rafIslem(k, em, id, { islem: "konsinyeGeri", satir: ks.n });
      kaliteliEkle(em, "tahil", [[0, 6]]);
      rafIslem(k, em, id, { islem: "konsinye", mal: "tahil", adet: 6, fiyat: Math.min(MALLAR.tahil.taban, npcTavani("tahil", 0)) });
    }
    if (!lekeliMi(mulkDefteri(k).tz![id], ay)) rafIslem(k, s, id, { islem: "tarti", hile: true });
    rafIslem(k, oz, id, { islem: "namYay" });
    tezgahDonumu(k, ay);
    const md = mulkDefteri(k);
    for (const e of md.tzb?.[id] ?? []) {
      net += e[1];
      bi += Math.round((BAKIM.dukkan * (e[3] ?? 0)) / 100);
    }
    if (md.tzb) delete md.tzb[id];
  }
  const aylik = Math.round((net + bi - alim) / AYLAR);
  assert.ok(aylik <= BILESIK_AYLIK_NET_TAVAN, `aylık net ${aylik} > ${BILESIK_AYLIK_NET_TAVAN}`);
});

// ── 3. Hazine önceliği ──

test("3 görev rezervi: ekonomi dönümü yalnız iade eder; açılış hazinenin en çok %50'si; zahire önce alınır", () => {
  const k = testKasabasi("develi", AY);
  ogret(yetiskin(k, 1), "hak:zahireAlimi");
  yetiskin(k, 2);
  const hazine = hanedanKasabasi(k);
  hazine.hz = 40;
  const tl = toplulukAl(k);
  const d: OrtakDert = { i: tl.on++, t: "kitlik", ac: AY + 1, bt: AY + 5, es: 80, pu: 0, np: 0, d: "acik", k: [] };
  tl.od.push(d);
  ekonomiDonumu(k, AY + 1);
  assert.equal(hazine.hz, 40, "ekonomi dönümü koltuk açmaz");
  assert.equal((ekonomiAl(k).hg ?? []).length, 0);
  ortakDertDonumu(k, AY + 1);
  assert.equal(d.za, ZAHIRE_ALIM_AKCE, "zahire görevden önce");
  assert.equal(hazine.hz, 40 - ZAHIRE_ALIM_AKCE);
  const once = hazine.hz;
  hizmetGorevAcilisi(k, AY + 1);
  const ayrilan = once - hazine.hz;
  assert.ok(ayrilan <= Math.floor((once * GOREV_REZERV_YUZDE) / 100), `rezerv ${ayrilan}`);
  assert.equal(ayrilan % KASABA_GOREV_ULUFESI, 0);
  // Bol hazinede de yarıdan fazlası ayrılmaz.
  const k2 = testKasabasi("develi", AY);
  hanedanKasabasi(k2).hz = 30;
  hizmetGorevAcilisi(k2, AY + 1);
  assert.ok(30 - hanedanKasabasi(k2).hz <= 15);
});

// ── 4. Ortak dert kamu payı ──

test("4 ortak dert: NPC + hazine katkısı eşiğin en çok %50'si; oyuncu katkısı olmadan başarı yok", () => {
  const k = testKasabasi("develi", AY);
  ogret(yetiskin(k, 1), "hak:ortakDertCagrisi", "hak:zahireAlimi");
  hanedanKasabasi(k).hz = 500;
  const tl = toplulukAl(k);
  const d: OrtakDert = { i: tl.on++, t: "kitlik", ac: AY, bt: AY + 30, es: 60, pu: 0, np: 0, d: "acik", k: [] };
  tl.od.push(d);
  for (let ay = AY + 1; ay <= AY + 20; ay++) ortakDertDonumu(k, ay);
  assert.equal(d.d, "acik");
  assert.ok(d.np + (d.za ?? 0) <= Math.floor((d.es * ORTAK_DERT_KAMU_YUZDE) / 100), `kamu ${d.np}+${d.za}`);
  // Eşik dolmuş görünse de oyuncu katkısı yoksa başarı sayılmaz.
  assert.equal(dertBasarili({ pu: 100, es: 60, k: [] }), false);
  assert.equal(dertBasarili({ pu: 100, es: 60, k: [], ks: { o1: 1 } }), true);
  // Oyuncu katkısıyla eşik dolar ve dert başarılır.
  const c = yetiskin(k, 2);
  c.ta = AY + 20;
  c.ev = { ...(c.ev ?? {}), ekmek: 40 };
  let basardi = false;
  for (let i = 0; i < 3 && !basardi; i++) {
    const r = ortakDertKatki(k, c, { dert: d.i, katki: "erzak", mal: "ekmek", adet: 10 }, AY + 20);
    assert.ok(r.ok, JSON.stringify(r));
    basardi = d.d === "basardi";
  }
  assert.ok(basardi, `puan ${d.pu}/${d.es}`);
});

// ── 5. Onarım havuzu ──

test("5 onarım: deger × adet havuzu araçlar arasında bölünür (her araca ayrı tam değer yok)", () => {
  const k = testKasabasi("develi", 300);
  const usta = oyuncuEkle(k, 1, 300 - 300);
  usta.tk = 60;
  usta.ta = 300;
  usta.e = 901;
  ogret(usta, "hizmet:onarimHizmeti");
  usta.ev = { ...(usta.ev ?? {}), sifaliOt: 40, bez: 40, komur: 40, civi: 40, ot: 40, ekmek: 40, corba: 40, un: 40, kereste: 40 };
  const alici = oyuncuEkle(k, 2, 0);
  alici.pa = 2000;
  alici.e = 902;
  const ek = ekonomiAl(k);
  const h = hizmetHazirla(ek, usta, "onarimHizmeti", 1, 300);
  assert.ok(h.ok, JSON.stringify(h));
  if (!h.ok) return;
  const tarif = hizmetTarifiBul("onarimHizmeti")!;
  const deger = (tarif.etki.find((x) => x.tur === "onarim" && x.alan === "silah") as { deger: number }).deger;
  const il = hizmetIlanAc(ek, usta, `h${h.deger.stok.i}`, 1, tarif.fiyatTaban, 300);
  assert.ok(il.ok);
  if (!il.ok) return;
  // Aynı aileden (silah) iki aşınmış araç: tek hizmet `deger` kadar onarır, ikisine ayrı ayrı değil.
  alici.ev = { ...(alici.ev ?? {}), kilic: 1, mizrak: 1 };
  alici.as = { kilic: 5, mizrak: 5 };
  const r = hizmetIlanIsle(ek, alici, usta, `hi${il.deger.i}`, 1, 300);
  assert.ok(r.ok, JSON.stringify(r));
  if (!r.ok) return;
  assert.deepEqual(r.deger.onarim, { kilic: deger }, "ad sırasıyla ilk araç; havuz bitti");
  assert.equal(alici.as?.mizrak, 5);
});

// ── 6. Talep önceliği süresi ──

test("6 NPC talep önceliği yalnız ilk saatlerde; sonra talep herkese açık", () => {
  const k = testKasabasi("develi", AY);
  const a = yetiskin(k, 1);
  const b = yetiskin(k, 2);
  const ek = ekonomiAl(k);
  const hedef = [...k.dizin.values()][0]!;
  (ek.hn ??= []).push({ i: 77, olay: "x", h: "lohusa", hedef: `n${hedef.i}`, hane: -1, ac: AY, sa: AY + 1, odul: 8, d: "acik", on: a.o } as never);
  const bas = DUNYA_BASLANGICI_MS + AY * AY_MS;
  const erken = bas + 60 * 60 * 1000;
  const gec = bas + NPC_TALEP_ONCELIK_SAAT * 60 * 60 * 1000 + 1;
  assert.deepEqual(hizmetNpcTalepTeslim(ek, k, b, "hn77", AY, erken), { ok: false, hata: "hedef_uygun_degil" });
  // Öncelik bitince başkası da teslim edebilir (burada stoğu yok: öncelik engeli değil stok engeli).
  assert.deepEqual(hizmetNpcTalepTeslim(ek, k, b, "hn77", AY, gec), { ok: false, hata: "stok_yok" });
  assert.equal(hizmetNpcTalepleri(ek, AY, erken)[0]!.oncelik, true);
  assert.equal(hizmetNpcTalepleri(ek, AY, gec)[0]!.oncelik, false);
  assert.equal(hizmetNpcTalepleri(ek, AY, gec)[0]!.oncelikBitis, bas + NPC_TALEP_ONCELIK_SAAT * 60 * 60 * 1000);
});

// ── 7. Kronik namı küme denetimi ──

test("7 kronikNami: aynı kümeden (küme izi) özneye nam yok", () => {
  const k = testKasabasi("develi", AY);
  const ozan = ogret(yetiskin(k, 1), "hak:kasabaKronigi", "hak:kronikNami");
  const b = yetiskin(k, 2);
  ozan.kk = ["iz-1"];
  b.kk = ["iz-1"];
  const nam0 = JSON.stringify(b.nm);
  const olay: Olay = { s: 1, a: AY, t: "sohbet", w: b.o, h: "", g: "", n: 3, k: "olay.test", p: {} };
  const r = kronikKalemi(k, ozan, olay, AY);
  assert.ok(r.ok, JSON.stringify(r));
  if (r.ok) assert.equal((r.deger.yanit.kalem as { nam?: unknown }).nam, undefined);
  assert.equal(JSON.stringify(b.nm), nam0);
});

// ── 8. Sırlı görev zarı ──

test("8 görev kalite zarı sırlı: sır yoksa kaliteli görev hiçbir şey değiştirmeden reddedilir", () => {
  const k = testKasabasi("develi", AY);
  hanedanKasabasi(k).hz = 500;
  hizmetGorevAcilisi(k, AY);
  const c = ogret(yetiskin(k, 1), "hizmet:nobet", "kalite:asayis");
  c.ev = { mizrak: 5 };
  const gorev = ekonomiAl(k).hg!.find((x) => x.tur === "nobet")!;
  const tk0 = c.tk;
  zarSirriAyarla(undefined, false);
  try {
    assert.deepEqual(hizmetGorevTeslim(k, c, `kg${gorev.i}`, AY), { ok: false, hata: "yapilandirma_eksik" });
    assert.equal(c.tk, tk0);
    assert.equal(gorev.d, "acik");
  } finally {
    zarSirriAyarla(undefined, true);
  }
  assert.ok(hizmetGorevTeslim(k, c, `kg${gorev.i}`, AY).ok);
});

// ── 10. Koru ön denetimi ──

test("10 koru: hak ve aralık ön denetimi bütün sakinler yüklenmeden önce; tekrar istek kayıtlı yanıta gider", async () => {
  const k = testKasabasi("develi", AY);
  const c = yetiskin(k, 1);
  assert.deepEqual(koruOnDenetim(k, c, AY), { ok: false, hata: "dugum_kapali" });
  ogret(c, "hak:koruDikimi");
  assert.deepEqual(koruOnDenetim(k, c, AY), { ok: true, deger: null });
  toplulukAl(k).ko = AY;
  assert.deepEqual(koruOnDenetim(k, c, AY + KORU_ARALIK_AY - 1), { ok: false, hata: "aralik_dolu" });
  let yazildi = 0;
  const m = {
    kasaba: k,
    toplulukOku: async (_h: string, oku: (kar: Karakter, ay: number, simdi: number) => unknown) => oku(c, AY + 1, 0),
    toplulukYaz: async () => {
      yazildi++;
      return { ok: true, deger: {} };
    },
  } as unknown as YerlesimMotoru;
  assert.deepEqual(await koruUc(m, "h", { istekNo: "k-00000001" }), { ok: false, hata: "aralik_dolu" });
  assert.equal(yazildi, 0, "sakinler yüklenmedi (yazma kabuğuna girilmedi)");
  c.ist.push(["k-00000002", { koru: {} }] as never);
  assert.ok((await koruUc(m, "h", { istekNo: "k-00000002" })).ok, "tekrar: kabuk kayıtlı yanıtı döndürür");
  assert.equal(yazildi, 1);
});
