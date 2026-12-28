// HesapDO tarafı han işlemleri: han listesi, masa bileti (WebSocket yükseltmesi öncesi), butonlu eylem, ikram,
// yaptırım değişikliğinin masaya bildirilmesi. Profil ve yaptırım HesapDO'dadır; masa durumu MasaDO'dadır.
// HesapDO bunları yalnız çağırır; hız sınırı ve uzaklaştırma engeli HesapDO'da bu çağrılardan önce uygulanır.

import { ayniHesap } from "../takma.ts";
import type { Depo } from "../depo.ts";
import { yerlesimBul } from "../dunya-veri.ts";
import { istekNoCoz, profilGetir } from "../mantik.ts";
import { basarili, hata, type HesapYaptirimi, type Sonuc } from "../tipler.ts";
import { dilCoz } from "../yerlesim/ortak.ts";
import { gunlukSay, type GunlukSayac } from "../yonetim/sikayet.ts";
import { eylemGirdisiCoz } from "./eylem.ts";
import { IKRAM_GUNLUK, IKRAM_MENUSU, ikramGirdisiCoz } from "./ikram.ts";
import { masaPayi } from "./masa-ucreti.ts";
import { ZIYAFET_GUNLUK, ziyafetGirdisiCoz } from "./ziyafet.ts";
import { PANO_GUNLUK, panoGirdisiCoz } from "./pano.ts";
import { HAN_DUZENI, HAN_EYLEM_GUNLUK, HAN_TURU_ADLARI, CAGRI_GUNLUK, DAVET_EN_COK, KOLTUK_SAYISI, KUR_GUNLUK, SALON_DINLEYICI_EN_COK, SALON_KOLTUK, SALON_NO, hanMasaAdi, masaNoCoz, masaSayisi, masaSirala, odaNoCoz } from "./kurallar.ts";
import { hanNoCoz } from "../mulk/tapu.ts";
import { isletmeKimligi } from "../mulk/kurallar.ts";
import type { DolulukBildirimi } from "./doluluk.ts";
import type { HanKarti, HanOzeti, HanTuru, MasaAnonsu, SesAlt, MasaBileti, MasaIcOzeti, MasaIleti, MasaOlayi, MasaOzeti, OzelMasa } from "./tipler.ts";
import type { IkramOdeyici } from "./yerlesim-kopru.ts";

// HesapDO depo anahtarları (yalnız "han:" önekli; başka anahtara dokunulmaz)
export const SON_MASA = "han:sonMasa";
export const EYLEM_SAYAC = "han:eylemSayac";
export const IKRAM_SAYAC = "han:ikramSayac";
export const EYLEM_ISTEK = "han:eylem:"; // + istekNo → Sonuc
export const IKRAM_ISTEK = "han:ikram:"; // + istekNo → Sonuc
export const ZIYAFET_SAYAC = "han:ziyafetSayac";
export const PANO_SAYAC = "han:panoSayac";
export const PANO_ISTEK = "han:pano:"; // + istekNo → Sonuc
export const ZIYAFET_ISTEK = "han:ziyafet:"; // + istekNo → Sonuc
export const KUR_SAYAC = "han:kurSayac";
export const CAGRI_SAYAC = "han:cagriSayac";
export const KUR_ISTEK = "han:kur:"; // + istekNo → Sonuc
export const KUR_BEKLE = "han:kurBekle:"; // + yerleşim:han → yanıtı kesinleşmemiş kuruluş
export const YER_SAYAC = "han:yerSayac";
/** [PARAMETRE] Yarıda kalan kuruluşun sürdürülebildiği süre (yerleşimdeki masa kaydından kısa: iki gün). */
export const KUR_BEKLE_MS = 24 * 60 * 60 * 1000;
/** H5: yerleşime henüz teslim edilemeyen masa olayları (giden kutusu; sonraki eylemde yeniden denenir). */
export const OLAY_KUYRUK = "han:olayKuyruk";
/** [PARAMETRE] Giden kutusunda en çok bekleyen olay (dolarsa en eskisi düşer; etki kaybolur, eylem bozulmaz). */
export const OLAY_KUYRUK_EN_COK = 20;

export type MasaCagir = (ad: string, ileti: MasaIleti) => Promise<Sonuc<unknown>>;

export interface HanHesapBaglami {
  depo: Depo;
  hesapId: string;
  simdi: number;
  yaptirim: HesapYaptirimi | undefined;
  masaCagir: MasaCagir;
  ikramOde: IkramOdeyici;
  /** Yerleşimdeki iki yönlü engel listesi (hesap kimlikleri). Yoksa liste boş sayılır (birim testleri). */
  engelSor?: EngelListeleyici;
  /** Debdebe çerçevesi (oyun etkisi yok); yoksa sade plaka. */
  plakaCerçevesi?: () => Promise<string | undefined>;
  /** H11: Debdebe masa yüzeyleri (çerçeve, balon, masa süsü); verilirse çerçeve de buradan gelir. */
  plakaSusleri?: () => Promise<{ cerceve?: string; balon?: string; masaSusu?: string }>;
  /** H1: yerleşimdeki dostlar ve hane üyeleri (hesap kimlikleri; tek iç çağrı). Yoksa tanıdık sayısı 0. */
  tanidikSor?: TanidikListeleyici;
  /** Düello şartları (yaş, yedi gün, hane, kendi takati): meydan okuma masaya gitmeden sorulur. Yoksa kabulde bakılır. */
  duelloSor?: (yerlesim: string, hedef: string) => Promise<Sonuc<unknown>>;
  /** H3: hesabın oluşturulma anı (HesapDO kaydından; istemci veremez). */
  hesapOlusturma?: () => Promise<number | undefined>;
  /** H7: ziyafet ödemesi ve etkisi (YerlesimDO `hanZiyafet`). Yoksa ziyafet `gecersiz_istek`. */
  ziyafetOde?: ZiyafetOdeyici;
  /** Özel masa ücreti (YerlesimDO `hanMasaUcreti`). Yoksa masa ücretsiz kurulur (birim testleri). */
  masaUcretiOde?: (yerlesim: string, govde: { kurNo: string; han: number; gorulen: number; cagrilan: number; istekNo: string }) => Promise<Sonuc<{ fiyat: number; pay: number; para: number }>>;
  /** H5: masa olayını yerleşime iletir (tekrar güvenli; anahtar masa adı + olay no). Yoksa etki yok. */
  hanOlayiGonder?: HanOlayiGonderici;
  /** 4.9: yerleşimin açık hanları (YerlesimDO `hanlar`). Yoksa yalnız 1. han vardır (2.+ han `han_yok`). */
  hanlarSor?: HanListeleyici;
  /** 4.9: seçili hanın canlı okunan masa doluluğunu yerleşim kaydına yazar (en iyi çaba; tek çağrı). */
  dolulukYaz?: (yerlesim: string, kayitlar: DolulukBildirimi[]) => Promise<Sonuc<unknown>>;
}

/** HesapDO → YerlesimDO "engeller" çağrısı (H4: müdavim rozeti de döner; 4.9: rozet seçili hanın). */
export type EngelListeleyici = (yerlesim: string, han?: number) => Promise<Sonuc<{ engeller: string[]; mudavim?: boolean; ozan?: boolean; kisi?: string; nam?: number; hanci?: boolean }>>;
/** HesapDO → YerlesimDO "hanlar" çağrısı (4.9). */
export type HanListeleyici = (yerlesim: string) => Promise<Sonuc<{ hanlar: HanKarti[] }>>;
/** HesapDO → YerlesimDO "hanTanidiklar" çağrısı. */
export type TanidikListeleyici = (yerlesim: string) => Promise<Sonuc<{ hesaplar: string[] }>>;

/** HesapDO → YerlesimDO "hanOlayi" iletisinin gövdesi. */
export interface HanOlayiGovdesi {
  /** Tekrar anahtarı: masa adı + "#" + olay no. */
  anahtar: string;
  olay: MasaOlayi;
}
export interface HanOlayiBekleyen extends HanOlayiGovdesi {
  yerlesim: string;
}
export type ZiyafetOdeyici = (yerlesim: string, govde: { masa: string; masaNo: number; oturanlar: string[]; istekNo: string; han?: number }) => Promise<Sonuc<{ bedel: number; para: number; nam: number }>>;
export type HanOlayiGonderici = (yerlesim: string, govde: HanOlayiGovdesi) => Promise<Sonuc<unknown>>;

interface HanYeri {
  yerlesim: string;
  yerlesimAdi: string;
  tur: HanTuru;
  masa: number;
  /** 4.9: seçili han numarası (1 = bugünkü han). */
  han: number;
  /** Yerleşimden gelen han kartları (yalnız sorulduysa). */
  kartlar?: HanKarti[];
}

/**
 * Oyuncunun yerleşimi ve seçili han (4.9). Han verilmezse 1. han (eski istemci; ek iç çağrı yok). 2. ve sonraki
 * hanlar yalnız yerleşimde açıksa (sahipli) geçerlidir: sahipsiz arsanın masası yoktur. `kartlar`: listeyi de iste.
 */
async function hanYeri(b: Pick<HanHesapBaglami, "depo" | "hanlarSor">, hamHan?: unknown, kartlar = false): Promise<Sonuc<HanYeri>> {
  const han = hanNoCoz(hamHan);
  if (han === undefined) return hata("han_gecersiz");
  const profil = await profilGetir(b.depo);
  if (!profil.ok) return profil;
  const y = yerlesimBul(profil.deger.yerlesim);
  if (!y) return hata("yerlesim_gecersiz");
  const yer: HanYeri = { yerlesim: y.id, yerlesimAdi: y.ad, tur: HAN_DUZENI[y.tur].tur, masa: masaSayisi(y.tur), han };
  if (han === 1 && !kartlar) return basarili(yer);
  if (!b.hanlarSor) return han === 1 ? basarili(yer) : hata("han_yok");
  let r: Sonuc<{ hanlar: HanKarti[] }>;
  try {
    r = await b.hanlarSor(y.id);
  } catch (e) {
    // 1. han liste olmadan da çalışır; diğer hanın varlığı doğrulanamazsa reddedilir.
    if (han === 1) return basarili(yer);
    throw e;
  }
  if (!r.ok) return han === 1 ? basarili(yer) : r;
  const l = Array.isArray(r.deger.hanlar) ? r.deger.hanlar : [];
  if (!l.some((x) => x.no === han)) return hata("han_yok");
  return basarili({ ...yer, kartlar: l });
}

/** Seçili hanın masa adı. */
function masaAdiYer(yer: HanYeri, no: number): string {
  return hanMasaAdi(yer.yerlesim, yer.tur, yer.han, no);
}

/**
 * GET /v1/han?dil=&han= : oyuncunun yerleşimindeki seçili han (yoksa 1. han), masaların doluluğu ve yerleşimin bütün
 * açık hanlarının kartları (4.9: sahip, seviye, fiyat çarpanı, oda doluluğu, masa/oturan sayısı, müdavim rozetim).
 */
export async function hanListesi(b: HanHesapBaglami, dil: unknown, hamHan?: unknown): Promise<Sonuc<HanOzeti>> {
  const yer = await hanYeri(b, hamHan, true);
  if (!yer.ok) return yer;
  const { yerlesim, tur, han } = yer.deger;
  const nolar = Array.from({ length: yer.deger.masa }, (_, i) => i + 1);
  const kartlar = yer.deger.kartlar ?? [{ no: 1, isletme: isletmeKimligi(yerlesim, "han", 1), sahip: "npc", ad: "", seviye: 0, fc: 100, acik: true, oda: null, mudavim: null } satisfies HanKarti];
  // Alt istek bütçesi: yalnız SEÇİLİ hanın masaları canlı sorulur (en çok 8); diğer hanların masa özeti yerleşimin
  // doluluk kaydından gelir (MasaDO bildirir). Canlı okunan değer kayda geri yazılır (bildirim kaybını düzeltir).
  const [ozetler, tanidiklar] = await Promise.all([
    Promise.all(nolar.map((no) => { const ad = hanMasaAdi(yerlesim, tur, han, no); return b.masaCagir(ad, { islem: "ozet", masa: ad, no }); })),
    tanidikKumesi(b, yerlesim),
  ]);
  const masalar: MasaOzeti[] = [];
  const canli: DolulukBildirimi[] = [];
  let acik = 0;
  let oturan = 0;
  for (const o of ozetler) {
    if (!o.ok) return o;
    // Oturan kimlikleri yalnız sayıma girer; istemciye giden özette yoktur.
    const { oturanlar, ...ozet } = o.deger as MasaIcOzeti;
    oturan += ozet.oturan;
    const masaAcik = ozet.ayar?.acik !== false;
    if (masaAcik) acik++;
    canli.push({ han, masa: ozet.no, oturan: ozet.oturan, acik: masaAcik, z: b.simdi });
    const tanidik = (oturanlar ?? []).filter((h) => h !== b.hesapId && tanidiklar.has(h)).length;
    // Davet listesi yalnız masadakilerindir; isteyene yalnız kendisinin davetli olduğu söylenir.
    const { davet, ...ayar } = ozet.ayar;
    masalar.push({ ...ozet, ayar, tanidik, ...(davet?.includes(b.hesapId) ? { davetli: true as const } : {}) });
  }
  const hanlar: HanKarti[] = kartlar.map((k) => (k.no === han ? { ...k, masa: { sayi: nolar.length, acik, oturan, ...(k.masa?.salon ? { salon: k.masa.salon } : {}) } } : { ...k, masa: k.masa ?? { sayi: nolar.length, acik: nolar.length, oturan: 0 } }));
  if (b.dolulukYaz) {
    try {
      await b.dolulukYaz(yerlesim, canli);
    } catch {
      // en iyi çaba: liste bozulmaz
    }
  }
  return basarili({
    yerlesim: { id: yerlesim, ad: yer.deger.yerlesimAdi },
    han: { tur, ad: HAN_TURU_ADLARI[tur][dilCoz(dil)], no: han, isletme: isletmeKimligi(yerlesim, "han", han) },
    koltuk: KOLTUK_SAYISI,
    // Salondaki kişi sayısı doluluk kaydındandır (ek iç çağrı yok); içeri girince sayı canlıdır.
    salon: { no: SALON_NO, koltuk: SALON_KOLTUK, dinleyici: SALON_DINLEYICI_EN_COK, kisi: kartlar.find((k) => k.no === han)?.masa?.salon ?? 0 },
    masalar: masaSirala(masalar),
    menu: menuFiyatlari(kartlar.find((k) => k.no === han)),
    hanlar,
  });
}

/**
 * Seçili hanın menüsü: oyuncu hanında fiyat çarpanıyla, gerçek ödeme formülüyle (`mulkluHanOdemesi`:
 * ⌈taban × fc / 100⌉, en az 1); NPC hanında taban (istemci formül uygulamaz).
 */
export function menuFiyatlari(kart: Pick<HanKarti, "sahip" | "fc"> | undefined): { id: string; fiyat: number }[] {
  const fc = kart?.sahip === "oyuncu" ? kart.fc : 100;
  return Object.entries(IKRAM_MENUSU).map(([id, m]) => ({ id, fiyat: fc === 100 ? m.fiyat : Math.max(1, Math.ceil((m.fiyat * fc) / 100 - 1e-9)) }));
}

/** Dost ve hane üyeleri (en iyi çaba: yerleşim yanıt vermezse boş; han listesi bozulmaz). */
async function tanidikKumesi(b: HanHesapBaglami, yerlesim: string): Promise<Set<string>> {
  if (!b.tanidikSor) return new Set();
  try {
    const r = await b.tanidikSor(yerlesim);
    return new Set(r.ok && Array.isArray(r.deger.hesaplar) ? r.deger.hesaplar : []);
  } catch {
    return new Set();
  }
}

/**
 * GET /v1/han/masa/:no/baglan öncesi: masa numarası doğrulanır, bilet üretilir (plaka + yaptırım anlık görüntüsü).
 * Oyuncu aynı anda tek masadadır: önceki masa farklıysa oradaki bağlantı kapatılır.
 */
export async function masaBileti(b: HanHesapBaglami, hamNo: unknown, hamHan?: unknown): Promise<Sonuc<MasaBileti>> {
  const profil = await profilGetir(b.depo);
  if (!profil.ok) return profil;
  const yer = await hanYeri(b, hamHan);
  if (!yer.ok) return yer;
  const no = odaNoCoz(hamNo, yer.deger.masa);
  if (no === undefined) return hata("masa_gecersiz");
  const ad = masaAdiYer(yer.deger, no);
  const onceki = await b.depo.al<string>(SON_MASA);
  if (onceki && onceki !== ad) {
    try {
      await b.masaCagir(onceki, { islem: "cikar", masa: onceki, hesap: b.hesapId });
    } catch {
      // en iyi çaba: önceki masa yanıt vermezse bağlantı kendiliğinden düşer
    }
  }
  let eg: string[] = [];
  let mudavim = false;
  let ozan = false;
  let kisi: string | undefined;
  let nam: number | undefined;
  let hanci = false;
  if (b.engelSor) {
    const r = await b.engelSor(yer.deger.yerlesim, yer.deger.han);
    if (!r.ok) return r;
    eg = r.deger.engeller;
    mudavim = r.deger.mudavim === true;
    ozan = r.deger.ozan === true;
    if (typeof r.deger.kisi === "string") kisi = r.deger.kisi;
    if (typeof r.deger.nam === "number") nam = r.deger.nam;
    hanci = r.deger.hanci === true;
  }
  let ho: number | undefined;
  try { ho = await b.hesapOlusturma?.(); } catch { /* bilinmezse yeni hesap sınırı uygulanmaz */ }
  if (onceki !== ad) await b.depo.koy({ [SON_MASA]: ad });
  let susler: { cerceve?: string; balon?: string; masaSusu?: string } = {};
  try {
    susler = b.plakaSusleri ? await b.plakaSusleri() : { cerceve: await b.plakaCerçevesi?.() };
  } catch { /* kozmetik hatası han bağlantısını engellemez */ }
  const cerceve = susler.cerceve;
  const yt: HesapYaptirimi = {
    ...(b.yaptirim?.uzaklastirma ? { uzaklastirma: b.yaptirim.uzaklastirma } : {}),
    ...(b.yaptirim?.susturma ? { susturma: b.yaptirim.susturma } : {}),
  };
  const plaka = {
    hesap: b.hesapId,
    ad: profil.deger.ad,
    ...(cerceve ? { cerceve } : {}),
    ...(susler.balon ? { balon: susler.balon } : {}),
    ...(susler.masaSusu ? { masaSusu: susler.masaSusu } : {}),
    ...(mudavim ? { mudavim: true as const } : {}),
    ...(ozan ? { ozan: true as const } : {}),
    ...(kisi ? { kisi } : {}),
    ...(nam !== undefined ? { nam } : {}),
    ...(hanci ? { hanci: true as const } : {}),
  };
  return basarili({ masa: ad, no, plaka, yt, eg, ...(typeof ho === "number" ? { ho } : {}) });
}

/** Gövdedeki `han` alanı (4.9; yoksa 1. han). */
function hanAlani(govde: unknown): unknown {
  return typeof govde === "object" && govde !== null && !Array.isArray(govde) ? (govde as Record<string, unknown>).han : undefined;
}

// Hesap başına han yazma sırası: eylem/ikram, sayaç ve istekNo kaydını başka DO'ya await'ten önce okuyup sonra
// yazar. DO aradaki await'te başka isteği içeri aldığından bu bölümler hesap (depo) başına sıraya konur; aksi
// hâlde eşzamanlı isteklerle günlük tavan aşılır ve aynı istekNo iki kez ödenir/anons edilir.
const hanSirasi = new WeakMap<Depo, Promise<unknown>>();

function sirayla<T>(depo: Depo, is: () => Promise<T>): Promise<T> {
  const onceki = hanSirasi.get(depo) ?? Promise.resolve();
  const sonraki = onceki.then(is, is);
  hanSirasi.set(depo, sonraki.catch(() => undefined));
  return sonraki;
}

/** POST /v1/han/eylem: istekNo ile tekrar güvenli; günlük tavan yalnız başarılı eylemi sayar. */
export function hanEylemi(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<{ olay: MasaOlayi }>> {
  return sirayla(b.depo, () => hanEylemiSirada(b, govde));
}

async function hanEylemiSirada(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<{ olay: MasaOlayi }>> {
  const girdi = eylemGirdisiCoz(govde);
  if (!girdi.ok) return girdi;
  const anahtar = EYLEM_ISTEK + girdi.deger.istekNo;
  const kayitli = await b.depo.al<Sonuc<{ olay: MasaOlayi }>>(anahtar);
  if (kayitli) {
    await olayKuyruguBosalt(b);
    return kayitli;
  }
  const yer = await hanYeri(b, hanAlani(govde));
  if (!yer.ok) return yer;
  if (masaNoCoz(girdi.deger.masa, yer.deger.masa) === undefined) return hata("masa_gecersiz");
  // Günlük tavan hesap başınadır: bütün hanlar aynı sayacı paylaşır (4.9).
  const sayac = gunlukSay(await b.depo.al<GunlukSayac>(EYLEM_SAYAC), b.simdi, HAN_EYLEM_GUNLUK);
  if (!sayac.izin) return hata("eylem_siniri");
  if (girdi.deger.tur === "meydanOku" && girdi.deger.hedef && !ayniHesap(b.hesapId, girdi.deger.hedef) && b.duelloSor) {
    const kapi = await b.duelloSor(yer.deger.yerlesim, girdi.deger.hedef);
    if (!kapi.ok) return kapi;
  }
  const ad = masaAdiYer(yer.deger, girdi.deger.masa);
  const sonuc = (await b.masaCagir(ad, { islem: "eylem", masa: ad, hesap: b.hesapId, girdi: girdi.deger })) as Sonuc<{ olay: MasaOlayi }>;
  if (!sonuc.ok) return sonuc;
  const yaz: Record<string, unknown> = { [anahtar]: sonuc, [EYLEM_SAYAC]: sayac.durum };
  if (b.hanOlayiGonder) {
    // H5: olay önce giden kutusuna yazılır (eylem kaydıyla birlikte), sonra teslim denenir; teslim edilemezse
    // sonraki eylemde yeniden denenir. Yerleşim anahtarla tekrar güvenlidir: ikinci teslim ikinci etki üretmez.
    const kuyruk = (await b.depo.al<HanOlayiBekleyen[]>(OLAY_KUYRUK)) ?? [];
    const olay = sonuc.deger.olay;
    const ogeAnahtari = `${olay.masa}#${olay.no}`;
    if (!kuyruk.some((k) => k.anahtar === ogeAnahtari)) kuyruk.push({ yerlesim: yer.deger.yerlesim, anahtar: ogeAnahtari, olay });
    yaz[OLAY_KUYRUK] = kuyruk.slice(-OLAY_KUYRUK_EN_COK);
  }
  await b.depo.koy(yaz);
  await olayKuyruguBosalt(b);
  return sonuc;
}

/**
 * H5 giden kutusu: bekleyen olayları sırayla yerleşime teslim eder. Ağ hatası (istisna) kuyruğu korur ve durur;
 * yerleşimin mantıksal reddi (`ok: false`) yeniden denemeyle düzelmeyeceği için öğeyi düşürür. Eylemi asla bozmaz.
 */
export async function olayKuyruguBosalt(b: Pick<HanHesapBaglami, "depo" | "hanOlayiGonder">): Promise<void> {
  if (!b.hanOlayiGonder) return;
  const kuyruk = (await b.depo.al<HanOlayiBekleyen[]>(OLAY_KUYRUK)) ?? [];
  if (kuyruk.length === 0) return;
  const teslim = new Set<string>();
  for (const k of kuyruk) {
    try {
      await b.hanOlayiGonder(k.yerlesim, { anahtar: k.anahtar, olay: k.olay });
      teslim.add(k.anahtar);
    } catch {
      break;
    }
  }
  if (teslim.size === 0) return;
  // Teslim sırasında yeni öğe eklenmiş olabilir: güncel kuyruk yeniden okunur.
  const kalan = ((await b.depo.al<HanOlayiBekleyen[]>(OLAY_KUYRUK)) ?? []).filter((k) => !teslim.has(k.anahtar));
  if (kalan.length) await b.depo.koy({ [OLAY_KUYRUK]: kalan });
  else await b.depo.sil([OLAY_KUYRUK]);
}

export interface IkramSonucu {
  ikram: string;
  fiyat: number;
  /** Verenin ödemeden sonraki parası (YerlesimDO'dan). */
  para: number;
  anons: MasaAnonsu;
}

/**
 * POST /v1/han/ikram: (1) masa kontrolü (veren oturuyor, alan masada, engel yok), (2) ödeme YerlesimDO'da,
 * (3) masaya anons. Fiyat yalnız sunucu menüsünden. istekNo ile tekrar güvenli (ödeme de istekNo'yu taşır).
 */
export function hanIkrami(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<IkramSonucu>> {
  return sirayla(b.depo, () => hanIkramiSirada(b, govde));
}

async function hanIkramiSirada(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<IkramSonucu>> {
  const girdi = ikramGirdisiCoz(govde);
  if (!girdi.ok) return girdi;
  const { hedef, ikram, istekNo } = girdi.deger;
  const anahtar = IKRAM_ISTEK + istekNo;
  const kayitli = await b.depo.al<Sonuc<IkramSonucu>>(anahtar);
  if (kayitli) return kayitli;
  if (ayniHesap(b.hesapId, hedef)) return hata("kendi_hedef");
  const yer = await hanYeri(b, hanAlani(govde));
  if (!yer.ok) return yer;
  if (odaNoCoz(girdi.deger.masa, yer.deger.masa) === undefined) return hata("masa_gecersiz");
  const sayac = gunlukSay(await b.depo.al<GunlukSayac>(IKRAM_SAYAC), b.simdi, IKRAM_GUNLUK);
  if (!sayac.izin) return hata("eylem_siniri");
  const ad = masaAdiYer(yer.deger, girdi.deger.masa);
  const kontrol = await b.masaCagir(ad, { islem: "ikramKontrol", masa: ad, hesap: b.hesapId, hedef });
  if (!kontrol.ok) return kontrol;
  const fiyat = IKRAM_MENUSU[ikram].fiyat;
  const odeme = await b.ikramOde({ islem: "hanIkram", yerlesim: yer.deger.yerlesim, hesapId: b.hesapId, govde: { hedef, ikram, fiyat, istekNo, han: yer.deger.han } });
  if (!odeme.ok) return odeme;
  const anons: MasaAnonsu = { tur: "ikram", kim: b.hesapId, hedef, oge: ikram, zaman: b.simdi };
  // Anons en iyi çabadır: ödeme yapıldıktan sonra masa yanıt vermese de sonuç kaydedilir (tekrar ikinci kez ödetmez).
  try {
    await b.masaCagir(ad, { islem: "anons", masa: ad, anons });
  } catch {
    // yut
  }
  const sonuc = basarili({ ikram, fiyat: odeme.deger.fiyat ?? fiyat, para: odeme.deger.para, anons });
  await b.depo.koy({ [anahtar]: sonuc, [IKRAM_SAYAC]: sayac.durum });
  return sonuc;
}

export interface ZiyafetSonucu {
  bedel: number;
  /** Verenin ödemeden sonraki parası (YerlesimDO'dan). */
  para: number;
  /** Yazılan cömertlik namı (mevsimde bir; aylık tavanlı; 0 olabilir). */
  nam: number;
  anons: MasaAnonsu;
}

/**
 * POST /v1/han/ziyafet (H7): (1) masa kontrolü (veren oturuyor, susturulmamış; oturanlar), (2) ödeme ve etki
 * YerlesimDO'da (konuk şartı, bedel, nam, tanıklık), (3) masaya anons. istekNo ile tekrar güvenli.
 */
export function hanZiyafeti(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<ZiyafetSonucu>> {
  return sirayla(b.depo, () => hanZiyafetiSirada(b, govde));
}

async function hanZiyafetiSirada(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<ZiyafetSonucu>> {
  const girdi = ziyafetGirdisiCoz(govde);
  if (!girdi.ok) return girdi;
  if (!b.ziyafetOde) return hata("gecersiz_istek");
  const anahtar = ZIYAFET_ISTEK + girdi.deger.istekNo;
  const kayitli = await b.depo.al<Sonuc<ZiyafetSonucu>>(anahtar);
  if (kayitli) return kayitli;
  const yer = await hanYeri(b, hanAlani(govde));
  if (!yer.ok) return yer;
  if (odaNoCoz(girdi.deger.masa, yer.deger.masa) === undefined) return hata("masa_gecersiz");
  const sayac = gunlukSay(await b.depo.al<GunlukSayac>(ZIYAFET_SAYAC), b.simdi, ZIYAFET_GUNLUK);
  if (!sayac.izin) return hata("eylem_siniri");
  const ad = masaAdiYer(yer.deger, girdi.deger.masa);
  const kontrol = await b.masaCagir(ad, { islem: "ziyafetKontrol", masa: ad, hesap: b.hesapId });
  if (!kontrol.ok) return kontrol;
  const oturanlar = (kontrol.deger as { oturanlar?: string[] }).oturanlar ?? [];
  const odeme = await b.ziyafetOde(yer.deger.yerlesim, { masa: ad, masaNo: girdi.deger.masa, oturanlar, istekNo: girdi.deger.istekNo, han: yer.deger.han });
  if (!odeme.ok) return odeme;
  const anons: MasaAnonsu = { tur: "ziyafet", kim: b.hesapId, oge: "ziyafet", zaman: b.simdi };
  try {
    await b.masaCagir(ad, { islem: "anons", masa: ad, anons });
  } catch {
    // anons en iyi çabadır: ödeme yapıldı, sonuç yine kaydedilir
  }
  const sonuc = basarili({ bedel: odeme.deger.bedel, para: odeme.deger.para, nam: odeme.deger.nam, anons });
  await b.depo.koy({ [anahtar]: sonuc, [ZIYAFET_SAYAC]: sayac.durum });
  return sonuc;
}

export interface KurSonucu {
  masa: number;
  davetli: number;
  /** Ödenen ücret ve çağrılanın payı (bölüşülmüyorsa 0); ödendiyse kalan para. */
  ucret?: number;
  pay?: number;
  para?: number;
}

/** Yanıtı kesinleşmemiş kuruluş: sonraki denemede aynı kuruluş numarası kullanılır (ikinci kez ücret alınmaz). */
interface BekleyenKurulus {
  kurNo: string;
  z: number;
  masa?: number;
}

/**
 * POST /v1/han/masa/kur {davet?, ucret, bolus?, gizli?, istekNo, han?} ve /v1/han/masa/davet {masa, davet, istekNo, han?}.
 * Davetliler salonda olanlardır (istemci takma kimlik yollar, salon çözer). Kurmada sıra: boş masa kuran için tutulur →
 * ücret yerleşimde ödenir → çağrılar iletilir. Ödeme reddedilirse masa bırakılır. Ödemenin yanıtı gelmezse kuruluş
 * numarası saklanır; yeni istek (aynı ya da başka istekNo) onu sürdürür, ücret ikinci kez alınmaz.
 */
export function hanMasasiKur(b: HanHesapBaglami, govde: unknown, cagri = false): Promise<Sonuc<KurSonucu>> {
  return sirayla(b.depo, () => hanMasasiKurSirada(b, govde, cagri));
}

async function hanMasasiKurSirada(b: HanHesapBaglami, govde: unknown, cagri: boolean): Promise<Sonuc<KurSonucu>> {
  const istekNo = istekNoCoz(govde);
  if (!istekNo.ok) return istekNo;
  const g = govde as Record<string, unknown>;
  const ham = g.davet ?? [];
  if (!Array.isArray(ham) || ham.length > DAVET_EN_COK || !ham.every((x) => typeof x === "string" && x.length > 0 && x.length <= 128) || (cagri && ham.length === 0)) return hata("gecersiz_istek");
  const anahtar = KUR_ISTEK + istekNo.deger;
  const kayitli = await b.depo.al<Sonuc<KurSonucu>>(anahtar);
  if (kayitli) return kayitli;
  const yer = await hanYeri(b, g.han);
  if (!yer.ok) return yer;
  const verilen = cagri ? masaNoCoz(g.masa, yer.deger.masa) : undefined;
  if (cagri && verilen === undefined) return hata("masa_gecersiz");
  const sayacAdi = cagri ? CAGRI_SAYAC : KUR_SAYAC;
  const sayac = gunlukSay(await b.depo.al<GunlukSayac>(sayacAdi), b.simdi, cagri ? CAGRI_GUNLUK : KUR_GUNLUK);
  if (!sayac.izin) return hata("eylem_siniri");
  const salon = masaAdiYer(yer.deger, SALON_NO);
  let hesaplar: string[] = [];
  if (ham.length) {
    const r = (await b.masaCagir(salon, { islem: "salonKisileri", masa: salon, hesap: b.hesapId, hedefler: ham as string[] })) as Sonuc<{ hesaplar: string[] }>;
    if (!r.ok) return r;
    hesaplar = r.deger.hesaplar;
    if (cagri && hesaplar.length === 0) return hata("hedef_masada_degil");
  }
  let sonDeger: KurSonucu;
  let ad = "";
  let bekleyenAnahtar: string | undefined;
  if (verilen !== undefined) {
    const adi = masaAdiYer(yer.deger, verilen);
    const r = (await b.masaCagir(adi, { islem: "masayaCagir", masa: adi, hesap: b.hesapId, davet: hesaplar })) as Sonuc<{ davet: string[]; ad?: string; pay?: number }>;
    if (!r.ok) return r;
    ad = r.deger.ad ?? "";
    sonDeger = { masa: verilen, davetli: 0, ...(r.deger.pay ? { pay: r.deger.pay } : {}) };
  } else {
    bekleyenAnahtar = `${KUR_BEKLE}${yer.deger.yerlesim}:${yer.deger.han}`;
    const r = await ucretliKur(b, g, yer.deger, istekNo.deger, bekleyenAnahtar, hesaplar);
    if (!r.ok) return r;
    ad = r.deger.ad;
    sonDeger = r.deger.kur;
  }
  if (hesaplar.length) {
    try {
      const r = (await b.masaCagir(salon, { islem: "masaDaveti", masa: salon, hesap: b.hesapId, no: sonDeger.masa, hedefler: hesaplar, ...(ad ? { ad } : {}), ...(sonDeger.pay ? { pay: sonDeger.pay } : {}) })) as Sonuc<{ ulasan: number }>;
      if (r.ok) sonDeger.davetli = r.deger.ulasan;
    } catch {
      // en iyi çaba: masa kuruldu, davetli listede; çağrı masadan yinelenebilir
    }
  }
  const sonuc = basarili(sonDeger);
  // Sonuç, sayaç ve bekleyen kaydın silinmesi arada beklemeden yazılır (DO bunları tek işlemde birleştirir).
  await Promise.all([b.depo.koy({ [anahtar]: sonuc, [sayacAdi]: sayac.durum }), ...(bekleyenAnahtar ? [b.depo.sil([bekleyenAnahtar])] : [])]);
  return sonuc;
}

/** Masayı tutar, ücreti ödetir; ödeme olmazsa masayı bırakır. */
async function ucretliKur(b: HanHesapBaglami, g: Record<string, unknown>, yer: HanYeri, istekNo: string, bekleyenAnahtar: string, hesaplar: string[]): Promise<Sonuc<{ kur: KurSonucu; ad: string }>> {
  const gorulen = typeof g.ucret === "number" && Number.isInteger(g.ucret) && g.ucret >= 0 && g.ucret <= 1000 ? g.ucret : -1;
  const eski = await b.depo.al<BekleyenKurulus>(bekleyenAnahtar);
  const surer_ = eski !== undefined && b.simdi - eski.z < KUR_BEKLE_MS;
  const kurNo = surer_ ? eski.kurNo : `km-${istekNo}`;
  const bolus = g.bolus === true && hesaplar.length > 0;
  const profil = await profilGetir(b.depo);
  const adim = profil.ok ? profil.deger.ad : "";
  const pay = b.masaUcretiOde && bolus ? masaPayi(Math.max(0, gorulen), hesaplar.length) : 0;
  const oz: OzelMasa = { no: kurNo, h: b.hesapId, ad: adim, u: Math.max(0, gorulen), ...(pay ? { pay } : {}), ...(g.gizli === true ? { gizli: true as const } : {}) };
  const sira = Array.from({ length: yer.masa }, (_, i) => i + 1);
  // Yarıda kalan kuruluşun masası hâlâ onun için tutuluyorsa önce o denenir.
  if (surer_ && eski.masa) sira.sort((x, y) => Number(y === eski.masa) - Number(x === eski.masa));
  let masa: number | undefined;
  for (const no of sira) {
    const adi = masaAdiYer(yer, no);
    const r = await b.masaCagir(adi, { islem: "masaKur", masa: adi, hesap: b.hesapId, davet: hesaplar, oz });
    if (r.ok) {
      masa = no;
      break;
    }
    if (r.hata !== "masa_mesgul") return r;
  }
  if (masa === undefined) return hata("bos_masa_yok");
  if (!b.masaUcretiOde) return basarili({ kur: { masa, davetli: 0 }, ad: adim });
  await b.depo.koy({ [bekleyenAnahtar]: { kurNo, z: surer_ ? eski.z : b.simdi, masa } satisfies BekleyenKurulus });
  const odeme = await b.masaUcretiOde(yer.yerlesim, { kurNo, han: yer.han, gorulen, cagrilan: bolus ? hesaplar.length : 0, istekNo });
  if (!odeme.ok) {
    const adi = masaAdiYer(yer, masa);
    try {
      await b.masaCagir(adi, { islem: "masaBirak", masa: adi, hesap: b.hesapId, kurNo });
    } catch {
      // en iyi çaba: tutulan masa KUR_SURE_MS sonra kendiliğinden açılır
    }
    await b.depo.sil([bekleyenAnahtar]);
    return odeme;
  }
  // Sürdürülen kuruluşta ücret ilk denemede ödendi: masanın kaydı gerçekten ödenenle eşitlenir.
  if (odeme.deger.fiyat !== oz.u || odeme.deger.pay !== pay) {
    const adi = masaAdiYer(yer, masa);
    const { pay: _p, ...kalan } = oz;
    await b.masaCagir(adi, { islem: "masaKur", masa: adi, hesap: b.hesapId, davet: hesaplar, oz: { ...kalan, u: odeme.deger.fiyat, ...(odeme.deger.pay ? { pay: odeme.deger.pay } : {}) } });
  }
  return basarili({ kur: { masa, davetli: 0, ucret: odeme.deger.fiyat, pay: odeme.deger.pay, para: odeme.deger.para }, ad: adim });
}

/** POST /v1/han/masa/yer {masa, istekNo, han?}: açık özel masadan yer ister; yanıtı masanın sahibi içeriden verir. */
export function hanYerIste(b: HanHesapBaglami, govde: unknown): Promise<Sonuc<Record<string, never>>> {
  return sirayla(b.depo, async () => {
    const istekNo = istekNoCoz(govde);
    if (!istekNo.ok) return istekNo;
    const yer = await hanYeri(b, hanAlani(govde));
    if (!yer.ok) return yer;
    const no = masaNoCoz((govde as Record<string, unknown>).masa, yer.deger.masa);
    if (no === undefined) return hata("masa_gecersiz");
    const sayac = gunlukSay(await b.depo.al<GunlukSayac>(YER_SAYAC), b.simdi, CAGRI_GUNLUK);
    if (!sayac.izin) return hata("eylem_siniri");
    const profil = await profilGetir(b.depo);
    if (!profil.ok) return profil;
    const ad = masaAdiYer(yer.deger, no);
    const r = await b.masaCagir(ad, { islem: "yerIste", masa: ad, hesap: b.hesapId, ad: profil.deger.ad });
    if (!r.ok) return r;
    await b.depo.koy({ [YER_SAYAC]: sayac.durum });
    return basarili({});
  });
}

/**
 * POST /v1/han/pano (H10): günlük ilan sınırı hesap başına burada (silip yeniden asmak sınırı aşmaz); yazma
 * YerlesimDO'da istekNo ile tekrar güvenlidir. `yaz`: yerleşime iletir.
 */
export function hanPanoYaz(b: Pick<HanHesapBaglami, "depo" | "simdi">, govde: unknown, yaz: (govde: unknown) => Promise<Sonuc<unknown>>): Promise<Sonuc<unknown>> {
  return sirayla(b.depo, async () => {
    const g = panoGirdisiCoz(govde);
    if (!g.ok) return g;
    const anahtar = PANO_ISTEK + g.deger.istekNo;
    const kayitli = await b.depo.al<Sonuc<unknown>>(anahtar);
    if (kayitli) return kayitli;
    const sayac = gunlukSay(await b.depo.al<GunlukSayac>(PANO_SAYAC), b.simdi, PANO_GUNLUK);
    if (!sayac.izin) return hata("eylem_siniri");
    const r = await yaz(govde);
    if (r.ok) await b.depo.koy({ [anahtar]: r, [PANO_SAYAC]: sayac.durum });
    return r;
  });
}

/**
 * POST /v1/han/masa/:no/ses/<alt> (Faz 16): masa adı oyuncunun yerleşiminden çözülür, iş MasaDO'dadır
 * (yetki kapısı ve Realtime vekilliği). Hız sınırı ve uzaklaştırma engeli HesapDO'da bu çağrıdan önce uygulanır.
 */
export async function hanSesi(b: HanHesapBaglami, hamNo: unknown, alt: SesAlt, govde: unknown, hamHan?: unknown): Promise<Sonuc<unknown>> {
  const yer = await hanYeri(b, hamHan);
  if (!yer.ok) return yer;
  const no = odaNoCoz(hamNo, yer.deger.masa);
  if (no === undefined) return hata("masa_gecersiz");
  const ad = masaAdiYer(yer.deger, no);
  return b.masaCagir(ad, { islem: "ses", masa: ad, hesap: b.hesapId, alt, govde });
}

/** Y1 yaptırımı değişince: oyuncunun son masasına bildirir (susturma hemen etkili, uzaklaştırma bağlantıyı keser). */
export async function yaptirimiMasayaBildir(b: Pick<HanHesapBaglami, "depo" | "hesapId" | "masaCagir">, durum: HesapYaptirimi): Promise<void> {
  const masa = await b.depo.al<string>(SON_MASA);
  if (!masa) return;
  try {
    await b.masaCagir(masa, { islem: "yaptirim", masa, hesap: b.hesapId, durum });
  } catch {
    // en iyi çaba: bağlantı yeniden kurulurken bilet zaten güncel yaptırımı taşır
  }
}

/** Oyuncu engelleyince/kaldırınca: güncel iki yönlü listeyi son masasına bildirir (en iyi çaba). */
export async function engeliMasayaBildir(b: Pick<HanHesapBaglami, "depo" | "hesapId" | "masaCagir">, liste: string[]): Promise<void> {
  const masa = await b.depo.al<string>(SON_MASA);
  if (!masa) return;
  try {
    await b.masaCagir(masa, { islem: "engel", masa, hesap: b.hesapId, liste });
  } catch {
    // en iyi çaba: bir sonraki bağlanışta bilet güncel listeyi taşır
  }
}
