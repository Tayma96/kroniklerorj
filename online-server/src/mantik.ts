// İş kuralları. Workers çalışma zamanına bağlı değildir: depo ve dış çağrılar parametre olarak gelir,
// böylece `node --test` ile doğrudan denenir. HesapDO ve DunyaDO yalnız bunları depolamaya bağlar.

import { adAnahtari, adBenzerlikAnahtari, adDogrula, benzerAnahtarlar } from "./ad.ts";
import { DEPO_TOPLU_SINIR, type Depo } from "./depo.ts";
import { BEYLIKLER, yerlesimBul } from "./dunya-veri.ts";
import { oyunAyi, sonrakiDonum, takvim } from "./saat.ts";
import { MESLEK_IDLERI } from "./icerik/meslekler.ts";
import {
  basarili,
  hata,
  type Cinsiyet,
  type DavetBilgisi,
  type DunyaOzeti,
  type KayitIstegi,
  type Profil,
  type SakinKaydi,
  type Sonuc,
  type YerlesimIleti,
} from "./tipler.ts";

/** Her oyuncu 12 yaşında başlar (yıl). */
export const BASLANGIC_YASI = 12;
/** [PARAMETRE] Hesap başına dakikadaki istek sınırı. */
export const HIZ_SINIRI = 30;
export const HIZ_PENCERESI_MS = 60_000;
/**
 * [PARAMETRE] Sesli sohbet sinyalleşmesinin (oturum/yayın/dinle/anlaş/kapat) ayrı dakikalık kovası. Kalabalık masada
 * konuşanlar değiştikçe istemci arka arkaya dinle + anlaş çağırır; bu trafik ekranların okuma/yazma kovasını yemez,
 * ekranlar da sesi kesmez.
 */
export const SES_HIZ_SINIRI = 60;
/** Karışmayan harfler: 0/O, 1/I/L yok. */
export const DAVET_ALFABESI = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const DAVET_UZUNLUGU = 6;
const DAVET_DESENI = new RegExp(`^[${DAVET_ALFABESI}]{${DAVET_UZUNLUGU}}$`);
const ISTEK_NO_DESENI = /^[A-Za-z0-9_-]{8,64}$/;

// Depo anahtarları
const HESAP = "hesap";
const PROFIL = "profil";
/** Profil depo anahtarı (göç işi profili kuyrukla aynı yazımda günceller: src/goc-hesap.ts). */
export const PROFIL_ANAHTARI = PROFIL;
const ISTEK = "istek:"; // + istekNo → Sonuc<Profil>
const KAYIT = "kayit:"; // + hesapId → Profil (dünyadaki asıl kayıt)
const AD = "ad:"; // + ad anahtarı → hesapId
const ADB = "adb:"; // + ad benzerlik anahtarı → hesapId (17 Kasım S12; yalnız yeni kayıtlarda yazılır)
const NUFUS = "nufus:"; // + yerleşim → sayı
const DAVET = "davet:"; // + kod → hesapId
const DAVET_KODU = "davetkodu:"; // + hesapId → kod

export type Rastgele = (bayt: number) => Uint8Array;

// ---------------------------------------------------------------- hız sınırı

export interface HizDurumu {
  pencere: number;
  sayi: number;
}

/** Sabit dakikalık pencere. Saf: yeni durumu döndürür. */
export function hizKontrol(
  durum: HizDurumu | undefined,
  simdi: number,
  sinir: number = HIZ_SINIRI,
): { izin: boolean; durum: HizDurumu } {
  const pencere = Math.floor(simdi / HIZ_PENCERESI_MS);
  const sayi = durum && durum.pencere === pencere ? durum.sayi + 1 : 1;
  return { izin: sayi <= sinir, durum: { pencere, sayi } };
}

// ---------------------------------------------------------------- davet kodu

/** Büyük harfe çevirir, boşluk ve tireyi atar; biçim tutmazsa undefined. */
export function davetKoduDuzenle(ham: unknown): string | undefined {
  if (typeof ham !== "string" || ham.length > 32) return undefined;
  const kod = ham.toUpperCase().replace(/[\s-]/g, "");
  return DAVET_DESENI.test(kod) ? kod : undefined;
}

/** Yansız seçim: 248 (= 31 × 8) ve üstü baytlar atlanır. */
export function davetKoduUret(rastgele: Rastgele): string {
  const n = DAVET_ALFABESI.length;
  const sinir = 256 - (256 % n);
  let kod = "";
  while (kod.length < DAVET_UZUNLUGU) {
    for (const b of rastgele(16)) {
      if (b < sinir) kod += DAVET_ALFABESI[b % n];
      if (kod.length === DAVET_UZUNLUGU) break;
    }
  }
  return kod;
}

// ---------------------------------------------------------------- hesap tarafı (HesapDO)

export interface HesapKaydi {
  hesapId: string;
  sub: string;
  olusturma: number;
  sonGiris: number;
}

export async function girisKaydet(
  depo: Depo,
  hesapId: string,
  sub: string,
  simdi: number,
): Promise<{ profilVar: boolean }> {
  const onceki = await depo.al<HesapKaydi>(HESAP);
  const kayit: HesapKaydi = onceki ? { ...onceki, sonGiris: simdi } : { hesapId, sub, olusturma: simdi, sonGiris: simdi };
  await depo.koy({ [HESAP]: kayit });
  return { profilVar: (await depo.al<Profil>(PROFIL)) !== undefined };
}

export function hesapKaydi(depo: Depo): Promise<HesapKaydi | undefined> {
  return depo.al<HesapKaydi>(HESAP);
}

export async function profilGetir(depo: Depo): Promise<Sonuc<Profil>> {
  const profil = await depo.al<Profil>(PROFIL);
  return profil ? basarili(profil) : hata("profil_yok");
}

export interface ProfilGirdisi {
  ad: string;
  cinsiyet: Cinsiyet;
  /** Davet yoksa zorunlu; davet varsa yok sayılır (davet edenin yerleşimi geçer). */
  yerlesim?: string;
  davet?: string;
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function istekNoCoz(govde: unknown): Sonuc<string> {
  const no = nesneMi(govde) ? govde.istekNo : undefined;
  return typeof no === "string" && ISTEK_NO_DESENI.test(no) ? basarili(no) : hata("istekno_gecersiz");
}

/** POST /v1/profil gövdesini doğrular ve düzenler. */
export function profilGirdisiCoz(govde: unknown): Sonuc<ProfilGirdisi> {
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const ad = adDogrula(govde.ad);
  if (!ad.ok) return hata(ad.hata);
  const cinsiyet = govde.cinsiyet;
  if (cinsiyet !== "erkek" && cinsiyet !== "kadın") return hata("cinsiyet_gecersiz");
  if (govde.davet !== undefined && govde.davet !== null && govde.davet !== "") {
    const davet = davetKoduDuzenle(govde.davet);
    return davet ? basarili({ ad: ad.ad, cinsiyet, davet }) : hata("davet_gecersiz");
  }
  const yerlesim = govde.yerlesim;
  if (typeof yerlesim !== "string" || !yerlesimBul(yerlesim)) return hata("yerlesim_gecersiz");
  return basarili({ ad: ad.ad, cinsiyet, yerlesim });
}

/**
 * Profil oluşturma (hesap başına bir profil = bir etkin hanedan). Aynı `istekNo` aynı sonucu döndürür;
 * dünya kaydı hesap kimliğine göre tekrar güvenlidir, böylece yarıda kalan bir istek de iki kez sayılmaz.
 * `sakinKayit` verilirse (Faz 2) oyuncu yerleşimine sakin olarak yazılır; o da tekrar güvenlidir ve
 * başarısızsa profil saklanmaz (aynı istekNo ile yeniden denenir).
 */
export async function profilOlustur(
  depo: Depo,
  hesapId: string,
  govde: unknown,
  dunyaKayit: (istek: KayitIstegi) => Promise<Sonuc<Profil>>,
  sakinKayit?: (profil: Profil) => Promise<Sonuc<unknown>>,
): Promise<Sonuc<Profil>> {
  const istekNo = istekNoCoz(govde);
  if (!istekNo.ok) return istekNo;
  const onceki = await depo.al<Sonuc<Profil>>(ISTEK + istekNo.deger);
  if (onceki) return onceki;
  if (await depo.al<Profil>(PROFIL)) return hata("profil_var");
  const girdi = profilGirdisiCoz(govde);
  if (!girdi.ok) return girdi;
  const sonuc = await dunyaKayit({ hesapId, ...girdi.deger });
  if (sonuc.ok && sakinKayit) {
    const sakin = await sakinKayit(sonuc.deger);
    if (!sakin.ok) return sakin;
  }
  if (sonuc.ok) await depo.koy({ [PROFIL]: sonuc.deger, [ISTEK + istekNo.deger]: sonuc });
  return sonuc;
}

export function sakinKaydi(p: Profil): SakinKaydi {
  return { hesapId: p.hesapId, ad: p.ad, cinsiyet: p.cinsiyet, dogumAyi: p.dogumAyi, ...(p.davetEden ? { davetEden: p.davetEden } : {}) };
}

/** Yerleşim iletisinin yerleşim işaretçisi olmadan hali (HesapDO profilden tamamlar). */
export type YerlesimIstegi = YerlesimIleti extends infer I ? (I extends { yerlesim: string } ? Omit<I, "yerlesim"> : never) : never;

/**
 * İletiyi oyuncunun yerleşimine iletir. Faz 1'de oluşmuş (sakin kaydı olmayan) profil ilk çağrıda sakin
 * olarak yazılır ve istek bir kez yeniden denenir.
 */
export async function yerlesimeIlet(
  depo: Depo,
  istek: YerlesimIstegi,
  cagir: (ileti: YerlesimIleti) => Promise<Sonuc<unknown>>,
): Promise<Sonuc<unknown>> {
  const profil = await depo.al<Profil>(PROFIL);
  if (!profil) return hata("profil_yok");
  const ileti = { ...istek, yerlesim: profil.yerlesim } as YerlesimIleti;
  const sonuc = await cagir(ileti);
  if (sonuc.ok || sonuc.hata !== "sakin_yok") return sonuc;
  const kayit = await cagir({ islem: "sakinEkle", yerlesim: profil.yerlesim, sakin: sakinKaydi(profil) });
  return kayit.ok ? cagir(ileti) : kayit;
}

// ---------------------------------------------------------------- dünya tarafı (DunyaDO)

/** [PARAMETRE] Davetle kayıtta yerleşimin esneyebileceği üst sınır: ev kapasitesinin bu katı. */
export const DAVET_KAPASITE_CARPANI = 1.25;
export const davetliKapasite = (evKapasite: number): number => Math.floor(evKapasite * DAVET_KAPASITE_CARPANI);

/**
 * Dünyaya kayıt: ad benzersizliği, davet çözümü, kapasite. Hesap zaten kayıtlıysa mevcut kaydı döndürür
 * (tekrar güvenli; nüfus bir kez artar). Davetle gelen davet edenin yerleşimine yerleşir ve ev sınırı
 * onun için esnektir; davetsiz kayıt dolu yerleşime alınmaz.
 */
export async function kayitOl(depo: Depo, istek: KayitIstegi, simdi: number): Promise<Sonuc<Profil>> {
  const mevcut = await depo.al<Profil>(KAYIT + istek.hesapId);
  if (mevcut) return basarili(mevcut);

  const ad = adDogrula(istek.ad);
  if (!ad.ok) return hata(ad.hata);
  if (istek.cinsiyet !== "erkek" && istek.cinsiyet !== "kadın") return hata("cinsiyet_gecersiz");

  let yerlesimId = istek.yerlesim;
  let davetEden: Profil | undefined;
  if (istek.davet !== undefined) {
    const kod = davetKoduDuzenle(istek.davet);
    if (!kod) return hata("davet_gecersiz");
    const sahip = await depo.al<string>(DAVET + kod);
    davetEden = sahip === undefined ? undefined : await depo.al<Profil>(KAYIT + sahip);
    if (!davetEden) return hata("davet_yok");
    yerlesimId = davetEden.yerlesim;
  }
  const yerlesim = yerlesimId === undefined ? undefined : yerlesimBul(yerlesimId);
  if (!yerlesim) return hata("yerlesim_gecersiz");

  const adSahibi = await depo.al<string>(AD + ad.anahtar);
  if (adSahibi !== undefined && adSahibi !== istek.hesapId) return hata("ad_alinmis");
  // Görünüşte aynı ad (ı/i/l karışması): yeni kayıtların benzerlik dizini ve eski adların bütün karışık biçimleri.
  const benzer = adBenzerlikAnahtari(ad.ad);
  const benzerSahibi = await depo.al<string>(ADB + benzer);
  if (benzerSahibi !== undefined && benzerSahibi !== istek.hesapId) return hata("ad_alinmis");
  const bicimler = benzerAnahtarlar(ad.anahtar).filter((x) => x !== ad.anahtar).map((x) => AD + x);
  for (let i = 0; i < bicimler.length; i += DEPO_TOPLU_SINIR) {
    const bulunan = await depo.alCok<string>(bicimler.slice(i, i + DEPO_TOPLU_SINIR));
    for (const h of bulunan.values()) if (h !== istek.hesapId) return hata("ad_alinmis");
  }

  const nufus = (await depo.al<number>(NUFUS + yerlesim.id)) ?? 0;
  if (!davetEden && nufus >= yerlesim.evKapasite) return hata("yerlesim_dolu");
  // Davet ev sınırını esnetir ama sınırsız değildir (17 Kasım denetimi S6).
  if (davetEden && nufus >= davetliKapasite(yerlesim.evKapasite)) return hata("yerlesim_dolu");

  const profil: Profil = {
    hesapId: istek.hesapId,
    ad: ad.ad,
    cinsiyet: istek.cinsiyet,
    beylik: yerlesim.beylik,
    yerlesim: yerlesim.id,
    dogumAyi: oyunAyi(simdi) - BASLANGIC_YASI * 12,
    olusturma: simdi,
    ...(davetEden ? { davetEden: davetEden.ad } : {}),
  };
  await depo.koy({
    [KAYIT + istek.hesapId]: profil,
    [AD + ad.anahtar]: istek.hesapId,
    [ADB + benzer]: istek.hesapId,
    [NUFUS + yerlesim.id]: nufus + 1,
  });
  return basarili(profil);
}

/**
 * Göç (D1): dünya kaydındaki yerleşimi `kaynak`tan `hedef`e taşır, nüfus sayaçlarını günceller. Tekrar güvenlidir
 * (kayıt zaten hedefteyse aynısını döner). Hedef doluysa `yerlesim_dolu` (kalıcı ret). `geri` iptaldeki dönüştür:
 * kişi eski yerine döndüğü için kapasiteye bakılmaz.
 */
export async function gocKayit(depo: Depo, hesapId: string, kaynak: string, hedef: string, geri = false): Promise<Sonuc<Profil>> {
  const p = await depo.al<Profil>(KAYIT + hesapId);
  if (!p) return hata("profil_yok");
  if (p.yerlesim === hedef) return basarili(p);
  if (p.yerlesim !== kaynak) return hata("gecersiz_istek");
  const y = yerlesimBul(hedef);
  if (!y) return hata("yerlesim_gecersiz");
  const nufusHedef = (await depo.al<number>(NUFUS + hedef)) ?? 0;
  if (!geri && nufusHedef >= y.evKapasite) return hata("yerlesim_dolu");
  const nufusKaynak = (await depo.al<number>(NUFUS + kaynak)) ?? 0;
  const yeni: Profil = { ...p, yerlesim: y.id, beylik: y.beylik };
  await depo.koy({ [KAYIT + hesapId]: yeni, [NUFUS + kaynak]: Math.max(0, nufusKaynak - 1), [NUFUS + hedef]: nufusHedef + 1 });
  return basarili(yeni);
}

/**
 * Hesap silme (src/hesap/silme.ts): dünya kaydı, ad ve benzerlik dizini (yalnız bu hesaba aitse), davet kodu silinir;
 * yerleşim nüfusu bir düşer. Tekrar güvenlidir (kayıt yoksa yalnız kalan davet kodu temizlenir).
 */
export async function dunyaKaydiSil(depo: Depo, hesapId: string): Promise<{ silindi: boolean }> {
  const p = await depo.al<Profil>(KAYIT + hesapId);
  const sil: string[] = [];
  const koy: Record<string, unknown> = {};
  if (p) {
    sil.push(KAYIT + hesapId);
    const anahtar = adAnahtari(p.ad);
    if ((await depo.al<string>(AD + anahtar)) === hesapId) sil.push(AD + anahtar);
    const benzer = adBenzerlikAnahtari(p.ad);
    if ((await depo.al<string>(ADB + benzer)) === hesapId) sil.push(ADB + benzer);
    const nufus = (await depo.al<number>(NUFUS + p.yerlesim)) ?? 0;
    koy[NUFUS + p.yerlesim] = Math.max(0, nufus - 1);
  }
  const kod = await depo.al<string>(DAVET_KODU + hesapId);
  if (kod !== undefined) {
    sil.push(DAVET_KODU + hesapId);
    if ((await depo.al<string>(DAVET + kod)) === hesapId) sil.push(DAVET + kod);
  }
  if (Object.keys(koy).length) await depo.koy(koy);
  if (sil.length) await depo.sil(sil);
  return { silindi: p !== undefined };
}

/** Oyuncunun davet kodu; varsa aynısını döndürür. Kod davet edenin (güncel) yerleşimine götürür. */
export async function davetOlustur(depo: Depo, hesapId: string, rastgele: Rastgele): Promise<Sonuc<{ kod: string }>> {
  if (!(await depo.al<Profil>(KAYIT + hesapId))) return hata("profil_yok");
  const mevcut = await depo.al<string>(DAVET_KODU + hesapId);
  if (mevcut) return basarili({ kod: mevcut });
  for (let deneme = 0; deneme < 8; deneme++) {
    const kod = davetKoduUret(rastgele);
    if ((await depo.al<string>(DAVET + kod)) === undefined) {
      await depo.koy({ [DAVET + kod]: hesapId, [DAVET_KODU + hesapId]: kod });
      return basarili({ kod });
    }
  }
  return hata("sunucu_hatasi");
}

export async function davetCoz(depo: Depo, ham: unknown): Promise<Sonuc<DavetBilgisi>> {
  const kod = davetKoduDuzenle(ham);
  if (!kod) return hata("davet_gecersiz");
  const sahip = await depo.al<string>(DAVET + kod);
  const profil = sahip === undefined ? undefined : await depo.al<Profil>(KAYIT + sahip);
  if (!profil) return hata("davet_yok");
  return basarili({ kod, yerlesim: profil.yerlesim, beylik: profil.beylik, davetEden: profil.ad });
}

/** Yönetim: ada (Türkçe büyük/küçük harf duyarsız) ya da hesap kimliğine göre kayıtlı profil. */
export async function oyuncuBul(depo: Depo, sorgu: { ad?: unknown; hesap?: unknown }): Promise<Sonuc<Profil>> {
  let hesapId: string | undefined;
  if (typeof sorgu.ad === "string" && sorgu.ad.length > 0 && sorgu.ad.length <= 64) {
    hesapId = await depo.al<string>(AD + adAnahtari(sorgu.ad));
  } else if (typeof sorgu.hesap === "string" && sorgu.hesap.length > 0 && sorgu.hesap.length <= 128) {
    hesapId = sorgu.hesap;
  } else {
    return hata("gecersiz_istek");
  }
  const profil = hesapId === undefined ? undefined : await depo.al<Profil>(KAYIT + hesapId);
  return profil ? basarili(profil) : hata("kisi_yok");
}

const NABIZ = "nabiz:"; // + yerleşim → { b: boş meslek, h: han ziyaretçisi, ay }
/** [PARAMETRE] Nabzı bu kadar ay eski olan yerleşim için han ziyaretçisi 0 sayılır (bayat bilgi öneriyi yanıltmasın). */
export const NABIZ_ESKIME_AY = 4;

/** YerlesimDO nabzı (iç ileti): yerleşim seçimi önerisi için. Sayılar sınırlı tamsayı olmalı. */
export async function yerlesimNabizYaz(depo: Depo, yerlesim: unknown, bosMeslek: unknown, hanZiyaretci: unknown, simdi: number): Promise<Sonuc<{ tamam: true }>> {
  if (typeof yerlesim !== "string" || !yerlesimBul(yerlesim)) return hata("yerlesim_gecersiz");
  const tamsayi = (x: unknown) => typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= 10_000;
  if (!tamsayi(bosMeslek) || !tamsayi(hanZiyaretci)) return hata("gecersiz_istek");
  await depo.koy({ [NABIZ + yerlesim]: { b: bosMeslek, h: hanZiyaretci, ay: oyunAyi(simdi) } });
  return basarili({ tamam: true });
}

/** GET /v1/dunya: saat + beylikler ve yerleşimlerin doluluğu ve nabzı (yerleşim önerisi). */
export async function dunyaOzeti(depo: Depo, simdi: number): Promise<DunyaOzeti> {
  const anahtarlar = BEYLIKLER.flatMap((b) => b.yerlesimler.map((y) => NUFUS + y.id));
  const nufuslar = await depo.alCok<number>(anahtarlar);
  const nabizlar = await depo.alCok<{ b: number; h: number; ay: number }>(BEYLIKLER.flatMap((b) => b.yerlesimler.map((y) => NABIZ + y.id)));
  const ay = oyunAyi(simdi);
  return {
    saat: { simdi, oyunAyi: ay, ...takvim(ay), sonrakiDonum: sonrakiDonum(simdi) },
    beylikler: BEYLIKLER.map((b) => ({
      id: b.id,
      ad: b.ad,
      yerlesimler: b.yerlesimler.map((y) => ({
        id: y.id,
        ad: y.ad,
        tur: y.tur,
        evKapasite: y.evKapasite,
        npc: y.npc,
        nufus: nufuslar.get(NUFUS + y.id) ?? 0,
        bosMeslek: nabizlar.get(NABIZ + y.id)?.b ?? MESLEK_IDLERI.length,
        hanZiyaretci: (() => {
          const n = nabizlar.get(NABIZ + y.id);
          return n && oyunAyi(simdi) - n.ay <= NABIZ_ESKIME_AY ? n.h : 0;
        })(),
      })),
    })),
  };
}
