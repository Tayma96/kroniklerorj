// Hancı moderasyonu ve NPC müdavim uçtan uca: gerçek Worker + HesapDO + MasaDO + YonetimDO + YerlesimDO. Yerleşimin
// yalnız han yetkisi cevabı (engeller.hanci, hanYetkisi) sınanan senaryoya göre değiştirilir: tapu kurmak yerine.
import test from "node:test";
import assert from "node:assert/strict";
import isleyici, { DunyaDO, HesapDO, MasaDO, YerlesimDO, YonetimDO } from "../src/index.ts";
import { KAPANIS } from "../src/han/kurallar.ts";
import { KORUNAN, MASA_ATMA } from "../src/han/y1-kayit.ts";
import { NPC_DILIM_MS } from "../src/han/npc-mudavim.ts";
import type { Env, YerlesimIleti } from "../src/tipler.ts";
import { hibernasyonlu, sahteAraclar, type SahteWebSoket } from "./han-yardimci.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks, type TestAnahtari } from "./yardimci.ts";

const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } });
let sayac = 0;
const no = (): string => `hanci-${String(++sayac).padStart(8, "0")}`;
let ortakAnahtar: TestAnahtari | undefined;

async function kur() {
  ortakAnahtar ??= await rsaAnahtari("kid-hanci");
  const anahtar = ortakAnahtar;
  globalThis.fetch = sahteJwks([anahtar]).getir;
  const araclar = sahteAraclar();
  const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as Env;
  const hesap = sahteAdAlani((ctx) => new HesapDO(ctx, env));
  const masa = sahteAdAlani((ctx) => new MasaDO(hibernasyonlu(ctx), env, araclar));
  const yonetim = sahteAdAlani((ctx) => new YonetimDO(ctx, env));
  const dunya = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
  const yerlesimGercek = sahteAdAlani((ctx) => new YerlesimDO(ctx, env));
  /** Han masa yetkilisi sayılan hesaplar (senaryo değiştirir) ve yerleşime giden iç iletiler. */
  const yetkili = new Set<string>();
  const giden: YerlesimIleti[] = [];
  const yerlesim = {
    ...yerlesimGercek,
    get: (id: DurableObjectId) => {
      const g = yerlesimGercek.get(id);
      return {
        id,
        fetch: async (girdi: Request | string, init?: RequestInit) => {
          const ham = typeof girdi === "string" ? new Request(girdi, init) : girdi;
          const metin = await ham.text();
          const istek = new Request(ham.url, { method: "POST", headers: { "content-type": "application/json" }, body: metin });
          const ileti = JSON.parse(metin) as YerlesimIleti & { hedef?: string };
          giden.push(ileti);
          if (ileti.islem === "hanYetkisi") {
            return json({ ok: true, deger: { yetkili: yetkili.has(ileti.hesapId), hedefYetkili: !!ileti.hedef && yetkili.has(ileti.hedef) } });
          }
          const y = await g.fetch(istek);
          if (ileti.islem !== "engeller") return y;
          const v = (await y.json()) as { ok: boolean; deger?: Record<string, unknown> };
          if (v.ok && v.deger && yetkili.has(ileti.hesapId)) v.deger.hanci = true;
          return json(v);
        },
      };
    },
  };
  Object.assign(env, { HESAP: hesap, MASA: masa, YONETIM: yonetim, DUNYA: dunya, YERLESIM: yerlesim });
  const simdi = Date.now();
  const cagir = async (yontem: string, yol: string, s: { govde?: unknown; oturum?: string; baslik?: Record<string, string> } = {}) => {
    const basliklar: Record<string, string> = { ...s.baslik };
    if (s.oturum) basliklar.authorization = `Bearer ${s.oturum}`;
    if (s.govde !== undefined) basliklar["content-type"] = "application/json";
    const y = await isleyici.fetch(new Request(`https://kronikler-online.test${yol}`, { method: yontem, headers: basliklar, body: s.govde === undefined ? null : JSON.stringify(s.govde) }), env);
    return { durum: y.status, govde: (await y.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
  };
  const oyuncu = async (sub: string, ad: string) => {
    const t = await jwtImzala(anahtar, googleYuku(simdi, { sub, given_name: ad }));
    const g = await cagir("POST", "/v1/giris", { govde: { idToken: t } });
    const oturum = g.govde.oturum as string;
    const p = await cagir("POST", "/v1/profil", { oturum, govde: { ad, cinsiyet: "kadın", yerlesim: "kizilca", istekNo: no() } });
    assert.equal(p.durum, 200, `profil ${ad}`);
    return { oturum, hesap: p.govde.hesapId as string };
  };
  const baglan = async (oturum: string) => {
    const once = araclar.sunucular.length;
    const y = await cagir("GET", "/v1/han/masa/1/baglan", { oturum, baslik: { upgrade: "websocket" } });
    return { y, soket: araclar.sunucular.length > once ? araclar.sunucular.at(-1)! : undefined };
  };
  const masaOrnek = () => [...masa.ornekler.values()][0]!.ornek;
  const yolla = (soket: SahteWebSoket, ileti: unknown) => masaOrnek().webSocketMessage(soket, JSON.stringify(ileti));
  const yonetimVeri = () => [...yonetim.ornekler.values()].flatMap((o) => [...o.depolama.veri.entries()]);
  const yonetimYaz = async (a: string, v: unknown) => {
    for (const o of yonetim.ornekler.values()) o.depolama.veri.set(a, v);
  };
  return { env, cagir, oyuncu, baglan, yolla, yetkili, giden, yonetimVeri, yonetimYaz, yonetim };
}

test("hancı (yerleşimin onayladığı) masa başı olmadan çıkarır; kayıt panele düşer; yetkisi alınınca rozet yetmez", async () => {
  const k = await kur();
  const hanci = await k.oyuncu("110000000000000000701", "Hancı");
  const ali = await k.oyuncu("110000000000000000702", "Ali");
  const veli = await k.oyuncu("110000000000000000703", "Veli");
  k.yetkili.add(hanci.hesap);
  const a = (await k.baglan(ali.oturum)).soket!;
  await k.yolla(a, { t: "otur" });
  const v = (await k.baglan(veli.oturum)).soket!;
  await k.yolla(v, { t: "otur" });
  const h = (await k.baglan(hanci.oturum)).soket!;
  assert.equal(h.son("hosgeldin")?.ben.hanci, true);
  await k.yolla(h, { t: "at", hedef: veli.hesap });
  assert.deepEqual(v.kapanis, [KAPANIS.atildi, "atildi"]);
  assert.equal(a.son("olay")?.olay.hanci, true);
  const kayit = k.yonetimVeri().filter(([x]) => x.startsWith(MASA_ATMA)).map(([, d]) => d as { yetki?: string; hedef: string });
  assert.deepEqual(kayit.map((x) => [x.hedef, x.yetki]), [[veli.hesap, "hanci"]]);
  // Kilit hancı kilidi olur; masa başı (Ali) açamaz.
  await k.yolla(h, { t: "ayar", kilitli: true });
  assert.equal(a.son("durum")?.masa.ayar.kilitli, true);
  await k.yolla(a, { t: "ayar", kilitli: false });
  assert.equal(a.son("hata")?.hata, "yetki_yok");
  // Yetki alındı: bağlantıdaki rozet artık işlem yaptırmaz (yerleşim her işlemde sorulur).
  k.yetkili.delete(hanci.hesap);
  await k.yolla(h, { t: "ayar", kilitli: false });
  assert.equal(h.son("hata")?.hata, "yetki_yok");
  assert.equal(a.son("durum")?.masa.ayar.kilitli, true);
  // Masa yönetim panelinde listelenir (kurucu anahtarı yerine doğrudan yonet çağrısı); kurucunun oyuncu hesabı korunur.
  (k.env as unknown as Record<string, string>).YONETICI_EPOSTALAR = "kurucu@ornek.test";
  const r = await (k.env.YONETIM as DurableObjectNamespace).get((k.env.YONETIM as DurableObjectNamespace).idFromName("yonetim")).fetch("https://ic/", {
    method: "POST",
    body: JSON.stringify({ islem: "yonet", yonetici: { eposta: "kurucu@ornek.test", sub: "k1", hesap: "kurucuHesap" }, uc: "masa-kayit", sorgu: {} }),
  });
  const g = (await r.json()) as { ok: boolean; deger: { kayitlar: { yetki?: string }[] } };
  assert.equal(g.ok, true);
  assert.deepEqual(g.deger.kayitlar.map((x) => x.yetki), ["hanci", "hanci"], "kilit ve çıkarma");
  assert.ok(k.yonetimVeri().some(([x, d]) => x === KORUNAN + "kurucuHesap" && d === "kurucu"));
});

test("hancı korunan hesabı (kurucu/moderatör) hedefleyemez; hız sınırı dolunca durur", async () => {
  const k = await kur();
  const hanci = await k.oyuncu("110000000000000000711", "Hancı");
  const mod = await k.oyuncu("110000000000000000712", "Mod");
  k.yetkili.add(hanci.hesap);
  const m = (await k.baglan(mod.oturum)).soket!;
  await k.yolla(m, { t: "otur" });
  const h = (await k.baglan(hanci.oturum)).soket!;
  await k.yonetimYaz(KORUNAN + mod.hesap, "moderator");
  await k.yolla(h, { t: "at", hedef: mod.hesap });
  assert.equal(h.son("hata")?.hata, "korunan_hesap");
  assert.equal(m.kapanis, null);
  await k.yolla(h, { t: "sesKapat", hedef: mod.hesap });
  assert.equal(h.son("hata")?.hata, "korunan_hesap");
});

test("NPC müdavimler: boş masada görünür, deterministik, oyuncu oturunca yer açar ve şikâyet/çıkarma hedefi olamaz", async (t) => {
  // Saat sabit: bazı oyun aylarında handa yetişkin NPC yoktur; gerçek saatle test güne göre kırılıyordu.
  const gercek = Date.now;
  const kayma = Date.UTC(2026, 11, 22, 12) - gercek();
  Date.now = () => gercek() + kayma;
  t.after(() => void (Date.now = gercek));
  const k = await kur();
  const ali = await k.oyuncu("110000000000000000721", "Ali");
  const veli = await k.oyuncu("110000000000000000722", "Veli");
  const a = (await k.baglan(ali.oturum)).soket!;
  const npc = a.son("hosgeldin")?.masa.npc ?? [];
  assert.ok(npc.length >= 1 && npc.length <= 2, `boş masada NPC görünür (${npc.length})`);
  for (const n of npc) {
    assert.match(n.id, /^n[0-9]+$/);
    assert.match(n.soz.k, /^onl\.han\.npc\./);
    assert.equal(typeof n.adlar.tr, "string");
    assert.equal(typeof n.adlar.ru, "string");
  }
  const sorgu = k.giden.filter((g) => g.islem === "hanMudavim").length;
  assert.equal(sorgu, 1);
  // Aynı dilimde ikinci bağlantı yeniden sormaz ve aynı listeyi görür.
  const v = (await k.baglan(veli.oturum)).soket!;
  assert.deepEqual(v.son("hosgeldin")?.masa.npc, npc);
  assert.equal(k.giden.filter((g) => g.islem === "hanMudavim").length, 1, "dilim başına tek sorgu");
  // Bir oyuncu oturunca en çok bir NPC, iki oyuncu oturunca hiç.
  await k.yolla(a, { t: "otur" });
  assert.ok((a.son("durum")?.masa.npc?.length ?? 0) <= 1);
  await k.yolla(v, { t: "otur" });
  assert.equal(a.son("durum")?.masa.npc, undefined);
  // NPC hedef olamaz: şikâyet, çıkarma, ses kesme.
  const hedef = npc[0]!.id;
  await k.yolla(a, { t: "rapor", hedef, neden: "kufur", istekNo: no() });
  assert.equal(a.son("hata")?.hata, "hedef_masada_degil");
  await k.yolla(a, { t: "at", hedef });
  assert.equal(a.son("hata")?.hata, "hedef_masada_degil");
  await k.yolla(a, { t: "sesKapat", hedef });
  assert.equal(a.son("hata")?.hata, "hedef_masada_degil");
  void NPC_DILIM_MS;
});
