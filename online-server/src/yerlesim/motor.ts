// Yerleşim motoru: kasabayı depodan yükler (ilk açılışta tohumdan üretir), kaçan ay dönümlerini sırayla
// yetiştirir, uç işlemlerini yürütür ve yalnız değişen anahtarları yazar. Workers'a bağlı değildir (Depo alır);
// YerlesimDO yalnız bunu çağıran ince sarmalayıcıdır.
//
// Depo anahtarları (kısa): m meta · n0..nK NPC parçaları (100'er) · s sakin dizini · o:<id> karakter ·
// g:<id> ilişki haritası · e:<sayfa> olay defteri sayfaları (64'er; son 48 sayfa tutulur) · sp lonca siparişleri
// (eski kayıtta yok → boş liste) · kronik:<sayfa> yerleşim kroniği (64'er; budanmaz, Faz 7).

import { DEPO_TOPLU_SINIR, type Depo } from "../depo.ts";
import { yerlesimBul } from "../dunya-veri.ts";
import type { Dil } from "../icerik/adlar.ts";
import { HAYALLER, HUYLAR, TUHAFLIKLAR } from "../icerik/kisilik.ts";
import { istekNoCoz } from "../mantik.ts";
import { AY_MS, oyunAyi, sonrakiDonum, takvim } from "../saat.ts";
import { etkiBirlestir, ozetListesiCoz, parametreUygula } from "../etkinlik/katalog.ts";
import { etkinlikGorunumu } from "../etkinlik/katilim.ts";
import { etkinlikDertleri } from "./ortak-dert.ts";
import { basarili, hata, type BarinmaIslem, type SakinKaydi, type Sonuc } from "../tipler.ts";
import { harita, npcMekani } from "./cizelge.ts";
import { arkaPlanGorunumu, type ArkaPlan } from "./arka-plan.ts";
import { tezgahDonumu, tezgahKayitlariAc, yolcuKarti } from "../mulk/tezgah-donum.ts";
import { ayDonumu } from "./donum.ts";
import { donusKartiSec, gorebilir, kartaDevirKoy } from "./donus.ts";
import {
  EYLEMLER,
  NPC_EYLEMLERI,
  eylemGirdisiCoz,
  eylemKapisi,
  eylemSansi,
  eylemYap,
  getiriCarpani,
  tekrarSayisi,
} from "./eylem.ts";
import { akrabalik, gorus, gorusDegeri, npcNpcBakisi } from "./gorus.ts";
import {
  BECERILER,
  NAMLAR,
  OZELLIKLER,
  ILK_KARAKTER_TAKAT,
  TAKAT_TAVAN,
  adlandir,
  karakterOlustur,
  karakterYasi,
  ocakSec,
  takatTazele,
} from "./karakter.ts";
import { acikMi, ogrenmeDurumu, ogrenmeIlerle, sayacArtir } from "./ogrenme.ts";
import { dilCoz, kisiAdi, kisiCoz, meslekGorunumu, npcAdi, npcKimlik, oyuncuRef, paramYaz, yas, yuz, type Yuz } from "./ortak.ts";
import { loncaTablosu, oyuncuSayaci } from "./lonca.ts";
import { KADEME_HIZMET, beceriGorunumu, kademeAtla, meslekKaydi, meslekSec, yanSec } from "./meslek.ts";
import { agacGorunumu, beceriHizlandir, beceriIptal, beceriKisaltmaGeri, beceriOgren, beceriOzeti, beceriYeniden, mesleki, ogrenmeTamamla } from "./beceri.ts";
import { acikEtkiler, basariSay, hakAcik } from "./beceri-etki.ts";
import { aylikTakat, halGorunumu } from "./hal.ts";
import { barinmaDonumu, barinmaGorunumu, otomatikAyarla, tesisKonakla } from "./barinma.ts";
import { emanetAl, gorusmeEngeli, gorusmeIslem, ikametVar, sandikIslem } from "./oda-getiri.ts";
import { donusHazirla, donusOku } from "./donus-ekrani.ts";
import { NPC_AYLIK_KOTA, envanterEkle, npcdenAl, npcdenAlinan, stokGorunumu, type KasabaStogu } from "./npc-taban.ts";
import { kalanSatisKotasi, NPC_SATIS_KOTASI, npcSatisEki, npcyeSat } from "./pazar.ts";
import { siparisDonumu, siparisGorunumu, siparisTeslim, type Siparis } from "./siparis.ts";
import { tarifListesi, tarifYap } from "./tarif.ts";
import { sakinImleci, sakinSatirlari, sakinSayfasi } from "./sakin-listesi.ts";
import { sirliZar } from "./zar-sirri.ts";
import { kumeIziCoz } from "../kume-izi.ts";
import { meydanEngeli } from "./duello.ts";
import { TANIDIK_EN_COK, dostDurumu, dostlukIslem, dostluguSil, husumetIslem, husumetListesi, oyuncuProfili, bagGorunumu, acikHusumet } from "./iliski.ts";
import { duzenGorunumu, duzenGuncelle } from "./duzen.ts";
import { ayniHesap } from "../takma.ts";
import { engelAyrilikHakki, engelKaldir, engelle, engelListesi, engelliMi } from "./engel.ts";
import { mekanTaniklari, soylentiEkle, soylentiGorunumu, yalanla } from "./soylenti.ts";
import {
  ciraklikUstasi,
  ortakDenetle,
  ortaklikGorunumu,
  TEKLIF_YASI,
  GORUCU_YASI,
  ortakPayi,
  ortaklar,
  taraflarArasiIptal,
  teklifBul,
  gorucuBekleme,
  teklifCevap,
  teklifGorunumu,
  teklifOlustur,
  teklifTaraflari,
  toplumKimligiTasi,
  armaganTesekkur,
  vitrinGorunumu,
  vitrinSec,
} from "./teklif.ts";
import { sakinEkonomiKademesi, sakinTeveccuhYaz, teveccuhEkle, teveccuhEkonomiKademesi, teveccuhGorunumu, teveccuhKademesi, teveccuhEtkisi, TEVECCUH_ETKI } from "./teveccuh.ts";
import { IKRAM_MENUSU, type IkramId } from "../han/ikram.ts";
import { toplumDonumu } from "./toplum-donum.ts";
import { hanOlayiCoz, hanOlayiIslendiMi, hanOlayiUygula, hanTanidikKimlikleri, ziyafetEtkisi, ziyafetKonukSayisi } from "./han-olay.ts";
import { ZIYAFET_EN_AZ_KONUK, ziyafetBedeli } from "../han/ziyafet.ts";
import { ilanBul, ilanCoz, ilanEkle, ilanKimlik, ilanSil, panoBuda, panoGirdisiCoz, panoGorunumu, PANO_OMUR_MS } from "../han/pano.ts";
import { MUDAVIM_PLAKA_KADEME, MUDAVIM_ROZETLERI } from "./mudavim.ts";
import { hanMasaYetkilisi } from "../han/hanci.ts";
import { hanMasaUcreti, kurNoCoz, masaPayiOde, masaUcretiOde } from "../mulk/masa-kaydi.ts";
import { npcMudavimSec, type NpcMudavim } from "../han/npc-mudavim.ts";
import { oyuncuArabuluculukAc, oyuncuArabuluculukCevap, oyuncuArabuluculukGeriAl, oyuncuArabuluculukTaslak, oyuncuArabuluculukImzala, oyuncuArabuluculukUygula } from "./arabuluculuk-oyuncu.ts";
import { OYUNCU_TEKLIF_TURLERI, oyuncuArabuluculukAl, toplumAl, type OyuncuArabuluculuk, type Toplum } from "./toplum.ts";
import { MALLAR, MAL_IDLERI, malBul } from "../icerik/mallar.ts";
import { ortakIsAc, ortakIsGorunumu, ortakIsKarsi, ortakIsYap } from "./ortak-is.ts";
import { ayakIsiOnizleme, ayakIsiYap } from "./ayak-isi.ts";
import { temelIsOnizleme, temelIsYap } from "./temel-is.ts";
import { devirHesapla, devirUygula, kimlikTasiyiciEkle, planKarmasi, planYaniti } from "./devir.ts";
import { bosan, npcEvlilikTeklifi, oyuncuEvlilikEngeli, silinenEsiCoz } from "./evlilik.ts";
import { hanedanKasabasi, hanedanKaydi, olduMu, oyuncuNoAl, type HanedanKasabasi } from "./hanedan.ts";
import { hanedanGorunumu, hanedanOzeti } from "./hanedan-gorunum.ts";
import { armaganGocu, gorunusCoz, susDefteri, susTazele, type SusOzeti } from "./gosteri.ts";
import { KRONIK_SAYFA, KRONIK_YANIT_EN_COK, kronikYaz, type KronikSatiri } from "./kronik.ts";
import { adiTemizle, anonimAd, kimlikDegistir, silinmisMi } from "../hesap/silme.ts";
import { vasiyetDogrula } from "./vasiyet.ts";
import { GUNDEM_ADI, type CalismaParametreleri, type Isaret, type IliskiHaritasi, type Karakter, type Kasaba, type Npc, type Olay, type OlayParam, type OlayTaslagi, type Sakin } from "./tipler.ts";
import { kasabaKur } from "./uret.ts";
import { defterGorunumu, defterYaz } from "./defter.ts";
import { GANIMET_AKCE_YUZDE, GANIMET_IZ_EN_COK, GANIMET_PAY_EN_COK, ganimetKesinti } from "../siyaset/ganimet.ts";
import { ekonomiDonumu } from "./ekonomi-donum.ts";
import { hizmetGorevAcilisi } from "./hizmet-gorev.ts";
import { hizmetNpcTalebiAc } from "./hizmet-pazari.ts";
import { ismarlamaEngeli, ismarlamaSicili } from "./ismarlama.ts";
import { kaliteGorunumu } from "./kalite.ts";
import { levhaYaz } from "./levha.ts";
import type { EkonomiKaydi } from "./pazar-tahta.ts";
import type { UcgenDefteri } from "./bilgi.ts";
import { eksenler } from "./hafiza.ts";
import { devirTeklifiDusur, hanNoCoz, hanNolari, hanVar, mulkluHanOdemesi, mulkluIkram, mulkluKira, oyuncuHani } from "../mulk/tapu.ts";
import { isletmeKimligi } from "../mulk/kurallar.ts";
import type { HanKarti } from "../han/tipler.ts";
import { kunyeGorunumu, type KunyeGorunumu } from "../kunye/gorunum.ts";
import { hanMasaOzeti, type DolulukKaydi } from "../han/doluluk.ts";
import { masaSayisi } from "../han/kurallar.ts";
import type { MulkDefteri } from "../mulk/tapu.ts";
// Ölümde mülk devri: tapuyu vârise taşıyan kimlik taşıyıcısını kaydeder.
import "../mulk/miras.ts";
import { toplulukDonumu } from "./topluluk.ts";
import { toplulukEngeli } from "./lonca-grup.ts";
import { sucDonumu } from "./suc-hukum.ts";
import { sucDavetleri, sucKisiSil, sucOrtakligiIptal, sucTaraflari, type SucDefteri } from "./suc-dosya.ts";
import { sicilVar } from "./suc-sicil.ts";
import type { ToplulukKaydi } from "./topluluk-kayit.ts";
import type { KervanDefteri } from "./kervan.ts";
import { istekBul, istekYaz } from "./istek-defteri.ts";
import { ucgenDonumu, ucgenGorunumu, ucgenIslem, ucgenOkumaYuklenecek, ucgenYuklenecek } from "./ucgen.ts";
import { kronikEkle, kronikKalemi } from "./kronik.ts";
import { esyaSayaci } from "./esya-kayit.ts";
import { EMANET_ARSIV_EN_COK, EMANET_BEDELI, emanetCikar, emanetDokumu, emanetEkle, emanetGeriYaz, emanetIslemiMi, emanetPaketiGecerli } from "./goc-emanet.ts";
import {
  GOC_MISAFIRHANE_SAAT,
  GOC_SOGUMA_AY,
  GOC_YAS_EN_AZ,
  GOC_YOL_BEDELI,
  gocDokumu,
  gocHedefi,
  gocIslemiMi,
  gocKarakteri,
  ilkEngel,
  paketCikar,
  paketGecerli,
  paketGeriYaz,
  yerelKapilar,
} from "./goc.ts";
import { ILK_KORUMA_MS, barinmaKaydi, ocakVar } from "./barinma.ts";

// Faz 3 kayıtları (borç, teklif, engel, husumet) devirde vârise bağlanır.
kimlikTasiyiciEkle(toplumKimligiTasi);

const META = "m";
const NPC = "n";
const SAKIN = "s";
const KAR = "o:";
const ILI = "g:";
const SAYFA = "e:";
/**
 * Güvenlik O4: karakterin istekNo izi (`isk`) karakter değerinden ayrı anahtarda (istek-defteri.ts). Eski kayıtta iz
 * karakterin içindedir; ilk yüklemede okunur, ilk kayıtta buraya taşınır (göç güvenli).
 */
const ISK = "isk:";
const SIPARIS = "sp";
const TOPLUM = "tp";
/** Oyuncu pazarı, ısmarlama ve Ustalar Levhası (Faz 6). */
const EKONOMI = "ek";
/** Topluluk: hami, ortak dert, şenlik, zaviye, bölge göstergeleri (E6–E7). */
const TOPLULUK = "tl";
const UCGEN = "ug";
const MULK = "mk";
/** Kervan (D2): yoldaki kervanlar, varış defteri ve kotası, fiyat haberi. */
const KERVAN = "kv";
/** Suç ve asayiş: iz dosyaları (yalnız /v1/yeralti okur). */
const SUC = "su";
/** [PARAMETRE] Gelen kutusunda gösterilen son kapanan teklif sayısı; söylenti yalanlamanın takat bedeli. */
export const GELEN_KAPALI_EN_COK = 20;
/** [PARAMETRE] Yönetici telafisinin teknik üst sınırı (işlem başına; kurucu tavansızdır, bu yalnız sayı güvenliği). */
export const TELAFI_TEKNIK_AKCE = 1_000_000_000;
export const TELAFI_TEKNIK_ADET = 1_000_000;
/** [PARAMETRE] Yönetim oyuncu ayrıntısında gösterilen son istek ve defter ayı sayısı. */
export const YONETIM_AYRINTI_ISTEK = 10;
export const YONETIM_AYRINTI_DEFTER_AY = 6;
export const YALANLAMA_TAKAT = 1;
const KRONIK = "kronik:";

export const NPC_PARCA = 100;
export const OLAY_SAYFA = 64;
export const TUTULAN_SAYFA = 48;
/** [PARAMETRE] Bir çağrıda en çok yetiştirilecek ay; kalanı bir sonraki alarmda sürer. */
export const AZAMI_YETISTIRME = 12;
/** Olay okumasında sayfa ve yanıt sınırları. */
const OKUMA_SAYFA_EN_COK = 8;
export const OLAY_YANIT_EN_COK = 50;
/** Dönüş Kartı adayları en çok bu kadar geriye bakar. */
const KART_TARAMA = OKUMA_SAYFA_EN_COK * OLAY_SAYFA;
/** Bu süreden uzun ara yeni bir giriştir; kısa aradaki yenilemelerde kart korunur. */
export const OTURUM_ARASI_MS = 30 * 60 * 1000;
export { TANIDIK_EN_COK };
/** §13.9: NPC'nin üçüncü kişilere bakışını görmek için ona yakınlık eşiği. */
export const YAKINLIK_ESIGI = 30;
const ISARETLER: readonly string[] = ["tanidik", "dost", "dusman"];

interface Meta {
  v: 1;
  y: string;
  /** Son işlenen ay. */
  sa: number;
  /** Son olay sırası. */
  sq: number;
  ni: number;
  ne: number;
  /** NPC parça sayısı. */
  np: number;
  /** Tutulan ilk olay sayfası. */
  ep: number;
  /** Sonraki oyuncu numarası. */
  no: number;
  /** Hanedan defteri ve kronik satır sayısı (Faz 7; eski kayıtta yok). */
  hd?: HanedanKasabasi;
  kr?: number;
  /** Kasaba stoğu (denge 9 Kasım; eski kayıtta yok). */
  st?: Partial<Record<string, number>>;
  /** Arka plan: kasaba özeti, sayaçlar, tetikler (Faz 5; eski kayıtta yok). */
  ap?: ArkaPlan;
}

export interface OlayGorunumu {
  sira: number;
  ay: number;
  tur: string;
  kim: string | null;
  hedef: string | null;
  gorunurluk: "herkes" | "ozel";
  onem: number;
  ozet: { k: string; p: Record<string, unknown> };
}

export function olayYaz(o: Olay, dil: Dil): OlayGorunumu {
  return {
    sira: o.s,
    ay: o.a,
    tur: o.t,
    kim: o.w || null,
    hedef: o.h || null,
    gorunurluk: o.g ? "ozel" : "herkes",
    onem: o.n,
    ozet: { k: o.k, p: paramYaz(o.p, dil) },
  };
}

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function kardesMi(a: Npc, b: Npc): boolean {
  return (a.an !== 0 && a.an === b.an) || (a.ba !== 0 && a.ba === b.ba);
}

/** #tekrarGuvenli'nin işleyiciye verdiği ekler: ilişki haritası, eklenecek olay, sipariş listesi değişti mi. */
export interface TekrarEki {
  ili: IliskiHaritasi;
  olay: OlayTaslagi | undefined;
  siparis: boolean;
  /** Yanıta girmeyen ek olaylar (karşı tarafa özel bildirimler, meydan ilanları). */
  olaylar: OlayTaslagi[];
  /** Değişen öteki oyuncular (yerel kimlik) ve toplum kaydı. */
  digerleri: string[];
  toplum: boolean;
  /** Faz 6: ekonomi kaydı değişti; deftere açık kalemler [oyuncu, kalem, tutar] (kalanı varsayılan kaleme yazılır). */
  ekonomi?: boolean;
  defter?: [o: string, kalem: string, tutar: number][];
  /** E6–E7: topluluk kaydı değişti. */
  topluluk?: boolean;
  /** D2: kervan defteri değişti. */
  kervan?: boolean;
  /** Suç defteri değişti (iz dosyası, ortaklık). */
  suc?: boolean;
  /** Mülk defteri değişti (ör. dağılan zaviye kasası: iade bekleyeni, hazine kutusu). */
  mulk?: boolean;
}

/** [PARAMETRE] Tek depo değerinin uyarı eşiği (JSON karakter; DO değer sınırı 2 MB, 17 Kasım denetimi S7). */
export const DEPO_DEGER_UYARI = 1_000_000;

/** Eşiği aşan değerleri anahtar ve boyutla uyarı loguna yazar (içerik yazılmaz). Döner: aşan anahtarlar. */
export function boyutDenetle(girdiler: [string, unknown][], yerlesim: string): string[] {
  const asan: string[] = [];
  for (const [a, v] of girdiler) {
    let n = 0;
    try {
      n = JSON.stringify(v)?.length ?? 0;
    } catch {
      continue;
    }
    if (n > DEPO_DEGER_UYARI) {
      asan.push(a);
      console.warn(`depo değeri büyük: yerleşim=${yerlesim} anahtar=${a} boyut=${n}`);
    }
  }
  return asan;
}

export class YerlesimMotoru {
  readonly kasaba: Kasaba;
  readonly #depo: Depo;
  readonly #meta: Meta;
  readonly #sayfalar = new Map<number, Olay[]>();
  readonly #kronikler = new Map<number, KronikSatiri[]>();
  readonly #kirli = new Set<string>();
  readonly #silinecek = new Set<string>();
  /** O4: depoda ayrı iz anahtarı olan karakterler (iz boşalınca anahtar silinir). */
  readonly #iskYazili = new Set<string>();
  /** Son isteğin gerçek zamanı (ms; `yetistir` yazar): beceri öğrenme süreleri buna göre işler. */
  #simdi = 0;
  /** Son bilinen gerçek zaman (ms; yetiştirme ve oyuncu girişinde ilerler). */
  get simdi(): number {
    return this.#simdi;
  }

  private constructor(depo: Depo, meta: Meta, kasaba: Kasaba) {
    this.#depo = depo;
    this.#meta = meta;
    this.kasaba = kasaba;
  }

  /** Son olay sırası (imleç başı). */
  get imlec(): number {
    return this.#meta.sq;
  }

  /** Y2: yönetim panelinden gelen izinli parametreler yalnız bellek görünümüne yazılır, kasaba kaydına girmez. */
  parametreleriGuncelle(parametreler: CalismaParametreleri): void {
    // Canlı etkinlikler (src/etkinlik/): parametre değişimleri yönetici ayarının üstüne, sınırlar içinde uygulanır.
    // ETKINLIKLER yoksa (YonetimDO yanıt vermedi) etkinlik durumu bilinmiyor sayılır; dertlere dokunulmaz.
    const { ETKINLIKLER: ham, ETK: _etk, ...temel } = parametreler;
    if (ham === undefined) {
      this.kasaba.pr = { ...temel };
      return;
    }
    const liste = ozetListesiCoz(ham);
    this.kasaba.pr = { ...parametreUygula(temel, liste), ETKINLIKLER: liste, ETK: etkiBirlestir(liste) };
  }

  /**
   * Canlı etkinlik dertlerini eşler: yeni etkinliğin derdini açar, biten/durdurulan etkinliğin derdini kapatır.
   * Değişiklik yoksa yazmaz. Etkinlik durumu bilinmiyorsa (YonetimDO yanıtsız) hiçbir şey yapmaz.
   */
  async etkinlikSenkron(simdi: number): Promise<void> {
    const k = this.kasaba;
    const liste = k.pr?.ETKINLIKLER;
    if (!liste) return;
    const etkin = (k.pr?.ETK?.dertler ?? []).map((d) => {
      const o = liste.find((x) => x.id === d.id);
      const kalan = o?.bit == null ? 0 : o.bit - simdi;
      return { ...d, sureAy: Math.max(1, Math.ceil(kalan / AY_MS)) };
    });
    const iz = k.tl?.ea ?? [];
    const yeniVar = etkin.some((e) => !iz.includes(e.id));
    const kapanacak = (k.tl?.od ?? []).some((d) => d.d === "acik" && d.e !== undefined && !etkin.some((e) => e.id === d.e));
    if (!yeniVar && !kapanacak) return;
    // Dert eşiği etkin oyuncu sayısından kurulur: açılacaksa bütün sakinler yüklenir.
    if (yeniVar) await this.#yukle(k.sakin.map((s) => s.o));
    for (const t of etkinlikDertleri(k, k.ay, etkin)) await this.#olayEkle(t, k.ay);
    this.#kirli.add(TOPLULUK);
    await this.kaydet();
  }

  /**
   * Kasabayı açar. Hiç kurulmamışsa ve `yerlesimId` geçerliyse bu ayın nüfusunu tohumdan üretip yazar.
   * Kimlik verilmişse kayıtlı olanla uyuşmalıdır.
   */
  static async ac(depo: Depo, yerlesimId: string | undefined, simdi: number): Promise<YerlesimMotoru | undefined> {
    const meta = await depo.al<Meta>(META);
    if (!meta) {
      const y = yerlesimId === undefined ? undefined : yerlesimBul(yerlesimId);
      if (!y) return undefined;
      const kasaba = kasabaKur(y, oyunAyi(simdi));
      kasaba.no = 1;
      const m: Meta = { v: 1, y: y.id, sa: kasaba.ay, sq: 0, ni: kasaba.ni, ne: kasaba.ne, np: 0, ep: 0, no: 1 };
      const motor = new YerlesimMotoru(depo, m, kasaba);
      motor.#kirli.add(NPC).add(SAKIN);
      await motor.kaydet();
      return motor;
    }
    if (yerlesimId !== undefined && meta.y !== yerlesimId) return undefined;
    const y = yerlesimBul(meta.y);
    if (!y) return undefined;
    const anahtarlar = Array.from({ length: meta.np }, (_, i) => NPC + i);
    const parcalar = await depo.alCok<Npc[]>(anahtarlar);
    const npc = anahtarlar.flatMap((a) => parcalar.get(a) ?? []);
    const sakin = (await depo.al<Sakin[]>(SAKIN)) ?? [];
    const sp = (await depo.al<Siparis[]>(SIPARIS)) ?? [];
    const tp = await depo.al<Toplum>(TOPLUM);
    const ek = await depo.al<EkonomiKaydi>(EKONOMI);
    const ug = await depo.al<UcgenDefteri>(UCGEN);
    const mk = await depo.al<MulkDefteri>(MULK);
    const tl = await depo.al<ToplulukKaydi>(TOPLULUK);
    const kv = await depo.al<KervanDefteri>(KERVAN);
    const su = await depo.al<SucDefteri>(SUC);
    const kasaba: Kasaba = {
      y: meta.y,
      tur: y.tur,
      hedef: y.npc,
      ay: meta.sa,
      npc,
      dizin: new Map(npc.map((n) => [n.i, n])),
      ni: meta.ni,
      ne: meta.ne,
      sakin,
      kar: new Map(),
      ili: new Map(),
      sp,
      ...(tp ? { tp } : {}),
      ...(ek ? { ek } : {}),
      ...(ug ? { ug } : {}),
      ...(mk ? { mk } : {}),
      ...(tl ? { tl } : {}),
      ...(kv ? { kv } : {}),
      ...(su ? { su } : {}),
      no: meta.no,
      ...(meta.hd ? { hd: meta.hd } : {}),
      ...(meta.st ? { st: meta.st } : {}),
      ...(meta.ap ? { ap: meta.ap } : {}),
    };
    return new YerlesimMotoru(depo, meta, kasaba);
  }

  /** Değişen anahtarları yazar (128'lik parçalar; aralarında bekleme yok, DO hepsini birlikte işler). */
  async kaydet(): Promise<void> {
    const m = this.#meta;
    const k = this.kasaba;
    m.sa = k.ay;
    m.ni = k.ni;
    m.ne = k.ne;
    m.no = k.no ?? m.no;
    if (k.hd) m.hd = k.hd;
    if (k.st) m.st = k.st;
    if (k.ap) m.ap = k.ap;
    await this.#kronikBosalt();
    const kayit: Record<string, unknown> = {};
    for (const a of this.#kirli) {
      if (a === NPC) {
        const np = Math.ceil(k.npc.length / NPC_PARCA);
        for (let i = 0; i < np; i++) kayit[NPC + i] = k.npc.slice(i * NPC_PARCA, (i + 1) * NPC_PARCA);
        for (let i = np; i < m.np; i++) this.#silinecek.add(NPC + i);
        m.np = np;
      } else if (a === SAKIN) kayit[a] = k.sakin;
      else if (a === SIPARIS) kayit[a] = k.sp ?? [];
      else if (a === TOPLUM) kayit[a] = k.tp;
      else if (a === EKONOMI) kayit[a] = k.ek;
      else if (a === UCGEN) kayit[a] = k.ug;
      else if (a === MULK) kayit[a] = k.mk;
      else if (a === TOPLULUK) kayit[a] = k.tl;
      else if (a === KERVAN) kayit[a] = k.kv;
      else if (a === SUC) kayit[a] = k.su;
      else if (a.startsWith(KAR)) {
        const o = a.slice(KAR.length);
        const kar = k.kar.get(o);
        if (kar) {
          const { isk, ...govde } = kar;
          kayit[a] = govde;
          if (isk?.length) {
            kayit[ISK + o] = isk;
            this.#iskYazili.add(o);
          } else if (this.#iskYazili.delete(o)) this.#silinecek.add(ISK + o);
        }
      }
      else if (a.startsWith(ILI)) kayit[a] = k.ili.get(a.slice(ILI.length));
      else if (a.startsWith(SAYFA)) kayit[a] = this.#sayfalar.get(Number(a.slice(SAYFA.length)));
      else if (a.startsWith(KRONIK)) kayit[a] = this.#kronikler.get(Number(a.slice(KRONIK.length)));
    }
    kayit[META] = m;
    const girdiler = Object.entries(kayit).filter(([, v]) => v !== undefined);
    boyutDenetle(girdiler, this.kasaba.y);
    const silinecek = [...this.#silinecek];
    this.#kirli.clear();
    this.#silinecek.clear();
    const isler: Promise<void>[] = [];
    for (let i = 0; i < girdiler.length; i += DEPO_TOPLU_SINIR) {
      isler.push(this.#depo.koy(Object.fromEntries(girdiler.slice(i, i + DEPO_TOPLU_SINIR))));
    }
    for (let i = 0; i < silinecek.length; i += DEPO_TOPLU_SINIR) isler.push(this.#depo.sil(silinecek.slice(i, i + DEPO_TOPLU_SINIR)));
    await Promise.all(isler);
  }

  async #yukle(kimlikler: string[]): Promise<void> {
    const k = this.kasaba;
    const eksik = kimlikler.filter((o) => !k.kar.has(o));
    // Bir karakterin üç anahtarı (karakter, ilişki, iz) hep aynı toplu okumada olsun diye kimlik kimlik bölünür.
    const grup = Math.floor(DEPO_TOPLU_SINIR / 3);
    for (let i = 0; i < eksik.length; i += grup) {
      const kimlikParca = eksik.slice(i, i + grup);
      const veri = await this.#depo.alCok<unknown>(kimlikParca.flatMap((o) => [KAR + o, ILI + o, ISK + o]));
      for (const o of kimlikParca) {
        const kar = veri.get(KAR + o) as Karakter | undefined;
        if (!kar) continue;
        const isk = veri.get(ISK + o) as Karakter["isk"] | undefined;
        if (isk) {
          kar.isk = isk;
          this.#iskYazili.add(o);
        }
        k.kar.set(o, kar);
        k.ili.set(o, (veri.get(ILI + o) as IliskiHaritasi | undefined) ?? {});
      }
    }
  }

  async #sayfa(p: number): Promise<Olay[]> {
    let s = this.#sayfalar.get(p);
    if (!s) {
      s = (await this.#depo.al<Olay[]>(SAYFA + p)) ?? [];
      this.#sayfalar.set(p, s);
    }
    return s;
  }

  async #olayEkle(t: OlayTaslagi, ay: number): Promise<Olay> {
    const m = this.#meta;
    const s = ++m.sq;
    const p = Math.floor((s - 1) / OLAY_SAYFA);
    const o: Olay = { s, a: ay, ...t };
    (await this.#sayfa(p)).push(o);
    this.#kirli.add(SAYFA + p);
    if (p - m.ep >= TUTULAN_SAYFA) {
      const ilk = p - TUTULAN_SAYFA + 1;
      for (let q = m.ep; q < ilk; q++) {
        this.#silinecek.add(SAYFA + q);
        this.#kirli.delete(SAYFA + q);
        this.#sayfalar.delete(q);
      }
      m.ep = ilk;
    }
    return o;
  }

  /** Herkese açık armağan duyurusu taraflara yinelenmez (kendi satırları vardır); engelliye hiç görünmez. */
  #gorur(o: Olay, kar: Karakter): boolean {
    if (!gorebilir(o, kar)) return false;
    if (o.t !== "debdebe" || o.g !== "") return true;
    return o.w !== kar.o && o.h !== kar.o && !engelliMi(this.kasaba.tp, kar.o, o.w) && !engelliMi(this.kasaba.tp, kar.o, o.h);
  }

  /** `sonra`dan sonraki olaylar (süzgeçten geçenler); `son` taranan son sıradır (görünmeyenler dahil). */
  async #oku(sonra: number, enCok: number, suzgec: (o: Olay) => boolean): Promise<{ olaylar: Olay[]; son: number }> {
    const m = this.#meta;
    let s = Math.max(sonra + 1, m.ep * OLAY_SAYFA + 1);
    let son = Math.max(sonra, s - 1);
    const olaylar: Olay[] = [];
    for (let taranan = 0; s <= m.sq && olaylar.length < enCok && taranan < OKUMA_SAYFA_EN_COK; taranan++) {
      const p = Math.floor((s - 1) / OLAY_SAYFA);
      for (const o of await this.#sayfa(p)) {
        if (o.s < s) continue;
        son = o.s;
        if (suzgec(o)) {
          olaylar.push(o);
          if (olaylar.length >= enCok) break;
        }
      }
      s = (p + 1) * OLAY_SAYFA + 1;
    }
    return { olaylar, son: Math.min(son, m.sq) };
  }

  async #siradan(siralar: number[]): Promise<Olay[]> {
    const sonuc: Olay[] = [];
    for (const s of siralar) {
      const p = Math.floor((s - 1) / OLAY_SAYFA);
      if (p < this.#meta.ep) continue;
      const o = (await this.#sayfa(p)).find((x) => x.s === s);
      if (o) sonuc.push(o);
    }
    return sonuc;
  }

  /**
   * Kaçan ay dönümlerini sırayla işler (en çok `azami` ay). `kalan` > 0 ise çağıran kısa süre sonra
   * yeniden çağırmalıdır (alarm). Dönüm için bütün sakinlerin karakteri yüklenir.
   */
  async yetistir(simdi: number, azami = AZAMI_YETISTIRME): Promise<{ islenen: number; kalan: number }> {
    const k = this.kasaba;
    this.#simdi = Math.max(this.#simdi, simdi);
    const hedef = oyunAyi(simdi);
    if (k.ay >= hedef) return { islenen: 0, kalan: 0 };
    await this.#yukle(k.sakin.map((s) => s.o));
    let islenen = 0;
    while (k.ay < hedef && islenen < azami) {
      const ay = k.ay + 1;
      // Faz 6: süresi dolan ilan/ısmarlama iadeleri kendi defter kalemleriyle; kalan akçe farkı "donum" kalemine.
      for (const t of ekonomiDonumu(k, ay)) await this.#olayEkle(t, ay);
      const pa0 = new Map([...k.kar].map(([o, c]) => [o, c.pa]));
      const ayOlaylari = ayDonumu(k, ay);
      for (const t of ayOlaylari) await this.#olayEkle(t, ay);
      for (const t of hizmetNpcTalebiAc(k, ay, ayOlaylari)) await this.#olayEkle(t, ay);
      for (const t of siparisDonumu(k, ay, k.pr)) await this.#olayEkle(t, ay);
      for (const t of toplumDonumu(k, ay)) await this.#olayEkle(t, ay);
      for (const [o, c] of k.kar) defterYaz(c, ay, "donum", c.pa - (pa0.get(o) ?? c.pa));
      for (const t of barinmaDonumu(k, ay)) await this.#olayEkle(t, ay);
      for (const t of ucgenDonumu(k, ay)) await this.#olayEkle(t, ay);
      for (const t of toplulukDonumu(k, ay)) await this.#olayEkle(t, ay);
      for (const t of sucDonumu(k, ay)) await this.#olayEkle(t, ay);
      // Denetim eki: görev ulufesi rezervi çorba ve zahireden sonra (hazinenin en çok yarısı).
      hizmetGorevAcilisi(k, ay);
      // Tezgâh modeli: dükkân raflarının NPC satışı (hane bütçesi) ve han yolcu payı.
      for (const t of tezgahDonumu(k, ay)) await this.#olayEkle(t, ay);
      islenen++;
    }
    if (k.mk) {
      tezgahKayitlariAc(k, simdi);
      await this.#mulkOlaylari();
      this.#kirli.add(MULK);
    }
    this.#kirli.add(NPC).add(SIPARIS).add(SAKIN);
    if (k.tp) this.#kirli.add(TOPLUM);
    if (k.ek) this.#kirli.add(EKONOMI);
    if (k.ug) this.#kirli.add(UCGEN);
    if (k.tl) this.#kirli.add(TOPLULUK);
    if (k.su) this.#kirli.add(SUC);
    for (const s of k.sakin) this.#kirli.add(KAR + s.o).add(ILI + s.o);
    // Ölüler de yazılır (devir arşivi); devirle gelen vâris yeni kimliktedir.
    for (const o of k.kar.keys()) this.#kirli.add(KAR + o).add(ILI + o);
    await this.kaydet();
    return { islenen, kalan: hedef - k.ay };
  }

  /** Yönetim Y2: kimliksiz, yerleşim toplamlarından oluşan ekonomi sağlığı özeti. */
  async ekonomiSagligi(): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    await this.#yukle(k.sakin.map((s) => s.o));
    const oyuncular = [...k.kar.values()];
    const bakiyeler = oyuncular.map((c) => c.pa).filter(Number.isFinite).sort((a, b) => a - b);
    const toplamAkce = bakiyeler.reduce((s, x) => s + x, 0);
    const ortalamaAkce = bakiyeler.length ? Math.round(toplamAkce / bakiyeler.length) : 0;
    const orta = Math.floor(bakiyeler.length / 2);
    const medyanAkce = bakiyeler.length === 0 ? 0 : bakiyeler.length % 2
      ? bakiyeler[orta]!
      : Math.round((bakiyeler[orta - 1]! + bakiyeler[orta]!) / 2);
    const akis = oyuncular.reduce((t, c) => {
      const d = defterGorunumu(c, k.ay, 12).toplam;
      t.gelir += d.gelir;
      t.gider += d.gider;
      return t;
    }, { gelir: 0, gider: 0 });
    const stokAdet = Object.values(k.st ?? {}).reduce<number>((s, n) => s + (n ?? 0), 0);
    return basarili({
      yerlesim: k.y,
      oyunAyi: k.ay,
      oyuncuSayisi: bakiyeler.length,
      npcSayisi: k.npc.length,
      toplamAkce,
      bakiyeler,
      ortalamaAkce,
      medyanAkce,
      enDusukAkce: bakiyeler[0] ?? 0,
      enYuksekAkce: bakiyeler.at(-1) ?? 0,
      son12Ay: { gelir: akis.gelir, gider: akis.gider, net: akis.gelir - akis.gider },
      kasabaStokAdet: stokAdet,
      acikSiparis: k.sp?.filter((s) => s.durum === "acik").length ?? 0,
      // Eşya kademeleri (Dilim 4): yerleşimde çıkan efsanevi ve tılsımlı sayısı (denge izlemesi).
      esya: esyaSayaci(k),
    });
  }

  /**
   * Y3: yönetici telafisi (YonetimDO'dan; istemci ulaşamaz). `yon: "al"` akçe/mal alır: cüzdan sıfırın altına inmez,
   * adlı eşya (efsanevi/tılsımlı) düşmez; gerçekte alınan miktar `uygulanan` olarak döner. Tutar/adet üst sınırı
   * teknik sınırdır (TELAFI_TEKNIK_*); moderatör tavanları YonetimDO'da uygulanır. Yalnız hedef oyuncuya görünen olay
   * ve karakter bazlı tekrar güvenliği.
   */
  async yonetimTelafi(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      if (typeof govde.gerekce !== "string" || govde.gerekce.trim().length < 10 || govde.gerekce.trim().length > 240) return hata("gerekce_gecersiz");
      const gerekce = govde.gerekce.trim();
      const al = govde.yon === "al";
      if (govde.yon !== undefined && govde.yon !== "ver" && !al) return hata("deger_sinir_disi");
      let olayParam: Record<string, string | number>;
      let yanit: Record<string, unknown>;
      if (govde.tur === "akce") {
        if (typeof govde.tutar !== "number" || !Number.isInteger(govde.tutar) || govde.tutar < 1 || govde.tutar > TELAFI_TEKNIK_AKCE) return hata("deger_sinir_disi");
        const uygulanan = al ? Math.min(Math.max(0, kar.pa), govde.tutar) : govde.tutar;
        kar.pa += al ? -uygulanan : uygulanan;
        olayParam = { tutar: al ? -uygulanan : uygulanan, gerekce };
        yanit = { tur: "akce", yon: al ? "al" : "ver", tutar: govde.tutar, uygulanan, gerekce };
      } else if (govde.tur === "esya") {
        const mal = malBul(govde.mal);
        if (!mal) return hata("mal_gecersiz");
        if (typeof govde.adet !== "number" || !Number.isInteger(govde.adet) || govde.adet < 1 || govde.adet > TELAFI_TEKNIK_ADET) return hata("deger_sinir_disi");
        const once = kar.ev?.[mal] ?? 0;
        const sonra = envanterEkle(kar, mal, al ? -govde.adet : govde.adet);
        const uygulanan = Math.abs(sonra - once);
        olayParam = { mal, adet: al ? -uygulanan : uygulanan, gerekce };
        yanit = { tur: "esya", yon: al ? "al" : "ver", mal, adet: govde.adet, uygulanan, gerekce };
      } else {
        return hata("deger_sinir_disi");
      }
      ek.olay = { t: "yonetimTelafi", w: "kurum", h: kar.o, g: kar.o, n: 5, k: govde.tur === "akce" ? "olay.yonetim.telafiAkce" : "olay.yonetim.telafiEsya", p: olayParam };
      return basarili(yanit);
    });
  }

  /** Yönetim: oyuncu ayrıntısı (salt okuma; YonetimDO'dan, istemci ulaşamaz). Son işlemler: istek izleri ve aylık defter. */
  async yonetimAyrinti(hesapId: string): Promise<Sonuc<unknown>> {
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    await this.#yukle([s.o]);
    const kar = this.kasaba.kar.get(s.o);
    if (!kar) return hata("sakin_yok");
    const k = this.kasaba;
    const ev = kar.ev ?? {};
    return basarili({
      ad: kar.ad,
      yerlesim: k.y,
      yas: yas(kar.d, k.ay),
      olu: olduMu(kar),
      para: kar.pa,
      takat: kar.tk,
      nam: kar.nm,
      meslek: { ana: kar.ms?.a ?? "", ilerleme: Object.keys(kar.ms?.s ?? {}) },
      envanter: { cesit: Object.keys(ev).length, adet: Object.values(ev).reduce((t, n) => t + n, 0), mallar: ev },
      sonIstekler: (kar.ist ?? []).slice(-YONETIM_AYRINTI_ISTEK).reverse().map(([no, , z]) => ({ no, zaman: z ?? null })),
      defter: (kar.df ?? []).slice(-YONETIM_AYRINTI_DEFTER_AY).reverse().map(([ay, kalemler]) => ({ ay, kalemler })),
    });
  }

  /**
   * Darbe ganimeti (BolgeDO → YerlesimDO; istemci ulaşamaz). "ganimetKes" kaybedenin akçesinden tavan kadar keser,
   * "ganimetPay" kazananın payını yazar. `istekNo` karakterde kalıcı saklanır: aynı adım yeniden gelirse akçe
   * değişmez, ilk tutar döner. Kesinti tutarını sunucu canlı akçeden hesaplar; çağıran tutar veremez.
   */
  async ganimet(islem: "ganimetKes" | "ganimetPay", hesapId: string, govde: unknown): Promise<Sonuc<{ tutar: number }>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const { istekNo, darbeId, ay } = govde;
    if (typeof istekNo !== "string" || istekNo.length < 8 || istekNo.length > 200 || !istekNo.startsWith("darbe:")) return hata("gecersiz_istek");
    if (typeof darbeId !== "string" || darbeId.length === 0 || darbeId.length > 100) return hata("gecersiz_istek");
    if (typeof ay !== "number" || !Number.isInteger(ay)) return hata("gecersiz_istek");
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const gn = (kar.gn ??= { d: [] });
    const onceki = gn.d.find((x) => x[0] === istekNo);
    if (onceki) return basarili({ tutar: onceki[1] });
    let tutar: number;
    if (islem === "ganimetKes") {
      // Ölünün terekesi kesilmez; kayıt da düşülmez (yeniden gelirse yine sıfır döner).
      if (olduMu(kar)) return basarili({ tutar: 0 });
      const kes = ganimetKesinti(kar.pa, gn.s ? { darbeId: gn.s[0], ay: gn.s[1] } : undefined, darbeId, ay);
      tutar = kes.tutar;
      if (kes.neden === "uygulandi") gn.s = [darbeId, ay];
      kar.pa -= tutar;
    } else {
      if (olduMu(kar)) return hata("olu");
      if (typeof govde.tutar !== "number" || !Number.isInteger(govde.tutar) || govde.tutar < 1 || govde.tutar > GANIMET_PAY_EN_COK) return hata("deger_sinir_disi");
      tutar = govde.tutar;
      kar.pa += tutar;
    }
    const k = this.kasaba;
    defterYaz(kar, k.ay, "darbe", islem === "ganimetKes" ? -tutar : tutar);
    gn.d.push([istekNo, tutar]);
    if (gn.d.length > GANIMET_IZ_EN_COK) gn.d.splice(0, gn.d.length - GANIMET_IZ_EN_COK);
    if (tutar > 0) {
      await this.#olayEkle({
        t: "darbeGanimet", w: "kurum", h: kar.o, g: kar.o, n: 6,
        k: islem === "ganimetKes" ? "olay.darbe.ganimetKayip" : "olay.darbe.ganimetPay",
        p: islem === "ganimetKes" ? { tutar, yuzde: GANIMET_AKCE_YUZDE } : { tutar },
      }, k.ay);
    }
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili({ tutar });
  }

  /** Sakin kaydı (tekrar güvenli): ocak seçilir, karakter kurulur, yerleşime "yeni gelen" olayı düşer. */
  async sakinEkle(kayit: SakinKaydi): Promise<Sonuc<{ id: string }>> {
    const k = this.kasaba;
    const mevcut = k.sakin.find((s) => s.h === kayit.hesapId);
    if (mevcut) return basarili({ id: mevcut.o });
    if (
      !nesneMi(kayit) ||
      typeof kayit.hesapId !== "string" ||
      typeof kayit.ad !== "string" ||
      (kayit.cinsiyet !== "erkek" && kayit.cinsiyet !== "kadın") ||
      !Number.isInteger(kayit.dogumAyi)
    ) {
      return hata("gecersiz_istek");
    }
    const o = oyuncuNoAl(k);
    const ocak = ocakSec(k, kayit.hesapId);
    const sakin: Sakin = { o, h: kayit.hesapId, ad: kayit.ad, k: kayit.cinsiyet === "kadın" ? 1 : 0, d: kayit.dogumAyi, e: ocak.e, mk: "", ma: -1e9, gi: k.ay };
    const kar = karakterOlustur(sakin, ocak, k.ay);
    // Hesabın ilk karakteri (vâris ve devir karakteri buradan geçmez): bir kez ek başlangıç takatı.
    kar.tk = Math.min(TAKAT_TAVAN, kar.tk + ILK_KARAKTER_TAKAT);
    kar.im = Math.max(0, this.#meta.sq - OLAY_SAYFA);
    k.sakin.push(sakin);
    k.kar.set(o, kar);
    k.ili.set(o, {});
    this.#kirli.add(SAKIN).add(KAR + o).add(ILI + o);
    await this.#olayEkle({ t: "sakin", w: o, h: "", g: "", n: 3, k: "olay.yeniSakin", p: { kisi: oyuncuRef(sakin) } }, k.ay);
    const ortak = ortakIsAc(k, sakin, kayit.davetEden, k.ay);
    if (ortak) {
      this.#kirli.add(TOPLUM);
      await this.#olayEkle(ortak, k.ay);
    }
    await this.kaydet();
    return basarili({ id: o });
  }

  async #oyuncu(hesapId: string): Promise<Sonuc<{ s: Sakin; kar: Karakter; ili: IliskiHaritasi }>> {
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    await this.#yukle([s.o]);
    const kar = this.kasaba.kar.get(s.o);
    const ili = this.kasaba.ili.get(s.o);
    if (!kar || !ili) return hata("sakin_yok");
    // Göç (D1): (1) adımında mühürlenen karakter, iş tamamlanana ya da iptal edilene dek eylem kabul etmez.
    if (kar.gc?.d === "muhur") return hata("goc_suruyor");
    takatTazele(kar, this.kasaba.ay);
    return basarili({ s, kar, ili });
  }

  #tanidiklar(kar: Karakter, ili: IliskiHaritasi, dil: Dil) {
    const k = this.kasaba;
    const liste: { id: string; ad: string; isaret: Isaret; oyuncu?: true; gorus?: number; yuz?: Yuz }[] = [];
    for (const [id, isaret] of Object.entries(kar.tn)) {
      const ki = kisiCoz(id);
      if (ki?.tur === "npc") {
        const n = k.dizin.get(ki.i);
        if (!n) {
          delete kar.tn[id]; // ölen NPC listeden düşer
          continue;
        }
        liste.push({ id, ad: npcAdi(n, dil), isaret, gorus: gorusDegeri(k, n, kar, ili, k.ay), yuz: yuz(n, k.ay) });
      } else {
        const ad = kisiAdi(k, id, dil);
        const s = engelliMi(k.tp, kar.o, id) ? undefined : k.sakin.find((x) => x.o === id);
        if (ad) liste.push({ id, ad, isaret, oyuncu: true, ...(s ? { yuz: yuz(s, k.ay) } : {}) });
      }
    }
    return liste.sort((a, b) => Math.abs(b.gorus ?? 0) - Math.abs(a.gorus ?? 0));
  }

  #ben(kar: Karakter, ili: IliskiHaritasi, dil: Dil) {
    const k = this.kasaba;
    const ay = k.ay;
    const usta = kar.us ? k.dizin.get(kar.us) : undefined;
    const npcAlimTavan = k.pr?.NPC_AYLIK_KOTA ?? NPC_AYLIK_KOTA;
    return {
      id: kar.o,
      ad: kar.ad,
      cinsiyet: kar.k ? "kadın" : "erkek",
      yas: karakterYasi(kar, ay),
      dogumAyi: kar.d,
      ozellikler: adlandir(OZELLIKLER, kar.oz),
      ozellikPuani: kar.op,
      beceriler: adlandir(BECERILER, kar.be),
      nam: adlandir(NAMLAR, kar.nm),
      takat: { kalan: kar.tk, tavan: TAKAT_TAVAN, aylik: aylikTakat(kar, ay) },
      para: kar.pa,
      hal: halGorunumu(kar, ay),
      envanter: kar.ev ?? {},
      envanterKalite: kaliteGorunumu(kar),
      ismarlamaSicili: ismarlamaSicili(kar),
      meslek: kar.ms ?? null,
      kademeHizmet: KADEME_HIZMET,
      beceri: beceriGorunumu(kar),
      beceriOzet: beceriOzeti(kar, this.#simdi),
      tarifler: tarifListesi(kar),
      temelIsler: temelIsOnizleme(kar, oyuncuSayaci(k), ay, k.pr),
      ayakIsleri: ayakIsiOnizleme(kar, ay),
      ortakIsler: ortakIsGorunumu(k, kar.o, ay),
      npcKota: {
        sat: kalanSatisKotasi(kar, ay, oyuncuSayaci(k), npcSatisEki(k.pr)),
        satTavan: NPC_SATIS_KOTASI + npcSatisEki(k.pr),
        al: Object.fromEntries(MAL_IDLERI.filter((m) => MALLAR[m].taban > 0).map((m) => [m, npcAlimTavan - npcdenAlinan(kar, m, ay)])),
        alTavan: npcAlimTavan,
      },
      stok: stokGorunumu(k.st as KasabaStogu | undefined, kar, k.pr),
      hane: k.npc
        .filter((n) => n.e === kar.e)
        .map((n) => ({ id: npcKimlik(n.i), ad: npcAdi(n, dil), rol: akrabalik(k, n, kar) ?? "hane", yuz: yuz(n, ay) })),
      usta: usta ? { id: npcKimlik(usta.i), ad: npcAdi(usta, dil), meslek: meslekGorunumu(usta, ay) } : null,
      mekan: kar.ma === ay ? kar.mk : null,
      karar: kar.kr || null,
      kulYemini: kar.ky === 1,
      muhurlu: kar.ky === 2,
      hanedan: hanedanOzeti(kar, ay),
      tanidiklar: this.#tanidiklar(kar, ili, dil),
      ogrenme: ogrenmeDurumu(kar, ay),
    };
  }

  /** GET /v1/yerlesim: saat, yerleşim, benim karakterim, harita, Dönüş Kartı, öneriler, imleç. */
  async durum(hesapId: string, simdi: number, dilHam: unknown): Promise<Sonuc<unknown>> {
    const dil = dilCoz(dilHam);
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar, ili } = r.deger;
    const k = this.kasaba;
    const ay = k.ay;
    // Barınma ve dönüş ekranı (Faz 14): son görülme güncellenmeden önce.
    const donus = donusHazirla(k, kar, simdi);
    const yeni = (await this.#oku(Math.max(kar.im, this.#meta.sq - KART_TARAMA), Number.POSITIVE_INFINITY, (o) => this.#gorur(o, kar))).olaylar;
    const oturumSurer = simdi - kar.kz < OTURUM_ARASI_MS;
    let kart: Olay[];
    if (yeni.length > 0 || !oturumSurer) {
      const onceki = oturumSurer ? (await this.#siradan(kar.kt)).filter((o) => this.#gorur(o, kar)) : [];
      kart = donusKartiSec([...onceki, ...yeni], kar);
      kar.kt = kart.map((o) => o.s);
    } else kart = (await this.#siradan(kar.kt)).filter((o) => this.#gorur(o, kar));
    if (kar.yd) {
      // Bir kez, gösterildiği oturum boyunca durur.
      kar.yd = kar.yd.filter((x) => x.g === undefined || oturumSurer);
      for (const x of kar.yd) x.g ??= simdi;
      if (kar.yd.length === 0) delete kar.yd;
      else kart = kartaDevirKoy(kart, kar);
    }
    kar.im = this.#meta.sq;
    kar.kz = simdi;

    const oneriler: { id: string; ad: string; gorus: number }[] = [];
    for (const a of Object.keys(ili)) {
      const n = a === "0" ? undefined : k.dizin.get(Number(a));
      if (!n || kar.tn[npcKimlik(n.i)]) continue;
      const g = gorusDegeri(k, n, kar, ili, ay);
      if (Math.abs(g) >= 15) oneriler.push({ id: npcKimlik(n.i), ad: npcAdi(n, dil), gorus: g });
    }
    oneriler.sort((a, b) => Math.abs(b.gorus) - Math.abs(a.gorus));

    const y = yerlesimBul(k.y);
    this.#simdi = Math.max(this.#simdi, simdi);
    await this.#beceriTamamla(kar);
    const ben = this.#ben(kar, ili, dil);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili({
      saat: { simdi, oyunAyi: ay, ...takvim(ay), sonrakiDonum: sonrakiDonum(simdi) },
      yerlesim: { id: k.y, ad: y?.ad ?? k.y, tur: k.tur, beylik: y?.beylik ?? "", npc: k.npc.length, oyuncu: k.sakin.length, nabiz: arkaPlanGorunumu(k.ap, ay) },
      ben,
      harita: harita(k, ay, dil, (o) => engelliMi(k.tp, kar.o, o)),
      donusKarti: kart.map((o) => olayYaz(o, dil)),
      oneriler: oneriler.slice(0, 3),
      imlec: this.#meta.sq,
      barinma: donus.barinma,
      donusEkrani: donus.donusEkrani,
      etkinlikler: etkinlikGorunumu(k, kar),
      // Süs defteri: ad ve portre çizen bütün ekranlar buradan okur (süre sunucuda).
      susler: susDefteri(k.sakin, simdi, (o) => engelliMi(k.tp, kar.o, o)),
    });
  }

  /** GET /v1/olaylar?imlec=: imleçten sonraki görünür olaylar (sayfalı). */
  async olaylar(hesapId: string, imlecHam: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    const dil = dilCoz(dilHam);
    let imlec = 0;
    if (imlecHam !== undefined && imlecHam !== null && imlecHam !== "") {
      if (typeof imlecHam !== "string" || !/^[0-9]{1,12}$/.test(imlecHam)) return hata("imlec_gecersiz");
      imlec = Number(imlecHam);
    }
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const { olaylar, son } = await this.#oku(Math.min(imlec, this.#meta.sq), OLAY_YANIT_EN_COK, (o) => this.#gorur(o, kar));
    return basarili({
      olaylar: olaylar.map((o) => olayYaz(o, dil)),
      imlec: son,
      dahaVar: son < this.#meta.sq,
      eksik: imlec < this.#meta.ep * OLAY_SAYFA,
    });
  }

  /** GET /v1/kisi/:id: profil, sana bakışın dökümü, eylemler ve şansları; üçüncü kişilere bakış §13.9'a göre. */
  async kisi(hesapId: string, kisiHam: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    const dil = dilCoz(dilHam);
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar, ili } = r.deger;
    const k = this.kasaba;
    const ay = k.ay;
    const ki = kisiCoz(kisiHam);
    if (!ki) return hata("kisi_yok");
    if (ki.tur === "oyuncu") {
      const s = k.sakin.find((x) => x.o === ki.o);
      if (!s) return hata("kisi_yok");
      return basarili({
        id: s.o,
        ad: s.ad,
        oyuncu: true,
        ben: s.o === kar.o,
        cinsiyet: s.k ? "kadın" : "erkek",
        yas: yas(s.d, ay),
        mekan: s.ma === ay ? s.mk : null,
        tanidik: kar.tn[s.o] ?? null,
      });
    }
    const npc = k.dizin.get(ki.i);
    if (!npc) return hata("kisi_yok");
    const id = npcKimlik(npc.i);
    const aile: { id: string; ad: string; rol: string }[] = [];
    const aileEkle = (n: Npc | undefined, rol: string) => {
      if (n) aile.push({ id: npcKimlik(n.i), ad: npcAdi(n, dil), rol });
    };
    if (npc.es) aileEkle(k.dizin.get(npc.es), "es");
    if (npc.an) aileEkle(k.dizin.get(npc.an), "anne");
    if (npc.ba) aileEkle(k.dizin.get(npc.ba), "baba");
    for (const o of k.npc) {
      if (o.an === npc.i || o.ba === npc.i) aileEkle(o, "evlat");
      else if (o !== npc && kardesMi(o, npc)) aileEkle(o, "kardes");
    }
    const bakis = gorus(k, npc, kar, ili, ay);
    const yakin = bakis.toplam > YAKINLIK_ESIGI;
    const liste: { id: string; ad: string; tur: string; deger: number; oyuncu?: true }[] = [];
    if (yakin) {
      for (const b of npc.b) {
        const o = k.dizin.get(b[0]);
        const v = o ? npcNpcBakisi(npc, o) : undefined;
        if (o && v) liste.push({ id: npcKimlik(o.i), ad: npcAdi(o, dil), tur: v.tur, deger: v.deger });
      }
      const oyuncular = Object.keys(kar.tn).filter((x) => x.startsWith("o") && x !== kar.o);
      await this.#yukle(oyuncular);
      for (const o of oyuncular) {
        const ok = k.kar.get(o);
        if (ok) liste.push({ id: o, ad: ok.ad, tur: "oyuncu", deger: gorusDegeri(k, npc, ok, k.ili.get(o), ay), oyuncu: true });
      }
    }
    const eylemler = NPC_EYLEMLERI.map((tur) => {
      const engel = eylemKapisi(k, tur, kar, npc, ay);
      const sansVar = engel === undefined || engel === "takat_yok" || engel === "para_yok" || engel === "ogrenme_kapali";
      const tekrar = tekrarSayisi(ili[npc.i], tur, ay);
      return {
        tur,
        takat: EYLEMLER[tur].takat,
        acik: engel === undefined,
        ...(engel ? { engel } : {}),
        ...(sansVar ? { sans: eylemSansi(k, tur, npc, kar, ili, ay) } : {}),
        getiri: { tekrar, carpan: Math.round(getiriCarpani(tekrar) * 100) / 100 },
      };
    });
    return basarili({
      id,
      ad: npcAdi(npc, dil),
      cinsiyet: npc.k ? "kadın" : "erkek",
      yas: yas(npc.d, ay),
      meslek: meslekGorunumu(npc, ay),
      huy: HUYLAR[npc.h] ?? "",
      tuhaflik: TUHAFLIKLAR[npc.q] ?? "",
      hayal: HAYALLER[npc.r] ?? "",
      gundem: GUNDEM_ADI[npc.g] || null,
      mekan: npcMekani(k, npc, ay) ?? null,
      aile,
      sanaBakis: bakis,
      sanaBakisEksen: eksenler(bakis),
      bakislari: { gorunur: yakin, liste },
      eylemler,
      tanidik: kar.tn[id] ?? null,
    });
  }

  /** POST /v1/eylem {tur, hedef?, secim?, ozellik?, istekNo, dil?}. Aynı istekNo aynı yanıtı döndürür. */
  async eylem(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    const no = istekNoCoz(govde);
    if (!no.ok) return no;
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { s, kar, ili } = r.deger;
    const onceki = istekBul(kar, no.deger);
    if (onceki) return onceki.tur === "yanit" ? basarili(onceki.yanit) : hata("istek_tekrar");
    const girdi = eylemGirdisiCoz(govde);
    if (!girdi.ok) return girdi;
    const k = this.kasaba;
    const ay = k.ay;
    const dil = dilCoz(nesneMi(govde) ? govde.dil : undefined);
    const pa0 = kar.pa;
    const sonuc = eylemYap(k, kar, ili, girdi.deger, ay, sirliZar("eylem", k.y, ay, kar.o, kar.en));
    if (!sonuc.ok) return sonuc;
    defterYaz(kar, ay, "eylem", kar.pa - pa0);
    const olay = sonuc.deger.olay ? olayYaz(await this.#olayEkle(sonuc.deger.olay, ay), dil) : undefined;
    // Söylenti: başarılı hediye ve yardımı aynı mekândaki NPC'ler görür (muhatap NPC zaten bilir).
    const tur = girdi.deger.tur;
    const hedefId = sonuc.deger.sonuc.hedef;
    if (sonuc.deger.sonuc.basari && hedefId && (tur === "hediye" || tur === "yardim")) {
      const tanik = mekanTaniklari(k, kar.mk, [Number(hedefId.slice(1))], ay, `eylem:${kar.o}:${kar.en}`);
      if (soylentiEkle(k, tur, kar.o, hedefId, tanik, ay)) this.#kirli.add(TOPLUM);
    }
    s.mk = kar.mk;
    s.ma = kar.ma;
    const hedef = sonuc.deger.sonuc.hedef;
    const yanit = {
      ...sonuc.deger.sonuc,
      ...(hedef ? { hedefAd: kisiAdi(k, hedef, dil) ?? null } : {}),
      ...(olay ? { olay } : {}),
    };
    istekYaz(kar, no.deger, yanit, this.#simdi);
    this.#kirli.add(KAR + kar.o).add(ILI + kar.o).add(SAKIN);
    await this.kaydet();
    return basarili(yanit);
  }

  /** istekNo'lu yazma işlemlerinin ortak kabuğu: aynı istekNo aynı yanıtı döndürür, ikinci kez etki üretmez. */
  async #tekrarGuvenli(
    hesapId: string,
    govde: unknown,
    isle: (kar: Karakter, s: Sakin, ay: number, ek: TekrarEki) => Sonuc<Record<string, unknown>>,
    kalem = "diger",
  ): Promise<Sonuc<unknown>> {
    const no = istekNoCoz(govde);
    if (!no.ok) return no;
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { s, kar, ili } = r.deger;
    const onceki = istekBul(kar, no.deger);
    if (onceki) return onceki.tur === "yanit" ? basarili(onceki.yanit) : hata("istek_tekrar");
    if (olduMu(kar)) return hata("olu");
    const ay = this.kasaba.ay;
    const bitti = await this.#beceriTamamla(kar);
    const ek: TekrarEki = { ili, olay: undefined, siparis: false, olaylar: [], digerleri: [], toplum: false };
    const pa0 = new Map([...this.kasaba.kar].map(([o, c]) => [o, c.pa]));
    const sonuc = isle(kar, s, ay, ek);
    if (!sonuc.ok) {
      if (bitti) await this.kaydet();
      return sonuc;
    }
    this.#defterIsle(pa0, ek, ay, kalem);
    const dil = dilCoz(nesneMi(govde) ? govde.dil : undefined);
    const olay = ek.olay ? olayYaz(await this.#olayEkle(ek.olay, ay), dil) : undefined;
    for (const t of ek.olaylar) await this.#olayEkle(t, ay);
    for (const o of ek.digerleri) if (this.kasaba.kar.has(o)) this.#kirli.add(KAR + o).add(ILI + o);
    if (ek.toplum) this.#kirli.add(TOPLUM);
    const yanit = structuredClone({ ...sonuc.deger, ...(olay ? { olay } : {}), envanter: kar.ev ?? {}, para: kar.pa, takat: kar.tk });
    istekYaz(kar, no.deger, yanit, this.#simdi);
    this.#kirli.add(KAR + kar.o).add(ILI + kar.o).add(SAKIN);
    if (ek.siparis) this.#kirli.add(SIPARIS);
    if (ek.ekonomi) this.#kirli.add(EKONOMI);
    if (ek.topluluk) this.#kirli.add(TOPLULUK);
    if (ek.kervan) this.#kirli.add(KERVAN);
    if (ek.suc && this.kasaba.su) this.#kirli.add(SUC);
    if (ek.mulk && this.kasaba.mk) this.#kirli.add(MULK);
    await this.kaydet();
    return basarili(yanit);
  }

  /** Defter (Faz 6): açık kalemleri, sonra akçesi değişen her oyuncunun kalan farkını varsayılan kaleme yazar. */
  #defterIsle(pa0: Map<string, number>, ek: TekrarEki, ay: number, kalem: string): void {
    const acik = new Map<string, number>();
    for (const [o, km, tutar] of ek.defter ?? []) {
      const c = this.kasaba.kar.get(o);
      if (!c) continue;
      defterYaz(c, ay, km, tutar);
      acik.set(o, (acik.get(o) ?? 0) + tutar);
    }
    for (const [o, c] of this.kasaba.kar) {
      const once = pa0.get(o);
      if (once === undefined) continue;
      const fark = c.pa - once - (acik.get(o) ?? 0);
      if (fark !== 0) defterYaz(c, ay, kalem, fark);
      if (c.pa !== once) this.#kirli.add(KAR + o);
    }
  }

  /**
   * Faz 6 ekonomi uçlarının yazma kabuğu (ekonomi-uclar.ts): `yukle` oyuncularını yükler, istekNo'lu işlemi
   * yürütür; ekonomi kaydı, değişen öteki oyuncular ve defter yazılır.
   */
  async ekonomiYaz(
    hesapId: string,
    govde: unknown,
    kalem: string,
    yukle: readonly string[],
    isle: (kar: Karakter, ay: number, ek: TekrarEki) => Sonuc<Record<string, unknown>>,
  ): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    const yuklenecek = yukle.filter((o) => k.sakin.some((x) => x.o === o));
    if (yuklenecek.length > 0) await this.#yukle(yuklenecek);
    return this.#tekrarGuvenli(
      hesapId,
      govde,
      (kar, _s, ay, ek) => {
        const r = isle(kar, ay, ek);
        if (r.ok) ek.ekonomi = true;
        return r;
      },
      kalem,
    );
  }

  /** Faz 6 ekonomi okuma uçları: sakin karakteriyle okur (yazmaz). */
  async ekonomiOku(hesapId: string, oku: (kar: Karakter, ay: number) => Sonuc<unknown>): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    return oku(r.deger.kar, this.kasaba.ay);
  }

  /**
   * E5–E7 topluluk uçlarının yazma kabuğu (topluluk-uclar.ts): `yukle` oyuncularını yükler, istekNo'lu işlemi
   * yürütür; topluluk kaydı, değişen öteki oyuncular ve defter ("topluluk" kalemi) yazılır. `simdi` gerçek zamandır.
   */
  async toplulukYaz(
    hesapId: string,
    govde: unknown,
    yukle: readonly string[],
    isle: (kar: Karakter, ay: number, ek: TekrarEki, simdi: number) => Sonuc<Record<string, unknown>>,
  ): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    const yuklenecek = yukle.filter((o) => k.sakin.some((x) => x.o === o));
    if (yuklenecek.length > 0) await this.#yukle(yuklenecek);
    return this.#tekrarGuvenli(
      hesapId,
      govde,
      (kar, _s, ay, ek) => {
        const r = isle(kar, ay, ek, this.#simdi);
        if (r.ok) ek.topluluk = true;
        return r;
      },
      "topluluk",
    );
  }

  /** Bu kişinin dosyalarındaki ve ortaklıklarındaki öteki oyuncular: karar ve görünüm için önce yüklenir. */
  async #sucTaraflari(hesapId: string, ek: readonly string[] = []): Promise<void> {
    const o = this.kasaba.sakin.find((x) => x.h === hesapId)?.o;
    if (!o) return;
    const l = [...ek, ...sucTaraflari(this.kasaba, o)].filter((x) => x !== o && this.kasaba.sakin.some((s) => s.o === x));
    if (l.length) await this.#yukle([...new Set(l)]);
  }

  /** Suç ve asayiş yazma kabuğu (suc-uclar.ts). Değişen herkes (ortak, aydınlatanlar) ve suç defteri yazılır. */
  async sucYaz(hesapId: string, govde: unknown, yukle: readonly string[], isle: (kar: Karakter, ay: number, ek: TekrarEki) => Sonuc<Record<string, unknown>>): Promise<Sonuc<unknown>> {
    await this.#sucTaraflari(hesapId, yukle);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const taraflar = sucTaraflari(this.kasaba, kar.o);
      const r = isle(kar, ay, ek);
      if (r.ok) {
        ek.suc = true;
        ek.topluluk = true;
        ek.digerleri.push(...yukle, ...taraflar);
      }
      return r;
    });
  }

  async sucOku(hesapId: string, oku: (kar: Karakter, ay: number) => Sonuc<unknown>): Promise<Sonuc<unknown>> {
    await this.#sucTaraflari(hesapId);
    return this.toplulukOku(hesapId, oku);
  }

  /** Topluluk okuma ucu: sakin karakteriyle okur (yazmaz). */
  async toplulukOku(hesapId: string, oku: (kar: Karakter, ay: number, simdi: number) => Sonuc<unknown>): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    return oku(r.deger.kar, this.kasaba.ay, this.#simdi);
  }

  /** İç yazma (istekNo'suz, doğası gereği tekrar güvenli; ör. müdavim ziyareti): karakter, sakin ve olaylar yazılır. */
  async karakterYaz(
    hesapId: string,
    isle: (kar: Karakter, s: Sakin, ay: number, simdi: number) => Sonuc<{ deger: unknown; olaylar: OlayTaslagi[] }>,
  ): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { s, kar } = r.deger;
    if (olduMu(kar)) return hata("olu");
    const ay = this.kasaba.ay;
    const sonuc = isle(kar, s, ay, this.#simdi);
    if (!sonuc.ok) return sonuc;
    for (const t of sonuc.deger.olaylar) await this.#olayEkle(t, ay);
    this.#kirli.add(KAR + kar.o).add(SAKIN);
    await this.kaydet();
    return basarili(sonuc.deger.deger);
  }

  /** Yerel oyuncu kimliğini çözer (yalnız bu yerleşimin sakini). */
  sakinKimligi(ham: unknown): string | undefined {
    return this.#sakinKimligi(ham);
  }

  /** Süresi dolan beceri öğrenmesini tamamlar; oyuncuya özel olay (Dönüş Kartı maddesi) düşer. */
  async #beceriTamamla(kar: Karakter) {
    const t = ogrenmeTamamla(kar, this.#simdi);
    if (!t) return null;
    const p: Record<string, OlayParam> = t.tur === "ogrenme" ? { meslek: t.meslek, dugum: t.dugum, seviye: t.seviye } : { meslek: t.meslek };
    await this.#olayEkle({ t: "beceri", w: kar.o, h: kar.o, g: kar.o, n: 4, k: t.tur === "ogrenme" ? "olay.beceri.tamam" : "olay.beceri.yeniden", p }, this.kasaba.ay);
    this.#kirli.add(KAR + kar.o);
    return t;
  }

  /** GET /v1/beceri?meslek=: ağaç + oyuncu durumu (beceri ağacı v2). */
  async beceri(hesapId: string, meslekHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const bitti = await this.#beceriTamamla(kar);
    const g = agacGorunumu(kar, meslekHam, this.#simdi);
    if (bitti) await this.kaydet();
    return g;
  }

  /**
   * Beceri yazma işlemleri (istekNo'lu): ogren {meslek, dugum}, iptal {}, hizlandir {kaynak}, yeniden {meslek}.
   * Yanıtta süren öğrenme ve ilgili meslek ağacının puanı döner.
   */
  async beceriYaz(hesapId: string, islem: "ogren" | "iptal" | "hizlandir" | "yeniden", govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const simdi = this.#simdi;
    if (islem === "hizlandir") {
      // Eğitimde ustanın karakteri gerekir (kademesine göre oran).
      const r = await this.#oyuncu(hesapId);
      if (r.ok && r.deger.kar.bo) {
        const u = ciraklikUstasi(this.kasaba, r.deger.kar.o, r.deger.kar.bo.m);
        if (u) await this.#yukle([u]);
      }
    }
    return this.#tekrarGuvenli(hesapId, govde, (kar) => {
      let r: Sonuc<Record<string, unknown>>;
      if (islem === "ogren") r = beceriOgren(kar, govde.meslek, govde.dugum, simdi);
      else if (islem === "iptal") r = beceriIptal(kar, simdi);
      else if (islem === "hizlandir")
        r = beceriHizlandir(kar, govde.kaynak, simdi, (m) => {
          const o = ciraklikUstasi(this.kasaba, kar.o, m);
          const u = o ? this.kasaba.kar.get(o) : undefined;
          return u ? { o: u.o, kademe: u.ms?.s[m]?.kd ?? 0 } : undefined;
        }, nesneMi(govde.kisaltma) ? (govde.kisaltma as { dk?: number; oran?: number }) : undefined);
      else r = beceriYeniden(kar, govde.meslek, simdi, hanedanKasabasi(this.kasaba));
      if (!r.ok) return r;
      return basarili({ ...r.deger, beceri: beceriGorunumu(kar), beceriOzet: beceriOzeti(kar, simdi) });
    }, "beceri");
  }

  /** Debdebe kısaltması iadesi (yalnız HesapDO): kısaltılan süre geri eklenir; istekNo'lu, tekrar güvenli. */
  async beceriKisaltmaGeri(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const simdi = this.#simdi;
    return this.#tekrarGuvenli(hesapId, govde, (kar) => {
      const r = beceriKisaltmaGeri(kar, govde.ms, simdi);
      if (!r.ok) return r;
      return basarili({ ...r.deger, beceriOzet: beceriOzeti(kar, simdi) });
    }, "beceri");
  }

  /** POST /v1/meslek {islem: sec|yan|kademe, meslek, istekNo}. Düğüm öğrenme /v1/beceri/ogren'dedir (v2). */
  async meslek(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, s, ay) => {
      const m = govde.meslek;
      let r: Sonuc<unknown>;
      switch (govde.islem) {
        case "sec":
          r = meslekSec(kar, m, ay);
          if (r.ok) s.ms = meslekKaydi(kar).a || undefined;
          break;
        case "yan":
          r = yanSec(kar, m, ay);
          break;
        case "kademe":
          r = kademeAtla(kar, m, ay);
          break;
        default:
          return hata("gecersiz_istek");
      }
      if (!r.ok) return r;
      return basarili({ meslek: meslekKaydi(kar), kademeHizmet: KADEME_HIZMET, beceri: beceriGorunumu(kar), tarifler: tarifListesi(kar) });
    });
  }

  /** POST /v1/temel-is {is, istekNo}: herkese açık temel iş; çıktı, fırsat dökümü ve envanter. */
  async temelIs(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const sayac = oyuncuSayaci(this.kasaba);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay) => temelIsYap(kar, govde.is, sayac, ay));
  }

  /** POST /v1/ayak-isi {is, istekNo}: 13 yaş altının küçük işleri (ayda her biri bir kez). */
  async ayakIsi(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    // Davetli ile davet edenin ilk ortak işi: {is: "ortak", kisi}. Karşı taraf çevrimdışı olabilir, yüklenir.
    if (govde.is === "ortak") {
      const ben = this.kasaba.sakin.find((s) => s.h === hesapId)?.o;
      const karsi = ben ? ortakIsKarsi(this.kasaba, ben, govde.kisi) : undefined;
      if (karsi) await this.#yukle([karsi]);
      return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
        const r = ortakIsYap(this.kasaba, kar, karsi ? this.kasaba.kar.get(karsi) : undefined, ay);
        if (!r.ok) return r;
        ek.toplum = true;
        ek.digerleri.push(karsi!);
        ek.olaylar.push(...r.deger.olaylar);
        return basarili(r.deger.yanit);
      }, "eylem");
    }
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => ayakIsiYap(this.kasaba, kar, ek.ili, govde.is, ay, dilCoz(govde.dil)), "eylem");
  }

  /** POST /v1/taban-al {mal, adet, istekNo}: NPC taban arzından pahalı ve kotalı alım. */
  async tabanAl(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay) => npcdenAl(kar, govde.mal, govde.adet, ay, (this.kasaba.st ??= {}) as KasabaStogu, this.kasaba.pr), "npcAlim");
  }

  /** POST /v1/tarif {tarif, istekNo}: açık düğümlü tarif; girdi düşer, çıktı eklenir, Hal ve hizmet döner. */
  async tarif(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const r = tarifYap(kar, govde.tarif, ay);
      if (!r.ok) return r;
      const lv = levhaYaz(this.kasaba, kar, r.deger.tarif, r.deger.cikti.mal, r.deger.kalite.kademe, ay);
      if (lv) {
        ek.olaylar.push(lv.olay);
        ek.ekonomi = true;
      }
      const ur = (kar.ur ??= {});
      ur[r.deger.cikti.mal] = (ur[r.deger.cikti.mal] ?? 0) + r.deger.cikti.adet;
      return basarili({ ...r.deger, levha: lv ? true : false, tarifler: tarifListesi(kar) });
    });
  }

  /** POST /v1/sat {mal, adet, istekNo}: NPC'ye satış (aylık kotalı); birim fiyat dökümü ve kota döner. */
  async sat(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const sayac = oyuncuSayaci(this.kasaba);
    await this.#ortaklariYukle(hesapId);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const r = npcyeSat(kar, govde.mal, govde.adet, sayac, ay, (this.kasaba.st ??= {}) as KasabaStogu, this.kasaba.pr);
      if (!r.ok) return r;
      basariSay(kar, "sat:akce", r.deger.tutar);
      return basarili({ ...r.deger, ...this.#ortakPayiYaz(kar, r.deger.tutar, ay, ek) });
    }, "npcSatis");
  }

  /** POST /v1/siparis/teslim {siparis, istekNo, dil?}: ilk getiren alır; ödül, hizmet, teşekkür izi olayı. */
  async siparisTeslim(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    await this.#ortaklariYukle(hesapId);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const sp = this.kasaba.sp?.find((x) => x.id === govde.siparis);
      if (sp && this.#oncelik(kar, sp, ay).bekle) return hata("oncelik_bekle");
      const r = siparisTeslim(this.kasaba, kar, ek.ili, govde.siparis, ay);
      if (!r.ok) return r;
      if (sp) basariSay(kar, `teslim:${sp.mal}`, sp.adet);
      ek.olay = r.deger.olay;
      ek.siparis = true;
      return basarili({ ...r.deger.sonuc, hal: halGorunumu(kar, ay), ...this.#ortakPayiYaz(kar, r.deger.sonuc.odul, ay, ek) });
    }, "siparis");
  }

  /** GET /v1/siparisler?dil=: açık ve son kapanan siparişler (teşekkür izi), benim elimdeki adet. */
  async siparisler(hesapId: string, dilHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const k = this.kasaba;
    const kar = r.deger.kar;
    const liste = siparisGorunumu(k, kar, k.ay, dilCoz(dilHam)).map((g) => {
      const sp = k.sp?.find((x) => x.id === g.id);
      return sp ? { ...g, oncelik: this.#oncelik(kar, sp, k.ay) } : g;
    });
    return basarili({ siparisler: liste });
  }

  /** GET /v1/lonca: yerleşimin lonca tablosu (oyuncunun sakin olması gerekir). */
  async lonca(hesapId: string): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    return basarili({ lonca: loncaTablosu(this.kasaba) });
  }

  /** POST /v1/tanidik {hedef, isaret: "tanidik" | "dost" | "dusman" | null}. null işareti listeden çıkarır. */
  async tanidik(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar, ili } = r.deger;
    if (olduMu(kar)) return hata("olu");
    const k = this.kasaba;
    const ay = k.ay;
    const ki = kisiCoz(govde.hedef);
    const hedef = govde.hedef as string;
    const var_ = ki?.tur === "npc" ? k.dizin.has(ki.i) : ki ? k.sakin.some((s) => s.o === ki.o) : false;
    if (!ki || !var_) return hata("kisi_yok");
    if (hedef === kar.o) return hata("isaret_gecersiz");
    const isaret = govde.isaret;
    if (isaret === null || isaret === "sil") delete kar.tn[hedef];
    else {
      if (typeof isaret !== "string" || !ISARETLER.includes(isaret)) return hata("isaret_gecersiz");
      if (!acikMi(kar, ay, isaret)) return hata("ogrenme_kapali");
      // Oyuncular arası dostluk karşılıklıdır (istek/kabul); Faz 2'de yalnız tanıdık ve gizli düşman işareti.
      if (isaret === "dost" && ki.tur === "oyuncu") return hata("isaret_gecersiz");
      const onceki = kar.tn[hedef];
      if (!onceki && Object.keys(kar.tn).length >= TANIDIK_EN_COK) return hata("isaret_gecersiz");
      kar.tn[hedef] = isaret as Isaret;
      if (isaret === "dost" && onceki !== "dost") sayacArtir(kar, "dostluk");
    }
    const ogrenme = ogrenmeIlerle(kar, ay);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili({ tanidiklar: this.#tanidiklar(kar, ili, dilCoz(govde.dil)), ogrenme });
  }
  // ---------------------------------------------------------------- oyuncular arası (Faz 3a)

  /** Var olan sakin oyuncunun yerel kimliği. */
  /** Şikayet için: yerleşimdeki oyuncunun yerel kimliği → hesap kimliği (yalnız sakin olan sorar). */
  async sakinHesabi(hesapId: string, hedef: unknown): Promise<Sonuc<{ hesap: string }>> {
    if (!this.kasaba.sakin.some((x) => x.h === hesapId)) return hata("sakin_yok");
    const o = this.#sakinKimligi(hedef);
    // Han masasından gelen takma kimlik de çözülür (şikâyet).
    const s = this.kasaba.sakin.find((x) => (o ? x.o === o : ayniHesap(x.h, hedef)));
    return s ? basarili({ hesap: s.h }) : hata("kisi_yok");
  }

  #sakinKimligi(ham: unknown): string | undefined {
    const ki = kisiCoz(ham);
    return ki?.tur === "oyuncu" && this.kasaba.sakin.some((s) => s.o === ki.o) ? ki.o : undefined;
  }

  async #ortaklariYukle(hesapId: string): Promise<void> {
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (s && this.kasaba.tp) await this.#yukle(ortaklar(this.kasaba, s.o));
  }

  #ortakPayiYaz(kar: Karakter, tutar: number, ay: number, ek: TekrarEki): { ortakPayi?: { ortak: string; akce: number }[] } {
    const pay = ortakPayi(this.kasaba, kar, tutar, ay);
    if (pay.length === 0) return {};
    ek.digerleri.push(...pay.map((p) => p.ortak));
    ek.toplum = true;
    return { ortakPayi: pay };
  }

  /** Lonca siparişinde teveccüh önceliği: açılış ayında aynı meslekte daha yüksek kademeli biri varsa beklenir. */
  #oncelik(kar: Karakter, sp: Siparis, ay: number) {
    const meslek = MALLAR[sp.mal].meslek;
    // Ekonomik kademe: Debdebe armağanından gelen teveccüh sipariş önceliğine sayılmaz.
    const kademe = teveccuhEkonomiKademesi(kar, ay);
    let enYuksek = 0;
    for (const x of this.kasaba.sakin) if (x.o !== kar.o && x.ms === meslek && sakinEkonomiKademesi(x) > enYuksek) enYuksek = sakinEkonomiKademesi(x);
    const bekle = sp.kisi === undefined && sp.durum === "acik" && ay === sp.acilis && enYuksek >= TEVECCUH_ETKI.siparisKademe && enYuksek > kademe;
    return { kademe, enYuksek, bekle, kalem: { k: "siparis.oncelik.teveccuh", d: teveccuhEtkisi(kademe, "siparis") } };
  }

  /** Karşı oyuncuyu yükler ve istekNo'lu işlemi yürütür (ikisi de yazılır, toplum kaydı da). */
  async #karsilikli(
    hesapId: string,
    govde: Record<string, unknown>,
    isle: (kar: Karakter, diger: Karakter, ay: number, ek: TekrarEki) => Sonuc<Record<string, unknown>>,
  ): Promise<Sonuc<unknown>> {
    const h = this.#sakinKimligi(govde.hedef);
    if (h) await this.#yukle([h]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const diger = h ? this.kasaba.kar.get(h) : undefined;
      if (!diger) return hata("kisi_yok");
      if (diger.o === kar.o) return hata("kendine");
      ek.digerleri.push(diger.o);
      ek.toplum = true;
      return isle(kar, diger, ay, ek);
    }, "teklif");
  }

  #oyuncuEylemleri(kar: Karakter, o: Karakter, ay: number) {
    const t = this.kasaba.tp;
    const engel = engelliMi(t, kar.o, o.o);
    const yasBen = karakterYasi(kar, ay);
    const yasO = karakterYasi(o, ay);
    const kapi = (enAz: number) => (engel ? "engelli" : yasBen < enAz || yasO < enAz ? "yas_kapisi" : undefined);
    const bag = bagGorunumu(t, kar.o, o.o);
    const liste: { tur: string; islem?: string; acik: boolean; engel?: string; kalanAy?: number }[] = [];
    const ekle = (tur: string, islem: string | undefined, e: string | undefined) =>
      liste.push({ tur, ...(islem ? { islem } : {}), acik: e === undefined, ...(e ? { engel: e } : {}) });
    ekle("dostluk", bag === "dost" ? "bitir" : bag === "istekGeldi" ? "kabul" : bag === "istekGonderildi" ? "bekliyor" : "iste", bag === "dost" ? undefined : kapi(TEKLIF_YASI));
    for (const tur of OYUNCU_TEKLIF_TURLERI) {
      const ortak = tur === "ortak" ? ortakDenetle(this.kasaba, kar, o) : undefined;
      ekle(`teklif.${tur}`, undefined, (tur === "gorucu" ? oyuncuEvlilikEngeli(this.kasaba, kar, o, ay) : kapi(TEKLIF_YASI)) ?? (ortak && !ortak.ok ? ortak.hata : undefined));
      const son = liste[liste.length - 1]!;
      const bekle = tur === "gorucu" && son.acik ? gorucuBekleme(kar, o.o, ay) : 0;
      if (bekle > 0) Object.assign(son, { acik: false, engel: "gorucu_bekleme", kalanAy: bekle });
    }
    ekle("husumet", acikHusumet(t, kar.o, o.o) ? "kaldir" : "ilan", undefined);
    ekle("engelle", (t?.eg[kar.o] ?? []).includes(o.o) ? "kaldir" : "engelle", undefined);
    ekle("sikayet", undefined, undefined);
    return liste;
  }

  /** GET /v1/oyuncu/:id?dil=: oyuncu profili (yalnız görünür alanlar; kendi kimliğinle `ben: true`). */
  async oyuncu(hesapId: string, idHam: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    const dil = dilCoz(dilHam);
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const h = this.#sakinKimligi(idHam);
    if (!h) return hata("kisi_yok");
    await this.#yukle([h]);
    const o = this.kasaba.kar.get(h);
    if (!o) return hata("kisi_yok");
    const ay = this.kasaba.ay;
    return basarili({
      ...oyuncuProfili(this.kasaba, kar, o, dil),
      mesleki: mesleki(o, this.#simdi),
      teveccuh: teveccuhGorunumu(o, ay),
      ismarlamaSicili: ismarlamaSicili(o),
      vitrin: vitrinGorunumu(o, this.kasaba, kar),
      ...(o.o === kar.o ? {} : { ortaklik: ortaklikGorunumu(this.kasaba, kar, o) }),
      eylemler: o.o === kar.o ? [] : this.#oyuncuEylemleri(kar, o, ay),
    });
  }

  /** POST /v1/dostluk {hedef, islem: iste|kabul|ret|bitir, istekNo}. */
  async dostluk(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    // Ölen ya da göç eden dost artık sakin değildir; bağ kaydı yine de adıyla durur ve silinebilir.
    const eski = kisiCoz(govde.hedef);
    if (govde.islem === "bitir" && eski?.tur === "oyuncu" && !this.#sakinKimligi(govde.hedef)) {
      await this.#yukle([eski.o]);
      return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
        if (!dostluguSil(this.kasaba, kar, eski.o)) return hata("kisi_yok");
        ek.toplum = true;
        return basarili({ hedef: eski.o, bag: null });
      }, "teklif");
    }
    return this.#karsilikli(hesapId, govde, (kar, o, ay, ek) => {
      const r = dostlukIslem(this.kasaba, kar, o, govde.islem, ay);
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      return basarili({ hedef: o.o, bag: r.deger.bag });
    });
  }

  /** POST /v1/husumet {hedef, islem: ilan|kaldir, istekNo}. */
  async husumet(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#karsilikli(hesapId, govde, (kar, o, ay, ek) => {
      const r = husumetIslem(this.kasaba, kar, o, govde.islem, ay);
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      return basarili({ hedef: o.o, husumet: r.deger.husumet });
    });
  }

  /** POST /v1/teklif {tur, hedef, ...şartlar, istekNo}: emanet hemen kilitlenir; alıcıya özel olay düşer. */
  async teklif(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const dil = dilCoz(govde.dil);
    if (govde.is === "mektup") {
      const hedef = this.#sakinKimligi(govde.mektupHedef);
      if (!hedef) return hata("kisi_yok");
      await this.#yukle([hedef]);
    }
    return this.#karsilikli(hesapId, govde, (kar, o, ay, ek) => {
      const r = teklifOlustur(this.kasaba, kar, o, govde, ay);
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      return basarili({ teklif: teklifGorunumu(this.kasaba, r.deger.teklif, kar.o, dil) });
    });
  }

  /** POST /v1/teklif/:id/cevap {cevap: kabul|ret|geri|bitir|ode, tutar?, istekNo}. */
  async teklifCevap(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const dil = dilCoz(govde.dil);
    const k = this.kasaba;
    const t = teklifBul(k, govde.teklif);
    if (t) await this.#yukle([...teklifTaraflari(t), ...(t.s.yp ? [t.s.yp] : [])]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const r = teklifCevap(k, kar, govde.teklif, govde.cevap, govde, ay);
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      ek.digerleri.push(...teklifTaraflari(r.deger.teklif).filter((x) => x !== kar.o));
      ek.toplum = true;
      return basarili({ teklif: teklifGorunumu(k, r.deger.teklif, kar.o, dil) });
    }, "teklif");
  }


  /** POST /v1/arabuluculuk {islem: ac|cevap|geri, hedef?, arabulucu?, dosya?, cevap?, istekNo}.
   * Her işlem çağıranın kendi karakteriyle yapılır; üçüncü taraflar yalnız yerleşim kaydında güncellenir. */
  async oyuncuArabuluculuk(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const hedef = govde.islem === "ac" ? this.#sakinKimligi(govde.hedef) : undefined;
    const arabulucu = govde.islem === "ac" ? this.#sakinKimligi(govde.arabulucu) : undefined;
    if (govde.islem === "ac" && (!hedef || !arabulucu)) return hata("kisi_yok");
    if (hedef && arabulucu) await this.#yukle([hedef, arabulucu]);
    if (["cevap", "geri", "taslak", "imza", "uygula"].includes(String(govde.islem))) {
      const id = typeof govde.dosya === "string" && /^[1-9][0-9]{0,8}$/.test(govde.dosya) ? Number(govde.dosya) : -1;
      const dosya = oyuncuArabuluculukAl(toplumAl(k)).find(x => x.i === id);
      if (dosya) await this.#yukle([dosya.s, dosya.k, dosya.ar]);
    }
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      let sonuc: Sonuc<OyuncuArabuluculuk>;
      if (govde.islem === "ac") {
        const karsi = hedef ? k.kar.get(hedef) : undefined;
        const ar = arabulucu ? k.kar.get(arabulucu) : undefined;
        if (!karsi || !ar) return hata("sakin_yok");
        sonuc = oyuncuArabuluculukAc(k, kar, karsi, ar, ay);
      } else if (govde.islem === "cevap") {
        sonuc = oyuncuArabuluculukCevap(k, kar, govde.dosya, govde.cevap, ay);
      } else if (govde.islem === "geri") {
        sonuc = oyuncuArabuluculukGeriAl(k, kar, govde.dosya, ay);
      } else if (govde.islem === "taslak") {
        sonuc = oyuncuArabuluculukTaslak(k, kar, govde.dosya, govde.sTutari, govde.kTutari, govde.not, ay);
      } else if (govde.islem === "imza") {
        sonuc = oyuncuArabuluculukImzala(k, kar, govde.dosya, govde.surum, ay);
      } else if (govde.islem === "uygula") {
        sonuc = oyuncuArabuluculukUygula(k, kar, govde.dosya, ay);
      } else return hata("gecersiz_istek");
      if (!sonuc.ok) return sonuc;
      const d = sonuc.deger;
      ek.digerleri.push(...[d.s, d.k, d.ar].filter(o => o !== kar.o));
      ek.toplum = true;
      return basarili({ dosya: { id: String(d.i), durum: d.d, sikayetci: d.s, karsi: d.k, arabulucu: d.ar, riza: d.rs, uzlasma: d.uz, surum: d.sv, imza: d.im, acilisAyi: d.ac, sonCevapAyi: d.sa, sonAy: d.sonAy } });
    }, "arabuluculuk");
  }

  /** GET /v1/sakinler?imlec=: aynı yerleşimin oyuncuları (sayfalı; engelliler, ölenler ve kendisi yok). */
  async sakinler(hesapId: string, imlecHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const imlec = sakinImleci(imlecHam);
    if (imlec === undefined) return hata("imlec_gecersiz");
    const { sayfa, sonraki } = sakinSayfasi(this.kasaba, r.deger.kar.o, imlec);
    await this.#yukle(sayfa.map((s) => s.o));
    return basarili({ sakinler: sakinSatirlari(sayfa, this.kasaba.kar), imlec: sonraki });
  }

  /** GET /v1/gelen?dil=: gelen/giden açık teklifler, süren anlaşmalar, son kapananlar, dostluk, husumet, söylenti. */
  async gelen(hesapId: string, dilHam: unknown): Promise<Sonuc<unknown>> {
    const dil = dilCoz(dilHam);
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const k = this.kasaba;
    const t = k.tp;
    const benim = (t?.tk ?? []).filter((x) => x.g === kar.o || x.a === kar.o);
    const mektupHedefleri = benim.flatMap((x) => x.s.he ? [x.s.he] : []);
    const arabuluculukDosyalari = oyuncuArabuluculukAl(toplumAl(k))
      .filter(x => x.s === kar.o || x.k === kar.o || x.ar === kar.o);
    const arabuluculukTaraflari = arabuluculukDosyalari.flatMap(x => [x.s, x.k, x.ar]);
    // Ölen ya da göç eden dost sakin dizininde yoktur; adı arşivdeki karakterinden okunur.
    const eskiDostlar = (t?.ob ?? []).filter((b) => b.a === kar.o || b.b === kar.o).map((b) => (b.a === kar.o ? b.b : b.a))
      .filter((o) => !k.sakin.some((s) => s.o === o));
    const yuklenecekler = [...new Set([...mektupHedefleri, ...arabuluculukTaraflari, ...eskiDostlar])];
    if (yuklenecekler.length) await this.#yukle(yuklenecekler);
    const g = (x: (typeof benim)[number]) => teklifGorunumu(k, x, kar.o, dil);
    const ad = (id: string) => ({ id, ad: k.sakin.find((s) => s.o === id)?.ad ?? k.kar.get(id)?.ad ?? "?" });
    const bagli = (t?.ob ?? []).filter((b) => b.a === kar.o || b.b === kar.o);
    const diger = (b: { a: string; b: string }) => (b.a === kar.o ? b.b : b.a);
    return basarili({
      ay: k.ay,
      gelen: benim.filter((x) => x.d === "acik" && x.a === kar.o).map(g),
      giden: benim.filter((x) => x.d === "acik" && x.g === kar.o).map(g),
      suren: benim.filter((x) => x.d === "surer").map(g),
      kapanan: benim.filter((x) => x.d !== "acik" && x.d !== "surer").slice(-GELEN_KAPALI_EN_COK).reverse().map(g),
      arabuluculuk: oyuncuArabuluculukAl(toplumAl(k))
        .filter(x => x.s === kar.o || x.k === kar.o || x.ar === kar.o)
        .slice(-GELEN_KAPALI_EN_COK).reverse()
        .map(x => ({ id: String(x.i), durum: x.d, rol: x.s === kar.o ? "sikayetci" : x.k === kar.o ? "karsi" : "arabulucu",
          sikayetci: ad(x.s), karsi: ad(x.k), arabulucu: ad(x.ar), riza: { ...x.rs }, uzlasma: x.uz ? { ...x.uz } : undefined, surum: x.sv, imza: { ...x.im },
          acilisAyi: x.ac, sonCevapAyi: x.sa, sonAy: x.sonAy, kapanisAyi: x.kp, husumetCozuldu: x.hs === 1 })),
      dostluk: {
        gelen: bagli.filter((b) => b.d === "istek" && b.g !== kar.o).map((b) => ({ ...ad(diger(b)), ay: b.ay })),
        giden: bagli.filter((b) => b.d === "istek" && b.g === kar.o).map((b) => ({ ...ad(diger(b)), ay: b.ay })),
        dostlar: bagli.filter((b) => b.d === "dost").map((b) => {
          const durum = dostDurumu(k, diger(b));
          return { ...ad(diger(b)), ay: b.ay, ...(durum ? { durum } : {}) };
        }),
      },
      husumetler: (t?.hu ?? [])
        .filter((h) => h.d === "acik" && (h.g === kar.o || h.h === kar.o))
        .map((h) => ({ ...ad(h.g === kar.o ? h.h : h.g), yon: h.g === kar.o ? "ilanEttim" : "ilanEdildi", ay: h.ay })),
      soylentiler: soylentiGorunumu(k, kar, dil),
      // Suç ortaklığı daveti: karar bekleyen satır (yalnız davet varsa gider; eski istemci bilinmeyen alanı yok sayar).
      ...sucDavetleri(k, kar.o),
      engellenenler: engelListesi(t, kar.o).map(ad),
      // Kanca partisi 2 `husumetListesi` (ihtiyar heyeti): kasabadaki bütün açık husumetler tek listede; her birinde
      // sürmekte olan oyuncu arabuluculuğu varsa arabulucunun adı (atanmamışsa null). Yalnız hakkı olana.
      ...(hakAcik(kar, "husumetListesi") ? { husumetListesi: husumetListesi(k, ad) } : {}),
    });
  }

  /** POST /v1/engelle {hedef, islem: engelle|kaldir, istekNo}: açık teklifler iptal (emanet iade), dostluk biter. */
  async engelle(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    // İptal edilen tekliflerin emaneti iade edilir: karşı tarafın teklifleri için onun karakteri de yüklüdür.
    return this.#karsilikli(hesapId, govde, (kar, o, ay) => {
      const k = this.kasaba;
      const t = toplumAl(k);
      let liste: readonly string[];
      if (govde.islem === "kaldir") liste = engelKaldir(t, kar.o, o.o);
      else if (govde.islem === undefined || govde.islem === "engelle") {
        const r = engelle(t, kar.o, o.o, ay);
        if (!r.ok) return r;
        liste = r.deger;
        taraflarArasiIptal(k, kar.o, o.o, ay);
        toplulukEngeli(k, kar.o, o.o);
        gorusmeEngeli(k, kar.o, o.o);
        if (ismarlamaEngeli(k, kar, o, ay)) this.#kirli.add(EKONOMI);
        this.#kirli.add(TOPLULUK);
        if (devirTeklifiDusur(k, kar.o, o.o)) this.#kirli.add(MULK);
        if (sucOrtakligiIptal(k, kar.o, o.o)) this.#kirli.add(SUC);
        if (kar.tn[o.o] === "dost") kar.tn[o.o] = "tanidik";
        if (o.tn[kar.o] === "dost") o.tn[kar.o] = "tanidik";
      } else return hata("gecersiz_istek");
      return basarili({ engellenenler: liste.map((id) => ({ id, ad: k.sakin.find((s) => s.o === id)?.ad ?? "?" })) });
    });
  }

  /** Yerleşim nabzı (DunyaDO'ya ayda bir; yerleşim seçimi önerisi): oyuncusuz meslek sayısı, son 14 günde hana uğrayan oyuncu. */
  nabiz(simdi: number): { bosMeslek: number; hanZiyaretci: number } {
    const gun = Math.floor(simdi / (24 * 60 * 60 * 1000));
    let hanZiyaretci = 0;
    for (const s of this.kasaba.sakin) {
      const kar = this.kasaba.kar.get(s.o);
      if (kar?.md?.g.some((g) => gun - g < 14)) hanZiyaretci++;
    }
    return { bosMeslek: loncaTablosu(this.kasaba).filter((x) => x.durum === "bos").length, hanZiyaretci };
  }

  /** Han masası bileti: oyuncunun engellediği ve onu engelleyen oyuncuların hesap kimlikleri (iki yönlü). */
  /** Siyaset (Faz 7/P1): sunucunun doğruladığı siyasi kimlik (yalnız okur; BolgeDO adaylık ve küme için kullanır). */
  async siyasetKimlik(hesapId: string): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const haklar = new Set<string>();
    // Kanca partisi 2: `kethudaAdayligi` (pir kethüdalığı) ahi başı adaylığında teveccüh şartının yerini tutar (makam.ts).
    for (const e of acikEtkiler(kar)) if (e.tur === "hak" && (e.hak === "kasabaMakami" || e.hak === "bolgeMakami" || e.hak === "kethudaAdayligi")) haklar.add(e.hak);
    const k = this.kasaba;
    return basarili({
      kisi: `${k.y}/${kar.o}`,
      hesap: hesapId,
      ad: kar.ad,
      yerlesim: k.y,
      yas: yas(kar.d, k.ay),
      e: kar.e,
      olu: olduMu(kar),
      nam: kar.nm.reduce((t, x) => t + x, 0),
      // B5: siyaset (liyakat, ahi başı şartı) parayla (Debdebe) alınan teveccühü saymaz: ekonomik kademe.
      teveccuh: teveccuhEkonomiKademesi(kar, k.ay),
      haklar: [...haklar].sort(),
      // B3: hesap kümesi izi (cihaz/IP tuzlu özeti; ham değer yok) küme anahtarlarına girer.
      ...(kar.kk?.length ? { kk: [...kar.kk] } : {}),
      // Son göç ayı: oy kıdemi (SECIM.oyKidemAy) bu aydan sayılır; yerlinin yok.
      ...(kar.gg !== undefined ? { gg: kar.gg } : {}),
      // Suç sicili sürerken makam adaylığı kapalıdır (makam.ts); hüküm zaten herkese açıktır.
      ...(sicilVar(kar, k.ay) ? { sicil: true } : {}),
      // H12: adres veren geçerli kira. Veri hazır; henüz hiçbir kapı (makam adaylığı) buna bağlı değil.
      ikamet: ikametVar(kar, k.y, this.#simdi),
    });
  }

  /** B3: HesapDO'nun hesap kümesi izini (tuzlu özetler) karaktere ve sakine yazar (salt iç ileti). */
  async kumeIzi(hesapId: string, kkHam: unknown): Promise<Sonuc<unknown>> {
    const kk = kumeIziCoz(kkHam);
    if (!kk) return hata("gecersiz_istek");
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    await this.#yukle([s.o]);
    const kar = this.kasaba.kar.get(s.o);
    s.kk = kk;
    this.#kirli.add(SAKIN);
    if (kar) {
      kar.kk = kk;
      this.#kirli.add(KAR + kar.o);
    }
    await this.kaydet();
    return basarili({ kk: kk.length });
  }

  /**
   * Künye (oyuncu numarası sayfası): hesabın güncel karakterinin yalnız herkese açık alanları (src/kunye/gorunum.ts).
   * Salt okur (YerlesimDO hafif yolu: ay yetiştirilmez, alarm kurulmaz). Çevrimiçi `durum` yalnız kişinin kendisine
   * ve aynı yerleşimde onu tanıdık/dost işaretlemiş kişinin tanıdığına döner (`izleyen` hesabı); diğerlerinde alan yok.
   */
  async kunye(hedefHesap: string, dilHam: unknown, simdi = this.#simdi, izleyen?: string): Promise<Sonuc<KunyeGorunumu>> {
    const s = this.kasaba.sakin.find((x) => x.h === hedefHesap);
    if (!s) return hata("kisi_yok");
    await this.#yukle([s.o]);
    const kar = this.kasaba.kar.get(s.o);
    if (!kar) return hata("kisi_yok");
    const iz = izleyen === undefined ? undefined : this.kasaba.sakin.find((x) => x.h === izleyen);
    const isaret = iz ? kar.tn[iz.o] : undefined;
    const durumGorur = izleyen === hedefHesap || isaret === "tanidik" || isaret === "dost";
    return basarili(kunyeGorunumu(this.kasaba, kar, simdi, dilCoz(dilHam), durumGorur));
  }

  async engeller(hesapId: string, han = 1): Promise<Sonuc<{ engeller: string[]; mudavim: boolean; ozan: boolean; kisi: string; nam?: number; hanci?: true }>> {
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    const eg = this.kasaba.tp?.eg ?? {};
    const yerel = new Set<string>(eg[s.o] ?? []);
    for (const [kim, liste] of Object.entries(eg)) if (liste.includes(s.o)) yerel.add(kim);
    const hesaplar = new Set<string>();
    for (const x of this.kasaba.sakin) if (x.h !== hesapId && yerel.has(x.o)) hesaplar.add(x.h);
    // H4: plaka rozeti (sakin dizinindeki müdavim kademesi; oyun mantığı okumaz).
    // H8: ozan işareti (ana meslek ozan; yalnız görünür, güç vermez).
    // 4.9: müdavim rozeti han başınadır.
    const rozet = han === 1 ? (s.md ?? 0) : (s.mdh?.[String(han)] ?? 0);
    // Plaka kişi kartı: karakter kimliği ve nam (herkese açık oyuncu sayfasındakiyle aynı bilgi).
    await this.#yukle([s.o]);
    const kar = this.kasaba.kar.get(s.o);
    const nam = kar ? kar.nm.reduce((t, x) => t + x, 0) : undefined;
    // Hancı moderasyonu: bu hanın masa yetkilisi (plaka rozeti ve masa ekranındaki düğmeler; yetki işlemde tazelenir).
    const hanci = hanMasaYetkilisi(this.kasaba.mk, this.kasaba.y, han, s.o);
    return basarili({ engeller: [...hesaplar].sort(), mudavim: rozet >= MUDAVIM_PLAKA_KADEME, ozan: s.ms === "ozan", kisi: s.o, ...(nam !== undefined ? { nam } : {}), ...(hanci ? { hanci: true as const } : {}) });
  }

  /**
   * Hancı moderasyonu (MasaDO'dan, her işlemde): yapan bu hanın masa yetkilisi mi, hedef (verildiyse) de yetkili mi.
   * Salt okur; hedef bu yerleşimin sakini değilse yetkisiz sayılır.
   */
  hanYetkisi(hesapId: string, han: number, hedefHesap?: string): Sonuc<{ yetkili: boolean; hedefYetkili: boolean }> {
    const k = this.kasaba;
    if (!hanVar(k, han)) return hata("han_yok");
    const o = k.sakin.find((x) => x.h === hesapId)?.o ?? "";
    const ho = hedefHesap ? (k.sakin.find((x) => x.h === hedefHesap)?.o ?? "") : "";
    return basarili({ yetkili: hanMasaYetkilisi(k.mk, k.y, han, o), hedefYetkili: ho !== "" && hanMasaYetkilisi(k.mk, k.y, han, ho) });
  }

  /**
   * 4.9 Çoklu han: yerleşimin açık hanları (1. han her zaman; diğerleri sahipliyse). Sahip oyuncu mu NPC mi, işletme
   * adı, seviye, fiyat çarpanı, oda doluluk/kapasite (NPC hanında sınırsız: null) ve isteyenin müdavim rozeti.
   * Salt okuma; masa doluluğunu HesapDO ekler.
   */
  async hanlar(hesapId: string, doluluk?: DolulukKaydi): Promise<Sonuc<{ hanlar: HanKarti[] }>> {
    const k = this.kasaba;
    const s = k.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    const md = k.mk;
    const an = this.#simdi;
    return basarili({
      hanlar: hanNolari(k).map((no): HanKarti => {
        const isletme = isletmeKimligi(k.y, "han", no);
        const t = md?.t[isletme];
        const rozet = no === 1 ? (s.md ?? 0) : (s.mdh?.[String(no)] ?? 0);
        const mudavim = rozet > 0 ? MUDAVIM_ROZETLERI[rozet - 1]! : null;
        // Masa özeti doluluk kaydından (masalara canlı çağrı yok; alt istek bütçesi).
        const masa = hanMasaOzeti(doluluk, no, masaSayisi(k.tur));
        const ucret = hanMasaUcreti(k, no, s.o);
        if (!t) return { no, isletme, sahip: "npc", ad: "", seviye: 0, fc: 100, acik: true, oda: null, mudavim, masa, ucret };
        const oh = oyuncuHani(k, no)!;
        const dolu = (md?.od[isletme] ?? []).filter(([, b]) => b > an).length;
        const sk = k.sakin.find((x) => x.o === t.s);
        const yolcu = yolcuKarti(k, isletme, s.o);
        return { no, isletme, sahip: "oyuncu", sahipKisi: { id: t.s, ad: sk?.ad ?? "" }, ad: t.y?.ad ?? "", seviye: oh.seviye, fc: oh.fc, acik: oh.kapasite > 0, oda: { dolu: Math.min(dolu, oh.kapasite), kapasite: oh.kapasite }, mudavim, masa, ucret, ...(yolcu ? { yolcu } : {}) };
      }),
    });
  }

  /** Boş masaya NPC müdavimler (MasaDO'dan; salt okuma, deterministik; src/han/npc-mudavim.ts). */
  hanMudavim(han: number, masa: number, dilim: number): Sonuc<{ npc: NpcMudavim[] }> {
    if (!Number.isInteger(han) || !hanVar(this.kasaba, han)) return hata("han_yok");
    if (!Number.isInteger(masa) || masa < 1 || !Number.isInteger(dilim) || dilim < 0) return hata("gecersiz_istek");
    return basarili({ npc: npcMudavimSec(this.kasaba, han, masa, dilim) });
  }

  /** 4.9: han numarası bu yerleşimde açık bir han mı (iç çağrı doğrulaması). */
  hanAcikMi(han: number): boolean {
    return hanVar(this.kasaba, han);
  }

  /** H1 (han keşif sırası): oyuncunun dostları ve hane üyeleri, hesap kimliği olarak (yalnız HesapDO sayar). */
  async hanTanidiklar(hesapId: string): Promise<Sonuc<{ hesaplar: string[] }>> {
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    const yerel = new Set(hanTanidikKimlikleri(this.kasaba, s.o, s.e));
    return basarili({ hesaplar: this.kasaba.sakin.filter((x) => x.h !== hesapId && yerel.has(x.o)).map((x) => x.h).sort() });
  }

  /** Meydan okuma şartları (HesapDO, masaya iletmeden önce sorar); yazmaz. */
  async duelloKapisi(hesapId: string, hedefHesap: string): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const h = this.kasaba.sakin.find((x) => ayniHesap(x.h, hedefHesap));
    if (!h) return hata("kisi_yok");
    await this.#yukle([h.o]);
    const hedef = this.kasaba.kar.get(h.o);
    if (!hedef) return hata("kisi_yok");
    const engel = meydanEngeli(r.deger.kar, hedef, r.deger.s, h, this.kasaba.ay);
    return engel ? hata(engel) : basarili({});
  }

  /**
   * H5: han masası olayı (HesapDO'dan; govde {anahtar, olay}). Anahtar toplum defterinde tutulur: yeniden teslim
   * ikinci etki üretmez. Kurallar src/yerlesim/han-olay.ts.
   */
  async hanOlayi(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    const g = hanOlayiCoz(govde, hesapId, k.y);
    if (!g.ok) return g;
    if (hanOlayiIslendiMi(k, g.deger.anahtar)) return basarili({ tekrar: true });
    const hesaplar = new Set([g.deger.kim, ...(g.deger.hedef ? [g.deger.hedef] : []), ...g.deger.katilim]);
    const sakinler = k.sakin.filter((x) => hesaplar.has(x.h));
    await this.#yukle(sakinler.map((x) => x.o));
    const kisiler = new Map<string, Karakter>();
    for (const x of sakinler) {
      const kar = k.kar.get(x.o);
      if (kar) kisiler.set(x.h, kar);
    }
    const r = hanOlayiUygula(k, g.deger, kisiler, k.ay);
    if (!r.ok) return r;
    for (const t of r.deger.olaylar) await this.#olayEkle(t, k.ay);
    for (const o of r.deger.degisen) this.#kirli.add(KAR + o);
    this.#kirli.add(TOPLUM);
    await this.kaydet();
    return basarili({ tekrar: false, etki: r.deger.etki });
  }

  /**
   * Han ikramı (HesapDO masa kontrolünden sonra; govde {hedef: hesap kimliği, ikram, istekNo}). Fiyat yalnız
   * IKRAM_MENUSU'ndan: verenin akçesi düşer, NPC hancıda dünyadan çıkar; alanın verene teveccühü tutar kadar artar
   * (aynı hane/küme sayılmaz). istekNo ile tekrar güvenli.
   */
  async hanIkram(hesapId: string, govde: unknown, vergiOrani = 0): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const ikram = govde.ikram;
    if (typeof ikram !== "string" || !Object.hasOwn(IKRAM_MENUSU, ikram)) return hata("ikram_gecersiz");
    const hs = typeof govde.hedef === "string" ? this.kasaba.sakin.find((x) => ayniHesap(x.h, govde.hedef)) : undefined;
    const hanSahibi = this.#hanSahibi(govde.han);
    const yuk = [...(hs ? [hs.o] : []), ...(hanSahibi ? [hanSahibi] : [])];
    if (yuk.length) await this.#yukle(yuk);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const alan = hs ? this.kasaba.kar.get(hs.o) : undefined;
      if (!alan || olduMu(alan)) return hata("kisi_yok");
      if (alan.o === kar.o) return hata("kendi_hedef");
      if (engelliMi(this.kasaba.tp, kar.o, alan.o)) return hata("engelli");
      // Faz 12: yerleşimin hanı oyuncu işletmesiyse akçe kasaya (çıkış kutusu), değilse dünyadan çıkar.
      this.#kirli.add(MULK);
      const han = hanNoCoz(govde.han);
      if (han === undefined) return hata("han_gecersiz");
      const odeme = mulkluIkram(this.kasaba, kar, ikram as IkramId, this.#simdi, String(govde.istekNo), vergiOrani, han);
      if (!odeme.ok) return odeme;
      if (hanSahibi && hanSahibi !== kar.o) ek.digerleri.push(hanSahibi);
      const teveccuh = teveccuhEkle(alan, kar, "ikram", ay, odeme.deger.fiyat);
      const sk = this.kasaba.sakin.find((x) => x.o === alan.o);
      if (sk) sakinTeveccuhYaz(sk, alan, ay);
      ek.digerleri.push(alan.o);
      return basarili({ ikram, fiyat: odeme.deger.fiyat, batak: odeme.deger.batak, ...(odeme.deger.kasaya ? { kasaya: odeme.deger.kasaya, transfer: { islem: odeme.deger.islem } } : {}), teveccuh });
    }, "ikram");
  }

  /** Oyuncu hanının sahibi (B4: han ödemesinde sahibin armağan ve serbest gelir sayacı yazılır; yüklenmeli). */
  #hanSahibi(hanHam: unknown): string | undefined {
    const han = hanNoCoz(hanHam);
    return han === undefined ? undefined : oyuncuHani(this.kasaba, han)?.sahip;
  }

  /**
   * H7 han ziyafeti (HesapDO masa kontrolünden sonra; govde {masa, masaNo, oturanlar: hesap kimlikleri, istekNo}).
   * Konuk şartı tutmazsa ödeme yok. Bedel sunucuda (oturan sayısıyla, tavanlı); ödeme ikramla aynı yoldan
   * (mulkluHanOdemesi). istekNo ile tekrar güvenli.
   */
  async hanZiyafet(hesapId: string, govde: unknown, vergiOrani = 0): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const oturanlar = Array.isArray(govde.oturanlar) ? govde.oturanlar.filter((h): h is string => typeof h === "string").slice(0, 8) : [];
    const masaNo = typeof govde.masaNo === "number" && Number.isInteger(govde.masaNo) ? govde.masaNo : 0;
    const sakinler = k.sakin.filter((x) => oturanlar.includes(x.h));
    const hanSahibi = this.#hanSahibi(govde.han);
    await this.#yukle([...sakinler.map((x) => x.o), ...(hanSahibi ? [hanSahibi] : [])]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const konuklar = sakinler.map((x) => k.kar.get(x.o)).filter((x): x is Karakter => x !== undefined && x.o !== kar.o && !olduMu(x));
      if (ziyafetKonukSayisi(kar, konuklar) < ZIYAFET_EN_AZ_KONUK) return hata("ziyafet_konuk_az");
      this.#kirli.add(MULK);
      const han = hanNoCoz(govde.han);
      if (han === undefined) return hata("han_gecersiz");
      const odeme = mulkluHanOdemesi(k, kar, ziyafetBedeli(konuklar.length), this.#simdi, `y:${k.y}:${kar.o}:ziyafet:${String(govde.istekNo)}`, vergiOrani, false, han);
      if (!odeme.ok) return odeme;
      if (hanSahibi && hanSahibi !== kar.o) ek.digerleri.push(hanSahibi);
      const etki = ziyafetEtkisi(k, kar, konuklar, masaNo, odeme.deger.fiyat, ay);
      ek.olaylar.push(...etki.olaylar);
      ek.toplum = true;
      return basarili({
        bedel: odeme.deger.fiyat,
        batak: odeme.deger.batak,
        ...(odeme.deger.kasaya ? { kasaya: odeme.deger.kasaya, transfer: { islem: odeme.deger.islem } } : {}),
        nam: etki.nam,
        ...(etki.engel ? { engel: etki.engel } : {}),
      });
    }, "ziyafet");
  }

  /**
   * Özel masa ücreti (HesapDO'dan; govde {kurNo, han, gorulen, cagrilan, istekNo}). Kurallar src/mulk/masa-kaydi.ts:
   * oyuncu hanında kasaya (vergisi ayrılarak), sahipsiz handa dünyadan çıkar, kendi hanında ücretsiz.
   */
  async hanMasaUcretiOde(hesapId: string, govde: unknown, vergiOrani = 0): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const kurNo = kurNoCoz(govde.kurNo);
    const han = hanNoCoz(govde.han);
    const { gorulen, cagrilan } = govde;
    if (!kurNo || typeof gorulen !== "number" || !Number.isInteger(cagrilan) || (cagrilan as number) < 0) return hata("gecersiz_istek");
    if (han === undefined) return hata("han_gecersiz");
    if (!hanVar(this.kasaba, han)) return hata("han_yok");
    const hanSahibi = this.#hanSahibi(govde.han);
    if (hanSahibi) await this.#yukle([hanSahibi]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
      this.#kirli.add(MULK);
      const r = masaUcretiOde(this.kasaba, kar, { kurNo, han, gorulen, cagrilan: cagrilan as number }, this.#simdi, vergiOrani);
      if (!r.ok) return r;
      if (hanSahibi && hanSahibi !== kar.o) ek.digerleri.push(hanSahibi);
      return basarili({ ...r.deger });
    }, "masa");
  }

  /** Çağrılanın payı (MasaDO'dan, otururken; govde {kurNo, gorulen}). Kişi başına bir kez: kuruluş kaydı ayırır. */
  async hanMasaPayiOde(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    const kurNo = nesneMi(govde) ? kurNoCoz(govde.kurNo) : undefined;
    if (!nesneMi(govde) || !kurNo || typeof govde.gorulen !== "number") return hata("gecersiz_istek");
    const gorulen = govde.gorulen;
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    if (olduMu(kar)) return hata("olu");
    const kuran = this.kasaba.mk?.om?.[kurNo]?.k;
    if (kuran) await this.#yukle([kuran]);
    const sonuc = masaPayiOde(this.kasaba, kar, kurNo, gorulen);
    if (!sonuc.ok || sonuc.deger.odenen === 0) return sonuc;
    const { odenen, kuran: alan } = sonuc.deger;
    defterYaz(kar, this.kasaba.ay, "masa", -odenen);
    if (alan) defterYaz(this.kasaba.kar.get(alan)!, this.kasaba.ay, "masa", odenen);
    this.#kirli.add(MULK).add(KAR + kar.o);
    if (alan) this.#kirli.add(KAR + alan);
    await this.kaydet();
    return basarili({ odenen, toplanan: sonuc.deger.toplanan, para: kar.pa });
  }

  /** H10 han ilan panosu: oku (yazmaz), yaz ve sil (istekNo ile tekrar güvenli; günlük sınır HesapDO'da). */
  async hanPano(hesapId: string, alt: "oku" | "yaz" | "sil", govde: unknown, hanHam?: unknown): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    // 4.9: pano han başınadır; han okumada sorgudan, yazma/silmede gövdeden (yoksa 1. han).
    const han = hanNoCoz(alt === "oku" ? hanHam : nesneMi(govde) ? govde.han : undefined);
    if (han === undefined) return hata("han_gecersiz");
    if (!hanVar(k, han)) return hata("han_yok");
    if (alt === "oku") {
      const r = await this.#oyuncu(hesapId);
      if (!r.ok) return r;
      const hanci = hanMasaYetkilisi(k.mk, k.y, han, r.deger.kar.o);
      return basarili({ ilanlar: panoGorunumu(k.tp?.pn, r.deger.kar.o, this.#simdi, han), ...(hanci ? { hanci: true } : {}) });
    }
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
      const pn = (toplumAl(k).pn ??= { n: 0, l: [] });
      panoBuda(pn, this.#simdi);
      let yanit: Record<string, unknown>;
      if (alt === "yaz") {
        const g = panoGirdisiCoz(govde);
        if (!g.ok) return g;
        yanit = { ilan: ilanKimlik(ilanEkle(pn, { o: kar.o, ad: kar.ad, t: g.deger.tur, m: g.deger.metin }, this.#simdi, han).i) };
      } else {
        const r = ilanSil(pn, kar.o, nesneMi(govde) ? govde.ilan : undefined, {
          hanciMi: (h) => hanMasaYetkilisi(k.mk, k.y, h, kar.o),
          yetkiliMi: (sahip, h) => hanMasaYetkilisi(k.mk, k.y, h, sahip),
        });
        if (!r.ok) return r;
        yanit = r.deger;
      }
      ek.toplum = true;
      const hanci = hanMasaYetkilisi(k.mk, k.y, han, kar.o);
      return basarili({ ...yanit, ilanlar: panoGorunumu(pn, kar.o, this.#simdi, han), ...(hanci ? { hanci: true } : {}) });
    }, "pano");
  }

  /**
   * Hancı moderasyonu: pano silme isteği başkasının ilanını hancı yetkisiyle kaldıracaksa ilan sahibinin hesabı ve hanı
   * (YerlesimDO önce YonetimDO kapısına sorar: korunan hedef, hız sınırı). Kendi ilanı, bulunamayan ilan ya da yetkisiz
   * istek için undefined (asıl karar hanPano'da verilir; tekrar istek kayıtlı yanıtı alır).
   */
  hanPanoKaldirOn(hesapId: string, govde: unknown): { hedef: string; han: number } | undefined {
    const k = this.kasaba;
    const o = k.sakin.find((x) => x.h === hesapId)?.o;
    const ilan = ilanBul(k.tp?.pn, nesneMi(govde) ? govde.ilan : undefined);
    if (!o || !ilan || ilan.o === o || this.#simdi - ilan.z >= PANO_OMUR_MS) return undefined;
    const han = ilan.h ?? 1;
    if (!hanMasaYetkilisi(k.mk, k.y, han, o) || hanMasaYetkilisi(k.mk, k.y, han, ilan.o)) return undefined;
    const sahip = k.sakin.find((x) => x.o === ilan.o);
    return sahip ? { hedef: sahip.h, han } : undefined;
  }

  /** H10 şikâyet: ilanın sahibinin hesap kimliği ve metni (yalnız bu yerleşimin sakini sorar). */
  async hanPanoIlan(hesapId: string, ilanHam: unknown): Promise<Sonuc<{ hesap: string; id: string; metin: string }>> {
    const k = this.kasaba;
    if (!k.sakin.some((x) => x.h === hesapId)) return hata("sakin_yok");
    const id = ilanCoz(ilanHam);
    const ilan = id === undefined ? undefined : panoGorunumu(k.tp?.pn, "", this.#simdi, null).find((x) => x.id === ilanKimlik(id));
    const sahip = ilan ? k.sakin.find((x) => x.o === ilan.kisi.id) : undefined;
    if (!ilan || !sahip) return hata("ilan_yok");
    return basarili({ hesap: sahip.h, id: ilan.id, metin: ilan.metin });
  }

  /** GET /v1/duzen: olağan düzen ayarları. */
  async duzenOku(hesapId: string): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    return basarili({ duzen: duzenGorunumu(r.deger.kar) });
  }

  /** POST /v1/duzen {gelen?, borcCevap?, borcEnCok?, istekNo}: yalnız sonradan açılan tekliflere uygulanır. */
  async duzen(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar) => {
      const r = duzenGuncelle(kar, govde);
      return r.ok ? basarili({ duzen: duzenGorunumu(kar) }) : r;
    });
  }

  /** POST /v1/yalanla {soylenti, istekNo}: kendi hakkındaki söylentiyi bir kez yalanlar (takat 1). */
  async yalanla(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const dil = dilCoz(govde.dil);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
      if (kar.tk < YALANLAMA_TAKAT) return hata("takat_yok");
      const r = yalanla(this.kasaba, kar, govde.soylenti);
      if (!r.ok) return r;
      kar.tk -= YALANLAMA_TAKAT;
      ek.toplum = true;
      return basarili({ soylentiler: soylentiGorunumu(this.kasaba, kar, dil) });
    });
  }

  /** POST /v1/ucgen {tur, ..., istekNo}: üçgen eylemleri (ucgen.ts); ilgili oyuncular önce yüklenir. */
  async ucgen(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    await this.#yukle(ucgenYuklenecek(this.kasaba, govde));
    return this.#tekrarGuvenli(hesapId, govde, (kar, s, ay, ek) => {
      const r = ucgenIslem(this.kasaba, kar, ek.ili, s, govde, ay);
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      ek.digerleri.push(...r.deger.digerleri);
      this.#kirli.add(UCGEN);
      return basarili(r.deger.yanit);
    });
  }

  /** GET /v1/ucgen?npc=&hedef=&dil=: üçgen görünümü ve önizleme (§13.9 görünürlüğüyle). */
  async ucgenOku(hesapId: string, npc: unknown, hedef: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar, ili } = r.deger;
    await this.#yukle(ucgenOkumaYuklenecek(this.kasaba, kar.o, hedef));
    return basarili(ucgenGorunumu(this.kasaba, kar, ili, { npc, hedef }, dilCoz(dilHam)));
  }

  /** POST /v1/vitrin {goster: armaganId[], istekNo}: sahibi vitrinde gösterilecek armağanları seçer. */
  async vitrin(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
      if (govde.tesekkur !== undefined) {
        const a = armaganTesekkur(kar, govde.tesekkur);
        if (!a.ok) return a;
        const veren = this.kasaba.sakin.find((s) => s.o === a.deger.v);
        if (veren && !engelliMi(this.kasaba.tp, kar.o, veren.o)) ek.olaylar.push({ t: "debdebe", w: kar.o, h: veren.o, g: veren.o, n: 6, k: "olay.debdebe.tesekkur", p: { kisi: oyuncuRef(kar), urun: a.deger.u ?? "" } });
      } else {
        const r = vitrinSec(kar, govde.goster);
        if (!r.ok) return r;
      }
      return basarili({ vitrin: vitrinGorunumu(kar, this.kasaba, kar) });
    });
  }

  /** İade: armağanın yerleşime duyurusu herkesten kalkar, taraflardaki satırları ve kronik satırı silinir. */
  async armaganDuyurusuSil(armagan: string): Promise<void> {
    const m = this.#meta;
    for (let p = Math.floor((m.sq - 1) / OLAY_SAYFA); p >= m.ep; p--) {
      let bulundu = false;
      for (const o of await this.#sayfa(p)) {
        if (o.t !== "debdebe" || o.p.armagan !== armagan) continue;
        o.g = "-"; // hiçbir oyuncu görmez; sıra (imleç) bozulmaz
        o.p = {};
        bulundu = true;
      }
      if (bulundu) this.#kirli.add(SAYFA + p);
    }
    const kq = this.kasaba.kq;
    if (kq) this.kasaba.kq = kq.filter((x) => x.p.armagan !== armagan);
    for (let p = Math.floor(((m.kr ?? 0) - 1) / KRONIK_SAYFA); p >= 0; p--) {
      const sayfa = await this.#kronikSayfa(p);
      const j = sayfa.findIndex((x) => x.t === "armagan" && x.p.armagan === armagan);
      if (j < 0) continue;
      sayfa.splice(j, 1);
      this.#kirli.add(KRONIK + p);
      break;
    }
    await this.kaydet();
  }

  /** HesapDO'nun yazdığı görünüş (kuşanılmış Debdebe, cömert el): yalnız sakin dizinindeki süs özetine girer. */
  async gorunusYaz(hesapId: string, ham: unknown): Promise<Sonuc<unknown>> {
    const g = gorunusCoz(ham);
    if (!g) return hata("gecersiz_istek");
    const s = this.kasaba.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    const yeni: SusOzeti = { ...s.gs };
    if (Object.keys(g).length) yeni.g = g;
    else delete yeni.g;
    if (Object.keys(yeni).length) s.gs = yeni;
    else delete s.gs;
    this.#kirli.add(SAKIN);
    await this.kaydet();
    return basarili({});
  }

  // --- Hanedan (Faz 7): kurallar hanedan.ts, evlilik.ts, yaslilik.ts, vasiyet.ts, devir.ts, kronik.ts ---

  async #kronikSayfa(p: number): Promise<KronikSatiri[]> {
    let s = this.#kronikler.get(p);
    if (!s) {
      s = (await this.#depo.al<KronikSatiri[]>(KRONIK + p)) ?? [];
      this.#kronikler.set(p, s);
    }
    return s;
  }

  /** Kuyruktaki kronik satırlarına sıra verip sayfalara yazar. */
  async #kronikBosalt(): Promise<void> {
    const kq = this.kasaba.kq;
    if (!kq?.length) return;
    for (const satir of kq.splice(0)) {
      const s = (this.#meta.kr ?? 0) + 1;
      this.#meta.kr = s;
      const p = Math.floor((s - 1) / KRONIK_SAYFA);
      (await this.#kronikSayfa(p)).push({ ...satir, s });
      this.#kirli.add(KRONIK + p);
    }
  }

  #hepsiKirli(): void {
    this.#kirli.add(NPC).add(SAKIN);
    for (const o of this.kasaba.kar.keys()) this.#kirli.add(KAR + o).add(ILI + o);
  }

  /** GET /v1/hanedan: hanedan, eş, çocuklar, akrabalar, vâris adayları, vasiyet, yaşlılık, tereke, kurallar. */
  async hanedan(hesapId: string, dilHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    return basarili(hanedanGorunumu(this.kasaba, r.deger.kar, this.kasaba.ay, dilCoz(dilHam)));
  }

  /** POST /v1/vasiyet {vasiyet: {varis?, paylar?} | null, istekNo}. */
  async vasiyet(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar) => {
      const v = vasiyetDogrula(this.kasaba, kar, govde.vasiyet);
      if (!v.ok) return v;
      const hd = hanedanKaydi(this.kasaba, kar);
      if (v.deger) hd.vs = v.deger;
      else delete hd.vs;
      return basarili({ vasiyet: hd.vs ?? null });
    });
  }

  /** GET /v1/devir/onizle?varis=: sunucunun devir planı ve karması. Canlıyken "bu ay ölse" varsayımıdır. */
  async devirOnizle(hesapId: string, varisHam: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const k = this.kasaba;
    await this.#yukle(k.sakin.map((s) => s.o));
    const p = devirHesapla(k, r.deger.kar.o, varisHam ?? undefined, k.ay);
    if (!p.ok) return p;
    return basarili({ plan: planYaniti(p.deger), pk: planKarmasi(p.deger), varsayim: !olduMu(r.deger.kar), kronik: kronikYaz({ a: k.ay, ...p.deger.kronik }, dilCoz(dilHam)) });
  }

  /** POST /v1/devir {varis?, pk, istekNo}: önizlenen plan aynen uygulanır; pk tutmazsa devir_degisti (409). */
  async devir(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const no = istekNoCoz(govde);
    if (!no.ok) return no;
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const onceki = istekBul(kar, no.deger);
    if (onceki) return onceki.tur === "yanit" ? basarili(onceki.yanit) : hata("istek_tekrar");
    if (!olduMu(kar)) return hata("devir_yok");
    const k = this.kasaba;
    await this.#yukle(k.sakin.map((s) => s.o));
    const plan = devirHesapla(k, kar.o, govde.varis, k.ay);
    if (!plan.ok) return plan;
    if (typeof govde.pk !== "string" || govde.pk !== planKarmasi(plan.deger)) return hata("devir_degisti");
    const u = devirUygula(k, plan.deger, k.ay);
    if (!u.ok) return u;
    const dil = dilCoz(govde.dil);
    const olay = olayYaz(await this.#olayEkle(u.deger.olay, k.ay), dil);
    for (const x of u.deger.ekOlaylar) await this.#olayEkle(x, k.ay);
    const varis = u.deger.kar;
    const yanit = structuredClone({ id: varis.o, pk: govde.pk, plan: planYaniti(plan.deger), olay, para: varis.pa, hanedan: hanedanOzeti(varis, k.ay) });
    // Aynı istekNo, hesap artık vârise baksa da aynı yanıtı döndürür.
    for (const x of [kar, varis]) istekYaz(x, no.deger, yanit, this.#simdi);
    this.#hepsiKirli();
    await this.kaydet();
    return basarili(yanit);
  }

  /** POST /v1/evlilik {hedef, istekNo}: NPC ile evlilik (oyuncu–oyuncu Faz 3 görücü teklifiyle). */
  async evlilik(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const r = npcEvlilikTeklifi(this.kasaba, kar, ek.ili, govde.hedef, ay);
      if (!r.ok) return r;
      ek.olay = r.deger.olay;
      this.#kirli.add(NPC);
      return basarili(r.deger.sonuc);
    }, "hanedan");
  }

  /** POST /v1/evlilik/ayril {istekNo}: oyuncu eşten tek taraflı ayrılma; iki kayıt birlikte yazılır. */
  async evlilikAyril(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const r0 = await this.#oyuncu(hesapId);
    if (!r0.ok) return r0;
    const es = r0.deger.kar.hd?.es;
    if (es?.startsWith("o") && this.kasaba.sakin.some((s) => s.o === es)) await this.#yukle([es]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const esId = kar.hd?.es;
      const r = bosan(kar, esId ? this.kasaba.kar.get(esId) : undefined, ay, !!esId && engelAyrilikHakki(this.kasaba.tp, kar.o, esId, ay));
      if (!r.ok) return r;
      ek.olaylar.push(...r.deger.olaylar);
      if (esId) ek.digerleri.push(esId);
      return basarili(r.deger.sonuc);
    }, "hanedan");
  }

  /** POST /v1/kronik/yaz {olay, istekNo}: ozan kronik kalemi (kronik.ts); olayın öznesi önce yüklenir. */
  async kronikYaz(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde)) return hata("gecersiz_istek");
    const sira = govde.olay;
    if (typeof sira !== "number" || !Number.isInteger(sira) || sira < 1) return hata("hedef_uygun_degil");
    const [olay] = await this.#siradan([sira]);
    if (olay?.w && this.kasaba.sakin.some((s) => s.o === olay.w)) await this.#yukle([olay.w]);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, ay, ek) => {
      const r = kronikKalemi(this.kasaba, kar, olay, ay);
      if (!r.ok) return r;
      ek.topluluk = true;
      ek.digerleri.push(...r.deger.digerleri);
      return basarili(r.deger.yanit);
    }, "hanedan");
  }

  /** GET /v1/barinma ve GET /v1/donus (Faz 14; barınma şimdiye getirilir ve yazılır). */
  // ── Göç (D1; src/yerlesim/goc.ts). HesapDO yürütür; her adım işlem kimliğiyle tekrar güvenlidir. ──

  /** Önizleme: yerel kapılar, akçe ve envanter dökümü, soğuma, varıştaki misafirhane hakkı (yazmaz). */
  async gocOnizle(hesapId: string, hedefHam: unknown): Promise<Sonuc<unknown>> {
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const k = this.kasaba;
    const h = gocHedefi(k.y, hedefHam, (id) => yerlesimBul(id) !== undefined);
    if (!h.ok) return hata(h.hata);
    const ay = k.ay;
    const br = kar.br;
    const ilk = br?.iy === h.hedef;
    return basarili({
      kaynak: k.y,
      hedef: h.hedef,
      ay,
      kapilar: yerelKapilar(k, kar, ay),
      yas: { yas: yas(kar.d, ay), enAz: GOC_YAS_EN_AZ },
      soguma: { sonGoc: kar.gg ?? null, acilisAyi: kar.gg === undefined ? null : kar.gg + GOC_SOGUMA_AY, sure: GOC_SOGUMA_AY },
      ...gocDokumu(kar),
      misafirhane: { saat: ilk ? ILK_KORUMA_MS / 3_600_000 : GOC_MISAFIRHANE_SAAT, kullanildi: br?.mh[h.hedef] !== undefined },
    });
  }

  /** (1) Kapılar, mühür, paket. Aynı işlem aynı paketi döner; başka işlem sürerken `goc_suruyor`. */
  async gocCikis(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde) || !gocIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const s = k.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    await this.#yukle([s.o]);
    const kar = k.kar.get(s.o);
    if (!kar) return hata("sakin_yok");
    if (kar.gc) return kar.gc.i === govde.islem ? basarili({ paket: kar.gc.p }) : hata("goc_suruyor");
    const h = gocHedefi(k.y, govde.hedef, (id) => yerlesimBul(id) !== undefined);
    if (!h.ok) return hata(h.hata);
    const ay = k.ay;
    const engel = ilkEngel(yerelKapilar(k, kar, ay));
    if (engel) return hata(engel);
    // Barınma kaydı yoksa burada kurulur: ilk yerleşim (48 saatlik hak) bu şehirdir, hedef değil.
    barinmaKaydi(kar, k.y, this.#simdi, ocakVar(k, kar));
    // Yol bedeli paketten önce deftere girer: defter karakterle taşınır.
    defterYaz(kar, ay, "goc", -GOC_YOL_BEDELI);
    const paket = paketCikar(kar, k, h.hedef, govde.islem, ay);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili({ paket });
  }

  /** (2) Yeni yerleşimde sakin: paketle yeni yerel kimlik. Aynı işlem ikinci karakter açmaz. */
  async gocGiris(hesapId: string, govde: unknown): Promise<Sonuc<{ id: string }>> {
    if (!nesneMi(govde) || !gocIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const mevcut = k.sakin.find((x) => x.h === hesapId);
    if (mevcut) {
      await this.#yukle([mevcut.o]);
      return k.kar.get(mevcut.o)?.gk === govde.islem ? basarili({ id: mevcut.o }) : hata("goc_hedef_kayitli");
    }
    const p = govde.paket;
    if (!paketGecerli(p, hesapId, k.y, govde.islem)) return hata("gecersiz_istek");
    const ay = k.ay;
    const o = oyuncuNoAl(k);
    const kar = gocKarakteri(p, o, ay, Math.max(0, this.#meta.sq - OLAY_SAYFA));
    const tv = teveccuhKademesi(kar, ay);
    const sakin: Sakin = {
      o, h: hesapId, ad: kar.ad, k: kar.k, d: kar.d, e: 0, mk: "", ma: -1e9, gi: ay,
      ...(kar.ms?.a ? { ms: kar.ms.a } : {}),
      ...(tv ? { tv } : {}),
      ...(kar.kk?.length ? { kk: [...kar.kk] } : {}),
    };
    sakinTeveccuhYaz(sakin, kar, ay);
    if (kar.av?.length) {
      const tp = toplumAl(k);
      armaganGocu(kar, () => tp.tn++);
      susTazele(sakin, kar);
      this.#kirli.add(TOPLUM);
    }
    k.sakin.push(sakin);
    k.kar.set(o, kar);
    k.ili.set(o, {});
    this.#kirli.add(SAKIN).add(KAR + o).add(ILI + o);
    const yer = yerlesimBul(p.kaynak);
    const param = { kisi: oyuncuRef(sakin), kaynak: p.kaynak, kaynakAd: yer?.ad ?? p.kaynak };
    await this.#olayEkle({ t: "goc", w: o, h: "", g: "", n: 4, k: "olay.goc.geldi", p: param }, ay);
    kronikEkle(k, { a: ay, t: "goc", k: "kronik.goc.geldi", p: param });
    await this.kaydet();
    return basarili({ id: o });
  }

  /** (3) Eski yerleşimde kapanış: sakin dizininden çıkar (karakter ve emanet arşivde kalır); herkese açık olay ve kronik. */
  async gocTamam(hesapId: string, govde: unknown): Promise<Sonuc<{ tamam: true }>> {
    if (!nesneMi(govde) || !gocIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const i = k.sakin.findIndex((x) => x.h === hesapId);
    if (i < 0) return basarili({ tamam: true });
    const s = k.sakin[i]!;
    await this.#yukle([s.o]);
    const kar = k.kar.get(s.o);
    const gc = kar?.gc;
    if (!kar || !gc || gc.i !== govde.islem || gc.d !== "muhur") return hata("gecersiz_istek");
    const ay = k.ay;
    gc.d = "kapandi";
    k.sakin.splice(i, 1);
    if (sucKisiSil(k, kar.o)) this.#kirli.add(SUC);
    // Emanet geri alma için arşiv dizini (hesap → arşiv karakterleri).
    const ga = (toplumAl(k).ga ??= {});
    ga[hesapId] = [...(ga[hesapId] ?? []).filter((x) => x !== kar.o), kar.o].slice(-EMANET_ARSIV_EN_COK);
    this.#kirli.add(TOPLUM);
    const yer = yerlesimBul(gc.h);
    const param = { kisi: oyuncuRef(kar), hedef: gc.h, hedefAd: yer?.ad ?? gc.h };
    await this.#olayEkle({ t: "goc", w: kar.o, h: "", g: "", n: 4, k: "olay.goc.gitti", p: param }, ay);
    kronikEkle(k, { a: ay, t: "goc", k: "kronik.goc.gitti", p: param });
    this.#kirli.add(SAKIN).add(KAR + kar.o).add(ILI + kar.o);
    await this.kaydet();
    // Arşivdeki karakter bellekten düşer: dönüm ve uzlaştırma onu artık işlemez.
    k.kar.delete(kar.o);
    k.ili.delete(kar.o);
    return basarili({ tamam: true });
  }

  /**
   * Hesap silme (src/hesap/silme.ts; HesapDO'dan, tekrar güvenli). Karakter sahipsiz sakin olarak kalır (mülk, işletme,
   * ilan ve sözleşmeler tutarlı kalsın; akçe yok edilmez): hesap bağı `anon` ile değişir, adı NPC adıyla değişir ve
   * olay/kronik/toplum kayıtlarındaki eski adı silinir; küme izi silinir; han panosu ilanları kalkar. Göçle kapanmış
   * arşiv karakterleri de aynı biçimde kimliksizleşir. Dönen `gecmis` öteki yerleşimler (barınma kaydı), `isletmeler`
   * bu yerleşimdeki işletmelerdir (HesapDO onları da kimliksizleştirir).
   */
  async hesapSil(hesapId: string, anon: string): Promise<Sonuc<{ karakter: number; gecmis: string[]; isletmeler: string[]; adlar: Record<string, string> }>> {
    if (typeof anon !== "string" || !silinmisMi(anon) || silinmisMi(hesapId)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const sakinler = k.sakin.filter((x) => x.h === hesapId);
    const arsiv = (k.tp?.ga?.[hesapId] ?? []).filter((o) => !k.sakin.some((s) => s.o === o && s.h !== hesapId));
    const kimlikler = [...new Set([...sakinler.map((s) => s.o), ...arsiv])];
    await this.#yukle(kimlikler);
    // Y2: silinen hesabın oyuncu eşi evli kalmaz (yeniden evlenebilsin).
    const esler = kimlikler.map((o) => k.kar.get(o)?.hd?.es).filter((x): x is string => !!x && x.startsWith("o") && k.sakin.some((s) => s.o === x));
    await this.#yukle(esler);
    for (const o of kimlikler) {
      const kar = k.kar.get(o);
      const es = kar?.hd?.es;
      if (!kar || !es?.startsWith("o")) continue;
      const diger = k.kar.get(es);
      silinenEsiCoz(kar, diger);
      if (diger) this.#kirli.add(KAR + es);
    }
    const gecmis = new Set<string>();
    const adlar = new Map<string, string>();
    for (const o of kimlikler) {
      const kar = k.kar.get(o);
      const s = sakinler.find((x) => x.o === o);
      const yeni = anonimAd(o, k.y, (kar?.k ?? s?.k ?? 0) as 0 | 1);
      adlar.set(o, yeni);
      if (s) {
        s.h = anon;
        s.ad = yeni;
        delete s.kk;
      }
      if (kar) {
        kar.ad = yeni;
        delete kar.kk;
        // İstek defteri yanıtları serbest metin (ilan, kronik kalemi) taşıyabilir: silinir (tekrar güvenliği artık gerekmez).
        delete (kar as { ist?: unknown }).ist;
        delete kar.sg;
        delete kar.sl;
        if (sucKisiSil(k, o)) this.#kirli.add(SUC);
        k.kar.set(o, kimlikDegistir(kar, hesapId, anon));
        if (kar.br) {
          gecmis.add(kar.br.iy);
          for (const y of Object.keys(kar.br.mh)) gecmis.add(y);
        }
        const ili = k.ili.get(o);
        if (ili) k.ili.set(o, kimlikDegistir(ili, hesapId, anon));
        this.#kirli.add(KAR + o).add(ILI + o);
      }
    }
    if (k.tp?.ga && Object.hasOwn(k.tp.ga, hesapId)) delete k.tp.ga[hesapId];
    if (k.hd) k.hd = kimlikDegistir(k.hd, hesapId, anon); // tereke ve emanet kaynağı (meta ile yazılır)
    // Han panosu: silinen kişinin ilanları kalkar (serbest metin; kişisel içerik sayılır).
    if (k.tp?.pn) {
      const once = k.tp.pn.l.length;
      k.tp.pn.l = k.tp.pn.l.filter((x) => !adlar.has(x.o));
      if (k.tp.pn.l.length !== once) this.#kirli.add(TOPLUM);
    }
    if (k.tp?.ga && arsiv.length) this.#kirli.add(TOPLUM);
    // Toplu kayıtlar: hesap kimliği anon olur, kişi başvurularındaki ad silinir.
    const toplu = { tp: TOPLUM, ek: EKONOMI, ug: UCGEN, mk: MULK, tl: TOPLULUK, kv: KERVAN, su: SUC, sp: SIPARIS } as const;
    for (const [alan, anahtar] of Object.entries(toplu) as [keyof typeof toplu, string][]) {
      const eski = k[alan];
      if (eski === undefined) continue;
      const yeni = kimlikDegistir(eski, hesapId, anon);
      let n = yeni !== eski ? 1 : 0;
      for (const [o, ad] of adlar) n += adiTemizle(yeni, o, ad);
      if (n > 0) {
        (k as unknown as Record<string, unknown>)[alan] = yeni;
        this.#kirli.add(anahtar);
      }
    }
    // Olay ve kronik sayfaları: eski adı taşıyan kişi başvuruları.
    if (adlar.size > 0) {
      const m = this.#meta;
      for (let p = m.ep; p <= Math.floor((m.sq - 1) / OLAY_SAYFA); p++) {
        const sayfa = await this.#sayfa(p);
        let n = 0;
        for (const [o, ad] of adlar) n += adiTemizle(sayfa, o, ad);
        if (n > 0) this.#kirli.add(SAYFA + p);
      }
      const kr = m.kr ?? 0;
      for (let p = 0; p <= Math.floor((kr - 1) / KRONIK_SAYFA); p++) {
        const sayfa = await this.#kronikSayfa(p);
        let n = 0;
        for (const [o, ad] of adlar) n += adiTemizle(sayfa, o, ad);
        if (n > 0) this.#kirli.add(KRONIK + p);
      }
      for (const [o, ad] of adlar) adiTemizle(k.kq ?? [], o, ad);
    }
    for (const [o, ad] of adlar) if (adiTemizle(k.sakin, o, ad) > 0) this.#kirli.add(SAKIN);
    if (sakinler.length) this.#kirli.add(SAKIN);
    await this.kaydet();
    // Arşiv karakterleri bellekte tutulmaz (gocTamam ile aynı).
    for (const o of arsiv) if (!k.sakin.some((s) => s.o === o)) {
      k.kar.delete(o);
      k.ili.delete(o);
    }
    gecmis.delete(k.y);
    return basarili({ karakter: kimlikler.length, gecmis: [...gecmis].sort(), isletmeler: Object.keys(k.mk?.t ?? {}).sort(), adlar: Object.fromEntries(adlar) });
  }

  // ── Göç emaneti geri alma (src/yerlesim/goc-emanet.ts). Eski yerleşim: arşiv; yeni yerleşim: giriş. ──

  /** Hesabın bu yerleşimdeki arşiv karakterleri (göçle kapanmış); çağıran işi bitince `#arsivBirak` çağırır. */
  async #arsivler(hesapId: string): Promise<Karakter[]> {
    const k = this.kasaba;
    const liste = (k.tp?.ga?.[hesapId] ?? []).filter((o) => !k.sakin.some((s) => s.o === o));
    await this.#yukle(liste);
    return liste.map((o) => k.kar.get(o)).filter((x): x is Karakter => x !== undefined && x.h === hesapId && x.gc?.d === "kapandi");
  }

  /** Arşiv karakterleri bellekten düşer (dönüm ve uzlaştırma onları işlemez). */
  #arsivBirak(arsivler: readonly Karakter[]): void {
    for (const a of arsivler) {
      this.kasaba.kar.delete(a.o);
      this.kasaba.ili.delete(a.o);
    }
  }

  /** Eski yerleşim: emanet önizlemesi (yazmaz). */
  async emanetOnizle(hesapId: string): Promise<Sonuc<unknown>> {
    const arsivler = await this.#arsivler(hesapId);
    const d = emanetDokumu(arsivler);
    this.#arsivBirak(arsivler);
    return basarili({ kaynak: this.kasaba.y, ...d });
  }

  /** Eski yerleşim (1): mallar arşivden düşülür, bekleyen kayıt yazılır. Aynı işlem aynı paketi döner. */
  async emanetCikis(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde) || !emanetIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const ec = k.tp?.ec ?? {};
    const onceki = ec[govde.islem];
    if (onceki) return onceki.h === hesapId ? basarili({ paket: onceki.p }) : hata("gecersiz_istek");
    if (Object.values(ec).some((x) => x.h === hesapId)) return hata("goc_suruyor");
    const arsivler = await this.#arsivler(hesapId);
    const b = emanetCikar(arsivler, hesapId, k.y, govde.islem);
    if (!b) {
      this.#arsivBirak(arsivler);
      return hata("emanet_yok");
    }
    (toplumAl(k).ec ??= {})[govde.islem] = b;
    for (const a of arsivler) this.#kirli.add(KAR + a.o);
    this.#kirli.add(TOPLUM);
    await this.kaydet();
    this.#arsivBirak(arsivler);
    return basarili({ paket: b.p });
  }

  /** Eski yerleşim (3): bekleyen kayıt silinir (tekrar güvenli). */
  async emanetTamam(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde) || !emanetIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const ec = this.kasaba.tp?.ec;
    if (ec?.[govde.islem]?.h === hesapId) {
      delete ec[govde.islem];
      this.#kirli.add(TOPLUM);
      await this.kaydet();
    }
    return basarili({ tamam: true });
  }

  /** Eski yerleşim: (2) kalıcı reddedildiyse mallar kendi arşivlerine geri yazılır (tekrar güvenli). */
  async emanetIptal(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde) || !emanetIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const ec = this.kasaba.tp?.ec;
    const b = ec?.[govde.islem];
    if (!b || b.h !== hesapId) return basarili({ iptal: true });
    const arsivler = await this.#arsivler(hesapId);
    emanetGeriYaz(new Map(arsivler.map((a) => [a.o, a])), b);
    delete ec![govde.islem];
    for (const a of arsivler) this.#kirli.add(KAR + a.o);
    this.#kirli.add(TOPLUM);
    await this.kaydet();
    this.#arsivBirak(arsivler);
    return basarili({ iptal: true });
  }

  /** Yeni yerleşim (2): taşıma bedeli dünyadan çıkar, mallar eklenir. İşlem kimliği istek defterinde: bir kez. */
  async emanetGiris(hesapId: string, govde: unknown): Promise<Sonuc<unknown>> {
    if (!nesneMi(govde) || !emanetIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const { kar } = r.deger;
    const onceki = istekBul(kar, govde.islem);
    if (onceki) return basarili(onceki.tur === "yanit" ? onceki.yanit : { tekrar: true });
    if (olduMu(kar)) return hata("olu");
    if (kar.gc) return hata("goc_suruyor");
    const p = govde.paket;
    if (!emanetPaketiGecerli(p, hesapId, govde.islem)) return hata("gecersiz_istek");
    if (kar.pa < EMANET_BEDELI) return hata("para_yok");
    kar.pa -= EMANET_BEDELI;
    defterYaz(kar, this.kasaba.ay, "goc", -EMANET_BEDELI);
    emanetEkle(kar, p);
    const yanit = { bedel: EMANET_BEDELI, tasinan: p.ev, para: kar.pa, envanter: kar.ev ?? {} };
    istekYaz(kar, govde.islem, yanit, this.#simdi);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili(yanit);
  }

  /** (2) kalıcı reddedildiyse: mühür açılır, paket (yol bedeli dahil) aynen geri yazılır. Tekrar güvenli. */
  async gocIptal(hesapId: string, govde: unknown): Promise<Sonuc<{ iptal: true; geri: number }>> {
    if (!nesneMi(govde) || !gocIslemiMi(govde.islem)) return hata("gecersiz_istek");
    const k = this.kasaba;
    const s = k.sakin.find((x) => x.h === hesapId);
    if (!s) return hata("sakin_yok");
    await this.#yukle([s.o]);
    const kar = k.kar.get(s.o);
    if (!kar) return hata("sakin_yok");
    if (!kar.gc) return basarili({ iptal: true, geri: 0 });
    if (kar.gc.i !== govde.islem || kar.gc.d !== "muhur") return hata("gecersiz_istek");
    const geri = paketGeriYaz(kar);
    defterYaz(kar, k.ay, "goc", GOC_YOL_BEDELI);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili({ iptal: true, geri });
  }

  async barinmaOku(islem: "barinma" | "donus", hesapId: string, simdi: number, hanHam?: unknown): Promise<Sonuc<unknown>> {
    // 4.9: oda kataloğu seçilen hanın (yoksa 1. han); dönüş ekranı hana bağlı değildir.
    const han = islem === "barinma" ? hanNoCoz(hanHam) : 1;
    if (han === undefined) return hata("han_gecersiz");
    if (!hanVar(this.kasaba, han)) return hata("han_yok");
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const kar = r.deger.kar;
    const oh = islem === "barinma" ? oyuncuHani(this.kasaba, han) : undefined;
    if (oh) await this.#yukle([oh.sahip]);
    const sahip = oh ? this.kasaba.kar.get(oh.sahip) : undefined;
    const deger = islem === "barinma"
      ? { barinma: { ...barinmaGorunumu(this.kasaba, kar, simdi, oh && sahip ? { ...oh, sahip } : undefined), hanNo: han } }
      : { donusEkrani: donusOku(this.kasaba, kar, simdi) };
    if (oh && sahip) this.#kirli.add(KAR + sahip.o);
    this.#kirli.add(KAR + kar.o);
    await this.kaydet();
    return basarili(deger);
  }

  /**
   * POST /v1/barinma/kira | tesis | otomatik (istekNo ile tekrar güvenli; kira NPC hancıya, akçe dünyadan çıkar);
   * H12 sandik | emanet | gorusme (oda-getiri.ts; akçe/nam etkisi yok).
   */
  async barinmaIslem(islem: BarinmaIslem, hesapId: string, govde: unknown, simdi: number, vergiOrani = 0): Promise<Sonuc<unknown>> {
    const k = this.kasaba;
    if (islem === "barinmaKira") {
      const han = hanNoCoz(nesneMi(govde) ? govde.han : undefined);
      const oh = han === undefined ? undefined : oyuncuHani(k, han);
      if (oh) {
        await this.#yukle([oh.sahip]);
        this.#kirli.add(KAR + oh.sahip);
      }
    }
    if (islem === "barinmaSandik") return this.#tekrarGuvenli(hesapId, govde, (kar) => sandikIslem(kar, k.y, govde, simdi));
    if (islem === "barinmaEmanet") return this.#tekrarGuvenli(hesapId, govde, (kar) => emanetAl(kar, k.y, simdi));
    if (islem === "barinmaGorusme") {
      return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
        const r = gorusmeIslem(k, kar, govde, simdi);
        if (!r.ok) return r;
        ek.toplum = true;
        ek.olaylar.push(...r.deger.olaylar);
        return basarili(r.deger.yanit);
      });
    }
    return this.#tekrarGuvenli(hesapId, govde, (kar) =>
      islem === "barinmaKira" ? (this.#kirli.add(MULK), mulkluKira(k, kar, govde, simdi, vergiOrani)) : islem === "barinmaTesis" ? tesisKonakla(k, kar, simdi) : otomatikAyarla(k, kar, govde, simdi),
    );
  }

  // ── Mülk (Faz 12–13): src/mulk/yerlesim-mulk.ts kullanır; mülk defteri karakterle aynı yazımda kaydolur. ──

  async mulkOyuncu(hesapId: string, yukle: string[] = []): Promise<Sonuc<{ kar: Karakter }>> {
    if (yukle.length) await this.#yukle(yukle);
    const r = await this.#oyuncu(hesapId);
    return r.ok ? basarili({ kar: r.deger.kar }) : r;
  }

  /** istekNo'lu yerel adım (cüzdan, tapu, çıkış kutusu). `yukle`: etkilenen diğer karakterler. */
  async mulkAdimi(hesapId: string, govde: unknown, yukle: string[], isle: (kar: Karakter, ek: { olaylar: OlayTaslagi[]; ekonomi?: boolean }) => Sonuc<Record<string, unknown>>): Promise<Sonuc<unknown>> {
    if (yukle.length) await this.#yukle(yukle);
    this.#kirli.add(MULK);
    return this.#tekrarGuvenli(hesapId, govde, (kar, _s, _ay, ek) => {
      const r = isle(kar, ek);
      if (r.ok) for (const o of yukle) if (o !== kar.o) ek.digerleri.push(o);
      // Mülk olay kuyruğu (devralma bildirimi) yanıtla aynı yazımda olay akışına.
      if (r.ok && this.kasaba.mk?.ob?.length) ek.olaylar.push(...this.kasaba.mk.ob.splice(0));
      return r;
    });
  }

  /** Mülk olay kuyruğunu (mk.ob) olay akışına boşaltır. */
  async #mulkOlaylari(): Promise<void> {
    const ob = this.kasaba.mk?.ob;
    if (!ob?.length) return;
    for (const t of ob.splice(0)) await this.#olayEkle(t, this.kasaba.ay);
    delete this.kasaba.mk!.ob;
  }

  /** İstekNo'suz iç adım (gelen transfer, uzlaştırma kapanışı, telafi): yükler, uygular, kaydeder. */
  async mulkIslem<T>(yukle: string[], isle: () => T): Promise<T> {
    if (yukle.length) await this.#yukle(yukle);
    const r = isle();
    await this.#mulkOlaylari();
    this.#kirli.add(MULK);
    for (const o of yukle) if (this.kasaba.kar.has(o)) this.#kirli.add(KAR + o);
    await this.kaydet();
    return r;
  }

  // ── Kervan (D2): src/yerlesim/kervan-uclar.ts kullanır; kervan defteri karakterle aynı yazımda kaydolur. ──

  /** istekNo'lu kervan adımı (kalkış, fiyat haberi): defter "kervan" kalemi, `simdi` gerçek zaman (ms). */
  async kervanYaz(
    hesapId: string,
    govde: unknown,
    isle: (kar: Karakter, ay: number, simdi: number) => Sonuc<Record<string, unknown>>,
  ): Promise<Sonuc<unknown>> {
    return this.#tekrarGuvenli(
      hesapId,
      govde,
      (kar, _s, ay, ek) => {
        const r = isle(kar, ay, this.#simdi);
        if (r.ok) ek.kervan = true;
        return r;
      },
      "kervan",
    );
  }

  /**
   * İstekNo'suz iç kervan adımı (varış kaydı, dönüş kapanışı): `yukle` karakterlerini yükler, uygular, olayları ve
   * kervan defterini yazar. Sakin olmayan (arşiv) karakterler yazımdan sonra bellekten düşer.
   */
  async kervanIslem<T>(yukle: string[], isle: () => { sonuc: T; olaylar: OlayTaslagi[] }): Promise<T> {
    const k = this.kasaba;
    if (yukle.length) await this.#yukle(yukle);
    const r = isle();
    for (const t of r.olaylar) await this.#olayEkle(t, k.ay);
    this.#kirli.add(KERVAN);
    for (const o of yukle) if (k.kar.has(o)) this.#kirli.add(KAR + o);
    await this.kaydet();
    for (const o of yukle) {
      if (k.sakin.some((s) => s.o === o)) continue;
      k.kar.delete(o);
      k.ili.delete(o);
    }
    return r.sonuc;
  }

  /** GET /v1/kronik?imlec=: imleçten sonraki kronik satırları (budanmaz; 49. sayfadan sonra da okunur). */
  async kronik(hesapId: string, imlecHam: unknown, dilHam: unknown): Promise<Sonuc<unknown>> {
    let imlec = 0;
    if (imlecHam !== undefined && imlecHam !== null && imlecHam !== "") {
      if (typeof imlecHam !== "string" || !/^[0-9]{1,12}$/.test(imlecHam)) return hata("imlec_gecersiz");
      imlec = Number(imlecHam);
    }
    const r = await this.#oyuncu(hesapId);
    if (!r.ok) return r;
    const toplam = this.#meta.kr ?? 0;
    const satirlar: KronikSatiri[] = [];
    let s = imlec + 1;
    while (s <= toplam && satirlar.length < KRONIK_YANIT_EN_COK) {
      const p = Math.floor((s - 1) / KRONIK_SAYFA);
      for (const x of await this.#kronikSayfa(p)) {
        if ((x.s ?? 0) >= s && satirlar.length < KRONIK_YANIT_EN_COK) satirlar.push(x);
      }
      s = (p + 1) * KRONIK_SAYFA + 1;
    }
    const son = satirlar.at(-1)?.s ?? Math.min(imlec, toplam);
    const dil = dilCoz(dilHam);
    return basarili({ kronik: satirlar.map((x) => kronikYaz(x, dil)), imlec: son, dahaVar: son < toplam });
  }
}

/** Sonraki alarm: yetiştirilecek ay kaldıysa hemen (1 sn), yoksa bir sonraki dönüm (UTC 09:00 / 21:00). */
export function sonrakiAlarm(simdi: number, kalan: number): number {
  return kalan > 0 ? simdi + 1000 : sonrakiDonum(simdi);
}
