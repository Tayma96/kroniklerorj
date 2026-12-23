// Gece işleri (çevrimiçi suç ve asayiş): iş, plan, usul, oran dökümü, ganimet ve suç ortaklığı. Suç yalnız DÜNYAYA karşı
// işlenir (tahsildarın kesesi, kasaba ambarı, kervansaray deposu); hiçbir oyuncunun kesesi, malı, evi ya da dükkânı
// hedef olamaz. Ganimet yoktan doğmaz: hazineden, pazar stoğundan ve yolcu deposundan düşer; ilk ikisi tabanın altına
// inmez. Oran ve dökümü önceden
// görünür; zar sunucudadır (zar-sirri.ts). Saf fonksiyonlar: hata dönerse hiçbir şey değişmez.
//
// Yan hesap: çalınacak mal ve hazine kasabada ortaktır (hesap sayısı çoğaltmaz); aynı kümeden iki kişi ortak olamaz; pay
// hep eşittir ve oyuncudan oyuncuya akçe ya da mal geçmez (aktarma sınırını delecek kanal yoktur).

import { MALLAR, malBul, type MalId } from "../icerik/mallar.ts";
import { basarili, hata, type HataKodu, type Sonuc } from "../tipler.ts";
import { girisAyi } from "./duello.ts";
import { engelliMi } from "./engel.ts";
import { hanedanKasabasi, olduMu } from "./hanedan.ts";
import { BECERILER, OZELLIKLER, beceriEkle, karakterYasi, takatHarca, takatTazele, type Beceri, type Ozellik } from "./karakter.ts";
import { mesrepRiskSansi, mesrepYakalanma } from "./mesrep.ts";
import { envanterEkle } from "./npc-taban.ts";
import { oyuncuRef } from "./ortak.ts";
import {
  DELIL_EN_COK, IZLER, SUC_AYLIK, SUC_HAZINE_TABAN, SUC_ISLERI, SUC_KASABA_AYLIK_EN_COK, SUC_KASABA_AYLIK_SAKIN, SUC_KASABA_AYLIK_TABAN,
  SUC_PLANLARI, SUC_STOK_TABAN, SUC_YASI, SUC_YERLESIM_AY, USULLER, depoOku, dosyaKimlik, gecedekiGozler, kademeBul, kasabaTetikte, ortaklikKimlik,
  sucAl, sucKimlikCoz, sucNo,
  type Ganimet, type IzKaydi, type SucDosyasi, type SucIsi, type SucOrtakligi, type SucPlani, type Usul,
} from "./suc-dosya.ts";
import { ADSIZ_ARA_AY, USUL_DUGUMU, dugumVar, isNoktalari } from "./suc-agac.ts";
import { ayniKume } from "./teveccuh.ts";
import { gostergeOku } from "./topluluk-kayit.ts";
import { dokumKur, zarAt } from "./ucgen-ortak.ts";
import { sirliZar, zarHazir } from "./zar-sirri.ts";
import type { Zar } from "./rastgele.ts";
import type { Dokum, Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

interface IsKurali {
  /** Kişi başına takat ve kişi sayısı. */
  takat: number;
  kisi: 1 | 2;
  /** Başarı oranının ve izin tabanı. */
  sans: number;
  iz: number;
  /** Kişi başına ganimet: kesede en az–en çok akçe, malda değer tavanı (taban fiyatla). */
  akce?: readonly [number, number];
  deger?: number;
}

/** [PARAMETRE] İşler. Denge: test/suc-sim.test.ts (24 ayda dürüst işi belirgin geçmez). */
export const IS_KURALLARI: Readonly<Record<SucIsi, IsKurali>> = {
  kese: { takat: 1, kisi: 1, sans: 52, iz: 12, akce: [5, 9] },
  ambar: { takat: 2, kisi: 1, sans: 48, iz: 16, deger: 20 },
  kervansaray: { takat: 3, kisi: 2, sans: 44, iz: 22, deger: 32 },
};

interface PlanKurali {
  /** Ganimet çarpanı, ize etkisi, düz şans, şansı besleyen beceri ve özellik, izlerin gücü (IZLER sırasıyla). */
  pay: number;
  iz: number;
  sans: number;
  beceri: Beceri;
  ozellik: Ozellik;
  izler: readonly [number, number, number, number];
}
/** [PARAMETRE] Planlar: temkinli az alır az iz bırakır; hileli dile, zor bileğe dayanır. */
export const PLAN_KURALLARI: Readonly<Record<SucPlani, PlanKurali>> = {
  temkinli: { pay: 0.7, iz: -6, sans: 6, beceri: "gizlilik", ozellik: "sezgi", izler: [12, 10, 10, 12] },
  hileli: { pay: 1, iz: 0, sans: 0, beceri: "soz", ozellik: "karizma", izler: [12, 16, 10, 14] },
  zor: { pay: 1.3, iz: 8, sans: 0, beceri: "dovus", ozellik: "guc", izler: [14, 12, 18, 12] },
};

/** [PARAMETRE] Usullerin bedeli: pay çarpanı, takat, başlangıç izi. */
export const USUL_KURALI = {
  /** Çekilen az alır; iş bozulursa dosya açılmaz. */
  cekil: { pay: 0.6 },
  /** İki iz hiç bırakılmaz (alet, mal); ama eldeki iki iz çözülünce kurgu tamamdır. */
  temiz: { pay: 0.6 },
  /** Bir ay geç fark edilir; sayım açığı büyüdüğünden dosya daha dolu açılır. */
  gec: { iz: 8 },
  /** Sözlü ortaklık fısıltıyla kurulur: tanık izi güçlenir. */
  soz: { tanik: 5 },
  /** Yanıltıcı iz ayıklanınca kendisi delil olur. */
  sahte: { ayiklama: 5 },
  /** İşi başkası yapar: oran onun oranıdır, konuşma riski sürer. */
  vekil: { pay: 0.6, takat: 1, iz: 8, sans: 6 },
  /** Kervansaray tek başına: kiralık ortak payı yok, bekçi karışmaz; adı yürür. */
  tek: { nam: 16 },
} as const;
/** [PARAMETRE] Yol Bilen'in seçtiği mal arandığı için mal izi güçlenir. */
export const SECIM_MAL_IZI = 6;

/** [PARAMETRE] Oran sınırları ve kalemleri. */
export const SUC_SANS = { alt: 10, ust: 80, gizlilikBolen: 5, beceriBolen: 10, ozellikCarpan: 1.5, asayisBolen: 3, devriye: 10, nobet: 2, nobetEnCok: 6, tetikte: 6, npcOrtak: 8 } as const;
/** [PARAMETRE] İz kalemleri: gizlilik azaltır, devriye ve kiralık ortak artırır, boşa çıkan iş daha çok iz bırakır. */
export const SUC_IZ = { gizlilikBolen: 12, devriye: 6, npcOrtak: 8, bosa: 14, bosaIz: 3, zar: 6, enAz: 5 } as const;
/** [PARAMETRE] Kiralık (NPC) ortak: oyuncunun eline geçen pay (oyuncu ortakta 1). */
export const NPC_ORTAK_PAY = 0.7;
/** [PARAMETRE] Kesede en az bu kadar akçe yoksa iş açılmaz. */
export const KESE_EN_AZ = 4;
/** [PARAMETRE] Ortaklık daveti kaç ay geçerli; geri çeviren kaç ay yeniden davet edilemez. */
export const ORTAKLIK_SURE_AY = 2;
export const ORTAKLIK_RED_AY = 3;

const be = (k: Karakter, b: Beceri): number => k.be[BECERILER.indexOf(b)] ?? 0;
const oz = (k: Karakter, o: Ozellik): number => k.oz[OZELLIKLER.indexOf(o)] ?? 5;
const ort = (kisiler: readonly Karakter[], f: (k: Karakter) => number): number => kisiler.reduce((t, k) => t + f(k), 0) / Math.max(1, kisiler.length);

/** Bir işin kurulumu: kim, kiminle, nasıl. */
export interface IsKurulumu {
  is: SucIsi;
  plan: SucPlani;
  usul?: Usul | undefined;
  /** Oyuncu ortak ya da kiralık el; yoksa tek kişilik iş. */
  ortak?: Karakter | "npc" | undefined;
  /** Oyuncu ortakla önceden bağlanmış söz. */
  sozlu?: boolean;
}

const ekipKur = (kar: Karakter, x: IsKurulumu): Karakter[] => (x.ortak && x.ortak !== "npc" ? [kar, x.ortak] : [kar]);
export const isTakati = (is: SucIsi, usul?: Usul): number => (usul === "vekil" ? USUL_KURALI.vekil.takat : IS_KURALLARI[is].takat);
const payCarpani = (x: IsKurulumu): number =>
  PLAN_KURALLARI[x.plan].pay * (x.ortak === "npc" ? NPC_ORTAK_PAY : 1) * (x.usul === "cekil" || x.usul === "temiz" || x.usul === "vekil" ? USUL_KURALI[x.usul].pay : 1);

/** Bu işlere girebilir mi: yaş ve yerleşimde geçen süre. */
export function sucGirisEngeli(k: Kasaba, kar: Karakter, ay: number): "yas_kapisi" | "suc_sure" | undefined {
  if (karakterYasi(kar, ay) < SUC_YASI) return "yas_kapisi";
  const s = k.sakin.find((x) => x.o === kar.o);
  if (!s || ay - girisAyi(s) < SUC_YERLESIM_AY) return "suc_sure";
  return undefined;
}

export const sucSayisi = (kar: Pick<Karakter, "sc">, ay: number): number => (kar.sc && kar.sc[0] === ay ? kar.sc[1] : 0);

/** Bir ay dönümünde bu kadar iş ortaya çıktıysa bekçiler o ay ayaktadır (nüfusla büyür, tavanlı). */
export const kasabaAylikSinir = (k: Kasaba): number => Math.min(SUC_KASABA_AYLIK_EN_COK, SUC_KASABA_AYLIK_TABAN + Math.floor(k.sakin.length / SUC_KASABA_AYLIK_SAKIN));
const kasabaAyakta = (k: Kasaba, ay: number): boolean => (k.su?.d ?? []).filter((d) => d.ka === ay).length >= kasabaAylikSinir(k);

/** Çalınabilecek adet: pazar stoğunun tabanın üstünde kalanı ve yolcu deposu. */
const alinabilir = (k: Kasaba, m: string): number => Math.max(0, (k.st?.[m] ?? 0) - SUC_STOK_TABAN) + (depoOku(k).m[m] ?? 0);
/** Çalınabilecek akçe: hazinenin tabanın üstünde kalanı ve tahsildarın yoldan topladığı. */
const alinabilirAkce = (k: Kasaba): number => Math.max(0, (k.hd?.hz ?? 0) - SUC_HAZINE_TABAN) + depoOku(k).a;

/** Çalınabilecek mallar (değer tavanı içinde). */
export function ambarMallari(k: Kasaba, deger: number): MalId[] {
  return [...new Set([...Object.keys(k.st ?? {}), ...Object.keys(depoOku(k).m)] as MalId[])]
    .filter((m) => MALLAR[m] && MALLAR[m].taban > 0 && MALLAR[m].taban <= deger && alinabilir(k, m) > 0)
    .sort();
}

const malDegeri = (x: IsKurulumu): number => (IS_KURALLARI[x.is].deger ?? 0) * payCarpani(x);

/** Bu iş bugün neden kapalı (açıksa undefined). */
export function isEngeli(k: Kasaba, kar: Karakter, is: SucIsi, ay: number): HataKodu | undefined {
  const giris = sucGirisEngeli(k, kar, ay);
  if (giris) return giris;
  if (sucSayisi(kar, ay) >= SUC_AYLIK) return "suc_kota";
  if (kasabaAyakta(k, ay)) return "suc_tetikte";
  const dolu = IS_KURALLARI[is].akce ? alinabilirAkce(k) >= KESE_EN_AZ : ambarMallari(k, (IS_KURALLARI[is].deger ?? 0) * 0.4).length > 0;
  return dolu ? undefined : "suc_bos";
}

/** Usul bu işte kullanılabilir mi (düğüm, iş türü, ortak, bekleme). */
export function usulEngeli(kar: Karakter, x: IsKurulumu, ay: number): HataKodu | undefined {
  if (!x.usul) return undefined;
  if (!dugumVar(kar, USUL_DUGUMU[x.usul])) return "dugum_kapali";
  const oyuncuOrtak = x.ortak !== undefined && x.ortak !== "npc";
  // Oyuncu ortağın payı davette bellidir: payı ya da kadroyu değiştiren usul ortaklı işte kullanılamaz.
  if (oyuncuOrtak && !["gec", "adsiz", "sahte"].includes(x.usul)) return "suc_usul_uygun_degil";
  if (x.usul === "soz" && x.ortak !== "npc") return "suc_usul_uygun_degil";
  if (x.usul === "tek" && (x.is !== "kervansaray" || x.ortak)) return "suc_usul_uygun_degil";
  if (x.usul === "adsiz" && kar.sg?.a !== undefined && ay - kar.sg.a < ADSIZ_ARA_AY) return "suc_usul_erken";
  return undefined;
}

/** Başarı oranı dökümü. */
export function sucSansi(k: Kasaba, kar: Karakter, x: IsKurulumu, ay: number): Dokum {
  const p = PLAN_KURALLARI[x.plan];
  const ekip = ekipKur(kar, x);
  const d = dokumKur();
  d.ekle("sans.suc.taban", IS_KURALLARI[x.is].sans);
  if (x.usul === "vekil") d.ekle("sans.suc.vekil", USUL_KURALI.vekil.sans);
  else {
    d.ekle("sans.suc.gizlilik", Math.floor(ort(ekip, (c) => be(c, "gizlilik")) / SUC_SANS.gizlilikBolen));
    if (p.beceri !== "gizlilik") d.ekle(`sans.suc.${p.beceri as "soz" | "dovus"}`, Math.floor(ort(ekip, (c) => be(c, p.beceri)) / SUC_SANS.beceriBolen));
    d.ekle(`sans.suc.${p.ozellik as "sezgi" | "karizma" | "guc"}`, Math.round((ort(ekip, (c) => oz(c, p.ozellik)) - 5) * SUC_SANS.ozellikCarpan));
    d.ekle("sans.mesrep", mesrepRiskSansi(kar));
  }
  if (p.sans) d.ekle("sans.suc.temkin", p.sans);
  if (x.ortak === "npc") d.ekle("sans.suc.npcOrtak", -SUC_SANS.npcOrtak);
  d.ekle("sans.suc.asayis", -Math.round((gostergeOku(k, "asayis") - 50) / SUC_SANS.asayisBolen));
  const goz = gecedekiGozler(k, ay);
  if (goz.devriye) d.ekle("sans.suc.devriye", -SUC_SANS.devriye);
  if (x.usul !== "tek") d.ekle("sans.suc.nobet", -Math.min(SUC_SANS.nobetEnCok, goz.nobet * SUC_SANS.nobet));
  if (kasabaTetikte(k, ay)) d.ekle("sans.suc.tetikte", -SUC_SANS.tetikte);
  return d.bitir(SUC_SANS.alt, SUC_SANS.ust);
}

/** İşin bırakacağı iz (becerilirse; boşa çıkarsa SUC_IZ.bosa eklenir, zar en çok SUC_IZ.zar ekler). */
export function sucIzi(k: Kasaba, kar: Karakter, x: IsKurulumu, ay: number): Dokum {
  const ekip = ekipKur(kar, x);
  const d = dokumKur();
  if (x.usul === "adsiz") return d.ekle("sans.sucIz.adsiz", SUC_IZ.enAz), d.bitir(SUC_IZ.enAz, SUC_IZ.enAz);
  d.ekle("sans.sucIz.taban", IS_KURALLARI[x.is].iz);
  d.ekle("sans.sucIz.plan", PLAN_KURALLARI[x.plan].iz);
  d.ekle("sans.sucIz.gizlilik", -Math.floor(ort(ekip, (c) => be(c, "gizlilik")) / SUC_IZ.gizlilikBolen));
  d.ekle("sans.sucIz.mesrep", Math.round((mesrepYakalanma(kar) - 1) * 20));
  if (gecedekiGozler(k, ay).devriye) d.ekle("sans.sucIz.devriye", SUC_IZ.devriye);
  // Sözle bağlanan kiralık el konuşmaz.
  if (x.ortak === "npc" && x.usul !== "soz") d.ekle("sans.sucIz.npcOrtak", SUC_IZ.npcOrtak);
  if (x.usul === "vekil") d.ekle("sans.sucIz.vekil", USUL_KURALI.vekil.iz);
  if (x.usul === "gec") d.ekle("sans.sucIz.gec", USUL_KURALI.gec.iz);
  return d.bitir(SUC_IZ.enAz, DELIL_EN_COK);
}

/** Kişi başına beklenen ganimet (önizleme): kesede akçe aralığı, malda taban değeri. */
export function ganimetAraligi(k: Kasaba, x: IsKurulumu): { tur: "akce" | "mal"; enAz: number; enCok: number } {
  const akce = IS_KURALLARI[x.is].akce;
  if (!akce) return { tur: "mal", enAz: 0, enCok: Math.floor(malDegeri(x)) };
  const varOlan = alinabilirAkce(k);
  return { tur: "akce", enAz: Math.min(varOlan, Math.round(akce[0] * payCarpani(x))), enCok: Math.min(varOlan, Math.round(akce[1] * payCarpani(x))) };
}

export const ganimetDegeri = (g: Ganimet | undefined): number =>
  (g?.akce ?? 0) + Object.entries(g?.mal ?? {}).reduce((t, [m, n]) => t + (MALLAR[m as MalId]?.taban ?? 0) * n, 0);

/** Bir kişinin payını kasabadan düşer: önce hazine ve pazar stoğu, sonra yolcu deposu. */
export function ganimetAl(k: Kasaba, x: IsKurulumu, zar: Zar, tercih?: MalId): Ganimet & { hz?: number } {
  const dp = (sucAl(k).dp ??= depoOku(k));
  const akceAraligi = IS_KURALLARI[x.is].akce;
  if (akceAraligi) {
    const hk = hanedanKasabasi(k);
    const [az, cok] = akceAraligi;
    const akce = Math.min(alinabilirAkce(k), Math.round((az + Math.floor(zar() * (cok - az + 1))) * payCarpani(x)));
    const hz = Math.min(akce, Math.max(0, hk.hz - SUC_HAZINE_TABAN));
    hk.hz -= hz;
    dp.a -= akce - hz;
    return { akce, hz };
  }
  let kalan = malDegeri(x);
  const mal: Record<string, number> = {};
  const st = k.st ?? {};
  // En çok iki çeşit mal: ilki zarla (ya da Yol Bilen'in seçtiği), kalan değer ikinci çeşitle dolar.
  for (let i = 0; i < 2; i++) {
    const adaylar = ambarMallari(k, kalan).filter((m) => !mal[m]);
    if (!adaylar.length) break;
    const secilen = i === 0 && tercih && adaylar.includes(tercih) ? tercih : adaylar[Math.floor(zar() * adaylar.length)]!;
    const n = Math.min(alinabilir(k, secilen), Math.floor(kalan / MALLAR[secilen].taban));
    const stoktan = Math.min(n, Math.max(0, (st[secilen] ?? 0) - SUC_STOK_TABAN));
    if (stoktan) st[secilen] = st[secilen]! - stoktan;
    if (n > stoktan) dp.m[secilen] = dp.m[secilen]! - (n - stoktan);
    mal[secilen] = n;
    kalan -= n * MALLAR[secilen].taban;
  }
  return { mal };
}

export function ganimetTopla(l: readonly Ganimet[]): Ganimet {
  const t: Ganimet = {};
  for (const g of l) {
    if (g.akce) t.akce = (t.akce ?? 0) + g.akce;
    for (const [m, n] of Object.entries(g.mal ?? {})) (t.mal ??= {})[m] = (t.mal[m] ?? 0) + n;
  }
  return t;
}

/**
 * İz tahtası: cevaplar yalnız dosya numarasından gelir, failin kimliği tohuma girmez; usul hangi izin kaldığını ve
 * gücünü belirler. Dönen `sh` duran yanıltıcı izin sırasıdır.
 */
export function izTahtasi(k: Kasaba, no: number, plan: SucPlani, s: { bosa?: boolean; usul?: Usul | undefined; sozlu?: boolean; secim?: boolean }): Pick<SucDosyasi, "z" | "sh"> {
  const r = sirliZar("sucIz", k.y, no);
  const z: (IzKaydi | null)[] = IZLER.map((iz, i): IzKaydi | null => {
    const cevap = Math.floor(r() * 3);
    const yon = r() < 0.5 ? 1 : 2;
    // Temiz İş'te alet ve mal izi kalmaz; bir şey çalınmadıysa mal izi zaten yoktur.
    if ((s.usul === "temiz" && (iz === "alet" || iz === "mal")) || (s.bosa && iz === "mal")) return null;
    const ek = (s.bosa ? SUC_IZ.bosaIz : 0) + (iz === "tanik" && (s.sozlu || s.usul === "soz") ? USUL_KURALI.soz.tanik : 0) + (iz === "mal" && s.secim ? SECIM_MAL_IZI : 0);
    return [cevap, PLAN_KURALLARI[plan].izler[i]! + ek, 0, yon];
  });
  if (s.usul === "tek") z.push([0, USUL_KURALI.tek.nam, 0, 1]);
  return { z, ...(s.usul === "sahte" ? { sh: Math.floor(r() * z.filter(Boolean).length) } : {}) };
}

const olay = (g: string, n: number, k: string, p: OlayTaslagi["p"]): OlayTaslagi => ({ t: "suc", w: "", h: g, g, n, k, p });

export type SucSonucu = Sonuc<{ yanit: Record<string, unknown>; olaylar: OlayTaslagi[] }>;
type Govde = Record<string, unknown>;

const isCoz = (v: unknown): SucIsi | undefined => SUC_ISLERI.find((x) => x === v);
const planCoz = (v: unknown): SucPlani | undefined => SUC_PLANLARI.find((x) => x === v);

/**
 * POST {islem:"isle", is, plan, ortak?:"npc", usul?, mal?} ya da ortaklıkla {islem:"isle", ortaklik, usul?, mal?}.
 * Oyuncu ortak önceden yüklü olmalıdır (suc-uclar.ts).
 */
export function sucIsle(k: Kasaba, kar: Karakter, g: Govde, ay: number): SucSonucu {
  let is = isCoz(g.is);
  let plan = planCoz(g.plan);
  let ortaklik: SucOrtakligi | undefined;
  if (g.ortaklik !== undefined) {
    const no = sucKimlikCoz(g.ortaklik, "so");
    ortaklik = k.su?.or.find((x) => x.i === no && x.a === kar.o && x.d === "kabul");
    if (!ortaklik) return hata("suc_ortaklik_yok");
    is = ortaklik.t;
    plan = ortaklik.pl;
  }
  const usul = USULLER.find((x) => x === g.usul);
  if (!is || !plan || (g.usul !== undefined && !usul) || (g.ortak !== undefined && (g.ortak !== "npc" || ortaklik))) return hata("gecersiz_istek");
  const engel = isEngeli(k, kar, is, ay);
  if (engel) return hata(engel);
  const x: IsKurulumu = { is, plan, usul, sozlu: !!ortaklik?.sz };
  if (ortaklik) {
    // Ortağın neden hazır olmadığı (takat, o ayki işi, engel) söylenmez: yalnız "bu ay hazır değil".
    const b = k.kar.get(ortaklik.b);
    if (!b || ortakUygunMu(k, kar, b, ay) || sucSayisi(b, ay) >= SUC_AYLIK) return hata("suc_ortak_hazir_degil");
    takatTazele(b, ay);
    if (b.tk < IS_KURALLARI[is].takat) return hata("suc_ortak_hazir_degil");
    x.ortak = b;
  } else if (IS_KURALLARI[is].kisi === 1) {
    if (g.ortak !== undefined) return hata("gecersiz_istek");
  } else if (usul !== "vekil") {
    if (g.ortak === "npc") x.ortak = "npc";
    else if (usul !== "tek") return hata("suc_ortak_gerek");
  }
  const uEngel = usulEngeli(kar, x, ay);
  if (uEngel) return hata(uEngel);
  const tercih = g.mal === undefined ? undefined : malBul(g.mal);
  if (g.mal !== undefined) {
    if (!dugumVar(kar, "yolBilen")) return hata("dugum_kapali");
    if (!tercih || !IS_KURALLARI[is].deger || !ambarMallari(k, malDegeri(x)).includes(tercih)) return hata("mal_gecersiz");
  }
  if (!zarHazir()) return hata("yapilandirma_eksik");
  const sans = sucSansi(k, kar, x, ay);
  const iz = sucIzi(k, kar, x, ay);
  if (!takatHarca(kar, ay, isTakati(is, usul))) return hata("takat_yok");

  const ekip = ekipKur(kar, x);
  if (ekip[1]) takatHarca(ekip[1], ay, IS_KURALLARI[is].takat);
  const su = sucAl(k);
  const no = sucNo(k, "dosya");
  const zar = sirliZar("suc", k.y, no, kar.o, ay);
  const oldu = zarAt(zar) <= sans.toplam;
  const py: Record<string, Ganimet> = {};
  let hazineden = 0;
  for (const c of ekip) {
    c.sc = [ay, sucSayisi(c, ay) + 1];
    if (usul !== "vekil") beceriEkle(c, ay, "gizlilik", 1);
    if (!oldu) continue;
    const { hz, ...pay } = ganimetAl(k, x, zar, tercih);
    hazineden += hz ?? 0;
    py[c.o] = pay;
    if (pay.akce) c.pa += pay.akce;
    for (const [m, n] of Object.entries(pay.mal ?? {})) envanterEkle(c, m as MalId, n);
    isNoktalari(c, is, plan);
  }
  if (usul === "adsiz") kar.sg!.a = ay;
  if (ortaklik) su.or = su.or.filter((o) => o !== ortaklik);
  // Hafif Adım: bozulan işten iz bırakmadan çekilir; dosya açılmaz.
  const cekildi = !oldu && usul === "cekil";
  const dl = Math.min(DELIL_EN_COK, usul === "adsiz" ? iz.toplam : iz.toplam + Math.floor(zar() * (SUC_IZ.zar + 1)) + (oldu ? 0 : SUC_IZ.bosa));
  if (!cekildi) {
    su.d.push({
      i: no, t: is, a: ay, d: "yeni", pl: plan, ...(usul ? { us: usul } : {}), ...(ortaklik?.sz ? { sz: 1 as const } : {}), b: oldu ? 1 : 0,
      f: ekip.map((c) => c.o), g: ganimetTopla(Object.values(py)), ...(hazineden ? { hz: hazineden } : {}), py, dl, gd: dl, on: dl,
      ...izTahtasi(k, no, plan, { bosa: !oldu, usul, sozlu: x.sozlu ?? false, secim: !!tercih }),
    });
  }
  const b = ekip[1];
  return basarili({
    yanit: {
      sonuc: {
        tur: oldu ? "oldu" : cekildi ? "cekildi" : "bosa", is, plan, usul: usul ?? null, sans, ganimet: py[kar.o] ?? null,
        kademe: cekildi ? null : kademeBul(dl), dosya: cekildi ? null : dosyaKimlik(no), ortak: b ? { id: b.o, ad: b.ad } : null,
      },
    },
    olaylar: b ? [olay(b.o, 7, oldu ? "olay.suc.ortakOldu" : "olay.suc.ortakBosa", { kisi: oyuncuRef(kar), is })] : [],
  });
}

// ── Suç ortağı ──

/** İki oyuncu ortak olabilir mi (davette, kabulde ve iş anında aynı denetim). */
export function ortakUygunMu(k: Kasaba, a: Karakter, b: Karakter, ay: number): HataKodu | undefined {
  if (olduMu(b) || b.gc || !k.sakin.some((s) => s.o === b.o)) return "hedef_uygun_degil";
  if (engelliMi(k.tp, a.o, b.o)) return "engelli";
  if (ayniKume(a, b)) return "ayni_kume";
  return sucGirisEngeli(k, b, ay) ? "hedef_uygun_degil" : undefined;
}

/** POST {islem:"davet", hedef, plan, soz?} · "kabul" | "ret" | "vazgec" {ortaklik}. Karşı taraf yüklü olmalıdır. */
export function ortaklikIslem(k: Kasaba, kar: Karakter, g: Govde, ay: number): SucSonucu {
  if (g.islem === "davet") {
    const plan = planCoz(g.plan);
    if (!plan || (g.soz !== undefined && typeof g.soz !== "boolean")) return hata("gecersiz_istek");
    const engel = isEngeli(k, kar, "kervansaray", ay);
    if (engel) return hata(engel);
    if (g.soz && !dugumVar(kar, "agizBirligi")) return hata("dugum_kapali");
    const b = typeof g.hedef === "string" ? k.kar.get(g.hedef) : undefined;
    if (!b || b.o === kar.o) return hata("hedef_uygun_degil");
    const uygun = ortakUygunMu(k, kar, b, ay);
    if (uygun) return hata(uygun);
    const su = sucAl(k);
    if (!zarHazir()) return hata("yapilandirma_eksik");
    if (su.or.some((x) => x.a === kar.o)) return hata("suc_ortaklik_var");
    if ((su.rd?.[`${kar.o}>${b.o}`] ?? 0) > ay) return hata("suc_ortak_erken");
    const o: SucOrtakligi = { i: sucNo(k, "ortaklik"), a: kar.o, b: b.o, t: "kervansaray", pl: plan, ay, d: "davet", ...(g.soz ? { sz: 1 as const } : {}) };
    su.or.push(o);
    return basarili({ yanit: { ortaklik: ortaklikKimlik(o.i) }, olaylar: [olay(b.o, 9, "olay.suc.davet", { kisi: oyuncuRef(kar) })] });
  }
  const su = k.su;
  const no = sucKimlikCoz(g.ortaklik, "so");
  const o = su?.or.find((x) => x.i === no && (x.a === kar.o || x.b === kar.o));
  if (!su || !o) return hata("suc_ortaklik_yok");
  const diger = o.a === kar.o ? o.b : o.a;
  const kaldir = () => void (su.or = su.or.filter((x) => x !== o));
  if (g.islem === "vazgec") {
    if (o.d === "davet" && o.b === kar.o) return hata("suc_ortaklik_yok");
    kaldir();
    return basarili({ yanit: { ortaklik: null }, olaylar: [olay(diger, 4, "olay.suc.vazgecti", { kisi: oyuncuRef(kar) })] });
  }
  if (o.d !== "davet" || o.b !== kar.o) return hata("suc_ortaklik_yok");
  if (g.islem === "ret") {
    kaldir();
    const eski = Object.entries(su.rd ?? {}).filter(([, a]) => a > ay);
    su.rd = { ...Object.fromEntries(eski), [`${o.a}>${o.b}`]: ay + ORTAKLIK_RED_AY };
    return basarili({ yanit: { ortaklik: null }, olaylar: [olay(diger, 4, "olay.suc.ret", { kisi: oyuncuRef(kar) })] });
  }
  if (g.islem !== "kabul") return hata("gecersiz_istek");
  const a = k.kar.get(o.a);
  if (!a || olduMu(a) || a.gc) return hata("suc_ortaklik_yok");
  const giris = sucGirisEngeli(k, kar, ay);
  if (giris) return hata(giris);
  const uygun = ortakUygunMu(k, a, kar, ay);
  if (uygun) return hata(uygun);
  o.d = "kabul";
  o.ay = ay;
  return basarili({ yanit: { ortaklik: ortaklikKimlik(o.i) }, olaylar: [olay(diger, 6, "olay.suc.kabul", { kisi: oyuncuRef(kar) })] });
}

/** Ay dönümü: süresi geçen ya da taraflarından biri uygunluğunu yitiren ortaklık düşer; ikisine de haber gider. */
export function ortaklikDonumu(k: Kasaba, ay: number): OlayTaslagi[] {
  const su = k.su;
  if (!su?.or.length) return [];
  const olaylar: OlayTaslagi[] = [];
  su.or = su.or.filter((o) => {
    const a = k.kar.get(o.a);
    const b = k.kar.get(o.b);
    const yasar = (c: Karakter | undefined): c is Karakter => !!c && !olduMu(c) && !c.gc && k.sakin.some((s) => s.o === c.o);
    if (ay - o.ay < ORTAKLIK_SURE_AY && yasar(a) && yasar(b) && !engelliMi(k.tp, o.a, o.b) && !ayniKume(a, b)) return true;
    if (yasar(a) && b) olaylar.push(olay(o.a, 3, "olay.suc.davetBitti", { kisi: oyuncuRef(b) }));
    if (yasar(b) && a) olaylar.push(olay(o.b, 3, "olay.suc.davetBitti", { kisi: oyuncuRef(a) }));
    return false;
  });
  return olaylar;
}
