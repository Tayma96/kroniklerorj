// İşletme çekirdeği (GDD §17, Faz 12–13): sahip, ad, tezyin, kasa, emanet kasası, işletme itibarı, seviye,
// kapasite, personel (oyuncu ya da NPC), yetki matrisi, maaş sözleşmesi, ay dönümü (NPC müşteri geliri, bakım, maaş,
// iflas), devir önizlemesi ve çoklu hesap izleme kancası. Saf fonksiyonlar; IsletmeDO tek yazıcıdır (kasa ve
// muhasebe aynı yazımda). Kasa → cüzdan akçesi yalnız çıkış kutusundan (transfer.ts) yerleşime gider.

import type { Kademe, MeslekId } from "../icerik/meslekler.ts";
import { basarili, hata, type Basarisiz, type Sonuc } from "../tipler.ts";
import { adDuzenle, trKucuk } from "../ad.ts";
import { adDogrula, yasakMi } from "../ad.ts";
import { trGunu } from "../yonetim/sikayet.ts";
import { yerlesimBul } from "../dunya-veri.ts";
import { MASA_UCRETLERI, VARSAYILAN_KADEME, kademeCoz, masaUcreti, type UcretKademesi } from "../han/masa-ucreti.ts";
import {
  AD_UCRETSIZ_DEGISIM,
  bakimGideri,
  CALISAN_GUNLUK_CEKIM,
  CIKARMA_TAZMINAT_AY,
  CIKARMA_TAZMINAT_KIDEM_AY,
  YENIDEN_ISE_ALMA_SOGUMA_AY,
  DEFTER_EN_COK,
  EDINIM_YASI,
  FIYAT_CARPANI_EN_AZ,
  FIYAT_CARPANI_EN_COK,
  IFLAS_BORC_AY,
  ISLETME_AD_EN_KISA,
  ISLETME_AD_EN_UZUN,
  ITIBAR_BASLANGIC,
  ITIBAR_BORC,
  ITIBAR_EN_COK,
  ITIBAR_KALITE,
  ITIBAR_MAAS_BOZMA,
  ITIBAR_MUSTERI,
  ITIBAR_MUSTERI_TAVAN,
  ITIBAR_TEZYIN_TAVAN,
  IZLEME_EN_COK,
  IZLEME_INCELEME_ESIGI,
  KALITE_GELIR_YUZDE,
  KALITE_ROLLERI,
  kapasiteTablosu,
  MAAS_EN_AZ,
  MAAS_EN_COK,
  NPC_CALISAN_KADEMESI,
  NPC_GELIR_TAVAN,
  ONERI_EN_COK,
  PERSONEL_EN_COK,
  ROLLER,
  ROL_MESLEGI,
  ROL_YETKILERI,
  SAHIP_GUNLUK_CEKIM,
  SEVIYELER,
  SEVIYE_ESIKLERI,
  SEVIYE_FAALIYET_TAVAN,
  SEVIYE_GELIR_BOLEN,
  SEVIYE_GELIR_TAVAN,
  SOZLESME_ARSIV_EN_COK,
  TEKLIF_EN_COK,
  TEKLIF_SURE_AY,
  TEZYIN,
  TEZYIN_DEGISIM_EN_COK,
  TRANSFER_EN_COK,
  VEKALET_EN_UZUN_AY,
  YETKILER,
  seviyeSirasi,
  type MulkTuru,
  type Rol,
  type TezyinGrubu,
  type Yetki,
} from "./kurallar.ts";
import { NPC_ATOLYE_MAAS_EN_AZ } from "./tezgah-kurallar.ts";
import { bekleyenToplam, bosDefter, bosKutu, CIKIS_EN_COK, cikisAc, type CikisKutusu, type GirisDefteri, type PersonelOlayKodu } from "./transfer.ts";

export interface Kisi {
  h: string;
  o: string;
  ad: string;
}

/** YerlesimDO'nun her komutla verdiği güvenilir bağlam: isteyen karakter, meslek kademeleri, teveccüh kademesi. */
export interface Baglam extends Kisi {
  mk: Partial<Record<MeslekId, Kademe>>;
  tv: number;
}

export type Calisan = ({ t: "oyuncu" } & Kisi) | { t: "npc"; n: string; ad: string };
export type SozlesmeDurumu = "etkin" | "bitti" | "bozuldu" | "cikarildi" | "istifa";

export interface Sozlesme {
  n: number;
  k: Calisan;
  r: Rol;
  y: Yetki[];
  m: number;
  /** Başlangıç ayı, kapanış ayı, ödenen maaş ayı sayısı. */
  b: number;
  e?: number;
  od: number;
  /** Meslek kademesi (kalite bağı; işe alımda ve çalışanın her komutunda tazelenir). */
  kd: Kademe;
  d: SozlesmeDurumu;
  /** Vekâlet bitiş ayı (dahil). */
  vk?: number;
  /** Ücreti ödenemeyen ay (oyuncu çalışan): sonraki ayda birikmişiyle ödenir, yine ödenemezse sözleşme biter. */
  gm?: number;
}

export interface IseTeklif {
  n: number;
  hedef: Kisi;
  r: Rol;
  y: Yetki[];
  m: number;
  ay: number;
}

export interface Oneri {
  n: number;
  oneren: string;
  hedef: Kisi | { n: string; ad: string };
  r: Rol;
  m: number;
  ay: number;
}

/** Muhasebe satırı: [ay, kalem, tutar (+ giriş / − çıkış), ayrıntı]. */
export type DefterSatiri = [ay: number, kalem: string, tutar: number, ayrinti?: string];

export interface IzlemeKaydi {
  ay: number;
  /** Bu ayın ödemeleri: [ödeyen yerel kimlik, tutar, bayrak ("" | "kume" | "karsilikli")]. */
  m: [o: string, a: number, b: string][];
  /** Bu ay bayraklı ödeme sayısı ve sayılan (bayraksız) farklı müşteri sayısı. */
  b: number;
  s: string[];
  /** Eşik aşılınca işaretlenen aylar (yönetim kancası okur). */
  in: number[];
}

export interface Isletme {
  v: 1;
  id: string;
  yerlesim: string;
  tur: MulkTuru;
  no: number;
  durum: "acik" | "iflas";
  /** Tapu sürümü (YerlesimDO tapu defterinin; sahip değişiminde artar). */
  ts: number;
  sahip: Kisi;
  /** Sahibin kalite meslek kademeleri ve teveccüh kademesi (son komutundan). */
  sm: Partial<Record<MeslekId, Kademe>>;
  stv: number;
  ad: string;
  adSay: number;
  kasa: number;
  emanet: number;
  borc: number;
  borcAy: number;
  it: number;
  /** Açılış ayı ve son işlenen ay. */
  bas: number;
  ay: number;
  /** Toplam gelir (seviye puanı) ve aylık özet sayaçları. */
  gelir: number;
  tz: Partial<Record<TezyinGrubu, string>>;
  tzSay: number;
  fc: number;
  /** Han: özel masa ücreti kademesi (src/han/masa-ucreti.ts; yoksa olağan). */
  mu?: UcretKademesi;
  kapi: boolean;
  pr: Sozlesme[];
  sn: number;
  tk: IseTeklif[];
  on: Oneri[];
  /** İşverenin bozduğu sözleşme sayısı (devirde ve teklifte görünür). */
  sicil: number;
  /** Günlük çekim: [TR günü, yerel kimlik → toplam]. */
  cek: [gun: number, Record<string, number>];
  df: DefterSatiri[];
  iz: IzlemeKaydi;
  cik: CikisKutusu;
  gir: GirisDefteri;
  /** Komut tekrar güvenliği: ["<o>:<istekNo>", yanıt]. */
  ist: [string, unknown][];
  /** Yerleşime son gönderilen ayar yansısı (karşılaştırma için JSON) ve sürümü. */
  sa: string;
  as: number;
  /** Bu fazdaki dünyaya giren (NPC müşteri) ve dünyadan çıkan (bakım, tezyin, NPC maaşı) toplamları: denetim. */
  kaynak: number;
  batak: number;
  /** Tezgâh modeli (dükkân, atölye): faaliyet ayı sayacı (kepenkli ay sayılmaz) ve göç işareti. */
  fa?: number;
  tg?: 1;
  /** Atölye zanaatı (Dilim 2; yerleşimin tezgâh kaydından tapu özetiyle gelir): atölyede kalite rolünün mesleği. */
  za?: MeslekId;
  /** Tazminatlı çıkarma izi (yeniden işe alma soğuması): [işveren yerel kimlik, çalışan yerel kimlik, ay]. */
  cs?: [isveren: string, calisan: string, ay: number][];
}

/** [PARAMETRE] Komut tekrar kaydı. */
export const IST_EN_COK = 30;
/** [PARAMETRE] Bir çağrıda işlenen en çok ay (kalan sonraki çağrıda). */
export const AY_YETISTIR_EN_COK = 24;

export function isletmeKur(id: string, yerlesim: string, tur: MulkTuru, no: number, sahip: Kisi, ts: number, ay: number): Isletme {
  return {
    v: 1,
    id,
    yerlesim,
    tur,
    no,
    durum: "acik",
    ts,
    sahip,
    sm: {},
    stv: 0,
    ad: "",
    adSay: 0,
    kasa: 0,
    emanet: 0,
    borc: 0,
    borcAy: 0,
    it: ITIBAR_BASLANGIC,
    bas: ay,
    ay,
    gelir: 0,
    tz: {},
    tzSay: 0,
    fc: 100,
    kapi: true,
    pr: [],
    sn: 0,
    tk: [],
    on: [],
    sicil: 0,
    cek: [0, {}],
    df: [],
    iz: { ay, m: [], b: 0, s: [], in: [] },
    cik: bosKutu(),
    gir: bosDefter(),
    ist: [],
    sa: "",
    as: 0,
    kaynak: 0,
    batak: 0,
    ...(tur !== "han" ? { fa: 0, tg: 1 as const } : {}),
  };
}

/**
 * Tezgâh modeli eski kayıt göçü (dükkân, atölye): pasif NPC geliri kalktı; depo boş, kepenk kapalı başlar, mevcut
 * bakım borcu silinir. Faaliyet ayı bugüne dek geçen süreyle başlar (seviye düşmez).
 */
export function tezgahGocu(is: Isletme): void {
  if (is.tur === "han" || is.tg) return;
  is.borc = 0;
  is.borcAy = 0;
  is.fa = Math.min(SEVIYE_FAALIYET_TAVAN, Math.max(0, is.ay - is.bas));
  is.tg = 1;
}

export function defterYaz(is: Isletme, ay: number, kalem: string, tutar: number, ayrinti?: string): void {
  is.df.push(ayrinti === undefined ? [ay, kalem, tutar] : [ay, kalem, tutar, ayrinti]);
  if (is.df.length > DEFTER_EN_COK) is.df.splice(0, is.df.length - DEFTER_EN_COK);
}

function sozlesmeArsivKirp(is: Isletme): void {
  const kapali = is.pr.filter((s) => s.d !== "etkin");
  if (kapali.length <= SOZLESME_ARSIV_EN_COK) return;
  const at = new Set(kapali.slice(0, kapali.length - SOZLESME_ARSIV_EN_COK));
  is.pr = is.pr.filter((s) => !at.has(s));
}

export function etkinler(is: Isletme): Sozlesme[] {
  return is.pr.filter((s) => s.d === "etkin");
}

/**
 * Atölye NPC emeği (Dilim 2): emek verebilecek NPC sözleşmesi (maaşı NPC_ATOLYE_MAAS_EN_AZ ve üstü) ve bunlardan
 * maaşı emanetten birikimli karşılananlar. Sıra maasOde ile aynıdır (ödenemeyen atlanır, sonrakiler denenir); maaşı
 * ödenemeyecek NPC emek vermez, çünkü üretim dönümde hemen yapılır, maaş sonra ödenir.
 */
export function npcEmekSayisi(is: Isletme): { toplam: number; maasli: number } {
  let kalan = is.emanet;
  let toplam = 0;
  let maasli = 0;
  for (const s of etkinler(is)) {
    const uygun = s.k.t === "npc" && s.m >= NPC_ATOLYE_MAAS_EN_AZ;
    if (uygun) toplam++;
    const borc = maasBorcu(s);
    if (kalan < borc) continue;
    kalan -= borc;
    if (uygun) maasli++;
  }
  return { toplam, maasli };
}

/** Sözleşmenin sıradaki dönümde ödenecek ücreti: gecikmiş ay varsa onunla birlikte. */
const maasBorcu = (s: Sozlesme): number => s.m * (s.gm !== undefined ? 2 : 1);

/** Aylık maaş yükü: bir sonraki dönümde emanetten ödenecek toplam (geciken ay dahil). */
export function maasYuku(is: Isletme): number {
  return etkinler(is).reduce((t, s) => t + maasBorcu(s), 0);
}

/** [PARAMETRE] Oyuncuya iş teklifinde emanette bulunması gereken: sürmekte olan maaşlar + teklif edilen bu kadar aylık ücret. */
export const TEKLIF_EMANET_AY = 1;
/** [PARAMETRE] Çıkış kutusunda bu kadar kayıt beklerken yeni personel bildirimi yazılmaz: yer akçe kayıtlarına kalır. */
export const PERSONEL_OLAY_SINIRI = 16;

/** Bir kişiye özel personel bildirimi: çıkış kutusuyla yerleşime gider; kimliği aynı olan iki kez yazılmaz. */
function personelOlayi(is: Isletme, no: string, k: PersonelOlayKodu, kime: string, p: { ad: string; calisan?: string; maas?: number }, an: number): void {
  cikisAc(is.cik, { i: `${is.id}:olay:${no}:${k}`, t: "personelOlay", h: is.yerlesim, a: 0, y: { isletme: is.id, k, kime, p } }, an, PERSONEL_OLAY_SINIRI);
}

// ── Seviye, kapasite, kalite ──

export function seviyePuani(is: Isletme): { puan: number; dokum: { itibar: number; faaliyet: number; gelir: number } } {
  const faaliyet = Math.min(SEVIYE_FAALIYET_TAVAN, Math.max(0, is.fa ?? is.ay - is.bas));
  const gelir = Math.min(SEVIYE_GELIR_TAVAN, Math.floor(is.gelir / SEVIYE_GELIR_BOLEN));
  const itibar = Math.round(is.it);
  return { puan: itibar + faaliyet + gelir, dokum: { itibar, faaliyet, gelir } };
}

export function seviye(is: Isletme): number {
  return seviyeSirasi(seviyePuani(is).puan);
}

/** Kapasite yalnız seviyeden (parayla artmaz). */
export function kapasite(is: Isletme): number {
  return kapasiteTablosu(is.tur, yerlesimBul(is.yerlesim)?.tur)[seviye(is)]!;
}

/** Aylık bakım (4.9: han yerleşim türüne göre). */
export function bakim(is: Isletme): number {
  return bakimGideri(is.tur, yerlesimBul(is.yerlesim)?.tur);
}

/**
 * Rolün kalite mesleği: atölyede zanaat (Dilim 2; tüccar değil; zanaat seçilmemişse yok), diğer türlerde rol tablosu.
 */
export function rolMeslegi(is: Pick<Isletme, "tur" | "za">, rol: Rol): MeslekId | null {
  if (is.tur === "atolye") return is.za ?? null;
  return ROL_MESLEGI[rol];
}

/** Kalite: türün kalite rollerinde en yüksek meslek kademesi; rolde kimse yoksa sahibin kendi kademesi (döküm). */
export function kalite(is: Isletme): { toplam: number; dokum: { rol: Rol; kademe: number; kaynak: "personel" | "sahip" }[] } {
  const dokum: { rol: Rol; kademe: number; kaynak: "personel" | "sahip" }[] = [];
  for (const rol of KALITE_ROLLERI[is.tur]) {
    const kd = etkinler(is)
      .filter((s) => s.r === rol)
      .reduce((m, s) => Math.max(m, s.kd), -1);
    const meslek = rolMeslegi(is, rol);
    if (kd >= 0) dokum.push({ rol, kademe: kd, kaynak: "personel" });
    else dokum.push({ rol, kademe: meslek ? (is.sm[meslek] ?? 0) : 0, kaynak: "sahip" });
  }
  return { toplam: dokum.reduce((t, d) => t + d.kademe, 0), dokum };
}

/**
 * NPC müşteri gelirinin kaynağı (tezgâh modeli): pasif gelir kalktı. Han payını yerleşimin yolcu havuzundan alır
 * (çekicilik dökümü `hanlar` kartında), dükkân raftan satar (gün sonu dökümü), atölye Dilim 2'ye kadar satmaz.
 * Burada yalnız han başına seviye tavanı ve çekicilik girdileri gösterilir (teveccüh çekiciliğe girmez).
 */
export function npcGeliri(is: Isletme): { kaynak: "yolcuHavuzu" | "raf" | "yok"; itibarYuzde: number; kaliteYuzde: number; tavan: number | null } {
  const itibarYuzde = Math.round(is.it);
  const kaliteYuzde = kalite(is).toplam * KALITE_GELIR_YUZDE;
  const kaynak = is.tur === "han" ? "yolcuHavuzu" : is.tur === "dukkan" ? "raf" : "yok";
  return { kaynak, itibarYuzde, kaliteYuzde, tavan: is.tur === "han" ? NPC_GELIR_TAVAN[seviye(is)]! : null };
}

function tezyinItibari(is: Isletme): number {
  let t = 0;
  for (const [g, s] of Object.entries(is.tz)) {
    const grup = TEZYIN[g as TezyinGrubu] as Record<string, { itibar: number }>;
    t += grup[s!]?.itibar ?? 0;
  }
  return Math.min(ITIBAR_TEZYIN_TAVAN, t);
}

// ── Yetki matrisi ──

export type Konum = "sahip" | "vekil" | Rol | null;

export interface YetkiDurumu {
  konum: Konum;
  yetkiler: Yetki[];
  sozlesme?: Sozlesme;
}

/** İsteyenin konumu ve yetkileri. Sahip her yetkiye sahiptir; vekil (süren vekâlet) sahibin yerine yönetir. */
export function yetkiDurumu(is: Isletme, o: string, ay: number): YetkiDurumu {
  if (is.sahip.o === o) return { konum: "sahip", yetkiler: [...YETKILER] };
  const s = etkinler(is).find((x) => x.k.t === "oyuncu" && x.k.o === o);
  if (!s) return { konum: null, yetkiler: [] };
  if (s.y.includes("vekalet") && (s.vk ?? -1) >= ay) return { konum: "vekil", yetkiler: [...YETKILER], sozlesme: s };
  return { konum: s.r, yetkiler: s.y.filter((y) => y !== "vekalet"), sozlesme: s };
}

/** Yönetici (sahip ya da vekil) mi. */
function yonetir(d: YetkiDurumu): boolean {
  return d.konum === "sahip" || d.konum === "vekil";
}

function yetkiVar(d: YetkiDurumu, y: Yetki): boolean {
  return d.yetkiler.includes(y);
}

// ── Girdi yardımcıları ──

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function tutarCoz(v: unknown): number | undefined {
  return Number.isInteger(v) && (v as number) > 0 && (v as number) <= TRANSFER_EN_COK ? (v as number) : undefined;
}

function maasCoz(v: unknown): number | undefined {
  return Number.isInteger(v) && (v as number) >= MAAS_EN_AZ && (v as number) <= MAAS_EN_COK ? (v as number) : undefined;
}

function rolCoz(v: unknown): Rol | undefined {
  return typeof v === "string" && (ROLLER as readonly string[]).includes(v) ? (v as Rol) : undefined;
}

function yetkiCoz(v: unknown): Yetki | undefined {
  return typeof v === "string" && (YETKILER as readonly string[]).includes(v) ? (v as Yetki) : undefined;
}

/** Ad: oyuncu adı kuralları (karakter kümesi, yasak sözcük) + 3–32 harf. */
export function isletmeAdiCoz(ham: unknown): Sonuc<string> {
  if (typeof ham !== "string") return hata("ad_karakter");
  const ad = adDuzenle(ham);
  const n = [...ad].length;
  if (n < ISLETME_AD_EN_KISA || n > ISLETME_AD_EN_UZUN) return hata("ad_uzunluk");
  // Sözcük sözcük oyuncu adı denetimi (yasak sözcük ve karakter kümesi; 24 harften uzun tek sözcük yok sayılır).
  for (const sozcuk of ad.split(" ")) {
    if (sozcuk.length === 0) continue;
    const r = adDogrula(sozcuk.length >= 2 ? sozcuk : sozcuk + sozcuk);
    if (!r.ok) return hata(r.hata);
  }
  // Güvenlik D3: bütün ad da süzgeçten geçer (sözcüklere bölünüp kaçırılan bitişik yazım: "Si Kik").
  if (yasakMi(ad)) return hata("ad_yasak");
  const k = trKucuk(ad);
  if (k.includes("resmi") || k.includes("beylik") || k.includes("divan")) return hata("ad_yasak");
  return basarili(ad);
}

// ── Kasa girişi (cüzdandan; transfer hedefi) ──

export type GirisNedeni = "yatir" | "kira" | "ikram" | "masa" | "satis";

export interface KasaGirisi {
  tutar: number;
  neden: GirisNedeni;
  /** Ödeyen yerel kimlik; aynı hesap kümesi (sahiple aynı hane) ve karşılıklı işlem bayrakları YerlesimDO'dan. */
  o: string;
  kume: boolean;
  karsilikli: boolean;
  /** Raf satışı: gelir/seviye puanına sayılan üst sınır (adil değer); üstü kasaya girer ama puan saymaz. */
  sayilan?: number;
}

/** Kasaya giriş. Kapalı (iflas) işletme reddeder: kaynak telafi eder. Müşteri ödemesi izleme kancasına yazılır. */
export function kasayaGir(is: Isletme, g: KasaGirisi, ay: number): { durum: "kabul" | "red"; neden?: string } {
  if (is.durum !== "acik") return { durum: "red", neden: "isletme_kapali" };
  if (!Number.isInteger(g.tutar) || g.tutar <= 0) return { durum: "red", neden: "tutar_gecersiz" };
  is.kasa += g.tutar;
  if (g.neden !== "yatir") {
    is.gelir += g.kume || g.karsilikli ? 0 : Math.min(g.tutar, g.sayilan ?? g.tutar);
    izle(is, g, ay);
  }
  defterYaz(is, ay, g.neden, g.tutar, g.o);
  return { durum: "kabul" };
}

/** Çoklu hesap izleme kancası: bayraklı ödeme itibar/seviye puanına sayılmaz; eşik aşılırsa ay işaretlenir. */
export function izle(is: Isletme, g: Pick<KasaGirisi, "o" | "tutar" | "kume" | "karsilikli">, ay: number): string {
  const iz = is.iz;
  if (iz.ay !== ay) {
    iz.ay = ay;
    iz.m = [];
    iz.b = 0;
    iz.s = [];
  }
  const bayrak = g.kume ? "kume" : g.karsilikli ? "karsilikli" : "";
  iz.m.push([g.o, g.tutar, bayrak]);
  if (iz.m.length > IZLEME_EN_COK) iz.m.splice(0, iz.m.length - IZLEME_EN_COK);
  if (bayrak) {
    iz.b++;
    if (iz.b > IZLEME_INCELEME_ESIGI && !iz.in.includes(ay)) {
      iz.in.push(ay);
      if (iz.in.length > 12) iz.in.splice(0, iz.in.length - 12);
    }
  } else if (!iz.s.includes(g.o)) iz.s.push(g.o);
  return bayrak;
}

// ── Kasa → cüzdan (transfer kaynağı) ──

/** Çıkış kaydı açar; kutu doluysa `transfer_bekliyor`. Bakiyeden düşmek çağıranın işidir (aynı yazımda). */
export function cuzdanaGonder(is: Isletme, i: string, alici: Kisi, tutar: number, neden: string, an: number, ek: Record<string, unknown> = {}): boolean {
  return cikisAc(is.cik, { i, t: "cuzdana", h: is.yerlesim, a: tutar, y: { ...ek, isletme: is.id, o: alici.o, h: alici.h, tutar, neden } }, an);
}

function gunlukCekim(is: Isletme, o: string, an: number): number {
  const gun = trGunu(an);
  if (is.cek[0] !== gun) is.cek = [gun, {}];
  return is.cek[1][o] ?? 0;
}

/** POST .../cek {tutar}: kasa yetkisi; günlük tavan (sahip ve çalışan ayrı); kayıtlı (defter). */
export function cek(is: Isletme, b: Baglam, govde: unknown, ay: number, an: number, islemNo: string): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  const d = yetkiDurumu(is, b.o, ay);
  if (!yetkiVar(d, "kasa")) return hata("yetki_yok");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const tutar = tutarCoz(govde.tutar);
  if (tutar === undefined) return hata("tutar_gecersiz");
  if (is.kasa < tutar) return hata("kasa_yetersiz");
  const tavan = d.konum === "sahip" ? SAHIP_GUNLUK_CEKIM : CALISAN_GUNLUK_CEKIM;
  const bugun = gunlukCekim(is, b.o, an);
  if (bugun + tutar > tavan) return hata("cekim_tavani");
  if (!cuzdanaGonder(is, islemNo, b, tutar, "cek", an)) return hata("transfer_bekliyor");
  is.kasa -= tutar;
  is.cek[1][b.o] = bugun + tutar;
  defterYaz(is, ay, "cek", -tutar, b.o);
  return basarili({ cekim: { tutar, islem: islemNo, bugun: bugun + tutar, tavan }, kasa: is.kasa });
}

// ── Emanet kasası ──

/** POST .../emanet {yon: koy|al, tutar}: kasa ↔ emanet (işletme içinde, atomik). Al: yalnız maaş yükünü aşan kısım. */
export function emanetIslem(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  const d = yetkiDurumu(is, b.o, ay);
  if (!yonetir(d)) return hata("yetki_yok");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const tutar = tutarCoz(govde.tutar);
  if (tutar === undefined) return hata("tutar_gecersiz");
  if (govde.yon === "koy") {
    if (is.kasa < tutar) return hata("kasa_yetersiz");
    is.kasa -= tutar;
    is.emanet += tutar;
  } else if (govde.yon === "al") {
    const serbest = is.emanet - maasYuku(is);
    if (serbest < tutar) return hata("emanet_yetersiz");
    is.emanet -= tutar;
    is.kasa += tutar;
  } else return hata("gecersiz_istek");
  defterYaz(is, ay, govde.yon === "koy" ? "emanetKoy" : "emanetAl", govde.yon === "koy" ? -tutar : tutar);
  return basarili({ kasa: is.kasa, emanet: is.emanet, maasYuku: maasYuku(is) });
}

// ── Ad, tezyin, fiyat, kapı ──

/** POST .../ad {ad}: yalnız sahip; ilk değişiklik ücretsiz, sonrası ad jetonu (Debdebe; bağlı değil). */
export function adDegis(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  if (is.sahip.o !== b.o) return hata("yetki_yok");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const ad = isletmeAdiCoz(govde.ad);
  if (!ad.ok) return ad;
  if (is.adSay >= AD_UCRETSIZ_DEGISIM) return hata("ad_jetonu_yok");
  is.ad = ad.deger;
  is.adSay++;
  defterYaz(is, ay, "ad", 0, ad.deger);
  return basarili({ ad: is.ad, ucretsizKalan: Math.max(0, AD_UCRETSIZ_DEGISIM - is.adSay) });
}

/** POST .../tezyin {grup, secim}: sahip ya da vekil; kasadan ödenir (dünyadan çıkar); itibara küçük katkı, kapasite değişmez. */
export function tezyinAl(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  if (!yonetir(yetkiDurumu(is, b.o, ay))) return hata("yetki_yok");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const grup = govde.grup;
  if (typeof grup !== "string" || !Object.hasOwn(TEZYIN, grup)) return hata("tezyin_gecersiz");
  const katalog = TEZYIN[grup as TezyinGrubu] as Record<string, { fiyat: number; itibar: number }>;
  const secim = govde.secim;
  if (typeof secim !== "string" || !Object.hasOwn(katalog, secim)) return hata("tezyin_gecersiz");
  if (is.tz[grup as TezyinGrubu] === secim) return hata("tezyin_var");
  if (is.tzSay >= TEZYIN_DEGISIM_EN_COK) return hata("tezyin_siniri");
  const fiyat = katalog[secim]!.fiyat;
  if (is.kasa < fiyat) return hata("kasa_yetersiz");
  const onceki = tezyinItibari(is);
  is.kasa -= fiyat;
  is.batak += fiyat;
  is.tz[grup as TezyinGrubu] = secim;
  is.tzSay++;
  const fark = tezyinItibari(is) - onceki;
  is.it = Math.max(0, Math.min(ITIBAR_EN_COK, is.it + fark));
  defterYaz(is, ay, "tezyin", -fiyat, `${grup}:${secim}`);
  return basarili({ tezyin: { grup, secim, fiyat, batak: fiyat, itibar: fark }, kasa: is.kasa, kapasite: kapasite(is) });
}

/** POST .../fiyat {carpan}: fiyat yetkisi; menü ve oda fiyatı çarpanı (%). */
export function fiyatAyarla(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  if (!yetkiVar(yetkiDurumu(is, b.o, ay), "fiyat")) return hata("yetki_yok");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  const c = govde.carpan;
  if (!Number.isInteger(c) || (c as number) < FIYAT_CARPANI_EN_AZ || (c as number) > FIYAT_CARPANI_EN_COK) return hata("carpan_gecersiz");
  is.fc = c as number;
  defterYaz(is, ay, "fiyat", 0, String(c));
  return basarili({ fiyatCarpani: is.fc });
}

/** POST .../masa {kademe: 0|1|2}: fiyat yetkisi; hanın özel masa ücreti (tutarlar sunucudadır, serbest tutar yok). */
export function masaUcretiAyarla(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  if (is.tur !== "han") return hata("gecersiz_istek");
  if (!yetkiVar(yetkiDurumu(is, b.o, ay), "fiyat")) return hata("yetki_yok");
  const kademe = nesneMi(govde) ? kademeCoz(govde.kademe) : undefined;
  if (kademe === undefined) return hata("gecersiz_istek");
  is.mu = kademe;
  defterYaz(is, ay, "masaUcreti", 0, String(masaUcreti(kademe)));
  return basarili({ masaUcreti: { kademe, tutarlar: [...MASA_UCRETLERI] } });
}

/** POST .../kapi {acik}: müşteri yetkisi; müşteri kabulü (kapalıyken oda ve ikram satılmaz, NPC geliri yok). */
export function kapiAyarla(is: Isletme, b: Baglam, govde: unknown, ay: number): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  // Tezgâh modeli: dükkân ve atölyede kapı yoktur; kepenk raf boşken ay dönümünde kendiliğinden iner.
  if (is.tur !== "han") return hata("kepenk_kendiliginden");
  if (!yetkiVar(yetkiDurumu(is, b.o, ay), "musteri")) return hata("yetki_yok");
  if (!nesneMi(govde) || typeof govde.acik !== "boolean") return hata("gecersiz_istek");
  is.kapi = govde.acik;
  return basarili({ kapi: is.kapi });
}

// ── Personel (Faz 13) ──

function calisiyorMu(is: Isletme, o: string): boolean {
  return etkinler(is).some((s) => s.k.t === "oyuncu" && s.k.o === o);
}

function npcCalisiyorMu(is: Isletme, n: string): boolean {
  return etkinler(is).some((s) => s.k.t === "npc" && s.k.n === n);
}

function teklifTemizle(is: Isletme, ay: number): void {
  is.tk = is.tk.filter((t) => ay - t.ay < TEKLIF_SURE_AY && !calisiyorMu(is, t.hedef.o));
  is.on = is.on.filter((t) => ay - t.ay < TEKLIF_SURE_AY);
}

export interface PersonelHedefi {
  /** Oyuncu (YerlesimDO çözdü: yerel kimlik, hesap, ad, meslek kademeleri) ya da NPC (kimlik, ad). */
  oyuncu?: Kisi & { mk: Partial<Record<MeslekId, Kademe>> };
  npc?: { n: string; ad: string };
  /** Yerleşimde han sahibi olanlar (tek han kuralı: başka hana vekil olamaz). */
  hs?: string[];
  /**
   * Çıkarmada (ekonomi denetimi B1) YerlesimDO'nun verdiği kalan armağan tavanları: işveren (sahip) verme, oyuncu
   * çalışan → alma. Tazminat armağan sayılır; yoksa ya da yetmezse tazminatlı çıkarma `tavan_doldu`.
   */
  tz?: { v: number; a: Record<string, number> };
  /** İşe alım kapısı (YerlesimDO hesaplar): yerel kimlik → yaş ve varsa engel (iki yönlü engelleme, sahiple aynı küme). */
  ks?: Record<string, { y: number; n?: "engelli" | "ayni_kume" }>;
}

/** [PARAMETRE] Oyuncu çalışanın alt yaşı (meslek kapısıyla aynı); yönetici ve vekil yetişkindir. */
export const CALISAN_YASI = 13;

/** Oyuncu bu işe alınabilir mi: teklif, öneri, öneri onayı, kabul ve vekâlet aynı kapıdan geçer. */
function calisanKapisi(hedef: PersonelHedefi, o: string, yetiskin: boolean): Basarisiz | undefined {
  const s = hedef.ks?.[o];
  if (!s) return undefined;
  if (s.n) return hata(s.n);
  return s.y < (yetiskin ? EDINIM_YASI : CALISAN_YASI) ? hata("calisan_yasi") : undefined;
}

function yeniSozlesme(is: Isletme, k: Calisan, r: Rol, y: Yetki[], m: number, kd: Kademe, ay: number): Sozlesme {
  const s: Sozlesme = { n: ++is.sn, k, r, y: [...y], m, b: ay, od: 0, kd, d: "etkin" };
  is.pr.push(s);
  return s;
}

/**
 * POST .../personel {islem, ...} — işe alım, öneri, kabul/red, çıkarma, istifa, yetki, maaş, vekâlet.
 * Yetki matrisi: teklif/npc/onayla/cikar/maas yönetici (sahip ya da vekil); oner personel yetkisi; yetki ve vekâlet
 * yalnız sahip; kabul/red teklif hedefi; istifa çalışan.
 */
export function personel(is: Isletme, b: Baglam, govde: unknown, hedef: PersonelHedefi, ay: number, an: number, islemNo: string): Sonuc<Record<string, unknown>> {
  if (is.durum !== "acik") return hata("isletme_kapali");
  if (!nesneMi(govde)) return hata("gecersiz_istek");
  teklifTemizle(is, ay);
  const d = yetkiDurumu(is, b.o, ay);
  // Çalışanın meslek kademesi her komutunda tazelenir (kalite bağı).
  if (d.sozlesme) {
    const m = rolMeslegi(is, d.sozlesme.r);
    d.sozlesme.kd = (m ? (b.mk[m] ?? 0) : 0) as Kademe;
  }
  const islem = govde.islem;
  switch (islem) {
    case "teklif":
    case "npc": {
      if (!yonetir(d)) return hata("yetki_yok");
      return iseAl(is, islem, govde, hedef, ay, an);
    }
    case "oner": {
      if (!yetkiVar(d, "personel") || yonetir(d)) return hata(yonetir(d) ? "gecersiz_istek" : "yetki_yok");
      const r = rolCoz(govde.rol);
      const m = maasCoz(govde.maas);
      if (!r) return hata("rol_gecersiz");
      if (m === undefined) return hata("maas_gecersiz");
      const h = hedef.oyuncu ? { h: hedef.oyuncu.h, o: hedef.oyuncu.o, ad: hedef.oyuncu.ad } : hedef.npc;
      if (!h) return hata("kisi_yok");
      const kapi = "o" in h ? calisanKapisi(hedef, h.o, r === "yonetici") : undefined;
      if (kapi) return kapi;
      if (is.on.length >= ONERI_EN_COK) return hata("teklif_siniri");
      const o: Oneri = { n: ++is.sn, oneren: b.o, hedef: h, r, m, ay };
      is.on.push(o);
      return basarili({ oneri: hedefGorunumu(o) });
    }
    case "onayla": {
      if (!yonetir(d)) return hata("yetki_yok");
      const n = govde.oneri;
      const on = is.on.find((x) => x.n === n);
      if (!on) return hata("teklif_yok");
      const h: PersonelHedefi = "o" in on.hedef ? { oyuncu: { ...on.hedef, mk: hedef.oyuncu?.o === on.hedef.o ? hedef.oyuncu.mk : {} }, ...(hedef.ks ? { ks: hedef.ks } : {}) } : { npc: on.hedef };
      const r = iseAl(is, "o" in on.hedef ? "teklif" : "npc", { rol: on.r, maas: on.m }, h, ay, an);
      if (r.ok) is.on = is.on.filter((x) => x !== on);
      return r;
    }
    case "kabul":
    case "red": {
      const t = is.tk.find((x) => x.hedef.o === b.o);
      if (!t) return hata("teklif_yok");
      if (islem === "red") {
        is.tk = is.tk.filter((x) => x !== t);
        personelOlayi(is, `${is.ts}:${t.n}`, "olay.is.red", is.sahip.o, { ad: is.ad, calisan: b.ad }, an);
        return basarili({ teklif: t.n, kabul: false });
      }
      if (calisiyorMu(is, b.o)) return hata("zaten_calisan");
      const kapi = calisanKapisi(hedef, b.o, t.r === "yonetici");
      if (kapi) return kapi;
      if (yenidenAlimSogumada(is, b.o, ay)) return hata("aralik_dolu");
      if (etkinler(is).length >= PERSONEL_EN_COK) return hata("personel_dolu");
      // Teklif ile kabul arasında emanet boşaldıysa sözleşme kurulmaz; teklif durur (işveren doldurabilir).
      if (is.emanet < maasYuku(is) + t.m * TEKLIF_EMANET_AY) return hata("isveren_emaneti_bos");
      is.tk = is.tk.filter((x) => x !== t);
      const meslek = rolMeslegi(is, t.r);
      const s = yeniSozlesme(is, { t: "oyuncu", h: b.h, o: b.o, ad: b.ad }, t.r, t.y, t.m, (meslek ? (b.mk[meslek] ?? 0) : 0) as Kademe, ay);
      defterYaz(is, ay, "iseGiris", 0, `${s.n}:${b.o}:${t.r}:${t.m}`);
      personelOlayi(is, `${is.ts}:${t.n}`, "olay.is.kabul", is.sahip.o, { ad: is.ad, calisan: b.ad, maas: t.m }, an);
      return basarili({ sozlesme: sozlesmeGorunumu(s), kabul: true });
    }
    case "cikar": {
      if (!yonetir(d)) return hata("yetki_yok");
      const s = etkinler(is).find((x) => x.n === govde.sozlesme);
      if (!s) return hata("sozlesme_yok");
      if (d.sozlesme === s) return hata("kendine");
      // Ekonomi denetimi B1: tazminat yalnız kıdemli (en az bir tam ay çalışılmış) sözleşmeye; armağan tavanına sayılır
      // (YerlesimDO yazar), işveren-çalışan çifti 12 ay yeniden işe alınamaz: işe al–çıkar döngüsüyle aktarım yok.
      const tazminat = ay - s.b > CIKARMA_TAZMINAT_KIDEM_AY ? s.m * CIKARMA_TAZMINAT_AY : 0;
      // Y7: geciken ücret önce ödenir, tazminat onun üstünedir.
      const gecikmis = s.k.t === "oyuncu" && s.gm !== undefined ? s.m : 0;
      if (tazminat > 0 && is.emanet < tazminat + gecikmis) return hata("emanet_yetersiz");
      let geciken: GecikenOdeme | undefined;
      if (s.k.t === "oyuncu") {
        if (tazminat > 0) {
          const kalan = Math.min(hedef.tz?.v ?? 0, hedef.tz?.a[s.k.o] ?? 0);
          if (tazminat > kalan) return hata("tavan_doldu");
        }
        if (cikisDolu(is, (tazminat > 0 ? 1 : 0) + (gecikmis > 0 && is.emanet > 0 ? 1 : 0))) return hata("transfer_bekliyor");
        geciken = gecikenOde(is, s, ay, an);
        if (tazminat > 0) {
          if (!cuzdanaGonder(is, islemNo, s.k, tazminat, "tazminat", an, { v: is.sahip.o })) return hata("transfer_bekliyor");
          is.cs = [...(is.cs ?? []).filter((x) => ay - x[2] < YENIDEN_ISE_ALMA_SOGUMA_AY), [is.sahip.o, s.k.o, ay]];
        }
      } else is.batak += tazminat;
      is.emanet -= tazminat;
      s.d = "cikarildi";
      s.e = ay;
      defterYaz(is, ay, "tazminat", -tazminat, `${s.n}`);
      if (s.k.t === "oyuncu") personelOlayi(is, `s${s.n}`, "olay.is.cikarildi", s.k.o, { ad: is.ad }, an);
      sozlesmeArsivKirp(is);
      return basarili({ sozlesme: sozlesmeGorunumu(s), tazminat, ...(geciken ? { geciken } : {}) });
    }
    case "istifa": {
      const s = d.sozlesme;
      if (!s) return hata("sozlesme_yok");
      if (s.gm !== undefined && is.emanet > 0 && cikisDolu(is, 1)) return hata("transfer_bekliyor");
      const geciken = gecikenOde(is, s, ay, an);
      s.d = "istifa";
      s.e = ay;
      delete s.vk;
      defterYaz(is, ay, "istifa", 0, `${s.n}`);
      personelOlayi(is, `s${s.n}`, "olay.is.istifa", is.sahip.o, { ad: is.ad, calisan: b.ad }, an);
      sozlesmeArsivKirp(is);
      return basarili({ sozlesme: sozlesmeGorunumu(s), ...(geciken ? { geciken } : {}) });
    }
    case "yetki": {
      if (d.konum !== "sahip") return hata("yetki_yok");
      const s = etkinler(is).find((x) => x.n === govde.sozlesme);
      if (!s) return hata("sozlesme_yok");
      const y = yetkiCoz(govde.yetki);
      if (!y) return hata("yetki_gecersiz");
      if (typeof govde.ver !== "boolean") return hata("gecersiz_istek");
      if (y === "vekalet" && govde.ver) {
        if (s.k.t !== "oyuncu") return hata("yetki_gecersiz");
        // Tek han kuralı: aynı yerleşimde han sahibi başka bir hanı vekil olarak yönetemez (miras istisnası tapudadır).
        if (is.tur === "han" && hedef.hs?.includes(s.k.o)) return hata("vekil_han_sahibi");
        const yas = hedef.ks?.[s.k.o]?.y;
        if (yas !== undefined && yas < EDINIM_YASI) return hata("calisan_yasi");
        const sure = govde.sure;
        if (!Number.isInteger(sure) || (sure as number) < 1 || (sure as number) > VEKALET_EN_UZUN_AY) return hata("sure_gecersiz");
        for (const x of etkinler(is)) if (x !== s && x.y.includes("vekalet")) return hata("vekil_var");
        s.vk = ay + (sure as number) - 1;
      }
      if (govde.ver) {
        if (!s.y.includes(y)) s.y.push(y);
      } else {
        s.y = s.y.filter((x) => x !== y);
        if (y === "vekalet") delete s.vk;
      }
      defterYaz(is, ay, "yetki", 0, `${s.n}:${y}:${govde.ver ? 1 : 0}`);
      return basarili({ sozlesme: sozlesmeGorunumu(s) });
    }
    case "maas": {
      if (!yonetir(d)) return hata("yetki_yok");
      const s = etkinler(is).find((x) => x.n === govde.sozlesme);
      if (!s) return hata("sozlesme_yok");
      const m = maasCoz(govde.maas);
      if (m === undefined) return hata("maas_gecersiz");
      // Sahip çalışanı tek taraflı mağdur edemez: oyuncu çalışanın maaşı yalnız artırılabilir (kesinti sözleşmeye bağlı).
      if (s.k.t === "oyuncu" && m < s.m) return hata("maas_kesinti");
      if (s.k.t === "npc" && is.tur === "atolye" && m < NPC_ATOLYE_MAAS_EN_AZ) return hata("maas_npc_taban");
      s.m = m;
      defterYaz(is, ay, "maas", 0, `${s.n}:${m}`);
      return basarili({ sozlesme: sozlesmeGorunumu(s), maasYuku: maasYuku(is) });
    }
    default:
      return hata("gecersiz_istek");
  }
}

/** Bu işverenin (bugünkü sahip) tazminatla çıkardığı oyuncu soğuma süresinde mi (B1). */
export function yenidenAlimSogumada(is: Isletme, o: string, ay: number): boolean {
  return (is.cs ?? []).some(([v, c, a]) => v === is.sahip.o && c === o && ay - a < YENIDEN_ISE_ALMA_SOGUMA_AY);
}

function iseAl(is: Isletme, tur: "teklif" | "npc", govde: Record<string, unknown>, hedef: PersonelHedefi, ay: number, an: number): Sonuc<Record<string, unknown>> {
  const r = rolCoz(govde.rol);
  const m = maasCoz(govde.maas);
  if (!r) return hata("rol_gecersiz");
  if (m === undefined) return hata("maas_gecersiz");
  if (etkinler(is).length >= PERSONEL_EN_COK) return hata("personel_dolu");
  if (tur === "npc") {
    const npc = hedef.npc;
    if (!npc) return hata("kisi_yok");
    if (npcCalisiyorMu(is, npc.n)) return hata("zaten_calisan");
    // Atölyede NPC emeği üretir (Dilim 2): maaş tabanı, NPC emeğiyle üretip tabandan satmanın kâr etmemesi için.
    if (is.tur === "atolye" && m < NPC_ATOLYE_MAAS_EN_AZ) return hata("maas_npc_taban");
    // Atölyede NPC emeği dönümde hemen üretir, maaşı sonra emanetten ödenir: emanet bütün maaş yükünü + yeni maaşı
    // karşılamadan NPC alınmaz (maaşsız emek yok; emanetten çekim zaten maaş yükünün altına inemez).
    if (is.tur === "atolye" && is.emanet < maasYuku(is) + m) return hata("emanet_yetersiz");
    // NPC kendi kademesini taşır; yetkisi yoktur (NPC kasa, fiyat, personel yönetmez).
    const s = yeniSozlesme(is, { t: "npc", n: npc.n, ad: npc.ad }, r, [], m, NPC_CALISAN_KADEMESI, ay);
    defterYaz(is, ay, "iseGiris", 0, `${s.n}:${npc.n}:${r}:${m}`);
    return basarili({ sozlesme: sozlesmeGorunumu(s) });
  }
  const o = hedef.oyuncu;
  if (!o) return hata("kisi_yok");
  if (o.o === is.sahip.o) return hata("kendine");
  const kapi = calisanKapisi(hedef, o.o, r === "yonetici");
  if (kapi) return kapi;
  if (calisiyorMu(is, o.o)) return hata("zaten_calisan");
  if (yenidenAlimSogumada(is, o.o, ay)) return hata("aralik_dolu");
  if (is.tk.some((t) => t.hedef.o === o.o)) return hata("teklif_var");
  if (is.tk.length >= TEKLIF_EN_COK) return hata("teklif_siniri");
  // Boş emanetten teklif verilmez: karşı taraf ücretini alamayacağı işe çağrılmasın.
  if (is.emanet < maasYuku(is) + m * TEKLIF_EMANET_AY) return hata("emanet_yetersiz");
  const t: IseTeklif = { n: ++is.sn, hedef: { h: o.h, o: o.o, ad: o.ad }, r, y: [...ROL_YETKILERI[r]], m, ay };
  is.tk.push(t);
  personelOlayi(is, `${is.ts}:${t.n}`, "olay.is.teklif", o.o, { ad: is.ad, maas: m }, an);
  return basarili({ teklif: hedefGorunumu(t), sicil: is.sicil });
}

/** İstemciye giden teklif/öneri: hedefin hesap kimliği çıkarılır. */
function hedefGorunumu<T extends { hedef: Partial<Kisi> }>(t: T) {
  const { h: _h, ...hedef } = t.hedef;
  return { ...t, hedef };
}

export function sozlesmeGorunumu(s: Sozlesme) {
  return {
    no: s.n,
    calisan: s.k.t === "oyuncu" ? { tur: "oyuncu" as const, id: s.k.o, ad: s.k.ad } : { tur: "npc" as const, id: s.k.n, ad: s.k.ad },
    rol: s.r,
    yetkiler: s.y,
    maas: s.m,
    baslangic: s.b,
    bitis: s.e ?? null,
    odenenAy: s.od,
    kademe: s.kd,
    durum: s.d,
    vekaletBitis: s.vk ?? null,
    /** Ücreti geciken ay: sonraki dönümde de ödenemezse sözleşme biter. */
    geciken: s.gm ?? null,
  };
}

// ── Ay dönümü ──

/**
 * Tek ay: bakım (ödenemeyen borç), maaş (emanetten; ödenmezse işveren sözleşmeyi bozmuş sayılır), itibar. Pasif NPC
 * geliri yoktur (tezgâh modeli): han yolcu payını, dükkân raf hasılatını yerleşimin ay dönümü kaydıyla alır
 * (tezgah-isletme.ts). Dükkânın bakım, faaliyet, itibar ve iflası o kayıtla işler (kepenkli ayda kayıt gelmez);
 * atölye Dilim 2'ye kadar kepenkli durur (bakım yazılmaz, iflas etmez, maaş işlemez).
 */
function birAy(is: Isletme, ay: number, an: number): void {
  if (is.durum !== "acik") return;
  const tezgah = is.tur !== "han";
  // Önceki ayın (bitirilen) müşteri sayımı itibara.
  const musteri = is.iz.ay === ay - 1 ? Math.min(ITIBAR_MUSTERI_TAVAN, is.iz.s.length * ITIBAR_MUSTERI) : 0;
  if (!tezgah) {
    const gider = bakim(is) + is.borc;
    const odenen = Math.min(is.kasa, gider);
    is.kasa -= odenen;
    is.batak += odenen;
    is.borc = gider - odenen;
    if (odenen > 0) defterYaz(is, ay, "bakim", -odenen);
    is.borcAy = is.borc > 0 ? is.borcAy + 1 : 0;
  }
  // Maaş: han her ay; dükkân yalnız satış olan (kepenksiz) ay, tezgah kaydıyla (maasOde); atölye Dilim 2'ye kadar
  // kepenkli: sözleşme askıda, maaş işlemez, ödenemedi diye bozulma ve itibar kaybı olmaz.
  const bozulan = tezgah ? 0 : maasOde(is, ay, an);
  vekaletSuresi(is, ay);
  if (!tezgah) {
    const fark = kalite(is).toplam * ITIBAR_KALITE + musteri - (is.borc > 0 ? ITIBAR_BORC : 0) - bozulan * ITIBAR_MAAS_BOZMA;
    is.it = Math.max(0, Math.min(ITIBAR_EN_COK, is.it + fark));
  }
  teklifTemizle(is, ay);
  sozlesmeArsivKirp(is);
  if (!tezgah && is.borcAy >= IFLAS_BORC_AY) iflasEt(is, ay, an);
}

/** Süresi biten vekâlet düşer (her türde, her ay). */
function vekaletSuresi(is: Isletme, ay: number): void {
  for (const s of etkinler(is)) {
    if (s.vk !== undefined && s.vk < ay) {
      delete s.vk;
      s.y = s.y.filter((y) => y !== "vekalet");
    }
  }
}

/**
 * Bir ayın maaşları (emanet kasasından); işverence bozulan sözleşme sayısını döner. Oyuncu çalışanın ödenemeyen ilk
 * ayı uyarıdır: iki taraf haber alır, borç sonraki aya eklenir. Üst üste ikinci ayda emanette kalan (borcu aşmadan)
 * çalışana ödenir ve sözleşme işverence bozulmuş sayılır. NPC'nin sözleşmesi ilk ödenemeyen ayda biter.
 */
export function maasOde(is: Isletme, ay: number, an: number): number {
  let bozulan = 0;
  for (const s of etkinler(is)) {
    const borc = maasBorcu(s);
    if (s.k.t !== "oyuncu") {
      if (is.emanet < borc) {
        bozulan++;
        sozlesmeBoz(is, s, ay);
        continue;
      }
      is.batak += borc;
      is.emanet -= borc;
      s.od++;
      defterYaz(is, ay, "maas", -borc, `${s.n}`);
      continue;
    }
    const cikis = `${is.id}:maas:${s.n}:${ay}`;
    if (is.emanet >= borc && cuzdanaGonder(is, cikis, s.k, borc, "maas", an)) {
      is.emanet -= borc;
      s.od += s.gm !== undefined ? 2 : 1;
      delete s.gm;
      defterYaz(is, ay, "maas", -borc, `${s.n}`);
      continue;
    }
    if (s.gm === undefined) {
      s.gm = ay;
      defterYaz(is, ay, "maasGecikti", 0, `${s.n}`);
      personelOlayi(is, `g${s.n}:${ay}`, "olay.is.gecikti", s.k.o, { ad: is.ad, maas: s.m }, an);
      personelOlayi(is, `g${s.n}:${ay}`, "olay.is.gecikti.isveren", is.sahip.o, { ad: is.ad, calisan: s.k.ad, maas: borc + s.m }, an);
      continue;
    }
    const kismi = Math.min(is.emanet, borc);
    if (kismi > 0 && cuzdanaGonder(is, cikis, s.k, kismi, "maas", an)) {
      is.emanet -= kismi;
      defterYaz(is, ay, "maas", -kismi, `${s.n}`);
    }
    bozulan++;
    sozlesmeBoz(is, s, ay);
    personelOlayi(is, `f${s.n}`, "olay.is.fesih", s.k.o, { ad: is.ad }, an);
    personelOlayi(is, `f${s.n}`, "olay.is.fesih.isveren", is.sahip.o, { ad: is.ad, calisan: s.k.ad }, an);
  }
  return bozulan;
}

export interface GecikenOdeme {
  odenen: number;
  /** Emanette karşılığı olmayan kısım: ödenmedi, işverenin siciline yazıldı. */
  kalan: number;
}

/**
 * Y7: sözleşme bitmeden (istifa, çıkarma, iflas, devralma) geciken ayın ücreti emanetten ödenir; yetmeyen kısım
 * işverenin siciline ödenmeyen ücret olarak yazılır. Borç yoksa undefined. İki taraf haber alır.
 */
export function gecikenOde(is: Isletme, s: Sozlesme, ay: number, an: number): GecikenOdeme | undefined {
  if (s.gm === undefined || s.k.t !== "oyuncu") return undefined;
  delete s.gm;
  let odenen = Math.min(is.emanet, s.m);
  if (odenen > 0 && !cuzdanaGonder(is, `${is.id}:geciken:${s.n}:${ay}`, s.k, odenen, "maas", an)) odenen = 0;
  is.emanet -= odenen;
  const kalan = s.m - odenen;
  if (odenen > 0) {
    defterYaz(is, ay, "maas", -odenen, `${s.n}`);
    personelOlayi(is, `o${s.n}:${ay}`, "olay.is.gecikenOdendi", s.k.o, { ad: is.ad, maas: odenen }, an);
  }
  if (kalan === 0) s.od++;
  else {
    is.sicil++;
    defterYaz(is, ay, "maasOdenmedi", 0, `${s.n}:${kalan}`);
    personelOlayi(is, `o${s.n}:${ay}`, "olay.is.gecikenKaldi", s.k.o, { ad: is.ad, maas: kalan }, an);
    personelOlayi(is, `o${s.n}:${ay}`, "olay.is.gecikenKaldi.isveren", is.sahip.o, { ad: is.ad, calisan: s.k.ad, maas: kalan }, an);
  }
  return { odenen, kalan };
}

/** Çıkış kutusunda `n` yeni akçe kaydına yer yok mu. */
const cikisDolu = (is: Isletme, n: number): boolean => is.cik.k.length + n > CIKIS_EN_COK;

function sozlesmeBoz(is: Isletme, s: Sozlesme, ay: number): void {
  s.d = "bozuldu";
  s.e = ay;
  delete s.vk;
  delete s.gm;
  is.sicil++;
  defterYaz(is, ay, "sozlesmeBozuldu", 0, `${s.n}:isveren`);
}

/**
 * İflas (GDD §17): mülk beyliğe döner (yerleşime "iflas" kaydı tapuyu boşaltır); sözleşmeler biter; kalan kasa ve
 * emanet sahibin cüzdanına aktarılır (kişisel varlık silinmez). Karakter, nam ve kişisel varlıklar yerinde kalır.
 */
export function iflasEt(is: Isletme, ay: number, an: number): void {
  if (is.durum !== "acik") return;
  is.durum = "iflas";
  for (const s of etkinler(is)) {
    gecikenOde(is, s, ay, an);
    s.d = "bitti";
    s.e = ay;
    delete s.vk;
  }
  is.tk = [];
  is.on = [];
  const kalan = is.kasa + is.emanet;
  if (kalan > 0 && cuzdanaGonder(is, `${is.id}:iflas:${is.ts}`, is.sahip, kalan, "iflas", an)) {
    is.kasa = 0;
    is.emanet = 0;
  }
  defterYaz(is, ay, "iflas", 0, `borc:${is.borc}`);
  cikisAc(is.cik, { i: `${is.id}:tapu:${is.ts}`, t: "iflas", h: is.yerlesim, a: 0, y: { isletme: is.id, ts: is.ts } }, an);
}

/** Kaçan ayları sırayla işler (çağrı başına sınırlı). */
export function ayIlerlet(is: Isletme, hedefAy: number, an: number): number {
  tezgahGocu(is);
  let n = 0;
  while (is.ay < hedefAy && n < AY_YETISTIR_EN_COK) {
    is.ay++;
    birAy(is, is.ay, an);
    n++;
  }
  return n;
}

// ── Sahip değişimi (devir) ve yerleşim yansısı ──

/**
 * Tapu sürümü yeniyse sahip değişir; sözleşmeler ve borç işletmeyle birlikte devredilir (önizlemede gösterildi).
 * Oyuncular arası devirde (`devir`; ekonomi denetimi B2) kasa ve emanet alıcıya geçmez: eski sahibin cüzdanına
 * çıkış kutusundan iade edilir (zorunlu sistem kaydı). Mirasta işletme kasasıyla vârise kalır.
 */
export function sahipDegis(is: Isletme, sahip: Kisi, ts: number, ay: number, an = 0, devir = false): boolean {
  if (ts <= is.ts) return false;
  const eski = is.sahip;
  const kalan = is.kasa + is.emanet;
  if (devir && is.durum === "acik" && kalan > 0 && eski.o !== sahip.o) {
    cikisAc(is.cik, { i: `${is.id}:devir:${ts}`, t: "cuzdana", h: is.yerlesim, a: kalan, y: { isletme: is.id, o: eski.o, h: eski.h, tutar: kalan, neden: "devir", ad: is.ad } }, an, Infinity);
    defterYaz(is, ay, "devirIade", -kalan, eski.o);
    is.kasa = 0;
    is.emanet = 0;
  }
  is.ts = ts;
  is.sahip = sahip;
  is.sm = {};
  is.stv = 0;
  is.tk = is.tk.filter((t) => t.hedef.o !== sahip.o);
  // Yeni sahip kendi çalışanıysa o sözleşme biter (sahip çalışan olamaz).
  for (const s of etkinler(is)) {
    if (s.k.t === "oyuncu" && s.k.o === sahip.o) {
      s.d = "bitti";
      s.e = ay;
    }
    delete s.vk;
    s.y = s.y.filter((y) => y !== "vekalet");
  }
  is.cek = [0, {}];
  defterYaz(is, ay, "devir", 0, sahip.o);
  return true;
}

/** Yerleşimin tapu defterine yansıyan özet (oda kataloğu, fiyat, kapasite, personel, teklifler). */
export function ayarYuku(is: Isletme) {
  return {
    isletme: is.id,
    ts: is.ts,
    durum: is.durum,
    ad: is.ad,
    seviye: seviye(is),
    kapasite: kapasite(is),
    fc: is.fc,
    kapi: is.kapi,
    /** Özel masa ücreti kademesi (sahip seçtiyse). */
    ...(is.mu !== undefined ? { mu: is.mu } : {}),
    /** Tezgâh modeli: itibar (R çarpanı), kalite toplamı (han K çarpanı), oyuncu çalışanların yetkileri (depo/raf). */
    it: Math.round(is.it),
    kq: kalite(is).toplam,
    py: etkinler(is).flatMap((s) => (s.k.t === "oyuncu" ? [[s.k.o, yetkiDurumu(is, s.k.o, is.ay).yetkiler] as [string, Yetki[]]] : [])),
    po: etkinler(is).flatMap((s) => (s.k.t === "oyuncu" ? [s.k.o] : [])),
    /** Dilim 3 kanca kişi kuralı (mulk/kanca.ts kancaKisileri): oyuncu çalışanların sözleşme başlangıç ayı. */
    pb: etkinler(is).flatMap((s) => (s.k.t === "oyuncu" ? [[s.k.o, s.b] as [string, number]] : [])),
    pn: etkinler(is).flatMap((s) => (s.k.t === "npc" ? [s.k.n] : [])),
    to: is.tk.map((t) => t.hedef.o),
    /**
     * Atölye (Dilim 2): ne = emek veren NPC (maaşı tabanda ve emanetten karşılanıyor), nt = maaşı tabanda olan bütün
     * NPC sözleşmeleri (nt − ne: maaşı emanetten karşılanmadığı için emek vermeyen; dökümde gösterilir).
     */
    ...(is.tur === "atolye" ? (({ toplam, maasli }) => ({ ne: maasli, nt: toplam }))(npcEmekSayisi(is)) : {}),
  };
}
export type AyarYuku = ReturnType<typeof ayarYuku>;

/** Yansı değiştiyse yeni sürümle çıkış kutusuna koyar (bekleyen eski yansı düşer: yalnız sonuncusu anlamlıdır). */
export function ayarGonder(is: Isletme, an: number): void {
  const yuk = ayarYuku(is);
  const metin = JSON.stringify(yuk);
  if (metin === is.sa) return;
  is.sa = metin;
  is.as++;
  is.cik.k = is.cik.k.filter((k) => k.t !== "ayar");
  cikisAc(is.cik, { i: `${is.id}:ayar:${is.as}`, t: "ayar", h: is.yerlesim, a: 0, y: { ...yuk, as: is.as } }, an);
}

/** Uçuştaki (yerleşime gönderilmiş, onaylanmamış) akçe: değişmez denetimi. */
export function ucustaki(is: Isletme): number {
  return bekleyenToplam(is.cik);
}

// ── Görünümler ──

export function devirOnizleme(is: Isletme) {
  return {
    surum: is.ts,
    isletme: is.id,
    sahip: { id: is.sahip.o, ad: is.sahip.ad },
    kasa: is.kasa,
    emanet: is.emanet,
    /** B2: devirde kasa ve emanet satıcıya iade edilir, alıcıya geçmez. */
    kasaSaticiya: true,
    borc: is.borc,
    borcAy: is.borcAy,
    iflasEsigi: IFLAS_BORC_AY,
    maasYuku: maasYuku(is),
    sozlesmeler: etkinler(is).map(sozlesmeGorunumu),
    sicil: is.sicil,
    itibar: Math.round(is.it),
    seviye: SEVIYELER[seviye(is)],
    bekleyenTransfer: ucustaki(is),
  };
}

export function seviyeGorunumu(is: Isletme) {
  const p = seviyePuani(is);
  const s = seviyeSirasi(p.puan);
  return { ad: SEVIYELER[s], sira: s, puan: p.puan, dokum: p.dokum, sonrakiEsik: SEVIYE_ESIKLERI[s + 1] ?? null };
}

/** Panel (GDD §17 Yönetim paneli): yetkiye göre. Dışarıdan bakan yalnız vitrin görür. */
export function panel(is: Isletme, o: string, ay: number, an: number) {
  const d = yetkiDurumu(is, o, ay);
  const vitrin = {
    id: is.id,
    tur: is.tur,
    ad: is.ad,
    durum: is.durum,
    sahip: { id: is.sahip.o, ad: is.sahip.ad },
    seviye: seviyeGorunumu(is),
    itibar: Math.round(is.it),
    kapasite: kapasite(is),
    tezyin: is.tz,
    fiyatCarpani: is.fc,
    kapi: is.kapi,
    ...(is.tur === "han" ? { masaUcreti: { kademe: is.mu ?? VARSAYILAN_KADEME, tutarlar: [...MASA_UCRETLERI] } } : {}),
  };
  // Kendisine gelen iş teklifi (yalnız muhatabı görür): rol, ücret ve işverenin ilk aylığı emanette tutup tutmadığı.
  const tk = is.tk.find((x) => x.hedef.o === o && ay - x.ay < TEKLIF_SURE_AY);
  const teklifim: { teklifim?: { rol: Rol; maas: number; kalanAy: number; emanetVar: boolean; sicil: number } } = tk ? { teklifim: { rol: tk.r, maas: tk.m, kalanAy: TEKLIF_SURE_AY - (ay - tk.ay), emanetVar: is.emanet >= maasYuku(is) + tk.m, sicil: is.sicil } } : {};
  if (!d.konum) return { isletme: vitrin, konum: null, yetkiler: [], ...teklifim };
  const yonetici = yonetir(d);
  const kasaGorur = yonetici || d.yetkiler.includes("kasa");
  const bugun = gunlukCekim(is, o, an);
  return {
    isletme: {
      ...vitrin,
      ...(kasaGorur ? { kasa: is.kasa, emanet: is.emanet, borc: is.borc, borcAy: is.borcAy, defter: is.df } : {}),
      maasYuku: maasYuku(is),
      kalite: kalite(is),
      npcGeliri: npcGeliri(is),
      bakim: bakim(is),
      personel: etkinler(is).map(sozlesmeGorunumu),
      ...(yonetici ? { teklifler: is.tk.map(hedefGorunumu), oneriler: is.on.map(hedefGorunumu), sicil: is.sicil, izleme: { ay: is.iz.ay, bayrakli: is.iz.b, musteri: is.iz.s.length, inceleme: is.iz.in } } : {}),
      cekim: { bugun, tavan: d.konum === "sahip" ? SAHIP_GUNLUK_CEKIM : CALISAN_GUNLUK_CEKIM },
      tezyinKalan: Math.max(0, TEZYIN_DEGISIM_EN_COK - is.tzSay),
      adUcretsizKalan: Math.max(0, AD_UCRETSIZ_DEGISIM - is.adSay),
    },
    konum: d.konum,
    yetkiler: d.yetkiler,
  };
}
