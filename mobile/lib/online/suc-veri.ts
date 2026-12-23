// Arka Sokak (suç ve asayiş) istemci biçimleri: GET /v1/yeralti ve POST /v1/yeralti. online-server/src/yerlesim/
// suc-gorunum.ts ve suc-uclar.ts ile birebir. İstemci yalnız SEÇİM yollar (iş, plan, iz, karar); oran, zar, ganimet,
// delil ve ceza sunucuda belirlenir. Yazma yanıtı yalnız sonucu taşır, ekran GET ile tazelenir.
import { useMemo } from "react";
import { useOnline } from "./durum";
import { ekCagir, metinMi, nesneMi, sayiMi, type EkSonuc } from "./ek-istemci";
import { sahteSucIstemci } from "./sahte-suc";
import type { Dil, Dokum, KisiAdi } from "./protokol";

export type SucIsi = "kese" | "ambar" | "kervansaray";
export type SucPlani = "temkinli" | "hileli" | "zor";
export type SucKademe = "soguk" | "ilik" | "sicak" | "kor";
export type SucKarari = "izSil" | "yerineKoy" | "gozdagi" | "siyril" | "sus" | "itiraf" | "teslim";
export type SucIzi = "saat" | "tanik" | "alet" | "mal" | "nam";
export type DugumHali = "alindi" | "acik" | "puan" | "once" | "kapali";
export interface SucGanimet { akce?: number; mal?: Record<string, number> }

export interface SucPlanGorunumu { id: string; takat: number; sans: Dokum; iz: Dokum; izKademe: string; ganimet: { tur: "akce" | "mal"; enAz: number; enCok: number } }
export interface SucUsulGorunumu { id: string; engel: string | null; planlar: SucPlanGorunumu[] }
export interface SucIsGorunumu { id: string; engel: string | null; kisi: number; planlar: SucPlanGorunumu[]; usuller: SucUsulGorunumu[]; mallar: string[] }
export interface SucKararGorunumu { id: string; engel: string | null; bedel: { takat?: number; akce?: number; mal?: Record<string, number> }; sans?: Dokum; derece?: number }
export interface KendiDosyam {
  id: string; is: string; plan: string; usul: string | null; ay: number; durum: string; basarili: boolean; ganimet: SucGanimet | null;
  kademe: string; gidis: string; kademeFarki: number; kovalayan: boolean; hukumAy: number | null; ortak: KisiAdi | null;
  kararim: string | null; soz: boolean; sezi: boolean | null; izler: string[]; kararlar: SucKararGorunumu[];
}
export interface SucOrtakligi { id: string; durum: string; benden: boolean; kisi: KisiAdi; plan: string; soz: boolean; bitis: number; sans: Dokum | null }
export interface SucAgaci {
  puan: number; kazanilan: number; tavan: number; noktalar: { id: string; gecti: boolean }[];
  dallar: { id: string; dugumler: { id: string; hal: string }[] }[];
}
export interface IzGorunumu { id: string; cevaplar: { id: string; elendi: boolean }[]; cozuldu: boolean; bitti: boolean; bulanik: boolean; susturuldu: boolean; ehil: boolean; delil: number }
export interface AcikDosya {
  id: string; is: string; ay: number; durum: string; basarili: boolean; kayip: SucGanimet; kademe: string; hukumAy: number | null;
  izler: IzGorunumu[]; kurgu: { izler: string[]; tamam: boolean; denendi: boolean }; kalanHamle: number; katkim: number;
}
export interface KapananDosya { id: string; is: string; ay: number; durum: string; hukum: { kisi: unknown; derece: number }[]; aydinlatan: unknown }
export interface YeraltiGorunumu {
  kasaba: { asayis: number; tetikte: boolean; devriye: boolean; nobet: boolean; arama: number; degisim: Record<string, number> };
  sicil: { bitis: number; kalanAy: number; hukum: number; emekKalan: number } | null;
  gece: { engel: string | null; kalan: number; aylik: number; isler: SucIsGorunumu[]; dosyalar: KendiDosyam[]; ortaklik: SucOrtakligi[]; agac: SucAgaci };
  asayis: { engel: string | null; hamle: { takat: number; aylik: number; kurguTakat: number }; dosyalar: AcikDosya[]; kapanan: KapananDosya[] };
}

/** Hamle sonucu: `tur` sonuç kartını seçer, gerisi o kartın değerleridir. */
export interface SucSonucu {
  tur: string; is?: string; dosya?: string | null; kademe?: string | null; iz?: string; tanik?: { i?: string } | null; can?: number;
  ganimet?: SucGanimet | null; bedel?: SucGanimet; ceza?: { derece: number; akce: number; nam: number; sicil: number } | null;
  elenen?: string[]; cevap?: string | null; yaniltici?: boolean; kalanHamle?: number; tutan?: number; toplam?: number; dugum?: string;
}
export interface YeraltiYaniti { sonuc?: SucSonucu; ortaklik?: string | null }

export type SucGovdesi =
  | { islem: "isle"; is: string; plan: string; usul?: string; ortak?: "npc"; mal?: string }
  | { islem: "isle"; ortaklik: string }
  | { islem: "davet"; hedef: string; plan: string; soz?: boolean }
  | { islem: "kabul" | "ret" | "vazgec"; ortaklik: string }
  | { islem: SucKarari; dosya: string; iz?: string }
  | { islem: "izSur"; dosya: string; iz: string }
  | { islem: "kurgu"; dosya: string; kurgu: Record<string, string> }
  | { islem: "dugum"; dugum: string };

const dizi = (v: unknown, f: (x: Record<string, unknown>) => boolean): boolean => Array.isArray(v) && v.every((x) => nesneMi(x) && f(x));
const kimlikli = (v: unknown): boolean => dizi(v, (x) => metinMi(x.id));
const dokumMu = (v: unknown): boolean => nesneMi(v) && sayiMi(v.toplam) && dizi(v.kalemler, (x) => metinMi(x.k) && sayiMi(x.d));
const engelMi = (v: unknown): boolean => v === null || metinMi(v);
const kisiMi = (v: unknown): boolean => nesneMi(v) && metinMi(v.id) && metinMi(v.ad);
const planMi = (v: unknown): boolean => dizi(v, (x) => metinMi(x.id) && sayiMi(x.takat) && dokumMu(x.sans) && dokumMu(x.iz) && metinMi(x.izKademe) && nesneMi(x.ganimet) && sayiMi(x.ganimet.enCok));

export const yeraltiMi = (v: unknown): v is YeraltiGorunumu => {
  if (!nesneMi(v) || !nesneMi(v.kasaba) || !sayiMi(v.kasaba.asayis) || !nesneMi(v.kasaba.degisim) || !nesneMi(v.gece) || !nesneMi(v.asayis)) return false;
  if (v.sicil !== null && !(nesneMi(v.sicil) && sayiMi(v.sicil.kalanAy))) return false;
  const g = v.gece, a = v.asayis;
  return engelMi(g.engel) && sayiMi(g.kalan)
    && dizi(g.isler, (x) => metinMi(x.id) && engelMi(x.engel) && sayiMi(x.kisi) && planMi(x.planlar) && dizi(x.usuller, (u) => metinMi(u.id) && engelMi(u.engel) && planMi(u.planlar)) && Array.isArray(x.mallar))
    && dizi(g.dosyalar, (x) => metinMi(x.id) && metinMi(x.is) && metinMi(x.durum) && metinMi(x.kademe) && (x.ortak === null || kisiMi(x.ortak)) && Array.isArray(x.izler) && dizi(x.kararlar, (k) => metinMi(k.id) && engelMi(k.engel) && nesneMi(k.bedel)))
    && dizi(g.ortaklik, (x) => metinMi(x.id) && metinMi(x.durum) && kisiMi(x.kisi) && sayiMi(x.bitis) && (x.sans === null || dokumMu(x.sans)))
    && nesneMi(g.agac) && sayiMi(g.agac.puan) && kimlikli(g.agac.noktalar) && dizi(g.agac.dallar, (x) => metinMi(x.id) && kimlikli(x.dugumler))
    && engelMi(a.engel) && nesneMi(a.hamle) && sayiMi(a.hamle.takat) && sayiMi(a.hamle.kurguTakat)
    && dizi(a.dosyalar, (x) => metinMi(x.id) && metinMi(x.is) && metinMi(x.kademe) && nesneMi(x.kayip) && sayiMi(x.kalanHamle) && dizi(x.izler, (z) => metinMi(z.id) && kimlikli(z.cevaplar)) && nesneMi(x.kurgu) && Array.isArray(x.kurgu.izler))
    && dizi(a.kapanan, (x) => metinMi(x.id) && metinMi(x.durum) && Array.isArray(x.hukum));
};
const yanitMi = (v: unknown): v is YeraltiYaniti => nesneMi(v) && (v.sonuc === undefined || (nesneMi(v.sonuc) && metinMi(v.sonuc.tur)));

export interface SucIstemci {
  oku(dil: Dil): Promise<EkSonuc<YeraltiGorunumu>>;
  yap(govde: SucGovdesi, istekNo: string): Promise<EkSonuc<YeraltiYaniti>>;
}

const httpSuc: SucIstemci = {
  oku: (dil) => ekCagir({ yontem: "GET", yol: `/v1/yeralti?dil=${dil}`, tekrar: true }, yeraltiMi),
  // istekNo ile tekrar güvenli: yanıt kaybolsa da aynı iş, ganimet ya da ceza ikinci kez yazılmaz.
  yap: (govde, istekNo) => ekCagir({ yontem: "POST", yol: "/v1/yeralti", govde: { ...govde, istekNo }, tekrar: true }, yanitMi),
};

export function useSucIstemci(): SucIstemci {
  const o = useOnline();
  const sahte = o.oturum?.tur === "gelistirici";
  return useMemo(() => (sahte ? sahteSucIstemci() : httpSuc), [sahte]);
}
