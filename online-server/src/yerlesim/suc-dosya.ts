// İz dosyası (çevrimiçi suç ve asayiş): kayıt biçimi, parametreler, delil. Kayıt ayrı depo anahtarındadır ("su"):
// topluluk ve ekonomi yanıtlarına hiçbir yoldan karışmaz. Kurallar suc.ts (işler, kararlar, ortaklık), iz sürme
// suc-iz.ts, ay dönümü ve hüküm suc-hukum.ts, görünüm suc-gorunum.ts, uçlar suc-uclar.ts.
//
// GİZLİLİK (bağlayıcı): `f` (failler), `np`, `dl` (gerçek delil), `sp`, `si`, `kr`, `ia` yalnız failin kendi
// görünümüne girer. Başkasına giden her şey yalnız `t`, `ka`, `b`, `g`, `gd`, iz tahtası ve kendi katkısından kurulur;
// dosya ay dönümüne dek ("yeni") kimseye görünmez, iz kaybettirme de ay dönümünde görünür: saat kimseyi ele vermez.
// Failin kimliğine bağlı davranış farkı ASLA hata, sayı ya da ret olarak dönmez: asayişçi kendi dosyasına ya da
// hanesinin dosyasına delil katsa da herkesle aynı yanıtı alır; ayrım yalnız hüküm açıklandıktan sonra ödülde yapılır.
// İz tahtasının cevapları fail seçilmeden, dosya numarasından üretilir: ipucu kimin yaptığını değil, işin nasıl
// yapıldığını daraltır. Kasabada tek oyuncu bile olsa dosya gezgin bir hırsızın (NPC) olabilir.

import { MALLAR, type MalId } from "../icerik/mallar.ts";
import { tohumlu } from "./rastgele.ts";
import { hanedanKasabasi, olduMu } from "./hanedan.ts";
import { sirliZar } from "./zar-sirri.ts";
import type { HizmetGorevTuru } from "./pazar-tahta.ts";
import type { Karakter, Kasaba, KisiRef } from "./tipler.ts";

/** Gece işleri. `kese`: tahsildarın kesesi (hazineden akçe). `ambar`: kasaba ambarı (stoktan mal). `kervansaray`:
 * emanet deposunun büyük soygunu (stoktan mal, iki kişi). */
export const SUC_ISLERI = ["kese", "ambar", "kervansaray"] as const;
export type SucIsi = (typeof SUC_ISLERI)[number];
export const SUC_PLANLARI = ["temkinli", "hileli", "zor"] as const;
export type SucPlani = (typeof SUC_PLANLARI)[number];

/** İz tahtası: dört iz, her birinin üç olası cevabı. */
export const IZLER = ["saat", "tanik", "alet", "mal"] as const;
export type Iz = (typeof IZLER)[number];
export const IZ_CEVAPLARI = {
  saat: ["aksam", "geceYarisi", "seher"],
  tanik: ["kapi", "cati", "avlu"],
  alet: ["maymuncuk", "levye", "ip"],
  mal: ["han", "pazar", "kir"],
} as const satisfies Record<Iz, readonly string[]>;
export type IzCevabi = (typeof IZ_CEVAPLARI)[Iz][number];
/** Bir izin kaydı: gerçek cevap (0–2), izde kalan delil, elenen cevaplar (bit), eleme yönü. */
export type IzKaydi = [cevap: number, kalan: number, elenen: number, yon: number];
/** Tahtadaki sıra: dört iz ve (yalnız adı yürüyenin baskınında) beşinci: elin namı. Beşincinin cevabı yoktur. */
export const TAHTA = [...IZLER, "nam"] as const;
export type TahtaIzi = (typeof TAHTA)[number];

/** İşin özel usulü: suç ağacının düğümleri açar (suc-agac.ts); bir işte en çok biri. */
export const USULLER = ["cekil", "temiz", "gec", "adsiz", "soz", "sahte", "vekil", "tek"] as const;
export type Usul = (typeof USULLER)[number];

/** [PARAMETRE] Yaş, yerleşimde geçen süre (14 oyun ayı = 7 gerçek gün; yan hesapla uğrayıp geçilmesin). */
export const SUC_YASI = 16;
export const SUC_YERLESIM_AY = 14;
/** [PARAMETRE] Kişi başına aylık iş (vârise ve göçe de taşınır). Kasaba tavanı FARK EDİLMİŞ işi sayar: bu ay dönümünde
 * bu kadar iş ortaya çıktıysa bekçiler ayaktadır, o ay iş yapılamaz. Fark edilmemiş iş sayılsa ret, az nüfuslu kasabada
 * işi kimin yaptığını sezdirirdi. */
export const SUC_AYLIK = 2;
export const SUC_KASABA_AYLIK_TABAN = 3;
/** Her bu kadar sakin için bir iş daha. */
export const SUC_KASABA_AYLIK_SAKIN = 8;
export const SUC_KASABA_AYLIK_EN_COK = 8;
/** [PARAMETRE] Kasabanın tabanı: hazinede kalması gereken akçe, stokta mal başına kalması gereken adet. */
export const SUC_HAZINE_TABAN = 10;
export const SUC_STOK_TABAN = 2;

/**
 * [PARAMETRE] Yolcu deposu: tahsildarın yoldan topladığı akçe ve kervansarayda gecelemiş NPC tüccarların emaneti. Az
 * nüfuslu kasabada hazine ve pazar stoğu boşken de çalınacak bir şey bulunsun diye vardır; hesap sayısından bağımsız,
 * tavanlı ve yavaş dolar (ay dönümünde). Dürüst işin gelirine göre küçüktür (test/suc-sim.test.ts).
 */
export const DEPO = { akceTavan: 20, akceAylik: 5, malTavan: 60, malAylik: 16 } as const;
export const DEPO_MALLARI: readonly MalId[] = ["bez", "un", "tuz", "deri", "bakir", "kuruEt", "peksimet", "inceYun"];

/** Bir kişinin eline geçen ya da dosyadan çalınan: akçe ve mal. */
export interface Ganimet {
  akce?: number;
  mal?: Record<string, number>;
}

export type DosyaDurumu =
  /** Daha fark edilmedi (yalnız fail bilir). */
  | "yeni"
  | "acik"
  /** Kadı dosyayı aldı; hükme kadar fail karar verebilir. */
  | "celp"
  | "hukum"
  | "mechul"
  /** Çalınan gizlice yerine kondu, dosya kapandı. */
  | "iade";

export interface SucDosyasi {
  i: number;
  t: SucIsi;
  /** İşlendiği ay; fark edildiği ay; kadının aldığı ay; kapandığı ay. */
  a: number;
  ka?: number;
  ce?: number;
  kp?: number;
  d: DosyaDurumu;
  pl: SucPlani;
  us?: Usul;
  /** Ortaklar arasında bağlanmış söz (Ağız Birliği). */
  sz?: 1;
  /** İş becerildi mi (0: teşebbüs). */
  b: 0 | 1;
  /** Failler (yerel kimlik); kapanınca silinir. Boşsa gezgin hırsız (`np`) ya da kasabadan ayrılmış biri. */
  f: string[];
  np?: 1;
  /** Toplam çalınan ve kişi payları. */
  g: Ganimet;
  /** Çalınan akçenin hazineden düşen kısmı (gorunenHazine). */
  hz?: number;
  py: Record<string, Ganimet>;
  /** Gerçek delil, asayişçinin gördüğü delil (iz kaybettirme ancak ay dönümünde görünür) ve geçen ayın gerçek delili. */
  dl: number;
  gd: number;
  on: number;
  /** İz tahtası (TAHTA sırasıyla; null: bu iz hiç bırakılmamış). */
  z: (IzKaydi | null)[];
  /** Duran yanıltıcı iz (tahta sırası): ilk hamle yolcuya çıkar. */
  sh?: number;
  /** Tanığa gözdağı: 1 bu ay verildi, 2 kasaba biliyor. */
  gz?: 1 | 2;
  /** Yakayı kurtarma denemesi (Dişe Diş): 1 sıyrıldı, 0 tutuldu; ay dönümünde işler (2: işledi). */
  sy?: Record<string, number>;
  /** Kişinin bu ayki hamlesi [ay, sayı] ve son kurgu denediği ay; kurgu tuttuysa ayı. */
  hm?: Record<string, [ay: number, n: number]>;
  ku?: Record<string, number>;
  kc?: number;
  /** Zapta geçmiş şahitlik (`hak:bilinenGercek`): delil bunun altına inmez. */
  tb?: number;
  /** Failin bu ay bulandırdığı izler (ay dönümünde solar) ve bulandırılmış izler. */
  sp?: Iz[];
  si?: Iz[];
  /** Failin son iz kaybettirdiği ay; mahkûm ikilemi kararı; zararı yerine koyanlar. */
  iz?: Record<string, number>;
  kr?: Record<string, "sus" | "itiraf">;
  ia?: string[];
  /** Yerine konan ve kasabaya ay dönümünde dönecek emanet. */
  em?: { akce: number; mal: Record<string, number> };
  /** Faile "iz sana yaklaşıyor" haberi verildi. */
  uy?: 1;
  /** Delil gelen son ay (o ay iz soğumaz). */
  sd?: number;
  /** Delil katanlar: kişi → puan. */
  kt?: Record<string, number>;
  /** Hüküm (herkese açık): suçu sabit görülenler ve cezanın derecesi (0–3); hükümde anılan asayişçi. */
  hk?: { kisi: KisiRef; sev: number }[];
  as?: KisiRef;
}

export interface SucOrtakligi {
  i: number;
  /** Davet eden (işi yürüten) ve davet edilen. */
  a: string;
  b: string;
  t: SucIsi;
  pl: SucPlani;
  ay: number;
  d: "davet" | "kabul";
  /** Söz bağlandı (davet edenin Ağız Birliği). */
  sz?: 1;
}

export interface SucDefteri {
  /** Dosya ve ortaklık sayacı (kimlik bundan türetilir: sucNo). */
  n: number;
  on: number;
  d: SucDosyasi[];
  or: SucOrtakligi[];
  /** Geri çevrilen davet: "o1>o2" → yeniden davet edilebileceği ay. */
  rd?: Record<string, number>;
  /** Yolcu deposu: akçe ve mal (yoksa ilk hâliyle dolu sayılır). */
  dp?: { a: number; m: Record<string, number> };
  /** Asayişe etkisi, nedeniyle: [ay, neden → fark]. */
  as?: [ay: number, neden: Record<string, number>];
}

/** [PARAMETRE] Delil: hüküm eşiği, aylık soğuma, dosyanın ömrü, kadının dinleme süresi. */
export const DELIL_ESIK = 65;
export const DELIL_EN_COK = 100;
export const DELIL_SOGUMA = 4;
export const DOSYA_OMRU_AY = 12;
/** 2 oyun ayı = 1 gerçek gün: hükümden önce fail mutlaka bir gün boyunca karar verebilir. */
export const CELP_SURE_AY = 2;
/** [PARAMETRE] Tutulan kapanmış dosya. */
export const DOSYA_TUTULAN = 60;

/** Dosyanın sıcaklığı: iki taraf da kesin sayı değil bu kademeyi görür. */
export const KADEMELER = ["soguk", "ilik", "sicak", "kor"] as const;
export type Kademe = (typeof KADEMELER)[number];
export const KADEME_ESIK: readonly number[] = [20, 40, DELIL_ESIK];
/** Faile uyarı bu eşikte gider. */
export const DELIL_UYARI = 40;
export const kademeBul = (delil: number): Kademe => KADEMELER[KADEME_ESIK.filter((e) => delil >= e).length]!;

/** [PARAMETRE] Kamu görevlerinin (hizmet-gorev.ts) dosyaya kattığı delil; kaliteli görev ek katar. */
export const GOREV_DELIL: Readonly<Partial<Record<HizmetGorevTuru, number>>> = { izSur: 12, sahitDinle: 10, devriye: 8, denetim: 5, defter: 4, nobet: 2 };
export const GOREV_DELIL_KALITE = 3;

/** [PARAMETRE] Suçun asayişe aylık en çok etkisi (iki yöne) ve suçun asayişi indirebileceği taban. */
export const SUC_ASAYIS_AYLIK = 4;
export const SUC_ASAYIS_TABAN = 35;
/** [PARAMETRE] Kasaba tetikte: son SUC_TETIK_AY ayda bu kadar iş fark edildiyse gözler açılır. */
export const SUC_TETIK_AY = 3;
export const SUC_TETIK_SAYI = 2;

export function sucAl(k: Kasaba): SucDefteri {
  return (k.su ??= { n: 1, on: 1, d: [], or: [] });
}

/** Yolcu deposunun bugünkü hâli (saf; kayıt yoksa ilk dolum). */
export function depoOku(k: Kasaba): { a: number; m: Record<string, number> } {
  return k.su?.dp ?? { a: DEPO.akceTavan / 2, m: { bez: 2, tuz: 4, un: 2 } };
}
export const depoDegeri = (m: Record<string, number>): number => Object.entries(m).reduce((t, [mal, n]) => t + (MALLAR[mal as MalId]?.taban ?? 0) * n, 0);

/** Ay dönümü: yeni yolcular, yeni emanet. */
export function depoDolumu(k: Kasaba, ay: number): void {
  const once = depoOku(k);
  const dp = { a: Math.min(DEPO.akceTavan, once.a + DEPO.akceAylik), m: { ...once.m } };
  const r = tohumlu("sucDepo", k.y, ay);
  let kalan = Math.min(DEPO.malAylik, DEPO.malTavan - depoDegeri(dp.m));
  for (let i = 0; i < 6; i++) {
    const mal = DEPO_MALLARI[Math.floor(r() * DEPO_MALLARI.length)]!;
    if (MALLAR[mal].taban > kalan) continue;
    dp.m[mal] = (dp.m[mal] ?? 0) + 1;
    kalan -= MALLAR[mal].taban;
  }
  sucAl(k).dp = dp;
}

export const dosyaKimlik = (i: number): string => `sd${i}`;
export const ortaklikKimlik = (i: number): string => `so${i}`;

/**
 * Yeni kimlik numarası: sıralı DEĞİLDİR. Sıralı numara, araya giren (daha fark edilmemiş) işi ve az nüfuslu kasabada onu
 * kimin yaptığını sezdirirdi.
 */
export function sucNo(k: Kasaba, alan: "dosya" | "ortaklik"): number {
  const su = sucAl(k);
  const dolu = (i: number) => (alan === "dosya" ? su.d.some((x) => x.i === i) : su.or.some((x) => x.i === i));
  for (;;) {
    const sira = alan === "dosya" ? su.n++ : su.on++;
    const i = 100_000_000 + Math.floor(sirliZar("sucNo", k.y, alan, sira)() * 900_000_000);
    if (!dolu(i)) return i;
  }
}

export function sucKimlikCoz(ham: unknown, onek: "sd" | "so"): number | undefined {
  const m = typeof ham === "string" ? /^(sd|so)([1-9][0-9]{0,8})$/.exec(ham) : null;
  return m && m[1] === onek ? Number(m[2]) : undefined;
}

/** Dosya hâlâ yürüyor mu. */
export const dosyaAcik = (d: Pick<SucDosyasi, "d">): boolean => d.d === "yeni" || d.d === "acik" || d.d === "celp";

/** Kasabada yaşayan failler (ölen, göçen, silinen dosyadan düşer). */
export function yasayanFailler(k: Kasaba, d: SucDosyasi): Karakter[] {
  return d.f.flatMap((o) => {
    const c = k.kar.get(o);
    return c && !olduMu(c) && !c.gc && k.sakin.some((s) => s.o === o) ? [c] : [];
  });
}

/** Son aylarda fark edilen iş sayısı eşiği geçtiyse kasaba tetiktedir (herkese açık bilgi). */
export function kasabaTetikte(k: Kasaba, ay: number): boolean {
  return (k.su?.d ?? []).filter((d) => d.ka !== undefined && d.ka > ay - SUC_TETIK_AY).length >= SUC_TETIK_SAYI;
}

/** Delil ekler: gerçek ve görünen delil birlikte artar (delili katan zaten bilir). */
export function delilEkle(d: SucDosyasi, miktar: number, ay: number): void {
  d.dl = Math.min(DELIL_EN_COK, d.dl + miktar);
  d.gd = Math.min(DELIL_EN_COK, d.gd + miktar);
  d.sd = ay;
}

/** Delil düşürür (taban altına inmez); düşen miktar. Görünen delil ay dönümünde eşitlenir. */
export function delilDus(d: SucDosyasi, miktar: number): number {
  const once = d.dl;
  d.dl = Math.max(Math.min(once, d.tb ?? 0), once - miktar);
  return once - d.dl;
}

export function katkiYaz(d: SucDosyasi, o: string, puan: number): void {
  (d.kt ??= {})[o] = (d.kt[o] ?? 0) + puan;
}

/**
 * Tamamlanan kamu görevi (devriye, iz sürme, şahit dinleme, denetim, ambar defteri, nöbet) görünen en sıcak dosyaya
 * delil katar. Fail kendisi de olsa aynı işler: delil aleyhine yazılır ve yanıt kimseninkinden farklı olmaz.
 */
export function gorevDelili(k: Kasaba, o: string, tur: HizmetGorevTuru, kaliteli: boolean, ay: number): { dosya: string; delil: number } | undefined {
  const taban = GOREV_DELIL[tur];
  if (!taban) return undefined;
  const d = (k.su?.d ?? []).filter((x) => x.d === "acik").sort((a, b) => b.gd - a.gd || a.i - b.i)[0];
  if (!d) return undefined;
  const miktar = taban + (kaliteli ? GOREV_DELIL_KALITE : 0);
  delilEkle(d, miktar, ay);
  katkiYaz(d, o, miktar);
  return { dosya: dosyaKimlik(d.i), delil: miktar };
}

/** Bu ay gece devriyesi gezdi mi; tutulan nöbet sayısı (kamu görevleri; herkese açık bilgi). */
export function gecedekiGozler(k: Kasaba, ay: number): { devriye: boolean; nobet: number } {
  const hg = (k.ek?.hg ?? []).filter((x) => x.d === "tamam" && x.ac === ay);
  return { devriye: hg.some((x) => x.tur === "devriye"), nobet: hg.filter((x) => x.tur === "nobet").length };
}

/** Daha fark edilmemiş kayıp: herkese açık hazine rakamı işin yapıldığı saati ele vermesin diye geri eklenir. */
export function gorunenHazine(k: Kasaba): number {
  return (k.su?.d ?? []).reduce((t, d) => t + (d.d === "yeni" ? (d.hz ?? 0) : 0), k.hd?.hz ?? 0);
}

/** Dosyalarda bekleyen iade akçesi (toplam akçe denetimi için). */
export function sucEmaneti(k: Kasaba): number {
  return (k.su?.d ?? []).reduce((t, d) => t + (d.em?.akce ?? 0), 0);
}

export function emanetEkle(d: SucDosyasi, x: Ganimet): void {
  const em = (d.em ??= { akce: 0, mal: {} });
  em.akce += x.akce ?? 0;
  for (const [mal, n] of Object.entries(x.mal ?? {})) em.mal[mal] = (em.mal[mal] ?? 0) + n;
}

/** İade emanetini kasabaya verir: akçe hazineye, mal stoğa. */
export function emanetiVer(k: Kasaba, d: SucDosyasi, stoga: (mal: string, adet: number) => void): void {
  const em = d.em;
  if (!em) return;
  delete d.em;
  if (em.akce > 0) hanedanKasabasi(k).hz += em.akce;
  for (const [mal, n] of Object.entries(em.mal)) stoga(mal, n);
}

/** Kişi kasabadan ayrıldı (göç, hesap silme): dosyalardan ve ortaklıklardan sessizce düşer; dosya kendi yolunda yürür. */
export function sucKisiSil(k: Kasaba, o: string): boolean {
  const su = k.su;
  if (!su) return false;
  let n = 0;
  for (const d of su.d) {
    if (d.f.includes(o)) {
      d.f = d.f.filter((x) => x !== o);
      n++;
    }
    for (const alan of [d.py, d.hm, d.ku, d.iz, d.kr, d.kt, d.sy] as (Record<string, unknown> | undefined)[]) {
      if (alan && Object.hasOwn(alan, o)) {
        delete alan[o];
        n++;
      }
    }
    if (d.ia?.includes(o)) d.ia = d.ia.filter((x) => x !== o);
  }
  const once = su.or.length;
  su.or = su.or.filter((x) => x.a !== o && x.b !== o);
  return n > 0 || su.or.length !== once;
}

/** Bu kişinin yürüyen dosyalarındaki öteki failler ve delil katanlar, ortaklıklarının öteki tarafı. */
export function sucTaraflari(k: Kasaba, o: string): string[] {
  const su = k.su;
  if (!su) return [];
  const dosya = su.d.filter((d) => dosyaAcik(d) && d.f.includes(o)).flatMap((d) => [...d.f, ...Object.keys(d.kt ?? {})]);
  const ortak = su.or.filter((x) => x.a === o || x.b === o).flatMap((x) => [x.a, x.b]);
  return [...new Set([...dosya, ...ortak])].filter((x) => x !== o);
}

/** Gelen kutusu: karar bekleyen suç ortaklığı davetleri (yoksa alan hiç yazılmaz). */
export function sucDavetleri(k: Kasaba, o: string): { ortaklik?: { id: string; kisi: { id: string; ad: string }; ay: number }[] } {
  const l = (k.su?.or ?? []).filter((x) => x.b === o && x.d === "davet");
  return l.length ? { ortaklik: l.map((x) => ({ id: ortaklikKimlik(x.i), kisi: { id: x.a, ad: k.sakin.find((s) => s.o === x.a)?.ad ?? "?" }, ay: x.ay })) } : {};
}

/** Engelleme: iki kişi arasındaki bekleyen ortaklık düşer (işlenmiş dosya değişmez). */
export function sucOrtakligiIptal(k: Kasaba, x: string, y: string): boolean {
  const su = k.su;
  if (!su) return false;
  const once = su.or.length;
  su.or = su.or.filter((s) => !((s.a === x && s.b === y) || (s.a === y && s.b === x)));
  return su.or.length !== once;
}
