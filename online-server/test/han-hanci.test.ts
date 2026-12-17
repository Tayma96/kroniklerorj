// Hancı moderasyonu (yayın öncesi 2. tur): masa yetkisi, hancı yolu (çıkarma, ses, kilit), masa başıyla öncelik,
// kapı reddi (yetki, korunan hesap, hız sınırı), pano ilanı kaldırma ve yönetim kaydı.
import test from "node:test";
import assert from "node:assert/strict";
import { HANCI_MOD_SINIRI, hanMasaYetkilisi } from "../src/han/hanci.ts";
import { baglan, iletiIsle } from "../src/han/masa.ts";
import { ilanEkle, ilanSil, type PanoKaydi } from "../src/han/pano.ts";
import { HANCI_HIZ, KORUNAN, hanciKontrol, korunanYaz, masaAtmaKaydet, masaKayitlari } from "../src/han/y1-kayit.ts";
import { isletmeKimligi } from "../src/mulk/kurallar.ts";
import type { MulkDefteri } from "../src/mulk/tapu.ts";
import { basarili, hata, type Sonuc } from "../src/tipler.ts";
import { bilet, sahteMasa, sahteSoket, type SahteSoket } from "./han-yardimci.ts";
import { doDepo } from "../src/depo.ts";
import { sahteDepolama } from "./yardimci.ts";

const bellekDepo = () => doDepo(sahteDepolama() as never);

type Masa = ReturnType<typeof sahteMasa>;

function gir(m: Masa, hesap: string, hanci = false): SahteSoket {
  const s = sahteSoket();
  const b = bilet(hesap, hesap.toUpperCase());
  if (hanci) b.plaka.hanci = true;
  baglan(m.baglam(), s, b);
  m.soketler.push(s);
  return s;
}

const yolla = (m: Masa, s: SahteSoket, ileti: unknown) => iletiIsle(m.baglam(), s, JSON.stringify(ileti));

/** Kapı: yetkili kümesi ve korunanlar (YerlesimDO + YonetimDO yerine). */
function kapi(yetkili: Set<string>, korunan = new Set<string>()) {
  const cagri: { kim: string; hedef?: string; tur: string }[] = [];
  const f = async (kim: string, hedef: string | undefined, tur: string): Promise<Sonuc<unknown>> => {
    cagri.push({ kim, ...(hedef ? { hedef } : {}), tur });
    if (!yetkili.has(kim)) return hata("yetki_yok");
    if (hedef && (yetkili.has(hedef) || korunan.has(hedef))) return hata("korunan_hesap");
    return basarili({});
  };
  return { f, cagri };
}

test("hanMasaYetkilisi: tapu sahibi, vekil ve masa yetkili çalışan; diğer yetki ve NPC hanı değil", () => {
  const isl = isletmeKimligi("kizilca", "han", 2);
  const md = { t: { [isl]: { s: "o1", y: { py: [["o2", ["masa"]], ["o3", ["vekalet"]], ["o4", ["kasa", "musteri"]]] } } } } as unknown as MulkDefteri;
  assert.equal(hanMasaYetkilisi(md, "kizilca", 2, "o1"), true);
  assert.equal(hanMasaYetkilisi(md, "kizilca", 2, "o2"), true);
  assert.equal(hanMasaYetkilisi(md, "kizilca", 2, "o3"), true);
  assert.equal(hanMasaYetkilisi(md, "kizilca", 2, "o4"), false, "masa yetkisi yok");
  assert.equal(hanMasaYetkilisi(md, "kizilca", 2, "o9"), false);
  assert.equal(hanMasaYetkilisi(md, "kizilca", 1, "o1"), false, "başka han (NPC hanı) tapusuz");
  assert.equal(hanMasaYetkilisi(undefined, "kizilca", 2, "o1"), false);
});

test("hancı masa başı olmadan oyuncuyu çıkarır: olay hancı işaretli, kapıdan geçer; kendini hedefleyemez", async () => {
  const k = kapi(new Set(["hanci"]));
  const m = sahteMasa({ hanci: k.f });
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  const h = gir(m, "hanci", true);
  assert.equal(h.son("hosgeldin")?.ben.hanci, true, "plakada hancı rozeti");
  await yolla(m, h, { t: "at", hedef: "hanci" });
  assert.equal(h.son("hata")?.hata, "kendi_hedef");
  await yolla(m, h, { t: "at", hedef: "ali" });
  assert.equal(m.atmalar.length, 1);
  assert.equal(m.atmalar[0]?.hanci, true);
  assert.equal(a.kapanis?.[0], 4004);
  assert.deepEqual(k.cagri.at(-1), { kim: "hanci", hedef: "ali", tur: "at" });
});

test("hancı yolu kapıdan reddedilirse (yetki alınmış, korunan hesap, hız) işlem olmaz", async () => {
  const k = kapi(new Set(["hanci"]), new Set(["kurucu"]));
  const m = sahteMasa({ hanci: k.f });
  const kur = gir(m, "kurucu");
  const eski = gir(m, "eskiHanci", true); // bilet rozetli ama yetkisi alınmış
  gir(m, "hanci", true);
  const v = gir(m, "veli");
  await yolla(m, eski, { t: "at", hedef: "veli" });
  assert.equal(eski.son("hata")?.hata, "yetki_yok");
  const h = m.soketler[2]!;
  await yolla(m, h, { t: "at", hedef: "kurucu" });
  assert.equal(h.son("hata")?.hata, "korunan_hesap");
  assert.equal(m.atmalar.length, 0);
  assert.equal(kur.kapanis, null);
  assert.equal(v.kapanis, null);
});

test("sıradan oyuncu (rozetsiz, masa başı değil) hancı komutlarını kullanamaz; kapı çağrılmaz", async () => {
  const k = kapi(new Set(["veli"]));
  const m = sahteMasa({ hanci: k.f });
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  m.ileri(1);
  const v = gir(m, "veli");
  await yolla(m, v, { t: "otur" });
  for (const ileti of [{ t: "at", hedef: "ali" }, { t: "sesKapat", hedef: "ali" }, { t: "ayar", kilitli: true }]) {
    await yolla(m, v, ileti);
    assert.equal(v.son("hata")?.hata, "yetki_yok");
  }
  assert.equal(k.cagri.length, 0);
});

test("masa başı han yetkilisini çıkaramaz ve sesini kesemez; hancı başka yetkiliyi hedefleyemez", async () => {
  const k = kapi(new Set(["hanci", "ozan"]));
  const m = sahteMasa({ hanci: k.f });
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  m.ileri(1);
  const h = gir(m, "hanci", true);
  await yolla(m, h, { t: "otur" });
  const o = gir(m, "ozan", true);
  await yolla(m, a, { t: "at", hedef: "hanci" });
  assert.equal(a.son("hata")?.hata, "korunan_hesap");
  await yolla(m, a, { t: "sesKapat", hedef: "hanci" });
  assert.equal(a.son("hata")?.hata, "korunan_hesap");
  await yolla(m, h, { t: "at", hedef: "ozan" });
  assert.equal(h.son("hata")?.hata, "korunan_hesap");
  assert.equal(o.kapanis, null);
  assert.equal(m.atmalar.length, 0);
});

test("hancı ses keser: masa başı açamaz, hancı açar; kayıt yazılır", async () => {
  const k = kapi(new Set(["hanci"]));
  const m = sahteMasa({ hanci: k.f });
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  m.ileri(1);
  const v = gir(m, "veli");
  await yolla(m, v, { t: "otur" });
  const h = gir(m, "hanci", true);
  await yolla(m, h, { t: "sesKapat", hedef: "veli" });
  assert.equal(v.ek()?.sm, 1);
  assert.equal(v.ek()?.smh, 1);
  assert.deepEqual(h.son("sesDurum")?.ses.kapali, ["veli"]);
  await yolla(m, a, { t: "sesAc", hedef: "veli" });
  assert.equal(a.son("hata")?.hata, "yetki_yok", "hancının kestiği ses masa başınca açılmaz");
  assert.equal(v.ek()?.sm, 1);
  await yolla(m, h, { t: "sesAc", hedef: "veli" });
  assert.equal(v.ek()?.sm, undefined);
  assert.equal(v.ek()?.smh, undefined);
  assert.deepEqual(m.hanciKayitlari.map((x) => x.tur), ["sesKapat", "sesAc"]);
  // Masa başının kendi kestiği sesi yine kendisi açar (mevcut yetki sürer).
  await yolla(m, a, { t: "sesKapat", hedef: "veli" });
  assert.equal(v.ek()?.smh, undefined);
  await yolla(m, a, { t: "sesAc", hedef: "veli" });
  assert.equal(v.ek()?.sm, undefined);
});

test("hancı kilidi: masa başı açamaz, masa boşalınca sürer, hancı açınca sıradakiler oturur", async () => {
  const k = kapi(new Set(["hanci"]));
  const m = sahteMasa({ hanci: k.f });
  const a = gir(m, "ali");
  await yolla(m, a, { t: "otur" });
  const h = gir(m, "hanci", true);
  await yolla(m, h, { t: "ayar", kilitli: true });
  assert.equal(m.ayar.kilitli, true);
  assert.equal(m.ayar.hk, true);
  await yolla(m, a, { t: "ayar", kilitli: false });
  assert.equal(a.son("hata")?.hata, "yetki_yok");
  // Masa başı öteki ayarları değiştirebilir (kilide dokunmadan).
  await yolla(m, a, { t: "ayar", kavgaYasak: true });
  assert.equal(m.ayar.kavgaYasak, true);
  assert.equal(m.ayar.kilitli, true);
  await yolla(m, a, { t: "kalk" });
  assert.equal(m.ayar.kilitli, true, "boş masada hancı kilidi sürer");
  assert.equal(m.ayar.kavgaYasak, false, "masa başı ayarı boşalınca sıfırlanır");
  const v = gir(m, "veli");
  await yolla(m, v, { t: "otur" });
  assert.equal(v.son("hata")?.hata, "masa_kilitli");
  await yolla(m, h, { t: "ayar", kilitli: false });
  assert.equal(m.ayar.kilitli, false);
  assert.equal(m.ayar.hk, undefined);
  assert.deepEqual(m.hanciKayitlari.map((x) => x.tur), ["kilit", "kilitAc"]);
  // Aynı ayarın tekrarı kapıya gitmez (idempotent).
  const once = k.cagri.length;
  await yolla(m, h, { t: "ayar", kilitli: false });
  assert.equal(k.cagri.length, once);
});

test("pano: hancı kendi hanının ilanını kaldırır, başka yetkilinin ilanını ve başka hanınkini kaldıramaz", () => {
  const p: PanoKaydi = { n: 0, l: [] };
  const z = 1_800_000_000_000;
  const i1 = ilanEkle(p, { o: "o5", ad: "Ali", t: "is", m: "iş var" }, z, 2);
  const i2 = ilanEkle(p, { o: "o2", ad: "Ozan", t: "ozan", m: "şiir" }, z, 2);
  const i3 = ilanEkle(p, { o: "o6", ad: "Veli", t: "is", m: "başka han" }, z, 1);
  const hanci = { hanciMi: (h: number) => h === 2, yetkiliMi: (o: string, h: number) => h === 2 && (o === "o1" || o === "o2") };
  assert.equal(ilanSil(p, "o9", `p${i1.i}`).ok, false, "yetkisiz");
  const r = ilanSil(p, "o1", `p${i2.i}`, hanci);
  assert.equal(!r.ok && r.hata, "korunan_hesap");
  const r3 = ilanSil(p, "o1", `p${i3.i}`, hanci);
  assert.equal(!r3.ok && r3.hata, "yetki_yok");
  assert.equal(ilanSil(p, "o1", `p${i1.i}`, hanci).ok, true);
  assert.deepEqual(p.l.map((x) => x.i), [i2.i, i3.i]);
});

test("YonetimDO kapısı: korunan hedef reddedilir, hız sınırı dolar, kurucu sınırsız; kayıt panelde listelenir", async () => {
  const depo = bellekDepo();
  const z = 1_800_000_000_000;
  await korunanYaz(depo, "kurucuHesap", "kurucu");
  await korunanYaz(depo, "modHesap", "moderator");
  assert.equal((await hanciKontrol(depo, "h1", "modHesap", z)).ok, false);
  const r = await hanciKontrol(depo, "h1", "kurucuHesap", z);
  assert.equal(!r.ok && r.hata, "korunan_hesap");
  assert.equal((await hanciKontrol(depo, "h1", "", z)).ok, true, "hedefsiz işlem (kilit)");
  for (let i = 3; i < HANCI_MOD_SINIRI; i++) assert.equal((await hanciKontrol(depo, "h1", "ali", z)).ok, true);
  const dolu = await hanciKontrol(depo, "h1", "ali", z);
  assert.equal(!dolu.ok && dolu.hata, "hiz_siniri");
  assert.equal((await hanciKontrol(depo, "h1", "ali", z + 60 * 60 * 1000)).ok, true, "yeni pencere");
  for (let i = 0; i < HANCI_MOD_SINIRI + 3; i++) assert.equal((await hanciKontrol(depo, "kurucuHesap", "ali", z)).ok, true, "kurucu sınırsız");
  assert.ok(await depo.al(HANCI_HIZ + "h1"));
  // Rol kalkınca korunma düşer.
  await korunanYaz(depo, "modHesap", undefined);
  assert.equal(await depo.al(KORUNAN + "modHesap"), undefined);

  await masaAtmaKaydet(depo, { masa: "masa:a:han:1", kim: "bas", hedef: "x", olay: 3, zaman: z });
  await masaAtmaKaydet(depo, { masa: "pano:a:2", kim: "h1", hedef: "y", olay: 0, zaman: z, tur: "ilanKaldir", yetki: "hanci" });
  await masaAtmaKaydet(depo, { masa: "masa:a:han:1", kim: "h1", hedef: "", olay: 0, zaman: z, tur: "uydurma" });
  const l = await masaKayitlari(depo, undefined);
  assert.ok(l.ok);
  assert.equal(l.deger.toplam, 3);
  assert.deepEqual(l.deger.kayitlar.map((k) => [k.no, k.tur ?? "at", k.yetki ?? "masaBasi"]), [[3, "at", "masaBasi"], [2, "ilanKaldir", "hanci"], [1, "at", "masaBasi"]]);
  assert.equal((await masaKayitlari(depo, "x")).ok, false);
});
