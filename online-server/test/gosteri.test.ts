// Gösterişli armağan (gelir kararı madde 8): kademe, süre, vitrin, duyuru, iade, tekrar, engel, sınır, vâris ve göç.
import test from "node:test";
import assert from "node:assert/strict";
import { KATALOG, type UrunId } from "../src/debdebe/katalog.ts";
import { bosCosmetic, satinAlimUygula, yerlesimGorunusu, type Cosmetic } from "../src/debdebe/cosmetic.ts";
import { hesapCagir } from "../src/ic.ts";
import { armaganCikar, armaganGocu, armaganKaydet, armaganMirasi, gorunusCoz, GOSTERILI_TUTULAN, susBitisleri, susGorunumu, susTazele, SUS_EN_UZUN, UCRETSIZ_TUTULAN } from "../src/yerlesim/gosteri.ts";
import type { Armagan } from "../src/yerlesim/toplum.ts";
import type { Karakter, Sakin } from "../src/yerlesim/tipler.ts";
import { dunyaKur } from "./dunya-yardimci.ts";

const SAAT = 3_600_000;
const T0 = 1_800_000_000_000;
const arm = (i: number, ek: Partial<Armagan> = {}): Armagan => ({ i, v: "o1", va: "Ayşe", ay: 1, ...ek });
const hilat = (i: number, z = T0) => arm(i, { u: "armagan_hilat", z, k: `k${i}`, st: "hilat", sm: 168 * SAAT });
const isik = (i: number, z = T0) => arm(i, { u: "armagan_sini", z, k: `k${i}`, st: "isik", sm: 24 * SAAT });

test("kademe: fiyat büyüdükçe ölçek küçülmez; süreler katalogdan gelir, en ucuz armağan süs bırakmaz", () => {
  const l = (Object.keys(KATALOG) as UrunId[]).filter((id) => KATALOG[id].tur === "armagan").map((id) => KATALOG[id] as { kademe: string; gosteri: { olcek: number; sus?: string; saat?: number } });
  assert.equal(l.length, 5);
  const sirali = [...l].sort((a, b) => a.kademe.localeCompare(b.kademe));
  for (let i = 1; i < sirali.length; i++) assert.ok(sirali[i]!.gosteri.olcek >= sirali[i - 1]!.gosteri.olcek);
  assert.deepEqual(KATALOG.armagan_gulsuyu.gosteri, { olcek: 1 });
  assert.deepEqual(KATALOG.armagan_gulyagmuru.gosteri, { olcek: 2, sus: "isik", saat: 24 });
  assert.deepEqual(KATALOG.armagan_sancak.gosteri, { olcek: 3, sus: "sancak", saat: 72 });
  assert.deepEqual(KATALOG.armagan_hilat.gosteri, { olcek: 4, sus: "hilat", saat: 168 });
});

test("süre: aynı süs üst üste gelirse eklenir, son armağandan sonra 30 günü aşmaz; süresi geçen süs görünmez", () => {
  assert.equal(susBitisleri([isik(1), isik(2, T0 + SAAT)]).isik!.bitis, T0 + 48 * SAAT);
  assert.equal(susBitisleri([isik(1), isik(2, T0 + 40 * SAAT)]).isik!.bitis, T0 + 64 * SAAT, "aradaki boşluk eklenmez");
  assert.equal(susBitisleri(Array.from({ length: 9 }, (_, i) => hilat(i))).hilat!.bitis, T0 + SUS_EN_UZUN);
  const s = {} as Sakin;
  susTazele(s, { av: [isik(1), arm(3, { u: "armagan_sancak", z: T0, st: "sancak", sm: 72 * SAAT, v: "o4", va: "Ferit" })] });
  assert.deepEqual(susGorunumu(s, T0 + SAAT), { isik: T0 + 24 * SAAT, flama: { bitis: T0 + 72 * SAAT, kimden: "Ferit" } });
  assert.deepEqual(susGorunumu(s, T0 + SAAT, (o) => o === "o4"), { isik: T0 + 24 * SAAT, flama: { bitis: T0 + 72 * SAAT, kimden: "" } }, "engelli veren adıyla anılmaz");
  assert.deepEqual(susGorunumu(s, T0 + 25 * SAAT), { flama: { bitis: T0 + 72 * SAAT, kimden: "Ferit" } });
  assert.equal(susGorunumu(s, T0 + 73 * SAAT), undefined);
  susTazele(s, { av: [] });
  assert.equal(s.gs, undefined);
});

test("kayıt: ücretsiz ve gösterişli ayrı tavanla tutulur, hilat en son düşer; dolu vitrinde ücretsizin yerini alır", () => {
  const kar = { vs: [1] } as unknown as Karakter;
  armaganKaydet(kar, arm(1), 2);
  armaganKaydet(kar, hilat(2), 2);
  armaganKaydet(kar, hilat(3), 2);
  assert.deepEqual(kar.vs, [2, 3], "ücretsiz yer açar");
  armaganKaydet(kar, isik(4), 2);
  assert.deepEqual(kar.vs, [2, 3], "sahibinin seçtiği gösterişliler yerinde kalır");
  for (let i = 10; i < 10 + UCRETSIZ_TUTULAN + 5; i++) armaganKaydet(kar, arm(i), 2);
  assert.equal(kar.av!.filter((a) => !a.u).length, UCRETSIZ_TUTULAN);
  for (let i = 100; i < 100 + GOSTERILI_TUTULAN; i++) armaganKaydet(kar, isik(i), 2);
  assert.equal(kar.av!.filter((a) => a.u).length, GOSTERILI_TUTULAN);
  assert.deepEqual(kar.av!.filter((a) => a.st === "hilat").map((a) => a.i), [2, 3], "hilat düşmez");
  assert.equal(armaganCikar(kar, "k2")!.i, 2);
  assert.deepEqual(kar.vs, [3]);
  assert.equal(armaganCikar(kar, "k2"), undefined);
});

test("vâris gösterişlileri devralır; göçte verenin yerel kimliği düşer, numara yenilenir", () => {
  const varis = {} as Karakter;
  armaganMirasi({ av: [arm(1), hilat(2)] }, varis);
  assert.deepEqual(varis.av!.map((a) => a.i), [2]);
  varis.vs = [2];
  let n = 50;
  armaganGocu(varis, () => n++);
  assert.deepEqual([varis.av![0]!.i, varis.av![0]!.v, varis.av![0]!.va, varis.vs], [50, "", "Ayşe", [50]]);
});

test("cömert el yalnız armağan verende görünür; görünüş alan alan denetlenir, gizli ürün geçmez", () => {
  const c = bosCosmetic();
  satinAlimUygula(c, "cerceve_oymali", { magaza: "google", islemKimligi: "google:1", urunKimligi: "", durum: "odendi", zaman: T0 }, T0);
  c.y = { cerceve: ["cerceve_oymali"] };
  assert.deepEqual(yerlesimGorunusu(c, T0), { cerceve: "cerceve_oymali" }, "kendine alışveriş cömertlik sayılmaz");
  c.ar = [{ id: "x", u: "armagan_hilat", h: "h", y: "develi", t: 1, z: T0 }];
  assert.equal(yerlesimGorunusu(c, T0).comert, "bakir");
  c.ar[0]!.geri = true;
  assert.equal(yerlesimGorunusu(c, T0).comert, undefined);
  assert.deepEqual(gorunusCoz({ cerceve: "cerceve_oymali", nisan: "<b>", yabanci: "x" }), { cerceve: "cerceve_oymali" });
  assert.equal(gorunusCoz("x"), undefined);
});

test("uçtan uca: hilat masada, handa ve yerleşimde duyulur; vitrin, süs, kronik, teşekkür, engel, tekrar, sınır ve iade", async () => {
  const d = await dunyaKur();
  const [ayse, zeynep, veli, kem, uzak] = [await d.oyuncu("Ayşe", { cins: "kadın" }), await d.oyuncu("Zeynep", { cins: "kadın" }), await d.oyuncu("Veli"), await d.oyuncu("Kemal"), await d.oyuncu("Umut")];
  for (const x of [ayse, zeynep, veli, kem, uzak]) x.yetiskin();
  const hesaplar = (d.env.HESAP as unknown as { ornekler: Map<string, { depolama: { veri: Map<string, any> } }> }).ornekler;
  const kimlik = (ad: string) => [...hesaplar.entries()].find(([, x]) => x.depolama.veri.get("profil")?.ad === ad)!;
  const c: Cosmetic = bosCosmetic();
  for (const [i, u] of (["armagan_hilat", "armagan_gulsuyu", "armagan_sancak"] as const).entries()) satinAlimUygula(c, u, { magaza: "google", islemKimligi: `google:A${i}`, urunKimligi: "", durum: "odendi", zaman: T0 }, T0);
  c.lv = true;
  kimlik("Ayşe")[1].depolama.veri.set("cosmetic", c);

  // Kemal, Ayşe'yi engeller; Ayşe, Zeynep ve Kemal 1. masada, Veli 2. masada.
  const engel = await kem.post("/v1/engelle", { hedef: ayse.id, islem: "engelle" });
  assert.equal(engel.d, 200, JSON.stringify(engel.g));
  const [sa, sz, sk, sv] = [await ayse.baglan(1), await zeynep.baglan(1), await kem.baglan(1), await veli.baglan(2)];
  const masa1 = [...(d.masa as unknown as { ornekler: Map<string, { ornek: { webSocketMessage: (s: unknown, m: string) => Promise<void> } }> }).ornekler.values()];
  for (const m of masa1) for (const s of [sa, sz]) await m.ornek.webSocketMessage(s, JSON.stringify({ t: "otur" })).catch(() => undefined);
  const hedef = zeynep.hesap;

  const g = { urun: "armagan_hilat", hedef, masa: 1, not: "Ellerine sağlık,\nZeynep usta", istekNo: "hilat-00000001" };
  assert.equal((await ayse.post("/v1/debdebe/armagan", { ...g, not: "a".repeat(81), istekNo: "hilat-uzun-not" })).g.hata, "gecersiz_istek");
  const r = await ayse.post("/v1/debdebe/armagan", g);
  assert.equal(r.d, 200, JSON.stringify(r.g));
  assert.equal(r.g.anons.not, "Ellerine sağlık, Zeynep usta");
  assert.deepEqual((await ayse.post("/v1/debdebe/armagan", g)).g, r.g, "aynı istek aynı yanıt");
  assert.equal((await ayse.post("/v1/debdebe/armagan", { ...g, istekNo: "hilat-00000002" })).g.hata, "stok_yok");

  const an = (s: typeof sa) => s.giden.filter((x) => x.t === "anons").map((x) => (x as unknown as { anons: Record<string, any> }).anons);
  assert.equal(an(sz).length, 1);
  assert.equal(an(sz)[0]!.olcek, 4);
  assert.deepEqual([an(sz)[0]!.veren.ad, an(sz)[0]!.alan.ad], ["Ayşe", "Zeynep"]);
  assert.equal(an(sv).length, 1, "bütün han duyar");
  assert.equal(an(sk).length, 0, "engelleyen görmez");

  // Vitrin, süs defteri, dönüş kartı.
  const vz = (await veli.get(`/v1/oyuncu/${zeynep.id}?dil=tr`)).g.vitrin;
  assert.equal(vz.length, 1);
  assert.deepEqual([vz[0].urun, vz[0].kimden.ad, vz[0].not, vz[0].tesekkur], ["armagan_hilat", "Ayşe", "Ellerine sağlık, Zeynep usta", false]);
  assert.deepEqual((await kem.get(`/v1/oyuncu/${zeynep.id}?dil=tr`)).g.vitrin, []);
  const yv = (await veli.get("/v1/yerlesim?dil=tr")).g;
  assert.ok(yv.susler[zeynep.id].hilat > yv.saat.simdi + 160 * SAAT);
  assert.equal(yv.susler[ayse.id].comert, "bakir", "verenin cömert el kademesi");
  assert.equal((await kem.get("/v1/yerlesim?dil=tr")).g.susler[ayse.id], undefined);
  const satir = (l: any[], k: string) => l.filter((x) => x.ozet?.k === k || x.k === k);
  const yz = (await zeynep.get("/v1/yerlesim?dil=tr")).g;
  assert.equal(satir(yz.donusKarti, "olay.debdebe.armagan").length, 1, "alana girişte tek satır haber");
  const olay = async (x: typeof ayse) => JSON.stringify((await x.get("/v1/olaylar?imlec=0&dil=tr")).g);
  assert.match(await olay(veli), /olay\.debdebe\.tellal/);
  assert.doesNotMatch(await olay(zeynep), /olay\.debdebe\.tellal/, "alana iki satır düşmez");
  assert.match(await olay(ayse), /olay\.debdebe\.verdin/);
  assert.doesNotMatch(await olay(kem), /olay\.debdebe/);
  assert.match(JSON.stringify((await veli.get("/v1/kronik?dil=tr")).g), /kronik\.debdebe\.hilat/);

  // Teşekkür bir kez; verene haber gider.
  assert.equal((await zeynep.post("/v1/vitrin", { tesekkur: vz[0].id })).g.vitrin[0].tesekkur, true);
  assert.equal((await zeynep.post("/v1/vitrin", { tesekkur: vz[0].id })).g.hata, "teklif_kapandi");
  assert.match(await olay(ayse), /olay\.debdebe\.tesekkur/);

  // Küçük armağan han duyurusu değildir; engelliye verilemez.
  const kc = await ayse.post("/v1/debdebe/armagan", { urun: "armagan_gulsuyu", hedef, masa: 1 });
  assert.equal(kc.d, 200, JSON.stringify(kc.g));
  assert.equal(an(sz).length, 2);
  assert.equal(an(sv).length, 1);
  assert.equal((await ayse.post("/v1/debdebe/armagan", { urun: "armagan_sancak", hedef: kem.id })).g.hata, "engelli");
  // Masasız verilen büyük armağan ilk hanın bütün masalarında duyulur.
  assert.equal((await ayse.post("/v1/debdebe/armagan", { urun: "armagan_sancak", hedef: zeynep.id })).d, 200);
  assert.equal(an(sv).length, 2);
  assert.equal((await veli.get("/v1/yerlesim?dil=tr")).g.susler[zeynep.id].flama.kimden, "Ayşe");

  // Ayın cömertleri: hilat giydiren, görünmeyi seçtiyse anılır.
  assert.deepEqual((await veli.get("/v1/debdebe/levha")).g.sehrinComertleri, ["Ayşe"]);

  // İade: teveccüh, vitrin, süs, duyuru ve kronik geri alınır; ikinci iade değişiklik yapmaz.
  const id = kimlik("Ayşe")[1].depolama.veri.get("profil").hesapId as string;
  const iade = () => hesapCagir(d.env, id, { islem: "debdebeIade", hesapId: id, islemKimligi: "google:A0" });
  assert.ok((await iade()).ok);
  const son = (await veli.get("/v1/yerlesim?dil=tr")).g;
  assert.equal(son.susler[zeynep.id].hilat, undefined);
  assert.ok(son.susler[zeynep.id].flama, "öteki armağanın süsü durur");
  assert.deepEqual((await veli.get(`/v1/oyuncu/${zeynep.id}?dil=tr`)).g.vitrin.map((x: any) => x.urun).sort(), ["armagan_gulsuyu", "armagan_sancak"]);
  assert.doesNotMatch(await olay(veli), /olay\.debdebe\.tellal/);
  assert.match(await olay(zeynep), /olay\.debdebe\.geri/);
  assert.doesNotMatch(JSON.stringify((await veli.get("/v1/kronik?dil=tr")).g), /kronik\.debdebe\.hilat/);
  assert.deepEqual((await veli.get("/v1/debdebe/levha")).g.sehrinComertleri, []);
  const once = JSON.stringify(zeynep.kar().av);
  assert.ok((await iade()).ok);
  assert.equal(JSON.stringify(zeynep.kar().av), once);
});
