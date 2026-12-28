// Han masası (Faz 10) ortak biçimleri: WebSocket iletileri, masa görünümü, olay, iç iletiler.
// Masa para tutmaz: bu dosyadaki hiçbir biçimde akçe, kasa ya da fiyat alanı yoktur (GDD §13 "Masa DO").

import type { OyunGorunumu } from "./oyun/cati.ts";
import type { NpcMudavim } from "./npc-mudavim.ts";
import type { HataKodu, HesapYaptirimi } from "../tipler.ts";

/** Yerleşim türüne göre mekân: şehirde han, kasabada küçük han, köyde menzil (GDD §16 Yapı). */
export type HanTuru = "han" | "kucukHan" | "menzil";
/** Masa türleri (GDD §16). H9: masa başı "acik"/"ozel" arasında seçer (özel: yalnız davetli oturur); meclis/tüccar
 *  bu sürümde yalnız gösterimdir (kimse seçemez). */
export type MasaTuru = "acik" | "ozel" | "meclis" | "tuccar";

/**
 * Masa ayarı (kalıcı masa durumu). Hancı (mekân sahibi, Faz 13) masa açar/kapatır, kavgayı yasaklar.
 * `sesli`: Faz 16 sesli sohbet bu masada açık mı (varsayılan açık; sunucuda Realtime yapılandırılmamışsa yine kapalı).
 * Berkay: yaş sınırı yok, yaş kapısı alanı bilerek konmadı (spec §6.1).
 * Para, koltuk satışı, atılmazlık ya da gizli giriş alanı bilerek yoktur.
 */
export interface MasaAyari {
  tur: MasaTuru;
  acik: boolean;
  sesli: boolean;
  kavgaYasak: boolean;
  /** H2: masa başı kilitledi: yeni kimse oturamaz ve sıraya giremez; ayakta dinleme ve oturanlar sürer.
   *  Son oturan kalkınca ayar varsayılana döner. Eski kayıtta yok → false. */
  kilitli: boolean;
  /** H9 özel masanın davetlileri (hesap kimlikleri; masa başı yazar, masa boşalınca silinir). Eski kayıtta yok. */
  davet?: string[];
  /** Özel masa kuruldu, kuranı bekleniyor (kim, ne zamana kadar). Yalnız sunucuda; istemciye gitmez. */
  kur?: { h: string; z: number };
  /** Ücretli özel masa kaydı. İstemciye yalnız `OzelMasaGorunumu` gider. */
  oz?: OzelMasa;
  /** Hancı kilidi (src/han/hanci.ts): kilidi hanın masa yetkilisi koydu; masa başı açamaz, masa boşalınca da sürer.
   *  Yalnız true iken yazılır; hancı kilidi açınca silinir. */
  hk?: true;
}

/** Ücretli özel masa (28 Aralık): masanın sahibi, ödeme biçimi, gizlilik ve yer isteyenler. Masa boşalınca silinir. */
export interface OzelMasa {
  /** Kuruluş numarası (YerlesimDO `md.om` anahtarı). */
  no: string;
  /** Kuran hesap ve adı. */
  h: string;
  ad: string;
  /** Ödenen ücret; bölüşümde kişi payı, toplanan ve payını ödeyenler. */
  u: number;
  pay?: number;
  tp?: number;
  od?: string[];
  /** Perde çekili: dışarıya ad, yüz, sayı, oyun gönderilmez. */
  gizli?: true;
  /** Yer isteyenler ve geri çevrilenler (yeniden sormazlar). */
  ist?: { hesap: string; ad: string }[];
  rd?: string[];
}

/** Masadakilere giden özel masa bilgisi. `pay`: yeni oturacak kişinin payı (0: kalmadı). */
export interface OzelMasaGorunumu {
  sahip: string;
  sahipAd: string;
  pay: number;
  odeyen: string[];
  gizli: boolean;
  istek: { hesap: string; ad: string }[];
}

/** Salondaki özel masa sırası. Gizli odadan yalnız varlığı gider (masa numarası bile gitmez). */
export type OzelMasaSatiri =
  | { gizli: true }
  | { masa: number; sahipAd: string; kisiler: { hesap: string; ad: string; kisi?: string; cerceve?: string }[]; oturan: number; dolu: boolean; oyun?: string; pay: number };

/** H9: masa başının seçebildiği türler. */
export const MASA_BASI_TURLERI = ["acik", "ozel"] as const;
/** H2: masa başının WebSocket'ten değiştirebildiği ayar alanları. */
export const MASA_BASI_AYARLARI = ["kavgaYasak", "kilitli", "sesli"] as const;

/** İsim plakası: kimlik, görünen ad ve isteğe bağlı Debdebe çerçevesi (oyun mantığı okumaz). */
export interface Plaka {
  hesap: string;
  ad: string;
  cerceve?: string;
  /** H11 Debdebe: sohbet balonu ve oturduğu yerin masa süsü (kozmetik ürün kimliği; oyun mantığı okumaz). */
  balon?: string;
  masaSusu?: string;
  /** H4: bu yerleşimin hanının müdavimi (rozet; oyun mantığı okumaz, yalnız plakada görünür). */
  mudavim?: true;
  /** Ana mesleği ozan: salonda otururken saz çalabilir (yalnız ses ve ışık; güç vermez). */
  ozan?: true;
  /** Kişi kartı: oyuncunun bu yerleşimdeki karakter kimliği ("o123"; /v1/oyuncu/:id) ve namı (dört eksen toplamı,
   * 0–400). Yalnız herkese açık oyuncu sayfasındaki bilgiler; yoksa istemci "Profile git/Engelle"yi kapalı tutar. */
  kisi?: string;
  nam?: number;
  /** Hancı moderasyonu: bu hanın masa yetkilisi (tapu sahibi, vekil ya da `masa` yetkili çalışan; rozet). Bilet
   *  anındaki görüntüdür; işlem yetkisi her seferinde yerleşimden taze okunur. */
  hanci?: true;
}

export interface MasaGorunumu {
  no: number;
  /** Koltuk dizini (masada 6, salonda 9 yer); boş koltuk null. */
  koltuklar: (Plaka | null)[];
  /** Masa başı: en eski oturan (ayrılınca bir sonrakine geçer). Salonda baş köşede (0. yer) oturan. */
  masaBasi: string | null;
  /** Koltuk bekleme sırası (herkese görünür; para sırayı değiştirmez). */
  sira: Plaka[];
  /** Koltuksuz bağlı dinleyiciler (sıradakiler dahil). */
  ayakta: number;
  ayar: Omit<MasaAyari, "oz" | "kur">;
  /** Ücretli özel masaysa (sahibi, pay, gizlilik, yer isteyenler). */
  ozel?: OzelMasaGorunumu;
  /** Boş masada oturur görünen NPC müdavimler (src/han/npc-mudavim.ts; koltuk tutmaz, hedef olamaz). Yoksa alan yok. */
  npc?: NpcMudavim[];
}

/** Butonlu eylemler (GDD §16 "Konuşma oyun durumunu bağlamaz"); `kabul` sözleşme/ittifak teklifine onaydır. */
export const HAN_EYLEMLERI = ["yemin", "sozlesme", "ittifak", "ihbar", "meydanOku", "kabul"] as const;
export type HanEylemi = (typeof HAN_EYLEMLERI)[number];
/** Olay türleri: butonlu eylemler + masa başının çıkarması (sunucu yazar; istemci gönderemez). */
export type MasaOlayTuru = HanEylemi | "atma";
/** Karşı tarafın onayını bekleyen teklif türleri. */
export type TeklifTuru = "sozlesme" | "ittifak" | "meydanOku";

/**
 * Masa olayı: eylemin kendisi (kim, kime, neyi) ve o anda oturanların katılım listesi (yalnız kimlikler).
 * Sohbet içeriği burada yoktur. Oyun etkileri (nam, şeref, söylenti, dava) sonraki fazların kancasıdır.
 */
export interface MasaOlayi {
  no: number;
  masa: string;
  tur: MasaOlayTuru;
  kim: string;
  hedef?: string;
  /** `kabul`: onaylanan olayın numarası. */
  olay?: number;
  /** Söz/şart metni (yemin, sözleşme, ittifak): eylemin parçasıdır, sohbet değildir. */
  sart?: string;
  zaman: number;
  /** Olay anında koltukta oturanlar, koltuk sırasıyla. */
  katilim: string[];
  /** Sözleşme/ittifak/meydan okuma (H6): karşı tarafın onayı bekleniyor mu. */
  durum?: "teklif" | "kabul";
  /** Onaylandıysa onay olayının numarası. */
  kabulOlay?: number;
  /** `kabul`: onaylanan teklifin türü (yerleşimdeki etki için). */
  teklifTur?: TeklifTuru;
  /** `atma`: hancı yetkisiyle çıkarıldı (masa başının değil). */
  hanci?: true;
}

/** Worker → MasaDO yükseltme bileti (iç başlıkta taşınır; istemci bunu göremez ve yazamaz). */
export interface MasaBileti {
  masa: string;
  no: number;
  plaka: Plaka;
  yt: HesapYaptirimi;
  /** İki yönlü engel listesi (hesap kimlikleri; YerlesimDO'dan, bilet alınırken). Eski bilette yok. */
  eg?: string[];
  /** H3: hesabın oluşturulma anı (ms; HesapDO'dan). Yeni hesabın kısa ileti sınırı için. Eski bilette yok. */
  ho?: number;
}

/** İstemci → sunucu (WebSocket metin çerçevesi, JSON). */
export type IstemciIletisi =
  /** `pay`: düğmede yazan pay (bölüşülen masada rıza; fazlası çekilmez). */
  | { t: "otur"; koltuk?: number; pay?: number }
  /** Özel masanın sahibi: perdeyi çeker/açar, yer isteyeni yanıtlar. */
  | { t: "gizli"; acik: boolean }
  | { t: "yerYanit"; hedef: string; kabul: boolean }
  | { t: "kalk" }
  | { t: "yaz"; metin: string }
  | { t: "sustur"; hedef: string }
  | { t: "susturKaldir"; hedef: string }
  | { t: "at"; hedef: string }
  | { t: "oneAl"; hedef: string }
  | { t: "rapor"; hedef: string; neden: string; aciklama?: string; istekNo: string }
  // Faz 16 ses: konuşma göstergesi (yalnız yayındayken), masa başının ses kesmesi, söz isteme
  | { t: "konus"; acik: boolean }
  | { t: "sesKapat"; hedef: string }
  | { t: "sesAc"; hedef: string }
  | { t: "sozIste" }
  | { t: "sozGeri" }
  | { t: "sozVer"; hedef: string; kabul?: boolean }
  // H2: masa başı ayarı (en az bir alan)
  | { t: "ayar"; kavgaYasak?: boolean; kilitli?: boolean; sesli?: boolean; tur?: "acik" | "ozel" }
  // H9: masa başı özel masaya davet eder (ya da `kaldir: true` ile daveti geri alır)
  | { t: "davet"; hedef: string; kaldir?: boolean }
  // Salon: ozan saz çalar
  | { t: "saz" }
  // Masa oyunları (src/han/oyun/): oturan açar/katılır; kurucu başlatır; `n` görülen adım numarası (tekrar güvenliği).
  | { t: "oyunAc"; oyun: string }
  | { t: "oyunKatil" }
  | { t: "oyunAyril" }
  | { t: "oyunBaslat" }
  | { t: "hamle"; n: number; hamle: unknown }
  | { t: "oyunPas"; n: number }
  | { t: "oyunDagit" }
  | { t: "oyunKapat" };

/**
 * Masanın ses durumu (Faz 16). Yalnız kimlikler ve iz adları; ses verisi ve kayıt yoktur.
 * İz adı istemcinin `POST /ses/dinle` ile çekeceği yayını adlandırır; yayının Realtime oturum kimliği gizlidir.
 */
export interface SesDurumu {
  /** Sunucuda Realtime yapılandırılmış ve masa sesli. */
  acik: boolean;
  neden?: "yapilandirilmadi" | "masa_sessiz";
  /** Mikrofonu açık (yayında) olanlar, koltuk sırasıyla. */
  yayin: { hesap: string; iz: string }[];
  /** Şu an konuşanlar (yayındakilerin kendi bildirdiği ses etkinliği). */
  konusan: string[];
  /** Masa başının sesini kestikleri (bu masada yayın açamaz). */
  kapali: string[];
  /** Söz isteyen ayaktakiler, istek sırasıyla. */
  soz: Plaka[];
}

/** Sunucu → istemci. */
export type SunucuIletisi =
  | { t: "hosgeldin"; ben: Plaka; susturma: { bitis: number | null } | null; masa: MasaGorunumu; ses?: SesDurumu; /** Salonda: içerideki herkes (oturan ve dinleyen); sonrası `giren`/`cikan` ile sürer. */ kisiler?: Plaka[]; /** Salonda: özel masalar sırası; sonrası `ozelMasalar`. */ ozelMasalar?: OzelMasaSatiri[]; /** Masa oyunu (izleyene özel görünüm). */ oyun?: OyunGorunumu }
  /** Masa oyunu değişti (izleyene özel; null: oyun kalktı). src/han/oyun/. */
  | { t: "oyun"; oyun: OyunGorunumu | null }
  /** Salona biri geldi (`yeni`: duyurulacak giriş; kopup dönen değil) ya da ayrıldı. */
  | { t: "giren"; kisi: Plaka; yeni?: true }
  | { t: "cikan"; hesap: string }
  /** Ozan saz çaldı (ezgi 0..SAZ_EZGI_SAYISI-1). */
  | { t: "saz"; hesap: string; ad: string; ezgi: number; zaman: number }
  /** Salondakine: biri seni masasına çağırdı. */
  | { t: "masaDaveti"; kim: string; ad: string; masa: number; /** Otururken ödenecek pay (akçe); yoksa ücretsiz. */ pay?: number; /** Yer isteğin kabul edildi. */ kabul?: true }
  /** Salondaki özel masalar sırası (bütün liste). */
  | { t: "ozelMasalar"; liste: OzelMasaSatiri[] }
  | { t: "sesDurum"; ses: SesDurumu }
  | { t: "durum"; masa: MasaGorunumu }
  /** `koltuk` -1: salonda ayakta yazan. */
  | { t: "ileti"; hesap: string; ad: string; koltuk: number; metin: string; zaman: number; balon?: string }
  | { t: "olay"; olay: MasaOlayi }
  | { t: "anons"; anons: MasaAnonsu }
  | { t: "sessiz"; liste: string[] }
  | { t: "rapor"; sonuc: unknown }
  | { t: "hata"; hata: HataKodu; istek?: string; bitis?: number | null };

/** Soket eki (hibernation'da soketle birlikte saklanır, ≤2 KB). Sohbet metni hiçbir zaman buraya yazılmaz. */
export interface SoketEki {
  /** Masa DO adı. */
  m: string;
  no: number;
  h: string;
  a: string;
  /** Debdebe plaka çerçevesi (kozmetik ürün kimliği; oyun mantığı okumaz). */
  cf?: string;
  /** Müdavim rozeti (plaka; oyun mantığı okumaz). */
  md?: 1;
  /** Ozan işareti (salonda saz çalabilir) ve son saz anı. */
  sz?: number;
  oz?: 1;
  /** Kişi kartı: karakter kimliği ve nam (plaka; oyun mantığı okumaz). */
  ki?: string;
  nm?: number;
  /** H11 Debdebe sohbet balonu ve masa süsü (kozmetik; oyun mantığı okumaz). */
  bl?: string;
  su?: string;
  /** Hesabın oluşturulma anı (yeni hesap ileti sınırı). */
  ho?: number;
  /** Koltuk dizini ya da null (ayakta). */
  k: number | null;
  /** Oturma anı (masa başı için). */
  o: number | null;
  /** Sıraya giriş anı ya da null. */
  s: number | null;
  /** Yerel sessize alınanlar (yalnız bu bağlantı için). */
  sus: string[];
  /** İleti hızı ve genel komut hızı (pencere, sayı). */
  hz?: { pencere: number; sayi: number };
  kz?: { pencere: number; sayi: number };
  yt: HesapYaptirimi;
  /** 1 = devredildi ya da çıkarıldı: hesaba katılmaz, kapanışı yok sayılır. */
  x?: 1;
  /** Faz 16 ses: Realtime oturumu (o), yayın izi adı (i) ve mid'i (d), konuşuyor (k). Ses verisi yok. */
  ses?: { o: string; i?: string; d?: string; k?: 1 };
  /** Masa başı bu oyuncunun sesini kesti. */
  sm?: 1;
  /** Sesi hancı kesti (masa başı açamaz). */
  smh?: 1;
  /** Hancı rozeti (bilet anındaki han masa yetkisi; işlem yetkisi taze denetlenir). */
  hc?: 1;
  /** Söz isteği anı (ayakta dinleyen). */
  si?: number;
}

/** Ses uçları: POST /v1/han/masa/:no/ses/<alt>. */
export const SES_ALTLARI = ["oturum", "yayin", "dinle", "anlas", "kapat"] as const;
export type SesAlt = (typeof SES_ALTLARI)[number];

/** HesapDO → MasaDO iç iletileri. */
export type MasaIleti =
  | { islem: "ozet"; masa: string; no: number }
  | { islem: "eylem"; masa: string; hesap: string; girdi: EylemGirdisi }
  | { islem: "cikar"; masa: string; hesap: string }
  /** Hesap silindi: soket 4006 ile kapanır, masa önbelleklerinden (kanıt, engel) ve atma kaydından düşer. */
  | { islem: "hesapSilindi"; masa: string; hesap: string }
  | { islem: "yaptirim"; masa: string; hesap: string; durum: HesapYaptirimi }
  /** Güvenlik D1: hesap bütün oturumlarını kapattı; açık soket 4007 ile kapanır. */
  | { islem: "oturumKapandi"; masa: string; hesap: string }
  /** İkram öncesi: gönderen oturuyor mu, alan masada mı, engel var mı (ödeme bundan sonra yapılır). */
  | { islem: "ikramKontrol"; masa: string; hesap: string; hedef: string }
  /** Masaya anons: saklanmaz, katılım listesi yoktur. */
  | { islem: "anons"; masa: string; anons: MasaAnonsu }
  /** Salonda: takma kimliklerden içeride olanların hesapları (davet öncesi). */
  | { islem: "salonKisileri"; masa: string; hesap: string; hedefler: string[] }
  /** Boş masayı `hesap` ve davetlileri için tutar. */
  | { islem: "masaKur"; masa: string; hesap: string; davet: string[]; oz?: OzelMasa }
  /** Ücreti ödenemeyen kuruluş geri alınır (yalnız aynı kuruluş, henüz oturan yoksa). */
  | { islem: "masaBirak"; masa: string; hesap: string; kurNo: string }
  /** Açık özel masadan yer ister. */
  | { islem: "yerIste"; masa: string; hesap: string; ad: string }
  /** Masa → salon: özel masanın görünür özeti (null: kalktı). */
  | { islem: "ozelMasa"; masa: string; no: number; satir: OzelMasaSatiri | null; z: number }
  /** Masada oturan, salondakileri çağırır. */
  | { islem: "masayaCagir"; masa: string; hesap: string; davet: string[] }
  /** Salondakilere masa çağrısını iletir. */
  | { islem: "masaDaveti"; masa: string; hesap: string; no: number; hedefler: string[]; ad?: string; pay?: number; kabul?: true }
  /** Oyuncu masadayken engel listesi değişti (HesapDO bildirir; iki yönlü liste). */
  | { islem: "engel"; masa: string; hesap: string; liste: string[] }
  /** H7 ziyafet öncesi: veren oturuyor ve susturulmamış mı; oturanlar (hesap kimlikleri) döner. */
  | { islem: "ziyafetKontrol"; masa: string; hesap: string }
  /** Faz 16 ses: MasaDO yetki kapısıdır (oturuyor mu, susturuldu mu, sesi kesildi mi), Realtime'a vekildir. */
  | { islem: "ses"; masa: string; hesap: string; alt: SesAlt; govde: unknown };

/**
 * Masaya anons türleri (hediye ailesi). Bu fazda yalnız `ikram` (NPC hancı menüsünden akçeyle) çalışır;
 * `armagan` (envanterden) ve `debdebe` (Faz 15) aynı biçimi kullanacak. Anons saklanmaz, katılım listesi yazılmaz.
 */
export type AnonsTuru = "ikram" | "armagan" | "debdebe" | "ziyafet";
export interface MasaAnonsu {
  tur: AnonsTuru;
  kim: string;
  /** Alan kişi; `ziyafet` bütün masaya olduğundan hedefsizdir. */
  hedef?: string;
  /** İkram/armağan/Debdebe öğesinin kimliği (ör. "serbet"). */
  oge: string;
  zaman: number;
  /**
   * Gösterişli armağan (`debdebe`): büyüklük (1 masadaki an, 2 bütün masa, 3 bütün han, 4 tören), verildiği masa, not, iki
   * kişinin yerleşimdeki kimliği ve adı (başka masadakiler plakayı görmez) ve alanda süren süsler.
   */
  olcek?: 1 | 2 | 3 | 4;
  masa?: number;
  not?: string;
  veren?: { id: string; ad: string };
  alan?: { id: string; ad: string };
  sus?: Record<string, unknown>;
}

export interface EylemGirdisi {
  masa: number;
  tur: HanEylemi;
  hedef?: string;
  olay?: number;
  sart?: string;
  istekNo: string;
}

export interface MasaOzeti {
  no: number;
  /** H1: isteyenin dostu ya da hanesinden olup bu masada OTURAN kişi sayısı (kimlik gönderilmez). */
  tanidik: number;
  oturan: number;
  ayakta: number;
  sira: number;
  ayar: Omit<MasaAyari, "oz" | "kur">;
  /** İsteyen bu özel masaya davetli. */
  davetli?: true;
}

/** MasaDO → HesapDO iç özeti: oturan hesaplar yalnız tanıdık sayımı içindir, istemciye gönderilmez. */
export type MasaIcOzeti = Omit<MasaOzeti, "tanidik"> & { oturanlar: string[] };

/**
 * 4.9 Çoklu han: yerleşimdeki bir hanın kartı (GET /v1/han `hanlar`). `no` istemcinin `han` parametresidir (1 = bugünkü
 * han; sahipsizken NPC). `oda` NPC hanında null (sınırsız). `masa`: masa sayısı, açık masa ve oturan toplamı (HesapDO).
 */
export interface HanKarti {
  no: number;
  isletme: string;
  sahip: "npc" | "oyuncu";
  sahipKisi?: { id: string; ad: string };
  /** İşletme adı (oyuncu koyar; boşsa istemci tür adını gösterir). */
  ad: string;
  seviye: number;
  /** Fiyat çarpanı (%): menü, ziyafet ve oda fiyatı. NPC hanında 100. */
  fc: number;
  /** Oyuncu hanı kapısı kapalıysa ya da yansı gelmediyse false (ödeme `han_kapali`). */
  acik: boolean;
  oda: { dolu: number; kapasite: number } | null;
  /** İsteyenin bu handaki müdavim rozeti (yoksa null). */
  mudavim: string | null;
  masa?: { sayi: number; acik: number; oturan: number; salon?: number };
  /** İsteyen bu handa özel masa kursa ödeyeceği (kendi hanında 0). Yerleşim yanıt vermezse yok. */
  ucret?: number;
  /** Tezgâh modeli: son ay dönümündeki yolcu payı dökümü (yalnız hanın sahibi ve oyuncu çalışanı görür). */
  yolcu?: YolcuKarti;
}

export interface YolcuKarti {
  ay: number;
  payYuzde: number;
  tutar: number;
  tavan: number;
  carpan: { F: number; K: number; R: number; H: number };
}

export interface HanOzeti {
  yerlesim: { id: string; ad: string };
  /** `no`: seçili han (4.9; eski istemci yok sayar). */
  han: { tur: HanTuru; ad: string; no: number; isletme: string };
  koltuk: number;
  /** Hanın salonu (bağlanma numarası, yer sayıları, içeridekiler). */
  salon: { no: number; koltuk: number; dinleyici: number; kisi: number };
  masalar: MasaOzeti[];
  /** İkram menüsü (fiyat akçe; ödeme YerlesimDO'da). Oyuncu hanında fiyat çarpanla değişir (`hanlar[].fc`). */
  menu: { id: string; fiyat: number }[];
  /** 4.9: yerleşimin açık hanları (keşif sırasıyla değil, numara sırasıyla). Yerleşim yanıt vermezse yalnız seçili han. */
  hanlar: HanKarti[];
}
