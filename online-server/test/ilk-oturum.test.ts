// İlk oturum: 13 yaş altının ayak işleri ve yeni oyuncunun ilk üç gerçek günü (uçtan uca): her gün en az üç anlamlı açık eylem.
import test from "node:test";
import assert from "node:assert/strict";
import isleyici, { DunyaDO, HesapDO, YerlesimDO } from "../src/index.ts";
import type { Env } from "../src/tipler.ts";
import { AYAK_ISI_IDLERI, AYAK_ISLERI, ayakIsiOnizleme, ayakIsiYap } from "../src/yerlesim/ayak-isi.ts";
import { GONUL_DENGE, gonulDonumu } from "../src/yerlesim/hal.ts";
import { KAPI_MUSTERI_AYLIK, KAPI_UCRETI } from "../src/yerlesim/temel-is.ts";
import { meslekSec } from "../src/yerlesim/meslek.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";
import { googleYuku, ISTEMCI, jwtImzala, rsaAnahtari, sahteAdAlani, sahteJwks } from "./yardimci.ts";

type Nesne = Record<string, any>;
const GUN = 24 * 60 * 60 * 1000;

test("ayak işi ücreti: işin takat başına ve ayın toplam kazancı temel işin en çok %40'ı", () => {
  const akce = AYAK_ISI_IDLERI.map((id) => AYAK_ISLERI[id].akce);
  assert.equal(akce.length, 4);
  for (const a of akce) assert.ok(a >= 1 && a <= 3 && a <= KAPI_UCRETI[0]! * 0.4, String(a));
  assert.ok(akce.reduce((t, a) => t + a, 0) <= KAPI_UCRETI[0]! * KAPI_MUSTERI_AYLIK * 0.4);
});

test("gönül: çalışan ya da haneli kişi yalnız kalsa da kırılmaz; katkı dengeyi aşırmaz; hiçbiri yoksa eskisi gibi düşer", () => {
  const k = testKasabasi();
  let no = 0;
  const sonuc = (d: { emek?: boolean; hane?: boolean }) => {
    const c = oyuncuEkle(k, ++no);
    for (let i = 1; i <= 100; i++) gonulDonumu(c, k.ay + i, { yalniz: true, husumet: false, evsiz: false, ...d });
    return c.hl![2];
  };
  assert.ok(sonuc({}) < 10, "sohbetsiz, işsiz ve hanesiz: düşer");
  assert.ok(sonuc({ emek: true }) >= 40);
  assert.ok(sonuc({ hane: true }) >= 40);
  const c = oyuncuEkle(k, ++no);
  assert.equal(gonulDonumu(c, k.ay + 1, { yalniz: false, husumet: false, evsiz: false, emek: true, hane: true }), 0);
  assert.equal(c.hl![2], GONUL_DENGE);
});

test("ayak işi: ayda bir kez, takatle sınırlı, tanışıklık verir; 13'ten sonra yalnız mesleksize açık", () => {
  const k = testKasabasi();
  const c = oyuncuEkle(k);
  c.d = k.ay - 12 * 12;
  c.tk = 6; c.ta = k.ay;
  const pa = c.pa;
  const ili = {};
  for (const id of AYAK_ISI_IDLERI) assert.ok(ayakIsiYap(k, c, ili, id, k.ay, "tr").ok, id);
  assert.equal(c.pa - pa, 6);
  assert.equal(c.tk, 2);
  assert.equal(Object.keys(ili).length, 1, "haber bir komşuyla tanıştırır");
  assert.deepEqual(ayakIsiYap(k, c, ili, "su", k.ay, "tr"), { ok: false, hata: "ayak_isi_yapildi" });
  assert.ok(ayakIsiOnizleme(c, k.ay)!.every((x) => x.yapildi));
  assert.ok(ayakIsiOnizleme(c, k.ay + 1)!.every((x) => !x.yapildi));
  assert.equal(ayakIsiYap(k, c, ili, "yok", k.ay, "tr").ok, false);
  c.tk = 0;
  c.kc = [k.ay - 1, 15];
  assert.deepEqual(ayakIsiYap(k, c, ili, "su", k.ay, "tr"), { ok: false, hata: "takat_yok" });
  c.d = k.ay - 30 * 12;
  c.tk = 1;
  assert.equal(ayakIsiOnizleme(c, k.ay)!.length, 4, "mesleksiz yetişkine de açık");
  assert.ok(ayakIsiYap(k, c, ili, "su", k.ay, "tr").ok);
  assert.ok(meslekSec(c, "demirci", k.ay).ok);
  assert.deepEqual(ayakIsiYap(k, c, ili, "su", k.ay, "tr"), { ok: false, hata: "ayak_isi_buyudun" });
  assert.equal(ayakIsiOnizleme(c, k.ay), null);
});

test("yeni oyuncunun ilk üç günü: her gün en az üç farklı açık eylem gerçekten yapılır", async () => {
  const anahtar = await rsaAnahtari("kid-1");
  const jwks = sahteJwks([anahtar]);
  const eskiFetch = globalThis.fetch;
  const eskiSaat = Date.now;
  globalThis.fetch = jwks.getir;
  try {
    let saat = eskiSaat();
    Date.now = () => saat; // hız sınırı da oyun saatini izlesin
    const env = { GOOGLE_CLIENT_ID: ISTEMCI, ZAR_YEDEK_IZINLI: "1", OTURUM_ANAHTARI: "o".repeat(48) } as Env;
    env.HESAP = sahteAdAlani((ctx) => new HesapDO(ctx, env));
    env.DUNYA = sahteAdAlani((ctx) => new DunyaDO(ctx, env));
    const yerlesimler = sahteAdAlani((ctx) => new YerlesimDO(ctx, env, () => saat));
    env.YERLESIM = yerlesimler;
    let oturum = "";
    let sira = 0;
    const cagir = async (yontem: string, yol: string, govde?: Nesne) => {
      saat += 3000;
      const y = await isleyici.fetch(new Request(`https://kronikler-online.test${yol}`, {
        method: yontem, headers: oturum ? { authorization: `Bearer ${oturum}` } : {}, body: govde ? JSON.stringify(govde) : null,
      }), env);
      return { durum: y.status, govde: (await y.json()) as Nesne };
    };
    const yaz = (yol: string, g: Nesne) => cagir("POST", yol, { ...g, istekNo: `ilk-${String(++sira).padStart(5, "0")}` });
    oturum = (await cagir("POST", "/v1/giris", { idToken: await jwtImzala(anahtar, googleYuku(saat)) })).govde.oturum;
    await cagir("POST", "/v1/profil", { ad: "Ayşe", cinsiyet: "kadın", yerlesim: "develi", istekNo: "profil-0001" });

    const paralar: number[] = [];
    for (let gun = 1; gun <= 3; gun++) {
      const y0 = (await cagir("GET", "/v1/yerlesim")).govde;
      assert.ok(y0.ben.yas < 13);
      const yapilan = new Set<string>();
      // 1) Ayak işleri: önizlemede açık görünen gerçekten açıktır.
      const acik = y0.ben.ayakIsleri.filter((x: Nesne) => !x.yapildi);
      assert.equal(acik.length, 4, `gün ${gun}`);
      for (const is of acik.slice(0, 3)) {
        const r = await yaz("/v1/ayak-isi", { is: is.is });
        assert.equal(r.durum, 200, JSON.stringify(r.govde));
        assert.equal(r.govde.akce, is.akce);
        yapilan.add("ayakIsi:" + is.is);
      }
      // 2) Mahalle: o gün açık olan eylemler.
      const npc = y0.harita.flatMap((m: Nesne) => m.kisiler).map((x: Nesne) => x.id).filter((id: string) => id.startsWith("n"));
      for (const tur of ["sohbet", "yardim", ...(gun >= 2 ? ["cirak"] : []), ...(gun >= 3 ? ["mektep"] : [])]) {
        for (const hedef of tur === "mektep" ? [undefined] : npc.slice(0, 12)) {
          const r = await yaz("/v1/eylem", { tur, hedef });
          if (r.durum === 200) { yapilan.add(tur); break; }
          if (r.govde.hata === "takat_yok") break;
        }
      }
      assert.ok(yapilan.size >= 3, `gün ${gun}: ${[...yapilan].join(", ")}`);
      assert.ok([...yapilan].some((x) => !x.startsWith("ayakIsi")), "yalnız ayak işi değil");
      const y1 = await cagir("GET", "/v1/yerlesim");
      assert.equal(y1.durum, 200, JSON.stringify(y1.govde));
      paralar.push(y1.govde.ben.para);
      saat += GUN;
      const { ornek } = [...yerlesimler.ornekler.values()][0]!;
      for (let i = 0; i < 3; i++) await ornek.alarm();
    }
    assert.ok(paralar[2]! > paralar[0]! && paralar[2]! >= 15, `akçe: ${paralar.join(" → ")}`);
    // Aynı istekNo ikinci kez ödemez.
    const g = { is: "supur", istekNo: "ilk-tekrar-01" };
    const a = await cagir("POST", "/v1/ayak-isi", g);
    const b = await cagir("POST", "/v1/ayak-isi", g);
    assert.equal(a.durum, 200, JSON.stringify(a.govde));
    assert.deepEqual(a.govde, b.govde);
    // Deftere geçer (gelir "eylem" kaleminde).
    console.log(`# ilk üç gün akçe: ${paralar.join(" → ")}`);
  } finally {
    globalThis.fetch = eskiFetch;
    Date.now = eskiSaat;
  }
});
