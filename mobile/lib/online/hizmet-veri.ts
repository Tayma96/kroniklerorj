// E4.3 hizmet pazarı istemcisi: katalog, hazırlama, ilan, satın alma ve iptal uçları.
// Sunucu sonucu tek doğruluk kaynağıdır; istemci etki, fiyat veya yetki hesaplamaz.
import type { KisiPayi } from "./ekonomi-veri";
import { useMemo } from "react";
import { useOnline } from "./durum";
import { ekCagir, nesneMi, sayiMi, metinMi, type EkSonuc } from "./ek-istemci";
import { istekNoUret } from "./depo";

/** Hizmet etkisi: `hal` (can/gönül/kondisyon), kanca partisi 2 `onarim` (aşınmış aracı geri alır), `isleme` (malı işler). */
export interface HizmetEtkisi { tur: string; alan: string; deger?: number; taban?: number; girdi?: string; girdiAdet?: number }
/** Kanca partisi 2: oyuncunun bu hizmetteki kalitesi (yüzde, tavan ve kalemler). */
export interface HizmetKalitesi { yuzde: number; tavan: number; kalemler: { kanca: string; d: number }[] }
export interface HizmetTarifSatiri {
  id: string; meslek: string; dugum: string; seviye: number;
  girdi: Record<string, number>; takat: number; aylikTavan: number;
  hedef: string; etki: HizmetEtkisi[];
  hazir: { adet: number; gecerlilikAy: number }; fiyatTaban: number; npcOdul?: number | null; acik: boolean;
  /** Kanca partisi 2 (eklemeli): hizmet grupları, aracı ({hedef, birim}) ve oyuncunun kalitesi. */
  grup?: string[]; arac?: { hedef: string; birim: number } | null; kalite?: HizmetKalitesi;
}
export interface HizmetStokSatiri {
  id: string; hizmet: string; ad: string; adet: number;
  hazirlandigiAy: number; sonAy: number; kalanAy: number; fiyatTaban: number | null;
  /** Kanca partisi 2: kalite (yüzde), araç eki ve alıcıya giden gerçek etki ({tur, alan, deger, taban}). */
  kalite?: number; aracEki?: number; etki?: HizmetEtkisi[];
}
export interface HizmetIlanSatiri {
  id: string; hizmet: string; ad: string; adet: number; birimFiyat: number;
  toplamFiyat: number; acilisAy: number; sonAy: number; kalanAy: number;
  benim: boolean; fiyatTaban: number | null;
  kalite?: number; aracEki?: number; etki?: HizmetEtkisi[];
  /** Bu ay bu satıcıyla kalan pay ve hizmet sana işlemiyorsa nedeni (hata kodu). Eski sunucu göndermez. */
  kisi?: KisiPayi; engel?: string;
}
export interface HizmetNpcTalepSatiri {
  id: string; hizmet: string; hedef: string; acilisAy: number; sonAy: number; odul: number;
  /** Kanca partisi 2: açılış ayında öncelikli bir hizmetçiye (ebe, yas evi) ayrıldı. */
  oncelik?: boolean;
  /** Denetim eki: önceliğin bittiği an (ms) ya da null. */
  oncelikBitis?: number | null;
}
export interface HizmetGorevSatiri {
  id: string; tur: string; acilisAy: number; sonAy: number; odul: number; takat: number; arac: string | null;
  /** Kanca partisi 2: görevi yapabilen meslek ve katkının gittiği gösterge. */
  meslek?: string; gosterge?: "asayis" | "moral" | "arz" | string;
}
/** Kanca partisi 2: görev tesliminde göstergeye katkı dökümü. */
export interface GorevKatkisi { gosterge: number; aracEk: number; ekAracEk?: number; kalite: number; kaliteEk: number; tavan?: number; gencTalimi?: boolean }
/** Aşınan araç (alet, silah, zırh, taşıt): kullanım sayacı ve ömür. */
export interface AracAsinmasi { mal: string; kullanim: number; omur: number; asindi: boolean; kalite?: number; yipranmaz?: true }
export interface HizmetDurumu {
  katalog: HizmetTarifSatiri[]; stok: HizmetStokSatiri[];
  ilanlar: HizmetIlanSatiri[]; benimIlanlar: HizmetIlanSatiri[];
  npcTalepleri: HizmetNpcTalepSatiri[]; gorevler: HizmetGorevSatiri[];
  kurallar: { tekHazirlamaEnCok: number; hizmetStokEnCok: number; acikIlanEnCok: number; alimAdetEnCok: number };
}
export interface HizmetIslemYaniti {
  hazirlama?: { stok: HizmetStokSatiri; harcanan: { girdiler: Record<string, number>; takat: number }; kalite?: HizmetKalitesi; arac?: (AracAsinmasi & { ek?: number; keyif?: number }) | null };
  stok?: HizmetStokSatiri;
  ilan?: HizmetIlanSatiri;
  iade?: number;
  islem?: { ilan: HizmetIlanSatiri; adet: number; /** Yalnız gereken adet satıldıysa istenen adet. */ istenen?: number; tutar: number; etki: Record<string, number>; hizmetPuani: number; odul: number; onarim?: Record<string, number>; isleme?: Record<string, number> };
  /** Kasaba görevi teslimi (kanca partisi 2): katkı dökümü, ana ve ikinci araç aşınması. */
  gorev?: { id: string; tur: string; durum: string }; katki?: GorevKatkisi; arac?: AracAsinmasi | null; ekArac?: AracAsinmasi | null;
  odul?: number; hizmetPuani?: number;
}

const stokMu = (v: unknown): v is HizmetStokSatiri => nesneMi(v) && metinMi(v.id) && metinMi(v.hizmet) && metinMi(v.ad) && sayiMi(v.adet) && sayiMi(v.sonAy);
const ilanMu = (v: unknown): v is HizmetIlanSatiri => nesneMi(v) && metinMi(v.id) && metinMi(v.hizmet) && metinMi(v.ad) && sayiMi(v.adet) && sayiMi(v.birimFiyat) && typeof v.benim === "boolean";
const npcTalepMu = (v: unknown): v is HizmetNpcTalepSatiri => nesneMi(v) && metinMi(v.id) && metinMi(v.hizmet) && metinMi(v.hedef) && sayiMi(v.acilisAy) && sayiMi(v.sonAy) && sayiMi(v.odul);
const gorevMu = (v: unknown): v is HizmetGorevSatiri => nesneMi(v) && metinMi(v.id) && metinMi(v.tur) && sayiMi(v.odul) && sayiMi(v.takat) && (v.arac === null || metinMi(v.arac));
const tarifMu = (v: unknown): v is HizmetTarifSatiri => nesneMi(v) && metinMi(v.id) && metinMi(v.meslek) && metinMi(v.dugum) && sayiMi(v.seviye) && sayiMi(v.takat) && typeof v.acik === "boolean";
const durumMu = (v: unknown): v is HizmetDurumu => nesneMi(v) && Array.isArray(v.katalog) && v.katalog.every(tarifMu) && Array.isArray(v.stok) && v.stok.every(stokMu) && Array.isArray(v.ilanlar) && v.ilanlar.every(ilanMu) && Array.isArray(v.benimIlanlar) && v.benimIlanlar.every(ilanMu) && Array.isArray(v.npcTalepleri) && v.npcTalepleri.every(npcTalepMu) && Array.isArray(v.gorevler) && v.gorevler.every(gorevMu) && nesneMi(v.kurallar);
const islemMu = (v: unknown): v is HizmetIslemYaniti => nesneMi(v);

export interface HizmetIstemci {
  yukle(): Promise<EkSonuc<HizmetDurumu>>;
  hazirla(hizmet: string, adet: number): Promise<EkSonuc<HizmetIslemYaniti>>;
  ilan(stok: string, adet: number, fiyat: number): Promise<EkSonuc<HizmetIslemYaniti>>;
  satinAl(ilan: string, adet: number): Promise<EkSonuc<HizmetIslemYaniti>>;
  geri(ilan: string): Promise<EkSonuc<HizmetIslemYaniti>>;
  talepTeslim(talep: string): Promise<EkSonuc<HizmetIslemYaniti>>;
  gorevTeslim(gorev: string): Promise<EkSonuc<HizmetIslemYaniti>>;
}
const istek = (govde: Record<string, unknown>) => ({ ...govde, istekNo: istekNoUret() });

export function httpHizmetIstemci(): HizmetIstemci {
  return {
    yukle: () => ekCagir({ yontem: "GET", yol: "/v1/hizmet", tekrar: true }, durumMu),
    hazirla: (hizmet, adet) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/hazirla", govde: istek({ hizmet, adet }), tekrar: true }, islemMu),
    ilan: (stok, adet, fiyat) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/ilan", govde: istek({ stok, adet, fiyat }), tekrar: true }, islemMu),
    satinAl: (ilan, adet) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/satin-al", govde: istek({ ilan, adet }), tekrar: true }, islemMu),
    geri: (ilan) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/geri", govde: istek({ ilan }), tekrar: true }, islemMu),
    talepTeslim: (talep) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/talep-teslim", govde: istek({ talep }), tekrar: true }, islemMu),
    gorevTeslim: (gorev) => ekCagir({ yontem: "POST", yol: "/v1/hizmet/gorev", govde: istek({ gorev }), tekrar: true }, islemMu),
  };
}

const gercek = httpHizmetIstemci();
/** Geliştirici önizlemesinde sahte hizmet pazarı yoktur; gerçek hesapta sunucu istemcisi kullanılır. */
export function useHizmetIstemci(): HizmetIstemci | null {
  const o = useOnline();
  return useMemo(() => o.oturum?.tur === "gelistirici" ? null : gercek, [o.oturum?.tur]);
}
