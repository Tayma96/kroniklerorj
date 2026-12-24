// Yerleşim çekirdeğinin veri biçimleri. Depolanan kayıtlarda alan adları kısadır: kasaba başına yüzlerce
// NPC her dönümde yazılır. Dışarıya giden biçimler (uç yanıtları) uzun ve okunur adlar taşır.

import type { EtkinlikEtkisi, EtkinlikOzeti } from "../etkinlik/katalog.ts";
import type { MulkDefteri } from "../mulk/tapu.ts";
import type { YerlesimTuru } from "../dunya-veri.ts";
import type { MeslekId } from "../icerik/meslekler.ts";
import type { BarinmaKaydi } from "./barinma.ts";
import type { HalKaydi, HalNedeni } from "./hal.ts";
import type { HanedanKaydi, HanedanKasabasi } from "./hanedan.ts";
import type { SusOzeti } from "./gosteri.ts";
import type { KronikSatiri } from "./kronik.ts";
import type { MeslekKaydi } from "./meslek.ts";
import type { Siparis } from "./siparis.ts";
import type { Duzen } from "./duzen.ts";
import type { Armagan, Toplum } from "./toplum.ts";
import type { TeveccuhKaydi } from "./teveccuh.ts";
import type { KaliteParti } from "./kalite.ts";
import type { DefterAyi } from "./defter.ts";
import type { EkonomiKaydi } from "./pazar-tahta.ts";
import type { Baris, Duyum, UcgenDefteri } from "./bilgi.ts";
import type { ArkaPlan } from "./arka-plan.ts";
import type { MesrepKaydi } from "./mesrep.ts";
import type { MudavimKaydi } from "./mudavim.ts";
import type { ToplulukKaydi } from "./topluluk-kayit.ts";
import type { KervanDefteri } from "./kervan.ts";

/** NPC'ler arası bağ: [diğer NPC, tür (1 dost, 2 rakip), puan (−100..100), kuruluş ayı]. */
export type Bag = [diger: number, tur: 1 | 2, puan: number, kurulus: number];

/** Gündem kodları (ihtiyaç → hedef). 4+ katmanlı gündemdir (Faz 5, `gundem.ts`); sıra değişmez (kayıt kod tutar). */
export const GUNDEM = { yok: 0, gecim: 1, evlilik: 2, dostluk: 3, ambar: 4, nobet: 5, borc: 6, itibar: 7, goc: 8, merak: 9 } as const;
export const GUNDEM_ADI = ["", "gecim", "evlilik", "dostluk", "ambar", "nobet", "borc", "itibar", "goc", "merak"] as const;

export interface Npc {
  /** Kimlik (1'den başlar); dışarıda "n" + i. */
  i: number;
  /** Ad dizini (cinsiyetin havuzunda), soyad dizini. */
  a: number;
  s: number;
  /** 1 = kadın. */
  k: 0 | 1;
  /** Doğum ayı (dünya ay sayacı). */
  d: number;
  /** Yetişkin mesleği (MESLEKLER dizini); çocukken gösterimde "çocuk"/"çırak"tır. */
  m: number;
  /** Huy, tuhaflık, hayal (HUYLAR, TUHAFLIKLAR, HAYALLER dizinleri). */
  h: number;
  q: number;
  r: number;
  /** Hane numarası. */
  e: number;
  /** Eş, anne, baba (yoksa ya da öldüyse 0). Eş negatifse oyuncudur: "o" + |es| (Faz 7). */
  es: number;
  an: number;
  ba: number;
  /** NPC'ler arası dostluk ve rekabet bağları (iki yönlü tutulur). */
  b: Bag[];
  /** Gündem (GUNDEM). */
  g: number;
  /** Katmanlı gündemin başladığı ay (Faz 5; eski kayıtta yok). */
  ga?: number;
  /** Oyuncu ebeveynler (yerel kimlik; Faz 7, eski kayıtta yok). */
  oe?: string[];
}

/** Sakin oyuncu dizini (ay dönümü karakterleri yüklemeden yaş ve öğrenme olaylarını üretir). */
export interface Sakin {
  /** Yerel kimlik: "o" + sıra. */
  o: string;
  /** HesapDO kimliği. */
  h: string;
  ad: string;
  /** 1 = kadın. */
  k: 0 | 1;
  /** Doğum ayı. */
  d: number;
  /** Ocağın hane numarası (yeni gelenler az oyunculu ocaklara dağıtılır). */
  e: number;
  /** Bu ay eylemle gittiği mekân ve ayı (harita karakterleri yüklemeden çizilir). */
  mk: string;
  ma: number;
  /** Ana meslek (lonca tablosu karakterleri yüklemeden sayar; eski kayıtta yok). */
  ms?: MeslekId;
  /** Teveccüh kademesi (sipariş önceliği karakterleri yüklemeden bakar; değişince yazılır). */
  tv?: number;
  /** Ekonomik teveccüh kademesi (Debdebe hariç; `tv`den farklıysa yazılır). */
  te?: number;
  /** Müdavim rozeti kademesi (E7; profil ve plaka karakteri yüklemeden okur). 1. han; diğer hanlar `mdh` (4.9). */
  md?: number;
  mdh?: Record<string, number>;
  /** H6: yerleşime giriş ayı (düello kapısı; eski kayıtta yok → doğum ayı + başlangıç yaşı). */
  gi?: number;
  /** Hesap kümesi izi (B3): HesapDO'nun cihaz/IP tuzlu özetleri (ham değer yok); `ayniKume` okur. */
  kk?: string[];
  /** Görünüş süsleri (gosteri.ts): armağanın süreli süsü, kuşanılmış Debdebe görünüşü, cömert el. Hiçbir hesap okumaz. */
  gs?: SusOzeti;
}

export type Isaret = "tanidik" | "dost" | "dusman";

/** Oyuncu karakteri (yerleşimde tutulur; kimlik ve profil HesapDO'dadır). */
export interface Karakter {
  o: string;
  h: string;
  ad: string;
  k: 0 | 1;
  d: number;
  /** Hane ve NPC anne-baba (ocağın ailesi; yoksa 0). */
  e: number;
  an: number;
  ba: number;
  /** 6 özellik (1-10): güç, çeviklik, dayanıklılık, zekâ, karizma, sezgi. */
  oz: number[];
  /** 6 genel beceri (0-100): dövüş, söz, ticaret, zanaat, ilim, gizlilik. */
  be: number[];
  /** Nam (0-100): cömertlik, dindarlık, mertlik, çalışkanlık. */
  nm: number[];
  /** Dağıtılmamış özellik puanı. */
  op: number;
  /** Takat ve en son işlendiği ay (tembel tazelenir). */
  tk: number;
  ta: number;
  /** Katıldığı canlı etkinliklerin kimlikleri (tek sefer izi; src/etkinlik/katilim.ts; eski kayıtta yok). */
  ek?: string[];
  /** Para (akçe). */
  pa: number;
  /** Usta NPC (çıraklık; yoksa 0). */
  us: number;
  /** Bu ay eylemle gidilen mekân ve ayı. */
  mk: string;
  ma: number;
  /** Aylık kazanç tavanı sayaçları: ayı, beceri kazançları, nam kazançları. */
  ka: number;
  kb: number[];
  kn: number[];
  /** Tanıdıklar: kişi kimliği → işaret. */
  tn: Record<string, Isaret>;
  /** Olay imleci (Dönüş Kartı'nın başladığı sıra). */
  im: number;
  /** Son Dönüş Kartı (olay sıraları) ve hesaplandığı an (ms). */
  kt: number[];
  kz: number;
  /** Alınan öğrenme dönemi ödülleri (bit maskesi, gün 1 = bit 0). */
  og: number;
  /** Eylem sayaçları (öğrenme hedefleri). */
  sy: Record<string, number>;
  /** İlk gerçek karar ("" = verilmedi). */
  kr: string;
  /** Kül Yemini mührü: 0 yok (13 yaş altı), 1 emanet edildi ve kabul bekliyor, 2 kabul edildi (han yeminleri mühürlü). */
  ky: 0 | 1 | 2;
  /** Eylem sayacı (zar tohumu). */
  en: number;
  /** Son istekNo yanıtları (tekrar güvenliği); üçüncü öğe yazım anı (eski kayıtta yok). Bkz. istek-defteri.ts. */
  ist: [string, unknown, number?][];
  /** Yanıtı atılmış ama tekrarsızlık penceresindeki istekNo'lar: [istekNo, an] (eski kayıtta yok). */
  isk?: [string, number][];
  /** Meslek ve beceri ağacı (ana tasarım §5; eski kayıtta yok). */
  ms?: MeslekKaydi;
  /** Envanter: mal → adet. */
  ev?: Record<string, number>;
  /** Darbe ganimeti izi: `s` son kayıp [darbe, ay] (pencere koruması); `d` işlenen [istekNo, tutar] (kalıcı tekrar güvenliği). */
  gn?: { s?: [string, number]; d: [string, number][] };
  /** Başlangıç siparişi izi: [ilk üretici mesleğin ayı, verilen sipariş]. Bir kez yazılır, vârise geçer (eski kayıtta yok). */
  bsp?: [ay: number, n: number];
  /** Temel iş azalan getiri: iş → yapıldığı aylar; çeşit izi "tarif:<id>" ve "hizmet:<id>" anahtarlarıyla (cesit.ts). */
  tz?: Record<string, number[]>;
  /** NPC taban alım kotası: [ay, mal → adet]. */
  tb?: [ay: number, adet: Record<string, number>];
  /** Hal: [can, kondisyon, gönül, son işlenen ay] (eski kayıtta yok → tam Hal). */
  hl?: HalKaydi;
  /** Hal'in son değişim nedenleri (en yeni önce). */
  hn?: HalNedeni[];
  /** Araç aşınması: araç malı → kullanım sayacı. */
  as?: Record<string, number>;
  /** Ayak işi aylık sayacı (denemeler): [ay, sayı]. */
  ai?: [ay: number, sayi: number];
  /** Oyuncunun henüz görmediği ölüm ve devirler (Dönüş Kartı'nın en üstü); `g`: gösterildiği an, oturum bitince silinir. */
  yd?: GorulmemisDevir[];
  /** 13 yaş altı ayak işleri: [ay, bu ay yapılanların bit maskesi] (ayak-isi.ts). */
  kc?: [ay: number, yapilan: number];
  /** NPC'ye satış kotası: [ay, mal → adet]. */
  ns?: [ay: number, adet: Record<string, number>];
  /** Olağan düzen (yokken uygulanan ayarlar; eski kayıtta yok → varsayılan). */
  dz?: Duzen;
  /** Oyunculara hediye: bu ay verilen ve alınan toplam [ay, akçe]; alıcı → verildiği aylar (azalan getiri). */
  hv?: [ay: number, akce: number];
  ha?: [ay: number, akce: number];
  hg?: Record<string, number[]>;
  /** Görücü beklemesi: alıcı → yeniden gönderilebileceği ay (teklif.ts gorucuBekleme; eski kayıtta yok). */
  gb?: Record<string, number>;
  /** Aynı kişiyle bu ay adil fiyattan sapma ve ondan alınan mallar (aktarim-sayac.ts; eski kayıtta yok). */
  sp?: import("./aktarim-sayac.ts").AktarimSayaci;
  /** Bu ay bütün oyunculardan alınan armağan sayılmayan sapma [ay, akçe] (AKTARIM_TOPLAM; eski kayıtta yok). */
  ss?: [ay: number, akce: number];
  /** Oyuncu hanlarına bu ayki ikram/ziyafet ödemesi (armağan tavanı denetimi): [ay, işletme → akçe]. */
  hho?: [ay: number, isletme: Record<string, number>];
  /** Han sahibinin bu ayki armağan sayılmayan (serbest) han geliri toplamı [ay, akçe] (B4; tapu.ts hanHediyesi). */
  hsg?: [ay: number, akce: number];
  /** Hesap kümesi izi (B3): HesapDO'nun cihaz/IP tuzlu özetleri (ham değer yok); `ayniKume` okur. */
  kk?: string[];
  /** Usta: kalfa yaptığı çıraklar "o5:demirci" (pir sayacı tek sefer izi). */
  cs?: string[];
  /** Kendi ürettiği mal sayacı (armağanda "yapan" izi; envanterle kırpılır). */
  ur?: Record<string, number>;
  /** Son NPC teklifinin kapandığı ay (aralık). */
  nt?: number;
  /** Teveccüh defteri (§6.2). */
  tv?: TeveccuhKaydi;
  /** Alınan son armağanlar ve vitrinde gösterilmek üzere seçilenler (armağan kimlikleri). */
  av?: Armagan[];
  vs?: number[];
  /** Hanedan, evlilik, yaşlılık, ölüm ve vasiyet (Faz 7; eski kayıtta yok → nesil 1). */
  hd?: HanedanKaydi;
  /** Beceri ağacı v2: tek öğrenme sırası (bütün meslekler için; yoksa boş). */
  bo?: BeceriOgrenme;
  /** İade edilmiş Debdebe kısaltmasının sonraki öğrenmeye eklenecek süresi (ms; eski kayıtta yok). */
  bkb?: number;
  /** Başarı sayaçları (artar, hiç azalmaz): tarif:<id>, is:<id>, sat:akce, teslim:<mal> → adet/akçe. */
  bs?: Record<string, number>;
  /** Kazanılmış kalıcı unvanlar (unvan kimlikleri). */
  un?: string[];
  /** Faz 6 ekonomi: envanterin izli partileri (kalite + yapan; mal → partiler; izsiz kalan sade). */
  kq?: Record<string, KaliteParti[]>;
  /** Eşya kademeleri (Dilim 4): bu ayki efsanevi denemesi [ay, sayı] (yerlesim/esya.ts). */
  ef?: [ay: number, n: number];
  /** Kanca partisi 2: aylık sınırlı tariflerin bu ayki sayacı [ay, tarif → adet] (Tarif `aylik`). */
  tr?: [ay: number, n: Record<string, number>];
  /** Gelir-gider defteri (son DEFTER_AY ay). */
  df?: DefterAyi[];
  /** Ismarlama ustalık sicili: [teslim, gecikme] (lonca güveni; profilde görünür). */
  ig?: [teslim: number, gecikme: number];
  /** Barınma: misafirhane hakları, kira sözleşmeleri, zincir ve otomatik konaklama (Faz 14; eski kayıtta yok). */
  br?: BarinmaKaydi;
  /** Meşrep (E5): üç eksen seçimi; müdavim ziyaret günleri ve rozet (E7); hami namı aylık sayacı [ay, nam] (E6). */
  mr?: MesrepKaydi;
  md?: MudavimKaydi;
  /** 4.9: 2. ve sonraki hanların müdavim kayıtları (han no → kayıt). */
  mdh?: Record<string, MudavimKaydi>;
  hk?: [ay: number, nam: number];
  /** Göç (D1): eski yerleşimde mühür/kapanış izi; son göç ayı (soğuma; karakterle taşınır); geliş işlem kimliği. */
  gc?: import("./goc.ts").GocIzi;
  gg?: number;
  gk?: string;
  /** Suç: bu ayki gece işi sayacı [ay, sayı] (vârise ve göçe taşınır), süreli sicil, yetenek ağacı (yalnız sahibine döner). */
  sc?: [ay: number, n: number];
  sl?: import("./suc-sicil.ts").SicilKaydi;
  sg?: import("./suc-agac.ts").SucAgaci;
}

/** Süren öğrenme ya da yeniden düzenleme beklemesi (gerçek zaman, ms; bitince tembel tamamlanır). */
export interface BeceriOgrenme {
  /** "o" öğrenme, "y" yeniden düzenleme beklemesi. */
  t: "o" | "y";
  m: MeslekId;
  /** Düğüm ve hedef seviye ("y"de boş ve 0). */
  d: string;
  s: number;
  /** Başlangıç ve bitiş anı (ms). */
  b: number;
  e: number;
  /** Ayrılmış puan (iptalde iade). */
  p: number;
  /** Usta eğitimiyle kısaltıldı (bir kez). */
  k?: 1;
  /** Debdebe kısaltması kullanım sayısı (öğrenme başına tavanlı). */
  dk?: number;
  /** Bu öğrenmeye eklenmiş iade edilmiş kısaltma süresi (ms; iptalde `Karakter.bkb`ye döner). */
  kb?: number;
}

/** Anı: [tür, ilk yük, ay]. Yük zamanla söner (yarı ömür). */
export type Ani = [tur: string, yuk: number, ay: number];

/** Bir NPC'nin bir oyuncuyla geçmişi (oyuncu başına tutulur). */
export interface Iliski {
  /** Aranızda geçenler (kalıcı taban). */
  t: number;
  an: Ani[];
  /** Eylem türü → kullanıldığı aylar (azalan getiri penceresi). */
  az: Record<string, number[]>;
  /** Aylık görüş kazancı tavanı: ayı ve o ayki kazanç. */
  ka: number;
  kg: number;
  /** Faz 4 (eski kayıtta yok): bu NPC'nin oyuncu hakkında duydukları, arabuluculuk izi, boykot bitiş ayı. */
  du?: Duyum[];
  ab?: Baris;
  bk?: number;
}

/** NPC kimliği (sayı metni) → ilişki. */
export type IliskiHaritasi = Record<string, Iliski>;

/** Olay parametresindeki kişi başvurusu: ad, okunurken istenen dilde yazılır (ölen NPC'nin adı da kalır). */
export interface KisiRef {
  i: string;
  a?: number;
  s?: number;
  k?: 0 | 1;
  ad?: string;
}
export type OlayParam = string | number | KisiRef;

/** Yokken yaşanan ölüm ve devir: ölen, vâris, kuşak, ölüm yaşı ve ayları. */
export interface GorulmemisDevir { olu: KisiRef; varis: KisiRef; nesil: number; yas: number; ol: number; a: number; g?: number }

/** Olay defteri kaydı. */
export interface Olay {
  /** Sıra (1'den artar). */
  s: number;
  /** Oyun ayı. */
  a: number;
  /** Tür. */
  t: string;
  /** Kim, hedef (kişi kimliği; yoksa ""). */
  w: string;
  h: string;
  /** Görünürlük: "" herkes; aksi halde yalnız bu oyuncu (yerel kimlik). */
  g: string;
  /** Önem 1-10 (Dönüş Kartı). */
  n: number;
  /** Özet: i18n anahtarı ve parametreleri. */
  k: string;
  p: Record<string, OlayParam>;
}
export type OlayTaslagi = Omit<Olay, "s" | "a">;

/** Görüş ya da şans dökümünde bir kalem. */
export interface Kalem {
  k: string;
  d: number;
  p?: Record<string, string | number>;
}
/** Toplam = kalemlerin toplamı (kırpılırsa fark "sinir" kalemiyle görünür). */
export interface Dokum {
  toplam: number;
  kalemler: Kalem[];
}

/** Bellekteki yerleşim durumu. */
/** Yönetim Y2'den oyun modüllerine aktarılan, yalnız izinli çalışma anı parametreleri. */
export interface CalismaParametreleri {
  NPC_AYLIK_KOTA?: number;
  NPC_CARPAN?: number;
  KITLIK_PRIM?: number;
  STOK_CARPAN?: number;
  SIPARIS_ODUL_CARPANI?: number;
  TEMEL_CIKTI?: number;
  AZALAN_PENCERE_IS?: number;
  /** Bu yerleşimde etkin canlı etkinlikler (YonetimDO; src/etkinlik/katalog.ts) ve birleşik etkisi. */
  ETKINLIKLER?: EtkinlikOzeti[];
  ETK?: EtkinlikEtkisi;
}

export interface Kasaba {
  y: string;
  tur: YerlesimTuru;
  /** Hedef NPC sayısı (nüfus dengesi). */
  hedef: number;
  /** Son işlenen ay. */
  ay: number;
  /** YonetimDO çalışma anı ayarları; kalıcı kasaba kaydına yazılmaz. */
  pr?: CalismaParametreleri;
  npc: Npc[];
  dizin: Map<number, Npc>;
  /** Sonraki NPC kimliği ve hane numarası. */
  ni: number;
  ne: number;
  sakin: Sakin[];
  /** Yüklenmiş karakterler ve ilişki haritaları (yerel kimlikle). */
  kar: Map<string, Karakter>;
  ili: Map<string, IliskiHaritasi>;
  /** Lonca siparişleri (kalıcı; eski kayıtta yok). */
  sp?: Siparis[];
  /** Oyuncular arası durum (Faz 3; eski kayıtta yok). */
  tp?: Toplum;
  /** Hanedan defteri: hazine, vakıf, emanet, tereke (Faz 7; meta'da saklanır). */
  hd?: HanedanKasabasi;
  /** Kasaba stoğu (oyuncunun NPC'ye sattığı mallar; meta'da saklanır; eski kayıtta yok). */
  st?: Partial<Record<string, number>>;
  /** Oyuncu pazarı, ısmarlamalar ve Ustalar Levhası (Faz 6; depo anahtarı "ek"; eski kayıtta yok). */
  ek?: EkonomiKaydi;
  /** Depoya yazılmayı bekleyen kronik satırları ve sonraki oyuncu numarası (Faz 7). */
  kq?: KronikSatiri[];
  no?: number;
  /** Üçgen defteri: ittifak sözleri, arabuluculuk talepleri, casuslar (Faz 4; depo anahtarı "ug"; eski kayıtta yok). */
  ug?: UcgenDefteri;
  /** Mülk defteri: tapu, cüzdan ↔ kasa transferleri, işletme yansıları (Faz 12–13; depo anahtarı "mk"; eski kayıtta yok). */
  mk?: MulkDefteri;
  /** Arka plan: kasaba özeti, uzak sayaçlar, kasaba tetikleri (Faz 5; meta'da saklanır; eski kayıtta yok). */
  ap?: ArkaPlan;
  /** Topluluk: hami bağları, ortak dertler, şenlik, zaviyeler, bölge göstergeleri (E6–E7; depo anahtarı "tl"). */
  tl?: ToplulukKaydi;
  /** Kervan defteri: yoldaki kervanlar, aylık sayaçlar, varış giriş defteri ve kotası, fiyat haberi (D2; depo anahtarı "kv"). */
  kv?: KervanDefteri;
  /** Suç ve asayiş: iz dosyaları ve bekleyen ortaklıklar (suc-dosya.ts; depo anahtarı "su"; hiçbir topluluk yanıtına girmez). */
  su?: import("./suc-dosya.ts").SucDefteri;
}
