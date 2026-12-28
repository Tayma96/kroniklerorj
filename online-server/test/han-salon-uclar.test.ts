// Hanın salonu uçtan uca: gerçek Worker yönlendiricisi + gerçek DO sınıfları, sahte hibernation soketleri.
// Salona giriş, ayakta yazma ve ikram, özel masa kurma/çağırma, tek oda kuralı, eski kayıtların göçü ve yayın yükü.
import test from "node:test";
import assert from "node:assert/strict";
import { DOLULUK_AYAR } from "../src/masa-do.ts";
import isleyici, { DunyaDO, HesapDO, MasaDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import { KAPANIS, SALON_DINLEYICI_EN_COK, SALON_KOLTUK, SALON_NO } from "../src/han/kurallar.ts";
import { BILET_BASLIGI } from "../src/han/ic.ts";
import type { MasaBileti } from "../src/han/tipler.ts";
import type { Env } from "../src/tipler.ts";
import { hibernasyonlu, sahteAraclar, type SahteWebSoket } from "./han-yardimci.ts";
import { takmaKimlik } from "../src/takma.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks, type TestAnahtari } from "./yardimci.ts";

// Doluluk bildirimi birleştirilmeden gitsin (salondaki kişi sayısı han listesinde beklenmeden görünsün).
DOLULUK_AYAR.gecikmeMs = 0;

type Yanit = { durum: number; govde: Record<string, any> };

let sayac = 0;
const no = (): string => `salon-${String(++sayac).padStart(8, "0")}`;
let ortakAnahtar: TestAnahtari | undefined;

async function kur() {
  ortakAnahtar ??= await rsaAnahtari("kid-salon");
  const anahtar = ortakAnahtar;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  const araclar = sahteAraclar();
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as Env;
  const hesap = sahteAdAlani((ctx) => new HesapDO(ctx, env));
  const masa = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), env, araclar));
  const yonetim = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  const dunya = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  const yerlesim = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  Object.assign(env, { HESAP: hesap, MASA: masa, YONETIM: yonetim, DUNYA: dunya, YERLESIM: yerlesim });
  const simdi = Date.now();
  const cagir = async (yontem: string, yol: string, s: { govde?: unknown; oturum?: string; baslik?: Record<string, string> } = {}): Promise<Yanit> => {
    const basliklar: Record<string, string> = { ...s.baslik };
    if (s.oturum) basliklar.authorization = `Bearer ${s.oturum}`;
    if (s.govde !== undefined) basliklar["content-type"] = "application/json";
    const y = await isleyici.fetch(
      new Request(`https://kronikler-online.test${yol}`, { method: yontem, headers: basliklar, body: s.govde === undefined ? null : JSON.stringify(s.govde) }),
      env,
    );
    return { durum: y.status, govde: (await y.json()) as Record<string, any> };
  };
  const oyuncu = async (sub: string, ad: string) => {
    const t = await jwtImzala(anahtar, googleYuku(simdi, { sub, given_name: ad }));
    const g = await cagir("POST", "/v1/giris", { govde: { idToken: t } });
    const oturum = g.govde.oturum as string;
    const p = await cagir("POST", "/v1/profil", { oturum, govde: { ad, cinsiyet: "kadın", yerlesim: "kizilca", istekNo: no() } });
    assert.equal(p.durum, 200, `profil ${ad}`);
    return { oturum, hesap: p.govde.hesapId as string, takma: takmaKimlik(p.govde.hesapId as string) };
  };
  /** Bağlanır; yükseltme başarılıysa sunucu ucunu döndürür. */
  const baglan = async (oturum: string, masaNo: number | string = 1) => {
    const once = araclar.sunucular.length;
    const y = await cagir("GET", `/v1/han/masa/${masaNo}/baglan`, { oturum, baslik: { upgrade: "websocket" } });
    return { y, soket: araclar.sunucular.length > once ? araclar.sunucular.at(-1)! : undefined };
  };
  const masaOrnegi = (ad: string) => {
    const k = masa.ornekler.get(masa.idFromName(ad).toString());
    assert.ok(k, ad);
    return k;
  };
  const yolla = (soket: SahteWebSoket, ileti: unknown, masaNo = 90) => masaOrnegi(`masa:kizilca:menzil:${masaNo}`).ornek.webSocketMessage(soket, JSON.stringify(ileti));
  const tumDepolar = () =>
    [hesap, masa, yonetim, dunya, yerlesim].flatMap((ns) => [...ns.ornekler.values()].map((o) => JSON.stringify([...o.depolama.veri.entries()])));
  return { env, cagir, oyuncu, baglan, yolla, masaOrnegi, tumDepolar };
}

test("salon: liste özeti, giriş, ayakta yazma ve ikram, özel masa kurma ve çağırma, tek oda kuralı", async () => {
  const { cagir, oyuncu, baglan, yolla, tumDepolar } = await kur();
  const ayse = await oyuncu("150000000000000000101", "Ayşe");
  const bora = await oyuncu("150000000000000000102", "Bora");
  const cem = await oyuncu("150000000000000000103", "Cem");

  const a = (await baglan(ayse.oturum, SALON_NO)).soket!;
  const b = (await baglan(bora.oturum, SALON_NO)).soket!;
  const c = (await baglan(cem.oturum, SALON_NO)).soket!;
  assert.equal(a.son("hosgeldin")?.masa.koltuklar.length, SALON_KOLTUK);
  assert.deepEqual(c.son("hosgeldin")?.kisiler?.map((k) => k.ad), ["Ayşe", "Bora", "Cem"]);
  assert.equal(a.son("giren")?.kisi.ad, "Cem");

  const liste = await cagir("GET", "/v1/han", { oturum: ayse.oturum });
  assert.deepEqual(liste.govde.salon, { no: SALON_NO, koltuk: SALON_KOLTUK, dinleyici: SALON_DINLEYICI_EN_COK, kisi: 3 });
  assert.equal(liste.govde.masalar.length, 2, "eski istemcinin masa listesi değişmedi");
  assert.equal(liste.govde.hanlar[0].masa.salon, 3);

  // Ayakta yazar, ayakta ikram eder.
  await yolla(b, { t: "yaz", metin: "gizli söz 9917" });
  assert.equal(a.son("ileti")?.metin, "gizli söz 9917");
  for (const d of tumDepolar()) assert.equal(d.includes("9917"), false);
  const ikram = await cagir("POST", "/v1/han/ikram", { oturum: bora.oturum, govde: { masa: SALON_NO, hedef: ayse.takma, ikram: "ekmek", istekNo: no() } });
  assert.equal(ikram.durum, 200, JSON.stringify(ikram.govde));
  assert.equal(c.son("anons")?.anons.oge, "ekmek");
  // Butonlu masa eylemi salonda yoktur; kaldırılan atışma da.
  const eylem = await cagir("POST", "/v1/han/eylem", { oturum: ayse.oturum, govde: { masa: SALON_NO, tur: "ittifak", hedef: bora.takma, istekNo: no() } });
  assert.equal(eylem.govde.hata, "masa_gecersiz");
  const atisma = await cagir("POST", "/v1/han/eylem", { oturum: ayse.oturum, govde: { masa: 1, tur: "atisma", hedef: bora.takma, istekNo: no() } });
  assert.equal(atisma.govde.hata, "eylem_gecersiz");

  // Masa kur: Bora çağrılır, Cem çağrılmaz; aynı istekNo ikinci masa tutmaz.
  const govde = { davet: [bora.takma, takmaKimlik("f".repeat(64))], ucret: 4, istekNo: no() };
  const k = await cagir("POST", "/v1/han/masa/kur", { oturum: ayse.oturum, govde });
  assert.deepEqual([k.durum, k.govde.masa, k.govde.davetli], [200, 1, 1], JSON.stringify(k.govde));
  assert.deepEqual((await cagir("POST", "/v1/han/masa/kur", { oturum: ayse.oturum, govde })).govde, k.govde);
  assert.deepEqual([b.son("masaDaveti")?.ad, b.son("masaDaveti")?.masa], ["Ayşe", 1]);
  assert.equal(c.son("masaDaveti"), undefined);
  const davetli = (await cagir("GET", "/v1/han", { oturum: bora.oturum })).govde.masalar.find((m: any) => m.no === 1);
  assert.deepEqual([davetli.davetli, davetli.ayar.tur, davetli.ayar.davet], [true, "ozel", undefined]);
  const yabanci = (await cagir("GET", "/v1/han", { oturum: cem.oturum })).govde.masalar.find((m: any) => m.no === 1);
  assert.equal(yabanci.davetli, undefined);
  // İkinci kuran öteki masayı alır, üçüncüye masa kalmaz (menzilde iki masa).
  assert.equal((await cagir("POST", "/v1/han/masa/kur", { oturum: cem.oturum, govde: { ucret: 4, istekNo: no() } })).govde.masa, 2);
  assert.equal((await cagir("POST", "/v1/han/masa/kur", { oturum: bora.oturum, govde: { ucret: 4, istekNo: no() } })).govde.hata, "bos_masa_yok");

  // Masaya geçen salondan çıkar; masadan salondakini çağırır.
  const am = (await baglan(ayse.oturum, 1)).soket!;
  assert.deepEqual(a.kapanis, [KAPANIS.baskaMasa, "baska_masa"]);
  assert.equal(b.son("cikan")?.hesap, ayse.takma);
  await yolla(am, { t: "otur" }, 1);
  const cagri = await cagir("POST", "/v1/han/masa/davet", { oturum: ayse.oturum, govde: { masa: 1, davet: [cem.takma], istekNo: no() } });
  assert.deepEqual([cagri.durum, cagri.govde.davetli], [200, 1], JSON.stringify(cagri.govde));
  assert.equal(c.son("masaDaveti")?.masa, 1);
  const cm = (await baglan(cem.oturum, 1)).soket!;
  await yolla(cm, { t: "otur" }, 1);
  assert.equal(am.son("durum")?.masa.koltuklar.filter(Boolean).length, 2);
  // Olmayan kişi, oturmayan çağıran.
  assert.equal((await cagir("POST", "/v1/han/masa/davet", { oturum: bora.oturum, govde: { masa: 1, davet: [bora.takma], istekNo: no() } })).govde.hata, "hedef_masada_degil");
  assert.equal((await cagir("POST", "/v1/han/masa/davet", { oturum: bora.oturum, govde: { masa: 1, davet: [], istekNo: no() } })).govde.hata, "gecersiz_istek");
});

test("göç: eski sahne/atışma kayıtları ilk uyanışta silinir, sahne yasağı ayardan düşer", async () => {
  const { oyuncu, baglan, masaOrnegi } = await kur();
  const ayse = await oyuncu("150000000000000000201", "Ayşe");
  await baglan(ayse.oturum, 2);
  const eski = masaOrnegi("masa:kizilca:menzil:2").depolama.veri;
  // Yeni bir DO örneği (uyku sonrası) eski kayıtlarla uyanır.
  const araclar = sahteAraclar();
  const alan = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), {} as Env, araclar));
  const saplama = alan.get(alan.idFromName("masa:kizilca:menzil:2"));
  const depo = alan.ornekler.get(alan.idFromName("masa:kizilca:menzil:2").toString())!.depolama.veri;
  depo.set("etkinlik", { tur: "sahne" });
  depo.set("anma:kuyruk", [{ anahtar: "x" }]);
  depo.set("ayar", { tur: "acik", acik: true, sesli: true, kavgaYasak: true, kilitli: false, sahneYasak: true });
  const r = (await (await saplama.fetch("https://masa/", { method: "POST", body: JSON.stringify({ islem: "ozet", masa: "masa:kizilca:menzil:2", no: 2 }) })).json()) as any;
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual([r.deger.ayar.kavgaYasak, r.deger.ayar.sahneYasak], [true, undefined]);
  assert.deepEqual([depo.has("etkinlik"), depo.has("anma:kuyruk")], [false, false]);
  void eski;
});

test("yayın yükü: dolu salonda (69 kişi) bir ileti ve bir giriş ölçülü kalır", async () => {
  const env = {} as Env;
  const araclar = sahteAraclar();
  const alan = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), env, araclar));
  const saplama = alan.get(alan.idFromName("masa:kizilca:menzil:90"));
  const kisi = (i: number): MasaBileti => ({ masa: "masa:kizilca:menzil:90", no: 90, plaka: { hesap: i.toString(16).padStart(64, "0"), ad: `Kisi ${i}`, kisi: `o${i + 1}`, nam: 40, cerceve: "cerceve-altin" }, yt: {}, eg: [] });
  const gir = (i: number) => saplama.fetch("https://masa/", { headers: { upgrade: "websocket", [BILET_BASLIGI]: encodeURIComponent(JSON.stringify(kisi(i))) } });
  const toplam = SALON_KOLTUK + SALON_DINLEYICI_EN_COK;
  for (let i = 0; i < toplam; i++) assert.equal((await gir(i)).status, 200);
  assert.notEqual((await gir(toplam)).status, 200, "70. kişi giremez");
  const ornek = alan.ornekler.get(alan.idFromName("masa:kizilca:menzil:90").toString())!.ornek;
  const boy = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;
  const s = araclar.sunucular;
  const once = s.map((x) => x.giden.length);
  const t0 = performance.now();
  await ornek.webSocketMessage(s[0]!, JSON.stringify({ t: "yaz", metin: "Selam, bu akşam kervan var mı?" }));
  const ms = performance.now() - t0;
  assert.ok(s.every((x, i) => x.giden.length === once[i]! + 1), "herkese bir kez");
  await ornek.webSocketMessage(s[0]!, JSON.stringify({ t: "otur" }));
  const olcum = {
    kisi: toplam,
    iletiBayt: boy(s[5]!.son("ileti")), girisBayt: boy(s[5]!.son("giren")), durumBayt: boy(s[5]!.son("durum")), hosgeldinBayt: boy(s.at(-1)!.son("hosgeldin")),
    iletiMs: Math.round(ms * 10) / 10,
  };
  console.log("salon yükü", JSON.stringify(olcum));
  assert.ok(olcum.girisBayt < 400, "giriş deltası küçüktür");
  assert.ok(olcum.durumBayt < 4096);
  assert.ok(olcum.hosgeldinBayt < 32 * 1024);
});
