// HesapDO ↔ Debdebe köprüsü: oyuncunun `cosmetic` alanı (sahiplik, kuşanma, stok, Ayan, Sezon Defteri, levha tercihi,
// rozetler) burada okunur ve yazılır. Akış: mağaza ödemesi → makbuz doğrulama (MakbuzDogrulayici) → YonetimDO
// defterinde işlem kimliğinin bütün hesaplarda tek kez sahiplenilmesi → varlık verme. Her yazma istekNo ile tekrar
// güvenlidir; DO dışı çağrılardan sonra kayıt yeniden okunur ve yazım yalnız depolama bekleyen tek bölümde yapılır.
// `DEBDEBE_ACIK` kapalıyken satın alma, Debdebe armağanı ve Debdebe süre kısaltması `debdebe_kapali` döner; katalog,
// Dene, kuşanma ve Sezon Defteri (oynayarak) çalışır.

import { ayniHesap } from "../takma.ts";
import { b64urlKodla, utf8 } from "../b64.ts";
import type { Depo } from "../depo.ts";
import { yerlesimBul } from "../dunya-veri.ts";
import { sohbetMaskele } from "../han/filtre.ts";
import { HAN_DUZENI, hanMasaAdi, masaSayisi, odaNoCoz, SALON_NO, surer, tekSatir } from "../han/kurallar.ts";
import type { MasaAnonsu } from "../han/tipler.ts";
import { hanNoCoz } from "../mulk/tapu.ts";
import { ARMAGAN_NOTU_EN_COK } from "../yerlesim/gosteri.ts";
import type { MasaCagir } from "../han/hesap-kopru.ts";
import { istekNoCoz, profilGetir, type YerlesimIstegi } from "../mantik.ts";
import { basarili, hata, type HesapIleti, type HesapYaptirimi, type Sonuc } from "../tipler.ts";
import { gunlukSay, type GunlukSayac } from "../yonetim/sikayet.ts";
import { dilCoz } from "../yerlesim/ortak.ts";
import {
  benGorunumu,
  bosCosmetic,
  COSMETIC,
  gorunenler,
  herkeseGorunum,
  plakaSusu as kozmetikPlakaSusu,
  iadeUygula,
  istekBul,
  kisaltmaHarcamaEkle,
  istekYaz,
  kusan,
  rozetEkle,
  rozetSil,
  sahipMi,
  satinAlimUygula,
  satinAlinabilir,
  sezonPuanla,
  verilenEkle,
  yerlesimGorunusu,
  type Cosmetic,
  type Rozet,
} from "./cosmetic.ts";
import { denePaketi } from "./dene.ts";
import { DEBDEBE_SEVIYELERI, FIYAT_KADEMELERI, KISALTMA_AYARI, katalogGorunumu, magazaUrunKimligi, seviyeAdi, urun, urunBul, urunPuani } from "./katalog.ts";
import type { LevhaYazimi } from "./levha.ts";
import { AKCE_LEVHA_ORANI } from "./levha.ts";
import { magazaCoz, makbuzDenetle, MAKBUZ_EN_UZUN, type Magaza, type MakbuzDogrulayici } from "./makbuz.ts";
import { sezonGorunumu, sezonIlerle, sezonKaydi } from "./sezon.ts";

/** [PARAMETRE] Oyuncu başına günlük Debdebe armağanı sınırı (TR günü). */
export const ARMAGAN_GUNLUK = 10;
const SAAT_MS = 60 * 60 * 1000;

/** HesapDO → YonetimDO: işlem kimliğinin sahiplenilmesi (bütün hesaplarda tek). */
export interface DebdebeDefterIstegi {
  islem: string;
  magaza: string;
  urun: string;
  hesap: string;
  zaman: number;
  test?: boolean;
}

export interface DebdebeBaglami {
  depo: Depo;
  hesapId: string;
  simdi: number;
  /** `DEBDEBE_ACIK === "1"`. */
  acik: boolean;
  /** Mağaza test satın almaları kabul edilsin mi (`DEBDEBE_TEST_MAKBUZ === "1"`; üretimde kapalı). */
  testMakbuz: boolean;
  dogrulayici: MakbuzDogrulayici;
  defter: (k: DebdebeDefterIstegi) => Promise<Sonuc<unknown>>;
  /** Oyuncunun kendi yerleşimine (profil işaretçisiyle). */
  yerlesime: (i: YerlesimIstegi) => Promise<Sonuc<unknown>>;
  /** Belirli bir yerleşime (iade: armağanı alanın yerleşimi). */
  yerlesimeDogrudan: (yerlesim: string, i: YerlesimIstegi) => Promise<Sonuc<unknown>>;
  hesaba: (hedef: string, i: HesapIleti) => Promise<Sonuc<unknown>>;
  levhaya: (y: LevhaYazimi) => Promise<Sonuc<unknown>>;
  levhaGetir: (beylik: string) => Promise<Sonuc<unknown>>;
  masaCagir?: MasaCagir;
  /** Sohbet susturması (armağana not yazılamaz). */
  susturma?: HesapYaptirimi["susturma"];
  /** Bekleyen mağaza onayı kaldı: HesapDO alarmı bu anda yeniden dener. */
  onayZamanla?: (an: number) => Promise<void>;
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

async function oku(depo: Depo): Promise<Cosmetic> {
  return (await depo.al<Cosmetic>(COSMETIC)) ?? bosCosmetic();
}

async function kaydet(depo: Depo, c: Cosmetic): Promise<void> {
  await depo.koy({ [COSMETIC]: c });
}

/** Kısa, istekNo biçimine uyan kimlik (SHA-256, base64url ilk 40). */
export async function kisaKimlik(metin: string): Promise<string> {
  return `k${b64urlKodla(await crypto.subtle.digest("SHA-256", utf8(metin))).slice(0, 40)}`;
}

async function levhayaBildir(b: DebdebeBaglami, c: Cosmetic, puan: number, hilat?: 1 | -1): Promise<void> {
  if (c.lv !== true || (puan <= 0 && !hilat)) return;
  const p = await profilGetir(b.depo);
  if (!p.ok) return;
  try {
    await b.levhaya({ beylik: p.deger.beylik, hesap: b.hesapId, ad: p.deger.ad, puan, seviye: seviyeAdi(c.p), gorunur: true, ...(hilat ? { hilat } : {}) });
  } catch {
    // en iyi çaba: levha oyun etkisi taşımaz
  }
}

// ---------------------------------------------------------------- mağaza onayı

/** Depo anahtarı: varlığı verilmiş ama mağazada henüz onaylanmamış satın almalar. */
export const DEBDEBE_ONAY = "debdebeOnay";
/** [PARAMETRE] Onay denemeleri arası (ms, üstel; en çok 6 saat) ve vazgeçme süresi (mağaza 3 günde iade eder). */
export const ONAY_ILK_ARA = 5 * 60 * 1000;
export const ONAY_EN_UZUN_ARA = 6 * 60 * 60 * 1000;
export const ONAY_SURE = 4 * 24 * 60 * 60 * 1000;

interface BekleyenOnay {
  /** Mağaza, makbuz, mağaza ürün kimliği, tüketilebilir mi, ilk an, deneme sayısı, sonraki deneme. */
  m: Magaza;
  b: string;
  u: string;
  t: boolean;
  z: number;
  n: number;
  s: number;
}

/**
 * Bekleyen onayları yeniden dener (satın alma, Debdebe ekranı ve HesapDO alarmı çağırır). Onay yinelenebilir; başarılı
 * olan ve süresi geçen kayıt silinir. Varlık bundan önce yazılmıştır: hata oyuncuya yansımaz.
 */
export async function onaylariIsle(b: DebdebeBaglami): Promise<void> {
  const onayla = b.dogrulayici.onayla;
  const liste = await b.depo.al<BekleyenOnay[]>(DEBDEBE_ONAY);
  if (!liste?.length || !onayla) return;
  const biten = new Set<string>();
  const denenen = new Set<string>();
  for (const x of liste) {
    if (b.simdi - x.z > ONAY_SURE) {
      biten.add(x.b);
      continue;
    }
    if (x.s > b.simdi) continue;
    denenen.add(x.b);
    try {
      await onayla.call(b.dogrulayici, x.m, x.b, x.u, x.t);
      biten.add(x.b);
    } catch {
      // sonraki denemeye kalır
    }
  }
  // Ağ beklerken başka satın alma eklenmiş olabilir: yeniden oku.
  const kalan = ((await b.depo.al<BekleyenOnay[]>(DEBDEBE_ONAY)) ?? []).filter((x) => !biten.has(x.b));
  for (const x of kalan) if (denenen.has(x.b)) {
    x.n++;
    x.s = b.simdi + Math.min(ONAY_EN_UZUN_ARA, ONAY_ILK_ARA * 2 ** Math.min(10, x.n - 1));
  }
  if (kalan.length === 0) await b.depo.sil([DEBDEBE_ONAY]);
  else {
    await b.depo.koy({ [DEBDEBE_ONAY]: kalan });
    await b.onayZamanla?.(Math.min(...kalan.map((x) => x.s)));
  }
}

function gunlukKalan(ag: GunlukSayac | undefined, simdi: number): number {
  const s = gunlukSay(ag, simdi, ARMAGAN_GUNLUK);
  return s.izin ? ARMAGAN_GUNLUK - s.durum.n + 1 : 0;
}

// ---------------------------------------------------------------- okuma

export async function debdebeOku(b: DebdebeBaglami): Promise<Sonuc<unknown>> {
  await onaylariIsle(b);
  const c = await oku(b.depo);
  const sz = sezonKaydi(c.sz, b.simdi);
  return basarili({
    acik: b.acik,
    katalog: katalogGorunumu(b.acik),
    fiyatKademeleri: FIYAT_KADEMELERI,
    seviyeler: DEBDEBE_SEVIYELERI.map((s) => s.ad),
    ben: benGorunumu(c, b.simdi),
    sezon: sezonGorunumu(sz, b.simdi, (u) => sahipMi(c, u, b.simdi), !urun("sezon_ucretli").gizli),
    armagan: { gunlukTavan: ARMAGAN_GUNLUK, bugunKalan: gunlukKalan(c.ag, b.simdi) },
    paraliKutu: false,
  });
}

export async function deneOku(b: DebdebeBaglami, urunHam: unknown, dil: unknown): Promise<Sonuc<unknown>> {
  const id = urunBul(urunHam);
  if (!id) return hata("urun_gecersiz");
  const p = await profilGetir(b.depo);
  if (!p.ok) return p;
  const c = await oku(b.depo);
  return basarili(denePaketi(id, p.deger.ad, gorunenler(c, b.simdi), dilCoz(dil)));
}

export async function sezonOku(b: DebdebeBaglami): Promise<Sonuc<unknown>> {
  const c = await oku(b.depo);
  return basarili(sezonGorunumu(sezonKaydi(c.sz, b.simdi), b.simdi, (u) => sahipMi(c, u, b.simdi), !urun("sezon_ucretli").gizli));
}

export async function levhaGoster(b: DebdebeBaglami): Promise<Sonuc<unknown>> {
  const p = await profilGetir(b.depo);
  if (!p.ok) return p;
  const r = await b.levhaGetir(p.deger.beylik);
  if (!r.ok) return r;
  const c = await oku(b.depo);
  return basarili({ ...(r.deger as Record<string, unknown>), benGorunur: c.lv === true });
}

/** Başka bir oyuncunun Debdebe görünüşü (yerel kimlikle; yalnız aynı yerleşimin sakini). */
export async function kisiGorunumu(b: DebdebeBaglami, kisi: unknown): Promise<Sonuc<unknown>> {
  if (typeof kisi !== "string" || !/^o[1-9][0-9]{0,8}$/.test(kisi)) return hata("kisi_yok");
  const r = await b.yerlesime({ islem: "sakinHesabi", hesapId: b.hesapId, hedef: kisi });
  if (!r.ok) return r;
  const hesap = (r.deger as { hesap: string }).hesap;
  if (hesap === b.hesapId) return basarili(herkeseGorunum(await oku(b.depo), b.simdi));
  return b.hesaba(hesap, { islem: "debdebeGorunum", hesapId: hesap });
}

// ---------------------------------------------------------------- satın alma

export async function satinAl(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  if (!b.acik) return hata("debdebe_kapali");
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  const g = govde as Record<string, unknown>;
  const id = urunBul(g.urun);
  if (!id) return hata("urun_gecersiz");
  const magaza = magazaCoz(g.magaza);
  if (!magaza) return hata("magaza_gecersiz");
  if (typeof g.makbuz !== "string" || g.makbuz.length === 0 || g.makbuz.length > MAKBUZ_EN_UZUN) return hata("makbuz_gecersiz");
  await onaylariIsle(b);
  let c = await oku(b.depo);
  const onceki = istekBul(c, no.deger);
  if (onceki) return basarili(onceki);
  const uygun = satinAlinabilir(c, id, b.simdi);
  if (!uygun.ok) return uygun;
  const profil = await profilGetir(b.depo);
  if (!profil.ok) return profil;
  const beklenen = magazaUrunKimligi(id);
  const v = await b.dogrulayici.dogrula(magaza, g.makbuz, beklenen);
  if (!v.ok) return v;
  const d = makbuzDenetle(v.deger, magaza, beklenen, b.testMakbuz);
  if (!d.ok) return d;
  const islem = `${magaza}:${d.deger.islemKimligi}`;
  const sahip = await b.defter({ islem, magaza, urun: id, hesap: b.hesapId, zaman: b.simdi, ...(d.deger.test ? { test: true } : {}) });
  if (!sahip.ok) return sahip;

  // Yalnız depolama: yeniden oku, uygula, yaz.
  c = await oku(b.depo);
  const yarisan = istekBul(c, no.deger);
  if (yarisan) return basarili(yarisan);
  const r = satinAlimUygula(c, id, { ...d.deger, islemKimligi: islem }, b.simdi);
  if (!r.ok) return r;
  const yanit = { urun: id, islem, verilen: r.deger.verilen, tekrar: r.deger.tekrar, ben: benGorunumu(c, b.simdi) };
  istekYaz(c, no.deger, yanit);
  if (r.deger.tekrar || !b.dogrulayici.onayla) await kaydet(b.depo, c);
  else {
    // Varlık ve onay borcu birlikte yazılır: süreç arada düşse bile onay unutulmaz (onaylanmayan satın alma iade olur).
    const bekleyen = (await b.depo.al<BekleyenOnay[]>(DEBDEBE_ONAY)) ?? [];
    bekleyen.push({ m: magaza, b: g.makbuz, u: beklenen, t: urun(id).tur === "armagan" || urun(id).tur === "kisaltma", z: b.simdi, n: 0, s: b.simdi });
    await b.depo.koy({ [COSMETIC]: c, [DEBDEBE_ONAY]: bekleyen });
  }
  if (!r.deger.tekrar) {
    await levhayaBildir(b, c, urunPuani(id));
    await onaylariIsle(b);
    await gorunusEsitle(b);
  }
  return basarili(yanit);
}

// ---------------------------------------------------------------- kuşanma ve levha tercihi

export async function kusanUc(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  const g = govde as Record<string, unknown>;
  const c = await oku(b.depo);
  const onceki = istekBul(c, no.deger);
  if (onceki) return basarili(onceki);
  const r = kusan(c, g.yuva, g.urun, g.sira, b.simdi);
  if (!r.ok) return r;
  const yanit = { kusanilan: gorunenler(c, b.simdi) };
  istekYaz(c, no.deger, yanit);
  await kaydet(b.depo, c);
  await gorunusEsitle(b);
  return basarili(yanit);
}

export async function levhaGorunurUc(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  const g = govde as Record<string, unknown>;
  if (typeof g.gorunur !== "boolean") return hata("gecersiz_istek");
  const c = await oku(b.depo);
  const onceki = istekBul(c, no.deger);
  if (onceki) return basarili(onceki);
  const profil = await profilGetir(b.depo);
  if (!profil.ok) return profil;
  c.lv = g.gorunur;
  const yanit = { levhaGorunur: c.lv };
  istekYaz(c, no.deger, yanit);
  await kaydet(b.depo, c);
  try {
    await b.levhaya({ beylik: profil.deger.beylik, hesap: b.hesapId, ad: profil.deger.ad, puan: 0, seviye: seviyeAdi(c.p), gorunur: c.lv });
  } catch {
    // en iyi çaba
  }
  return basarili(yanit);
}

// ---------------------------------------------------------------- Debdebe armağanı

/** Armağan notu: tek satır, kısa, sohbet süzgecinden geçer. Boşsa not yoktur. */
function notCoz(ham: unknown): Sonuc<string> {
  if (ham === undefined || ham === null || ham === "") return basarili("");
  if (typeof ham !== "string" || ham.length > 400) return hata("gecersiz_istek");
  const m = tekSatir(ham).trim();
  if (Array.from(m).length > ARMAGAN_NOTU_EN_COK) return hata("gecersiz_istek");
  return basarili(m ? sohbetMaskele(m) : "");
}

/**
 * POST /v1/debdebe/armagan {urun, hedef, masa?, han?, not?, istekNo}. Büyüklük, süs ve süre katalogdan gelir. Masada
 * verilirse masaya, ölçeği 3 ve üstüyse o hanın bütün masalarına duyurulur (engelli olan görmez; MasaDO süzer).
 */
export async function armaganVer(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  if (!b.acik) return hata("debdebe_kapali");
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  const g = govde as Record<string, unknown>;
  const id = urunBul(g.urun);
  if (!id || urun(id).tur !== "armagan") return hata("urun_gecersiz");
  if (typeof g.hedef !== "string" || g.hedef.length === 0 || g.hedef.length > 128) return hata("kisi_yok");
  const hedef = g.hedef;
  if (ayniHesap(b.hesapId, hedef)) return hata("kendi_hedef");
  const not = notCoz(g.not);
  if (!not.ok) return not;
  let c = await oku(b.depo);
  const onceki = istekBul(c, no.deger);
  if (onceki) return basarili(onceki);
  if ((c.st[id] ?? 0) < 1) return hata("stok_yok");
  if (!gunlukSay(c.ag, b.simdi, ARMAGAN_GUNLUK).izin) return hata("armagan_siniri");
  if (not.deger && b.susturma && surer(b.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: b.susturma.bitis };
  const profil = await profilGetir(b.depo);
  if (!profil.ok) return profil;
  const y = yerlesimBul(profil.deger.yerlesim);
  if (!y) return hata("yerlesim_gecersiz");
  const han = hanNoCoz(g.han);
  if (han === undefined) return hata("han_gecersiz");
  let masa: string | undefined;
  let masaNo: number | undefined;
  /** Gizli oda: büyük armağan da odanın içinde kalır. */
  let gizli = false;
  if (g.masa !== undefined) {
    masaNo = odaNoCoz(g.masa, masaSayisi(y.tur));
    if (masaNo === undefined || !b.masaCagir) return hata("masa_gecersiz");
    masa = hanMasaAdi(y.id, HAN_DUZENI[y.tur].tur, han, masaNo);
    const k = await b.masaCagir(masa, { islem: "ikramKontrol", masa, hesap: b.hesapId, hedef });
    if (!k.ok) return k;
    gizli = (k.deger as { gizli?: boolean } | undefined)?.gizli === true;
  }
  const u = urun(id);
  const gosteri = u.gosteri ?? { olcek: 1 as const };
  const rozetId = `${b.hesapId}:${no.deger}`;
  const t = await b.yerlesime({
    islem: "armaganTeveccuh",
    hesapId: b.hesapId,
    govde: {
      hedef, tutar: u.teveccuh ?? 0, urun: id, istekNo: no.deger, an: b.simdi, kimlik: await kisaKimlik(`armagan:${rozetId}`),
      ...(not.deger ? { not: not.deger } : {}),
      ...(gosteri.sus && gosteri.saat ? { sus: { tur: gosteri.sus, sure: gosteri.saat * SAAT_MS } } : {}),
      ...(gosteri.olcek === 4 ? { tellal: true } : {}),
    },
  });
  if (!t.ok) return t;
  const v = t.deger as { alanHesap: string; teveccuh: number; armagan: string; alan: { id: string; ad: string }; veren: { id: string; ad: string }; sus?: Record<string, unknown> };
  const rozet: Rozet = { id: rozetId, u: id, v: profil.deger.ad, z: b.simdi };
  const rz = await b.hesaba(v.alanHesap, { islem: "debdebeRozet", hesapId: v.alanHesap, rozet });
  if (!rz.ok) return rz;

  c = await oku(b.depo);
  const yarisan = istekBul(c, no.deger);
  if (yarisan) return basarili(yarisan);
  c.st[id] = (c.st[id] ?? 0) - 1;
  const stok = c.st[id]!;
  if (stok === 0) delete c.st[id];
  c.ag = gunlukSay(c.ag, b.simdi, Number.MAX_SAFE_INTEGER).durum;
  verilenEkle(c, { id: rozet.id, u: id, h: v.alanHesap, y: profil.deger.yerlesim, t: v.teveccuh, z: b.simdi, n: v.armagan });
  const anons: MasaAnonsu = {
    tur: "debdebe", kim: b.hesapId, hedef: v.alanHesap, oge: id, zaman: b.simdi,
    olcek: gosteri.olcek, ...(masaNo ? { masa: masaNo } : {}), ...(not.deger ? { not: not.deger } : {}),
    veren: v.veren, alan: v.alan, ...(v.sus ? { sus: v.sus } : {}),
  };
  const yanit = { urun: id, hedef: v.alanHesap, armagan: v.armagan, teveccuh: v.teveccuh, stok: Math.max(0, stok), gunluk: { tavan: ARMAGAN_GUNLUK, kalan: gunlukKalan(c.ag, b.simdi) }, anons };
  istekYaz(c, no.deger, yanit);
  await kaydet(b.depo, c);
  await gorunusEsitle(b);
  if (gosteri.olcek === 4) await levhayaBildir(b, c, 0, 1);
  if (b.masaCagir) {
    // Ölçek 3+: hanın salonu ve bütün masaları; masasız verilen büyük armağan yerleşimin ilk hanında duyulur.
    const masalar = gosteri.olcek >= 3 && !gizli
      ? [...Array.from({ length: masaSayisi(y.tur) }, (_, i) => i + 1), SALON_NO].map((no) => hanMasaAdi(y.id, HAN_DUZENI[y.tur].tur, masa ? han : 1, no))
      : masa ? [masa] : [];
    await Promise.all(masalar.map((ad) => b.masaCagir!(ad, { islem: "anons", masa: ad, anons }).catch(() => undefined))); // en iyi çaba
  }
  return basarili(yanit);
}

// ---------------------------------------------------------------- yerleşimdeki görünüş

/** Depo anahtarı: yerleşime en son yazılan görünüşün imzası. */
const DEBDEBE_GORUNUS = "debdebeGorunus";

/** Kuşanılmış görünüşü ve cömert el kademesini yerleşime yazdırır (değişmediyse çağrı yok; en iyi çaba). */
export async function gorunusEsitle(b: DebdebeBaglami): Promise<void> {
  try {
    const p = await profilGetir(b.depo);
    if (!p.ok) return;
    const gorunus = yerlesimGorunusu(await oku(b.depo), b.simdi);
    const imza = `${p.deger.yerlesim}|${JSON.stringify(gorunus)}`;
    const onceki = await b.depo.al<string>(DEBDEBE_GORUNUS);
    if (onceki === imza || (onceki === undefined && Object.keys(gorunus).length === 0)) return;
    const r = await b.yerlesime({ islem: "gorunus", hesapId: b.hesapId, gorunus });
    if (r.ok) await b.depo.koy({ [DEBDEBE_GORUNUS]: imza });
  } catch {
    // en iyi çaba: sonraki girişte yeniden denenir
  }
}

/** İade, alan göç ettiyse: güncel yerleşiminde teveccüh, vitrin ve süs geri alınır (alanın HesapDO'sunda çalışır). */
export async function armaganGeriYerel(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  return b.yerlesime({ islem: "armaganGeri", hesapId: b.hesapId, govde });
}

// ---------------------------------------------------------------- süre kısaltma (beceri v2 §3)

/**
 * POST /v1/beceri/hizlandir {kaynak: "debdebe", urun, istekNo}: stoktan bir kısaltma harcanır; kısaltma miktarı
 * istemciden değil katalogdan gelir. Yalnız öğrenme süresi kısalır; puan ve ön koşul hiçbir yolla atlanmaz.
 */
export async function hizlandir(b: DebdebeBaglami, govde: unknown): Promise<Sonuc<unknown>> {
  if (!b.acik) return hata("debdebe_kapali");
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  const g = govde as Record<string, unknown>;
  const id = urunBul(g.urun);
  if (!id || urun(id).tur !== "kisaltma") return hata("urun_gecersiz");
  let c = await oku(b.depo);
  const onceki = istekBul(c, no.deger);
  if (onceki) return basarili(onceki);
  if ((c.st[id] ?? 0) < 1) return hata("stok_yok");
  const u = urun(id);
  const kisaltma = { ...(u.kisaltmaDk ? { dk: u.kisaltmaDk } : {}), ...(u.kisaltmaOran ? { oran: u.kisaltmaOran } : {}), tavan: KISALTMA_AYARI.ogrenmeBasina };
  const r = await b.yerlesime({ islem: "beceriHizlandir", hesapId: b.hesapId, govde: { kaynak: "debdebe", kisaltma, istekNo: no.deger } });
  if (!r.ok) return r;
  c = await oku(b.depo);
  const yarisan = istekBul(c, no.deger);
  if (yarisan) return basarili(yarisan);
  if ((c.st[id] ?? 0) < 1) return hata("stok_yok"); // arada iade düştüyse (yerleşim yanıtı istekNo'yla saklı kalır)
  c.st[id] = (c.st[id] ?? 0) - 1;
  const stok = c.st[id]!;
  if (stok === 0) delete c.st[id];
  // Tüketim izi: iade gelirse bu süre geri eklenir (iadeIsle).
  const ms = Math.max(0, Math.floor(Number((r.deger as { kisaltmaMs?: unknown }).kisaltmaMs) || 0));
  kisaltmaHarcamaEkle(c, { i: no.deger, u: id, ms, z: b.simdi });
  const yanit = { ...(r.deger as Record<string, unknown>), urun: id, stok: Math.max(0, stok) };
  istekYaz(c, no.deger, yanit);
  await kaydet(b.depo, c);
  return basarili(yanit);
}

// ---------------------------------------------------------------- iç iletiler

/** Başka bir HesapDO'dan: alınan armağan rozeti (tekrar güvenli). */
export async function rozetAl(depo: Depo, ham: unknown): Promise<Sonuc<unknown>> {
  if (!nesneMi(ham) || typeof ham.id !== "string" || typeof ham.v !== "string" || typeof ham.z !== "number" || !urunBul(ham.u)) return hata("gecersiz_istek");
  const c = await oku(depo);
  const yeni = rozetEkle(c, { id: ham.id.slice(0, 160), u: urunBul(ham.u)!, v: ham.v.slice(0, 64), z: ham.z });
  if (yeni) await kaydet(depo, c);
  return basarili({ yeni });
}

export async function rozetKaldir(depo: Depo, id: unknown): Promise<Sonuc<unknown>> {
  if (typeof id !== "string") return hata("gecersiz_istek");
  const c = await oku(depo);
  const silindi = rozetSil(c, id);
  if (silindi) await kaydet(depo, c);
  return basarili({ silindi });
}

/** Masa isim plakasında kullanılacak kozmetik çerçeve; yalnız sunucunun okuduğu sahiplikten gelir. */
export async function plakaCerçevesi(depo: Depo, simdi: number): Promise<string | undefined> {
  return kozmetikPlakaSusu(await oku(depo), simdi)?.cerceve;
}

/** H11: masadaki Debdebe yüzeyleri (çerçeve, sohbet balonu, masa süsü); yalnız sahiplikten, yalnız görünüş. */
export async function plakaSusleri(depo: Depo, simdi: number): Promise<{ cerceve?: string; balon?: string; masaSusu?: string }> {
  const s = kozmetikPlakaSusu(await oku(depo), simdi);
  return { ...(s?.cerceve ? { cerceve: s.cerceve } : {}), ...(s?.balon ? { balon: s.balon } : {}), ...(s?.masaSusu ? { masaSusu: s.masaSusu } : {}) };
}

export async function gorunumVer(depo: Depo, simdi: number): Promise<Sonuc<unknown>> {
  return basarili(herkeseGorunum(await depo.al<Cosmetic>(COSMETIC), simdi));
}

/**
 * YonetimDO'dan (Y3 Debdebe iadesi ya da mağaza iade bildirimi): varlık geri alınır. Verilmiş armağanın stoğu
 * kalmadıysa son verilen armağanın teveccühü alanın yerleşiminde geri alınır ve rozeti silinir. Dış çağrılar
 * başarılı olmadan kayıt yazılmaz (aynı iade yeniden gönderilince tamamlanır).
 */
export async function iadeIsle(b: DebdebeBaglami, islem: unknown): Promise<Sonuc<unknown>> {
  if (typeof islem !== "string" || islem.length > 200) return hata("gecersiz_istek");
  const deneme = await oku(b.depo);
  const on = iadeUygula(deneme, islem, b.simdi);
  if (!on.ok) return on;
  const kh = on.deger.kisaltma;
  if (kh && kh.ms > 0) {
    // Tüketilmiş kısaltma iadesi: süre geri eklenir (sürüyorsa öğrenmeye, yoksa sonraki öğrenmeye; yerleşimde
    // istekNo'lu, tekrar güvenli). Karakter öldüyse ya da profil yoksa geri alınacak öğrenme yoktur.
    const geri = await b.yerlesime({ islem: "beceriKisaltmaGeri", hesapId: b.hesapId, govde: { ms: kh.ms, istekNo: await kisaKimlik(`kgeri:${b.hesapId}:${kh.i}`) } });
    if (!geri.ok && geri.hata !== "olu" && geri.hata !== "sakin_yok" && geri.hata !== "profil_yok") return geri;
  }
  const a = on.deger.armagan;
  if (a) {
    const geriGovde = { tutar: a.t, istekNo: await kisaKimlik(`geri:${a.id}`), kimlik: await kisaKimlik(`armagan:${a.id}`), yer: a.y, ...(a.n ? { armagan: a.n } : {}) };
    let geri = await b.yerlesimeDogrudan(a.y, { islem: "armaganGeri", hesapId: a.h, govde: geriGovde });
    if (!geri.ok && geri.hata === "sakin_yok") geri = await b.hesaba(a.h, { islem: "debdebeArmaganGeri", hesapId: a.h, govde: geriGovde });
    if (!geri.ok && geri.hata !== "olu" && geri.hata !== "sakin_yok" && geri.hata !== "profil_yok" && geri.hata !== "hesap_yok") return geri;
    const rz = await b.hesaba(a.h, { islem: "debdebeRozetSil", hesapId: a.h, id: a.id });
    if (!rz.ok && rz.hata !== "hesap_yok") return rz;
  }
  const c = await oku(b.depo);
  const r = iadeUygula(c, islem, b.simdi, a?.id ?? kh?.i);
  if (!r.ok) return r;
  if (!r.deger.tekrar) {
    await kaydet(b.depo, c);
    if (a && urun(a.u).gosteri?.olcek === 4) await levhayaBildir(b, c, 0, -1);
    await gorunusEsitle(b);
  }
  return basarili({ ...r.deger, ben: benGorunumu(c, b.simdi) });
}

/** Başarılı oyun yazmasından sonra sezon puanı (oynayarak ilerleme). Yalnız kozmetik ödül verir. */
export async function sezonaYaz(depo: Depo, simdi: number, kaynak: string, govde: unknown): Promise<void> {
  const no = istekNoCoz(govde);
  if (!no.ok) return;
  const c = await oku(depo);
  const r = sezonPuanla(c, simdi, (sz) => sezonIlerle(sz, kaynak, `${kaynak}:${no.deger}`, simdi));
  if (r.eklenen > 0 || r.verilen.length > 0) await kaydet(depo, c);
}

/** Akçeyle ikram (oyun içi cömertlik) de levhada anılır. */
export async function ikramLevhaya(b: DebdebeBaglami, akce: number): Promise<void> {
  if (!(akce > 0)) return;
  const c = await oku(b.depo);
  await levhayaBildir(b, c, akce * AKCE_LEVHA_ORANI);
}
