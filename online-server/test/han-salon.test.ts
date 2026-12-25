// Hanın salonu (çekirdek): 9 konuşma yeri, herkes yazar, yetki hancıda, giriş/çıkış deltaları, saz, özel masa kurma.
import test from "node:test";
import assert from "node:assert/strict";
import { ayril, baglan, baglanmaEngeli, bayatKurulumTemizle, iletiIsle, masaKur, masayaCagir, ozet, kayitlar, sesDurumu } from "../src/han/masa.ts";
import { GIRIS_ARALIK_MS, hanMasaAdi, ILETI_SINIRI, KUR_SURE_MS, odaNoCoz, SALON_DINLEYICI_EN_COK, SALON_KOLTUK, SALON_NO, SAZ_ARALIK_MS } from "../src/han/kurallar.ts";
import { masaAdiCoz } from "../src/han/doluluk.ts";
import { NPC_SALON_EN_COK, type NpcMudavim } from "../src/han/npc-mudavim.ts";
import type { Plaka } from "../src/han/tipler.ts";
import { basarili } from "../src/tipler.ts";
import { bilet, sahteMasa, sahteSoket, type SahteSoket } from "./han-yardimci.ts";

type Masa = ReturnType<typeof sahteMasa>;
const gir = (m: Masa, ad: string, plaka: Partial<Plaka> = {}): SahteSoket => {
  const s = sahteSoket();
  const b = bilet(ad);
  Object.assign(b.plaka, plaka);
  baglan(m.baglam(), s, b);
  m.soketler.push(s);
  return s;
};
const yolla = (m: Masa, s: SahteSoket, v: unknown) => iletiIsle(m.baglam(), s, JSON.stringify(v));
const cik = (m: Masa, s: SahteSoket) => { const b = m.baglam(); s.kapanis = [1000, ""]; ayril(b, s); };
const salonKur = (ek: Parameters<typeof sahteMasa>[0] = {}) => sahteMasa(ek, SALON_NO);

test("salon adı var olan masa adı kalıbındadır; numara çözümü masaları etkilemez", () => {
  assert.deepEqual(masaAdiCoz(hanMasaAdi("kizilca", "menzil", 1, SALON_NO)), { yerlesim: "kizilca", han: 1, no: 90 });
  assert.deepEqual(masaAdiCoz(hanMasaAdi("demirhan", "han", 3, SALON_NO)), { yerlesim: "demirhan", han: 3, no: 90 });
  assert.equal(odaNoCoz("90", 2), 90);
  assert.equal(odaNoCoz(2, 2), 2);
  assert.equal(odaNoCoz(3, 2), undefined);
  assert.equal(odaNoCoz("98", 8), undefined);
});

test("ayakta herkes yazar (koltuk -1); oturunca koltuk numarası gelir; hız sınırı aynıdır", async () => {
  const m = salonKur();
  const a = gir(m, "ali"), b = gir(m, "bora");
  await yolla(m, a, { t: "yaz", metin: "Selam" });
  assert.deepEqual([b.son("ileti")?.metin, b.son("ileti")?.koltuk], ["Selam", -1]);
  await yolla(m, a, { t: "otur", koltuk: 4 });
  await yolla(m, a, { t: "yaz", metin: "Oturdum" });
  assert.equal(b.son("ileti")?.koltuk, 4);
  for (let i = 0; i < ILETI_SINIRI; i++) await yolla(m, a, { t: "yaz", metin: `x${i}` });
  assert.equal(a.son("hata")?.hata, "hiz_siniri");
  // Sessize alma ve engel salonda da geçerli.
  await yolla(m, b, { t: "sustur", hedef: "ali" });
  m.ileri(20_000);
  const once = b.hepsi("ileti").length;
  await yolla(m, a, { t: "yaz", metin: "duydun mu" });
  assert.equal(b.hepsi("ileti").length, once);
});

test("masada ayakta yazılamaz (kural değişmedi)", async () => {
  const m = sahteMasa();
  const a = gir(m, "ali");
  await yolla(m, a, { t: "yaz", metin: "Selam" });
  assert.equal(a.son("hata")?.hata, "oturmuyor");
});

test("giriş ve çıkış yalnız delta yollar; kopup dönen yeniden duyurulmaz; hoş geldin herkesi taşır", () => {
  const m = salonKur();
  const a = gir(m, "ali"), b = gir(m, "bora");
  assert.equal(a.hepsi("durum").length, 0, "ayakta giriş durum yayını üretmez");
  assert.deepEqual([a.son("giren")?.kisi.hesap, a.son("giren")?.yeni], ["bora", true]);
  assert.deepEqual(b.son("hosgeldin")?.kisiler?.map((k) => k.hesap), ["ali", "bora"]);
  cik(m, b);
  assert.equal(a.son("cikan")?.hesap, "bora");
  m.ileri(5_000);
  const b2 = gir(m, "bora");
  assert.equal(a.son("giren")?.yeni, undefined, "kısa kopma duyurulmaz");
  cik(m, b2);
  m.ileri(GIRIS_ARALIK_MS + 1);
  gir(m, "bora");
  assert.equal(a.son("giren")?.yeni, true);
});

test("dokuz yer dolunca sıra; kalkanın yerine sıradaki oturur; oda 69 kişide dolar", async () => {
  const m = salonKur();
  const hepsi = Array.from({ length: SALON_KOLTUK + 1 }, (_, i) => gir(m, `o${i}`));
  for (const s of hepsi) { await yolla(m, s, { t: "otur" }); m.ileri(1); }
  const d = hepsi[0]!.son("durum")!.masa;
  assert.equal(d.koltuklar.length, 9);
  assert.ok(d.koltuklar.every(Boolean));
  assert.equal(d.masaBasi, "o0", "ilk oturan baş köşede");
  assert.deepEqual(d.sira.map((p) => p.hesap), ["o9"]);
  await yolla(m, hepsi[3]!, { t: "kalk" });
  assert.equal(hepsi[0]!.son("durum")!.masa.koltuklar[3]?.hesap, "o9");
  for (let i = hepsi.length; i < SALON_KOLTUK + SALON_DINLEYICI_EN_COK; i++) gir(m, `o${i}`);
  const engel = baglanmaEngeli(m.baglam(), bilet("fazla"), undefined);
  assert.equal(engel && engel.hata, "masa_kalabalik");
});

test("salonda ilk gelenin yetkisi yok: atamaz, sesini kesemez, ayar değiştiremez, davet edemez", async () => {
  const m = salonKur({ sesYapilandi: true });
  const a = gir(m, "ali"), b = gir(m, "bora");
  await yolla(m, a, { t: "otur" });
  await yolla(m, b, { t: "otur" });
  for (const v of [{ t: "at", hedef: "bora" }, { t: "sesKapat", hedef: "bora" }, { t: "ayar", kilitli: true }, { t: "ayar", tur: "ozel" }, { t: "davet", hedef: "bora" }, { t: "oneAl", hedef: "bora" }]) {
    m.ileri(1);
    a.giden.length = 0;
    await yolla(m, a, v);
    assert.equal(a.son("hata")?.hata, "yetki_yok", JSON.stringify(v));
  }
  assert.equal(b.kapanis, null);
});

test("hancı salonda: baş köşeyi alır (oturan yer değiştirir), kilitler, söz verir, ses keser, çıkarır", async () => {
  const m = salonKur({ sesYapilandi: true, hanci: async () => basarili({}) });
  const a = gir(m, "ali"), h = gir(m, "hanci", { hanci: true }), c = gir(m, "cem");
  await yolla(m, a, { t: "otur" });
  await yolla(m, h, { t: "otur" });
  const k = h.son("durum")!.masa.koltuklar;
  assert.deepEqual([k[0]?.hesap, k[1]?.hesap], ["hanci", "ali"]);
  await yolla(m, h, { t: "ayar", kilitli: true });
  await yolla(m, c, { t: "otur" });
  assert.equal(c.son("hata")?.hata, "masa_kilitli");
  await yolla(m, c, { t: "yaz", metin: "yine de yazarım" });
  assert.equal(a.son("ileti")?.metin, "yine de yazarım", "kilit yazmayı kapatmaz");
  await yolla(m, c, { t: "sozIste" });
  assert.deepEqual(h.son("sesDurum")?.ses.soz.map((p) => p.hesap), ["cem"]);
  await yolla(m, a, { t: "sozVer", hedef: "cem" });
  assert.equal(a.son("hata")?.hata, "yetki_yok");
  await yolla(m, h, { t: "sozVer", hedef: "cem" });
  assert.equal(h.son("durum")!.masa.koltuklar[2]?.hesap, "cem");
  await yolla(m, h, { t: "sesKapat", hedef: "cem" });
  assert.deepEqual(sesDurumu(m.baglam(), kayitlar(m.baglam().soketler)).kapali, ["cem"]);
  await yolla(m, h, { t: "at", hedef: "ali" });
  assert.equal(a.kapanis?.[0], 4004);
  assert.equal(h.son("cikan")?.hesap, "ali");
});

test("saz: yalnız oturan ozan, salonda, aralıklı; ödül alanı yok; masada olmaz", async () => {
  const m = salonKur();
  const o = gir(m, "ozan", { ozan: true }), a = gir(m, "ali");
  await yolla(m, a, { t: "saz" });
  assert.equal(a.son("hata")?.hata, "yetki_yok");
  await yolla(m, o, { t: "saz" });
  assert.equal(o.son("hata")?.hata, "oturmuyor");
  await yolla(m, o, { t: "otur" });
  await yolla(m, o, { t: "saz" });
  assert.deepEqual(Object.keys(a.son("saz")!).sort(), ["ad", "ezgi", "hesap", "t", "zaman"]);
  await yolla(m, o, { t: "saz" });
  assert.equal(o.son("hata")?.hata, "hiz_siniri");
  // Çıkıp girmek aralığı sıfırlamaz.
  cik(m, o);
  const o2 = gir(m, "ozan", { ozan: true });
  await yolla(m, o2, { t: "otur" });
  await yolla(m, o2, { t: "saz" });
  assert.equal(o2.son("hata")?.hata, "hiz_siniri");
  m.ileri(SAZ_ARALIK_MS);
  await yolla(m, o2, { t: "saz" });
  assert.equal(a.hepsi("saz").length, 2);
  const masa = sahteMasa();
  const x = gir(masa, "ozan", { ozan: true });
  await yolla(masa, x, { t: "saz" });
  assert.equal(x.son("hata")?.hata, "yetki_yok");
});

test("kaldırılan sahne/atışma iletileri ve salonda oyun açma reddedilir", async () => {
  const m = salonKur(), masa = sahteMasa();
  for (const [oda, s] of [[m, gir(m, "ali")], [masa, gir(masa, "ali")]] as const) {
    for (const t of ["sahneAc", "sahneKapat", "kita", "oy", "atismaKapat"]) {
      s.giden.length = 0;
      await yolla(oda, s, { t, metin: "x", hedef: "bora" });
      assert.equal(s.son("hata")?.hata, "gecersiz_istek", t);
    }
  }
  await yolla(m, m.soketler[0]!, { t: "otur" });
  await yolla(m, m.soketler[0]!, { t: "oyunAc", oyun: "canak" });
  assert.equal(m.soketler[0]!.son("hata")?.hata, "gecersiz_istek");
});

test("boş salonda dört NPC oturur görünür; her oyuncuyla biri azalır", async () => {
  const AD = { tr: "Hasan", en: "Hasan", es: "Hasan", pt: "Hasan", ar: "حسن", ru: "Хасан" };
  const npc: NpcMudavim[] = Array.from({ length: 5 }, (_, i) => ({ id: `n${i + 1}`, adlar: AD, soz: { k: "onl.han.npc.s1" } }));
  const m = salonKur({ npc });
  const a = gir(m, "ali");
  assert.equal(a.son("hosgeldin")?.masa.npc?.length, NPC_SALON_EN_COK);
  await yolla(m, a, { t: "otur" });
  assert.equal(a.son("durum")?.masa.npc?.length, NPC_SALON_EN_COK - 1);
});

test("özel masa: kurulur ve kuranı bekler; davetsiz oturamaz; araya giren ayrılınca davet silinmez; süre dolunca açılır", async () => {
  const m = sahteMasa();
  const r = masaKur(m.baglam(), "ali", ["bora", "bora", "ali"]);
  assert.deepEqual(r, { ok: true, deger: { davet: ["bora"] } });
  const baska = masaKur(m.baglam(), "cem", []);
  assert.equal(!baska.ok && baska.hata, "masa_mesgul", "tutulmuş masa başkasına verilmez");
  const c = gir(m, "cem");
  assert.equal("kur" in c.son("hosgeldin")!.masa.ayar, false, "kurulum kaydı istemciye gitmez");
  await yolla(m, c, { t: "otur" });
  assert.equal(c.son("hata")?.hata, "davet_gerekli");
  cik(m, c);
  assert.equal(m.ayar.tur, "ozel");
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  assert.equal(m.ayar.kur, undefined);
  assert.equal(a.son("durum")!.masa.masaBasi, "ali");
  // Çağrı: masa başı ekler; sonra boşalınca her şey açığa döner.
  assert.deepEqual(masayaCagir(m.baglam(), "ali", ["deniz"]), { ok: true, deger: { davet: ["deniz"] } });
  assert.deepEqual(m.ayar.davet, ["ali", "bora", "deniz"]);
  const b = gir(m, "bora");
  await yolla(m, b, { t: "otur" });
  const yetkisiz = masayaCagir(m.baglam(), "bora", ["efe"]);
  assert.equal(!yetkisiz.ok && yetkisiz.hata, "yetki_yok");
  cik(m, a);
  cik(m, b);
  assert.deepEqual([m.ayar.tur, m.ayar.davet], ["acik", undefined]);

  // Kuranı hiç gelmeyen masa.
  assert.ok(masaKur(m.baglam(), "ali", []).ok);
  m.ileri(KUR_SURE_MS + 1);
  bayatKurulumTemizle(m.baglam());
  assert.deepEqual([m.ayar.tur, m.ayar.davet, m.ayar.kur], ["acik", undefined, undefined]);
  assert.equal(ozet(1, [], m.ayar).ayar.tur, "acik");
  const salon = masaKur(salonKur().baglam(), "ali", []);
  assert.equal(!salon.ok && salon.hata, "masa_gecersiz");
});
