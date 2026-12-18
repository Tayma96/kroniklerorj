// Davet kodlu test girişinin hız sınırı (güvenlik taraması Y1): sayaçlar Worker isolate belleğinde değil, tek örnekli
// YonetimDO'nun depolamasında tutulur; Cloudflare kaç isolate çalıştırırsa çalıştırsın sınır tektir ve yeniden
// başlatmada sıfırlanmaz. Anahtarlar Worker'da tuzlu özete çevrilmiş gelir (kume-izi.ts izOzeti); ham IP ya da cihaz
// kimliği burada saklanmaz. Süresi geçmiş sayaçlar her yeni anahtar yazımında küçük bir dilim halinde budanır.

import type { Depo } from "../depo.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";

export const TEST_KOVA_ONEK = "testKova:";
/** [PARAMETRE] Kabul edilen en uzun pencere (saat); daha uzunu istenemez, budama bu süreye göre yapılır. */
export const TEST_KOVA_PENCERE_EN_COK_MS = 3_600_000;
/** [PARAMETRE] Her yeni anahtar yazımında taranan en çok eski sayaç. */
export const TEST_KOVA_BUDAMA = 32;

const ANAHTAR_DESENI = /^(ip|cihaz):[A-Za-z0-9_-]{8,64}$/;

export interface TestKovaKaydi {
  /** Pencere başı (ms). */
  b: number;
  n: number;
}

type Liste = <T>(onek: string, sinir: number, sonra?: string) => Promise<Map<string, T>>;

/** Budama imleci (DO belleği; kaybı yalnız taramayı baştan başlatır). */
let imlec: string | undefined;

/**
 * Kovayı bir artırır; sınır doluysa artırmadan `izin: false`. Pencere sabit: ilk istekten başlar, `pencereMs` sonra
 * yenilenir.
 */
export async function testKovaSay(
  depo: Depo,
  liste: Liste | undefined,
  ham: { anahtar?: unknown; pencereMs?: unknown; sinir?: unknown },
  simdi: number,
): Promise<Sonuc<{ izin: boolean }>> {
  const { anahtar, pencereMs, sinir } = ham;
  if (typeof anahtar !== "string" || !ANAHTAR_DESENI.test(anahtar)) return hata("gecersiz_istek");
  if (typeof pencereMs !== "number" || !Number.isInteger(pencereMs) || pencereMs < 1000 || pencereMs > TEST_KOVA_PENCERE_EN_COK_MS) return hata("gecersiz_istek");
  if (typeof sinir !== "number" || !Number.isInteger(sinir) || sinir < 1) return hata("gecersiz_istek");
  const a = TEST_KOVA_ONEK + anahtar;
  const k = await depo.al<TestKovaKaydi>(a);
  if (!k || simdi - k.b >= pencereMs) {
    await depo.koy({ [a]: { b: simdi, n: 1 } satisfies TestKovaKaydi });
    if (!k && liste) await buda(depo, liste, simdi);
    return basarili({ izin: true });
  }
  if (k.n >= sinir) return basarili({ izin: false });
  await depo.koy({ [a]: { b: k.b, n: k.n + 1 } satisfies TestKovaKaydi });
  return basarili({ izin: true });
}

async function buda(depo: Depo, liste: Liste, simdi: number): Promise<void> {
  const dilim = await liste<TestKovaKaydi>(TEST_KOVA_ONEK, TEST_KOVA_BUDAMA, imlec);
  const sil: string[] = [];
  for (const [a, k] of dilim) if (simdi - k.b >= TEST_KOVA_PENCERE_EN_COK_MS) sil.push(a);
  imlec = dilim.size < TEST_KOVA_BUDAMA ? undefined : [...dilim.keys()].at(-1);
  if (sil.length) await depo.sil(sil);
}
