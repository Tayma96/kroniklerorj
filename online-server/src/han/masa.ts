// Masa çekirdeği: koltuk, sıra, sohbet yayını, yerel sessize alma, masa başı yetkileri, rapor.
// Workers'a bağlı değildir: soketler `MasaSoketi` arayüzüyle gelir (DO'da hibernation WebSocket'i, testte sahte).
// Durum soket eklerindedir (bağlı olanlar gerçeğin kaynağıdır); sohbet metni hiçbir eke ya da depoya yazılmaz.
// Faz 16 ses: yayın kimlikleri de soket ekindedir; masadan çıkan, kalkan, susturulan ya da sesi kesilenin yayını
// `sesKapat` ile SFU'da hemen kapatılır (ses verisi buradan geçmez, kaydedilmez).

import { hata, type Basarisiz, type HataKodu, type Sonuc } from "../tipler.ts";
import { ACIKLAMA_EN_UZUN } from "../yonetim/sikayet.ts";
import { hesapIdCoz } from "../yonetim/yaptirim.ts";
import type { EngelSorgusu } from "./engel-kopru.ts";
import type { HanciIslemi } from "./hanci.ts";
import { gorunenNpc, type NpcMudavim } from "./npc-mudavim.ts";
import {
  AYAKTA_EN_COK,
  CERCEVE_EN_BUYUK,
  DAVET_EN_COK,
  ILETI_PENCERESI_MS,
  ILETI_SINIRI,
  iletiMetniCoz,
  iletiSiniri,
  KAPANIS,
  KOLTUK_SAYISI,
  KOMUT_SINIRI,
  pencereSay,
  SESSIZ_EN_COK,
  surer,
  VARSAYILAN_AYAR,
} from "./kurallar.ts";
import {
  atismaBaslat,
  atismaGorunumu,
  atismaKapat,
  etkinlikDenetle,
  kitaKaydet,
  kitaMetniCoz,
  KITA_EN_UZUN,
  oylamaTamam,
  atismaSonucu,
  oyVer,
  sahneAc,
  sahneGorunumu,
  sahneKapatabilir,
  sahneSozIste,
  sahneSozVer,
  sahneYazabilir,
  type Etkinlik,
  type Oturan,
} from "./sahne.ts";
import { MASA_BASI_AYARLARI, MASA_BASI_TURLERI } from "./tipler.ts";
import { oyunGorunumu, oyunMesgul, type MasaOyunu } from "./oyun/cati.ts";
import { OYUN_KOMUTLARI, bayatOyunuKaldir, oyunDenetleYayinla, oyunKomutu } from "./oyun/masa-oyun.ts";
import type {
  AtismaSonucu,
  IstemciIletisi,
  MasaAyari,
  MasaBileti,
  MasaGorunumu,
  MasaIcOzeti,
  MasaOlayi,
  Plaka,
  SesDurumu,
  SoketEki,
  SunucuIletisi,
} from "./tipler.ts";
import type { HesapYaptirimi } from "../tipler.ts";

export interface MasaSoketi {
  ek(): SoketEki | null;
  ekYaz(e: SoketEki): void;
  gonder(v: SunucuIletisi): void;
  kapat(kod: number, neden: string): void;
}

/** Hesabın masadaki son ileti (hz) ve komut (kz) pencereleri. */
export interface HizIzi {
  hz?: { pencere: number; sayi: number };
  kz?: { pencere: number; sayi: number };
}

export interface MasaBaglami {
  masa: string;
  no: number;
  /** Bu anda bağlı soketler. */
  soketler: readonly MasaSoketi[];
  ayar: MasaAyari;
  /** H2: masa ayarını kalıcı yazar (DO bellekte hemen günceller, depoya yazımı işlem sonunda bekler). */
  ayarYaz(ayar: MasaAyari): void;
  simdi: number;
  engelliMi: EngelSorgusu;
  /** Y1 şikâyet kuyruğuna (HesapDO "sikayet" yolu, /v1/sikayet ile aynı kurallar). */
  rapor(kim: string, govde: Record<string, unknown>, kanit?: readonly { m: string; z: number }[]): Promise<Sonuc<unknown>>;
  /** Şikâyet kanıtı: gönderilen (filtreden geçmiş) iletiyi hesabın son iletileri halkasına yazar (DO belleği). */
  kanitYaz?(hesap: string, metin: string, zaman: number): void;
  /** Hesabın son iletileri (şikâyete eklenir; en çok KANIT_EN_COK). */
  kanitAl?(hesap: string): readonly { m: string; z: number }[];
  /**
   * Güvenlik O3: kapanan bağlantının ileti/komut hız pencereleri hesap başına saklanır ki kopup yeniden bağlanmak kovayı
   * sıfırlamasın (DO belleği; pencere ILETI_PENCERESI_MS kısa olduğundan hibernasyonda kaybı sınırı gevşetmez).
   */
  hizYaz?(hesap: string, d: HizIzi): void;
  hizAl?(hesap: string): HizIzi | undefined;
  /** Masa başının (ya da `hanci` ile hancının) çıkarması: olay ve dönüş yasağı yazılır, Y1 kaydına düşer. */
  atma(kim: string, hedef: string, katilim: string[], hanci?: boolean): Promise<MasaOlayi>;
  /**
   * Hancı moderasyonu kapısı (src/han/hanci.ts): yapanın bu handa masa yetkisi taze okunur, hedef (varsa) başka bir han
   * yetkilisi ya da korunan hesap (kurucu/moderatör) olamaz, hız sınırı sayılır. Yoksa hancı yolu kapalıdır.
   */
  hanci?(kim: string, hedef: string | undefined, tur: HanciIslemi): Promise<Sonuc<unknown>>;
  /** Hancı işlemini yönetim paneli kaydına yazar (en iyi çaba; atma kendi kaydını `atma` ile yazar). */
  hanciKaydet?(kim: string, hedef: string, tur: HanciIslemi): void;
  /** Boş masada görünecek NPC müdavim adayları (DO dilim başına yerleşimden alır; yoksa boş). */
  npc?: readonly NpcMudavim[];
  /** Faz 16: sunucuda Realtime yapılandırılmış mı (yoksa ses kapalı). */
  sesYapilandi?: boolean;
  /** Faz 16: yayın izini SFU'da zorla kapatır (en iyi çaba; DO işlem sonunda bekler). */
  sesKapat?(oturum: string, mid: string): void;
  /** H8: masadaki sahne ya da atışma (DO depodan yükler; yoksa undefined). */
  etkinlik?: Etkinlik;
  /** H8: etkinliği kalıcı yazar (undefined: siler). DO bellekte hemen günceller, depoya işlem sonunda yazar. */
  etkinlikYaz?(e: Etkinlik | undefined): void;
  /** H8: atışma sonuçlandı (kazandı/berabere/hükümsüz): masa olayı yazılır, kazanan(lar) yerleşimde anılır. */
  anil?(sonuc: AtismaSonucu, katilim: string[]): void;
  /** Masa oyunu (DO depodan yükler; yoksa undefined). src/han/oyun/. */
  oyun?: MasaOyunu;
  /** Masa oyununu kalıcı yazar (undefined: siler). */
  oyunYaz?(o: MasaOyunu | undefined): void;
  /** Oyun tohumu üreticisi (testte sabit; yoksa crypto). */
  tohumUret?(): string;
}

export interface Kayit {
  soket: MasaSoketi;
  ek: SoketEki;
}

export function kayitlar(soketler: readonly MasaSoketi[]): Kayit[] {
  const r: Kayit[] = [];
  for (const soket of soketler) {
    const ek = soket.ek();
    if (ek && !ek.x) r.push({ soket, ek });
  }
  return r;
}

function plaka(ek: SoketEki): Plaka {
  return { hesap: ek.h, ad: ek.a, ...(ek.cf ? { cerceve: ek.cf } : {}), ...(ek.bl ? { balon: ek.bl } : {}), ...(ek.su ? { masaSusu: ek.su } : {}), ...(ek.md ? { mudavim: true as const } : {}), ...(ek.oz ? { ozan: true as const } : {}), ...(ek.ki ? { kisi: ek.ki } : {}), ...(typeof ek.nm === "number" ? { nam: ek.nm } : {}), ...(ek.hc ? { hanci: true as const } : {}) };
}

/** Oturanlar koltuk sırasıyla. */
export function oturanlar(tum: readonly Kayit[]): { hesap: string; koltuk: number; o: number | null }[] {
  return tum
    .filter((r) => r.ek.k !== null)
    .map((r) => ({ hesap: r.ek.h, koltuk: r.ek.k as number, o: r.ek.o }))
    .sort((a, b) => a.koltuk - b.koltuk);
}

/** Masa başı: en eski oturan (eşitlikte küçük koltuk). */
export function masaBasi(tum: readonly Kayit[]): string | null {
  let enIyi: SoketEki | undefined;
  for (const { ek } of tum) {
    if (ek.k === null) continue;
    if (!enIyi || (ek.o ?? 0) < (enIyi.o ?? 0) || ((ek.o ?? 0) === (enIyi.o ?? 0) && ek.k < (enIyi.k ?? 0))) enIyi = ek;
  }
  return enIyi?.h ?? null;
}

function siradakiler(tum: readonly Kayit[]): Kayit[] {
  return tum
    .filter((r) => r.ek.k === null && r.ek.s !== null)
    .sort((a, b) => (a.ek.s as number) - (b.ek.s as number) || (a.ek.h < b.ek.h ? -1 : 1));
}

export function gorunum(no: number, tum: readonly Kayit[], ayar: MasaAyari, npc?: readonly NpcMudavim[]): MasaGorunumu {
  const koltuklar: (Plaka | null)[] = Array.from({ length: KOLTUK_SAYISI }, () => null);
  for (const { ek } of tum) if (ek.k !== null && ek.k < KOLTUK_SAYISI) koltuklar[ek.k] = plaka(ek);
  // Boş masa: NPC müdavimler oturan gerçek oyuncu sayısına göre görünür (koltuk tutmazlar).
  const npcler = gorunenNpc(npc, koltuklar.filter((k) => k !== null).length);
  return {
    no,
    koltuklar,
    masaBasi: masaBasi(tum),
    sira: siradakiler(tum).map((r) => plaka(r.ek)),
    ayakta: tum.filter((r) => r.ek.k === null).length,
    ayar: { ...ayar },
    ...(npcler.length ? { npc: npcler } : {}),
  };
}

/** İç özet: `oturanlar` yalnız HesapDO'nun tanıdık sayımı içindir (istemciye yalnız sayı gider). */
export function ozet(no: number, tum: readonly Kayit[], ayar: MasaAyari): MasaIcOzeti {
  const oturanHesaplar = oturanlar(tum).map((o) => o.hesap);
  const oturan = oturanHesaplar.length;
  return { no, oturan, ayakta: tum.length - oturan, sira: siradakiler(tum).length, ayar: { ...ayar }, oturanlar: oturanHesaplar };
}

function yayinla(tum: readonly Kayit[], ileti: SunucuIletisi): void {
  for (const r of tum) r.soket.gonder(ileti);
}

function durumYayinla(b: MasaBaglami, tum: readonly Kayit[]): void {
  yayinla(tum, { t: "durum", masa: gorunum(b.no, tum, b.ayar, b.npc) });
}

// ---------------------------------------------------------------- H8 sahne ve atışma

function oturanListesi(tum: readonly Kayit[]): Oturan[] {
  return oturanlar(tum).map((x) => ({ hesap: x.hesap, o: x.o }));
}

/** Etkinliği değiştirir, kalıcı yazar ve yayınlar; atışma bittiyse sonucu yayınlar ve (iptal değilse) anar. */
function etkinlikGuncelle(b: MasaBaglami, tum: readonly Kayit[], yeni: Etkinlik | undefined, son?: AtismaSonucu): void {
  const eski = b.etkinlik;
  b.etkinlik = yeni;
  b.etkinlikYaz?.(yeni);
  const tur = yeni?.tur ?? eski?.tur;
  if (tur === "sahne") yayinla(tum, { t: "sahne", sahne: yeni?.tur === "sahne" ? sahneGorunumu(yeni) : null });
  else if (tur === "atisma") yayinla(tum, { t: "atisma", atisma: yeni?.tur === "atisma" ? atismaGorunumu(yeni) : null, ...(son ? { son } : {}) });
  if (son && son.sonuc !== "iptal") b.anil?.(son, oturanlar(tum).map((o) => o.hesap));
}

/** Oturma düzeni değişince ya da DO uyanınca: geçersiz kalan sahne/atışma düşer (yarım kilit kalmaz). */
export function etkinlikDenetleYayinla(b: MasaBaglami, tum: readonly Kayit[]): void {
  if (!b.etkinlik) return;
  const r = etkinlikDenetle(b.etkinlik, oturanListesi(tum));
  if (r.degisti) etkinlikGuncelle(b, tum, r.durum, r.sonuc);
}

/** Atışma teklifi kabul edildi (eylem "kabul", teklifTur "atisma"): a teklif eden, b kabul eden; ilk kıta a'nın. */
export function atismaBaslatYayinla(b: MasaBaglami, kabul: MasaOlayi): boolean {
  if (kabul.tur !== "kabul" || kabul.teklifTur !== "atisma" || !kabul.hedef || kabul.olay === undefined) return false;
  const tum = kayitlar(b.soketler);
  etkinlikDenetleYayinla(b, tum);
  if (b.etkinlik || bayatOyunuKaldir(b, tum)) return false;
  etkinlikGuncelle(b, tum, atismaBaslat(kabul.olay, kabul.hedef, kabul.kim, oturanListesi(tum)));
  return true;
}

// ---------------------------------------------------------------- ses (Faz 16)

/** Masanın ses durumu: yayındakiler (yalnız oturanlar), konuşanlar, sesi kesilenler, söz isteyenler. */
export function sesDurumu(b: Pick<MasaBaglami, "ayar" | "sesYapilandi">, tum: readonly Kayit[]): SesDurumu {
  const acik = b.sesYapilandi === true && b.ayar.sesli;
  const yayinda = tum
    .filter((r) => r.ek.k !== null && r.ek.ses?.i)
    .sort((a, c) => (a.ek.k as number) - (c.ek.k as number));
  return {
    acik,
    ...(acik ? {} : { neden: b.sesYapilandi === true ? ("masa_sessiz" as const) : ("yapilandirilmadi" as const) }),
    yayin: yayinda.map((r) => ({ hesap: r.ek.h, iz: r.ek.ses?.i as string })),
    konusan: yayinda.filter((r) => r.ek.ses?.k).map((r) => r.ek.h),
    kapali: tum.filter((r) => r.ek.sm).map((r) => r.ek.h),
    soz: tum
      .filter((r) => r.ek.k === null && r.ek.si !== undefined)
      .sort((a, c) => (a.ek.si as number) - (c.ek.si as number))
      .map((r) => plaka(r.ek)),
  };
}

export function sesYayinla(b: MasaBaglami, tum: readonly Kayit[]): void {
  yayinla(tum, { t: "sesDurum", ses: sesDurumu(b, tum) });
}

/** Eki değiştirir (yazmaz): yayın varsa SFU'da kapatılır. Yayın vardıysa true. */
export function yayiniKes(b: Pick<MasaBaglami, "sesKapat">, ek: SoketEki): boolean {
  const s = ek.ses;
  if (!s?.i) return false;
  if (s.d) b.sesKapat?.(s.o, s.d);
  delete s.i;
  delete s.d;
  delete s.k;
  return true;
}

/** Ekte ses ile ilgili bir şey var mı (çıkınca sesDurum yayını gerekir). */
function sesliEk(ek: SoketEki): boolean {
  return Boolean(ek.ses?.i || ek.sm || ek.si !== undefined);
}

function hataGonder(soket: MasaSoketi, kod: HataKodu, istek?: string, bitis?: number | null): void {
  soket.gonder({ t: "hata", hata: kod, ...(istek ? { istek } : {}), ...(bitis !== undefined ? { bitis } : {}) });
}

/** Boşalan koltuğa sıranın başındakini oturtur (kilitli masada sıra ilerlemez). */
function siradanOturt(b: Pick<MasaBaglami, "ayar">, kalan: readonly Kayit[], koltuk: number, simdi: number): void {
  if (b.ayar.kilitli || kalan.some((r) => r.ek.k === koltuk)) return;
  // H9: özel masada sıradan yalnız davetli oturur (davetsizler sırada bekler).
  const bas = siradakiler(kalan).find((r) => oturabilir(b.ayar, r.ek.h));
  if (!bas) return;
  bas.ek.k = koltuk;
  bas.ek.o = simdi;
  bas.ek.s = null;
  bas.soket.ekYaz(bas.ek);
}

/** Verilen kayıtları masadan çıkarır (soketi kapatır), koltuklarını sıraya devreder, durumu yayınlar. */
function cikar(b: MasaBaglami, cikanlar: readonly Kayit[], kalan: readonly Kayit[], kod: number, neden: string): void {
  let ses = false;
  for (const r of cikanlar) {
    const koltuk = r.ek.k;
    if (sesliEk(r.ek)) ses = true;
    yayiniKes(b, r.ek);
    delete r.ek.ses;
    r.ek.x = 1;
    r.ek.k = null;
    r.ek.s = null;
    r.soket.ekYaz(r.ek);
    r.soket.kapat(kod, neden);
    if (koltuk !== null) siradanOturt(b, kalan, koltuk, b.simdi);
  }
  if (ayarSifirla(b, kalan)) ses = true;
  durumYayinla(b, kalan);
  if (ses) sesYayinla(b, kalan);
  etkinlikDenetleYayinla(b, kalan);
  oyunDenetleYayinla(b, kalan);
}

/** H9: kilitli masada kimse, özel masada yalnız davetli yeni oturabilir. */
export function oturabilir(ayar: MasaAyari, hesap: string): boolean {
  if (ayar.kilitli) return false;
  return ayar.tur !== "ozel" || (ayar.davet ?? []).includes(hesap);
}

/** Kilit açıkken bütün boş koltuklara sıradakileri oturtur. */
function bosKoltuklariDoldur(b: Pick<MasaBaglami, "ayar" | "simdi">, tum: readonly Kayit[]): void {
  for (let i = 0; i < KOLTUK_SAYISI; i++) siradanOturt(b, tum, i, b.simdi);
}

/**
 * H2: son oturan da kalktıysa masa başı ayarları (kavga yasağı, kilit, sessizlik) varsayılana döner (boş masa kilitli
 * ya da sessiz kalamaz); hancının alanları (tür, açık) korunur. Ses durumu değiştiyse true.
 */
function ayarSifirla(b: Pick<MasaBaglami, "ayar" | "ayarYaz" | "simdi">, kalan: readonly Kayit[]): boolean {
  if (oturanlar(kalan).length > 0) return false;
  const ozel = b.ayar.tur === "ozel" || (b.ayar.davet?.length ?? 0) > 0;
  // Hancı kilidi masa boşalınca da sürer (hancı açar).
  const kilit = b.ayar.hk ? true : VARSAYILAN_AYAR.kilitli;
  if (!ozel && !b.ayar.sahneYasak && b.ayar.kilitli === kilit && MASA_BASI_AYARLARI.every((a) => a === "kilitli" || b.ayar[a] === VARSAYILAN_AYAR[a])) return false;
  const sesDegisti = b.ayar.sesli !== VARSAYILAN_AYAR.sesli;
  // H9: özel masa açığa döner, davetler silinir (meclis/tüccar türüne masa başı dokunamaz, korunur). H8 sahne yasağı da.
  const { davet: _davet, sahneYasak: _sahne, ...kalanAyar } = b.ayar;
  b.ayar = {
    ...kalanAyar,
    ...(b.ayar.tur === "ozel" ? { tur: "acik" as const } : {}),
    kavgaYasak: VARSAYILAN_AYAR.kavgaYasak,
    kilitli: kilit,
    sesli: VARSAYILAN_AYAR.sesli,
  };
  b.ayarYaz(b.ayar);
  bosKoltuklariDoldur(b, kalan);
  return sesDegisti;
}

// ---------------------------------------------------------------- bağlantı

/** Bağlanmadan önce: uzaklaştırma, masa başının çıkarması, kapalı masa, kalabalık. */
export function baglanmaEngeli(
  b: Pick<MasaBaglami, "soketler" | "ayar" | "simdi">,
  bilet: MasaBileti,
  atmaBitis: number | undefined,
): Basarisiz | undefined {
  if (surer(bilet.yt.uzaklastirma, b.simdi)) return { ok: false, hata: "uzaklastirildi", bitis: bilet.yt.uzaklastirma.bitis };
  if (atmaBitis !== undefined && atmaBitis > b.simdi) return { ok: false, hata: "atildi", bitis: atmaBitis };
  if (!b.ayar.acik) return hata("masa_kapali");
  const digerleri = kayitlar(b.soketler).filter((r) => r.ek.h !== bilet.plaka.hesap);
  if (digerleri.length >= KOLTUK_SAYISI + AYAKTA_EN_COK) return hata("masa_kalabalik");
  return undefined;
}

/** Yeni bağlantı: aynı hesabın eski bağlantısı varsa koltuğu ve sessize alma listesi devralınır, eskisi kapanır. */
export function baglan(b: MasaBaglami, yeni: MasaSoketi, bilet: MasaBileti): void {
  const tum = kayitlar(b.soketler).filter((r) => r.soket !== yeni);
  const eski = tum.filter((r) => r.ek.h === bilet.plaka.hesap);
  const ek: SoketEki = { m: bilet.masa, no: bilet.no, h: bilet.plaka.hesap, a: bilet.plaka.ad, ...(bilet.plaka.cerceve ? { cf: bilet.plaka.cerceve } : {}), ...(bilet.plaka.balon ? { bl: bilet.plaka.balon } : {}), ...(bilet.plaka.masaSusu ? { su: bilet.plaka.masaSusu } : {}), ...(bilet.plaka.mudavim ? { md: 1 as const } : {}), ...(bilet.ho !== undefined ? { ho: bilet.ho } : {}), k: null, o: null, s: null, sus: [], yt: bilet.yt };
  const once = eski[0];
  // O3: hız pencereleri açık eski bağlantıdan, yoksa kapanmış bağlantının hesap izinden devralınır.
  const hizIzi: HizIzi | undefined = once ? { hz: once.ek.hz, kz: once.ek.kz } : b.hizAl?.(ek.h);
  if (hizIzi?.hz) ek.hz = hizIzi.hz;
  if (hizIzi?.kz) ek.kz = hizIzi.kz;
  if (once) {
    ek.k = once.ek.k;
    ek.o = once.ek.o;
    ek.s = once.ek.s;
    ek.sus = once.ek.sus;
    if (once.ek.sm) ek.sm = 1;
    if (once.ek.smh) ek.smh = 1;
    if (once.ek.si !== undefined) ek.si = once.ek.si;
  }
  if (bilet.plaka.ozan) ek.oz = 1;
  if (bilet.plaka.hanci) ek.hc = 1;
  if (bilet.plaka.kisi) ek.ki = bilet.plaka.kisi;
  if (typeof bilet.plaka.nam === "number") ek.nm = bilet.plaka.nam;
  let sesDegisti = false;
  for (const r of eski) {
    // Eski bağlantının yayını yeni bağlantıya geçmez (yeni WebRTC bağlantısı kurulur): SFU'da kapatılır.
    if (yayiniKes(b, r.ek)) sesDegisti = true;
    delete r.ek.ses;
    r.ek.x = 1;
    r.soket.ekYaz(r.ek);
    r.soket.kapat(KAPANIS.baskaBaglanti, "baska_baglanti");
  }
  yeni.ekYaz(ek);
  const digerleri = tum.filter((r) => r.ek.h !== ek.h);
  const hepsi = [...digerleri, { soket: yeni, ek }];
  const sus = surer(ek.yt.susturma, b.simdi) ? { bitis: ek.yt.susturma.bitis } : null;
  const masa = gorunum(b.no, hepsi, b.ayar, b.npc);
  const e = b.etkinlik;
  // Yeni hesabın (24 sa) atışma kıtası sınırı istemciye gider (yalnız tam sınırdan kısaysa).
  const kitaEnCok = Math.min(KITA_EN_UZUN, iletiSiniri(ek.ho, b.simdi) * 2);
  yeni.gonder({
    t: "hosgeldin",
    ben: plaka(ek),
    susturma: sus,
    masa,
    ses: sesDurumu(b, hepsi),
    ...(kitaEnCok < KITA_EN_UZUN ? { kitaEnCok } : {}),
    ...(e?.tur === "sahne" ? { sahne: sahneGorunumu(e) } : {}),
    ...(e?.tur === "atisma" ? { atisma: { ...atismaGorunumu(e), ...(kitaEnCok < KITA_EN_UZUN ? { kitaEnCok } : {}) } } : {}),
    // Yeniden bağlanan oyuncu kendi gizli bilgisini (zar) yeniden alır; başkası yalnız açık görünümü.
    ...(b.oyun ? { oyun: oyunGorunumu(b.oyun, ek.h, b.simdi) } : {}),
  });
  yayinla(digerleri, { t: "durum", masa });
  if (sesDegisti) sesYayinla(b, digerleri);
}

/** Bağlantı kapandı (ya da hata verdi). */
export function ayril(b: MasaBaglami, giden: MasaSoketi): void {
  const ek = giden.ek();
  if (!ek || ek.x) return;
  if (ek.hz || ek.kz) b.hizYaz?.(ek.h, { ...(ek.hz ? { hz: ek.hz } : {}), ...(ek.kz ? { kz: ek.kz } : {}) });
  const kalan = kayitlar(b.soketler).filter((r) => r.soket !== giden && r.ek.h !== ek.h);
  cikar(b, [{ soket: giden, ek }], kalan, 1000, "ayrildi");
}

/** Hesabın bu masadaki bağlantılarını kapatır (başka masaya geçti, uzaklaştırıldı). Bulunduysa true. */
export function hesabiCikar(b: MasaBaglami, hesap: string, kod: number, neden: string): boolean {
  const tum = kayitlar(b.soketler);
  const cikanlar = tum.filter((r) => r.ek.h === hesap);
  if (cikanlar.length === 0) return false;
  cikar(b, cikanlar, tum.filter((r) => r.ek.h !== hesap), kod, neden);
  return true;
}

/** Y1 yaptırımı bağlantı sürerken değişti: eke yazılır; uzaklaştırma bağlantıyı keser. */
export function yaptirimGuncelle(b: MasaBaglami, hesap: string, durum: HesapYaptirimi): void {
  const bulunan = kayitlar(b.soketler).filter((r) => r.ek.h === hesap);
  let ses = false;
  for (const r of bulunan) {
    r.ek.yt = durum;
    // Y1 susturması sesi de keser: yayın hemen kapanır.
    if (surer(durum.susturma, b.simdi) && yayiniKes(b, r.ek)) ses = true;
    r.soket.ekYaz(r.ek);
  }
  if (ses) sesYayinla(b, kayitlar(b.soketler));
  if (bulunan.length > 0 && surer(durum.uzaklastirma, b.simdi)) {
    hesabiCikar(b, hesap, KAPANIS.uzaklastirildi, "uzaklastirildi");
  }
}

// ---------------------------------------------------------------- istemci iletileri

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Kaynağın taze ekiyle birlikte bütün bağlı kayıtlar. */
function tumu(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki): Kayit[] {
  return [...kayitlar(b.soketler).filter((r) => r.soket !== kaynak && r.ek.h !== ek.h), { soket: kaynak, ek }];
}

export async function iletiIsle(b: MasaBaglami, kaynak: MasaSoketi, ham: string | ArrayBuffer): Promise<void> {
  const ek = kaynak.ek();
  if (!ek || ek.x) return;
  if (typeof ham !== "string") return hataGonder(kaynak, "gecersiz_istek");
  if (ham.length > CERCEVE_EN_BUYUK) return hataGonder(kaynak, "govde_buyuk");
  const komut = pencereSay(ek.kz, b.simdi, KOMUT_SINIRI, ILETI_PENCERESI_MS);
  ek.kz = komut.durum;
  kaynak.ekYaz(ek);
  if (!komut.izin) return hataGonder(kaynak, "hiz_siniri");
  let v: unknown;
  try {
    v = JSON.parse(ham);
  } catch {
    return hataGonder(kaynak, "gecersiz_istek");
  }
  if (!nesneMi(v) || typeof v.t !== "string") return hataGonder(kaynak, "gecersiz_istek");
  const ileti = v as IstemciIletisi & Record<string, unknown>;
  const sonuc = await komutIsle(b, kaynak, ek, ileti);
  if (sonuc) hataGonder(kaynak, sonuc.hata, ileti.t, sonuc.bitis);
}

async function komutIsle(
  b: MasaBaglami,
  kaynak: MasaSoketi,
  ek: SoketEki,
  ileti: IstemciIletisi & Record<string, unknown>,
): Promise<Basarisiz | undefined> {
  // H8: DO uyanışından sonra ya da kapanış olayı kaçtıysa geçersiz sahne/atışma burada düşer.
  if (b.etkinlik) etkinlikDenetleYayinla(b, tumu(b, kaynak, ek));
  // Masa oyunu: dönen oyuncunun "yok" işareti silinir, kalkan bekleme listesinden düşer.
  if (b.oyun) oyunDenetleYayinla(b, tumu(b, kaynak, ek));
  if (OYUN_KOMUTLARI.has(ileti.t)) return oyunKomutu(b, kaynak, ek, ileti, tumu(b, kaynak, ek));
  switch (ileti.t) {
    case "otur":
      return otur(b, kaynak, ek, ileti.koltuk);
    case "kalk":
      return kalk(b, kaynak, ek);
    case "yaz":
      return yaz(b, kaynak, ek, ileti.metin);
    case "sustur":
    case "susturKaldir":
      return sessiz(kaynak, ek, ileti.hedef, ileti.t === "sustur");
    case "at":
      return at(b, kaynak, ek, ileti.hedef);
    case "oneAl":
      return oneAl(b, kaynak, ek, ileti.hedef);
    case "rapor":
      return rapor(b, kaynak, ek, ileti);
    case "konus":
      return konus(b, kaynak, ek, ileti.acik);
    case "sesKapat":
    case "sesAc":
      return sesKes(b, kaynak, ek, ileti.hedef, ileti.t === "sesKapat");
    case "sozIste":
    case "sozGeri":
      return sozIste(b, kaynak, ek, ileti.t === "sozIste");
    case "sozVer":
      return sozVer(b, kaynak, ek, ileti.hedef, ileti.kabul !== false);
    case "ayar":
      return ayarDegistir(b, kaynak, ek, ileti);
    case "davet":
      return davetEt(b, kaynak, ek, ileti.hedef, ileti.kaldir === true);
    case "sahneAc":
      return sahneyiAc(b, kaynak, ek);
    case "sahneKapat":
      return sahneyiKapat(b, kaynak, ek);
    case "kita":
      return kita(b, kaynak, ek, ileti.metin);
    case "oy":
      return oy(b, kaynak, ek, ileti.hedef);
    case "atismaKapat":
      return atismayiKapat(b, kaynak, ek);
    default:
      return hata("gecersiz_istek");
  }
}

function otur(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, koltuk: unknown): Basarisiz | undefined {
  if (ek.k !== null) return hata("zaten_oturuyor");
  // H2: kilitli masada yeni kimse oturamaz ve sıraya giremez (ayakta dinleme sürer). H9: özel masada yalnız davetli.
  if (b.ayar.kilitli) return hata("masa_kilitli");
  if (!oturabilir(b.ayar, ek.h)) return hata("davet_gerekli");
  const tum = tumu(b, kaynak, ek);
  const dolu = new Set(oturanlar(tum).map((o) => o.koltuk));
  let secilen: number | undefined;
  if (koltuk !== undefined && koltuk !== null) {
    if (typeof koltuk !== "number" || !Number.isInteger(koltuk) || koltuk < 0 || koltuk >= KOLTUK_SAYISI) {
      return hata("gecersiz_istek");
    }
    if (dolu.has(koltuk)) return hata("koltuk_dolu");
    secilen = koltuk;
  } else {
    for (let i = 0; i < KOLTUK_SAYISI; i++) {
      if (!dolu.has(i)) {
        secilen = i;
        break;
      }
    }
  }
  if (secilen === undefined) {
    // Masa dolu: sıraya girer (ilk gelen ilk oturur; masa başı yalnız sırayı öne alabilir).
    if (ek.s === null) ek.s = b.simdi;
  } else {
    ek.k = secilen;
    ek.o = b.simdi;
    ek.s = null;
  }
  const soz = ek.k !== null && ek.si !== undefined;
  if (soz) delete ek.si;
  kaynak.ekYaz(ek);
  durumYayinla(b, tum);
  if (soz) sesYayinla(b, tum);
  return undefined;
}

function kalk(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  if (ek.k !== null) {
    const koltuk = ek.k;
    ek.k = null;
    ek.o = null;
    // Ayakta yayın yok: kalkanın mikrofonu kapanır (dinlemeye devam eder).
    const ses = yayiniKes(b, ek);
    kaynak.ekYaz(ek);
    if (ses) sesYayinla(b, tum);
    siradanOturt(
      b,
      tum.filter((r) => r.soket !== kaynak),
      koltuk,
      b.simdi,
    );
  } else if (ek.s !== null) {
    ek.s = null;
    kaynak.ekYaz(ek);
  } else {
    return hata("oturmuyor");
  }
  const ses = ayarSifirla(b, tum);
  durumYayinla(b, tum);
  if (ses) sesYayinla(b, tum);
  etkinlikDenetleYayinla(b, tum);
  oyunDenetleYayinla(b, tum);
  return undefined;
}

async function yaz(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown): Promise<Basarisiz | undefined> {
  if (ek.k === null) return hata("oturmuyor");
  if (surer(ek.yt.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: ek.yt.susturma.bitis };
  // H8: atışmanın kıta aşamasında kimse serbest yazamaz; sahnede yalnız anlatıcı ve söz verilenler yazar.
  const e = b.etkinlik;
  if (e?.tur === "atisma" && !e.oylama) return hata("atisma_suruyor");
  if (e?.tur === "sahne" && !sahneYazabilir(e, ek.h)) return hata("soz_verilmedi");
  const metin = iletiMetniCoz(ham, iletiSiniri(ek.ho, b.simdi));
  if (!metin.ok) return metin;
  const hiz = pencereSay(ek.hz, b.simdi, ILETI_SINIRI, ILETI_PENCERESI_MS);
  ek.hz = hiz.durum;
  kaynak.ekYaz(ek);
  if (!hiz.izin) return hata("hiz_siniri");
  const mesaj: SunucuIletisi = { t: "ileti", hesap: ek.h, ad: ek.a, koltuk: ek.k, metin: metin.deger, zaman: b.simdi, ...(ek.bl ? { balon: ek.bl } : {}) };
  b.kanitYaz?.(ek.h, metin.deger, b.simdi);
  for (const r of tumu(b, kaynak, ek)) {
    if (r.ek.h !== ek.h) {
      if (r.ek.sus.includes(ek.h)) continue;
      if ((await b.engelliMi(r.ek.h, ek.h)) || (await b.engelliMi(ek.h, r.ek.h))) continue;
    }
    r.soket.gonder(mesaj);
  }
  return undefined;
}

function sessiz(kaynak: MasaSoketi, ek: SoketEki, ham: unknown, ekle: boolean): Basarisiz | undefined {
  const hedef = hesapIdCoz(ham);
  if (!hedef) return hata("gecersiz_istek");
  if (hedef === ek.h) return hata("kendi_hedef");
  const liste = ek.sus.filter((h) => h !== hedef);
  if (ekle) liste.push(hedef);
  ek.sus = liste.slice(-SESSIZ_EN_COK);
  kaynak.ekYaz(ek);
  kaynak.gonder({ t: "sessiz", liste: [...ek.sus] });
  return undefined;
}

/**
 * Hancı yolu gerekir mi: yapan masa başı değilse, hedef han yetkilisiyse (masa başı onu çıkaramaz/susturamaz) ya da
 * hancının kararı geri alınacaksa. Gerekiyorsa kapıdan geçer; geçemezse ret döner. `undefined`: masa başı yolu.
 */
async function hanciGerekirse(
  b: MasaBaglami,
  ek: SoketEki,
  gerek: boolean,
  hedef: string | undefined,
  tur: HanciIslemi,
): Promise<{ hanci: boolean } | Basarisiz> {
  if (!gerek) return { hanci: false };
  if (!ek.hc || !b.hanci) return hata("yetki_yok");
  const r = await b.hanci(ek.h, hedef, tur);
  return r.ok ? { hanci: true } : r;
}

async function at(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown): Promise<Basarisiz | undefined> {
  const tum = tumu(b, kaynak, ek);
  const bas = masaBasi(tum) === ek.h;
  if (!bas && !ek.hc) return hata("yetki_yok");
  const hedef = hesapIdCoz(ham);
  if (!hedef) return hata("gecersiz_istek");
  if (hedef === ek.h) return hata("kendi_hedef");
  const kayit = tum.find((r) => r.ek.h === hedef);
  if (!kayit) return hata("hedef_masada_degil");
  // Masa başı han yetkilisini çıkaramaz; hancı yolu ise başka yetkiliyi hedefleyemez (kapı `korunan_hesap` döner).
  if (bas && !ek.hc && kayit.ek.hc) return hata("korunan_hesap");
  const yol = await hanciGerekirse(b, ek, !bas || Boolean(kayit.ek.hc), hedef, "at");
  if ("ok" in yol) return yol;
  if (yol.hanci && !kayitlar(b.soketler).some((r) => r.ek.h === hedef)) return hata("hedef_masada_degil");
  const olay = await b.atma(
    ek.h,
    hedef,
    oturanlar(tum).map((o) => o.hesap),
    yol.hanci,
  );
  // Bekleme sırasında durum değişmiş olabilir: ekler yeniden okunur.
  const taze = kayitlar(b.soketler);
  const kalan = taze.filter((r) => r.ek.h !== hedef);
  yayinla(kalan, { t: "olay", olay });
  cikar(
    b,
    taze.filter((r) => r.ek.h === hedef),
    kalan,
    KAPANIS.atildi,
    "atildi",
  );
  return undefined;
}

function oneAl(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  if (masaBasi(tum) !== ek.h) return hata("yetki_yok");
  const hedef = hesapIdCoz(ham);
  const sira = siradakiler(tum);
  const kayit = sira.find((r) => r.ek.h === hedef);
  if (!kayit) return hata("hedef_masada_degil");
  kayit.ek.s = Math.min(...sira.map((r) => r.ek.s as number)) - 1;
  kayit.soket.ekYaz(kayit.ek);
  durumYayinla(b, tum);
  return undefined;
}

async function rapor(
  b: MasaBaglami,
  kaynak: MasaSoketi,
  ek: SoketEki,
  ileti: Record<string, unknown>,
): Promise<Basarisiz | undefined> {
  const hedef = hesapIdCoz(ileti.hedef);
  if (!hedef) return hata("kisi_yok");
  if (hedef === ek.h) return hata("kendini_sikayet");
  if (!tumu(b, kaynak, ek).some((r) => r.ek.h === hedef)) return hata("hedef_masada_degil");
  const ekMetin = typeof ileti.aciklama === "string" ? ileti.aciklama : "";
  const aciklama = [...`[${b.masa}] ${ekMetin}`].slice(0, ACIKLAMA_EN_UZUN).join("");
  const sonuc = await b.rapor(ek.h, { hedef, neden: ileti.neden, aciklama, istekNo: ileti.istekNo }, b.kanitAl?.(hedef));
  if (!sonuc.ok) return sonuc;
  kaynak.gonder({ t: "rapor", sonuc: sonuc.deger });
  return undefined;
}

// ---------------------------------------------------------------- ses komutları (Faz 16)

/** Konuşma göstergesi: yalnız yayındaki kendi durumunu bildirir; değişince yayınlanır. */
function konus(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, acik: unknown): Basarisiz | undefined {
  if (typeof acik !== "boolean") return hata("gecersiz_istek");
  if (!ek.ses?.i) return hata("ses_oturumu_yok");
  if (Boolean(ek.ses.k) === acik) return undefined;
  if (acik) ek.ses.k = 1;
  else delete ek.ses.k;
  kaynak.ekYaz(ek);
  sesYayinla(b, tumu(b, kaynak, ek));
  return undefined;
}

/**
 * Masa başı birinin sesini keser (yayını hemen kapanır) ya da geri açar. Metin sohbetine dokunmaz. Hancı da keser/açar
 * (hancı yolu): hancının kestiği sesi masa başı açamaz, masa başı han yetkilisinin sesini kesemez.
 */
async function sesKes(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown, kes: boolean): Promise<Basarisiz | undefined> {
  const tum = tumu(b, kaynak, ek);
  const bas = masaBasi(tum) === ek.h;
  if (!bas && !ek.hc) return hata("yetki_yok");
  const hedef = hesapIdCoz(ham);
  if (!hedef) return hata("gecersiz_istek");
  if (hedef === ek.h) return hata("kendi_hedef");
  const kayit = tum.find((r) => r.ek.h === hedef);
  if (!kayit) return hata("hedef_masada_degil");
  if (bas && !ek.hc && kayit.ek.hc) return hata("korunan_hesap");
  if (bas && !ek.hc && !kes && kayit.ek.smh) return hata("yetki_yok");
  const yol = await hanciGerekirse(b, ek, !bas || Boolean(kayit.ek.hc) || (!kes && Boolean(kayit.ek.smh)), hedef, kes ? "sesKapat" : "sesAc");
  if ("ok" in yol) return yol;
  // Kapı beklenirken durum değişmiş olabilir: ekler yeniden okunur.
  const taze = yol.hanci ? kayitlar(b.soketler) : tum;
  const hedefler = taze.filter((r) => r.ek.h === hedef);
  if (hedefler.length === 0) return hata("hedef_masada_degil");
  for (const r of hedefler) {
    if (kes) {
      r.ek.sm = 1;
      if (yol.hanci) r.ek.smh = 1;
      yayiniKes(b, r.ek);
    } else {
      delete r.ek.sm;
      delete r.ek.smh;
    }
    r.soket.ekYaz(r.ek);
  }
  sesYayinla(b, taze);
  if (yol.hanci) b.hanciKaydet?.(ek.h, hedef, kes ? "sesKapat" : "sesAc");
  return undefined;
}

/** Ayaktaki dinleyen söz ister (ya da isteğini geri alır); masa başı `sozVer` ile koltuğa alır. */
function sozIste(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, iste: boolean): Basarisiz | undefined {
  const e = b.etkinlik;
  // H8: atışma kısadır; sürerken kimse söz isteyemez. Sahnede oturanlar anlatıcıdan yazma sözü ister.
  if (e?.tur === "atisma" && iste) return hata("atisma_suruyor");
  if (e?.tur === "sahne" && ek.k !== null) {
    const r = sahneSozIste(e, ek.h, iste);
    if (!r.ok) return r;
    if (r.deger.degisti) etkinlikGuncelle(b, tumu(b, kaynak, ek), r.deger.durum);
    return undefined;
  }
  if (iste) {
    if (ek.k !== null) return hata("zaten_oturuyor");
    if (ek.si !== undefined) return undefined;
    ek.si = b.simdi;
  } else {
    if (ek.si === undefined) return hata("soz_istegi_yok");
    delete ek.si;
  }
  kaynak.ekYaz(ek);
  sesYayinla(b, tumu(b, kaynak, ek));
  return undefined;
}

/** Masa başı söz isteğini kabul eder (boş koltuğa oturtur) ya da reddeder. */
function sozVer(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown, kabul: boolean): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  const hedef = hesapIdCoz(ham);
  const e = b.etkinlik;
  // H8: sahnede oturan birine yazma sözünü anlatıcı ya da masa başı verir/geri alır.
  if (e?.tur === "sahne" && hedef && tum.some((r) => r.ek.h === hedef && r.ek.k !== null)) {
    const r = sahneSozVer(e, ek.h, masaBasi(tum), hedef, kabul, oturanListesi(tum));
    if (!r.ok) return r;
    etkinlikGuncelle(b, tum, r.deger);
    return undefined;
  }
  if (masaBasi(tum) !== ek.h) return hata("yetki_yok");
  const kayit = tum.find((r) => r.ek.h === hedef);
  if (!kayit) return hata("hedef_masada_degil");
  if (kayit.ek.si === undefined || kayit.ek.k !== null) return hata("soz_istegi_yok");
  if (kabul) {
    const dolu = new Set(oturanlar(tum).map((o) => o.koltuk));
    let bos: number | undefined;
    for (let i = 0; i < KOLTUK_SAYISI && bos === undefined; i++) if (!dolu.has(i)) bos = i;
    if (bos === undefined) return hata("koltuk_dolu");
    kayit.ek.k = bos;
    kayit.ek.o = b.simdi;
    kayit.ek.s = null;
  }
  delete kayit.ek.si;
  kayit.soket.ekYaz(kayit.ek);
  if (kabul) durumYayinla(b, tum);
  sesYayinla(b, tum);
  return undefined;
}

// ---------------------------------------------------------------- masa ayarı (H2)

/**
 * Masa başı ayarı: kavga yasağı, kilit, sessiz masa. Başkası `yetki_yok` alır. Sessiz yapılınca açık yayınlar SFU'da
 * kapanır; kilit açılınca boş koltuklara sıradakiler oturur. Değişiklik herkese `durum` (ses değiştiyse `sesDurum`)
 * olarak yayınlanır. Genel komut hız sınırı `iletiIsle`'de uygulanmıştır.
 */
/**
 * Hancı kilidi: yalnız `kilitli` taşıyan ayar iletisi hancıdan gelirse hancı yoludur (masa başı olsa da). Kilit hancı
 * kilidi olarak işaretlenir (masa başı açamaz, masa boşalınca sürer); açılınca işaret silinir.
 */
async function hanciKilit(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, kilitli: boolean): Promise<Basarisiz | undefined> {
  if (b.ayar.kilitli === kilitli && Boolean(b.ayar.hk) === kilitli) return undefined;
  const tur: HanciIslemi = kilitli ? "kilit" : "kilitAc";
  const yol = await hanciGerekirse(b, ek, true, undefined, tur);
  if ("ok" in yol) return yol;
  const tum = kayitlar(b.soketler);
  const { hk: _hk, ...esas } = b.ayar;
  const yeni: MasaAyari = { ...esas, kilitli, ...(kilitli ? { hk: true as const } : {}) };
  b.ayar = yeni;
  b.ayarYaz(yeni);
  if (!kilitli) bosKoltuklariDoldur(b, tum);
  durumYayinla(b, tum);
  b.hanciKaydet?.(ek.h, "", tur);
  return undefined;
}

async function ayarDegistir(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ileti: Record<string, unknown>): Promise<Basarisiz | undefined> {
  if (ek.hc && typeof ileti.kilitli === "boolean" && Object.keys(ileti).every((a) => a === "t" || a === "kilitli")) {
    return hanciKilit(b, kaynak, ek, ileti.kilitli);
  }
  const tum = tumu(b, kaynak, ek);
  if (masaBasi(tum) !== ek.h) return hata("yetki_yok");
  // Hancı kilidi masa başınca değiştirilemez.
  if (b.ayar.hk && typeof ileti.kilitli === "boolean" && ileti.kilitli !== b.ayar.kilitli) return hata("yetki_yok");
  const degisen: Partial<Pick<MasaAyari, (typeof MASA_BASI_AYARLARI)[number]>> = {};
  for (const a of MASA_BASI_AYARLARI) {
    const v = ileti[a];
    if (v === undefined) continue;
    if (typeof v !== "boolean") return hata("gecersiz_istek");
    degisen[a] = v;
  }
  let tur: MasaAyari["tur"] | undefined;
  if (ileti.tur !== undefined) {
    // H9: meclis/tüccar bu sürümde seçilemez (yalnız gösterim).
    if (typeof ileti.tur !== "string" || !(MASA_BASI_TURLERI as readonly string[]).includes(ileti.tur)) return hata("gecersiz_istek");
    tur = ileti.tur as MasaAyari["tur"];
  }
  let sahneYasak: boolean | undefined;
  if (ileti.sahneYasak !== undefined) {
    if (typeof ileti.sahneYasak !== "boolean") return hata("gecersiz_istek");
    sahneYasak = ileti.sahneYasak;
  }
  if (Object.keys(degisen).length === 0 && tur === undefined && sahneYasak === undefined) return hata("gecersiz_istek");
  const eski = b.ayar;
  const { sahneYasak: _sy, ...esas } = eski;
  const yasak = sahneYasak ?? eski.sahneYasak === true;
  const yeni: MasaAyari = { ...esas, ...degisen, ...(tur ? { tur } : {}), ...(yasak ? { sahneYasak: true } : {}) };
  if (MASA_BASI_AYARLARI.every((a) => eski[a] === yeni[a]) && eski.tur === yeni.tur && Boolean(eski.sahneYasak) === yasak) return undefined;
  b.ayar = yeni;
  b.ayarYaz(yeni);
  const sesDegisti = eski.sesli !== yeni.sesli;
  if (!yeni.sesli) {
    for (const r of tum) if (yayiniKes(b, r.ek)) r.soket.ekYaz(r.ek);
  }
  if ((eski.kilitli && !yeni.kilitli) || (eski.tur === "ozel" && yeni.tur !== "ozel")) bosKoltuklariDoldur(b, tum);
  durumYayinla(b, tum);
  if (sesDegisti) sesYayinla(b, tum);
  // H8: sahne yasaklanınca açık sahne kapanır (atışmaya dokunmaz).
  if (yasak && b.etkinlik?.tur === "sahne") etkinlikGuncelle(b, tum, undefined);
  return undefined;
}

/**
 * H9 davet: masa başı birini özel masaya davet eder (ya da daveti geri alır). Davetli masaya gelince oturabilir ya da
 * sıraya girebilir; masa açıksa davet yalnız kayıttır. Davetler masa boşalınca silinir. Herkese `durum` yayınlanır.
 */
function davetEt(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown, kaldir: boolean): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  if (masaBasi(tum) !== ek.h) return hata("yetki_yok");
  const hedef = hesapIdCoz(ham);
  if (!hedef) return hata("gecersiz_istek");
  if (hedef === ek.h) return hata("kendi_hedef");
  const liste = (b.ayar.davet ?? []).filter((h) => h !== hedef);
  if (!kaldir) {
    if (liste.length >= DAVET_EN_COK) return hata("tavan_doldu");
    liste.push(hedef);
  }
  const { davet: _eski, ...ayar } = b.ayar;
  b.ayar = { ...ayar, ...(liste.length ? { davet: liste } : {}) };
  b.ayarYaz(b.ayar);
  if (!kaldir) bosKoltuklariDoldur(b, tum);
  durumYayinla(b, tum);
  return undefined;
}

// ---------------------------------------------------------------- H8 komutları

function sahneyiAc(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki): Basarisiz | undefined {
  if (surer(ek.yt.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: ek.yt.susturma.bitis };
  // Masa oyunu sürerken sahne açılmaz (sahne/atışma ile oyun aynı masada aynı anda olmaz). Terk edilmiş oyun ya da
  // bayat bekleme kilitlemez: sahne açılırken masadan kalkar.
  const tum = tumu(b, kaynak, ek);
  if (oyunMesgul(b.oyun, b.simdi)) return hata("masa_mesgul");
  const r = sahneAc(b.etkinlik, ek.h, oturanListesi(tum), b.ayar, b.simdi);
  if (!r.ok) return r;
  bayatOyunuKaldir(b, tum);
  etkinlikGuncelle(b, tum, r.deger);
  return undefined;
}

function sahneyiKapat(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  const r = sahneKapatabilir(b.etkinlik, ek.h, masaBasi(tum));
  if (!r.ok) return r;
  etkinlikGuncelle(b, tum, undefined);
  return undefined;
}

/** Sırası gelen tarafın kıtası: herkese (yerel sessize alma ve engel süzgeciyle) yayınlanır, saklanmaz. */
async function kita(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, ham: unknown): Promise<Basarisiz | undefined> {
  const e = b.etkinlik;
  if (e?.tur !== "atisma") return hata("atisma_yok");
  if (ek.k === null) return hata("oturmuyor");
  if (surer(ek.yt.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: ek.yt.susturma.bitis };
  const tum = tumu(b, kaynak, ek);
  const r = kitaKaydet(e, ek.h, oturanListesi(tum));
  if (!r.ok) return r;
  const metin = kitaMetniCoz(ham, Math.min(KITA_EN_UZUN, iletiSiniri(ek.ho, b.simdi) * 2));
  if (!metin.ok) return metin;
  const hiz = pencereSay(ek.hz, b.simdi, ILETI_SINIRI, ILETI_PENCERESI_MS);
  ek.hz = hiz.durum;
  kaynak.ekYaz(ek);
  if (!hiz.izin) return hata("hiz_siniri");
  // Alıcılar önce süzülür (engel sorgusu beklenir); durum değişikliği ve gönderim sonra, beklemesiz yapılır.
  const alicilar: Kayit[] = [];
  for (const x of tum) {
    if (x.ek.h !== ek.h) {
      if (x.ek.sus.includes(ek.h)) continue;
      if ((await b.engelliMi(x.ek.h, ek.h)) || (await b.engelliMi(ek.h, x.ek.h))) continue;
    }
    alicilar.push(x);
  }
  const d = r.deger.durum;
  const mesaj: SunucuIletisi = { t: "kita", hesap: ek.h, ad: ek.a, koltuk: ek.k, metin: metin.deger, sira: r.deger.sira, zaman: b.simdi, ...(ek.bl ? { balon: ek.bl } : {}) };
  for (const x of alicilar) x.soket.gonder(mesaj);
  if (oylamaTamam(d)) etkinlikGuncelle(b, tum, undefined, atismaSonucu(d));
  else etkinlikGuncelle(b, tum, d);
  return undefined;
}

function oy(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki, hedef: unknown): Basarisiz | undefined {
  const e = b.etkinlik;
  if (e?.tur !== "atisma") return hata("atisma_yok");
  const r = oyVer(e, ek.h, hedef);
  if (!r.ok) return r;
  const tum = tumu(b, kaynak, ek);
  if (oylamaTamam(r.deger)) etkinlikGuncelle(b, tum, undefined, atismaSonucu(r.deger));
  else etkinlikGuncelle(b, tum, r.deger);
  return undefined;
}

function atismayiKapat(b: MasaBaglami, kaynak: MasaSoketi, ek: SoketEki): Basarisiz | undefined {
  const tum = tumu(b, kaynak, ek);
  const r = atismaKapat(b.etkinlik, ek.h, masaBasi(tum));
  if (!r.ok) return r;
  etkinlikGuncelle(b, tum, undefined, r.deger);
  return undefined;
}
