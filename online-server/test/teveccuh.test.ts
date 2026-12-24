// Teveccüh (§6.2, Berkay 9 Kasım; 17 Kasım denetimi): hediyenin tutarıyla artar, akçeyle ikram/armağanda veren-alan
// çifti başına aylık tavan (TEVECCUH_CIFT_AYLIK) vardır, aynı haneden akçe armağanı sayılmaz, Debdebe armağanı aynı haneden de sayılır, sönme çok yavaştır, NPC bakışında görünür kalemdir.
import { mudavimIndirimi } from "../src/yerlesim/mudavim.ts";
import test from "node:test";
import { MALLAR } from "../src/icerik/mallar.ts";
import assert from "node:assert/strict";
import { gorus } from "../src/yerlesim/gorus.ts";
import { teklifCevap, teklifOlustur, vitrinGorunumu, vitrinSec } from "../src/yerlesim/teklif.ts";
import {
  TEVECCUH_CIFT_AYLIK,
  TEVECCUH_KADEMELERI,
  teveccuhEkle,
  teveccuhEtkisi,
  teveccuhGorunumu,
  teveccuhKademesi,
  teveccuhPuani,
} from "../src/yerlesim/teveccuh.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

function kur() {
  const k = testKasabasi("develi", 200);
  const alan = oyuncuEkle(k, 1, k.ay - 160);
  const zengin = oyuncuEkle(k, 2, k.ay - 160);
  if (zengin.e === alan.e) zengin.e = alan.e + 1000;
  return { k, alan, zengin };
}

test("cömert verenin armağanları zamanla kademeyi belirgin artırır; çift başına aylık tavan", () => {
  const { k, alan, zengin } = kur();
  assert.equal(teveccuhKademesi(alan, k.ay), 0);
  assert.equal(teveccuhEkle(alan, zengin, "armagan", k.ay, 5), 5);
  const az = teveccuhKademesi(alan, k.ay);
  assert.equal(teveccuhEkle(alan, zengin, "armagan", k.ay, 200), TEVECCUH_CIFT_AYLIK - 5, "aynı ay çift tavanı");
  assert.equal(teveccuhEkle(alan, zengin, "ikram", k.ay, 10), 0, "ikram da aynı tavana sayılır");
  for (let i = 1; i <= 4; i++) teveccuhEkle(alan, zengin, "armagan", k.ay + i, 200);
  const cok = teveccuhKademesi(alan, k.ay + 4);
  assert.ok(cok >= az + 2, `${az} → ${cok}`);
  assert.equal(teveccuhGorunumu(alan, k.ay).verenSayisi, 1);
  assert.ok(teveccuhGorunumu(alan, k.ay).etkiler.length > 0, "etkiler görünür");
});

test("aynı haneden akçe armağanı sayılmaz; Debdebe armağanı aynı haneden de sayılır; kendine yok", () => {
  const { k, alan } = kur();
  const kardes = oyuncuEkle(k, 3, k.ay - 160);
  kardes.e = alan.e;
  assert.equal(teveccuhEkle(alan, kardes, "armagan", k.ay, 100), 0);
  assert.equal(teveccuhEkle(alan, kardes, "ikram", k.ay, 100), 0);
  assert.equal(teveccuhEkle(alan, alan, "debdebe", k.ay, 100), 0);
  assert.equal(teveccuhEkle(alan, kardes, "debdebe", k.ay, 100), 100);
  assert.equal(teveccuhEkle(alan, "dis-kaynak", "debdebe", k.ay, 30), 30);
  assert.equal(teveccuhEkle(alan, "dis-kaynak", "armagan", k.ay, 30), 0, "kimliği bilinmeyen akçe armağanı sayılmaz");
});

test("sönme çok yavaş ve tembel (ay damgalı)", () => {
  const { k, alan, zengin } = kur();
  teveccuhEkle(alan, zengin, "debdebe", k.ay, TEVECCUH_KADEMELERI[3]! * 1.05);
  assert.equal(teveccuhKademesi(alan, k.ay), 3);
  assert.equal(teveccuhKademesi(alan, k.ay + 6), 3, "6 ay sonra kademe korunur");
  const yil = teveccuhPuani(alan, k.ay + 12);
  assert.ok(yil > TEVECCUH_KADEMELERI[3]! * 0.98 * 0.95 && yil < TEVECCUH_KADEMELERI[3]! * 1.05);
  assert.equal(alan.tv!.a, k.ay, "okuma kaydı değiştirmez");
});

test("teveccüh NPC bakışında görünür kalemdir (tavanlı); armağan kabulü teveccüh ve vitrin yazar", () => {
  const { k, alan, zengin } = kur();
  const ili = k.ili.get(alan.o)!;
  const npc = k.npc.find((n) => n.e !== alan.e)!;
  assert.equal(gorus(k, npc, alan, ili, k.ay).kalemler.find((x) => x.k === "gorus.teveccuh"), undefined);
  // B5: parayla (Debdebe) alınan teveccüh NPC görüşüne sayılmaz; akçeyle ikram/armağan teveccühü sayılır.
  teveccuhEkle(alan, zengin, "debdebe", k.ay, 5000);
  assert.equal(gorus(k, npc, alan, ili, k.ay).kalemler.find((x) => x.k === "gorus.teveccuh")?.d ?? 0, 0);
  assert.ok(teveccuhEkle(alan, zengin, "armagan", k.ay, 20) > 0);
  const kalem = gorus(k, npc, alan, ili, k.ay).kalemler.find((x) => x.k === "gorus.teveccuh");
  assert.equal(kalem?.d, teveccuhEtkisi(1, "ilkIzlenim"));
  assert.ok(teveccuhEtkisi(5, "ilkIzlenim") <= 5);

  // Teklif yoluyla armağan: kabulde teveccüh ve vitrin; sahibi vitrini seçer.
  const k2 = testKasabasi("develi", 200);
  const a = oyuncuEkle(k2, 1, k2.ay - 160);
  const b = oyuncuEkle(k2, 2, k2.ay - 160);
  if (a.e === b.e) b.e = a.e + 1000;
  a.ev = { alet: 1 };
  const t = teklifOlustur(k2, a, b, { tur: "hediye", mal: "alet", adet: 1 }, k2.ay);
  assert.ok(t.ok, JSON.stringify(t));
  assert.ok(teklifCevap(k2, b, `t${t.deger.teklif.i}`, "kabul", {}, k2.ay).ok);
  assert.equal(teveccuhPuani(b, k2.ay), Math.min(TEVECCUH_CIFT_AYLIK, MALLAR.alet.taban), "alet değeri (taban) kadar, çift tavanıyla");
  assert.deepEqual(b.ev, { alet: 1 });
  assert.equal(vitrinGorunumu(b)[0]?.mal, "alet");
  assert.deepEqual(vitrinSec(b, ["t999"]), { ok: false, hata: "teklif_yok" });
  assert.ok(vitrinSec(b, [`t${t.deger.teklif.i}`]).ok);
  assert.equal(vitrinGorunumu(b).length, 1);
});

test("lonca siparişi: açılış ayında aynı meslekte daha yüksek teveccühlü varsa beklenir; öncelik görünür kalemdir", async () => {
  const { YerlesimMotoru } = await import("../src/yerlesim/motor.ts");
  const { doDepo } = await import("../src/depo.ts");
  const { sahteDepolama } = await import("./yardimci.ts");
  const simdi = Date.UTC(2026, 10, 9, 10);
  const m = (await YerlesimMotoru.ac(doDepo(sahteDepolama()), "develi", simdi))!;
  const k = m.kasaba;
  const sakin = { cinsiyet: "kadın" as const, dogumAyi: k.ay - 160 };
  await m.sakinEkle({ hesapId: "h-1", ad: "Ayşe", ...sakin });
  await m.sakinEkle({ hesapId: "h-2", ad: "Zehra", ...sakin });
  const [s1, s2] = k.sakin;
  s1!.ms = "demirci";
  s1!.tv = 2;
  const z = k.kar.get(s2!.o)!;
  z.ev = { nal: 3 };
  z.ms = { a: "demirci", y: "", s: { demirci: { kd: 0, dl: [], dg: [], hz: 0, cy: 0 } } };
  k.sp = [{ id: `s${k.ay}_1`, mal: "nal", adet: 3, odul: 18, hizmet: 3, npc: k.npc[0]!.i, acilis: k.ay, son: k.ay + 4, durum: "acik" }];
  const liste = ((await m.siparisler("h-2", "tr")) as { ok: true; deger: { siparisler: Record<string, any>[] } }).deger.siparisler;
  assert.equal(liste[0]!.oncelik.bekle, true);
  assert.equal(liste[0]!.oncelik.enYuksek, 2);
  assert.equal(liste[0]!.oncelik.kalem.k, "siparis.oncelik.teveccuh");
  assert.deepEqual(await m.siparisTeslim("h-2", { siparis: `s${k.ay}_1`, istekNo: "teslim-0001" }), { ok: false, hata: "oncelik_bekle" });
  k.sp[0]!.acilis = k.ay - 1; // ertesi ay: öncelik penceresi kapandı
  const r = await m.siparisTeslim("h-2", { siparis: `s${k.ay}_1`, istekNo: "teslim-0002" });
  assert.ok(r.ok, JSON.stringify(r));
});

test("görünen teveccüh etkisi uygulananla aynıdır: tavanlı, Debdebe ekonomik etkiye sayılmaz, ozan satırı yalnız ozana", () => {
  const { k, alan } = kur();
  alan.tv = { p: 1500, a: k.ay, v: [], d: 1500 } as unknown as NonNullable<typeof alan.tv>;
  assert.deepEqual(teveccuhGorunumu(alan, k.ay).etkiler, [], "yalnız Debdebe'den gelen kademe ekonomik etki göstermez");
  alan.tv = { p: 1500, a: k.ay, v: [] } as unknown as NonNullable<typeof alan.tv>;
  const deger = (a: string) => teveccuhGorunumu(alan, k.ay).etkiler.find((e) => e.k === `teveccuh.etki.${a}`)?.p.deger;
  assert.equal(deger("secim"), 6);
  assert.equal(deger("sahne"), undefined);
  alan.ms = { ...(alan.ms ?? {}), a: "ozan" } as unknown as NonNullable<typeof alan.ms>;
  assert.equal(deger("sahne"), 3);
  assert.equal(mudavimIndirimi(alan, k.ay), 3);
  alan.tv = { p: 1500, a: k.ay, v: [], d: 1500 } as unknown as NonNullable<typeof alan.tv>;
  assert.equal(deger("sahne"), undefined, "Debdebe armağanı ozanın müdavim eşiğini düşürmez");
  assert.equal(mudavimIndirimi(alan, k.ay), 0);
});
