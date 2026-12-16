// Ortak dertler (Ek A §3.4, E6): kıtlık, haydut tehdidi, salgın, hasat gibi bölge olaylarında farklı meslekler farklı
// katkı verir. Kıtlık ve haydut Faz 5 kasaba tetiklerinden (arka-plan.ts) açılır; hasat her yıl Eylül'de, salgın
// düşük olasılıkla (tohumlu). Katkı EŞZAMANLI ÇEVRİMİÇİ GEREKTİRMEZ: derdin açık penceresi boyunca (en az birkaç gerçek
// gün) istenen an yapılır. Katkılar "Ortak Dert Defteri"nde isimle anılır (statik liste). NPC halkı her ay taban katkı
// verir: hiçbir dert tek oyuncunun çevrimiçi olmasına bağlı değildir.
// - Eşik karşılanırsa dert başarılır: kasaba tetiği hemen söner (etki hafifler), ilgili gösterge biraz artar.
// - Karşılanmazsa yalnız bölge göstergesi (arz ya da moral) düşer; tabanlı (D-35). Oyuncu karakteri ceza görmez.
// - Kişi başı katkı sayısı tavanlı; nam ve gönül ödülü dert başına tek sefer (izi defterde). Akçe verilmez.
// Saf fonksiyonlar.

import { MALLAR, malBul, type MalId } from "../icerik/mallar.ts";
import type { MeslekId } from "../icerik/meslekler.ts";
import { takvim } from "../saat.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { arkaPlanAl, tetikSurer, type KasabaTetigi } from "./arka-plan.ts";
import { etkinMi } from "./gundem.ts";
import { halDegistir } from "./hal.ts";
import { hanedanKasabasi, olduMu } from "./hanedan.ts";
import { namEkle, takatHarca, type Nam } from "./karakter.ts";
import { mesrepEtkisi } from "./mesrep.ts";
import { hakAcik, hizmetAcik } from "./beceri-etki.ts";
import { esyaKilidi } from "./kalite.ts";
import { envanterEkle } from "./npc-taban.ts";
import { oyuncuRef } from "./ortak.ts";
import { tohumlu } from "./rastgele.ts";
import { gostergeDegistir, toplulukAl, type Gosterge, type ToplulukKaydi } from "./topluluk-kayit.ts";
import type { Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

export const DERT_TURLERI = ["kitlik", "haydut", "salgin", "hasat"] as const;
export type DertTuru = (typeof DERT_TURLERI)[number];
export const KATKI_TURLERI = ["erzak", "malzeme", "alet", "bakim", "nobet", "kayit", "tedarik", "moral", "elEmegi"] as const;
export type KatkiTuru = (typeof KATKI_TURLERI)[number];

/** [PARAMETRE] Mal katkıları ve kabul edilen mallar (puan = mal taban değeri × adet). */
export const KATKI_MALLARI: Readonly<Partial<Record<KatkiTuru, readonly MalId[]>>> = {
  erzak: ["tahil", "bugday", "bakla", "et", "ekmek", "un", "corba", "kuruEt", "peksimet", "pastirma", "zahire", "erzakSandigi"],
  malzeme: ["odun", "sertOdun", "kereste", "tas", "kiris", "kesmeTas", "bez", "kece", "deri", "cadir"],
  alet: ["alet", "nal", "civi", "bicak", "mizrak", "kalkan", "kilic"],
};
/** [PARAMETRE] Emek katkıları: hangi meslek verir ("elEmegi" herkese açık; "nobet" gözü pek meşrepte de açık). */
export const MESLEK_KATKI: Readonly<Record<MeslekId, KatkiTuru>> = {
  ciftci: "erzak",
  asci: "erzak",
  hanci: "erzak",
  oduncu: "malzeme",
  marangoz: "malzeme",
  dokumaci: "malzeme",
  demirci: "alet",
  sifaci: "bakim",
  asker: "nobet",
  katip: "kayit",
  divan: "kayit",
  tuccar: "tedarik",
  ozan: "moral",
  arabulucu: "moral",
};
/** [PARAMETRE] Derde göre katkı çarpanı (listede olmayan katkı ORTAK_DERT_DIGER_CARPANI ile sayılır). */
export const DERT_CARPAN: Readonly<Record<DertTuru, Readonly<Partial<Record<KatkiTuru, number>>>>> = {
  kitlik: { erzak: 1.5, tedarik: 1.5, bakim: 1, kayit: 1, moral: 1 },
  haydut: { nobet: 1.5, alet: 1.5, kayit: 1, tedarik: 1 },
  salgin: { bakim: 1.5, erzak: 1, kayit: 1, moral: 1 },
  hasat: { elEmegi: 1.5, alet: 1, tedarik: 1, erzak: 1 },
};
export const ORTAK_DERT_DIGER_CARPANI = 0.5;
/** [PARAMETRE] Emek puanı: taban + meslek kademesi × artış; el emeği sabit. */
export const EMEK_PUAN_TABAN = 6;
export const EMEK_PUAN_KADEME = 2;
export const EL_EMEGI_PUAN = 4;
/** [PARAMETRE] Katkı bedeli (takat), kişi başı dert başına katkı tavanı, katkı başına mal adedi tavanı. */
export const ORTAK_DERT_TAKAT = 1;
export const ORTAK_DERT_KISI_EN_COK = 3;
export const ORTAK_DERT_ADET_EN_COK = 10;
/** [PARAMETRE] Eşik = taban + etkin oyuncu başı (açılışta sabitlenir), tavanlı; NPC halkının aylık taban katkısı. */
export const ORTAK_DERT_ESIK_TABAN = 40;
export const ORTAK_DERT_ESIK_KISI = 15;
export const ORTAK_DERT_ESIK_TAVAN = 200;
export const ORTAK_DERT_NPC_AYLIK = 8;
/**
 * [PARAMETRE] Kanca partisi 2 `hak:ortakDertCagrisi` (hancı, han meclisi 1): yerleşimde bu hakkı bilen yaşayan bir sakin
 * varsa halkın aylık katkısına bu kadar eklenir (hanın çağrısı halkı toplar; kaç hancı olursa olsun bir kez, akçe yok).
 */
export const ORTAK_DERT_CAGRI_EK = 4;
/** [PARAMETRE] Açık pencere en az (ay; 12 gerçek saat = 1 ay); hasat ayı ve süresi; salgın olasılığı ve aralığı. */
export const ORTAK_DERT_PENCERE_EN_AZ = 4;
export const HASAT_AYI = 9;
export const HASAT_SURESI = 4;
export const SALGIN_ORANI = 0.03;
export const SALGIN_SURESI = 4;
export const SALGIN_ARALIK = 12;
/** [PARAMETRE] Sonuç: hangi gösterge, başarıda artış, başarısızlıkta düşüş (tabanlı, D-35). */
export const DERT_GOSTERGE: Readonly<Record<DertTuru, Gosterge>> = { kitlik: "arz", hasat: "arz", haydut: "moral", salgin: "moral" };
export const DERT_BASARI_ARTIS = 5;
export const DERT_BASARISIZ_DUSUS = 10;
/** [PARAMETRE] İlk katkının tek seferlik ödülü: gönül ve nam (aylık nam tavanı da uygulanır). */
/**
 * [PARAMETRE] Kanca partisi 2 (hak s–z): derde göre katkıyı güçlendiren haklar. Hak sahibine o katkı türü açılır ve
 * o dertte verdiği her katkıya +`puan` (çarpandan sonra; dökümde "ortakDert.puan.hak"). Puan yalnız ortak eşiği
 * doldurur: akçe yok, ödül (gönül + nam) yine dert başına tek sefer. Salgında şifacının darüşşifa katkısı; haydut
 * yolunda askerin yol devriyesi ve tüccarın yol eminliği.
 */
export const DERT_HAK_EKI: Readonly<Record<string, { dert: DertTuru; katki: KatkiTuru; puan: number }>> = {
  "salginKatkisi": { dert: "salgin", katki: "bakim", puan: 6 },
  "yolDevriyesi": { dert: "haydut", katki: "nobet", puan: 6 },
  "yolEmini": { dert: "haydut", katki: "tedarik", puan: 4 },
};
/**
 * [PARAMETRE] Kanca partisi 2: `zahireAlimi` (divan, "hazineden zahire alımı"). Kasabada hakkı açık yaşayan bir sakin
 * varsa açık kıtlık derdine ay dönümünde hazine bir kez bu kadar akçelik zahire alır (puan = akçe, mal katkısıyla aynı
 * ölçü). Akçe hazineden dünyaya çıkar (NPC pazarı); kimseye geçmez. Hazine yetmezse alım olmaz.
 */
export const ZAHIRE_ALIM_AKCE = 30;
/**
 * [PARAMETRE] Denetim eki: NPC halkı (hancı çağrısı dahil) ve hazine zahiresinin derde toplam katkısı eşiğin en çok bu
 * yüzdesi (aşağı yuvarlanır); dert en az bir oyuncu katkısı olmadan başarılamaz (kendiliğinden başarı yok).
 */
export const ORTAK_DERT_KAMU_YUZDE = 50;

/** Derdin NPC + hazine katkısı için kalan pay (puan). */
export function kamuPayiKalan(d: Pick<OrtakDert, "es" | "np" | "za">): number {
  return Math.max(0, Math.floor((d.es * ORTAK_DERT_KAMU_YUZDE) / 100) - d.np - (d.za ?? 0));
}

/** Dert başarılı sayılır mı: eşik doldu ve en az bir oyuncu katkısı var. */
export function dertBasarili(d: Pick<OrtakDert, "pu" | "es" | "k" | "ks">): boolean {
  return d.pu >= d.es && (d.k.length > 0 || Object.keys(d.ks ?? {}).length > 0);
}
export const ORTAK_DERT_GONUL = 3;
export const ORTAK_DERT_NAM = 1;
export const DERT_NAM: Readonly<Record<DertTuru, Nam>> = { kitlik: "comertlik", hasat: "caliskanlik", haydut: "mertlik", salgin: "dindarlik" };
/**
 * [PARAMETRE] Kanca partisi 2 (hak f–k), derdi hafifleten haklar. Hiçbiri akçe, nam ya da gönül vermez; yalnız derdin
 * eşiğini, penceresini ya da göstergeyi değiştirir (dökümde `esikDokum` ve katkı yanıtında görünür).
 * - Önderlik (açılışta; yaşayan bir sakinde açıksa): "senin önderliğinde katkı eşiği düşük açılır".
 * - Buyruk (`kapiKapama`, `karantina`): hakkı olan ilk katkısında buyruk yazılır, eşik bir kez düşer.
 * - Toplam eşik indirimi açılış (ham) eşiğinin DERT_ESIK_INDIRIM_TAVAN yüzdesini aşmaz.
 */
export const DERT_ONDERLIK: Readonly<Partial<Record<DertTuru, string>>> = { haydut: "haydutOnderligi", kitlik: "kitlikOnderligi" };
export const DERT_ONDERLIK_INDIRIM = 20;
export const DERT_BUYRUK: Readonly<Partial<Record<DertTuru, string>>> = { haydut: "kapiKapama", salgin: "karantina" };
export const DERT_BUYRUK_INDIRIM = 15;
export const DERT_ESIK_INDIRIM_TAVAN = 30;
/** [PARAMETRE] Gözcülük `hazirlikPenceresi`: yaklaşan tehdidin (haydut) penceresi açılışta bu kadar ay uzar. */
export const DERT_HAZIRLIK: Readonly<Partial<Record<DertTuru, string>>> = { haydut: "hazirlikPenceresi" };
export const DERT_HAZIRLIK_AY = 1;
/**
 * [PARAMETRE] `kitlikBagisi`: kıtlık derdine erzak sandığı bağışı Erzak'a (arz göstergesi) da yazar: sandık başına bu
 * kadar, katkı başına en çok BAGIS_ARZ_EN_COK (kişi başı katkı tavanı ORTAK_DERT_KISI_EN_COK ayrıca geçerli).
 */
export const BAGIS_MALI: MalId = "erzakSandigi";
export const BAGIS_ARZ = 1;
export const BAGIS_ARZ_EN_COK = 2;
/** [PARAMETRE] Tutulan kapanmış dert ve defter satırı sayısı. */
export const ORTAK_DERT_TUTULAN = 6;
export const DEFTER_EN_COK = 60;

/** Defter satırı: oyuncu, ad, verdiği katkı türleri, katkı sayısı, puan. */
export interface DertKatkisi {
  o: string;
  ad: string;
  t: KatkiTuru[];
  n: number;
  p: number;
}

export interface OrtakDert {
  i: number;
  t: DertTuru;
  /** Açılış ve son açık ay (dahil). */
  ac: number;
  bt: number;
  /** Eşik ve toplanan puan (oyuncu + NPC halkı). */
  es: number;
  pu: number;
  /** NPC halkının katkısı (puan). */
  np: number;
  /** Bunun hancı çağrısıyla (`ortakDertCagrisi`) gelen kısmı (eski kayıtta yok). */
  nc?: number;
  d: "acik" | "basardi" | "basarisiz";
  ka?: number;
  k: DertKatkisi[];
  /** Kişi → katkı sayısı (defter DEFTER_EN_COK ile kırpılsa da tavan ve tek sefer ödül bundan; eski kayıtta yok). */
  ks?: Record<string, number>;
  /** Canlı etkinliğin açtığı dert: etkinlik kimliği (başarısızlıkta gösterge düşmez; etkinlik bitince kapanır). */
  e?: string;
  /** Kanca partisi 2: hazinenin bu derde yaptığı zahire alımı (akçe; tek sefer izi). */
  za?: number;
  /** Kanca partisi 2: ham (açılış) eşiği ve eşik/pencere kalemleri [kanca, fark, kişi adı] (döküm; yoksa indirim yok). */
  eh?: number;
  ei?: [kanca: string, d: number, ad: string][];
  /** Buyruğu yazanın yerel kimliği (dert başına bir kez). */
  bu?: string;
}

/** Yaşayan, hakkı açık ilk sakin (kimlik sırasıyla; deterministik). */
function hakSahibi(k: Kasaba, hak: string): Karakter | undefined {
  return [...k.kar.values()].filter((c) => !olduMu(c) && hakAcik(c, hak)).sort((a, b) => (a.o < b.o ? -1 : a.o > b.o ? 1 : 0))[0];
}

/** Eşik indirimi (yüzde, ham eşikten) uygular; toplam tavanı aşan kısım kırpılır. Uygulanan indirimi döndürür. */
function esikIndir(d: OrtakDert, kanca: string, yuzde: number, ad: string): number {
  const ham = (d.eh ??= d.es);
  const once = ham - d.es;
  const tavan = Math.floor((ham * DERT_ESIK_INDIRIM_TAVAN) / 100);
  const fark = Math.max(0, Math.min(Math.round((ham * yuzde) / 100), tavan - once));
  d.es -= fark;
  (d.ei ??= []).push([kanca, -fark, ad]);
  return fark;
}

const derttenTetik = (t: DertTuru): KasabaTetigi | undefined => (t === "kitlik" || t === "haydut" ? t : undefined);

function etkinSayisi(k: Kasaba, ay: number): number {
  let n = 0;
  for (const s of k.sakin) {
    const c = k.kar.get(s.o);
    if (c && !olduMu(c) && etkinMi(c, ay)) n++;
  }
  return n;
}

function dertAc(k: Kasaba, tl: ToplulukKaydi, t: DertTuru, ay: number, sure: number): OlayTaslagi {
  const es = Math.min(ORTAK_DERT_ESIK_TAVAN, ORTAK_DERT_ESIK_TABAN + ORTAK_DERT_ESIK_KISI * etkinSayisi(k, ay));
  const d: OrtakDert = { i: tl.on++, t, ac: ay, bt: ay + Math.max(sure, ORTAK_DERT_PENCERE_EN_AZ) - 1, es, pu: 0, np: 0, d: "acik", k: [] };
  const onder = DERT_ONDERLIK[t];
  const o = onder ? hakSahibi(k, onder) : undefined;
  if (onder && o) esikIndir(d, onder, DERT_ONDERLIK_INDIRIM, o.ad);
  const hazirlik = DERT_HAZIRLIK[t];
  const g = hazirlik ? hakSahibi(k, hazirlik) : undefined;
  if (hazirlik && g) {
    d.bt += DERT_HAZIRLIK_AY;
    (d.ei ??= []).push([hazirlik, DERT_HAZIRLIK_AY, g.ad]);
  }
  tl.od.push(d);
  return { t: "ortakDert", w: "", h: "", g: "", n: 6, k: "olay.ortakDert.acildi", p: { dert: t, esik: es, bitis: d.bt } };
}

function kapat(k: Kasaba, tl: ToplulukKaydi, d: OrtakDert, ay: number, basardi: boolean): OlayTaslagi {
  d.d = basardi ? "basardi" : "basarisiz";
  d.ka = ay;
  const g = DERT_GOSTERGE[d.t];
  // Etkinlik derdi kayıp cezası taşımaz: başarısız ya da erken biterse gösterge düşmez.
  const fark = basardi ? gostergeDegistir(tl, g, DERT_BASARI_ARTIS) : d.e ? 0 : gostergeDegistir(tl, g, -DERT_BASARISIZ_DUSUS);
  const tetik = derttenTetik(d.t);
  if (basardi && tetik) {
    const ap = arkaPlanAl(k);
    if (tetikSurer(ap, tetik, ay)) ap.tt[tetik] = ay;
  }
  return {
    t: "ortakDert",
    w: "",
    h: "",
    g: "",
    n: 6,
    k: basardi ? "olay.ortakDert.basardi" : "olay.ortakDert.basarisiz",
    p: { dert: d.t, puan: d.pu, esik: d.es, katilan: d.k.length, gosterge: g, fark },
  };
}

/** [PARAMETRE] Topluluk kaydında tutulan, derdi açılmış etkinlik kimliği sayısı (aynı etkinlik iki kez dert açmaz). */
export const ETKINLIK_DERT_IZ = 20;

/**
 * Canlı etkinlik dertleri (src/etkinlik/): etkin etkinliğin derdi bir kez açılır (aynı türde açık dert varsa ona
 * katılır, ikincisi açılmaz); etkinliği biten ya da durdurulan açık dert hemen kapanır (eşik tuttuysa başarı, tutmadıysa
 * gösterge düşmeden). `sureAy` etkinliğin kalan süresidir (oyun ayı); pencere en az ORTAK_DERT_PENCERE_EN_AZ.
 */
export function etkinlikDertleri(k: Kasaba, ay: number, etkin: readonly { id: string; dert: DertTuru; sureAy: number }[]): OlayTaslagi[] {
  const olaylar: OlayTaslagi[] = [];
  if (!k.tl && etkin.length === 0) return olaylar;
  const tl = toplulukAl(k);
  const idler = new Set(etkin.map((e) => e.id));
  for (const d of tl.od) {
    if (d.d === "acik" && d.e && !idler.has(d.e)) olaylar.push(kapat(k, tl, d, ay, dertBasarili(d)));
  }
  const iz = (tl.ea ??= []);
  for (const e of etkin) {
    if (iz.includes(e.id)) continue;
    iz.push(e.id);
    if (tl.od.some((d) => d.d === "acik" && d.t === e.dert)) continue;
    olaylar.push(dertAc(k, tl, e.dert, ay, e.sureAy));
    tl.od.at(-1)!.e = e.id;
  }
  if (iz.length > ETKINLIK_DERT_IZ) tl.ea = iz.slice(-ETKINLIK_DERT_IZ);
  return olaylar;
}

/** Ay dönümü: yeni dertler, NPC halkının katkısı, süresi dolanların kapanışı. */
export function ortakDertDonumu(k: Kasaba, ay: number): OlayTaslagi[] {
  const tl = toplulukAl(k);
  const olaylar: OlayTaslagi[] = [];
  const acikTur = (t: DertTuru) => tl.od.some((d) => d.d === "acik" && d.t === t);
  const ap = arkaPlanAl(k);
  for (const t of ["kitlik", "haydut"] as const) {
    if (tetikSurer(ap, t, ay) && !acikTur(t)) olaylar.push(dertAc(k, tl, t, ay, (ap.tt[t] ?? ay) - ay + 1));
  }
  if (takvim(ay).ay === HASAT_AYI && !acikTur("hasat")) olaylar.push(dertAc(k, tl, "hasat", ay, HASAT_SURESI));
  if (!acikTur("salgin") && ay - (tl.ss ?? -1e9) >= SALGIN_ARALIK && tohumlu("salgin", k.y, ay)() < SALGIN_ORANI) {
    tl.ss = ay;
    olaylar.push(dertAc(k, tl, "salgin", ay, SALGIN_SURESI));
  }
  const cagri = k.sakin.some((s) => {
    const c = k.kar.get(s.o);
    return !!c && !olduMu(c) && hakAcik(c, "ortakDertCagrisi");
  })
    ? ORTAK_DERT_CAGRI_EK
    : 0;
  for (const d of tl.od) {
    if (d.d !== "acik") continue;
    const z = zahireAlimi(k, d);
    if (z) olaylar.push(z);
    if (d.ac < ay) {
      // Denetim eki: NPC halkı + çağrı kamu payına sığan kadar (önce halkın tabanı, sonra çağrı eki).
      const oda = kamuPayiKalan(d);
      const halk = Math.min(ORTAK_DERT_NPC_AYLIK, oda);
      const ekCagri = Math.min(cagri, oda - halk);
      d.np += halk + ekCagri;
      d.pu += halk + ekCagri;
      if (ekCagri) d.nc = (d.nc ?? 0) + ekCagri;
    }
    if (dertBasarili(d)) olaylar.push(kapat(k, tl, d, ay, true));
    else if (ay > d.bt) olaylar.push(kapat(k, tl, d, ay, false));
  }
  const kapali = tl.od.filter((d) => d.d !== "acik");
  if (kapali.length > ORTAK_DERT_TUTULAN) {
    const sil = new Set(kapali.slice(0, kapali.length - ORTAK_DERT_TUTULAN));
    tl.od = tl.od.filter((d) => !sil.has(d));
  }
  return olaylar;
}

/** Yerleşimde (sakin listesinde) hakkı açık yaşayan bir oyuncu var mı (ay dönümünde bütün sakinler yüklüdür). */
export function kasabadaHakVar(k: Pick<Kasaba, "sakin" | "kar">, hak: string): boolean {
  return k.sakin.some((s) => {
    const c = k.kar.get(s.o);
    return !!c && !olduMu(c) && hakAcik(c, hak);
  });
}

/** Kıtlık derdine hazinenin zahire alımı (tek sefer; hakkı açık yaşayan sakin ve yeterli hazine şartı). */
function zahireAlimi(k: Kasaba, d: OrtakDert): OlayTaslagi | undefined {
  if (d.t !== "kitlik" || d.za !== undefined) return undefined;
  if (!kasabadaHakVar(k, "zahireAlimi")) return undefined;
  const hazine = hanedanKasabasi(k);
  if (hazine.hz < ZAHIRE_ALIM_AKCE) return undefined;
  // Denetim eki: zahire kamu payına sığan kadar alınır (puan = akçe); pay doluysa hazineden akçe çıkmaz.
  const akce = Math.min(ZAHIRE_ALIM_AKCE, kamuPayiKalan(d));
  if (akce <= 0) return undefined;
  hazine.hz -= akce;
  d.za = akce;
  d.pu += akce;
  return { t: "ortakDert", w: "", h: "", g: "", n: 4, k: "olay.ortakDert.zahireAlimi", p: { dert: d.t, akce, puan: akce } };
}

/** Oyuncunun ana mesleği ve o meslekteki kademesi. */
function anaMeslek(kar: Karakter): { m: MeslekId | undefined; kd: number } {
  const m = kar.ms?.a || undefined;
  return { m, kd: m ? (kar.ms?.s[m]?.kd ?? 0) : 0 };
}

/** Oyuncunun bu derde verebileceği katkılar (görünüm): mal katkıları herkese açık, emek mesleğe bağlı. */
export function uygunKatkilar(kar: Karakter): KatkiTuru[] {
  const { m } = anaMeslek(kar);
  const liste = new Set<KatkiTuru>(["erzak", "malzeme", "alet", "elEmegi"]);
  if (m && m !== "asker") liste.add(MESLEK_KATKI[m]);
  // Asker nöbeti, mesleği ne olursa olsun ilgili beceri hizmetini öğrenenlere açılır.
  if (hizmetAcik(kar, "nobet") || mesrepEtkisi(kar, "nobet") > 0) liste.add("nobet");
  // Ozanın türkü hizmeti, ana mesleği farklı olan oyuncuya da salgın/hasat moral desteği açar.
  if (hizmetAcik(kar, "turku")) liste.add("moral");
  // Kanca partisi 2: derde katkı hakları katkı türünü de açar (yol devriyesi nöbet, yol emini tedarik, salgın bakım).
  for (const [hak, x] of Object.entries(DERT_HAK_EKI)) if (hakAcik(kar, hak)) liste.add(x.katki);
  return KATKI_TURLERI.filter((t) => liste.has(t));
}

export const carpanBul = (d: DertTuru, t: KatkiTuru): number => DERT_CARPAN[d][t] ?? ORTAK_DERT_DIGER_CARPANI;

/** POST /v1/ortak-dert {dert, katki, mal?, adet?}: katkı (istekNo kabukta). Ödül tek sefer; akçe yok. */
export function ortakDertKatki(k: Kasaba, kar: Karakter, govde: Record<string, unknown>, ay: number): Sonuc<{ yanit: Record<string, unknown>; olaylar: OlayTaslagi[] }> {
  const tl = toplulukAl(k);
  const id = typeof govde.dert === "number" ? govde.dert : typeof govde.dert === "string" ? Number(govde.dert.replace(/^d/, "")) : NaN;
  const d = tl.od.find((x) => x.i === id);
  if (!d) return hata("dert_yok");
  if (d.d !== "acik") return hata("dert_kapandi");
  const tur = govde.katki;
  if (typeof tur !== "string" || !(KATKI_TURLERI as readonly string[]).includes(tur)) return hata("katki_gecersiz");
  const katki = tur as KatkiTuru;
  if (!uygunKatkilar(kar).includes(katki)) return hata("katki_gecersiz");
  const satir = d.k.find((x) => x.o === kar.o);
  const sayi = d.ks?.[kar.o] ?? satir?.n ?? 0;
  if (sayi >= ORTAK_DERT_KISI_EN_COK) return hata("katki_siniri");
  const mallar = KATKI_MALLARI[katki];
  const kalemler: { k: string; d: number; p?: Record<string, string | number> }[] = [];
  let ham: number;
  let mal: MalId | undefined;
  let adet = 0;
  if (mallar) {
    mal = malBul(govde.mal);
    adet = typeof govde.adet === "number" && Number.isInteger(govde.adet) ? govde.adet : 0;
    if (!mal || !mallar.includes(mal) || adet < 1 || adet > ORTAK_DERT_ADET_EN_COK) return hata("katki_gecersiz");
    if ((kar.ev?.[mal] ?? 0) < adet) return hata("mal_yok");
    const kilit = esyaKilidi(kar, { [mal]: adet });
    if (kilit) return hata(kilit);
    ham = MALLAR[mal].taban * adet;
    kalemler.push({ k: "ortakDert.puan.mal", d: ham, p: { mal, adet, taban: MALLAR[mal].taban } });
  } else if (katki === "elEmegi") {
    ham = EL_EMEGI_PUAN;
    kalemler.push({ k: "ortakDert.puan.elEmegi", d: ham });
  } else {
    const kd = anaMeslek(kar).kd;
    ham = EMEK_PUAN_TABAN + EMEK_PUAN_KADEME * kd;
    kalemler.push({ k: "ortakDert.puan.emek", d: EMEK_PUAN_TABAN }, ...(kd ? [{ k: "ortakDert.puan.kademe", d: EMEK_PUAN_KADEME * kd, p: { kademe: kd } }] : []));
  }
  const carpan = carpanBul(d.t, katki);
  let puan = Math.max(1, Math.round(ham * carpan));
  if (puan !== ham) kalemler.push({ k: "ortakDert.puan.carpan", d: puan - ham, p: { carpan, dert: d.t } });
  for (const [hak, x] of Object.entries(DERT_HAK_EKI)) {
    if (x.dert !== d.t || x.katki !== katki || !hakAcik(kar, hak)) continue;
    puan += x.puan;
    kalemler.push({ k: "ortakDert.puan.hak", d: x.puan, p: { hak } });
  }
  if (!takatHarca(kar, ay, ORTAK_DERT_TAKAT)) return hata("takat_yok");
  if (mal) envanterEkle(kar, mal, -adet);
  // Kanca partisi 2: asayiş buyruğu (eşik bir kez düşer) ve kıtlık bağışı (erzak sandığı Erzak'a yazar).
  const buyrukHak = DERT_BUYRUK[d.t];
  let buyruk: { hak: string; esik: number } | undefined;
  if (buyrukHak && !d.bu && hakAcik(kar, buyrukHak)) {
    d.bu = kar.o;
    buyruk = { hak: buyrukHak, esik: -esikIndir(d, buyrukHak, DERT_BUYRUK_INDIRIM, kar.ad) };
  }
  let bagis: { arz: number } | undefined;
  if (d.t === "kitlik" && mal === BAGIS_MALI && hakAcik(kar, "kitlikBagisi")) {
    bagis = { arz: gostergeDegistir(tl, "arz", Math.min(BAGIS_ARZ_EN_COK, BAGIS_ARZ * adet)) };
  }
  const olaylar: OlayTaslagi[] = [];
  const odul: { gonul?: number; nam?: Partial<Record<Nam, number>> } = {};
  (d.ks ??= {})[kar.o] = sayi + 1;
  if (sayi === 0) {
    const g = halDegistir(kar, ay, { gonul: ORTAK_DERT_GONUL }, "hal.neden.ortakDert").gonul;
    if (g) odul.gonul = g;
    const n = namEkle(kar, ay, DERT_NAM[d.t], ORTAK_DERT_NAM);
    if (n) odul.nam = { [DERT_NAM[d.t]]: n };
    if (!satir && d.k.length < DEFTER_EN_COK) d.k.push({ o: kar.o, ad: kar.ad, t: [katki], n: 1, p: puan });
  } else if (satir) {
    satir.n++;
    satir.p += puan;
    if (!satir.t.includes(katki)) satir.t.push(katki);
  }
  d.pu += puan;
  let basardi = false;
  if (d.pu >= d.es) {
    olaylar.push(kapat(k, tl, d, ay, true));
    basardi = true;
  } else {
    olaylar.push({ t: "ortakDert", w: kar.o, h: "", g: kar.o, n: 3, k: "olay.ortakDert.katki", p: { kisi: oyuncuRef(kar), dert: d.t, katki, puan } });
  }
  return basarili({
    yanit: {
      dert: dertGorunumu(d, kar),
      katki: { tur: katki, puan, dokum: { toplam: puan, kalemler } },
      odul,
      basardi,
      ...(buyruk ? { buyruk } : {}),
      ...(bagis ? { bagis } : {}),
    },
    olaylar,
  });
}

/** Tek dert görünümü: eşik, puan, pencere, katkı çarpanları, defter (isim + katkı türleri), benim satırım. */
export function dertGorunumu(d: OrtakDert, kar?: Karakter) {
  const ben = kar ? d.k.find((x) => x.o === kar.o) : undefined;
  return {
    id: `d${d.i}`,
    tur: d.t,
    durum: d.d,
    acilis: d.ac,
    bitis: d.bt,
    esik: d.es,
    puan: d.pu,
    halk: d.np,
    ...(d.nc ? { halkCagri: d.nc } : {}),
    carpanlar: Object.fromEntries(KATKI_TURLERI.map((t) => [t, carpanBul(d.t, t)])),
    defter: d.k.map((x) => ({ id: x.o, ad: x.ad, katkilar: x.t })),
    ...(kar ? { benim: { sayi: d.ks?.[kar.o] ?? ben?.n ?? 0, kalan: ORTAK_DERT_KISI_EN_COK - (d.ks?.[kar.o] ?? ben?.n ?? 0), puan: ben?.p ?? 0 } } : {}),
    ...(d.ka !== undefined ? { kapanis: d.ka } : {}),
    ...(d.ei?.length ? { esikDokum: { ham: d.eh ?? d.es, kalemler: d.ei.map(([kanca, fark, ad]) => ({ kanca, d: fark, kisiAd: ad })) } } : {}),
  };
}

export const ORTAK_DERT_KURALLARI = {
  takat: ORTAK_DERT_TAKAT,
  kisiEnCok: ORTAK_DERT_KISI_EN_COK,
  adetEnCok: ORTAK_DERT_ADET_EN_COK,
  esik: { taban: ORTAK_DERT_ESIK_TABAN, kisi: ORTAK_DERT_ESIK_KISI, tavan: ORTAK_DERT_ESIK_TAVAN },
  halkAylik: ORTAK_DERT_NPC_AYLIK,
  halkCagriEk: ORTAK_DERT_CAGRI_EK,
  // Denetim eki: NPC + hazine katkısı eşiğin en çok bu yüzdesi; başarı için en az bir oyuncu katkısı şart.
  kamuYuzde: ORTAK_DERT_KAMU_YUZDE,
  pencereEnAz: ORTAK_DERT_PENCERE_EN_AZ,
  emek: { taban: EMEK_PUAN_TABAN, kademe: EMEK_PUAN_KADEME, elEmegi: EL_EMEGI_PUAN },
  digerCarpani: ORTAK_DERT_DIGER_CARPANI,
  mallar: KATKI_MALLARI,
  meslekKatki: MESLEK_KATKI,
  sonuc: { gosterge: DERT_GOSTERGE, basari: DERT_BASARI_ARTIS, basarisiz: -DERT_BASARISIZ_DUSUS, karakterCezasi: 0 },
  odul: { gonul: ORTAK_DERT_GONUL, nam: ORTAK_DERT_NAM, namTuru: DERT_NAM, akce: 0 },
} as const;
