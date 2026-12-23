// Suç ve asayiş (saf çekirdek): kapılar, korunum, gizlilik, iz tahtası, kararlar, ortaklık, itiraf matrisi, hüküm, sicil,
// yaşam döngüsü (ölüm, vâris, göç, silme, engel), zar sırrı yokluğu ve ağacın 12 düğümünün tek tek etkisi.
import test from "node:test";
import assert from "node:assert/strict";
import { MALLAR, type MalId } from "../src/icerik/mallar.ts";
import { adayUygunMu } from "../src/siyaset/makam.ts";
import { bolgeKur } from "../src/siyaset/bolge.ts";
import { hanedanKasabasi } from "../src/yerlesim/hanedan.ts";
import { BECERILER, NAMLAR, takatTazele } from "../src/yerlesim/karakter.ts";
import { oyuncuProfili } from "../src/yerlesim/iliski.ts";
import { seviyeVer } from "../src/yerlesim/beceri.ts";
import { ADSIZ_ARA_AY, AGAC_PUAN_TAVAN, SUC_DALLARI, SUC_DUGUMLERI, agacGorunumu, agacPuani, donumNoktasi, dugumAl, dugumHali, type SucDugumu } from "../src/yerlesim/suc-agac.ts";
import {
  CELP_SURE_AY, DELIL_ESIK, DOSYA_OMRU_AY, IZLER, IZ_CEVAPLARI, SUC_ASAYIS_TABAN, SUC_AYLIK, SUC_HAZINE_TABAN, SUC_STOK_TABAN, depoDegeri, depoOku, DEPO,
  dosyaKimlik, gorevDelili, gorunenHazine, sucAl, sucEmaneti, sucKisiSil, sucOrtakligiIptal, sucDavetleri, type SucDosyasi,
} from "../src/yerlesim/suc-dosya.ts";
import { yeraltiGorunumu } from "../src/yerlesim/suc-gorunum.ts";
import { CEZALAR, GECIM_PAYI, aramaSezisi, dereceler, sucDonumu, type Derece } from "../src/yerlesim/suc-hukum.ts";
import { HAMLE, KURGU, asayisIslem, izCozuldu, kurguIzleri } from "../src/yerlesim/suc-iz.ts";
import { failKarari, iadeBedeli, izSilDegeri } from "../src/yerlesim/suc-karar.ts";
import { sicilEmegi, sicilVar, sicilYaz } from "../src/yerlesim/suc-sicil.ts";
import { ganimetDegeri, isEngeli, ortaklikIslem, sucIsle, sucIzi, sucSansi, type SucSonucu } from "../src/yerlesim/suc.ts";
import { gostergeOku } from "../src/yerlesim/topluluk-kayit.ts";
import { donusKartiSec } from "../src/yerlesim/donus.ts";
import { engelle } from "../src/yerlesim/engel.ts";
import { toplumAl } from "../src/yerlesim/toplum.ts";
import { sirliTohum, zarSirriAyarla } from "../src/yerlesim/zar-sirri.ts";
import type { Karakter, Kasaba, Olay, OlayTaslagi } from "../src/yerlesim/tipler.ts";
import { oyuncuEkle, testKasabasi } from "./kasaba-yardimci.ts";

type Nesne = Record<string, any>;
const AY = 40;

function kasaba(oyuncu = 2, tohum = "develi"): { k: Kasaba; o: Karakter[] } {
  const k = testKasabasi("develi", AY);
  k.y = tohum;
  k.st = { bez: 8, un: 8, tuz: 10 };
  hanedanKasabasi(k).hz = 40;
  const o = Array.from({ length: oyuncu }, (_, i) => {
    const c = oyuncuEkle(k, i + 1, AY - 20 * 12);
    k.sakin.find((s) => s.o === c.o)!.gi = AY - 20;
    c.e = 9000 + i;
    c.pa = 60;
    return c;
  });
  return { k, o };
}
const deger = (r: SucSonucu): Nesne => {
  assert.ok(r.ok, JSON.stringify(r));
  return r.deger.yanit as Nesne;
};
const hataKodu = (r: { ok: boolean; hata?: string }): string | undefined => (r.ok ? undefined : r.hata);
/** `oldu` istenen sonucu veren bir kader (tohum) bulur; iş gerçekten sunucunun zarıyla yapılır. */
function isle(g: Nesne, istenen: "oldu" | "bosa" | "cekildi", hazirla: (k: Kasaba, o: Karakter[]) => void = () => {}, oyuncu = 2) {
  for (let i = 0; i < 200; i++) {
    const { k, o } = kasaba(oyuncu, `kader${i}`);
    hazirla(k, o);
    const r = sucIsle(k, o[0]!, { islem: "isle", ...g }, AY);
    assert.ok(r.ok, JSON.stringify(r));
    if ((r.deger.yanit as Nesne).sonuc.tur === istenen) return { k, o, y: (r.deger.yanit as Nesne).sonuc as Nesne, d: k.su!.d.at(-1)!, olaylar: r.deger.olaylar };
  }
  throw new Error("kader bulunamadı");
}
const don = (k: Kasaba, n = 1): OlayTaslagi[] => {
  const l: OlayTaslagi[] = [];
  for (let i = 0; i < n; i++) {
    k.ay++;
    l.push(...sucDonumu(k, k.ay));
    for (const c of k.kar.values()) takatTazele(c, k.ay);
  }
  return l;
};
/** NPC aramasını ve gezgini saf dışı bırakan, dosyayı doğrudan kadıya götüren kısayol. */
const celpeGotur = (k: Kasaba, d: SucDosyasi) => {
  don(k);
  d.dl = d.gd = DELIL_ESIK + 10;
  don(k);
  assert.equal(d.d, "celp");
};
const toplamAkce = (k: Kasaba) => [...k.kar.values()].reduce((t, c) => t + c.pa, 0) + (k.hd?.hz ?? 0) + sucEmaneti(k) + depoOku(k).a;
const toplamMal = (k: Kasaba, m: string) => [...k.kar.values()].reduce((t, c) => t + (c.ev?.[m] ?? 0), 0) + (k.st?.[m] ?? 0) + (depoOku(k).m[m] ?? 0) + (k.su?.d ?? []).reduce((t, d) => t + (d.em?.mal[m] ?? 0), 0);
const dugumVer = (c: Karakter, ...d: SucDugumu[]) => void (c.sg = { m: [], d });

test("kapılar: yaş, yerleşme süresi, aylık tavan, takat ve bozuk istek", () => {
  const { k, o } = kasaba(1);
  const c = o[0]!;
  const g = { islem: "isle", is: "kese", plan: "hileli" };
  const s = k.sakin[0]!;
  s.gi = AY - 13;
  assert.equal(hataKodu(sucIsle(k, c, g, AY)), "suc_sure");
  s.gi = AY - 14;
  c.d = AY - 15 * 12;
  assert.equal(hataKodu(sucIsle(k, c, g, AY)), "yas_kapisi");
  c.d = AY - 20 * 12;
  for (const x of [{ ...g, plan: "sihirli" }, { ...g, is: "banka" }, { ...g, usul: "yok" }, { ...g, ortak: "o2" }, { islem: "isle" }]) assert.equal(hataKodu(sucIsle(k, c, x, AY)), "gecersiz_istek");
  // İstemciden gelen sonuç, oran, ganimet ya da sahiplik okunmaz.
  const once = sucSansi(k, c, { is: "kese", plan: "hileli" }, AY).toplam;
  const y = deger(sucIsle(k, c, { ...g, sans: 100, oldu: true, ganimet: { akce: 9999 }, zar: 1 }, AY));
  assert.equal(y.sonuc.sans.toplam, once);
  assert.ok((y.sonuc.ganimet?.akce ?? 0) <= 9);
  assert.equal(hataKodu(sucIsle(k, c, g, AY)), undefined);
  assert.equal(SUC_AYLIK, 2);
  assert.equal(hataKodu(sucIsle(k, c, g, AY)), "suc_kota");
  const { k: k2, o: o2 } = kasaba(1);
  o2[0]!.tk = 0;
  o2[0]!.ta = AY;
  const h = structuredClone([...k2.kar]);
  assert.equal(hataKodu(sucIsle(k2, o2[0]!, g, AY)), "takat_yok");
  assert.deepEqual([...k2.kar], h, "hata hiçbir şeyi değiştirmez");
  assert.equal(k2.su?.d.length ?? 0, 0);
});

test("korunum: ganimet kasabadan düşer, taban korunur, akçe ve mal hiçbir yolda çoğalmaz", () => {
  for (const [is, ek] of [["kese", {}], ["ambar", {}], ["kervansaray", { ortak: "npc" }]] as const) {
    for (let i = 0; i < 40; i++) {
      const { k, o } = kasaba(1, `korunum${i}`);
      const a0 = toplamAkce(k);
      const m0 = Object.fromEntries((Object.keys(MALLAR) as MalId[]).map((m) => [m, toplamMal(k, m)]));
      const y = deger(sucIsle(k, o[0]!, { islem: "isle", is, plan: "zor", ...ek }, AY)).sonuc;
      assert.equal(toplamAkce(k), a0);
      for (const m of Object.keys(m0)) assert.equal(toplamMal(k, m), m0[m]);
      assert.ok(k.hd!.hz >= SUC_HAZINE_TABAN);
      for (const n of Object.values(k.st!)) assert.ok(n! >= SUC_STOK_TABAN);
      if (y.tur === "oldu") assert.ok(ganimetDegeri(y.ganimet) > 0);
      else assert.equal(y.ganimet, null);
      const d = k.su!.d[0]!;
      deger(failKarari(k, o[0]!, { islem: "izSil", dosya: dosyaKimlik(d.i), iz: "saat" }, AY));
      if (y.tur === "oldu") deger(failKarari(k, o[0]!, { islem: "yerineKoy", dosya: dosyaKimlik(d.i) }, AY));
      assert.equal(toplamAkce(k), a0, "sus payı ve iade emanette bekler");
    }
  }
});

test("boş kasaba: hazine ve stok sıfırken yolcu deposu iş verir; tavanlıdır, dönümde yavaş dolar", () => {
  const { k, o } = kasaba(1);
  k.st = {};
  k.hd!.hz = 0;
  assert.equal(isEngeli(k, o[0]!, "kese", AY), undefined);
  assert.equal(isEngeli(k, o[0]!, "ambar", AY), undefined);
  sucAl(k).dp = { a: 0, m: {} };
  assert.equal(isEngeli(k, o[0]!, "kese", AY), "suc_bos");
  assert.equal(isEngeli(k, o[0]!, "ambar", AY), "suc_bos");
  don(k, 40);
  assert.ok(depoOku(k).a <= DEPO.akceTavan && depoDegeri(depoOku(k).m) <= DEPO.malTavan);
  assert.equal(isEngeli(k, o[0]!, "kese", k.ay), undefined);
});

test("oran dökümü: beceri, plan, asayiş, devriye ve nöbet kalemiyle görünür; toplam sınırlar içindedir", () => {
  const { k, o } = kasaba(1);
  const c = o[0]!;
  const x = { is: "kese", plan: "temkinli" } as const;
  const once = sucSansi(k, c, x, AY);
  assert.equal(once.toplam, once.kalemler.reduce((t, y) => t + y.d, 0));
  c.be[BECERILER.indexOf("gizlilik")] = 60;
  assert.ok(sucSansi(k, c, x, AY).toplam > once.toplam);
  assert.ok(sucIzi(k, c, x, AY).toplam < sucIzi(kasaba(1).k, kasaba(1).o[0]!, x, AY).toplam + 1);
  k.ek = { ...(k.ek ?? {}), hg: [{ i: 1, tur: "devriye", ac: AY, sa: AY, odul: 1, d: "tamam" }, { i: 2, tur: "nobet", ac: AY, sa: AY, odul: 1, d: "tamam" }] } as never;
  const goz = sucSansi(k, c, x, AY);
  assert.ok(goz.kalemler.some((y) => y.k === "sans.suc.devriye" && y.d < 0));
  assert.ok(goz.kalemler.some((y) => y.k === "sans.suc.nobet" && y.d < 0));
});

test("zaman akışı: yeni iş dönüme dek kimseye görünmez, hazine rakamı saati ele vermez; sonra faili anmadan duyulur", () => {
  const { k, o, d } = isle({ is: "kese", plan: "hileli" }, "oldu");
  assert.ok(d.g.akce! > 0);
  assert.equal(gorunenHazine(k), 40, "fark edilmemiş kayıp herkese açık hazineye geri eklenir");
  assert.deepEqual(yeraltiGorunumu(k, o[1]!, AY, "tr").asayis.dosyalar, []);
  assert.equal(hataKodu(asayisIslem(k, o[1]!, { islem: "izSur", dosya: dosyaKimlik(d.i), iz: "saat" }, AY)), "suc_dosya_yok");
  const l = don(k);
  assert.equal(gorunenHazine(k), k.hd!.hz);
  const kesif = l.find((x) => x.k === "olay.suc.kesif.kese")!;
  assert.deepEqual([kesif.w, kesif.h, kesif.g, kesif.p], ["", "", "", { is: "kese" }]);
  assert.equal(yeraltiGorunumu(k, o[1]!, k.ay, "tr").asayis.dosyalar.length, 1);
});

/** Aynı işi o1 ya da o2 yapmış iki evren: üçüncü kişiye dönen her şey birebir aynı olmalıdır. */
function ikizEvren(fail: 0 | 1, usul?: string) {
  const { k, o } = kasaba(3, "ikiz");
  for (const c of o) c.sg = { m: ["ilkKese"], d: [] };
  if (usul) for (const c of o) c.sg!.d.push("gozKulak", "sahteIz");
  const d: SucDosyasi = {
    i: 123456789, t: "ambar", a: AY, d: "yeni", pl: "hileli", b: 1, f: [o[fail]!.o], g: { mal: { bez: 2 } }, py: { [o[fail]!.o]: { mal: { bez: 2 } } }, dl: 30, gd: 30, on: 30,
    z: [[0, 12, 0, 1], [1, 16, 0, 2], [2, 10, 0, 1], [0, 14, 0, 1]], ...(usul ? { us: "sahte" as const, sh: 1 } : {}),
  };
  sucAl(k).d.push(d);
  return { k, o, d };
}

test("gizlilik: failin kim olduğu üçüncü kişinin hiçbir yanıtını, hatasını, haberini ya da sayısını değiştirmez (3 kişilik kasaba)", () => {
  for (const usul of [undefined, "sahte"]) {
    const iz = (fail: 0 | 1) => {
      const { k, o, d } = ikizEvren(fail, usul);
      const c = o[2]!;
      const cikti: unknown[] = [];
      const bak = () => cikti.push(structuredClone([yeraltiGorunumu(k, c, k.ay, "tr"), gorunenHazine(k), oyuncuProfili(k, c, o[0]!, "tr"), oyuncuProfili(k, c, o[1]!, "tr")]));
      const dene = (g: Nesne) => cikti.push([asayisIslem(k, c, { dosya: dosyaKimlik(d.i), ...g }, k.ay), failKarari(k, c, { dosya: dosyaKimlik(d.i), islem: "teslim" }, k.ay)]);
      bak();
      dene({ islem: "izSur", iz: "saat" });
      for (let n = 0; n < 7; n++) {
        // Fail her ay gizlice bir şey yapar.
        if (n === 1) deger(failKarari(k, o[fail]!, { islem: "izSil", dosya: dosyaKimlik(d.i), iz: "tanik" }, k.ay));
        bak();
        cikti.push(don(k).filter((x) => x.g === "" || x.g === c.o));
        bak();
        dene({ islem: "izSur", iz: IZLER[n % 4] });
        dene({ islem: "izSur", iz: "tanik" });
        dene({ islem: "kurgu", kurgu: { saat: "aksam", tanik: "cati", alet: "ip", mal: "han" } });
        cikti.push(gorevDelili(k, c.o, "devriye", false, k.ay));
        if (d.d !== "acik") break;
      }
      const metin = JSON.stringify(cikti);
      return { cikti, metin, d };
    };
    const a = iz(0);
    const b = iz(1);
    assert.deepEqual(a.cikti, b.cikti);
    assert.equal(a.d.d, "celp", "senaryo eşiğe kadar gider");
  }
});

test("gizlilik: asayişçi failin kendisi, ortağı ya da hanesi olsa da yanıt farklı değildir; dosya numarası sıra sezdirmez", () => {
  const yanit = (kim: 0 | 2) => {
    const { k, o, d } = ikizEvren(0);
    don(k);
    const c = o[kim]!;
    return JSON.stringify([asayisIslem(k, c, { islem: "izSur", dosya: dosyaKimlik(d.i), iz: "alet" }, k.ay), gorevDelili(k, c.o, "devriye", false, k.ay), yeraltiGorunumu(k, c, k.ay, "tr").asayis]);
  };
  assert.equal(yanit(0), yanit(2));
  const { k, o } = kasaba(1);
  deger(sucIsle(k, o[0]!, { islem: "isle", is: "kese", plan: "zor" }, AY));
  deger(sucIsle(k, o[0]!, { islem: "isle", is: "kese", plan: "zor" }, AY));
  assert.ok(Math.abs(k.su!.d[0]!.i - k.su!.d[1]!.i) > 1);
});

test("iz sürme: cevaplar tutarlı, hamle gerçekten daraltır, hamle ve kurgu sınırlıdır; kurgu kişi adı istemez", () => {
  const { k, o, d } = ikizEvren(0);
  const c = o[2]!;
  don(k);
  const id = dosyaKimlik(d.i);
  const h1 = deger(asayisIslem(k, c, { islem: "izSur", dosya: id, iz: "saat" }, k.ay)).sonuc;
  assert.equal(h1.elenen.length, 1);
  assert.notEqual(h1.elenen[0], IZ_CEVAPLARI.saat[0], "gerçek cevap hiç elenmez");
  assert.equal(h1.cevap, null);
  const h2 = deger(asayisIslem(k, c, { islem: "izSur", dosya: id, iz: "saat" }, k.ay)).sonuc;
  assert.equal(h2.cevap, IZ_CEVAPLARI.saat[0]);
  assert.equal(HAMLE.aylik, 2);
  assert.equal(hataKodu(asayisIslem(k, c, { islem: "izSur", dosya: id, iz: "mal" }, k.ay)), "suc_hamle_bitti");
  const dogru = { saat: "aksam", tanik: "cati", alet: "ip", mal: "han" };
  const yanlis = deger(asayisIslem(k, c, { islem: "kurgu", dosya: id, kurgu: { ...dogru, saat: "seher", mal: "kir" } }, k.ay)).sonuc;
  assert.deepEqual([yanlis.tutan, yanlis.delil], [2, 0]);
  assert.equal(hataKodu(asayisIslem(k, c, { islem: "kurgu", dosya: id, kurgu: dogru }, k.ay)), "suc_kurgu_denendi");
  takatTazele(o[1]!, k.ay);
  assert.equal(deger(asayisIslem(k, o[1]!, { islem: "kurgu", dosya: id, kurgu: { ...dogru, mal: "kir" } }, k.ay)).sonuc.delil, KURGU.eksik);
  k.ay++;
  takatTazele(c, k.ay);
  const t = deger(asayisIslem(k, c, { islem: "kurgu", dosya: id, kurgu: dogru }, k.ay)).sonuc;
  assert.deepEqual([t.tutan, t.delil], [4, KURGU.tam]);
  assert.ok(d.z.every((z) => izCozuldu(z!)));
  assert.equal(hataKodu(asayisIslem(k, o[1]!, { islem: "kurgu", dosya: id, kurgu: dogru }, k.ay)), "suc_kurgu_tamam");
  for (const g of [{ kurgu: "o1" }, { kurgu: { saat: "o1" } }, { kurgu: null }]) assert.equal(hataKodu(asayisIslem(k, c, { islem: "kurgu", dosya: id, ...g }, k.ay)), "gecersiz_istek");
});

test("meslek kancaları: ehil iz sürer, sahte belgeyi tanır, amir kurguyu güçlendirir, hancı sözü susturur", () => {
  const ehil = (dugum: string, sv: number, iz: string) => {
    const { k, o, d } = ikizEvren(0);
    don(k);
    const c = o[2]!;
    const g = { islem: "izSur", dosya: dosyaKimlik(d.i), iz };
    const once = deger(asayisIslem(structuredClone(k), structuredClone(c), g, k.ay)).sonuc;
    seviyeVer(c, dugum, sv);
    const sonra = deger(asayisIslem(k, c, g, k.ay)).sonuc;
    return { once, sonra, d };
  };
  for (const [dugum, sv, iz] of [["asker.kapiMuhafizligi", 1, "saat"], ["arabulucu.sahitDinleme", 3, "tanik"], ["katip.sicilHakki", 1, "alet"], ["hanci.soylentiAgi", 1, "mal"]] as const) {
    const { once, sonra, d } = ehil(dugum, sv, iz);
    assert.equal(once.cevap, null, dugum);
    assert.equal(sonra.cevap, IZ_CEVAPLARI[iz][d.z[IZLER.indexOf(iz)]![0]], dugum);
    assert.ok(sonra.delil > once.delil && sonra.hizmetPuani > 0, dugum);
    if (iz === "tanik") assert.equal(d.tb, d.gd, "şahidin sözü zapta geçer");
  }
  // Kâtip: yanıltıcı izi hamle yitirmeden ayıklar.
  const { k, o, d } = ikizEvren(0, "sahte");
  don(k);
  const c = o[2]!;
  const g = { islem: "izSur", dosya: dosyaKimlik(d.i), iz: "tanik" };
  const cop = structuredClone(k);
  const siradan = deger(asayisIslem(cop, cop.kar.get("o3")!, g, k.ay)).sonuc;
  assert.deepEqual([siradan.yaniltici, siradan.elenen], [true, []]);
  seviyeVer(c, "katip.sicilHakki", 2);
  const katip = deger(asayisIslem(k, c, g, k.ay)).sonuc;
  assert.ok(katip.yaniltici && katip.ayikladi && katip.elenen.length === 1 && katip.delil > siradan.delil);
  // Divan: asayiş amiri doğru kurguyu daha ağır basar.
  const amir = ikizEvren(0);
  don(amir.k);
  seviyeVer(amir.o[2]!, "divan.subasilik", 2);
  assert.equal(deger(asayisIslem(amir.k, amir.o[2]!, { islem: "kurgu", dosya: dosyaKimlik(amir.d.i), kurgu: { saat: "aksam", tanik: "cati", alet: "ip", mal: "han" } }, amir.k.ay)).sonuc.delil, KURGU.tam + KURGU.amir);
  // Hancı: handa dolaşan sözü durdurur (failin iz kaybettirmesi güçlenir).
  const f = kasaba(1).o[0]!;
  const v = izSilDegeri(f);
  seviyeVer(f, "hanci.soylentiAgi", 2);
  assert.ok(izSilDegeri(f) > v);
});

test("kararlar: iz kaybettirme ayda bir, görünüşü dönümde; yerine koyan ganimeti verir; teslim hafif ve hemen kapanır", () => {
  const { k, o, d } = isle({ is: "ambar", plan: "hileli" }, "oldu");
  const f = o[0]!;
  const id = dosyaKimlik(d.i);
  don(k);
  const [dl0, gd0, z0] = [d.dl, d.gd, d.z[1]![1]];
  deger(failKarari(k, f, { islem: "izSil", dosya: id, iz: "tanik" }, k.ay));
  assert.ok(d.dl < dl0 && d.gd === gd0 && d.z[1]![1] === z0, "asayişçi aynı ay hiçbir fark görmez");
  assert.equal(hataKodu(failKarari(k, f, { islem: "izSil", dosya: id, iz: "saat" }, k.ay)), "suc_iz_silindi");
  assert.equal(hataKodu(failKarari(k, o[1]!, { islem: "izSil", dosya: id, iz: "saat" }, k.ay)), "suc_dosya_yok");
  don(k);
  assert.equal(d.z[1]![1], Math.floor(z0 / 2));
  assert.deepEqual(yeraltiGorunumu(k, o[1]!, k.ay, "tr").asayis.dosyalar.find((x) => x.id === id)!.izler.filter((x) => x.bulanik).map((x) => x.id), ["tanik"]);
  const bedel = iadeBedeli(f, d.py[f.o]);
  deger(failKarari(k, f, { islem: "yerineKoy", dosya: id }, k.ay));
  assert.deepEqual(d.em, bedel);
  assert.equal(hataKodu(failKarari(k, f, { islem: "yerineKoy", dosya: id }, k.ay)), "suc_karar_yok");
  assert.equal(hataKodu(failKarari(k, f, { islem: "sus", dosya: id }, k.ay)), "suc_karar_yok");
  d.dl = 10;
  const l = don(k);
  assert.equal(d.d, "iade");
  assert.ok(l.some((x) => x.k === "olay.suc.iade" && x.w === "" && x.g === ""));
  assert.deepEqual([d.f, d.py], [[], {}], "kapanan dosyada fail unutulur");
  assert.ok(f.sg!.m.includes("yerineKonan"));

  const t = isle({ is: "kese", plan: "zor" }, "oldu");
  const y = deger(failKarari(t.k, t.o[0]!, { islem: "teslim", dosya: dosyaKimlik(t.d.i) }, AY)).sonuc;
  assert.equal(y.ceza.derece, 1);
  assert.equal(t.d.d, "hukum");
  assert.ok(sicilVar(t.o[0]!, AY + CEZALAR[1]!.sicil - 1) && !sicilVar(t.o[0]!, AY + CEZALAR[1]!.sicil));
  assert.equal(hataKodu(failKarari(t.k, t.o[0]!, { islem: "teslim", dosya: dosyaKimlik(t.d.i) }, AY)), "suc_dosya_yok");
});

test("hüküm: eşik, çağrı ve süre; ceza ödenebilir kadar, hazineye; nam, görüş, sicil bir kez; kronikte neden", () => {
  const { k, o, d } = isle({ is: "kese", plan: "hileli" }, "oldu");
  const f = o[0]!;
  const n0 = f.nm[NAMLAR.indexOf("mertlik")] = 30;
  k.ili.get(f.o)![String(k.npc[0]!.i)] = { t: 5, an: [], kp: 0 } as never;
  celpeGotur(k, d);
  f.pa = GECIM_PAYI + 3;
  const a0 = toplamAkce(k) - depoOku(k).a;
  for (let i = 0; i < CELP_SURE_AY - 1; i++) {
    assert.equal(don(k).some((x) => x.k.startsWith("olay.suc.hukum")), false);
  }
  const l = don(k);
  const h = l.find((x) => x.k === "olay.suc.hukum.2")!;
  assert.deepEqual([h.w, h.h, h.p.ceza], [f.o, f.o, 3]);
  assert.equal(f.pa, GECIM_PAYI);
  assert.equal(toplamAkce(k) - depoOku(k).a, a0);
  assert.equal(f.nm[NAMLAR.indexOf("mertlik")], n0 - CEZALAR[2]!.nam);
  assert.deepEqual(k.ili.get(f.o)![String(k.npc[0]!.i)]!.an.at(-1)!.slice(0, 2), ["suc", CEZALAR[2]!.gorus]);
  assert.ok(sicilVar(f, k.ay));
  assert.ok(k.kq!.some((x) => x.k === "kronik.suc.hukum"));
  const once = structuredClone(f);
  don(k, 2);
  assert.equal(f.pa, once.pa, "aynı dosya ikinci kez ceza kesmez");
  assert.equal(yeraltiGorunumu(k, o[1]!, k.ay, "tr").asayis.kapanan[0]!.hukum[0]!.derece, 2);
});

test("itiraf matrisi: sus/sus, itiraf/sus, itiraf/itiraf, kararsız; yoksa ağır yok; söz, iade, vekil, kaçış", () => {
  const m = (kr: Nesne, ek: Nesne = {}): Derece[] => [...dereceler({ kr, ...ek } as never, ["o1", "o2"]).values()];
  assert.deepEqual(m({}), [1, 1]);
  assert.deepEqual(m({ o1: "sus", o2: "sus" }), [1, 1]);
  assert.deepEqual(m({ o1: "itiraf", o2: "sus" }), [0, 3]);
  assert.deepEqual(m({ o1: "itiraf" }), [0, 2], "yokken en ağır ceza verilmez");
  assert.deepEqual(m({ o1: "itiraf", o2: "itiraf" }), [2, 2]);
  assert.deepEqual(m({ o1: "itiraf", o2: "sus" }, { sz: 1 }), [1, 3], "sözü bozan bağışlanmaz");
  assert.deepEqual(m({ o1: "itiraf", o2: "sus" }, { ia: ["o2"] }), [0, 2]);
  const tek = (ek: Nesne = {}) => dereceler({ ...ek } as never, ["o1"]).get("o1");
  assert.deepEqual([tek(), tek({ us: "vekil" }), tek({ sy: { o1: 0 } }), tek({ ia: ["o1"] }), tek({ ia: ["o1"], us: "vekil" })], [2, 1, 3, 1, 0]);
});

function ortaklikKur(soz = false) {
  const { k, o } = kasaba(3);
  if (soz) dugumVer(o[0]!, "gozKulak", "agizBirligi");
  const id = deger(ortaklikIslem(k, o[0]!, { islem: "davet", hedef: "o2", plan: "hileli", ...(soz ? { soz: true } : {}) }, AY)).ortaklik as string;
  return { k, o, id };
}

test("ortaklık: davet, kabul, ret, vazgeçme, süre; iki açık rıza olmadan iş yok; eşit pay; engel ve küme", () => {
  const { k, o, id } = ortaklikKur();
  const [a, b, c] = o as [Karakter, Karakter, Karakter];
  const g = { islem: "isle", ortaklik: id };
  assert.equal(hataKodu(sucIsle(k, a, g, AY)), "suc_ortaklik_yok", "kabul edilmeden iş yok");
  assert.equal(hataKodu(ortaklikIslem(k, c, { islem: "kabul", ortaklik: id }, AY)), "suc_ortaklik_yok");
  assert.equal(hataKodu(ortaklikIslem(k, a, { islem: "kabul", ortaklik: id }, AY)), "suc_ortaklik_yok", "davet eden kendisi kabul edemez");
  assert.equal(hataKodu(ortaklikIslem(k, a, { islem: "davet", hedef: "o3", plan: "zor" }, AY)), "suc_ortaklik_var");
  assert.equal(sucDavetleri(k, "o2").ortaklik!.length, 1);
  assert.deepEqual(sucDavetleri(k, "o3"), {}, "davet yoksa alan hiç gitmez");
  assert.equal(yeraltiGorunumu(k, c, AY, "tr").gece.ortaklik.length, 0);
  deger(ortaklikIslem(k, b, { islem: "kabul", ortaklik: id }, AY));
  assert.equal(hataKodu(sucIsle(k, b, g, AY)), "suc_ortaklik_yok", "işi davet eden yürütür");
  b.tk = 0;
  b.ta = AY;
  assert.equal(hataKodu(sucIsle(k, a, g, AY)), "suc_ortak_hazir_degil");
  b.tk = 6;
  b.sc = [AY, SUC_AYLIK];
  assert.equal(hataKodu(sucIsle(k, a, g, AY)), "suc_ortak_hazir_degil", "ortağın bu ay iş yaptığı söylenmez");
  delete b.sc;
  const [ta, tb] = [a.tk, b.tk];
  const y = deger(sucIsle(k, a, g, AY)).sonuc;
  assert.deepEqual([ta - a.tk, tb - b.tk], [3, 3]);
  const d = k.su!.d[0]!;
  assert.deepEqual(d.f, ["o1", "o2"]);
  if (y.tur === "oldu") assert.ok(Math.abs(ganimetDegeri(d.py.o1) - ganimetDegeri(d.py.o2)) <= 12);
  assert.equal(k.su!.or.length, 0);
  assert.equal(hataKodu(sucIsle(k, a, g, AY)), "suc_ortaklik_yok", "aynı ortaklık ikinci iş vermez");

  const r = ortaklikKur();
  deger(ortaklikIslem(r.k, r.o[1]!, { islem: "ret", ortaklik: r.id }, AY));
  assert.equal(hataKodu(ortaklikIslem(r.k, r.o[0]!, { islem: "davet", hedef: "o2", plan: "zor" }, AY)), "suc_ortak_erken");
  assert.equal(hataKodu(ortaklikIslem(r.k, r.o[0]!, { islem: "davet", hedef: "o1", plan: "zor" }, AY)), "hedef_uygun_degil");
  const s = ortaklikKur();
  assert.equal(don(s.k, 2).filter((x) => x.k === "olay.suc.davetBitti").length, 2, "süre dolunca ikisine de haber");
  assert.equal(s.k.su!.or.length, 0);
  const v = ortaklikKur();
  deger(ortaklikIslem(v.k, v.o[0]!, { islem: "vazgec", ortaklik: v.id }, AY));
  assert.equal(v.k.su!.or.length, 0);

  const e = ortaklikKur();
  engelle(toplumAl(e.k), "o2", "o1", AY);
  assert.equal(sucOrtakligiIptal(e.k, "o2", "o1"), true);
  assert.equal(e.k.su!.or.length, 0);
  assert.equal(hataKodu(ortaklikIslem(e.k, e.o[0]!, { islem: "davet", hedef: "o2", plan: "zor" }, AY)), "engelli");
  const h = kasaba(2);
  h.o[0]!.kk = h.o[1]!.kk = ["iz"];
  assert.equal(hataKodu(ortaklikIslem(h.k, h.o[0]!, { islem: "davet", hedef: "o2", plan: "zor" }, AY)), "ayni_kume");
});

test("ortak kararı hükme dek gizli, hükümde ilişkiye yazılır; satan ve satılan", () => {
  const kur = () => {
    const { k, o, id } = ortaklikKur();
    deger(ortaklikIslem(k, o[1]!, { islem: "kabul", ortaklik: id }, AY));
    deger(sucIsle(k, o[0]!, { islem: "isle", ortaklik: id }, AY));
    return { k, o, d: k.su!.d[0]! };
  };
  const { k, o, d } = kur();
  const [a, b] = o as [Karakter, Karakter];
  don(k);
  const once = JSON.stringify(yeraltiGorunumu(k, a, k.ay, "tr").gece.dosyalar);
  deger(failKarari(k, b, { islem: "sus", dosya: dosyaKimlik(d.i) }, k.ay));
  assert.equal(JSON.stringify(yeraltiGorunumu(k, a, k.ay, "tr").gece.dosyalar), once, "ortağın kararı görünmez");
  assert.equal(hataKodu(failKarari(k, a, { islem: "teslim", dosya: dosyaKimlik(d.i) }, k.ay)), "suc_karar_yok");
  deger(failKarari(k, a, { islem: "itiraf", dosya: dosyaKimlik(d.i) }, k.ay));
  assert.equal(don(k).filter((x) => x.k === "olay.suc.celp").length, 2, "itiraf dosyayı kadıya götürür; ikisi de çağrılır");
  assert.equal(JSON.stringify(yeraltiGorunumu(k, b, k.ay, "tr")).includes("itiraf\""), true);
  assert.equal(yeraltiGorunumu(k, b, k.ay, "tr").gece.dosyalar[0]!.kararim, "sus");
  const l = don(k, CELP_SURE_AY);
  assert.equal(d.hk!.find((x) => x.kisi.i === "o1")!.sev, 0);
  assert.equal(d.hk!.find((x) => x.kisi.i === "o2")!.sev, 3);
  assert.equal(b.tn.o1, "dusman");
  assert.ok(l.some((x) => x.k === "olay.suc.satti" && x.g === "o2"));

  const s = kur();
  celpeGotur(s.k, s.d);
  const son = don(s.k, CELP_SURE_AY);
  assert.deepEqual(s.d.hk!.map((x) => x.sev), [1, 1]);
  assert.equal(son.filter((x) => x.k === "olay.suc.sadik").length, 2);
});

test("ödül: aydınlatan nam alır, akçe almaz; fail, ortağı ve aynı küme ödül almaz, bunu önceden öğrenemez", () => {
  const kur = (kume: boolean) => {
    const { k, o, d } = ikizEvren(0);
    if (kume) o[0]!.kk = o[2]!.kk = ["iz"];
    don(k);
    const r = JSON.stringify(asayisIslem(k, o[2]!, { islem: "izSur", dosya: dosyaKimlik(d.i), iz: "alet" }, k.ay));
    deger(asayisIslem(k, o[0]!, { islem: "izSur", dosya: dosyaKimlik(d.i), iz: "saat" }, k.ay));
    const pa = o[2]!.pa;
    const m = NAMLAR.indexOf("mertlik");
    const nam = o.map((c) => c.nm[m]!);
    d.dl = 90;
    don(k, 1 + CELP_SURE_AY);
    assert.equal(d.d, "hukum");
    return { r, odul: o[2]!.nm[m]! - nam[2]!, fail: o[0]!.nm[m]! - nam[0]!, akce: o[2]!.pa - pa };
  };
  const a = kur(false);
  const b = kur(true);
  assert.equal(a.r, b.r);
  assert.deepEqual([a.odul > 0, a.fail <= 0, a.akce], [true, true, 0]);
  assert.equal(b.odul, 0);
});

test("sicil: süreyle ve emekle söner, üst üste hükümde tavanlıdır; yalnız makam ve asayiş kapanır", () => {
  const { k, o } = kasaba(1);
  const c = o[0]!;
  sicilYaz(c, AY, 6);
  assert.equal(sicilEmegi(c, AY), 1);
  assert.equal(sicilEmegi(c, AY), 1);
  assert.equal(sicilEmegi(c, AY), 0, "ayda en çok iki ay silinir");
  assert.equal(c.sl!.b, AY + 4);
  assert.equal(sicilVar(c, AY + 4), false);
  assert.equal(hataKodu(asayisIslem(k, c, { islem: "izSur", dosya: "sd1", iz: "saat" }, AY)), "suc_sicil");
  assert.equal(isEngeli(k, c, "kese", AY), undefined);
  sicilYaz(c, AY, 9);
  sicilYaz(c, AY, 9);
  assert.equal(c.sl!.b, AY + 12);
  const kimlik = { kisi: "develi/o1", hesap: "h", ad: "A", yerlesim: "develi", bolge: "x", yas: 40, e: 1, olu: false, nam: 400, teveccuh: 5, haklar: ["kasabaMakami", "bolgeMakami"] };
  const d = bolgeKur("demirhan", 0);
  const koltuk = d.koltuklar.find((x) => x.tur === "kasabaAgasi" && x.yer)!;
  const kim = { ...kimlik, bolge: "demirhan", yerlesim: koltuk.yer ?? kimlik.yerlesim, kisi: `${koltuk.yer ?? "develi"}/o1` };
  assert.equal(adayUygunMu(d, koltuk, kim), null);
  assert.equal(adayUygunMu(d, koltuk, { ...kim, sicil: true }), "suc_sicil");
});

test("ağaç: 12 düğüm; dışlamalar ve puan tavanı sunucuda; puan tekrar işten gelmez", () => {
  assert.equal(SUC_DUGUMLERI.length, 12);
  const c = kasaba(1).o[0]!;
  assert.equal(hataKodu(dugumAl(c, "hafifAdim")), "puan_yok");
  assert.equal(hataKodu(dugumAl(c, "yok")), "dugum_gecersiz");
  assert.ok(donumNoktasi(c, "ilkKese"));
  assert.equal(donumNoktasi(c, "ilkKese"), false);
  assert.equal(agacPuani(c), 1);
  assert.equal(hataKodu(dugumAl(c, "temizIs")), "dugum_kapali", "önce kök");
  assert.ok(dugumAl(c, "hafifAdim").ok);
  assert.equal(hataKodu(dugumAl(c, "hafifAdim")), "dugum_kapali", "ikinci istek puan harcamaz");
  assert.equal(agacPuani(c), 0);
  for (const n of ["ilkAmbar", "ilkKervansaray", "ucPlan", "soguyanIz", "yerineKonan", "ortakIs", "dirilis"] as const) donumNoktasi(c, n);
  assert.equal(c.sg!.m.length, AGAC_PUAN_TAVAN);
  assert.equal(hataKodu(dugumAl(c, "adsiz")), "dugum_kapali", "doruk çataldan sonra");
  for (const d of ["temizIs", "adsiz", "gozKulak", "sahteIz"]) assert.ok(dugumAl(c, d).ok, d);
  assert.equal(dugumHali(c, "yerineKoyan"), "kapali");
  assert.equal(dugumHali(c, "perdeArkasi"), "kapali", "doruklar birbirini dışlar");
  assert.equal(hataKodu(dugumAl(c, "perdeArkasi")), "dugum_kapali");
  assert.ok(dugumAl(c, "gozdagi").ok);
  assert.equal(hataKodu(dugumAl(c, "disDis")), "puan_yok");
  assert.equal(agacGorunumu(c).dallar.flatMap((x) => x.dugumler).filter((x) => x.hal === "alindi").length, AGAC_PUAN_TAVAN);
  assert.equal(Object.values(SUC_DALLARI).flatMap((x) => [x.kok, ...x.catal, x.doruk]).length, 12);
});

test("ölü düğüm yok: 12 düğümün her biri gerçek sonucu değiştirir ve bedeli vardır; düğümsüz istek reddedilir", () => {
  const denenen = new Set<SucDugumu>();
  const kontrol = (d: SucDugumu, f: () => void) => {
    f();
    denenen.add(d);
  };
  const kapali = (g: Nesne) => {
    const { k, o } = kasaba(1);
    assert.equal(hataKodu(sucIsle(k, o[0]!, { islem: "isle", plan: "hileli", ...g }, AY)), "dugum_kapali", JSON.stringify(g));
  };
  const ver = (...d: SucDugumu[]) => (_k: Kasaba, o: Karakter[]) => dugumVer(o[0]!, ...d);
  const pay = (k: Kasaba, c: Karakter, usul?: string) => yeraltiGorunumu(k, c, AY, "tr").gece.isler.find((x) => x.id === "ambar")!.usuller.find((x) => x.id === usul)?.planlar[1]!.ganimet.enCok ?? 20;

  kontrol("hafifAdim", () => {
    kapali({ is: "ambar", usul: "cekil" });
    const x = isle({ is: "ambar", plan: "hileli", usul: "cekil" }, "cekildi", ver("hafifAdim"));
    assert.equal(x.k.su!.d.length, 0, "bozulan işten dosya açılmaz");
    assert.ok(pay(x.k, x.o[0]!, "cekil") < 20, "bedeli küçük pay");
  });
  kontrol("temizIs", () => {
    kapali({ is: "ambar", usul: "temiz" });
    const x = isle({ is: "ambar", plan: "hileli", usul: "temiz" }, "oldu", ver("hafifAdim", "temizIs"));
    assert.deepEqual(kurguIzleri(x.d), ["saat", "tanik"], "iki iz kalmaz; ama kurgu iki cevapla tamamlanır");
    don(x.k);
    const kurgu = { saat: IZ_CEVAPLARI.saat[x.d.z[0]![0]], tanik: IZ_CEVAPLARI.tanik[x.d.z[1]![0]] };
    assert.equal(deger(asayisIslem(x.k, x.o[1]!, { islem: "kurgu", dosya: dosyaKimlik(x.d.i), kurgu }, x.k.ay)).sonuc.delil, KURGU.tam);
  });
  kontrol("yerineKoyan", () => {
    kapali({ is: "ambar", usul: "gec" });
    const x = isle({ is: "ambar", plan: "hileli", usul: "gec" }, "oldu", ver("hafifAdim", "yerineKoyan"));
    don(x.k);
    assert.equal(x.d.d, "yeni", "bir ay geç duyulur");
    deger(failKarari(x.k, x.o[0]!, { islem: "yerineKoy", dosya: dosyaKimlik(x.d.i) }, x.k.ay));
    const l = don(x.k);
    assert.equal(x.k.su!.d.includes(x.d), false);
    assert.ok(l.some((y) => y.k === "olay.suc.sezilmedi" && y.g === "o1") && !l.some((y) => y.k.startsWith("olay.suc.kesif.ambar")));
    const { k, o } = kasaba(1);
    dugumVer(o[0]!, "hafifAdim", "yerineKoyan");
    assert.ok(sucIzi(k, o[0]!, { is: "ambar", plan: "hileli", usul: "gec" }, AY).toplam > sucIzi(k, o[0]!, { is: "ambar", plan: "hileli" }, AY).toplam, "bedeli daha dolu dosya");
  });
  kontrol("adsiz", () => {
    kapali({ is: "ambar", usul: "adsiz" });
    const x = isle({ is: "ambar", plan: "zor", usul: "adsiz" }, "oldu", ver("hafifAdim", "temizIs", "adsiz"));
    assert.ok(x.d.dl <= 5 && x.d.z.every((z) => z![1] > 0), "zayıf başlar ama izleri durur: dokunulmazlık değil");
    x.k.ay += ADSIZ_ARA_AY - 1;
    takatTazele(x.o[0]!, x.k.ay);
    assert.equal(hataKodu(sucIsle(x.k, x.o[0]!, { islem: "isle", is: "kese", plan: "zor", usul: "adsiz" }, x.k.ay)), "suc_usul_erken");
  });
  kontrol("gozKulak", () => {
    const x = isle({ is: "ambar", plan: "zor" }, "oldu");
    don(x.k);
    assert.equal(yeraltiGorunumu(x.k, x.o[0]!, x.k.ay, "tr").gece.dosyalar[0]!.sezi, null);
    dugumVer(x.o[0]!, "gozKulak");
    let tutan = 0;
    for (let i = 0; i < 6 && x.d.d === "acik"; i++) {
      const sezi = yeraltiGorunumu(x.k, x.o[0]!, x.k.ay, "tr").gece.dosyalar.find((y) => y.id === dosyaKimlik(x.d.i))!.sezi;
      assert.equal(sezi, aramaSezisi(x.k, x.d, x.k.ay));
      const once = x.d.dl;
      don(x.k);
      if (x.d.dl > once === sezi) tutan++;
    }
    assert.ok(tutan >= 5, "sezi bir ay sonra çıkar");
  });
  kontrol("agizBirligi", () => {
    const { k, o } = kasaba(2);
    assert.equal(hataKodu(ortaklikIslem(k, o[0]!, { islem: "davet", hedef: "o2", plan: "zor", soz: true }, AY)), "dugum_kapali");
    kapali({ is: "kervansaray", ortak: "npc", usul: "soz" });
    const y = ortaklikKur(true);
    deger(ortaklikIslem(y.k, y.o[1]!, { islem: "kabul", ortaklik: y.id }, AY));
    deger(sucIsle(y.k, y.o[0]!, { islem: "isle", ortaklik: y.id }, AY));
    const d = y.k.su!.d[0]!;
    assert.equal(d.sz, 1);
    assert.equal(dereceler({ ...d, kr: { o1: "itiraf" } }, d.f).get("o1"), 1, "sözü bozan bağışlanmaz");
    assert.ok(sucIzi(k, o[0]!, { is: "kervansaray", plan: "zor", ortak: "npc", usul: "soz" }, AY).toplam < sucIzi(k, o[0]!, { is: "kervansaray", plan: "zor", ortak: "npc" }, AY).toplam);
  });
  kontrol("sahteIz", () => {
    kapali({ is: "ambar", usul: "sahte" });
    const x = isle({ is: "ambar", plan: "hileli", usul: "sahte" }, "oldu", ver("gozKulak", "sahteIz"));
    don(x.k);
    const iz = IZLER[x.d.sh!]!;
    const r = deger(asayisIslem(x.k, x.o[1]!, { islem: "izSur", dosya: dosyaKimlik(x.d.i), iz }, x.k.ay)).sonuc;
    assert.deepEqual([r.yaniltici, r.elenen.length], [true, 0]);
    assert.ok(r.delil > 0, "karşılığı: uydurma iz de delildir");
    assert.equal(JSON.stringify(r).includes("\"o1\""), false);
  });
  kontrol("perdeArkasi", () => {
    kapali({ is: "kervansaray", usul: "vekil" });
    const x = isle({ is: "kervansaray", plan: "zor", usul: "vekil" }, "oldu", ver("gozKulak", "sahteIz", "perdeArkasi"));
    assert.equal(dereceler(x.d, ["o1"]).get("o1"), 1);
    assert.ok(ganimetDegeri(x.y.ganimet) <= 32 * 1.3 * 0.6);
    let konustu = false;
    for (let i = 0; i < 60 && !konustu; i++) {
      const y = isle({ is: "kervansaray", plan: "zor", usul: "vekil" }, "oldu", (k, o) => { ver("gozKulak", "sahteIz", "perdeArkasi")(k, o); k.y += `v${i}`; });
      don(y.k);
      for (let n = 0; n < 4 && y.d.d === "acik"; n++) {
        const once = y.d.dl;
        don(y.k);
        if (y.d.dl - once >= 18) konustu = true;
      }
    }
    assert.ok(konustu, "bedeli: vekil konuşabilir");
  });
  kontrol("gozdagi", () => {
    const x = isle({ is: "ambar", plan: "hileli" }, "oldu");
    const g = { islem: "gozdagi", dosya: dosyaKimlik(x.d.i) };
    assert.equal(hataKodu(failKarari(x.k, x.o[0]!, g, AY)), "suc_karar_yok");
    dugumVer(x.o[0]!, "gozdagi");
    const [dl, saat] = [x.d.dl, x.d.z[0]![1]];
    const y = deger(failKarari(x.k, x.o[0]!, g, AY)).sonuc;
    assert.ok(x.d.dl < dl);
    assert.equal(x.k.ili.get("o1")![y.tanik.i.slice(1)]!.an.at(-1)![0], "gozdagi", "tanık kin tutar");
    don(x.k);
    assert.deepEqual([x.d.z[1]![1], x.d.z[0]![1] > saat], [0, true], "tanık susar, saat izi güçlenir");
  });
  kontrol("disDis", () => {
    const tur = new Set<string>();
    for (let i = 0; tur.size < 2 && i < 60; i++) {
      const x = isle({ is: "ambar", plan: "zor" }, "oldu", (k, o) => { ver("gozdagi", "disDis")(k, o); k.y += `k${i}`; });
      celpeGotur(x.k, x.d);
      const can = x.o[0]!.hl?.[0] ?? 100;
      const y = deger(failKarari(x.k, x.o[0]!, { islem: "siyril", dosya: dosyaKimlik(x.d.i) }, x.k.ay)).sonuc;
      assert.ok(x.o[0]!.hl![0] < can, "ikisinde de yaralanır");
      assert.equal(x.d.d, "celp", "o ay kimse fark görmez");
      assert.equal(hataKodu(failKarari(x.k, x.o[0]!, { islem: "siyril", dosya: dosyaKimlik(x.d.i) }, x.k.ay)), "suc_karar_yok");
      don(x.k);
      if (y.tur === "siyrildi") assert.equal(x.d.d, "acik");
      else assert.equal(dereceler(x.d, ["o1"]).get("o1"), 3);
      tur.add(y.tur);
    }
    assert.equal(tur.size, 2);
  });
  kontrol("yolBilen", () => {
    kapali({ is: "ambar", mal: "tuz" });
    const x = isle({ is: "ambar", plan: "hileli", mal: "tuz" }, "oldu", ver("gozdagi", "yolBilen"));
    assert.ok(x.y.ganimet.mal.tuz >= 8);
    const y = isle({ is: "ambar", plan: "hileli" }, "oldu");
    assert.ok(x.d.z[3]![1] > y.d.z[3]![1], "bedeli güçlü mal izi");
  });
  kontrol("namiYurur", () => {
    kapali({ is: "kervansaray", usul: "tek" });
    const x = isle({ is: "kervansaray", plan: "zor", usul: "tek" }, "oldu", ver("gozdagi", "yolBilen", "namiYurur"));
    assert.equal(x.d.z.length, 5);
    don(x.k);
    const r = deger(asayisIslem(x.k, x.o[1]!, { islem: "izSur", dosya: dosyaKimlik(x.d.i), iz: "nam" }, x.k.ay)).sonuc;
    assert.ok(r.delil > 0, "asayişçiye beşinci iz");
  });
  assert.deepEqual([...denenen].sort(), [...SUC_DUGUMLERI].sort());
});

test("dönüm noktaları: ilk işler, üç plan, soğuyan iz, ortak iş, diriliş", () => {
  const x = isle({ is: "kese", plan: "hileli" }, "oldu");
  assert.deepEqual(x.o[0]!.sg!.m, ["ilkKese"]);
  x.k.ay = AY;
  don(x.k);
  x.d.dl = 0;
  x.d.sd = 0;
  for (let i = 0; i < 12 && x.d.d === "acik"; i++) { x.d.dl = 0; don(x.k); }
  assert.equal(x.d.d, "mechul");
  assert.ok(x.o[0]!.sg!.m.includes("soguyanIz"));
  sicilYaz(x.o[0]!, x.k.ay, 1);
  don(x.k);
  assert.ok(x.o[0]!.sg!.m.includes("dirilis"));
});

test("yaşam döngüsü: ayrılan fail dosyadan düşer, dosya kimseyi göstermeden kapanır; ortak tek başına kalır", () => {
  const { k, o, id } = ortaklikKur();
  deger(ortaklikIslem(k, o[1]!, { islem: "kabul", ortaklik: id }, AY));
  deger(sucIsle(k, o[0]!, { islem: "isle", ortaklik: id }, AY));
  const d = k.su!.d[0]!;
  assert.equal(sucKisiSil(k, "o1"), true);
  assert.equal(JSON.stringify(k.su).includes("\"o1\""), false);
  k.sakin = k.sakin.filter((s) => s.o !== "o1");
  k.kar.delete("o1");
  assert.ok(yeraltiGorunumu(k, o[1]!, AY, "tr").gece.dosyalar[0]!.kararlar.some((x) => x.id === "teslim"), "kalan ortak teslim olabilir");
  sucKisiSil(k, "o2");
  k.sakin = k.sakin.filter((s) => s.o !== "o2");
  k.kar.delete("o2");
  celpeGotur(k, d);
  const l = don(k, CELP_SURE_AY);
  assert.ok(l.some((x) => x.k === "olay.suc.kacak" && x.w === "" && x.h === ""));
  assert.deepEqual(d.hk, []);
  // Ölen fail: hüküm giymez, akçesi eksilmez.
  const y = isle({ is: "kese", plan: "hileli" }, "oldu");
  y.o[0]!.hd = { ...(y.o[0]!.hd ?? {}), ol: AY } as never;
  const pa = y.o[0]!.pa;
  celpeGotur(y.k, y.d);
  don(y.k, CELP_SURE_AY);
  assert.equal(y.o[0]!.pa, pa);
  assert.equal(y.d.d, "hukum");
});

test("asayiş göstergesi: aylık etki tavanlı, tabanın altına suçla inmez, nedeni görünür; tek kişi kasabayı çökertemez", () => {
  const { k, o } = kasaba(1);
  for (let ay = AY; ay < AY + 40; ay++) {
    for (let i = 0; i < 2; i++) sucIsle(k, o[0]!, { islem: "isle", is: "kese", plan: "zor" }, k.ay);
    const once = gostergeOku(k, "asayis");
    don(k);
    assert.ok(gostergeOku(k, "asayis") >= Math.min(once, SUC_ASAYIS_TABAN));
    assert.ok(Math.abs(gostergeOku(k, "asayis") - once) <= 4);
    const n = yeraltiGorunumu(k, o[0]!, k.ay, "tr").kasaba.degisim;
    assert.equal(Object.values(n).reduce((t, x) => t + x, 0), gostergeOku(k, "asayis") - once);
  }
});

test("dosya ömrü ve eski kayıt: açık dosya sonsuza dek sürmez; suç kaydı olmayan kasaba sorunsuz okunur", () => {
  const { k, o } = kasaba(1);
  assert.equal(k.su, undefined);
  const g = yeraltiGorunumu(k, o[0]!, AY, "tr");
  assert.equal(k.su, undefined, "okuma kayıt açmaz");
  assert.deepEqual([g.sicil, g.gece.dosyalar, g.gece.agac.puan], [null, [], 0]);
  const x = isle({ is: "ambar", plan: "zor" }, "oldu");
  for (let i = 0; i < DOSYA_OMRU_AY + 2; i++) {
    if (x.d.d === "acik") x.d.dl = 30;
    don(x.k);
  }
  assert.equal(x.d.d, "mechul");
});

test("S1: zar sırrı yoksa iş, davet, gözdağı güvenle kapanır; ay dönümü düşmez, hüküm yine verilir", () => {
  const x = isle({ is: "kese", plan: "hileli" }, "oldu");
  celpeGotur(x.k, x.d);
  zarSirriAyarla(undefined, false);
  try {
    const { k, o } = kasaba(2);
    const once = structuredClone([...k.kar]);
    assert.equal(hataKodu(sucIsle(k, o[0]!, { islem: "isle", is: "kese", plan: "zor" }, AY)), "yapilandirma_eksik");
    assert.equal(hataKodu(ortaklikIslem(k, o[0]!, { islem: "davet", hedef: "o2", plan: "zor" }, AY)), "yapilandirma_eksik");
    assert.deepEqual([...k.kar], once);
    const l = don(x.k, CELP_SURE_AY);
    assert.ok(l.some((y) => y.k.startsWith("olay.suc.hukum")));
    yeraltiGorunumu(x.k, x.o[0]!, x.k.ay, "tr");
  } finally {
    zarSirriAyarla(undefined, true);
    sirliTohum("denetim");
  }
});

test("dönüş kartı: yalnız sonuç doğuran suç haberi girer; ara gelişme ve yabancının hükmü girmez", () => {
  const { o } = kasaba(2);
  const c = o[0]!;
  const l = (["celp", "davet", "satti", "hukum.2", "iz", "soguk", "kesif.kese", "mechul", "iade"] as const).map((k, i): Olay => ({ s: i, a: AY, t: "suc", w: "", h: c.o, g: "", n: 9, k: `olay.suc.${k}`, p: {} }));
  assert.deepEqual(donusKartiSec(l, c, 20).map((x) => x.k).sort(), ["olay.suc.celp", "olay.suc.davet", "olay.suc.hukum.2", "olay.suc.satti"]);
  assert.deepEqual(donusKartiSec([{ ...l[3]!, w: "o2", h: "o2" }], c), []);
  c.tn.o2 = "tanidik";
  assert.equal(donusKartiSec([{ ...l[3]!, w: "o2", h: "o2" }], c).length, 1);
});
