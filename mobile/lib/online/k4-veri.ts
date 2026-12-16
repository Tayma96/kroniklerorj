// Kanca partisi 2 istemcisi: ozanın kronik kalemi (POST /v1/kronik/yaz) ve oduncunun koru dikimi (POST /v1/koru).
// Biçimler online-server/src/yerlesim/{kronik,koru}.ts ile birebir. Hak, aralık, bedel ve nam sunucuda denetlenir;
// istemci yalnız niyeti istekNo ile yollar. `hakGorunur` düğmeyi göstermek içindir (kanca aynası; yetki sunucuda).
import { useMemo } from "react";
import { useOnline } from "./durum";
import { ekBasarili, ekBasarisiz, ekCagir, nesneMi, sayiMi, type EkSonuc } from "./ek-istemci";
import { istekNoUret } from "./depo";
import { KANCA_DUGUM } from "./kanca-aynasi";
import type { Ben, MeslekId } from "./protokol";

export interface KronikKalemi { olay: number; yil: number; yazilan: number; kalan: number; nam?: { kisi: string; nam: string; d: number } }
export interface KronikKalemKurallari { yillik: number; geriAy: number; takat: number; nam: number }
export interface KronikYazYaniti { kalem: KronikKalemi; kurallar: KronikKalemKurallari }
export interface KoruYaniti {
  koru: { sonDikim: number | null; sonraki: number | null; yenilenen: number; pay?: { sertOdun: number }; kurallar: { aralikAy: number; takat: number; odun: number; pay?: { sertOdun: number } } };
}

/** [PARAMETRE] Ekranda yazılan kurallar (sunucu kronik.ts KRONIK_KALEM_KURALLARI, koru.ts KORU_KURALLARI); yanıt gelince yanıttaki kullanılır. */
export const KRONIK_KALEM_VARSAYILAN: KronikKalemKurallari = { yillik: 3, geriAy: 12, takat: 1, nam: 1 };
export const KORU_VARSAYILAN = { aralikAy: 6, takat: 2, odun: 2, pay: 1 } as const;

const kronikYanitiMi = (v: unknown): v is KronikYazYaniti => nesneMi(v) && nesneMi(v.kalem) && sayiMi(v.kalem.olay) && sayiMi(v.kalem.kalan) && nesneMi(v.kurallar);
const koruYanitiMi = (v: unknown): v is KoruYaniti => nesneMi(v) && nesneMi(v.koru) && sayiMi(v.koru.yenilenen) && nesneMi(v.koru.kurallar);

export interface K4Istemci {
  kronikYaz(olay: number): Promise<EkSonuc<KronikYazYaniti>>;
  koruDik(): Promise<EkSonuc<KoruYaniti>>;
}

const http: K4Istemci = {
  kronikYaz: (olay) => ekCagir({ yontem: "POST", yol: "/v1/kronik/yaz", govde: { olay, istekNo: istekNoUret() }, tekrar: true }, kronikYanitiMi),
  koruDik: () => ekCagir({ yontem: "POST", yol: "/v1/koru", govde: { istekNo: istekNoUret() }, tekrar: true }, koruYanitiMi),
};

/** Geliştirici önizlemesi: kurallara uyan sahte sonuçlar (yılda 3 kalem, koru altı ayda bir). */
function sahteIstemci(): K4Istemci {
  const yazilan = new Set<number>();
  let koru: number | null = null;
  return {
    kronikYaz: async (olay) => {
      if (yazilan.has(olay)) return ekBasarisiz("istek_tekrar");
      if (yazilan.size >= KRONIK_KALEM_VARSAYILAN.yillik) return ekBasarisiz("aralik_dolu");
      yazilan.add(olay);
      return ekBasarili({ kalem: { olay, yil: 1, yazilan: yazilan.size, kalan: KRONIK_KALEM_VARSAYILAN.yillik - yazilan.size, ...(yazilan.size === 1 ? { nam: { kisi: "Zeynep", nam: "comertlik", d: 1 } } : {}) }, kurallar: KRONIK_KALEM_VARSAYILAN });
    },
    koruDik: async () => {
      if (koru !== null) return ekBasarisiz("aralik_dolu");
      koru = 40;
      return ekBasarili({ koru: { sonDikim: 40, sonraki: 46, yenilenen: 4, pay: { sertOdun: 1 }, kurallar: { aralikAy: 6, takat: 2, odun: 2, pay: { sertOdun: 1 } } } });
    },
  };
}
let sahteTek: K4Istemci | null = null;

export function useK4Istemci(): K4Istemci {
  const o = useOnline();
  const sahte = o.oturum?.tur === "gelistirici";
  return useMemo(() => (sahte ? (sahteTek ??= sahteIstemci()) : http), [sahte]);
}

/**
 * Bakan bu hakkı (kanca) biliyor mu — yalnız düğme göstermek için: kanca aynasındaki ilk açan düğüm seviyesi
 * (`meslek.düğüm.sN`) oyuncunun meslek kaydında öğrenilmiş mi. Sunucu yetkilidir; yanlış gösterim `dugum_kapali` döner.
 */
export function hakGorunur(ben: Pick<Ben, "meslek"> | null | undefined, kanca: string): boolean {
  const d = KANCA_DUGUM[kanca];
  if (!d || !ben?.meslek) return false;
  const [meslek, dugum, sv] = d.split(".");
  const seviye = Number((sv ?? "s1").slice(1)) || 1;
  const sayi = ben.meslek.s[meslek as MeslekId]?.sv?.[`${meslek}.${dugum}`] ?? 0;
  return sayi >= seviye;
}
