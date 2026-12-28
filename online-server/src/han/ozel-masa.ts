// Ücretli özel masanın (MasaAyari.oz) masa içi kuralları (saf): masadakilere giden bilgi, salondaki sıranın satırı,
// yer isteme ve yanıtı, perde (gizli oda). Gizli odanın adı, yüzleri, kişi sayısı ve oyunu buradan dışarı çıkmaz:
// salona yalnız `{gizli: true}` gider. Ücret kuralları src/han/masa-ucreti.ts, ödeme src/mulk/masa-kaydi.ts.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { DAVET_EN_COK, koltukSayisi, SALON_NO } from "./kurallar.ts";
import { sonrakiPay } from "./masa-ucreti.ts";
import type { Kayit } from "./masa.ts";
import type { MasaAyari, OzelMasa, OzelMasaGorunumu, OzelMasaSatiri } from "./tipler.ts";

/** [PARAMETRE] Yanıt bekleyen en çok yer isteği; hatırlanan geri çevrilen; salon satırındaki yüz. */
export const ISTEK_EN_COK = 8;
export const RED_EN_COK = 24;
export const SATIR_YUZ = 3;
/** [PARAMETRE] Salon satırının tazelenmesi ve bayatlaması (masa bildiremeden durduysa satır düşer). */
export const SATIR_TAZELE_MS = 30 * 60_000;
export const SATIR_BAYAT_MS = 3 * SATIR_TAZELE_MS;

/** Masanın bulunduğu hanın salonu ("masa:<y>:<tür><han?>:3" → "…:90"). */
export const hanMasaAdiSalon = (masa: string): string => masa.slice(0, masa.lastIndexOf(":") + 1) + SALON_NO;

export function ozelGorunum(oz: OzelMasa): OzelMasaGorunumu {
  return {
    sahip: oz.h,
    sahipAd: oz.ad,
    pay: sonrakiPay(oz.u, oz.pay ?? 0, oz.tp ?? 0),
    odeyen: oz.od ?? [],
    gizli: oz.gizli === true,
    istek: oz.ist ?? [],
  };
}

/** Salon sırasındaki satır; oturan yoksa ya da masa ücretli özel masa değilse null. */
export function ozelSatir(no: number, tum: readonly Kayit[], ayar: MasaAyari, oyun?: string): OzelMasaSatiri | null {
  const oz = ayar.oz;
  if (!oz) return null;
  const oturan = tum.filter((r) => r.ek.k !== null).sort((a, b) => (a.ek.h === oz.h ? -1 : b.ek.h === oz.h ? 1 : (a.ek.k as number) - (b.ek.k as number)));
  if (oturan.length === 0) return null;
  if (oz.gizli) return { gizli: true };
  return {
    masa: no,
    sahipAd: oz.ad,
    kisiler: oturan.slice(0, SATIR_YUZ).map(({ ek }) => ({ hesap: ek.h, ad: ek.a, ...(ek.ki ? { kisi: ek.ki } : {}), ...(ek.cf ? { cerceve: ek.cf } : {}) })),
    oturan: oturan.length,
    dolu: oturan.length >= koltukSayisi(no),
    ...(oyun ? { oyun } : {}),
    pay: sonrakiPay(oz.u, oz.pay ?? 0, oz.tp ?? 0),
  };
}

/** Salonun kaydı: masa no → [satır, bildirim anı]. */
export type SatirKaydi = Record<string, [OzelMasaSatiri, number]>;

/** Bildirimi uygular (yerinde); eski bildirim yok sayılır. Liste değiştiyse true. */
export function satirUygula(kayit: SatirKaydi, no: number, satir: OzelMasaSatiri | null, z: number): boolean {
  const eski = kayit[no];
  if (eski && eski[1] > z) return false;
  if (!satir) {
    if (!eski) return false;
    delete kayit[no];
    return true;
  }
  kayit[no] = [satir, z];
  return JSON.stringify(eski?.[0]) !== JSON.stringify(satir);
}

/** İstemciye giden sıra: açık masalar numarasıyla, gizli odalar sonda (sıradaki yeri hangi masa olduğunu söylemez). */
export function satirListesi(kayit: SatirKaydi | undefined, simdi: number): OzelMasaSatiri[] {
  const l = Object.values(kayit ?? {}).filter(([, z]) => simdi - z < SATIR_BAYAT_MS).map(([s]) => s);
  const acik = l.filter((s): s is Extract<OzelMasaSatiri, { masa: number }> => "masa" in s).sort((a, b) => a.masa - b.masa);
  return [...acik, ...l.filter((s) => !("masa" in s))];
}

/**
 * Yer isteği. Gizli oda, kapanmış masa ve hiç var olmamış masa aynı yanıtı alır (`masa_gecersiz`). Geri çevrilmiş ya da
 * masanın sahibiyle engelli olan, iletilmediğini öğrenmez.
 */
export function yerIste(ayar: MasaAyari, oturanVar: boolean, hesap: string, ad: string, engelli: boolean): Sonuc<{ ayar?: MasaAyari }> {
  const oz = ayar.oz;
  if (!oz || oz.gizli || !oturanVar || ayar.kilitli) return hata("masa_gecersiz");
  if (oz.h === hesap || ayar.davet?.includes(hesap)) return basarili({});
  const ist = oz.ist ?? [];
  if (engelli || oz.rd?.includes(hesap) || ist.some((x) => x.hesap === hesap)) return basarili({});
  if (ist.length >= ISTEK_EN_COK) return hata("tavan_doldu");
  return basarili({ ayar: { ...ayar, oz: { ...oz, ist: [...ist, { hesap, ad }] } } });
}

/** Sahibin yanıtı: kabul davet listesine ekler; ret yeniden sorulmasın diye hatırlanır. */
export function yerYanitla(ayar: MasaAyari, hedef: string, kabul: boolean): Sonuc<MasaAyari> {
  const oz = ayar.oz;
  if (!oz?.ist?.some((x) => x.hesap === hedef)) return hata("kisi_yok");
  const { ist, ...kalan } = oz;
  const sirada = ist!.filter((x) => x.hesap !== hedef);
  const yeniOz: OzelMasa = { ...kalan, ...(sirada.length ? { ist: sirada } : {}) };
  if (!kabul) return basarili({ ...ayar, oz: { ...yeniOz, rd: [...(oz.rd ?? []), hedef].slice(-RED_EN_COK) } });
  const davet = [...new Set([...(ayar.davet ?? []), hedef])];
  if (davet.length > DAVET_EN_COK) return hata("tavan_doldu");
  return basarili({ ...ayar, davet, oz: yeniOz });
}

/** Perdeyi çeker/açar. Çekilince bekleyen istekler düşer. */
export function perdeCek(ayar: MasaAyari, gizli: boolean): MasaAyari {
  const { gizli: _g, ist, ...oz } = ayar.oz!;
  return { ...ayar, oz: { ...oz, ...(gizli ? { gizli: true as const } : ist ? { ist } : {}) } };
}
