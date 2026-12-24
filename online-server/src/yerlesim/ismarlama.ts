// Oyuncudan oyuncuya ısmarlama (Faz 6; GDD §9 sipariş: ürün, miktar, kalite, ödeme/emanet, teslim koşulu).
// Müşteri usta oyuncuya mal + en az kalite + süre + ücret ısmarlar; ücret açılışta müşteriden emanete kilitlenir
// (avans). Usta kabul eder ya da reddeder; kabul edilmiş ısmarlamayı süresi içinde teslim edince ücret ustaya
// geçer, mal yapan iziyle müşteriye gider ve usta mesleğinde tecrübe (hizmet) kazanır. Gecikmede varsayılan
// uygulanır: emanet müşteriye iade edilir, ustanın sicilinde gecikme yazılır (para cezası yok). Ücretin istenen
// kalitedeki adil değerden farkı, usta kabul ettiği anda iki kişinin ortak sayacına ve armağan tavanlarına yazılır:
// sonraki pazar, raf ve hizmet alışverişi onu görür, teslim artık bu sınıra takılmaz (O2). Cevapsız ısmarlama
// cezasız düşer. Kendine ve aynı hesap kümesine (aynı hane) ısmarlama verilemez; ücretin adil banttan sapan kısmı
// teslimde pazarla aynı pompa sınırına yazılır. Tecrübe aynı müşteriden azalan getiriyle gelir (alt hesapla
// tecrübe kasılmasın). Saf fonksiyonlar; tarafların karakterleri yüklü olmalıdır.

import { MALLAR, malBul, type MalId } from "../icerik/mallar.ts";
import { TARIFLER, type Tarif } from "../icerik/tarifler.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { basariSay, hizmetAcik } from "./beceri-etki.ts";
import { defterYaz } from "./defter.ts";
import { engelliMi } from "./engel.ts";
import { hanedanKasabasi } from "./hanedan.ts";
import { AKTARIM_SERBEST, aktarimSapmasi, aktarimYaz, toplamSerbestKalan } from "./aktarim-sayac.ts";
import { AZALAN_PENCERE, getiriCarpani } from "./eylem.ts";
import { elDegistir } from "./esya.ts";
import { KALITE_ADLARI, KALITE_NADIDE, kaliteliCikar, kaliteliEkle, kaliteMi, secilebilirAdet, type Kalite } from "./kalite.ts";
import { karakterYasi } from "./karakter.ts";
import { hizmetEkle } from "./meslek.ts";
import { malMeslegindeMi } from "./npc-taban.ts";
import { oyuncuRef } from "./ortak.ts";
import { adilBirim, adilPompaDenetle, ekonomiAl, esyaKimligi, pompaDenetle, pompaYaz, secimNedeni, type PompaDokumu } from "./pazar-tahta.ts";
import { TEKLIF_YASI } from "./teklif.ts";
import { ayniKume } from "./teveccuh.ts";
import type { Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

export type IsmarlamaDurumu = "acik" | "surer" | "teslim" | "ret" | "geri" | "dustu" | "gecikti";

export interface Ismarlama {
  i: number;
  /** Müşteri ve usta (yerel kimlik) ve adları. */
  m: string;
  ma: string;
  u: string;
  ua: string;
  ml: MalId;
  n: number;
  /** En az kalite. */
  q: Kalite;
  /** Ücret (toplam) ve emanetteki akçe. */
  uc: number;
  e: number;
  /** Açılış ayı ve son teslim ayı (bu ay dahil). */
  ac: number;
  sa: number;
  d: IsmarlamaDurumu;
  ka?: number;
  kp?: number;
  /** Teslim edilen kalite, başlıca yapan, ustanın kazandığı hizmet. */
  tq?: Kalite;
  hz?: number;
  /** Kabulde sayaca yazılan fiyat dökümü (eski kayıtta yok: teslimde denetlenir). */
  pz?: PompaDokumu;
}

/** [PARAMETRE] Adet, en uzun süre (ay), müşteri başına açık/süren ve ustaya gelen açık sınırı, ücret doğrulama sınırı. */
export const ISMARLAMA_ADET_EN_COK = 20;
export const ISMARLAMA_SURE_EN_COK = 6;
export const ISMARLAMA_MUSTERI_EN_COK = 5;
export const ISMARLAMA_USTA_EN_COK = 8;
export const ISMARLAMA_UCRET_EN_COK = 100_000;
/** [PARAMETRE] Ustanın teslimde kazandığı hizmet: taban + kalite kademesi başına (aynı müşteriden azalan getiri). */
export const ISMARLAMA_HIZMET = 3;
export const ISMARLAMA_KALITE_HIZMET = 1;
/**
 * [PARAMETRE] Kanca partisi 2 (`hizmet:ismarlamaZirh`, demirci "özel zırhlar"): ölçüye göre zırh ısmarlamasını teslim
 * eden usta tabana bu kadar ek hizmet (tecrübe) alır. Akçe ve mal değişmez; aynı müşteriden azalan getiri aynen uygulanır.
 */
export const ISMARLAMA_ZIRH_HIZMET = 2;
export const ISMARLAMA_ZIRH_KANCASI = "ismarlamaZirh";
/** Zırh malları: `zirh` grubundaki tariflerin çıktısı (zincir, kalkan, pul zırh). */
export const ZIRH_MALLARI: ReadonlySet<MalId> = new Set(
  Object.values(TARIFLER as Record<string, Tarif>).filter((t) => t.grup?.includes("zirh")).map((t) => t.cikti[0]),
);
/** [PARAMETRE] Kapanan ısmarlamanın listede kaldığı ay. */
export const ISMARLAMA_TUTMA_AY = 6;

const tamsayi = (v: unknown, alt: number, ust: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= alt && v <= ust;
const SUREN: readonly IsmarlamaDurumu[] = ["acik", "surer"];

export const ismarlamaKimlik = (i: number): string => `i${i}`;
export function ismarlamaBul(k: Kasaba, ham: unknown): Ismarlama | undefined {
  if (typeof ham !== "string" || ham.length > 12) return undefined;
  const m = /^i?([1-9][0-9]{0,8})$/.exec(ham);
  const i = m?.[1] ? Number(m[1]) : undefined;
  return i === undefined ? undefined : k.ek?.is.find((x) => x.i === i);
}

function olay(k: string, n: number, p: OlayTaslagi["p"], w: string, h: string, g: string): OlayTaslagi {
  return { t: "ismarlama", w, h, g, n, k, p };
}

/** Aynı iki kişi arasında sayaca henüz yazılmamış (kabul bekleyen) ısmarlamaların en az kaliteye göre adil değerden toplam sapması. */
function bekleyenSapma(liste: readonly Ismarlama[], usta: string, musteri: string): number {
  return liste
    .filter((x) => SUREN.includes(x.d) && !x.pz && ((x.u === usta && x.m === musteri) || (x.u === musteri && x.m === usta)))
    .reduce((t, x) => t + Math.abs(x.uc - Math.round(adilBirim(x.ml, x.q) * x.n)), 0);
}

/** POST /v1/ismarlama {hedef (usta), mal, adet, kalite?, sure, ucret}: ücret emanete kilitlenir. */
export function ismarla(k: Kasaba, musteri: Karakter, usta: Karakter, g: Record<string, unknown>, ay: number): Sonuc<{ ismarlama: Ismarlama; olaylar: OlayTaslagi[]; pompa: PompaDokumu }> {
  if (musteri.o === usta.o) return hata("kendine");
  if (ayniKume(musteri, usta)) return hata("ayni_kume");
  if (engelliMi(k.tp, musteri.o, usta.o)) return hata("engelli");
  if (karakterYasi(musteri, ay) < TEKLIF_YASI || karakterYasi(usta, ay) < TEKLIF_YASI) return hata("yas_kapisi");
  const mal = malBul(g.mal);
  if (!mal || MALLAR[mal].taban <= 0) return hata("mal_gecersiz");
  if (!tamsayi(g.adet, 1, ISMARLAMA_ADET_EN_COK) || !tamsayi(g.sure, 1, ISMARLAMA_SURE_EN_COK) || !tamsayi(g.ucret, 1, ISMARLAMA_UCRET_EN_COK))
    return hata("ismarlama_gecersiz");
  const q = g.kalite === undefined ? 0 : g.kalite;
  if (!kaliteMi(q)) return hata("ismarlama_gecersiz");
  if (!malMeslegindeMi(usta, mal)) return hata("usta_yapamaz");
  const ek = ekonomiAl(k);
  if (ek.is.filter((x) => x.m === musteri.o && SUREN.includes(x.d)).length >= ISMARLAMA_MUSTERI_EN_COK) return hata("ismarlama_siniri");
  if (ek.is.filter((x) => x.u === usta.o && x.d === "acik").length >= ISMARLAMA_USTA_EN_COK) return hata("ismarlama_siniri");
  // Pompa ön denetimi (gerçek sayım teslimde): ücret adil bandın çok üstündeyse hemen söylenir.
  // Y1: aynı iki kişinin henüz teslim edilmemiş ısmarlamalarındaki sapma da sayılır (teslimde usta mağdur olmasın).
  const pompa = pompaDenetle(usta, musteri, mal, q, g.adet, g.ucret, ay, undefined, bekleyenSapma(ek.is, usta.o, musteri.o));
  if (!pompa.ok) return pompa;
  if (musteri.pa < g.ucret) return hata("para_yok");
  musteri.pa -= g.ucret;
  const ism: Ismarlama = {
    i: ek.n++, m: musteri.o, ma: musteri.ad, u: usta.o, ua: usta.ad, ml: mal, n: g.adet, q, uc: g.ucret, e: g.ucret, ac: ay, sa: ay + g.sure - 1, d: "acik",
  };
  ek.is.push(ism);
  const p = { kim: oyuncuRef(musteri), mal, adet: g.adet, kalite: KALITE_ADLARI[q], ucret: g.ucret };
  return basarili({ ismarlama: ism, olaylar: [olay("olay.ismarlama.geldi", 4, p, musteri.o, usta.o, usta.o)], pompa: pompa.deger });
}

export interface TeslimDokumu {
  /** Müşteriye geçen kalite. */
  kalite: Kalite;
  /** Ustanın verdiği kalite (yalnız aylık paya sığmayıp düştüyse). */
  verilen?: Kalite;
  ucret: number;
  hizmet: number;
  /** Aynı müşteriden pencere içindeki önceki teslim sayısı ve tecrübe çarpanı. */
  tekrar: number;
  carpan: number;
  pompa: PompaDokumu;
  /** Kanca partisi 2: ölçüye göre zırh eki (çarpandan önce; yoksa 0). */
  zirhEk: number;
}

/** Engelleme: iki kişi arasındaki kabul bekleyen ısmarlama düşer, kilitli ücret müşteriye döner (ikisi de yüklü). Kabul edilmiş iş sürer. */
export function ismarlamaEngeli(k: Kasaba, a: Karakter, b: Karakter, ay: number): boolean {
  let degisti = false;
  for (const ism of k.ek?.is ?? []) {
    if (ism.d !== "acik" || !((ism.m === a.o && ism.u === b.o) || (ism.m === b.o && ism.u === a.o))) continue;
    (ism.m === a.o ? a : b).pa += ism.e;
    ism.e = 0;
    ism.d = "geri";
    ism.kp = ay;
    degisti = true;
  }
  return degisti;
}

/**
 * POST /v1/ismarlama/cevap {ismarlama, cevap: kabul|ret|geri|teslim, kalite?}. `ben` cevaplayan, `diger` karşı
 * taraf (yüklü; yoksa iade hazineye gitmez, işlem reddedilir).
 */
export function ismarlamaCevap(
  k: Kasaba,
  ben: Karakter,
  diger: Karakter | undefined,
  idHam: unknown,
  cevap: unknown,
  kaliteHam: unknown,
  ay: number,
  esyaHam?: unknown,
): Sonuc<{ ismarlama: Ismarlama; olaylar: OlayTaslagi[]; teslim?: TeslimDokumu }> {
  const ism = ismarlamaBul(k, idHam);
  if (!ism) return hata("ismarlama_yok");
  if (ism.m !== ben.o && ism.u !== ben.o) return hata("taraf_degil");
  if (!diger) return hata("kisi_yok");
  const usta = ism.u === ben.o;
  const p = { kim: oyuncuRef(ben), mal: ism.ml, adet: ism.n };
  const karsi = usta ? ism.m : ism.u;
  switch (cevap) {
    case "kabul":
    case "ret": {
      if (!usta) return hata("taraf_degil");
      if (ism.d !== "acik" || ay > ism.sa) return hata("ismarlama_kapandi");
      if (cevap === "kabul") {
        const pompa = pompaDenetle(ben, diger, ism.ml, ism.q, ism.n, ism.e, ay);
        if (!pompa.ok) return hata("ismarlama_sinir");
        pompaYaz(ben, diger, pompa.deger, ay, ism.ml);
        ism.pz = pompa.deger;
        ism.d = "surer";
        ism.ka = ay;
      } else {
        diger.pa += ism.e;
        ism.e = 0;
        ism.d = "ret";
        ism.kp = ay;
      }
      return basarili({ ismarlama: ism, olaylar: [olay(`olay.ismarlama.${cevap}`, 3, p, ben.o, karsi, karsi)] });
    }
    case "geri": {
      if (usta) return hata("taraf_degil");
      if (ism.d !== "acik") return hata("ismarlama_kapandi");
      ben.pa += ism.e;
      ism.e = 0;
      ism.d = "geri";
      ism.kp = ay;
      return basarili({ ismarlama: ism, olaylar: [olay("olay.ismarlama.geri", 2, p, ben.o, karsi, karsi)] });
    }
    case "teslim": {
      if (!usta) return hata("taraf_degil");
      if (ism.d !== "surer" || ay > ism.sa) return hata("ismarlama_kapandi");
      // Adlı eşya yalnız `esya` kimliğiyle (ısmarlama adedi 1 ve kalite açıkça) verilir; kendiliğinden seçimde hiç.
      const esya = esyaKimligi(esyaHam);
      if (esya === null || (esya !== undefined && (ism.n !== 1 || kaliteHam === undefined))) return hata("ismarlama_gecersiz");
      let q: Kalite | null = null;
      if (kaliteHam !== undefined) q = kaliteMi(kaliteHam) && kaliteHam >= ism.q && secilebilirAdet(ben, ism.ml, kaliteHam, esya) >= ism.n ? kaliteHam : null;
      else for (let x = ism.q; x <= KALITE_NADIDE && q === null; x++) if (secilebilirAdet(ben, ism.ml, x as Kalite) >= ism.n) q = x as Kalite;
      if (q === null) return hata(kaliteHam !== undefined && kaliteMi(kaliteHam) && esya === undefined ? (secimNedeni(ben, ism.ml, kaliteHam, ism.n) ?? "mal_yok") : "mal_yok");
      // Fark kabulde istenen kaliteyle yazıldı: teslimde yeniden denetlenmez, istenenden iyi mal vermek ustayı
      // zor durumda bırakmaz. Eski kayıt (kabulde yazılmamış) burada istenen kaliteyle denetlenir.
      let pz = ism.pz;
      if (!pz) {
        const pompa = pompaDenetle(ben, diger, ism.ml, ism.q, ism.n, ism.e, ay);
        if (!pompa.ok) return hata("ismarlama_sinir");
        pz = pompa.deger;
        pompaYaz(ben, diger, pz, ay, ism.ml);
      } else aktarimYaz(ben, diger, 0, ism.ml, ay); // aynı ay geri satışta serbest pay yok
      // Adlı eşya bilerek seçilir: istenenden değerliyse fazlası ustadan müşteriye armağan sayılır.
      const fazla = esya === undefined ? 0 : Math.floor(adilBirim(ism.ml, q) - Math.max(adilBirim(ism.ml, ism.q), ism.e));
      if (fazla > 0) {
        const pompa = adilPompaDenetle(ben, diger, fazla, 0, ay);
        if (!pompa.ok) return pompa;
        pompaYaz(ben, diger, pompa.deger, ay);
      }
      const partiler = kaliteliCikar(ben, ism.ml, ism.n, q, esya)!;
      // Adsız mal: istenenden iyisi, farkı bu ay ikisi arasındaki serbest paya sığdığı kadar geçer; sığmayan kademe
      // istenene doğru düşer. Teslim hiç engellenmez, ucuz ısmarlama da sınırsız değer aktarma yolu olmaz.
      const verilen = q;
      if (esya === undefined && q > ism.q) {
        const pay = ayniKume(ben, diger) ? 0 : Math.max(0, Math.min(AKTARIM_SERBEST - aktarimSapmasi(ben, diger, ay), toplamSerbestKalan(diger, ay)));
        const taban = Math.max(adilBirim(ism.ml, ism.q) * ism.n, ism.e);
        const fark = (x: Kalite): number => Math.max(0, Math.ceil(adilBirim(ism.ml, x) * ism.n - taban));
        while (q > ism.q && fark(q) > pay) q = (q - 1) as Kalite;
        const d = q > ism.q ? fark(q) : 0;
        if (d > 0) {
          aktarimYaz(ben, diger, d, ism.ml, ay);
          diger.ss = [ay, (diger.ss?.[0] === ay ? diger.ss[1] : 0) + d];
        }
        if (q !== verilen) for (const p of partiler) p[0] = q;
      }
      kaliteliEkle(diger, ism.ml, elDegistir(partiler, ay, "ismarlama", diger.ad));
      const ucret = ism.e;
      ben.pa += ucret;
      ism.e = 0;
      ism.d = "teslim";
      ism.kp = ay;
      ism.tq = q;
      const tekrar = (k.ek?.is ?? []).filter((x) => x !== ism && x.d === "teslim" && x.u === ben.o && x.m === diger.o && ay - (x.kp ?? 0) < AZALAN_PENCERE).length;
      const carpan = getiriCarpani(tekrar);
      const zirhEk = ZIRH_MALLARI.has(ism.ml) && hizmetAcik(ben, ISMARLAMA_ZIRH_KANCASI) ? ISMARLAMA_ZIRH_HIZMET : 0;
      const hizmet = hizmetEkle(ben, MALLAR[ism.ml].meslek, Math.floor((ISMARLAMA_HIZMET + verilen * ISMARLAMA_KALITE_HIZMET + zirhEk) * carpan));
      ism.hz = hizmet;
      if (tekrar === 0) basariSay(ben, `teslim:${ism.ml}`, ism.n);
      const ig = (ben.ig ??= [0, 0]);
      ig[0] += 1;
      return basarili({
        ismarlama: ism,
        teslim: { kalite: q, ...(q !== verilen ? { verilen } : {}), ucret, hizmet, tekrar, carpan, pompa: pz, zirhEk },
        // Teşekkür izi (§5.5): herkese görünür, ustanın adıyla.
        olaylar: [olay("olay.ismarlama.teslim", 5, { ...p, musteri: oyuncuRef(diger), kalite: KALITE_ADLARI[q] }, ben.o, karsi, "")],
      });
    }
    default:
      return hata("gecersiz_istek");
  }
}

/** Ay dönümü: cevapsız düşer, kabul edilmiş ama teslim edilmemiş geç kalır (varsayılan: iade + sicil). */
export function ismarlamaDonumu(k: Kasaba, ay: number): OlayTaslagi[] {
  const ek = k.ek;
  if (!ek) return [];
  const olaylar: OlayTaslagi[] = [];
  for (const ism of ek.is) {
    if (!SUREN.includes(ism.d) || ay <= ism.sa) continue;
    const musteri = k.kar.get(ism.m);
    // Müşteri kaydı yoksa emanet ustaya geçmez, kasaba hazinesine yazılır (toplam akçe korunur).
    if (musteri) {
      musteri.pa += ism.e;
      defterYaz(musteri, ay, "ismarlamaIade", ism.e);
    } else if (ism.e > 0) hanedanKasabasi(k).hz += ism.e;
    ism.e = 0;
    const u = k.kar.get(ism.u);
    // Eski kayıt: son ayında aktarma sınırı yüzünden teslim edilemeyecek durumdaysa gecikme sayılmaz (yalnız düşer).
    const sinirdan = !ism.pz && !!u && !!musteri && !pompaDenetle(u, musteri, ism.ml, ism.q, ism.n, ism.uc, ism.sa).ok;
    const gecikti = ism.d === "surer" && !sinirdan;
    ism.d = gecikti ? "gecikti" : "dustu";
    ism.kp = ay;
    if (gecikti && u) (u.ig ??= [0, 0])[1] += 1;
    const p = { mal: ism.ml, adet: ism.n };
    olaylar.push(olay(`olay.ismarlama.${ism.d}`, 3, p, ism.u, ism.m, ism.m));
    if (gecikti) olaylar.push(olay("olay.ismarlama.gecikti", 3, p, ism.u, ism.m, ism.u));
  }
  ek.is = ek.is.filter((x) => SUREN.includes(x.d) || ay - (x.kp ?? ay) < ISMARLAMA_TUTMA_AY);
  return olaylar;
}

/** Emanetteki toplam akçe. */
export function ismarlamaEmaneti(ek: { is: Ismarlama[] } | undefined, o?: string): number {
  return (ek?.is ?? []).filter((x) => SUREN.includes(x.d) && (o === undefined || x.m === o)).reduce((a, x) => a + x.e, 0);
}

/** Ustalık sicili: teslim ve gecikme sayısı, güven yüzdesi. */
export function ismarlamaSicili(kar: Karakter) {
  const [teslim, gecikme] = kar.ig ?? [0, 0];
  const toplam = teslim + gecikme;
  return { teslim, gecikme, guven: toplam === 0 ? null : Math.round((teslim / toplam) * 100) };
}

export function ismarlamaGorunumu(ism: Ismarlama, ben: string, ay: number) {
  return {
    id: ismarlamaKimlik(ism.i),
    rol: ism.m === ben ? "musteri" : ism.u === ben ? "usta" : null,
    musteri: { id: ism.m, ad: ism.ma },
    usta: { id: ism.u, ad: ism.ua },
    mal: ism.ml,
    adet: ism.n,
    kalite: KALITE_ADLARI[ism.q],
    kademe: ism.q,
    ucret: ism.uc,
    emanet: ism.e,
    acilis: ism.ac,
    son: ism.sa,
    kalanAy: Math.max(0, ism.sa - ay + 1),
    durum: ism.d,
    teslimKalitesi: ism.tq === undefined ? null : KALITE_ADLARI[ism.tq],
    hizmet: ism.hz ?? null,
  };
}
