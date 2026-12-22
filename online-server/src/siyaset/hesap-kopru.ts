// HesapDO → YerlesimDO (doğrulanmış siyasi kimlik) → BolgeDO. İstemcinin kimlik/yetki iddiası kabul edilmez.
// Ana ekran isteklerinde seyrek yoklama: makam varlığı, ölüm devri ve makam haberleri (bkz. siyasetYoklama).

import type { Depo } from "../depo.ts";
import { profilGetir, yerlesimeIlet } from "../mantik.ts";
import { hata, type Env, type Sonuc, type YerlesimIleti } from "../tipler.ts";
import { bolgeVar } from "./bolge.ts";
import { bolgeCagir } from "./ic.ts";
import type { SiyasetBildirimi, SiyasiKimlik } from "./tipler.ts";

/** Eski sürümün makam izi (artık yazılmaz; görülünce silinir). */
const ESKI_MAKAM = "siyaset:makam";
const YOKLAMA = "siyaset:yoklama";
const HABER = "siyaset:haber";
/** Son yoklanan bölge: göçten sonraki ilk yoklama eski bölgeye de gider (divan ve destekçi kaydı orada düşer). */
const SON_BOLGE = "siyaset:bolge";
/** [PARAMETRE] Ana ekran isteklerinde bölge yoklamasının en sık aralığı (makam varlığı, ölüm devri, makam haberi). */
export const SIYASET_YOKLAMA_MS = 60 * 60 * 1000;
/** [PARAMETRE] Saklanan okunmamış makam haberi. */
export const SIYASET_HABER_EN_COK = 10;

async function kimlikAl(depo: Depo, hesapId: string, cagir: (i: YerlesimIleti) => Promise<Sonuc<unknown>>): Promise<Sonuc<SiyasiKimlik>> {
  const profil = await profilGetir(depo);
  if (!profil.ok) return profil;
  const r = await yerlesimeIlet(depo, { islem: "siyasetKimlik", hesapId }, cagir);
  if (!r.ok) return r;
  return { ok: true, deger: { ...(r.deger as Omit<SiyasiKimlik, "bolge">), bolge: profil.deger.beylik } };
}

export async function siyasetOku(
  depo: Depo,
  env: Env,
  hesapId: string,
  bolgeHam: string | null | undefined,
  sayfaHam: string | null | undefined,
  simdi: number,
  cagir: (i: YerlesimIleti) => Promise<Sonuc<unknown>>,
): Promise<Sonuc<unknown>> {
  const k = await kimlikAl(depo, hesapId, cagir);
  if (!k.ok) return k;
  const bolge = bolgeHam ? bolgeHam.slice(0, 32) : k.deger.bolge;
  if (!bolgeVar(bolge)) return hata("bolge_gecersiz");
  const sayfa = sayfaHam != null && /^[0-9]{1,6}$/.test(sayfaHam) ? Number(sayfaHam) : null;
  const r = await bolgeCagir(env, { islem: "gorunum", bolge, hesapId, kimlik: k.deger, kayitSayfa: sayfa });
  // Kendi bölgesinin Divan'ını açan oyuncu makam haberlerini görmüş sayılır; görünüm varlığı da tazeler.
  if (r.ok && bolge === k.deger.bolge) await depo.koy({ [YOKLAMA]: simdi, [HABER]: [] });
  return r;
}

export async function siyasetYaz(depo: Depo, env: Env, hesapId: string, govde: unknown, simdi: number, cagir: (i: YerlesimIleti) => Promise<Sonuc<unknown>>): Promise<Sonuc<unknown>> {
  if (typeof govde !== "object" || govde === null || Array.isArray(govde)) return hata("gecersiz_istek");
  const k = await kimlikAl(depo, hesapId, cagir);
  if (!k.ok) return k;
  return bolgeCagir(env, { islem: "yaz", bolge: k.deger.bolge, hesapId, kimlik: k.deger, govde });
}

/**
 * Bölge yoklaması (ana ekran isteğinde en çok SIYASET_YOKLAMA_MS'de bir; `zorla` ile devirden hemen sonra): doğrulanmış
 * kimlikle BolgeDO'ya gider. Makam sahibinin varlığı tazelenir, ölen ya da vâris geçmiş tutucunun koltuğu düşer
 * (seçim açılır), bekleyen makam haberleri HesapDO'ya alınır ve ana ekranda gösterilir. En iyi çabadır.
 */
export async function siyasetYoklama(
  depo: Depo,
  env: Env,
  hesapId: string,
  simdi: number,
  cagir: (i: YerlesimIleti) => Promise<Sonuc<unknown>>,
  zorla = false,
): Promise<void> {
  if (!env.BOLGE) return;
  const an = await depo.al<number>(YOKLAMA);
  if (!zorla && an !== undefined && simdi - an < SIYASET_YOKLAMA_MS) return;
  await depo.koy({ [YOKLAMA]: simdi });
  if (await depo.al(ESKI_MAKAM)) await depo.sil([ESKI_MAKAM]);
  try {
    const k = await kimlikAl(depo, hesapId, cagir);
    if (!k.ok || !bolgeVar(k.deger.bolge)) return;
    const son = await depo.al<string>(SON_BOLGE);
    const yeni: SiyasetHaberi[] = [];
    for (const bolge of son && son !== k.deger.bolge && bolgeVar(son) ? [son, k.deger.bolge] : [k.deger.bolge]) {
      const r = await bolgeCagir<{ bildirimler?: SiyasetBildirimi[] }>(env, { islem: "yoklama", bolge, hesapId, kimlik: k.deger });
      if (!r.ok) continue;
      if (Array.isArray(r.deger.bildirimler)) yeni.push(...r.deger.bildirimler.map((b) => ({ ...b, bolge })));
      if (son !== k.deger.bolge && bolge === (son ?? k.deger.bolge)) await depo.koy({ [SON_BOLGE]: k.deger.bolge });
    }
    if (yeni.length === 0) return;
    const eski = (await depo.al<SiyasetHaberi[]>(HABER)) ?? [];
    const liste = [...eski, ...yeni].slice(-SIYASET_HABER_EN_COK);
    await depo.koy({ [HABER]: liste });
  } catch {
    // yoklama en iyi çabadır
  }
}

export interface SiyasetHaberi extends SiyasetBildirimi {
  bolge: string;
}

/** Okunmamış makam haberleri (ana ekran yanıtına eklenir; Divan açılınca silinir). */
export async function siyasetHaberleri(depo: Depo): Promise<SiyasetHaberi[]> {
  return (await depo.al<SiyasetHaberi[]>(HABER)) ?? [];
}
