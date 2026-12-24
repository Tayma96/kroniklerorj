// Faz 3a oyuncular arası protokol (ayrı dosya: han/hanedan istemcisiyle birleşme kolay olsun diye).
// online-server/src/yerlesim/{toplum,teklif,iliski,engel,duzen,soylenti,teveccuh,npc-teklif}.ts ve motor.ts
// (oyuncu, gelen, dostluk, teklif, teklifCevap, husumet, engelle, duzen, duzenOku, yalanla, vitrin) yanıtlarının
// birebir biçimi. İstemci sonuç hesaplamaz: yalnız niyet gönderir, sunucunun gördüğü sınırları ön izlemede gösterir.
// Bu dosya protokol.ts'den yalnız TİP alır (çalışma anında döngü yok; protokol.ts buradan hata kodlarını alır).
import type { Cinsiyet, Dil, Kademe, KisiAdi, MalId, MeslekId } from "./protokol";
import { meslekiGecmisMi, type MeslekiGecmis } from "./beceri-agaci/beceri-veri";

/** Faz 3a hata kodları (tipler.ts HATA_DURUMU) ve /v1/sikayet kodları. */
export const TOPLUM_HATALARI = [
  "teklif_gecersiz", "teklif_yok", "teklif_kapandi", "teklif_siniri", "taraf_degil", "kendine", "engelli", "tavan_doldu",
  "hediye_dongu", "aralik_dolu", "istek_yok", "soylenti_yok", "duzen_gecersiz", "oncelik_bekle",
  "kendini_sikayet", "sikayet_gecersiz", "sikayet_siniri", "kuyruk_dolu", "susturuldu",
  // E5–E7 topluluk (meşrep, hami, ortak dert, şenlik, zaviye) ve oyuncu arabuluculuğu; metinler "onl.hata.<kod>".
  "mesrep_gecersiz", "mesrep_erken", "mesrep_kilitli", "hami_gecersiz", "hami_uygun_degil", "hami_var", "hami_dolu", "bag_yok", "dert_yok", "dert_kapandi", "katki_gecersiz", "katki_siniri", "senlik_yok", "zaviye_gecersiz", "zaviye_yok", "zaviye_var", "zaviye_dolu", "zaviye_kuruluyor", "kidem_yetersiz", "aday_uygun_degil", "arabulucu_tarafsiz_degil",
  "hayrat_tamam", "hayrat_dolu", "sofra_erken", "aktarim_siniri",
] as const;
export type ToplumHataKodu = (typeof TOPLUM_HATALARI)[number];

export const OYUNCU_TEKLIF_TURLERI = ["cirak", "ortak", "borc", "hediye", "gorucu", "is"] as const;
export const IKI_TARAF_ISLERI = ["arabuluculuk", "muhafiz", "mektup"] as const;
export type IkiTarafIsi = (typeof IKI_TARAF_ISLERI)[number];
export const NPC_TEKLIF_TURLERI = ["npcIs", "npcBorc", "npcDunur"] as const;
export type OyuncuTeklifTuru = (typeof OYUNCU_TEKLIF_TURLERI)[number];
export type NpcTeklifTuru = (typeof NPC_TEKLIF_TURLERI)[number];
export type TeklifTuru = OyuncuTeklifTuru | NpcTeklifTuru;
export const TEKLIF_TURLERI: readonly TeklifTuru[] = [...OYUNCU_TEKLIF_TURLERI, ...NPC_TEKLIF_TURLERI];
export type TeklifDurumu = "acik" | "surer" | "bitti" | "ret" | "dustu" | "geri" | "iptal";
export type VarsayilanSonuc = "kabul" | "ret" | "dustu";
export type TeklifCevabi = "kabul" | "ret" | "geri" | "bitir" | "ode" | "teslim";
export type BagDurumu = "dost" | "istekGonderildi" | "istekGeldi" | null;
export type GelenCevap = "bekle" | "kabul" | "ret";
export const GELEN_CEVAPLARI: readonly GelenCevap[] = ["bekle", "kabul", "ret"];

/** [PARAMETRE] sunucu teklif.ts / iliski.ts / duzen.ts sınırları (form ön izlemesi için; karar sunucudadır). */
export const TOPLUM_SINIR = {
  /** Uzlaşmada iki ödemenin farkı en çok (sunucu AKTARIM_SERBEST: kişi çifti başına aylık karşılıksız akçe). */
  uzlasmaFarki: 60,
  teklifYasi: 13, gorucuYasi: 18, teklifSureAy: 2, npcTeklifSureAy: 3,
  ortakPay: 25, ortakSure: 12, borcEnCok: 50, borcFaiz: 20, borcVade: 12, borcToplam: 60,
  hediyeEnCok: 40, hediyeAylik: 60, hediyeTakat: 1, yalanlamaTakat: 1, vitrinEnCok: 6, duzenBorcEnCok: 20,
  npcIsTakat: 2, isEnCok: 20,
} as const;

/** teklifGorunumu.sartlar (uzun adlar). */
export interface TeklifSartlari {
  meslek?: MeslekId;
  usta?: string;
  tutar?: number;
  faiz?: number;
  vade?: number;
  senetli?: boolean;
  yon?: "ver" | "iste";
  pay?: number;
  sure?: number;
  mal?: MalId;
  adet?: number;
  yapan?: KisiAdi;
  aday?: KisiAdi;
  is?: IkiTarafIsi;
  arabuluculukNpc?: KisiAdi;
  arabuluculukBedel?: "ozur" | "tazminat" | "helallik" | "ortakIs";
  arabuluculukMiktar?: number;
  hedef?: KisiAdi;
  mesaj?: string;
}
export interface TeklifGorunumu {
  id: string;
  tur: TeklifTuru;
  kaynak: "npc" | "oyuncu";
  yon: "gelen" | "giden";
  gonderen: KisiAdi;
  alici: KisiAdi;
  sartlar: TeklifSartlari;
  emanet: number;
  acilisAyi: number;
  sonAy: number;
  varsayilan: VarsayilanSonuc;
  durum: TeklifDurumu;
  kabulAyi?: number;
  kapanisAyi?: number;
  neden?: string;
  borclu?: string;
  alacakli?: string;
  kalan?: number | null;
  vadeAyi?: number | null;
  /** Senet ödeme dökümü: [ödeme ayı, tahsil edilen akçe]. */
  odemeler?: [number, number][];
  bitisAyi?: number;
}

export interface OyuncuMeslegi { ana: MeslekId | null; anaKademe: Kademe | null; yan: MeslekId | null; yanKademe: Kademe | null }
/** Mesleki geçmiş satırı: her meslekte kademe ve öğrenilmiş düğümler (beceri ağacı v2). */
export type OyuncuMeslekSatiri = MeslekiGecmis["meslekler"][number];
export interface TeveccuhEtkisi { k: string; p: { deger: number } }
export interface TeveccuhGorunumu { kademe: number; puan: number; sonrakiEsik: number | null; verenSayisi: number; etkiler: TeveccuhEtkisi[] }
export interface VitrinArmagani { id: string; kimden: KisiAdi; ay: number; akce?: number; mal?: MalId; adet?: number; yapan: KisiAdi | null; /** Debdebe armağanı: ürün, verildiği an, not ve teşekkür. */ urun?: string; an?: number; not?: string; tesekkur?: boolean }
/** Oyuncu profilindeki eylem: dostluk (iste|kabul|bekliyor|bitir), teklif.<tür>, husumet (ilan|kaldir), engelle (engelle|kaldir), sikayet. */
export interface OyuncuEylemi { tur: string; islem?: string; acik: boolean; engel?: string; kalanAy?: number }
/** Dost satırı: `durum` ölmüş ("oldu") ya da yerleşimden ayrılmış ("gitti") dostta bulunur; bağ yine de silinebilir (dostluk "bitir"). */
export type DostKisi = AyliKisi & { durum?: "oldu" | "gitti" };
export interface ProfilHusumeti { id: string; ad: string; yon: "ilanEtti" | "hedef"; ay: number }

/** GET /v1/oyuncu/:id (kendin için ben: true, eylemler boş). */
export interface OyuncuProfili {
  id: string;
  ad: string;
  oyuncu: true;
  ben: boolean;
  cinsiyet: Cinsiyet;
  yas: number;
  meslek: OyuncuMeslegi;
  /** Mesleki geçmiş (sunucu beceri.ts mesleki): meslek başına kademe ve öğrenilmiş düğümler, toplam beceri, unvanlar. */
  mesleki: MeslekiGecmis;
  hane: { id: number; reis: KisiAdi | null };
  nam: Record<string, number>;
  mekan: string | null;
  bag: BagDurumu;
  husumet: { benIlanEttim: boolean; oIlanEtti: boolean };
  husumetler: ProfilHusumeti[];
  dostSayisi: number;
  ortakTanidiklar: KisiAdi[];
  engelledim: boolean;
  teveccuh: TeveccuhGorunumu;
  vitrin: VitrinArmagani[];
  eylemler: OyuncuEylemi[];
  /** Ortaklık önceden bildirilir (yalnız başkasının profilinde): olur mu, neden olmaz (hata kodu), senin mesleğine uyan meslekler. */
  ortaklik?: { uygun: boolean; neden: string | null; meslekler: string[] };
  /** Künye numarası (8 hane; sunucu sayı gönderir, eski sunucu hiç göndermez): varsa künyeye doğrudan geçilir. */
  numara?: number | string;
}

export interface SoylentiGorunumu {
  id: string;
  tur: string;
  hedef: { id: string; ad: string | null } | null;
  ay: number;
  bilen: number;
  guven: number;
  etki: number;
  yalanlandi: boolean;
  yayiliyor: boolean;
}
export type AyliKisi = KisiAdi & { ay: number };
/** GET /v1/sakinler?imlec=: aynı yerleşimin oyuncuları (sayfalı; engelliler ve ölenler gelmez). */
export interface SakinSatiri { id: string; ad: string; meslek: string | null }
export interface SakinlerYaniti { sakinler: SakinSatiri[]; imlec: string | null }

/** GET /v1/gelen */
export interface OyuncuArabuluculukGorunumu {
  id: string; durum: string; rol: "sikayetci" | "karsi" | "arabulucu";
  sikayetci: KisiAdi; karsi: KisiAdi; arabulucu: KisiAdi;
  riza: { s?: number; k?: number; ar?: number };
  uzlasma?: { s: number; k: number; not?: string };
  surum: number; imza: { s?: number; k?: number };
  acilisAyi: number; sonCevapAyi: number; sonAy?: number; kapanisAyi?: number;
  husumetCozuldu?: boolean;
}
export interface GelenYaniti {
  ay: number;
  gelen: TeklifGorunumu[];
  giden: TeklifGorunumu[];
  suren: TeklifGorunumu[];
  kapanan: TeklifGorunumu[];
  arabuluculuk?: OyuncuArabuluculukGorunumu[];
  dostluk: { gelen: AyliKisi[]; giden: AyliKisi[]; dostlar: DostKisi[] };
  husumetler: (AyliKisi & { yon: "ilanEttim" | "ilanEdildi" })[];
  soylentiler: SoylentiGorunumu[];
  engellenenler: KisiAdi[];
  /** Kanca partisi 2 `husumetListesi` (ihtiyar heyeti): kasabadaki açık husumetler (yalnız hakkı olana). */
  husumetListesi?: HusumetSatiri[];
  /** Arka Sokak: cevabını bekleyen ortaklık davetleri (yoksa sunucu göndermez). */
  ortaklik?: { id: string; kisi: KisiAdi; ay: number }[];
}
export interface HusumetSatiri { ilanEden: KisiAdi; hedef: KisiAdi; ay: number; arabulucu: KisiAdi | null }
export interface DuzenGorunumu {
  gelen: Record<TeklifTuru, GelenCevap>;
  borcCevap: GelenCevap;
  borcEnCok: number;
  sinir: { borcEnCok: number; kendiligindenKabulYok: TeklifTuru[]; cevaplar: GelenCevap[] };
}

// ---------------------------------------------------------------- istekler
export type DostlukIslemi = "iste" | "kabul" | "ret" | "bitir";
export interface DostlukIstegi { hedef: string; islem: DostlukIslemi; istekNo: string }
export interface HusumetIstegi { hedef: string; islem: "ilan" | "kaldir"; istekNo: string }
export interface EngelIstegi { hedef: string; islem: "engelle" | "kaldir"; istekNo: string }
/** POST /v1/teklif: türe göre şartlar (sunucu sartlarCoz). */
export interface TeklifSartGirdisi {
  meslek?: MeslekId;
  ustaBen?: boolean;
  pay?: number;
  sure?: number;
  yon?: "ver" | "iste";
  tutar?: number;
  vade?: number;
  faiz?: number;
  senetli?: boolean;
  mal?: MalId;
  adet?: number;
  is?: IkiTarafIsi;
  arabuluculukNpc?: string;
  arabuluculukBedel?: "ozur" | "tazminat" | "helallik" | "ortakIs";
  arabuluculukMiktar?: number;
  mektupHedef?: string;
  mektupMetni?: string;
}
export interface TeklifIstegi extends TeklifSartGirdisi { tur: OyuncuTeklifTuru; hedef: string; istekNo: string; dil?: Dil }
export interface TeklifCevapIstegi { teklif: string; cevap: TeklifCevabi; tutar?: number; istekNo: string; dil?: Dil }
export interface DuzenIstegi { gelen?: Partial<Record<TeklifTuru, GelenCevap>>; borcCevap?: GelenCevap; borcEnCok?: number; istekNo: string }
export const SIKAYET_NEDENLERI = ["kufur", "taciz", "uygunsuzAd", "hile", "dolandiricilik", "spam", "cocukGuvenligi", "diger"] as const;
export type SikayetNedeni = (typeof SIKAYET_NEDENLERI)[number];
export interface SikayetIstegi { hedef: string; neden: SikayetNedeni; aciklama?: string; istekNo: string }
export interface SikayetYaniti { id: number; durum: string; kalan?: number; birlesti?: boolean }

// ---------------------------------------------------------------- biçim denetimleri
type Nesne = Record<string, unknown>;
const nesne = (v: unknown): v is Nesne => typeof v === "object" && v !== null && !Array.isArray(v);
const metin = (v: unknown): v is string => typeof v === "string";
const sayi = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const dizi = (v: unknown): v is unknown[] => Array.isArray(v);
const mantik = (v: unknown): v is boolean => typeof v === "boolean";
const kisiMi = (v: unknown): v is KisiAdi & Nesne => nesne(v) && metin(v.id) && metin(v.ad);
const bagMi = (v: unknown): v is BagDurumu => v === null || v === "dost" || v === "istekGonderildi" || v === "istekGeldi";

export function teklifMi(v: unknown): v is TeklifGorunumu {
  return nesne(v) && metin(v.id) && metin(v.tur) && (v.yon === "gelen" || v.yon === "giden") && kisiMi(v.gonderen) && kisiMi(v.alici)
    && nesne(v.sartlar) && sayi(v.emanet) && sayi(v.acilisAyi) && sayi(v.sonAy) && metin(v.varsayilan) && metin(v.durum);
}
const teveccuhMi = (v: unknown): v is TeveccuhGorunumu =>
  nesne(v) && sayi(v.kademe) && sayi(v.puan) && (v.sonrakiEsik === null || sayi(v.sonrakiEsik)) && sayi(v.verenSayisi)
  && dizi(v.etkiler) && v.etkiler.every((e) => nesne(e) && metin(e.k) && nesne(e.p));
const vitrinMi = (v: unknown): v is VitrinArmagani[] =>
  dizi(v) && v.every((a) => nesne(a) && metin(a.id) && nesne(a.kimden) && typeof a.kimden.id === "string" && metin(a.kimden.ad) && sayi(a.ay) && (a.yapan === null || kisiMi(a.yapan)));

export function oyuncuProfiliMi(v: unknown): v is OyuncuProfili {
  if (!kisiMi(v) || v.oyuncu !== true) return false;
  const p: Nesne = v;
  const m = p.meslek, h = p.hane, hu = p.husumet;
  return mantik(p.ben) && (p.cinsiyet === "erkek" || p.cinsiyet === "kadın") && sayi(p.yas)
    && nesne(m) && meslekiGecmisMi(p.mesleki)
    && nesne(h) && nesne(p.nam) && bagMi(p.bag) && nesne(hu) && mantik(hu.benIlanEttim) && mantik(hu.oIlanEtti)
    && dizi(p.husumetler) && sayi(p.dostSayisi) && dizi(p.ortakTanidiklar) && p.ortakTanidiklar.every(kisiMi) && mantik(p.engelledim)
    && teveccuhMi(p.teveccuh) && vitrinMi(p.vitrin) && dizi(p.eylemler) && p.eylemler.every((e) => nesne(e) && metin(e.tur) && mantik(e.acik));
}
const ayliListe = (v: unknown) => dizi(v) && v.every((x) => kisiMi(x) && sayi(x.ay));
const teklifListesi = (v: unknown) => dizi(v) && v.every(teklifMi);
export const sakinlerMi = (v: unknown): v is SakinlerYaniti => nesne(v) && dizi(v.sakinler) && v.sakinler.every((x) => kisiMi(x) && ((x as { meslek?: unknown }).meslek === null || metin((x as { meslek?: unknown }).meslek)))
  && (v.imlec === null || metin(v.imlec));
export function gelenMi(v: unknown): v is GelenYaniti {
  if (!nesne(v) || !sayi(v.ay)) return false;
  const d = v.dostluk;
  const arabuluculuk = dizi(v.arabuluculuk) && v.arabuluculuk.every((x) => nesne(x) && metin(x.id) && metin(x.durum)
    && (x.rol === "sikayetci" || x.rol === "karsi" || x.rol === "arabulucu") && kisiMi(x.sikayetci) && kisiMi(x.karsi) && kisiMi(x.arabulucu)
    && nesne(x.riza) && sayi(x.surum) && nesne(x.imza) && sayi(x.acilisAyi) && sayi(x.sonCevapAyi) && (x.sonAy === undefined || sayi(x.sonAy))
    && (x.uzlasma === undefined || (nesne(x.uzlasma) && sayi(x.uzlasma.s) && sayi(x.uzlasma.k))));
  return teklifListesi(v.gelen) && teklifListesi(v.giden) && teklifListesi(v.suren) && teklifListesi(v.kapanan) && (v.arabuluculuk === undefined || arabuluculuk)
    && nesne(d) && ayliListe(d.gelen) && ayliListe(d.giden) && ayliListe(d.dostlar) && ayliListe(v.husumetler)
    && dizi(v.soylentiler) && v.soylentiler.every((s) => nesne(s) && metin(s.id) && metin(s.tur) && sayi(s.bilen) && mantik(s.yalanlandi))
    && dizi(v.engellenenler) && v.engellenenler.every(kisiMi)
    && (v.ortaklik === undefined || (dizi(v.ortaklik) && v.ortaklik.every((x) => nesne(x) && kisiMi(x.kisi) && sayi(x.ay))));
}
export const dostlukYanitiMi = (v: unknown): v is { hedef: string; bag: BagDurumu } => nesne(v) && metin(v.hedef) && bagMi(v.bag);
export const husumetYanitiMi = (v: unknown): v is { hedef: string; husumet: boolean } => nesne(v) && metin(v.hedef) && mantik(v.husumet);
export const teklifYanitiMi = (v: unknown): v is { teklif: TeklifGorunumu } => nesne(v) && teklifMi(v.teklif);
export const engelYanitiMi = (v: unknown): v is { engellenenler: KisiAdi[] } => nesne(v) && dizi(v.engellenenler) && v.engellenenler.every(kisiMi);
export const duzenYanitiMi = (v: unknown): v is { duzen: DuzenGorunumu } =>
  nesne(v) && nesne(v.duzen) && nesne(v.duzen.gelen) && metin(v.duzen.borcCevap) && sayi(v.duzen.borcEnCok) && nesne(v.duzen.sinir);
export const yalanlaYanitiMi = (v: unknown): v is { soylentiler: SoylentiGorunumu[] } => nesne(v) && dizi(v.soylentiler);
export const vitrinYanitiMi = (v: unknown): v is { vitrin: VitrinArmagani[] } => nesne(v) && vitrinMi(v.vitrin);
export const sikayetYanitiMi = (v: unknown): v is SikayetYaniti => nesne(v) && sayi(v.id) && metin(v.durum);

/** Oyuncu kimliği "o<sayı>" mı (NPC "n<sayı>"). */
export const oyuncuKimligiMi = (id: string | null | undefined): id is string => !!id && /^o[1-9][0-9]{0,8}$/.test(id);
/** Kişi satırının gideceği sayfa: oyuncu profili ya da NPC kişi ekranı. */
export const kisiYolu = (id: string) => (oyuncuKimligiMi(id) ? `/online/oyuncu/${id}` : `/online/kisi/${id}`);


// E5–E7 topluluk panosu: meşrep, ortak dert, şenlik, hami, müdavim ve zaviye.
export interface ToplulukDert {
  id: string; tur: string; durum: string; acilis: number; bitis: number; esik: number; puan: number; halk: number;
  defter: { id: string; ad: string; katkilar: string[] }[];
  benim?: { sayi: number; kalan: number; puan: number };
  /** Katkı türü → bu dertteki puan çarpanı (sunucu ortak-dert.ts dertGorunumu). */
  carpanlar?: Record<string, number>;
  /** Kanca partisi 2: hancı çağrısıyla gelen halk puanı ve eşik dökümü (önderlik/buyruk indirimi, hazırlık penceresi). */
  halkCagri?: number;
  esikDokum?: { ham: number; kalemler: { kanca: string; d: number; kisiAd: string }[] };
}
/** POST /v1/ortak-dert yanıtı (eklemeli alanlar dahil): katkı dökümü, buyruk ve kıtlık bağışı. */
export interface OrtakDertYaniti {
  dert?: ToplulukDert; katki?: { tur: string; puan: number; dokum?: { toplam: number; kalemler: { k: string; d: number; p?: Record<string, string | number> }[] } };
  odul?: unknown; basardi?: boolean; buyruk?: { hak: string; esik: number }; bagis?: { arz: number };
}
/** Kanca partisi 2: hazine defteri (defter tutucu yaşarken son 12 ay) ve koru (son dikim, sonraki açılış). */
export interface HazineDefteri { satirlar: { ay: number; bakiye: number; fark: number | null; tutanAd: string }[] }
export interface KoruGorunumu { sonDikim: number | null; sonraki: number | null; kurallar: { aralikAy: number; takat: number; odun: number; is?: string; pay?: { sertOdun: number } } }
export interface ToplulukSenlik {
  id: string; tur: string; durum: "ilan" | "acik"; acilis: number; bitis: number;
  levha: { id: string; ad: string; katkilar: string[] }[]; benim: { sayi: number; kalan: number };
  /** Kanca partisi 2: nakkaş süsledi mi (kapanışta moral eki). */
  susleme?: boolean;
}
export interface HamiBagGorunumu { hami: KisiAdi & { meslek: string | null }; cirak: KisiAdi & { meslek: string | null }; gonderen: string; rolum: "hami" | "cirak" | null; durum: string; acilis: number; asamalar: { asama: string; durum: string; nam: number }[] }
export interface HamiIstegi { islem: "teklif" | "iste" | "kabul" | "ret" | "birak"; hedef: string; istekNo: string }
export interface ZaviyeUyeGorunumu { id: string; ad: string; meslek: string | null; katilis: number; rol: string; oy?: number }
export interface ZaviyeGorunumu {
  id: string; ad: string; arma: { sekil: string; renk: string }; durum: "kuruluyor" | "acik";
  kurulus: number; uyeSayisi: number; sinir: { enAz: number; enCok: number };
  ahiBasi: { id: string; ad: string } | null; yonetici: { id: string; ad: string; vekil: boolean } | null;
  uyeler: ZaviyeUyeGorunumu[]; kasa?: number;
  /** `kimAd`/`alanAd`: kişinin adı; kaydı artık bulunmayan için null (eski yanıtta yok). */
  kasaDefteri?: { ay: number; kim: string; kimAd?: string | null; alan: string | null; alanAd?: string | null; tutar: number }[];
  davetler?: { id: string; ad: string; ay: number }[]; oyum?: string | null; oyEsigi?: number;
  ustaCirak?: { usta: string; cirak: string; meslek: string | null }[]; rolum?: "yonetici" | "uye";
}
export interface ZaviyeIstegi {
  islem: "kur" | "davet" | "katil" | "reddet" | "ayril" | "cikar" | "yatir" | "ver" | "arma" | "oy";
  istekNo: string; hedef?: string; zaviye?: string; ad?: string; tutar?: number; sekil?: string; renk?: string;
}
export const HAYRAT_TURLERI = ["cesme", "imaret", "fener"] as const;
export type HayratTuru = (typeof HAYRAT_TURLERI)[number];
/** GET /v1/topluluk `hayrat` (sunucu hayrat.ts hayratGorunumu); `acilisAy` ve `ay` oyun ayıdır. */
export interface HayratGorunumu {
  turler: { tur: HayratTuru; gosterge: "arz" | "moral" | "asayis"; kademe: number; enCok: number; bedel: number | null }[];
  kitabeler: { ad: string; tur: HayratTuru; kademe: number; ay: number }[];
  sofra: { bedel: number; acilisAy: number; son: { ad: string; ay: number } | null };
  kurallar: { yas: number; denge: number; nam: number; gonul: number; sofraMoral: number; sofraGonul: number; sofraNam: number; sofraAralik: number };
}
export type HayratIstegi = { islem: "yaptir"; tur: HayratTuru; istekNo: string } | { islem: "sofra"; istekNo: string };
/** Sunucu ortak-dert.ts ORTAK_DERT_KURALLARI ve senlik.ts senlikGorunumu `kurallar` alanından kullanılanlar. */
export interface OrtakDertKurallari { takat?: number; adetEnCok?: number; kamuYuzde?: number; emek?: { taban: number; kademe: number; elEmegi: number }; mallar?: Partial<Record<string, string[]>>; [k: string]: unknown }
export interface SenlikKurallari { adetEnCok?: number; hayir?: { enAz: number; enCok: number }; takat?: number; odul?: { gonul: number; nam: number }; suslemeMoral?: number; susMallari?: string[]; [k: string]: unknown }
export interface ToplulukDurumu {
  mesrep: { secildi: boolean; secimAcik: boolean; kapali?: string; eksenler: { eksen: string; secili: string; uclar: { uc: string; etkiler: { k: string; tur: string; p: Record<string, number> }[] }[] }[] };
  hami: { hamiOlabilir: boolean; yeniGelen: boolean; suren: HamiBagGorunumu[]; gelen: HamiBagGorunumu[]; giden: HamiBagGorunumu[]; biten: HamiBagGorunumu[]; buAyHamiNami: number };
  ortakDert: { acik: ToplulukDert[]; son: ToplulukDert[]; uygunKatkilarim: string[]; kurallar: OrtakDertKurallari };
  senlik: { simdiki: ToplulukSenlik | null; sonKapanan: unknown; kurallar: SenlikKurallari };
  mudavim: { rozet: string | null; ziyaret: number; sonraki: { rozet: string; gereken: number } | null; indirim?: { deger: number; tavan: number } };
  zaviye: { benim: ZaviyeGorunumu | null; davetler: { id: string; ad: string; uyeSayisi: number }[]; kasabada: { id: string; ad: string; arma: { sekil: string; renk: string }; uyeSayisi: number; durum: string; ahiBasi: string | null }[]; ahiSarti: { teveccuhKademe: number; benimKademem: number; adayim: boolean };
    kurallar?: { uye: { enAz: number; enCok: number }; yas: number; kurulusBedeli: number; davetSure: number; yatirEnCok: number; verAylik: number; verKidem: number } };
  gostergeler: { arz: number; moral: number; asayis: number; denge: number; taban: number; tavan: number; dengeler?: { arz: number; moral: number; asayis: number } };
  /** Hayrat ve meydan sofrası (eski sunucuda yok). */
  hayrat?: HayratGorunumu;
  hazineDefteri?: HazineDefteri;
  koru?: KoruGorunumu;
}
export interface MesrepIstegi { el: "comert" | "hesapli" | "orta"; cesaret: "temkinli" | "gozupek" | "orta"; gurur: "mutevazi" | "gururlu" | "orta"; istekNo: string }
export interface OrtakDertIstegi { dert: string; katki: string; mal?: MalId; adet?: number; istekNo: string }
export interface SenlikIstegi { katki: "yemek" | "sus" | "hayir"; mal?: MalId; adet?: number; tutar?: number; istekNo: string }
const genelYanitiMi = (v: unknown): v is Record<string, unknown> => nesne(v);
function zaviyeGorunumuMi(v: unknown): v is ZaviyeGorunumu {
  if (!nesne(v) || !metin(v.id) || !metin(v.ad) || !nesne(v.arma) || !metin(v.arma.sekil) || !metin(v.arma.renk)
    || !metin(v.durum) || !sayi(v.kurulus) || !sayi(v.uyeSayisi) || !nesne(v.sinir) || !sayi(v.sinir.enAz) || !sayi(v.sinir.enCok)
    || !(v.ahiBasi === null || (nesne(v.ahiBasi) && metin(v.ahiBasi.id) && metin(v.ahiBasi.ad)))
    || !(v.yonetici === null || (nesne(v.yonetici) && metin(v.yonetici.id) && metin(v.yonetici.ad) && mantik(v.yonetici.vekil)))
    || !dizi(v.uyeler) || !v.uyeler.every((u) => nesne(u) && metin(u.id) && metin(u.ad) && (u.meslek === null || metin(u.meslek)) && sayi(u.katilis) && metin(u.rol))) return false;
  if (v.kasa !== undefined && !sayi(v.kasa)) return false;
  if (v.kasaDefteri !== undefined && (!dizi(v.kasaDefteri) || !v.kasaDefteri.every((h) => nesne(h) && sayi(h.ay) && metin(h.kim) && (h.alan === null || metin(h.alan)) && sayi(h.tutar)))) return false;
  if (v.davetler !== undefined && (!dizi(v.davetler) || !v.davetler.every((d) => nesne(d) && metin(d.id) && metin(d.ad) && sayi(d.ay)))) return false;
  return true;
}
const hayratTuruMu = (v: unknown): v is HayratTuru => (HAYRAT_TURLERI as readonly unknown[]).includes(v);
function hayratGorunumuMu(v: unknown): v is HayratGorunumu {
  return nesne(v) && dizi(v.turler) && v.turler.every((x) => nesne(x) && hayratTuruMu(x.tur) && (x.gosterge === "arz" || x.gosterge === "moral" || x.gosterge === "asayis") && sayi(x.kademe) && sayi(x.enCok) && (x.bedel === null || sayi(x.bedel)))
    && dizi(v.kitabeler) && v.kitabeler.every((x) => nesne(x) && metin(x.ad) && hayratTuruMu(x.tur) && sayi(x.kademe) && sayi(x.ay))
    && nesne(v.sofra) && sayi(v.sofra.bedel) && sayi(v.sofra.acilisAy) && (v.sofra.son === null || (nesne(v.sofra.son) && metin(v.sofra.son.ad) && sayi(v.sofra.son.ay)))
    && nesne(v.kurallar) && Object.values(v.kurallar).every(sayi);
}
export function toplulukDurumuMi(v: unknown): v is ToplulukDurumu {
  if (!nesne(v) || !nesne(v.mesrep) || !dizi(v.mesrep.eksenler) || !mantik(v.mesrep.secildi) || !mantik(v.mesrep.secimAcik)) return false;
  if (!nesne(v.ortakDert) || !dizi(v.ortakDert.acik) || !dizi(v.ortakDert.son) || !dizi(v.ortakDert.uygunKatkilarim)) return false;
  if (!nesne(v.senlik) || !(v.senlik.simdiki === null || nesne(v.senlik.simdiki))) return false;
  if (!nesne(v.hami) || !mantik(v.hami.hamiOlabilir) || !mantik(v.hami.yeniGelen) || !sayi(v.hami.buAyHamiNami) || !dizi(v.hami.suren) || !dizi(v.hami.gelen) || !dizi(v.hami.giden) || !dizi(v.hami.biten)) return false;
  if (!nesne(v.mudavim) || !sayi(v.mudavim.ziyaret) || !(v.mudavim.rozet === null || metin(v.mudavim.rozet))) return false;
  if (!nesne(v.zaviye) || !(v.zaviye.benim === null || zaviyeGorunumuMi(v.zaviye.benim))
    || !dizi(v.zaviye.davetler) || !v.zaviye.davetler.every((d) => nesne(d) && metin(d.id) && metin(d.ad) && sayi(d.uyeSayisi))
    || !dizi(v.zaviye.kasabada) || !v.zaviye.kasabada.every((z) => nesne(z) && metin(z.id) && metin(z.ad) && sayi(z.uyeSayisi) && metin(z.durum))
    || !nesne(v.zaviye.ahiSarti) || !sayi(v.zaviye.ahiSarti.teveccuhKademe) || !sayi(v.zaviye.ahiSarti.benimKademem) || !mantik(v.zaviye.ahiSarti.adayim)) return false;
  if (v.hayrat !== undefined && !hayratGorunumuMu(v.hayrat)) return false;
  return nesne(v.gostergeler) && sayi(v.gostergeler.arz) && sayi(v.gostergeler.moral) && sayi(v.gostergeler.asayis);
}
