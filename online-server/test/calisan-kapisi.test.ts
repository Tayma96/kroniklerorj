// İşe alım kapısı ve karşılıksız geçiş sayacı uçtan uca: aynı küme işe alınamaz, engel ve yaş aranır; çalışanın
// kendi malını depoya koyması koyarken sayılır; depo çekim tavanından yalnız sahip muaftır.
import assert from "node:assert/strict";
import test from "node:test";
import { AKTARIM_SERBEST, aktarimSapmasi, karsiliksizYaz } from "../src/yerlesim/aktarim-sayac.ts";
import { girisIsle } from "../src/mulk/tapu.ts";
import type { CikisKaydi } from "../src/mulk/transfer.ts";
import { dunyaKur } from "./dunya-yardimci.ts";

const I = "/v1/isletme/develi.dukkan.1";

async function kur(tur = "dukkan") {
  const d = await dunyaKur();
  const patron = await d.oyuncu("Patron", { ip: "5.5.5.5" });
  patron.yetiskin();
  const y = `/v1/isletme/develi.${tur}.1`;
  for (const r of [await patron.post("/v1/mulk/edin", { tur }), await patron.post(`${y}/yatir`, { tutar: 1000 }), await patron.post(`${y}/emanet`, { yon: "koy", tutar: 400 })])
    assert.equal(r.d, 200, JSON.stringify(r.g));
  type Oyuncu = typeof patron;
  const isle = (p: Oyuncu, islem: string, g: Record<string, unknown> = {}) => p.post(`${y}/personel`, { islem, ...g });
  const iseAl = async (p: Oyuncu, rol = "yonetici", maas = 5) => {
    const t = await isle(patron, "teklif", { hedef: p.id, rol, maas });
    assert.equal(t.d, 200, JSON.stringify(t.g));
    const r = await isle(p, "kabul");
    assert.equal(r.d, 200, JSON.stringify(r.g));
    return r.g.sozlesme.no as number;
  };
  return { d, patron, y, isle, iseAl };
}

test("aynı küme işe alınamaz: teklif, öneri, öneri onayı ve kabul", async () => {
  const { d, patron, isle, iseAl } = await kur();
  const alt = await d.oyuncu("Alt", { ip: "5.5.5.5" });
  const cemal = await d.oyuncu("Cemal");
  for (const p of [alt, cemal]) p.yetiskin();
  assert.equal((await isle(patron, "teklif", { hedef: alt.id, rol: "yonetici", maas: 5 })).g.hata, "ayni_kume");
  await iseAl(cemal);
  assert.equal((await isle(cemal, "oner", { hedef: alt.id, rol: "yonetici", maas: 5 })).g.hata, "ayni_kume");
  // Teklif/öneri verildikten sonra aynı kümeye düşen (ortak cihaz izi) kabulde ve onayda durur.
  const [b1, b2] = [await d.oyuncu("Birinci"), await d.oyuncu("Ikinci")];
  for (const p of [b1, b2]) p.yetiskin();
  assert.equal((await isle(patron, "teklif", { hedef: b1.id, rol: "yonetici", maas: 5 })).d, 200);
  const on = await isle(cemal, "oner", { hedef: b2.id, rol: "yonetici", maas: 5 });
  assert.equal(on.d, 200, JSON.stringify(on.g));
  for (const p of [b1, b2]) p.ayarla({ kk: patron.kar().kk! });
  assert.equal((await isle(b1, "kabul")).g.hata, "ayni_kume");
  assert.equal((await isle(patron, "onayla", { oneri: on.g.oneri.n })).g.hata, "ayni_kume");
});

test("işe alım yaşı: çalışan 13, yönetici ve vekil 16; engel iki yönde", async () => {
  const { d, patron, isle, iseAl } = await kur();
  const [cocuk, genc] = [await d.oyuncu("Cocuk"), await d.oyuncu("Genc")];
  cocuk.yetiskin({}, 12);
  genc.yetiskin({}, 14);
  const rol = "garson";
  assert.equal((await isle(patron, "teklif", { hedef: cocuk.id, rol, maas: 5 })).g.hata, "calisan_yasi");
  assert.equal((await isle(patron, "teklif", { hedef: genc.id, rol: "yonetici", maas: 5 })).g.hata, "calisan_yasi");
  const no = await iseAl(genc, rol);
  assert.equal((await isle(patron, "yetki", { sozlesme: no, yetki: "vekalet", ver: true, sure: 3 })).g.hata, "calisan_yasi");
  const [e1, e2] = [await d.oyuncu("Engelleyen"), await d.oyuncu("Engellenen")];
  for (const p of [e1, e2]) p.yetiskin();
  assert.equal((await isle(patron, "teklif", { hedef: e1.id, rol, maas: 5 })).d, 200);
  assert.equal((await e1.post("/v1/engelle", { hedef: patron.id })).d, 200);
  assert.equal((await patron.post("/v1/engelle", { hedef: e2.id })).d, 200);
  assert.equal((await isle(patron, "teklif", { hedef: e2.id, rol, maas: 5 })).g.hata, "engelli");
  assert.equal((await isle(e1, "kabul")).g.hata, "engelli");
  assert.deepEqual((await e1.get("/v1/mulk")).g.teklifler, [], "engelden sonra açık teklif görünmez");
});

test("farklı küme: kendi malını koymak koyarken sayılır ve sınırda durur; alıp geri koymak sayılmaz; vekil de günlük tavana tabi", async () => {
  const { d, patron, y, isle, iseAl } = await kur();
  const c = await d.oyuncu("Cemal");
  c.yetiskin({ ev: { odun: 400 } });
  const no = await iseAl(c);
  assert.equal((await isle(patron, "yetki", { sozlesme: no, yetki: "vekalet", ver: true, sure: 6 })).d, 200);
  const sapma = () => aktarimSapmasi(c.kar(), patron.kar(), d.kasaba().ay);
  const depo = (p: typeof c, yon: string, adet: number) => p.post(`${y}/depo`, { yon, mal: "odun", adet });
  assert.equal((await depo(c, "koy", 10)).d, 200);
  const on = sapma();
  assert.ok(on > 0, "koyarken yazıldı");
  assert.equal((await depo(c, "al", 10)).d, 200);
  assert.equal((await depo(c, "koy", 10)).d, 200);
  assert.equal(sapma(), on, "stoktan alıp geri koymak cezasız");
  let son = await depo(c, "koy", 10);
  for (let i = 0; i < 30 && son.d === 200; i++) {
    assert.equal((await depo(patron, "al", 10)).d, 200, "sahip tavansız çeker");
    son = await depo(c, "koy", 10);
  }
  assert.equal(son.g.hata, "aktarim_siniri", `${JSON.stringify(son.g)} ${sapma()}`);
  assert.ok(sapma() <= AKTARIM_SERBEST);
  // Vekil tavansız değildir; sahip tavansızdır.
  let al = await depo(c, "al", 10);
  for (let i = 0; i < 5 && al.d === 200; i++) al = await depo(c, "al", 10);
  assert.equal(al.g.hata, "depo_cekim_tavani");
});

test("mevcut aynı küme çalışanı işten atılmaz; depo, ücret ve çekim sayaca yazılır, sınırda durur", async () => {
  const { d, patron, y, isle, iseAl } = await kur();
  const c = await d.oyuncu("Eski");
  c.yetiskin();
  const no = await iseAl(c, "yonetici", 25);
  assert.equal((await isle(patron, "yetki", { sozlesme: no, yetki: "vekalet", ver: true, sure: 6 })).d, 200);
  // Eski kayıt: küme izi sonradan ortak çıkar.
  c.ayarla({ kk: patron.kar().kk! });
  const sapma = () => aktarimSapmasi(c.kar(), patron.kar(), d.kasaba().ay);
  const para = c.kar().pa;
  const ck = await c.post(`${y}/cek`, { tutar: 10 });
  assert.equal(ck.d, 200, JSON.stringify(ck.g));
  assert.deepEqual([c.kar().pa, sapma()], [para + 10, 10]);
  karsiliksizYaz(patron.kar(), c.kar(), 45, d.kasaba().ay);
  assert.equal((await c.post(`${y}/cek`, { tutar: 6 })).g.hata, "aktarim_siniri");
  assert.equal(c.kar().pa, para + 10);
  const sc = await patron.post(`${y}/cek`, { tutar: 30 });
  assert.equal(sc.d, 200, JSON.stringify(sc.g));
  // Ücret aynı kapıdan: sığan yazılır, sığmayan geri döner (IsletmeDO emanete koyar); sözleşme sürer.
  const ucret = (i: string, tutar: number) => girisIsle(d.kasaba(), { i, t: "cuzdana", h: "develi", a: tutar, y: { isletme: "develi.dukkan.1", o: c.id, h: c.hesap, tutar, neden: "maas" }, z: 0, n: 0 } as unknown as CikisKaydi, Date.now());
  assert.equal(ucret("maas-1", 5).durum, "kabul");
  assert.deepEqual([c.kar().pa, sapma()], [para + 15, AKTARIM_SERBEST]);
  assert.equal(ucret("maas-2", 5).neden, "aktarim_siniri");
  assert.equal(c.kar().pa, para + 15);
  assert.equal((await patron.get(I)).g.isletme.personel[0].durum, "etkin");
});

test("dürüst atölye çalışanı: depodaki malla üretim ve mesai sayaca hiç yazılmaz", async () => {
  const { d, patron, y, iseAl } = await kur("atolye");
  const c = await d.oyuncu("Usta");
  c.yetiskin();
  await iseAl(c);
  assert.equal((await patron.post(`${y}/zanaat`, { meslek: "oduncu" })).d, 200);
  patron.ayarla({ ev: { odun: 20 } });
  assert.equal((await patron.post(`${y}/depo`, { yon: "koy", mal: "odun", adet: 20 })).d, 200);
  for (let ay = 0; ay < 3; ay++) {
    c.ayarla({ tk: 18 });
    for (const r of [await c.post(`${y}/uret`, { tarif: "kereste" }), await c.post(`${y}/uret`, { tarif: "kereste" }), await c.post(`${y}/mesai`, { emek: 1 })]) assert.equal(r.d, 200, JSON.stringify(r.g));
    // Ürünü rafa/depoya taşımak: aldığını geri koyar.
    const kalite = d.kasaba().mk!.tz!["develi.atolye.1"]!.kq?.kereste?.[0]?.[0] ?? 0;
    for (const yon of ["al", "koy"]) {
      const r = await c.post(`${y}/depo`, { yon, mal: "kereste", kalite, adet: 1 });
      assert.equal(r.d, 200, `${yon} ${JSON.stringify(r.g)}`);
    }
    assert.equal(aktarimSapmasi(c.kar(), patron.kar(), d.kasaba().ay), 0);
    await d.ilerle(1);
  }
});
