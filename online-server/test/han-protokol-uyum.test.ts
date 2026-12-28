// Han masası WebSocket/ses protokol uyumu: sunucunun masa çekirdeğinin (src/han/masa.ts) ürettiği HER çerçeve, mobil
// istemcinin gerçek ayrıştırıcısından (mobile/lib/online/han-veri.ts `sunucuIletisiCoz`, esbuild ile derlenir) geçer.
// İstemci bir çerçeveyi düşürürse (undefined) masa ekranı o güncellemeyi sessizce kaçırır: test burada düşer. Yeni masa
// iletileri dahil: hancı moderasyonu (rozet, hancı kilidi, hancının çıkarması/ses kesmesi), NPC müdavimler, ses durumu,
// salon, masa oyunu ve kapanış kodları (4001–4006; 4006 hesap silindi).
import test from "node:test";
import assert from "node:assert/strict";
import { KAPANIS, SALON_NO } from "../src/han/kurallar.ts";
import { baglan, hesabiCikar, iletiIsle, masaDavetiIlet } from "../src/han/masa.ts";
import type { NpcMudavim } from "../src/han/npc-mudavim.ts";
import type { SunucuIletisi } from "../src/han/tipler.ts";
import { basarili } from "../src/tipler.ts";
import { bilet, sahteMasa, sahteSoket, type SahteSoket } from "./han-yardimci.ts";
import { istemciDerle, type IstemciPaketi } from "./istemci-uyum/derle.ts";

const I: IstemciPaketi | null = await istemciDerle();
const ATLA = I ? false : "mobile/node_modules (esbuild) yok";

const AD = { tr: "Hasan Usta", en: "Hasan Usta", es: "Hasan Usta", pt: "Hasan Usta", ar: "حسن", ru: "Хасан" };
const NPC: NpcMudavim[] = [
  { id: "n12", adlar: AD, soz: { k: "onl.han.npc.s3" } },
  { id: "n40", adlar: AD, soz: { k: "onl.han.npc.y.hanYemin", p: "Ali" } },
];

test("masa çekirdeğinin bütün çerçeveleri istemci ayrıştırıcısından geçer (hancı, NPC, ses, salon, oyun)", { skip: ATLA }, async () => {
  const m = sahteMasa({ hanci: async () => basarili({}), npc: NPC });
  const soketler: SahteSoket[] = [];
  const gir = (h: string, hanci = false) => {
    const s = sahteSoket();
    const b = bilet(h, h.toUpperCase());
    if (hanci) b.plaka.hanci = true;
    b.plaka.kisi = "o12";
    b.plaka.nam = 40;
    baglan(m.baglam(), s, b);
    m.soketler.push(s);
    soketler.push(s);
    return s;
  };
  const yolla = (s: SahteSoket, v: unknown) => iletiIsle(m.baglam(), s, JSON.stringify(v));
  // İstemcinin gönderdiği biçimler (han-soket.ts useMasa) sunucuda tanınır.
  const a = gir("ali");
  const v = gir("veli");
  const h = gir("hanci", true);
  await yolla(a, { t: "otur" });
  m.ileri(1);
  await yolla(v, { t: "otur", koltuk: 3 });
  await yolla(a, { t: "yaz", metin: "Selam!" });
  await yolla(v, { t: "sustur", hedef: "ali" });
  await yolla(v, { t: "susturKaldir", hedef: "ali" });
  await yolla(a, { t: "ayar", kavgaYasak: true });
  await yolla(h, { t: "ayar", kilitli: true });
  await yolla(h, { t: "ayar", kilitli: false });
  await yolla(h, { t: "sesKapat", hedef: "veli" });
  await yolla(h, { t: "sesAc", hedef: "veli" });
  await yolla(h, { t: "sozIste" });
  await yolla(a, { t: "sozVer", hedef: "hanci", kabul: false });
  await yolla(a, { t: "rapor", hedef: "veli", neden: "kufur", istekNo: "uyum-00000001" });
  await yolla(a, { t: "oyunAc", oyun: "canak" });
  await yolla(a, { t: "oyunKapat" });
  await yolla(v, { t: "bilinmeyen" });
  await yolla(h, { t: "at", hedef: "veli" });
  // 4006: hesap silindi.
  hesabiCikar(m.baglam(), "ali", KAPANIS.hesapSilindi, "hesap_silindi");

  // Salon: giren, çıkan, ayakta yazan, saz ve masa çağrısı.
  const salon = sahteMasa({ npc: NPC }, SALON_NO);
  const salona = (ad: string, ozan = false) => {
    const s = sahteSoket();
    const b = bilet(ad, ad.toUpperCase());
    if (ozan) b.plaka.ozan = true;
    baglan(salon.baglam(), s, b);
    salon.soketler.push(s);
    soketler.push(s);
    return s;
  };
  const z = salona("zeyneb", true);
  const c = salona("cem");
  await iletiIsle(salon.baglam(), c, JSON.stringify({ t: "yaz", metin: "Selam herkese" }));
  await iletiIsle(salon.baglam(), z, JSON.stringify({ t: "otur" }));
  await iletiIsle(salon.baglam(), z, JSON.stringify({ t: "saz" }));
  assert.equal(await masaDavetiIlet(salon.baglam(), "zeyneb", 2, ["cem"]), 1);
  hesabiCikar(salon.baglam(), "cem", KAPANIS.baskaMasa, "baska_masa");

  const tumu: SunucuIletisi[] = soketler.flatMap((s) => s.giden);
  // Anons MasaDO'nun iç yolundan gelir (masa çekirdeği üretmez): biçimi burada kurulur, tür denetimi tsc'dedir.
  const anons: SunucuIletisi[] = [
    { t: "anons", anons: { tur: "ziyafet", kim: "ali", oge: "ziyafet", zaman: m.simdi } },
    { t: "anons", anons: { tur: "ikram", kim: "ali", hedef: "veli", oge: "serbet", zaman: m.simdi } },
  ];
  const dusen: string[] = [];
  for (const f of [...tumu, ...anons]) {
    const c = I.hanSunucuIletisiCoz(JSON.stringify(f));
    if (!c || c.t !== f.t) dusen.push(JSON.stringify(f).slice(0, 240));
  }
  assert.deepEqual(dusen, [], "istemci ayrıştırıcısı sunucu çerçevesini düşürdü");
  const turler = new Set(tumu.map((f) => f.t));
  for (const t of ["hosgeldin", "durum", "ileti", "olay", "sesDurum", "sessiz", "hata", "rapor", "oyun", "giren", "cikan", "saz", "masaDaveti"]) {
    assert.ok(turler.has(t as SunucuIletisi["t"]), `çerçeve türü sınanmadı: ${t}`);
  }
  // Yeni alanlar istemcide korunur: NPC listesi, hancı rozeti, hancı kilidi, hancının çıkarması.
  const hg = I.hanSunucuIletisiCoz(JSON.stringify(a.giden.find((f) => f.t === "hosgeldin")));
  assert.equal(hg.masa.npc.length, 2);
  assert.equal(hg.masa.npc[1].soz.p, "Ali");
  const sg = I.hanSunucuIletisiCoz(JSON.stringify(c.giden.find((f) => f.t === "hosgeldin")));
  assert.deepEqual([sg.kisiler.length, sg.masa.koltuklar.length], [2, 9], "salonda herkes ve dokuz yer");
  const hh = I.hanSunucuIletisiCoz(JSON.stringify(h.giden.find((f) => f.t === "hosgeldin")));
  assert.equal(hh.ben.hanci, true);
  const kilit = tumu.find((f) => f.t === "durum" && f.masa.ayar.hk);
  assert.ok(kilit, "hancı kilidi durumu yayınlandı");
  assert.equal(I.hanSunucuIletisiCoz(JSON.stringify(kilit)).masa.ayar.hk, true);
  const atma = tumu.find((f) => f.t === "olay" && f.olay.tur === "atma");
  assert.equal(atma && I.hanSunucuIletisiCoz(JSON.stringify(atma)).olay.hanci, true);
  // Ayrıştırıcı bozuk NPC'yi (hesap biçimli kimlik, yabancı anahtar) kabul etmez.
  const bozuk = { t: "durum", masa: { ...hg.masa, npc: [{ id: "abc", adlar: AD, soz: { k: "onl.h.genel" } }] } };
  assert.equal(I.hanSunucuIletisiCoz(JSON.stringify(bozuk)), undefined);
});

test("kapanış kodları istemciyle aynı (4006 hesap silindi dahil); istemci bunlarda yeniden bağlanmaz", { skip: ATLA }, () => {
  assert.deepEqual({ ...I.HAN_KAPANIS }, { ...KAPANIS });
  assert.equal(KAPANIS.hesapSilindi, 4006);
});
