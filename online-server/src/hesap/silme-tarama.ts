// Hesap silmede depo taraması (YonetimDO kimliksizleştirme, DunyaDO levha ayıklama): sayfalı ve devam ettirilebilir.
// Bir çağrı en çok `SILME_TARAMA.adim` sayfa işler; bitmediyse kaldığı anahtarı (`sonra`) döndürür. Çağıran DO işi
// `SILME_TARAMA_ONEK` altında saklar ve alarmla sürdürür (silme isteği tüm depo taranırken beklemez, DO zaman sınırına
// takılmaz). İş kaydı taramada atlanır (kendisi hesap kimliği taşır); iş bitince silinir.

import type { Depo } from "../depo.ts";

/** [PARAMETRE] Sayfa boyu (DO toplu sınırı) ve bir çağrıda/alarmda işlenen en çok sayfa. Testler küçültebilir. */
export const SILME_TARAMA = { sayfa: 128, adim: 8 };
/** İş kayıtlarının öneki (+ anon). */
export const SILME_TARAMA_ONEK = "silmeTarama:";

export type Listeleyici = <T>(onek: string, sinir: number, sonra?: string) => Promise<Map<string, T>>;

/** Bekleyen tarama işi. `sonra` undefined → baştan. */
export interface TaramaIsi {
  hesapId: string;
  anon: string;
  sonra?: string;
}

/** Anahtar/değer dönüşümü: değişmediyse undefined. `anahtar` farklıysa eskisi silinir. */
export type Donusum = (anahtar: string, deger: unknown) => { anahtar: string; deger: unknown } | undefined;

/**
 * `onek` altındaki kayıtları `sonra`dan başlayarak en çok `adim` sayfa dönüştürür. `bitti` false ise kalınan anahtar
 * `sonra`dadır. İş kayıtları (SILME_TARAMA_ONEK) hiç dönüştürülmez.
 */
export async function sayfaliDonustur(
  liste: Listeleyici,
  depo: Depo,
  onek: string,
  donustur: Donusum,
  sonra?: string,
  ayar: { sayfa: number; adim: number } = SILME_TARAMA,
): Promise<{ degisen: number; bitti: boolean; sonra?: string }> {
  let degisen = 0;
  let imlec = sonra;
  for (let i = 0; i < ayar.adim; i++) {
    const sayfa = await liste<unknown>(onek, ayar.sayfa, imlec);
    const koy: Record<string, unknown> = {};
    const sil: string[] = [];
    for (const [a, v] of sayfa) {
      imlec = a;
      if (a.startsWith(SILME_TARAMA_ONEK)) continue;
      const y = donustur(a, v);
      if (!y) continue;
      degisen++;
      if (y.anahtar !== a) sil.push(a);
      koy[y.anahtar] = y.deger;
    }
    if (Object.keys(koy).length) await depo.koy(koy);
    if (sil.length) await depo.sil(sil);
    if (sayfa.size < ayar.sayfa) return { degisen, bitti: true };
  }
  return { degisen, bitti: false, ...(imlec !== undefined ? { sonra: imlec } : {}) };
}

/** Bekleyen işleri sırayla sürdürür (alarm). Her iş `yurut` ile bir adım ilerler; bitmeyen kalırsa true döner. */
export async function islerSurdur(
  liste: Listeleyici,
  depo: Depo,
  yurut: (is: TaramaIsi) => Promise<{ bitti: boolean; sonra?: string }>,
): Promise<boolean> {
  const isler = await liste<TaramaIsi>(SILME_TARAMA_ONEK, 16);
  let kalan = false;
  for (const [a, is] of isler) {
    const r = await yurut(is);
    if (r.bitti) await depo.sil([a]);
    else {
      await depo.koy({ [a]: { ...is, ...(r.sonra !== undefined ? { sonra: r.sonra } : {}) } });
      kalan = true;
    }
  }
  return kalan || isler.size >= 16;
}
