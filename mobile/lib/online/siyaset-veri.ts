// Siyaset (Faz 7 + P1–P6) istemci veri katmanı: bölge görünümü, tekrar güvenli siyasi işlemler ve görünüm tipleri.
// Bütün kurallar sunucudadır; istemci yalnız sunucunun gönderdiği şart, döküm ve kural sayılarını gösterir.
import { useMemo } from "react";
import { useOnline } from "./durum";
import { ekCagir, nesneMi, metinMi, sayiMi, type EkSonuc } from "./ek-istemci";
import { istekNoUret } from "./depo";

export type MakamTuru = "sultan" | "divanUyesi" | "vali" | "divanTemsilcisi" | "sehirBeyi" | "ahiBasi" | "kasabaAgasi";
export type Yetki = "vergiOrani" | "bayindirlik" | "alarm" | "talimat" | "goster" | "azil" | "ozerklik" | "pazarVergisi" | "esnafNizami" | "ortakDert" | "divanDilek" | "vekil" | "cekil";
export interface Neden { k: string; d: number }
export interface TutucuOzeti { ad: string; npc: boolean; kisi?: string }
export interface AdayGorunumu extends TutucuOzeti { liyakat: number; dokum: Neden[] }
export interface SecimGorunumu {
  asama: "adaylik" | "gosterme" | "onay" | "oy";
  bitis: number;
  deneme: number;
  adaylar: AdayGorunumu[];
  gosterilen: TutucuOzeti | null;
  onay: { evet: number; hayir: number; katilan: number; koltuk: number; gereken: number } | null;
  oy: { oylar: Record<string, number>; oyuncu: number; npc: { aday: string; agirlik: number } | null; gereken: number } | null;
  benimOyum: string | null;
  oyHakki?: string | null;
  onayHakki?: string | null;
  benimOnayim?: string | null;
  gosterebilir?: boolean;
}
export type DilekKarari = "kabul" | "kismi" | "ret";
export interface DilekGorunumu {
  bekleyen: { hedef: string; kararAyi: number } | null;
  buAyTasindi: boolean;
  /** Üç dilek ve taşınırsa çıkacak karar (gösterge bugünkü gibi kalırsa). */
  secenekler: { hedef: string; puan: number; dokum: Neden[]; sonuc: DilekKarari; etki: number }[];
  sonuclar: { hedef: string; ay: number; sonuc: DilekKarari; puan: number; etki: number }[];
}
export interface MakamGorunumu {
  id: string;
  tur: MakamTuru;
  yer: string;
  yol: "karma" | "secim" | "atama" | "npc";
  sahip: TutucuOzeti;
  vekil: TutucuOzeti | null;
  etkin: TutucuOzeti & { neden: "sahip" | "vekil" | "naib" };
  yokluk: string;
  donem: { bas: number; son: number; gecici: boolean; ardisik: number };
  /** `kapali`: yetki şu an işlemez (hata koduyla aynı neden; ör. "devlet_vergisi"). */
  yetkiler: { y: Yetki; vekil: boolean; kapali?: string }[];
  ayar: Record<string, number>;
  talimat: { hedef: string; tutar: number; bitis: number } | null;
  /** `hedef`: bu ay göstergelere giden akçe (azalan getiri gösterge başına; eski sunucuda yok). */
  butce: { aylik: number; harcanan: number; hedef?: Record<string, number> } | null;
  azil?: { yapilan: number; kalan: number };
  itiraz: "divan" | "mogol";
  kume: boolean;
  secim: SecimGorunumu | null;
  uygunluk: string | null;
  /** Bu makamı kazanınca kendiliğinden boşalacak makamların (aday olmadan önce gösterilir). */
  bosalacak?: string[];
  /** Dönem sınırını doldurdun: rakip varken `son` ayına dek beklersin, rakip yoksa serbestsin. */
  bekleme?: { son: number; rakipVar: boolean; sinir: number } | null;
  /** Divan temsilcisinin aylık işi (yalnız bu makamda). İşlem: yetki "divanDilek", { hedef }. */
  dilek?: DilekGorunumu | null;
  gosteren?: MakamTuru | "sultan" | null;
  onaylayanlar?: MakamTuru[];
  sart?: "bolge" | "kasaba" | "teveccuh" | "yok";
  enAzYas?: number;
  donemAy?: number;
}
export interface AzilGorunumu { n: number; ay: number; makam: string; ad: string; gerekce: string; dogrulandi: boolean; itiraz: "yok" | "bekliyor" | "kabul" | "ret"; hakem: string | null; itirazSon: number }
export interface KayitGorunumu { n: number; ay: number; tur: string; kim: string; koltuk?: string; akce?: number; /** Darbe hazırlığının yalnız taraflara giden satırı. */ gizli?: true; m: { k: string; p?: Record<string, string | number | boolean> } }
/** Sunucunun görünür kural sayıları (online-server/src/siyaset/bolge.ts SIYASET_KURALLARI). Eski sunucuda yok. */
export interface SiyasetKurallari {
  vergi: { carpan: number[]; moral: number[]; mesruiyet: number[]; adim: number; ozerklikAdim: number };
  alarm: { seviyeler: string[]; guvenlik: number[]; arz: number[]; gider: number[] };
  pazar: { ek: number[]; arz: number[] };
  esnaf: { arz: number[]; moral: number[] };
  ortakDert: { hedefler: string[]; artis: number };
  bayindirlik: { ayTavan: Record<string, number>; etkiTavan: number; talimatEnUzun: number; ozerklikCarpan: number };
  azil: { gerekceler: string[]; dogrulanabilir: string[]; ihmalAy: number; donemEnCok: number; itirazAy: number; haksizMesruiyet: number };
  ozerklik: { indirimEnAz: number; indirimEnCok: number; sureEnAz: number; sureEnCok: number; askerEnCok: number; sogumaAy: number };
  darbe: { yatirimEnAz: number; yatirimEnCok: number; yatirimBirim: number; sadakatBirim: number; garnizonEsik: number; hazineRezerv: number; dusukMesruiyet: number; ahiDestekMin: number; valiDestekAhiEsik: number; sogumaAy: number; tebligAy: number; sonucFarki: number };
  secim: { yeterOy: number; yeterOran: number; npcOyPayi: number; npcOnayEsik: number; oyYas: number; oyKidemAy: number; ardisikEnCok: number; denemeEnCok: number };
  mogolHakemBedel: number;
}

/** `divan[].kisi` ve `divanAdaylari` yalnız devlet beyine gelir (divanEkle/divanCikar `kisi` alanına aynen yazılır). */
export type DevletGorunumu = Record<string, any> & {
  ad: string;
  kurulusAy: number;
  bey: { kisi: string; ad: string };
  vergiOrani: number;
  divan: { ad: string; rol: string; kisi?: string }[];
  divanAdaylari?: { kisi: string; ad: string }[];
  mogol: "harac" | "diren";
  sultan: "bagimsiz" | "barisTalebi" | "sultanligaDondu";
  sultanSonuc: "kabul" | "ret" | null;
  taninma: "taninmadi" | "talepEdildi" | "tanindi";
  taninmaTalep: { hedef: string; sonuc: "kabul" | "ret" | null } | null;
  taninmaGelen: { bolge: string; istekId: string; ad: string; yanitlandi: boolean }[];
  yemin: { bagli: number; tarafsiz: number; benim?: "bagli" | "tarafsiz" | null };
};

export interface SiyasetDurumu {
  ay: number;
  /** `vergiSahibi`: "devlet" iken valinin vergi yetkisi kapalı. */
  bolge: Record<string, any> & { devlet?: DevletGorunumu | null; vergiSahibi?: "vali" | "devlet"; id: string; ad: string; kasa: number; gostergeler: Record<string, { deger: number; kademe: string }> };
  makamlar: MakamGorunumu[];
  aziller: AzilGorunumu[];
  kayit: KayitGorunumu[];
  kayitSayisi: number;
  sultanlik?: Record<string, any> | null;
  kurallar?: SiyasetKurallari;
  benim: { kisi: string; yerlesim?: string; makamlar: string[]; vekillikler: string[]; adayliklar: string[]; azillerim: number[] } | null;
}
export interface SiyasetYanit {
  sonuc?: unknown;
  gorunum?: SiyasetDurumu;
}
/** Bağımsız devlet görünümü: panelin okuduğu alanlar (kişi kimlikleri yalnız beye gelir, olmayabilir). */
const devletMi = (v: unknown): v is DevletGorunumu =>
  nesneMi(v) && metinMi(v.ad) && sayiMi(v.kurulusAy) && nesneMi(v.bey) && metinMi(v.bey.ad) && sayiMi(v.vergiOrani)
  && metinMi(v.mogol) && metinMi(v.sultan) && metinMi(v.taninma)
  && Array.isArray(v.divan) && v.divan.every((x) => nesneMi(x) && metinMi(x.ad) && (x.kisi === undefined || metinMi(x.kisi)))
  && (v.divanAdaylari === undefined || (Array.isArray(v.divanAdaylari) && v.divanAdaylari.every((x) => nesneMi(x) && metinMi(x.kisi) && metinMi(x.ad))))
  && Array.isArray(v.taninmaGelen) && nesneMi(v.yemin) && sayiMi(v.yemin.bagli) && sayiMi(v.yemin.tarafsiz);
const durumMu = (v: unknown): v is SiyasetDurumu =>
  nesneMi(v) && sayiMi(v.ay) && nesneMi(v.bolge) && metinMi(v.bolge.id) && metinMi(v.bolge.ad)
  && sayiMi(v.bolge.kasa) && nesneMi(v.bolge.gostergeler) && (v.bolge.devlet == null || devletMi(v.bolge.devlet)) && Array.isArray(v.makamlar)
  && v.makamlar.every((m) => nesneMi(m) && metinMi(m.id) && metinMi(m.tur) && nesneMi(m.sahip) && nesneMi(m.donem))
  && Array.isArray(v.aziller) && Array.isArray(v.kayit) && sayiMi(v.kayitSayisi);
const yanitMu = (v: unknown): v is SiyasetYanit => nesneMi(v) && (v.gorunum === undefined || durumMu(v.gorunum));

export interface SiyasetIstemci {
  yukle(): Promise<EkSonuc<SiyasetDurumu>>;
  yaz(govde: Record<string, unknown>): Promise<EkSonuc<SiyasetYanit>>;
}
export function httpSiyasetIstemci(): SiyasetIstemci {
  return {
    yukle: () => ekCagir({ yontem: "GET", yol: "/v1/siyaset", tekrar: true }, durumMu),
    yaz: (govde) => ekCagir({
      yontem: "POST", yol: "/v1/siyaset",
      govde: { ...govde, istekNo: istekNoUret() }, tekrar: true,
    }, yanitMu),
  };
}
const gercek = httpSiyasetIstemci();
export function useSiyasetIstemci(): SiyasetIstemci | null {
  const o = useOnline();
  return useMemo(() => o.oturum?.tur === "gelistirici" ? null : gercek, [o.oturum?.tur]);
}

/** Makam haberi (ana ekran yanıtında `siyasetHaber`; Divan açılınca sunucuda silinir). */
export interface SiyasetHaberi { ay: number; tur: "atandi" | "dustu" | "iade"; koltuk: string; gecici?: boolean; neden?: string; bolge: string }
export const siyasetHaberleri = (v: unknown): SiyasetHaberi[] =>
  Array.isArray(v) ? v.filter((h): h is SiyasetHaberi => nesneMi(h) && metinMi(h.tur) && metinMi(h.koltuk) && sayiMi(h.ay)) : [];

/** "kasabaAgasi:develi" → { tur, yer }. */
export function koltukCoz(id: string): { tur: string; yer: string } {
  const i = id.indexOf(":");
  return i < 0 ? { tur: id, yer: "" } : { tur: id.slice(0, i), yer: id.slice(i + 1) };
}

/** Bayındırlık etkisi (sunucuyla aynı formül: azalan getiri, karekök, aylık tavan). */
export function bayindirlikEtkisi(harcanan: number, tutar: number, tavan: number): number {
  const once = Math.min(tavan, Math.floor(Math.sqrt(harcanan)));
  const sonra = Math.min(tavan, Math.floor(Math.sqrt(harcanan + tutar)));
  return sonra - once;
}
