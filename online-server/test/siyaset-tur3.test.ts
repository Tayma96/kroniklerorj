// Bağımsız oyun testi (22 Aralık) siyaset bulguları: gizli darbe defteri (Ö4), devlet vergisi (Ö5), dönem sınırı ve
// makam merdiveni (Ö6), Divan dileği (Ö7), darbe sonucunda kazanan (küçük 7).
import test from "node:test";
import assert from "node:assert/strict";
import { bolgeAyi, bolgeEylem, bolgeGorunumu, bolgeKur, defterTutarli } from "../src/siyaset/bolge.ts";
import { kayitSuz } from "../src/siyaset/gizli-kayit.ts";
import { ata, kimlikGor, koltukBul, oyuncuTutucu } from "../src/siyaset/makam.ts";
import { DARBE, DIVAN_DILEK, SECIM } from "../src/siyaset/sabitler.ts";
import type { BolgeDurumu, SiyasiKimlik } from "../src/siyaset/tipler.ts";

const SIMDI = 1_800_000_000_000;
let sira = 0;
function kimlik(o: string, ek: Partial<SiyasiKimlik> = {}): SiyasiKimlik {
  const yerlesim = ek.yerlesim ?? "develi";
  return { kisi: `${yerlesim}/${o}`, hesap: `hesap-${o}`, ad: o.toUpperCase(), yerlesim, bolge: "demirhan", yas: 30, e: ++sira, olu: false, nam: 200, teveccuh: 5, haklar: ["bolgeMakami"], ...ek };
}
const eylem = (d: BolgeDurumu, k: SiyasiKimlik, g: Record<string, unknown>) => bolgeEylem(d, k, g, SIMDI);
const otur = (d: BolgeDurumu, makam: string, k: SiyasiKimlik) => ata(d, koltukBul(d, makam)!, oyuncuTutucu(k, 30, SIMDI), d.ay, false);
const ilerle = (d: BolgeDurumu, n = 1) => { for (let i = 0; i < n; i++) bolgeAyi(d, d.ay + 1, SIMDI); };

function hazirlik() {
  const d = bolgeKur("demirhan", 0);
  const vali = kimlik("vali");
  const sb = kimlik("sb", { yerlesim: "demirhan" });
  const ahi = kimlik("ahi", { yerlesim: "demirhan" });
  const halk = kimlik("halk");
  otur(d, "vali:demirhan", vali);
  otur(d, "sehirBeyi:demirhan", sb);
  otur(d, "ahiBasi:demirhan", ahi);
  d.kasa += 1000;
  d.giren += 1000;
  return { d, vali, sb, ahi, halk };
}

test("Ö4: gizli hazırlık ilana kadar yabancıya hiçbir yoldan sızmaz; tarafa görünür", () => {
  const { d, vali, sb, ahi, halk } = hazirlik();
  const once = structuredClone(d);
  const onceG = JSON.stringify(bolgeGorunumu(d, SIMDI, halk));
  assert.equal(eylem(d, vali, { islem: "darbeHazirla" }).ok, true);
  assert.equal(eylem(d, sb, { islem: "darbeDestek", makam: "sehirBeyi:demirhan" }).ok, true);
  assert.equal(eylem(d, vali, { islem: "darbeSadakat", tutar: 40 }).ok, true);
  // Yabancının görünümü hazırlık hiç yokmuş gibi harfi harfine aynıdır: kayıt, kayıt sayısı, kasa, defter, darbe.
  assert.equal(JSON.stringify(bolgeGorunumu(d, SIMDI, halk)), onceG);
  // Başka bölgeden bakan ve kimliksiz görünüm de.
  for (const k of [undefined, { ...vali, bolge: "karasu" }]) {
    assert.equal(JSON.stringify(bolgeGorunumu(d, SIMDI, k)), JSON.stringify(bolgeGorunumu(once, SIMDI, k)));
  }
  assert.equal(d.kn, once.kn, "açık kayıt numarası atlamaz");
  // Hata kodu da plan olduğunu söylemez.
  assert.deepEqual(eylem(d, halk, { islem: "darbeTalimat", tercih: "ret" }), eylem(once, halk, { islem: "darbeTalimat", tercih: "ret" }));
  // Tarafın görünümü: kendi satırları işaretli, kasa gerçek.
  const g = bolgeGorunumu(d, SIMDI, sb);
  assert.deepEqual(g.kayit.filter((s) => s.gizli).map((s) => s.tur), ["darbeHazirlik", "darbeDestek", "darbeIkmal", "darbeSadakat"]);
  assert.equal(new Set(g.kayit.map((s) => s.n)).size, g.kayit.length, "satır numaraları tekil");
  assert.equal(g.bolge.kasa, d.kasa);
  // Davetli ileri gelen (destek vermemiş) planı bilir ama kimin ne yaptığını kayıttan görmez.
  assert.equal(bolgeGorunumu(d, SIMDI, ahi).kayit.some((s) => s.gizli), false);
  // Ay dönümünde yazılan açık satırların kasası da gizli gideri ele vermez.
  ilerle(d);
  ilerle(once);
  assert.deepEqual(d.kayit.map((s) => s.kasa), once.kayit.map((s) => s.kasa));
  assert.ok(defterTutarli(d));
});

test("Ö4: ilanda gizli satırlar olduğu ayla açık kayda düşer, akçe satırları kasayı tutar", () => {
  const { d, vali, sb, ahi, halk } = hazirlik();
  eylem(d, vali, { islem: "darbeHazirla" });
  eylem(d, sb, { islem: "darbeDestek", makam: "sehirBeyi:demirhan" });
  eylem(d, ahi, { islem: "darbeDestek", makam: "ahiBasi:demirhan" });
  eylem(d, vali, { islem: "darbeSadakat", tutar: DARBE.yatirimEnCok });
  const ay = d.ay;
  d.darbe!.garnizonSadakati = 100;
  d.mesruiyet.puan = 10;
  for (const k of d.koltuklar.filter((x) => x.tur === "ahiBasi" && x.s.npc)) d.darbe!.destekler.push({ kisi: k.id, hesap: k.id, ad: "x", koltuk: k.id, rol: "ahiBasi", kume: [k.id], ay });
  assert.equal(eylem(d, vali, { islem: "darbeIlan", mod: "baskin" }).ok, true);
  const g = bolgeGorunumu(d, SIMDI, halk);
  const turler = g.kayit.map((s) => s.tur);
  for (const t of ["darbeHazirlik", "darbeDestek", "darbeIkmal", "darbeSadakat", "darbeIlan"]) assert.ok(turler.includes(t), t);
  assert.ok(turler.indexOf("darbeHazirlik") < turler.indexOf("darbeIlan"));
  assert.equal(d.kayit.find((s) => s.tur === "darbeIkmal")!.kasa, d.kasa);
  assert.equal(g.bolge.kasa, d.kasa);
  assert.ok(d.kayit.every((s) => !s.gizli && s.n >= 0));
  ilerle(d);
  const son = d.kayit.find((s) => s.tur === "darbeSonuc")!;
  const p = son.m.p!;
  assert.equal(p.sonuc, d.darbe!.sonuc!.tur);
  assert.equal(p.kazanan, d.darbe!.sonuc!.tur === "basarili" ? "saldiran" : d.darbe!.sonuc!.tur === "bastirildi" ? "savunan" : "yok");
  assert.equal(p.ad, "VALI");
  assert.equal(p.saldiran, d.darbe!.sonuc!.saldiran);
});

test("Ö4: vazgeçilen hazırlık adsız gider bırakır, plan ve adlar açığa çıkmaz", () => {
  const { d, vali, sb, halk } = hazirlik();
  eylem(d, vali, { islem: "darbeHazirla" });
  eylem(d, vali, { islem: "darbeSadakat", tutar: 40 });
  assert.equal(eylem(d, vali, { islem: "darbeVazgec" }).ok, true);
  const g = bolgeGorunumu(d, SIMDI, halk);
  assert.equal(g.bolge.darbe, null);
  assert.equal(g.bolge.kasa, d.kasa);
  assert.equal(JSON.stringify(g.kayit).includes("darbe"), false);
  const gider = g.kayit.at(-1)!;
  assert.deepEqual([gider.tur, gider.kim, gider.akce, gider.kasa], ["gizliGider", "kurum", -40, d.kasa]);
  assert.ok(bolgeGorunumu(d, SIMDI, vali).kayit.some((s) => s.tur === "darbeIptal"));
  assert.equal(bolgeGorunumu(d, SIMDI, sb).kayit.some((s) => s.gizli), false);
});

test("Ö4: hazırlayan vali düşerse plan sahipsiz kalmaz; yeni valinin önü tıkanmaz", () => {
  const { d, vali } = hazirlik();
  eylem(d, vali, { islem: "darbeHazirla" });
  kimlikGor(d, { ...vali, olu: true }, SIMDI);
  ilerle(d);
  assert.equal(d.darbe!.durum, "iptal");
  const yeni = kimlik("yeni");
  otur(d, "vali:demirhan", yeni);
  assert.deepEqual(eylem(d, yeni, { islem: "darbeHazirla" }), { ok: false, hata: "darbe_soguma" });
  d.ay += DARBE.sogumaAy;
  assert.equal(eylem(d, yeni, { islem: "darbeHazirla" }).ok, true);
});

test("Ö4: gizli defterden önce açık sayfaya yazılmış hazırlık satırı yabancıya süzülür", () => {
  const { d, vali, halk } = hazirlik();
  eylem(d, vali, { islem: "darbeHazirla" });
  const eski = [{ n: 1, ay: d.ay, tur: "darbeHazirlik", kim: vali.kisi, m: { k: "kayit.darbeHazirlik" } }, { n: 2, ay: d.ay, tur: "vergi", kim: "halk", m: { k: "kayit.vergi" } }];
  assert.deepEqual(kayitSuz(d, eski, halk).map((s) => s.n), [2]);
  assert.deepEqual(kayitSuz(d, eski, vali).map((s) => s.n), [1, 2]);
});

test("Ö5: devlet varken vali vergisi açık kodla reddedilir; moral ve gelir devletin oranını izler; Sultanlığa dönünce geri gelir", () => {
  const { d, vali } = hazirlik();
  const vk = koltukBul(d, "vali:demirhan")!;
  d.devlet = {
    v: 1, ad: "Demirhan Beyliği", kurulusAy: 0, beyKisi: vali.kisi, beyHesap: vali.hesap, beyAd: vali.ad, vergiOrani: 4,
    divan: [], mogol: "diren", sultan: "bagimsiz", taninma: "taninmadi", yeminler: {},
  };
  assert.deepEqual(eylem(d, vali, { islem: "yetki", makam: vk.id, yetki: "vergiOrani", deger: 1 }), { ok: false, hata: "devlet_vergisi" });
  const g = bolgeGorunumu(d, SIMDI, vali);
  assert.equal(g.bolge.vergiSahibi, "devlet");
  assert.equal(g.makamlar.find((m) => m.id === vk.id)!.yetkiler.find((y) => y.y === "vergiOrani")!.kapali, "devlet_vergisi");
  // Ağır devlet vergisi morale de yansır (önce valinin eski oranı sayılıyordu).
  const diger = structuredClone(d);
  diger.devlet!.vergiOrani = 0;
  ilerle(d);
  ilerle(diger);
  assert.equal(diger.g.moral - d.g.moral, 6);
  d.devlet.sultan = "sultanligaDondu";
  assert.equal(bolgeGorunumu(d, SIMDI, vali).bolge.vergiSahibi, "vali");
  assert.equal(eylem(d, vali, { islem: "yetki", makam: vk.id, yetki: "vergiOrani", deger: 1 }).ok, true);
  assert.deepEqual(eylem(d, vali, { islem: "devletYonet", tur: "vergi", deger: 4 }), { ok: false, hata: "devlet_kapali" });
});

test("Ö6: iki dönemi dolduran, rakip varken bir tam dönem bekler; rakip yoksa serbesttir ve görünüm bunu söyler", () => {
  const d = bolgeKur("demirhan", 0);
  const id = "kasabaAgasi:develi";
  const k = koltukBul(d, id)!;
  const aga = kimlik("aga");
  otur(d, id, aga);
  k.ardisik = SECIM.ardisikEnCok;
  while (!k.s.npc) ilerle(d);
  const cikis = d.ay;
  const gor = () => bolgeGorunumu(d, SIMDI, aga).makamlar.find((m) => m.id === id)!;
  assert.deepEqual(gor().bekleme, { son: cikis + 12, rakipVar: false, sinir: 2 });
  assert.equal(gor().uygunluk, "uygun");
  // Rakip yokken aday olabilir; sonradan rakip çıkarsa oylamaya giremez.
  assert.equal(eylem(d, aga, { islem: "aday", makam: id }).ok, true);
  assert.equal(eylem(d, kimlik("rakip"), { islem: "aday", makam: id }).ok, true);
  assert.equal(gor().bekleme!.rakipVar, true);
  ilerle(d);
  assert.deepEqual(k.secim!.adaylar.map((a) => a.ad), ["RAKIP"]);
  assert.ok(d.kayit.some((s) => s.tur === "donemBekleme"));
  ilerle(d);
  assert.equal(k.s.ad, "RAKIP");
  // Rakip dururken aday olmak açık kodla reddedilir.
  k.s = { ...k.s, sg: 0 };
  ilerle(d); // yokluk: makam boşalır, seçim açılır
  assert.equal(eylem(d, kimlik("rakip2"), { islem: "aday", makam: id }).ok, true);
  assert.deepEqual(eylem(d, aga, { islem: "aday", makam: id }), { ok: false, hata: "ardisik_donem" });
  // Tam dönem geçince bekleme biter.
  d.ay = cikis + 12;
  assert.equal(gor().bekleme, null);
});

test("Ö6: rakipsiz dünyada makam boş kalmaz ama sayaç da sıfırlanmaz", () => {
  const d = bolgeKur("demirhan", 0);
  const id = "kasabaAgasi:develi";
  const k = koltukBul(d, id)!;
  const aga = kimlik("aga");
  otur(d, id, aga);
  k.ardisik = 2;
  while (!k.s.npc) ilerle(d);
  assert.equal(eylem(d, aga, { islem: "aday", makam: id }).ok, true);
  while (k.s.npc) ilerle(d);
  assert.equal(k.s.hesap, aga.hesap);
  assert.equal(k.ardisik, 3, "araya giren kısa boşluk dönem sayacını sıfırlamaz");
  assert.equal(k.eskiler, undefined);
  // İlk dönemin sonunda çekilip dönmek de sayacı sıfırlamaz.
  const e = bolgeKur("demirhan", 0);
  const ek = koltukBul(e, id)!;
  otur(e, id, aga);
  assert.equal(eylem(e, aga, { islem: "yetki", makam: id, yetki: "cekil" }).ok, true);
  otur(e, id, aga);
  assert.equal(ek.ardisik, 2);
});

test("Ö6/Ö7: üst makam kazanılınca alttaki boşalır; önceden bildirilir; üstteyken alta aday olunmaz", () => {
  const d = bolgeKur("demirhan", 0);
  const a = kimlik("a");
  otur(d, "kasabaAgasi:develi", a);
  otur(d, "divanTemsilcisi:demirhan", a);
  const m = () => bolgeGorunumu(d, SIMDI, a).makamlar;
  for (const id of ["vali:demirhan", "sehirBeyi:demirhan"]) {
    const x = m().find((y) => y.id === id)!;
    assert.equal(x.uygunluk, "uygun", id);
    assert.deepEqual([...x.bosalacak].sort(), ["divanTemsilcisi:demirhan", "kasabaAgasi:develi"]);
  }
  const r = eylem(d, a, { islem: "aday", makam: "vali:demirhan" });
  assert.equal(r.ok && ((r.deger.dokum as { bosalacak: string[] }).bosalacak.length), 2);
  // Aynı hanedeki başkasının temsilciliği ise hâlâ engeldir (küme kuralı).
  assert.deepEqual(eylem(d, kimlik("es", { e: a.e }), { islem: "aday", makam: "sehirBeyi:demirhan" }), { ok: false, hata: "kume_cakisma" });
  ilerle(d, 2);
  assert.equal(koltukBul(d, "vali:demirhan")!.s.hesap, a.hesap);
  assert.equal(koltukBul(d, "kasabaAgasi:develi")!.s.npc, true);
  assert.equal(koltukBul(d, "divanTemsilcisi:demirhan")!.s.npc, true);
  assert.ok(d.bildirim![a.hesap]!.some((b) => b.tur === "dustu" && b.neden === "ustMakam"));
  assert.deepEqual(eylem(d, a, { islem: "aday", makam: "kasabaAgasi:develi" }), { ok: false, hata: "ust_makam_var" });
  // Eski kayıtta ikisini birden tutan kişi: ay dönümünde alttaki boşalır.
  const k = koltukBul(d, "kasabaAgasi:develi")!;
  k.s = oyuncuTutucu(a, 30, SIMDI);
  ilerle(d);
  assert.equal(k.s.npc, true);
  assert.equal(koltukBul(d, "vali:demirhan")!.s.hesap, a.hesap);
});

test("Ö7: Divan dileği ayda bir, sınırlı etki, sonuç kayıtta; aynı dilek üst üste geçmez, akçe ve nam yok", () => {
  const d = bolgeKur("demirhan", 0);
  const dt = kimlik("dt");
  const id = "divanTemsilcisi:demirhan";
  otur(d, id, dt);
  const tasi = (hedef: unknown, k = dt) => eylem(d, k, { islem: "yetki", makam: id, yetki: "divanDilek", hedef });
  assert.deepEqual(tasi("akce"), { ok: false, hata: "deger_sinir_disi" });
  assert.deepEqual(tasi("arz", kimlik("x")), { ok: false, hata: "yetki_yok" });
  const tahmin = () => bolgeGorunumu(d, SIMDI, dt).makamlar.find((m) => m.id === id)!.dilek!;
  assert.equal(tahmin().secenekler.find((s) => s.hedef === "arz")!.sonuc, "kabul");
  const kasa = d.kasa;
  assert.equal(tasi("arz").ok, true);
  assert.equal(d.kasa, kasa);
  assert.deepEqual(tasi("moral"), { ok: false, hata: "sinir_asildi" });
  const e = structuredClone(d);
  delete koltukBul(e, id)!.dilek;
  ilerle(d);
  ilerle(e);
  assert.equal(d.g.arz - e.g.arz, DIVAN_DILEK.etki.kabul);
  assert.deepEqual(d.kayit.find((s) => s.tur === "divanDilek")!.m.p, { hedef: "arz", sonuc: "kabul", etki: 3, puan: 13 });
  assert.equal(tahmin().secenekler.find((s) => s.hedef === "arz")!.sonuc, "ret", "aynı dilek hemen yeniden geçmez");
  // 24 ay her ay en iyi seçenek: hiçbir gösterge kendi hâline göre 6 puandan çok açılmaz (çiftçilik yok).
  for (let i = 0; i < 24; i++) {
    const s = [...tahmin().secenekler].sort((a, b) => b.etki - a.etki || b.puan - a.puan)[0]!;
    tasi(s.hedef);
    ilerle(d);
    ilerle(e);
    for (const x of ["arz", "moral", "guvenlik"] as const) assert.ok(d.g[x] - e.g[x] <= 6, `${x} ${d.g[x]} ${e.g[x]}`);
  }
});
