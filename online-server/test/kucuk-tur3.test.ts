// Üçüncü tur küçük düzeltmeler (docs/yayin/oyun-testi-online.md): yinelenen zaviye daveti, ortaklık ret nedeni ve
// profil bildirimi, ölen/göç eden dost, meydan okurken düello şartı.
import test from "node:test";
import assert from "node:assert/strict";
import { DUELLO_YERLESIM_AY_EN_AZ, meydanEngeli } from "../src/yerlesim/duello.ts";
import { dostDurumu, dostlukIslem, dostluguSil } from "../src/yerlesim/iliski.ts";
import { zaviyeGorunumu, zaviyeIslem } from "../src/yerlesim/lonca-grup.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { ortaklikGorunumu, teklifCevap, teklifDonumu, teklifOlustur } from "../src/yerlesim/teklif.ts";
import { temelIsOnizleme, temelIsYap } from "../src/yerlesim/temel-is.ts";
import { engelle } from "../src/yerlesim/engel.ts";
import { toplumAl } from "../src/yerlesim/toplum.ts";
import { SAKIN_SAYFA, sakinImleci, sakinSatirlari, sakinSayfasi } from "../src/yerlesim/sakin-listesi.ts";
import { SILINMIS_ONEK } from "../src/hesap/silme.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

test("zaviye: bekleyen davet yinelenince başarılı ama sessiz; reddedince yeniden davet bildirim düşürür", () => {
  const k = testKasabasi("develi", 300);
  const ku = oyuncuEkle(k, 1, k.ay - 240);
  const u = oyuncuEkle(k, 2, k.ay - 240);
  ku.pa = 1000;
  assert.ok(zaviyeIslem(k, ku, { islem: "kur", ad: "Demirciler", sekil: "kalkan", renk: "al" }, k.ay).ok);
  const z = k.tl!.zv[0]!;
  const d1 = zaviyeIslem(k, ku, { islem: "davet", hedef: u.o }, k.ay);
  assert.ok(d1.ok);
  assert.equal(d1.deger.olaylar.length, 1);
  const d2 = zaviyeIslem(k, ku, { islem: "davet", hedef: u.o }, k.ay + 1);
  assert.ok(d2.ok);
  assert.equal(d2.deger.olaylar.length, 0, "ikinci bildirim yok");
  assert.deepEqual(z.dv, [[u.o, k.ay]], "davetin ayı uzamaz");
  assert.ok(zaviyeIslem(k, u, { islem: "reddet", zaviye: `z${z.i}` }, k.ay).ok);
  const d3 = zaviyeIslem(k, ku, { islem: "davet", hedef: u.o }, k.ay);
  assert.ok(d3.ok && d3.deger.olaylar.length === 1);
});

test("ortaklık: ret nedeni açık koddur ve profilde önceden görünür", () => {
  const k = testKasabasi("develi", 300);
  const a = oyuncuEkle(k, 1, k.ay - 240);
  const b = oyuncuEkle(k, 2, k.ay - 240);
  assert.equal(ortaklikGorunumu(k, a, b).neden, "meslek_yok");
  assert.ok(meslekSec(a, "demirci", k.ay).ok && meslekSec(b, "ozan", k.ay).ok);
  const g = ortaklikGorunumu(k, a, b);
  assert.deepEqual([g.uygun, g.neden], [false, "ortaklik_meslek"]);
  assert.ok(g.meslekler.includes("demirci") && g.meslekler.includes("oduncu") && !g.meslekler.includes("ozan"));
  assert.deepEqual(teklifOlustur(k, a, b, { tur: "ortak", pay: 10, sure: 6 }, k.ay), { ok: false, hata: "ortaklik_meslek" });
  assert.ok(meslekSec(b, "oduncu", k.ay + 12).ok);
  assert.deepEqual([ortaklikGorunumu(k, a, b).uygun, ortaklikGorunumu(k, a, b).neden], [true, null]);
  const t = teklifOlustur(k, a, b, { tur: "ortak", pay: 10, sure: 6 }, k.ay);
  assert.ok(t.ok && teklifCevap(k, b, `t${t.deger.teklif.i}`, "kabul", {}, k.ay).ok);
  assert.equal(ortaklikGorunumu(k, a, b).neden, "ortaklik_var");
  assert.deepEqual(teklifOlustur(k, b, a, { tur: "ortak", pay: 10, sure: 6 }, k.ay), { ok: false, hata: "ortaklik_var" });
});

test("ölen dost: durumu görünür, bağ tek yandan silinir; ölene istek gitmez", () => {
  const k = testKasabasi("develi", 300);
  const a = oyuncuEkle(k, 1, k.ay - 240);
  const b = oyuncuEkle(k, 2, k.ay - 240);
  assert.ok(dostlukIslem(k, a, b, "iste", k.ay).ok && dostlukIslem(k, b, a, "kabul", k.ay).ok);
  assert.equal(dostDurumu(k, b.o), undefined);
  b.hd = { ...(b.hd ?? { h: "h", n: 1, s: "" }), ol: k.ay } as typeof b.hd;
  assert.equal(dostDurumu(k, b.o), "oldu");
  k.sakin = k.sakin.filter((s) => s.o !== b.o); // vâris devraldı: ölü artık dizinde yok
  assert.equal(dostDurumu(k, b.o), "oldu");
  assert.equal(dostluguSil(k, a, b.o), true);
  assert.equal(a.tn[b.o], "tanidik");
  assert.equal(k.tp!.ob.length, 0);
  assert.equal(dostluguSil(k, a, b.o), false, "ikinci silme etkisiz");
  assert.deepEqual(dostlukIslem(k, a, b, "iste", k.ay), { ok: false, hata: "kisi_yok" });
});

test("meydan okuma: yaş, yedi gün, hane ve kendi takati baştan denetlenir; hedefin takati sızmaz; okuma yazmaz", () => {
  const k = testKasabasi("develi", 300);
  const a = oyuncuEkle(k, 1, k.ay - 240);
  const b = oyuncuEkle(k, 2, k.ay - 240);
  b.e = a.e + 1;
  a.tk = 3;
  const eski = { d: a.d, gi: k.ay - DUELLO_YERLESIM_AY_EN_AZ };
  const yeni = { d: b.d, gi: k.ay - DUELLO_YERLESIM_AY_EN_AZ + 1 };
  assert.equal(meydanEngeli(a, b, eski, eski, k.ay), undefined);
  assert.equal(meydanEngeli(a, b, eski, yeni, k.ay), "duello_sure");
  assert.equal(meydanEngeli(a, b, yeni, eski, k.ay), "duello_sure");
  assert.equal(meydanEngeli(a, { ...b, d: k.ay - 144 }, eski, eski, k.ay), "duello_yas");
  assert.equal(meydanEngeli(a, { ...b, e: a.e }, eski, eski, k.ay), "duello_hane");
  assert.equal(meydanEngeli(a, { ...b, tk: 0 }, eski, eski, k.ay), undefined, "hedefin takati açıklanmaz");
  const once = structuredClone(a);
  assert.equal(meydanEngeli({ ...a, tk: 0, ta: k.ay }, b, eski, eski, k.ay), "duello_takat");
  assert.deepEqual(a, once);
});

test("onarım: aşınmış araç yokken kapalı ve nedenli (arac_yok); araç aşınınca açılır; önizleme ile uç aynı kodu verir", () => {
  const k = testKasabasi("develi", 300);
  const a = oyuncuEkle(k, 1, k.ay - 240);
  a.tk = 5;
  const satir = (is: string) => temelIsOnizleme(a, () => 0, k.ay).find((x) => x.is === is)!;
  assert.deepEqual([satir("onarim").acik, satir("onarim").engel], [false, "arac_yok"]);
  assert.deepEqual(temelIsYap(a, "onarim", () => 0, k.ay), { ok: false, hata: "arac_yok" });
  assert.deepEqual([satir("odun").acik, satir("odun").engel], [true, null]);
  assert.deepEqual([satir("sertOdun").acik, satir("sertOdun").engel], [false, "dugum_kapali"]);
  a.ev = { ...a.ev, alet: 1 };
  a.as = { alet: 3 };
  assert.deepEqual([satir("onarim").acik, satir("onarim").engel, satir("onarim").mal], [true, null, "alet"]);
  assert.ok(temelIsYap(a, "onarim", () => 0, k.ay).ok);
});

test("sakin listesi: sayfalı, kendisi ve iki yönde engelli, silinmiş, ölmüş kişi yok; hesap kimliği sızmaz", () => {
  const k = testKasabasi("develi", 200);
  const kar = Array.from({ length: SAKIN_SAYFA + 10 }, (_, i) => oyuncuEkle(k, i + 1));
  const ben = kar[0]!;
  assert.ok(engelle(toplumAl(k), ben.o, "o2").ok);
  assert.ok(engelle(toplumAl(k), "o3", ben.o).ok);
  k.sakin.find((s) => s.o === "o4")!.h = `${SILINMIS_ONEK}x`;
  kar[4]!.hd = { ...kar[4]!.hd, ol: k.ay } as never;
  const p1 = sakinSayfasi(k, ben.o, 0);
  const p2 = sakinSayfasi(k, ben.o, sakinImleci(p1.sonraki)!);
  assert.equal(p1.sayfa.length, SAKIN_SAYFA);
  assert.equal(p2.sonraki, null);
  const hepsi = [...sakinSatirlari(p1.sayfa, k.kar), ...sakinSatirlari(p2.sayfa, k.kar)];
  assert.deepEqual(hepsi.map((s) => s.id), kar.slice(5).map((c) => c.o), "o1–o5 yok, her kişi bir kez");
  assert.ok(hepsi.every((s) => Object.keys(s).sort().join() === "ad,id,meslek"));
  assert.ok(!JSON.stringify(hepsi).includes("hesap-"));
  for (const x of ["n1", "o0", "o1;", 3, {}]) assert.equal(sakinImleci(x), undefined);
});

test("kendiliğinden reddedilen teklifin olayı karşı tarafın adını taşır", () => {
  const k = testKasabasi("develi", 200);
  const a = oyuncuEkle(k, 1, k.ay - 240);
  const b = oyuncuEkle(k, 2, k.ay - 240);
  a.pa = 100;
  const r = teklifOlustur(k, a, b, { tur: "hediye", tutar: 1 }, k.ay);
  assert.ok(r.ok, JSON.stringify(r));
  const olaylar = [];
  for (let i = 0; i < 12; i++) olaylar.push(...teklifDonumu(k, ++k.ay));
  const son = olaylar.find((o) => /^olay\.teklif\.(ret|dustu)\.hediye$/.test(o.k));
  assert.deepEqual(son?.p.kisi, { i: b.o, ad: b.ad });
});

test("zaviye kasa defteri ad taşır; kaydı kalmayan kişinin adı null döner", () => {
  const k = testKasabasi("develi", 200);
  const ku = oyuncuEkle(k, 1, k.ay - 240);
  ku.pa = 1000;
  assert.ok(zaviyeIslem(k, ku, { islem: "kur", ad: "Demirciler", sekil: "kalkan", renk: "al" }, k.ay).ok);
  const z = k.tl!.zv[0]!;
  z.kh = [[k.ay, ku.o, "", 5], [k.ay, ku.o, "o99", 2]];
  assert.deepEqual(zaviyeGorunumu(k, z, ku.o, k.ay).kasaDefteri?.map((x) => [x.kimAd, x.alan, x.alanAd]), [[ku.ad, null, null], [ku.ad, "o99", null]]);
});
