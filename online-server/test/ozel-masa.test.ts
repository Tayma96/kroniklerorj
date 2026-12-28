// Ücretli özel masa uçtan uca: gerçek yönlendirici ve DO sınıfları. Ücret (sahipsiz, sahipli, kendi hanı), bölüşüm,
// yetersiz para, eşzamanlı ve kopan istek, akçe toplamı; gizli odanın hiçbir ham yanıtta görünmemesi; yer isteme.
import test from "node:test";
import assert from "node:assert/strict";
import isleyici, { DunyaDO, HesapDO, IsletmeDO, MasaDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import { MASA_UCRETLERI, masaPayi, sonrakiPay } from "../src/han/masa-ucreti.ts";
import { perdeCek, satirListesi, satirUygula, SATIR_BAYAT_MS, yerIste, yerYanitla, type SatirKaydi } from "../src/han/ozel-masa.ts";
import { yerlesimBul } from "../src/dunya-veri.ts";
import { HAN_DUZENI, KUR_SURE_MS, SALON_NO, VARSAYILAN_AYAR, hanMasaAdi } from "../src/han/kurallar.ts";
import { DOLULUK_AYAR } from "../src/masa-do.ts";
import { oyunAyi } from "../src/saat.ts";
import { takmaKimlik } from "../src/takma.ts";
import type { MasaAyari } from "../src/han/tipler.ts";
import type { Env } from "../src/tipler.ts";
import { hibernasyonlu, sahteAraclar, type SahteWebSoket } from "./han-yardimci.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks, type TestAnahtari } from "./yardimci.ts";

DOLULUK_AYAR.gecikmeMs = 0;
type Nesne = Record<string, any>;
let sayac = 0;
const no = (): string => `ozel-${String(++sayac).padStart(8, "0")}`;
let ortak: TestAnahtari | undefined;

async function kur() {
  ortak ??= await rsaAnahtari("kid-ozel");
  const anahtar = ortak;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  const simdi = Date.now();
  const araclar = sahteAraclar();
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as Env;
  const yerlesimler = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  const masalar = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), env, araclar));
  const isletmeler = sahteAdAlani((ctx) => new IsletmeDO(ctx, env));
  /** Ağ arızası: seçili yerleşim işleminde "once" istek ulaşmaz, "sonra" yazılır ama yanıtı kaybolur. */
  const ariza: { islem?: string; tur?: "once" | "sonra" } = {};
  const YERLESIM = {
    ...yerlesimler,
    get: (id: DurableObjectId) => {
      const s = yerlesimler.get(id);
      return { id, fetch: async (g: string | Request, i?: RequestInit) => {
        const vur = ariza.islem !== undefined && String(i?.body ?? "").includes(`"islem":"${ariza.islem}"`);
        if (vur && ariza.tur === "once") throw new Error("ağ");
        const r = await s.fetch(g as string, i);
        if (vur && ariza.tur === "sonra") throw new Error("yanıt kayboldu");
        return r;
      } } as DurableObjectStub;
    },
  } as DurableObjectNamespace;
  Object.assign(env, {
    HESAP: sahteAdAlani((ctx) => new HesapDO(ctx, env)), DUNYA: sahteAdAlani((ctx) => new DunyaDO(ctx, env)),
    YONETIM: sahteAdAlani((ctx) => new YonetimDO(ctx, env)), YERLESIM, MASA: masalar, ISLETME: isletmeler,
  });
  const cagir = async (yontem: string, yol: string, oturum?: string, govde?: unknown, baslik: Record<string, string> = {}) => {
    const y = await isleyici.fetch(new Request(`https://kronikler-online.test${yol}`, {
      method: yontem, headers: { ...baslik, ...(oturum ? { authorization: `Bearer ${oturum}` } : {}) }, body: govde === undefined ? null : JSON.stringify(govde),
    }), env);
    const ham = await y.text();
    return { durum: y.status, ham, govde: JSON.parse(ham) as Nesne };
  };
  let sub = 0;
  const oyuncu = async (ad: string) => {
    const s = `1600000000000000${String(++sub + 1000)}`;
    const g = await cagir("POST", "/v1/giris", undefined, { idToken: await jwtImzala(anahtar, googleYuku(simdi, { sub: s, given_name: ad })) });
    const oturum = g.govde.oturum as string;
    const p = await cagir("POST", "/v1/profil", oturum, { ad, cinsiyet: "kadın", yerlesim: "develi", istekNo: no() });
    assert.equal(p.durum, 200, JSON.stringify(p.govde));
    return { ad, o: `o${sub}`, oturum, takma: takmaKimlik(p.govde.hesapId as string) };
  };
  const yKayit = () => yerlesimler.ornekler.get(yerlesimler.idFromName("yerlesim:develi").toString())!;
  /** Depoda düzenleyip yerleşimi yeniden başlatır (bellek de tazelenir). */
  const duzenle = (degisim: Record<string, Nesne>) => {
    const k = yKayit();
    for (const [o, d] of Object.entries(degisim)) k.depolama.veri.set(`o:${o}`, { ...(k.depolama.veri.get(`o:${o}`) as Nesne), ...d });
    const id = yerlesimler.idFromName("yerlesim:develi");
    yerlesimler.ornekler.set(id.toString(), { ornek: new YerlesimDO({ id, storage: k.depolama } as DurableObjectState, env), depolama: k.depolama });
  };
  const para = (o: string) => (yKayit().depolama.veri.get(`o:${o}`) as Nesne).pa as number;
  /** Cüzdanlar + işletme kasaları + uçuştaki + mülk defterinde dünyadan çıkan (NPC hanı ödemesi ayrıca sayılmaz). */
  const toplam = () => {
    let t = 0;
    for (const [a, x] of yKayit().depolama.veri) if (a.startsWith("o:")) t += (x as Nesne).pa;
    const mk = yKayit().depolama.veri.get("mk") as Nesne | undefined;
    const isler = [...isletmeler.ornekler.values()].map(({ depolama }) => depolama.veri.get("is") as Nesne | undefined).filter(Boolean) as Nesne[];
    if (mk) t += mk.batak + mk.cik.k.reduce((s: number, x: Nesne) => s + (isler.some((is) => is.gir.g[x.i]?.[0] === "kabul") ? 0 : x.a), 0);
    for (const is of isler) t += is.kasa + is.emanet + is.batak - is.kaynak;
    return t;
  };
  const baglan = async (k: { oturum: string }, masaNo: number) => {
    const once = araclar.sunucular.length;
    const y = await cagir("GET", `/v1/han/masa/${masaNo}/baglan`, k.oturum, undefined, { upgrade: "websocket" });
    return { y, soket: araclar.sunucular.length > once ? araclar.sunucular.at(-1)! : undefined };
  };
  const masaDO = (n: number) => masalar.ornekler.get(masalar.idFromName(hanMasaAdi("develi", HAN_DUZENI[yerlesimBul("develi")!.tur].tur, 1, n)).toString());
  const yolla = async (s: SahteWebSoket, n: number, ileti: unknown) => masaDO(n)!.ornek.webSocketMessage(s, JSON.stringify(ileti));
  const kapan = async (s: SahteWebSoket, n: number) => {
    s.readyState = 3;
    await masaDO(n)!.ornek.webSocketClose(s);
  };
  return { cagir, oyuncu, duzenle, para, toplam, baglan, yolla, kapan, ariza, masaDO, araclar };
}

test("pay kuralı: yukarı yuvarlanır, kuran hiçbir çağrılı sayısında kazançlı çıkmaz", () => {
  for (const u of MASA_UCRETLERI) {
    for (let n = 1; n <= 12; n++) {
      const pay = masaPayi(u, n);
      assert.equal(pay, Math.max(1, Math.floor(u / (n + 1))));
      if (u > n) { let top = 0; for (let i = 0; i < n; i++) { const p = sonrakiPay(u, pay, top); assert.equal(p, pay, "oturan herkes aynı payı verir"); top += p; } }
      let t = 0;
      for (let i = 0; i < n + 5; i++) t += sonrakiPay(u, pay, t);
      assert.ok(t <= u - pay, `${u} akçe ${n} çağrılı: toplanan ${t}`);
    }
    assert.equal(masaPayi(u, 0), 0);
  }
});

test("yer isteme (saf): gizli, kapanmış ve hiç olmayan masa aynı yanıtı verir; engelli ve geri çevrilen öğrenmez", () => {
  const ayar: MasaAyari = { ...VARSAYILAN_AYAR, tur: "ozel", davet: ["ali"], oz: { no: "km-12345678", h: "ali", ad: "Ali", u: 4 } };
  const kod = (a: MasaAyari, oturan = true) => { const r = yerIste(a, oturan, "cem", "Cem", false); return r.ok ? "tamam" : r.hata; };
  assert.deepEqual([kod(perdeCek(ayar, true)), kod(ayar, false), kod({ ...VARSAYILAN_AYAR })], ["masa_gecersiz", "masa_gecersiz", "masa_gecersiz"]);
  assert.deepEqual(yerIste(ayar, true, "cem", "Cem", true), { ok: true, deger: {} });
  const r = yerIste(ayar, true, "cem", "Cem", false);
  assert.ok(r.ok && r.deger.ayar);
  const red = yerYanitla(r.deger.ayar, "cem", false);
  assert.ok(red.ok && !red.deger.oz!.ist && !red.deger.davet!.includes("cem"));
  assert.deepEqual(yerIste(red.deger, true, "cem", "Cem", false), { ok: true, deger: {} }, "ikinci istek sessizce düşer");
  const kabul = yerYanitla(r.deger.ayar, "cem", true);
  assert.ok(kabul.ok && kabul.deger.davet!.includes("cem"));
  assert.equal(perdeCek(r.deger.ayar, true).oz!.ist, undefined, "perde çekilince istekler düşer");
  const k: SatirKaydi = {};
  assert.equal(satirUygula(k, 2, { gizli: true }, 5), true);
  assert.equal(satirUygula(k, 2, null, 4), false, "eski bildirim yok sayılır");
  assert.deepEqual(satirListesi(k, 5), [{ gizli: true }]);
  assert.deepEqual(satirListesi(k, 5 + SATIR_BAYAT_MS), [], "bildiremeden duran masa satırda kalmaz");
});

test("sahipsiz han: ücret bir kez alınır ve dünyadan çıkar; onaysız tutar, para yokluğu, çift ve kopan istek", async () => {
  const { cagir, oyuncu, duzenle, para, toplam, baglan, masaDO, ariza } = await kur();
  const ali = await oyuncu("Ayşe");
  const bora = await oyuncu("Bora");
  duzenle({ o1: { pa: 50 }, o2: { pa: 3 } });
  await baglan(ali, SALON_NO);
  await baglan(bora, SALON_NO);
  const U = MASA_UCRETLERI[0];
  assert.equal((await cagir("GET", "/v1/han", ali.oturum)).govde.hanlar[0].ucret, U);
  const T0 = toplam();
  const kurIste = (k: typeof ali, g: Nesne = {}) => cagir("POST", "/v1/han/masa/kur", k.oturum, { ucret: U, istekNo: no(), ...g });

  // İstemcinin gösterdiği tutar yoksa ya da farklıysa para çekilmez, masa da tutulmaz.
  for (const ucret of [undefined, 0, U + 1]) assert.equal((await kurIste(ali, { ucret })).govde.hata, "ucret_degisti");
  assert.equal((await kurIste(bora)).govde.hata, "para_yok");
  assert.equal(toplam(), T0);
  assert.equal((masaDO(1)!.depolama.veri.get("ayar") as Nesne | undefined)?.oz, undefined, "ödenmeyen masa bırakılır");

  // Aynı istek iki kez, aynı anda.
  const g = { istekNo: no() };
  const [a1, a2] = await Promise.all([kurIste(ali, g), kurIste(ali, g)]);
  assert.deepEqual([a1.durum, a2.govde], [200, a1.govde], a1.ham);
  assert.deepEqual([a1.govde.ucret, a1.govde.pay, a1.govde.para], [U, 0, 50 - U]);
  assert.deepEqual([para("o1"), toplam()], [50 - U, T0 - U]);

  // İstek yerleşime ulaşmadı: para çekilmez. Yanıt kayboldu: yeni istekNo ile sürdürülür, ikinci kez ödenmez.
  Object.assign(ariza, { islem: "hanMasaUcreti", tur: "once" });
  assert.notEqual((await kurIste(ali)).durum, 200);
  assert.equal(para("o1"), 50 - U);
  ariza.tur = "sonra";
  assert.notEqual((await kurIste(ali)).durum, 200);
  assert.equal(para("o1"), 50 - 2 * U, "yerleşim yazdı, yanıt yolda kayboldu");
  delete ariza.islem;
  const devam = await kurIste(ali);
  assert.equal(devam.durum, 200, devam.ham);
  assert.equal(para("o1"), 50 - 2 * U, "aynı kuruluş ikinci kez ödenmez");
  assert.equal((await kurIste(ali)).govde.para, 50 - 3 * U, "sonraki masa yeni ücrettir");
  const defter = (await cagir("GET", "/v1/defter", ali.oturum)).govde;
  assert.equal(JSON.stringify(defter).includes('"k":"masa"'), true, "ücret oyuncunun defterinde kendi kalemiyle");
});

test("sahipli han: ücret kasaya; sahip kademeyi seçer; kendi hanında ücretsiz; bölüşümde pay otururken, bir kez", async () => {
  const { cagir, oyuncu, duzenle, para, toplam, baglan, yolla, kapan, ariza } = await kur();
  const sahip = await oyuncu("Ayşe");
  const kuran = await oyuncu("Bora");
  const c = await oyuncu("Cem");
  const d = await oyuncu("Deniz");
  duzenle({ o1: { pa: 1000, nm: [30, 30, 0, 0], d: oyunAyi(Date.now()) - 12 * 20, e: 101 }, o2: { pa: 40, e: 102 }, o3: { pa: 30, e: 103 }, o4: { pa: 1, e: 104 } });
  assert.equal((await cagir("POST", "/v1/mulk/edin", sahip.oturum, { tur: "han", istekNo: no() })).durum, 200);
  const ID = "/v1/isletme/develi.han.1";
  const ucret = async (k: typeof c) => (await cagir("GET", "/v1/han", k.oturum)).govde.hanlar[0].ucret;
  assert.deepEqual([await ucret(sahip), await ucret(kuran)], [0, MASA_UCRETLERI[1]]);
  // Kademe: yalnız yetkili, yalnız üç seçenek.
  assert.equal((await cagir("POST", `${ID}/masa`, kuran.oturum, { kademe: 2, istekNo: no() })).govde.hata, "yetki_yok");
  for (const kademe of [3, 60, "2", undefined]) assert.equal((await cagir("POST", `${ID}/masa`, sahip.oturum, { kademe, istekNo: no() })).govde.hata, "gecersiz_istek");
  assert.equal((await cagir("POST", `${ID}/masa`, sahip.oturum, { kademe: 2, istekNo: no() })).durum, 200);
  const U = MASA_UCRETLERI[2];
  assert.equal(await ucret(kuran), U);

  const T0 = toplam();
  const s = (await baglan(sahip, SALON_NO)).soket!;
  await baglan(kuran, SALON_NO);
  const cs = (await baglan(c, SALON_NO)).soket!;
  const ds = (await baglan(d, SALON_NO)).soket!;
  const r = await cagir("POST", "/v1/han/masa/kur", kuran.oturum, { davet: [c.takma, d.takma], bolus: true, ucret: U, istekNo: no() });
  assert.equal(r.durum, 200, r.ham);
  const pay = Math.floor(U / 3);
  assert.deepEqual([r.govde.ucret, r.govde.pay, r.govde.davetli, para("o2")], [U, pay, 2, 40 - U]);
  assert.deepEqual([cs.son("masaDaveti")?.pay, ds.son("masaDaveti")?.pay], [pay, pay], "pay davette yazar");
  const panel = async () => (await cagir("GET", ID, sahip.oturum)).govde.isletme;
  assert.equal((await panel()).kasa, U);
  assert.ok((await panel()).defter.some((x: unknown[]) => x[1] === "masa" && x[2] === U), "han defterinde özel masa ücreti");
  assert.equal(toplam(), T0);

  const N = r.govde.masa as number;
  const ks = (await baglan(kuran, N)).soket!;
  await yolla(ks, N, { t: "otur" });
  assert.equal(para("o2"), 40 - U, "kuran kendi masasında yeniden ödemez");
  const cm = (await baglan(c, N)).soket!;
  // Onaysız (payı göstermeyen ya da eksik gösteren) istek para çekmez.
  await yolla(cm, N, { t: "otur" });
  assert.equal(cm.son("hata")?.hata, "ucret_degisti");
  await yolla(cm, N, { t: "otur", pay: pay - 1 });
  assert.equal(para("o3"), 30);
  // Yanıtı kaybolan pay, yeniden denenince ikinci kez çekilmez.
  Object.assign(ariza, { islem: "hanMasaPayi", tur: "sonra" });
  await yolla(cm, N, { t: "otur", pay });
  assert.deepEqual([cm.son("hata")?.hata, para("o3")], ["sunucu_hatasi", 30 - pay]);
  delete ariza.islem;
  await Promise.all([yolla(cm, N, { t: "otur", pay }), yolla(cm, N, { t: "otur", pay })]);
  assert.deepEqual([para("o3"), para("o2")], [30 - pay, 40 - U + pay]);
  assert.equal(ks.son("durum")!.masa.koltuklar.filter(Boolean).length, 2);
  // Kalkıp oturan, kopup dönen yeniden ödemez.
  await yolla(cm, N, { t: "kalk" });
  await yolla(cm, N, { t: "otur" });
  await kapan(cm, N);
  const cm2 = (await baglan(c, N)).soket!;
  await yolla(cm2, N, { t: "otur" });
  assert.equal(para("o3"), 30 - pay);
  assert.equal(ks.son("durum")!.masa.koltuklar.filter(Boolean).length, 2);
  // Parası yetmeyen oturamaz; para eksiye düşmez.
  const dm = (await baglan(d, N)).soket!;
  await yolla(dm, N, { t: "otur", pay });
  assert.deepEqual([dm.son("hata")?.hata, para("o4")], ["para_yok", 1]);
  assert.equal(toplam(), T0);

  // Kendi hanında ücretsiz; bölüşüm istense de pay yok.
  void s;
  await baglan(sahip, SALON_NO);
  const k0 = await cagir("POST", "/v1/han/masa/kur", sahip.oturum, { ucret: 0, bolus: true, istekNo: no() });
  assert.deepEqual([k0.durum, k0.govde.ucret, k0.govde.pay], [200, 0, 0], k0.ham);
  assert.equal(toplam(), T0);
});

test("boşalan ücretli masa kısa süre bekler: kopan geri döner; süre dolunca kapanır, ücret iade edilmez", async () => {
  const { cagir, oyuncu, para, baglan, yolla, kapan, masaDO } = await kur();
  const ali = await oyuncu("Ayşe");
  const cem = await oyuncu("Cem");
  const cs = (await baglan(cem, SALON_NO)).soket!;
  assert.equal((await cagir("POST", "/v1/han/masa/kur", ali.oturum, { ucret: 4, istekNo: no() })).durum, 200);
  assert.deepEqual(cs.giden.filter((x) => x.t === "ozelMasalar"), [], "kuranı gelmemiş masa sırada görünmez");
  const a = (await baglan(ali, 1)).soket!;
  await yolla(a, 1, { t: "otur" });
  assert.equal((cs.son("ozelMasalar")!.liste[0] as Nesne).sahipAd, "Ayşe");
  assert.equal((await baglan(cem, 1)).y.govde.hata, "davet_gerekli", "davetsiz kapıdan bile bakamaz");
  const cs2 = (await baglan(cem, SALON_NO)).soket!;
  assert.equal(cs2.son("hosgeldin")!.ozelMasalar!.length, 1);
  await kapan(a, 1);
  assert.deepEqual(cs2.son("ozelMasalar")!.liste, []);
  const a2 = (await baglan(ali, 1)).soket!;
  await yolla(a2, 1, { t: "otur" });
  assert.equal(a2.son("durum")!.masa.ozel?.sahipAd, "Ayşe", "masa ve sahibi yerinde");
  await kapan(a2, 1);
  const gercek = Date.now;
  try {
    Date.now = () => gercek() + KUR_SURE_MS + 1000;
    await cagir("GET", "/v1/han", cem.oturum);
    assert.equal(masaDO(1)!.depolama.veri.get("ayar"), undefined, "kayıt kalmaz");
  } finally {
    Date.now = gercek;
  }
  assert.equal(para("o1"), 1);
});

test("yer iste: sahibi içeride görür, kabul edince istekli salonda çağrılır", async () => {
  const { cagir, oyuncu, baglan, yolla } = await kur();
  const ali = await oyuncu("Ayşe");
  const cem = await oyuncu("Cem");
  const cs = (await baglan(cem, SALON_NO)).soket!;
  await cagir("POST", "/v1/han/masa/kur", ali.oturum, { ucret: 4, istekNo: no() });
  const a = (await baglan(ali, 1)).soket!;
  await yolla(a, 1, { t: "otur" });
  for (let i = 0; i < 2; i++) assert.equal((await cagir("POST", "/v1/han/masa/yer", cem.oturum, { masa: 1, istekNo: no() })).durum, 200);
  assert.deepEqual(a.son("durum")!.masa.ozel!.istek, [{ hesap: cem.takma, ad: "Cem" }]);
  await yolla(a, 1, { t: "yerYanit", hedef: cem.takma, kabul: true });
  assert.deepEqual(a.son("durum")!.masa.ozel!.istek, []);
  const davet = cs.son("masaDaveti")!;
  assert.deepEqual([davet.ad, davet.masa, davet.kabul], ["Ayşe", 1, true]);
  const cm = (await baglan(cem, 1)).soket!;
  await yolla(cm, 1, { t: "otur" });
  assert.equal(a.son("durum")!.masa.koltuklar.filter(Boolean).length, 2);
  // Çağrılan, kuranı kendi masasından çıkaramaz, perdeyi çekemez.
  await yolla(cm, 1, { t: "gizli", acik: true });
  assert.equal(cm.son("hata")?.hata, "yetki_yok");
});

test("gizli oda: ad, yüz, sayı ve oyun dışarıya hiçbir ham yanıtta gitmez; istenemez; şikâyet ve susturma çalışır", async () => {
  const { cagir, oyuncu, duzenle, baglan, yolla } = await kur();
  const ali = await oyuncu("Zülâleyş");
  const bora = await oyuncu("Yektaber");
  const cem = await oyuncu("Cem");
  duzenle({ o1: { pa: 50 } });
  const cs = (await baglan(cem, SALON_NO)).soket!;
  const bs = (await baglan(bora, SALON_NO)).soket!;
  const once = (await cagir("GET", "/v1/han", cem.oturum)).govde;
  const imler = [ali.ad, ali.takma, bora.ad, bora.takma, "canak"];
  const k = await cagir("POST", "/v1/han/masa/kur", ali.oturum, { davet: [bora.takma], gizli: true, ucret: 4, istekNo: no() });
  assert.equal(k.durum, 200, k.ham);
  assert.equal(bs.son("masaDaveti")?.masa, 1, "çağrılan çağrısını alır");
  const esik = cs.giden.length;
  const a = (await baglan(ali, 1)).soket!;
  await yolla(a, 1, { t: "otur" });
  const b = (await baglan(bora, 1)).soket!;
  await yolla(b, 1, { t: "otur" });
  await yolla(a, 1, { t: "oyunAc", oyun: "canak" });
  assert.equal(a.son("oyun")?.oyun?.tur, "canak");
  const ikram = await cagir("POST", "/v1/han/ikram", ali.oturum, { masa: 1, hedef: bora.takma, ikram: "ekmek", istekNo: no() });
  assert.equal(ikram.durum, 200, ikram.ham);
  // Kasabaya duyurulan eylemler perde çekiliyken yapılmaz.
  assert.equal((await cagir("POST", "/v1/han/eylem", ali.oturum, { masa: 1, tur: "ittifak", hedef: bora.takma, istekNo: no() })).govde.hata, "gizli_oda");
  assert.equal((await cagir("POST", "/v1/han/ziyafet", ali.oturum, { masa: 1, istekNo: no() })).govde.hata, "gizli_oda");

  // Salonun akışı: yalnız "gizli bir oda var" (Bora'nın salondan ayrılışı dışında onlardan söz yok).
  const akis = cs.giden.slice(esik);
  assert.deepEqual(cs.son("ozelMasalar")?.liste, [{ gizli: true }]);
  for (const v of akis.filter((x) => x.t !== "cikan")) for (const im of imler) assert.equal(JSON.stringify(v).includes(im), false, `${v.t} içinde ${im}`);
  // HTTP: han listesi, canlı masalar, kişi ve arkadaş uçları.
  const uclar = ["/v1/han", "/v1/han?dil=tr&han=1", "/v1/han/masalar"];
  for (const yol of uclar) {
    const r = await cagir("GET", yol, cem.oturum);
    assert.equal(r.durum, 200, `${yol} ${r.ham}`);
    for (const im of imler) assert.equal(r.ham.includes(im), false, `${yol} içinde ${im}`);
  }
  const simdi = (await cagir("GET", "/v1/han", cem.oturum)).govde;
  assert.equal(simdi.hanlar[0].masa.oturan, once.hanlar[0].masa.oturan, "han kartının toplamı değişmez");
  assert.deepEqual(simdi.masalar.map((m: Nesne) => [m.oturan, m.ayakta, m.sira, m.tanidik]), simdi.masalar.map(() => [0, 0, 0, 0]));
  assert.deepEqual((await cagir("GET", "/v1/han/masalar", cem.oturum)).govde.masalar, []);
  for (const yol of ["/v1/durum", "/v1/olaylar", "/v1/oyuncu/o1", "/v1/oyuncu/o2"]) {
    const r = await cagir("GET", yol, cem.oturum);
    assert.equal(/"(masa|oda|konum|cevrimici)":\s*(1|"masa)/.test(r.ham), false, `${yol} nerede oturduğunu söylemez`);
  }
  // Kapı: yeni gelen salona da yalnız aynı satır; bağlanma ve yer isteği var olmayan masayla aynı.
  assert.equal((await baglan(cem, 1)).y.govde.hata, "davet_gerekli");
  assert.deepEqual((await baglan(cem, SALON_NO)).soket!.son("hosgeldin")!.ozelMasalar, [{ gizli: true }]);
  const gizli = await cagir("POST", "/v1/han/masa/yer", cem.oturum, { masa: 1, istekNo: no() });
  const bos = await cagir("POST", "/v1/han/masa/yer", cem.oturum, { masa: 2, istekNo: no() });
  assert.deepEqual([gizli.durum, gizli.ham], [bos.durum, bos.ham]);

  // İçeride: susturma ve şikâyet aynen.
  await yolla(b, 1, { t: "sustur", hedef: ali.takma });
  assert.deepEqual(b.son("sessiz")?.liste, [ali.takma]);
  await yolla(b, 1, { t: "rapor", hedef: ali.takma, neden: "kufur", istekNo: no() });
  assert.equal(b.son("hata"), undefined, JSON.stringify(b.son("hata")));
  assert.ok(b.son("rapor"));

  // Perde açılınca yüzler ve oyun görünür, kapanınca yine gider.
  await yolla(a, 1, { t: "gizli", acik: false });
  const cs2 = (await baglan(cem, SALON_NO)).soket!;
  const satir = cs2.son("hosgeldin")!.ozelMasalar![0] as Nesne;
  assert.deepEqual([satir.masa, satir.sahipAd, satir.kisiler.length, satir.oyun], [1, ali.ad, 2, "canak"]);
  await yolla(a, 1, { t: "gizli", acik: true });
  assert.deepEqual(cs2.son("ozelMasalar")!.liste, [{ gizli: true }]);
});
