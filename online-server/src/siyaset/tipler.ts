// Siyasi yapı durum biçimleri (Ek B §12: Region, SultanState, Appointment/Term, Tribute, MongolPosture, Legitimacy,
// AutonomyPetition). Sürümlü (v). SP verisiyle ilişkisi yoktur. Bölge başına BolgeDO, tek düşük frekanslı SultanlikDO.

import type { MakamTuru, MesruiyetKademesi } from "./sabitler.ts";

/** İstemciye giden metin anahtarı ve parametreleri (çeviri istemcide). */
export interface Metin {
  k: string;
  p?: Record<string, string | number | boolean>;
}

/** Döküm kalemi: neden (anahtar) ve sayısal katkısı. Gizli sayı yoktur. */
export interface Neden {
  k: string;
  d: number;
}

/**
 * Yerleşim DO'sundan gelen siyasi kimlik (sunucu doğrular; istemci kimliği kabul edilmez).
 * `kisi` = "<yerlesim>/<yerel oyuncu kimliği>"; vâris yeni kişi olur, hesap aynı kalır.
 */
export interface SiyasiKimlik {
  kisi: string;
  hesap: string;
  ad: string;
  yerlesim: string;
  bolge: string;
  yas: number;
  /** Hane (ocak) numarası; 0 = yok. */
  e: number;
  olu: boolean;
  /** Nam toplamı (0–400). */
  nam: number;
  /** Teveccüh kademesi (0–5). */
  teveccuh: number;
  /** Makamla ilgili hak düğümleri (beceri ağacı v2: kasabaMakami, bolgeMakami). */
  haklar: string[];
  /** Suç sicili sürüyor (yalnız sürerken gönderilir): adaylık kapalı. */
  sicil?: boolean;
  /** H12: adres veren geçerli kira (ikamet). Veri hazır; henüz hiçbir kapı bağlı değil (eski yanıtta yok). */
  ikamet?: boolean;
  /** Hesap kümesi izi (B3; cihaz/IP tuzlu özetleri): küme anahtarlarına girer (eski yanıtta yok). */
  kk?: string[];
  /** Son göç ayı (karakterle taşınır): oy kıdemi bu aydan sayılır (eski yanıtta yok = yerleşimin yerlisi). */
  gg?: number;
}

/** Oyuncuya bırakılan makam haberi (yoklamayla HesapDO'ya teslim edilir; ana ekranda gösterilir). */
export interface SiyasetBildirimi {
  ay: number;
  tur: "atandi" | "dustu" | "iade";
  koltuk: string;
  gecici?: boolean;
  /** Düşme nedeni: olum, yokluk, azil, cekilme, darbeBastirildi, mogolMud, ustMakam. */
  neden?: string;
}

/** Makamı tutan kişi; NPC ise kurumun tutucusudur (boş makam toplumu kilitlemez). */
export interface Tutucu {
  npc: boolean;
  kisi: string;
  hesap?: string;
  ad: string;
  /** Hesap kümesi anahtarları ("h:<hesap>", "e:<yerlesim>:<hane>"). NPC'de boş. */
  kume: string[];
  /** Son görülme (ms); yokluk kademesi buradan hesaplanır. */
  sg?: number;
  liyakat: number;
  /** Son görüldüğündeki ekonomik teveccüh kademesi (Debdebe sayılmaz; NPC'de ve eski kayıtta yok). */
  tv?: number;
}

export interface Aday extends Tutucu {
  /** Liyakat dökümü. */
  dokum: Neden[];
  yerlesim?: string;
}

export type SecimAsamasi = "adaylik" | "gosterme" | "onay" | "oy";

export interface Secim {
  asama: SecimAsamasi;
  /** Aşamanın bittiği ay (bu ayın dönümünde sonraki aşamaya geçilir). */
  bitis: number;
  acilis: number;
  adaylar: Aday[];
  /** Karma/atama: gösterilen aday (kisi). */
  gosterilen?: string;
  /** Reddedilen adaylar (aynı seçimde yeniden gösterilemez). */
  reddedilen: string[];
  /** Onay: koltuk kimliği → evet/hayır (oyuncu tutucular; NPC deterministik oy verir). Oy: kisi → aday kisi. */
  oylar: Record<string, string>;
  /** Oy veren hesaplar (kişi başı tek oy; vâris yeniden oy veremez). */
  oyHesap: string[];
  /** Oy veren hesabın küme anahtarları (hesap/hane/cihaz-IP izi): aynı kümeden tek oy sayılır (eski kayıtta yok). */
  oyKume?: Record<string, string[]>;
  deneme: number;
}

export interface Koltuk {
  id: string;
  tur: MakamTuru;
  /** Bölge ya da yerleşim kimliği. */
  yer: string;
  s: Tutucu;
  /** Vekil (oyuncu); büyük siyasi karar alamaz. */
  v?: Tutucu;
  ds: number;
  dn: number;
  /** Geçici usul (NPC naib ya da yetersiz katılımla atama): yarım dönem. */
  gecici?: boolean;
  /** Aynı kümenin ardışık dönem sayısı. */
  ardisik: number;
  /** Yetki ayarları (olağan işler sahibe bakmadan bu ayarla işler). */
  ayar: Record<string, number>;
  /** Ön talimat: aylık bayındırlık (kapsam, süre ve harcama sınırı görünür). */
  talimat?: { hedef: string; tutar: number; bitis: number };
  /** Bu ayın harcaması: [ay, tutar]; göstergelere dağılımı (azalan getiri gösterge başına; eski kayıtta yok). */
  harcanan: [number, number];
  hedefHarcama?: [ay: number, tutar: Record<string, number>];
  /** Bu dönemdeki azil sayısı (azleden olarak) ve yetki kullanımı (sicil: ihmal denetimi). */
  azil: number;
  is: number;
  /** Ardışık yetersiz katılım (yeter sayı kademeli düşer; başarılı seçimde sıfırlanır). */
  yd: number;
  /** Son bir dönem içinde bu makamı bırakanlar: dönem sayacı sürer, sınırı dolduran rakip varken bekler. */
  eskiler?: { kume: string[]; ay: number; ardisik: number }[];
  /** Darbesi bastırılanlar bu makama `son` ayına dek dönemez (eski kayıtta yok). */
  darbeYasagi?: { kume: string[]; son: number }[];
  /** Divan temsilcisi: bu ay taşınan dilek (ay dönümünde karara bağlanır) ve son kararlar. */
  dilek?: { hedef: string; ay: number };
  dilekler?: DilekSonucu[];
  secim?: Secim;
}

/** Divan'ın karara bağladığı dilek (temsilci taşır; akçe ve nam yok, etki sınırlı). */
export interface DilekSonucu {
  hedef: string;
  ay: number;
  sonuc: "kabul" | "kismi" | "ret";
  puan: number;
  etki: number;
}

export interface AzilKaydi {
  n: number;
  ay: number;
  koltuk: string;
  /** Azledilen tutucu (itiraz kabul edilirse geri döner). */
  eski: Tutucu;
  eskiDonem: [number, number];
  gerekce: string;
  azleden: string;
  /** İtiraz: yok | bekliyor | kabul | ret. */
  itiraz: "yok" | "bekliyor" | "kabul" | "ret";
  hakem?: "divan" | "mogol";
  dogrulandi: boolean;
}

/** İşlem kaydı satırı (yalnız eklenir; sayfalı saklanır, budanmaz). Akçe hareketleri de buradadır. */
export interface KayitSatiri {
  n: number;
  ay: number;
  tur: string;
  kim: string;
  koltuk?: string;
  /** Akçe hareketi (pozitif giriş, negatif çıkış) ve sonraki kasa. */
  akce?: number;
  kasa?: number;
  m: Metin;
  /** Darbe hazırlığının gizli satırı: yalnız taraflara gider, `n` eksidir (bkz. gizli-kayit.ts). */
  gizli?: true;
}

export interface Ozerklik {
  durum: "basvuru" | "sartli" | "etkin" | "ret" | "bitti" | "geriAlindi";
  indirim: number;
  sure: number;
  asker: number;
  basvuruAy: number;
  karar?: { tur: "kabul" | "sartli" | "ret"; skor: number; dokum: Neden[]; ay: number };
  /** Şartlı teklif: cevap son ayı. */
  cevapSon?: number;
  bitis?: number;
  /** Şart: haraç gecikmesi olursa geri alınır. */
  sart?: string;
  neden?: string;
  /** Kayıt numarası (başvuru kimliği). */
  n: number;
}

export interface Mesruiyet {
  puan: number;
  kademe: MesruiyetKademesi;
  nedenler: Neden[];
}

export interface SultanlikOzeti {
  ay: number;
  sultan: { ad: string; npc: boolean };
  hazine: number;
  mesruiyet: Mesruiyet;
  mogol: MogolGorunumu;
}

export interface MogolGorunumu {
  tutum: string;
  kademe: number;
  /** 3 kademeli görünür gösterge (Moğol onayı): guclu / dengeli / zayif. */
  gosterge: MesruiyetKademesi;
  gerilim: number;
  sonrakiEsik: number | null;
  nedenler: Neden[];
  etki: { arz: number; moral: number; guvenlik: number };
  talep: number;
}

export type DarbeAsamasi = "hazirlik" | "ilan" | "catışma" | "ateskes" | "bastirildi" | "pat" | "basarili" | "mogol" | "iptal";
export type DarbeTarafi = "saldiran" | "savunan";
export interface DarbeBarisTeklifi {
  taraf: DarbeTarafi;
  kisi: string;
  hesap: string;
  istekId: string;
  ay: number;
  durum: "bekliyor" | "kabul" | "ret";
  yanitlayan?: string;
  yanitAy?: number;
  /** Yanıt, yetkilinin önceden verdiği ateşkes ön talimatıyla (çevrimdışıyken) yazıldı. */
  talimatla?: true;
}
/** Ateşkes ön talimatı (GDD §10 N-10): yetkili taraf yokken gelen teklife verilecek yanıt. */
export type AteskesTalimati = "kabul" | "ret";
export type DarbeDestekRolu = "sehirBeyi" | "ahiBasi";
export interface DarbeDestegi {
  kisi: string;
  hesap: string;
  ad: string;
  koltuk: string;
  rol: DarbeDestekRolu;
  kume: string[];
  ay: number;
  /** Son görülme (yokluk devri süresini aşan divana alınamaz; eski kayıtta yok) ve ölüm/vâris/göç işareti. */
  sg?: number;
  dustu?: true;
}
export interface DarbeIzi {
  ay: number;
  tur: "hazirlik" | "destek" | "savunma" | "ikmal" | "ilan" | "baskin";
  guvenilirlik: number;
  gorunurluk: "vali" | "ileriGelen" | "bolge";
}
export interface DarbePlani {
  v: 1;
  id: string;
  durum: DarbeAsamasi;
  baslatanKisi: string;
  baslatanHesap: string;
  /** Başlatanın hesap/hane kümesi; eski kayıtlar için isteğe bağlı. */
  baslatanKume?: string[];
  /** Başlatanın adı (sonuç kaydında kimin kazandığı yazılır; eski kayıtta yok). */
  baslatanAd?: string;
  /** İlana kadar yalnız taraflara görünen kayıt satırları (bkz. gizli-kayit.ts). */
  gizliKayit?: KayitSatiri[];
  acilisAy: number;
  sogumaSonAy: number;
  destekler: DarbeDestegi[];
  /** İlan sonrası şehir beyi/ahi başının verdiği açık savunma ön emirleri. */
  savunma?: DarbeDestegi[];
  /** Çatışma çözülmeden önce iki tarafın açık onayıyla sonuçlanabilen statüko ateşkesi. */
  barisTeklifi?: DarbeBarisTeklifi;
  /** Ateşkes ön talimatları (kişi → tercih). Yalnız yanıt yetkisi olanlar yazar; talimat yoksa teklif sahibini bekler. */
  talimat?: Record<string, AteskesTalimati>;
  garnizonSadakati: number;
  yatirilan: number;
  mod?: "acik" | "baskin";
  ilanAy?: number;
  cozumAy?: number;
  sonuc?: { tur: "bastirildi" | "pat" | "basarili" | "mogol"; saldiran: number; savunan: number; ay: number };
  izler: DarbeIzi[];
  /** Ganimet işi kapanınca hesap → akçe farkı (kazanan +, kaybeden −). Görünümde herkes yalnız kendi satırını görür. */
  paylar?: Record<string, number>;
}

/** Ganimet işinin bir tarafı: `bitti` yerleşim yanıtı işlendi demektir; `tutar` kesilen ya da ödenecek akçedir. */
export interface GanimetHedefi {
  kisi: string;
  hesap: string;
  tutar?: number;
  bitti?: true;
  /** Yerleşim kalıcı ret verdi: kaybedende kesilmedi, kazananda pay vali kasasına yazıldı. */
  ulasilamadi?: true;
}
/** Bir darbenin ganimet işi: önce bütün kaybedenler kesilir ("kes"), sonra toplam kazananlara bölünür ("dagit"). */
export interface GanimetIsi {
  darbeId: string;
  ay: number;
  asama: "kes" | "dagit";
  kaybedenler: GanimetHedefi[];
  kazananlar: GanimetHedefi[];
}

export type MogolBaglantisi = "harac" | "diren";
export type SultanBaglantisi = "bagimsiz" | "barisTalebi" | "sultanligaDondu";
export type DevletDestekcisi = Pick<DarbeDestegi, "kisi" | "hesap" | "ad" | "sg" | "dustu">;
export interface BagimsizDevlet {
  v: 1;
  ad: string;
  kurulusAy: number;
  beyKisi: string;
  beyHesap: string;
  beyAd: string;
  vergiOrani: number;
  divan: { kisi: string; hesap: string; ad: string; rol: "divan" }[];
  /**
   * Devleti kuranların kuruluştaki anlık listesi (divana çağrılabilenler). Darbe kaydından ayrı durur: yeni bir gizli
   * hazırlık `darbe`yi değiştirince beyin listesi oynamasın (eski kayıtta yok: destekcileriSabitle yazar).
   */
  destekci?: DevletDestekcisi[];
  mogol: MogolBaglantisi;
  sultan: SultanBaglantisi;
  sultanTalepAy?: number;
  sultanSonuc?: "kabul" | "ret";
  taninma: "taninmadi" | "talepEdildi" | "tanindi";
  taninmaTalepAy?: number;
  taninmaHedef?: string;
  taninmaIstekId?: string;
  taninmaSonuc?: "kabul" | "ret";
  taninmaCevap?: { kaynak: string; karar: "kabul" | "ret"; ay: number; ad: string; istekId: string };
  /** Başka beyliklerden gelen tanınma talepleri; istek kimliğiyle tekrar güvenli. */
  taninmaGelen?: Record<string, { istekId: string; ay: number; ad: string; yanitlandi: boolean }>;
  /** Başka beyliklerin tanınma taleplerine verilen yanıtlar. */
  taninmaYanits?: Record<string, { karar: "kabul" | "ret"; ay: number; ad: string; istekId: string }>;
  /** İttifaklar: kaynak onayı gelene kadar hedefte kabulBekliyor tutulur. */
  ittifaklar?: Record<string, { durum: "kabulBekliyor" | "aktif" | "ret" | "suresiDoldu" | "bozuldu"; baslangicAy: number; sonAy: number; ad: string; istekId: string }>;
  ittifakTalep?: { hedef: string; istekId: string; ay: number };
  ittifakGelen?: Record<string, { istekId: string; ay: number; ad: string; yanitlandi: boolean }>;
  ittifakYanits?: Record<string, { karar: "kabul" | "ret"; ay: number; ad: string; istekId: string }>;
  yeminler: Record<string, "bagli" | "tarafsiz">;
}

export type DiplomasiGiden =
  | { tur: "taninmaIstek"; hedef: string; istekId: string; ay: number; ad: string }
  | { tur: "taninmaYanit"; hedef: string; istekId: string; karar: "kabul" | "ret"; ay: number; ad: string }
  | { tur: "ittifakIstek"; hedef: string; istekId: string; ay: number; ad: string }
  | { tur: "ittifakYanit"; hedef: string; istekId: string; karar: "kabul" | "ret"; ay: number; ad: string }
  | { tur: "ittifakOnay"; hedef: string; istekId: string; ay: number; ad: string }
  | { tur: "ittifakBoz"; hedef: string; istekId: string; ay: number; ad: string };

export interface BolgeDurumu {
  v: 1;
  id: string;
  /** İşlenen son ay dönümü. */
  ay: number;
  g: { arz: number; moral: number; guvenlik: number };
  kasa: number;
  /** Akçe defteri toplamları: giren = kasa + cikan + gonderilen + yolda (değişmez). */
  giren: number;
  cikan: number;
  gonderilen: number;
  /** Sultanlığa yolda olan haraç (outbox; anahtar → tutar). */
  yolda: Record<string, number>;
  /** Bölgeler arası tanınma isteği/yanıtı outbox; alıcı teyit etmeden silinmez. */
  diplomasiGiden?: DiplomasiGiden[];
  /** Darbe ganimeti kuyruğu (BolgeDO → YerlesimDO; sırayla, iş bitmeden silinmez). Bkz. ganimet-kuyruk.ts. */
  ganimetGiden?: GanimetIsi[];
  /** Ardışık haraç gecikmesi (ay). */
  gecikme: number;
  sonGelir: number;
  koltuklar: Koltuk[];
  /** Tırmanış: hesap → tuttuğu makam türleri (liyakat dökümü). */
  gecmis: Record<string, string[]>;
  /** Penceredeki haksız azil ayları (Divan/Moğol geri aldı). */
  haksiz: number[];
  /** Bu ay Sultan adına geri alınan azil sayısı (rapora gider). */
  sultanHaksiz: number;
  aziller: AzilKaydi[];
  ozerklik?: Ozerklik;
  /** P5 darbe planı; gizli hazırlık izleri genel bölge görünümüne sızdırılmaz. */
  darbe?: DarbePlani;
  /** P6: darbe başarıya ulaşırsa kurulan, oyuncu bağlılığı gönüllü olan siyasi yapı. */
  devlet?: BagimsizDevlet;
  /** Son çekilen Sultanlık özeti (GET'ler Sultanlığa gitmez: sıcak global nesne yok). */
  sultanlik?: SultanlikOzeti;
  mesruiyet: Mesruiyet;
  /** Son rapor (yolda kalan haraç yeniden gönderilirken eşlik eder). */
  sonRapor?: BolgeRaporu;
  /** Son işlem kayıtları (tamamı sayfalarda). */
  kayit: KayitSatiri[];
  kn: number;
  /** Hesap → teslim edilmemiş makam haberleri (yoklama ya da Divan görünümü teslim eder; eski kayıtta yok). */
  bildirim?: Record<string, SiyasetBildirimi[]>;
}

export interface BolgeRaporu {
  ay: number;
  mesruiyet: number;
  kademe: MesruiyetKademesi;
  moral: number;
  haracBeklenen: number;
  haracOdenen: number;
  gecikme: number;
  ozerklik: boolean;
  /** Bu ay verilen özerklik (Moğol gerilim girdisi). */
  yeniOzerklik: boolean;
  /** Bu ay Divan/Moğol'un geri aldığı Sultan azilleri (Sultan meşruiyeti: adalet). */
  sultanHaksiz: number;
  vali: { ad: string; npc: boolean };
  temsilci: { ad: string; npc: boolean; kisi: string };
}

export interface SultanlikDurumu {
  v: 1;
  ay: number;
  sultan: Tutucu;
  divan: Tutucu[];
  hazine: number;
  giren: number;
  cikan: number;
  mogol: { tutum: number; gerilim: number; gecikme: number; nedenler: Neden[] };
  mesruiyet: Mesruiyet;
  raporlar: Record<string, BolgeRaporu>;
  /** Alınan haraç anahtarları (tekrar güvenliği) → ay. */
  harac: Record<string, number>;
  /** Divanın geri aldığı Sultan azilleri (ay). */
  haksiz: number[];
  kayit: KayitSatiri[];
  kn: number;
}

/** HesapDO → BolgeDO. */
export type BolgeIleti =
  | { islem: "gorunum"; bolge: string; hesapId: string; kimlik?: SiyasiKimlik; kayitSayfa?: number | null; simdi?: number }
  | { islem: "yaz"; bolge: string; hesapId: string; kimlik: SiyasiKimlik; govde: unknown }
  | { islem: "yoklama"; bolge: string; hesapId: string; kimlik?: SiyasiKimlik }
  /** SultanlikDO → BolgeDO: rapor göndermeyen (hiç kurulmamış ya da geride kalmış) bölgeyi uyandırır; geri çağrı yapmaz. */
  | { islem: "uyan"; bolge: string }
  /** Faz 6 kancası: oyuncu/mülk vergisi vali kasasına (anahtar ile tekrar güvenli; akçe çağıranda düşülmüş olmalı). */
  | { islem: "vergiYatir"; bolge: string; anahtar: string; tutar: number; yerlesim: string }
  /** Yalnız DO'lar arası iç iletiler; Worker'ın oyuncu API yönlendiricisinden sunulmaz. */
  | { islem: "taninmaIstekAl"; bolge: string; kaynak: string; istekId: string; ay: number; ad: string }
  | { islem: "taninmaYanitAl"; bolge: string; kaynak: string; istekId: string; karar: "kabul" | "ret"; ay: number; ad: string }
  | { islem: "ittifakIstekAl"; bolge: string; kaynak: string; istekId: string; ay: number; ad: string }
  | { islem: "ittifakYanitAl"; bolge: string; kaynak: string; istekId: string; karar: "kabul" | "ret"; ay: number; ad: string }
  | { islem: "ittifakOnayAl"; bolge: string; kaynak: string; istekId: string; ay: number; ad: string }
  | { islem: "ittifakBozAl"; bolge: string; kaynak: string; istekId: string; ay: number; ad: string };

/** BolgeDO → SultanlikDO. */
export type SultanlikIleti =
  | { islem: "rapor"; bolge: string; rapor: BolgeRaporu; harac: { anahtar: string; tutar: number } | null; temsilci?: Tutucu }
  | { islem: "ozet" };
