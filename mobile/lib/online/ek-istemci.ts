// Han (Faz 10) ve hanedan (Faz 7) uçları için küçük HTTP yardımcısı. istemci.ts'e dokunmadan aynı kurallarla çalışır:
// Bearer oturumu (kayıtlı belirteç), zaman aşımı, yalnız güvenli isteklerde (GET ve istekNo'lu POST) yeniden deneme.
// Ortak listede olmayan hata kodları hata-kodlari.ts'te; istekNo'nun izi istek-izi.ts'te.
import { DENEME_SAYISI, sunucuAdresi, ZAMAN_ASIMI_MS } from "./ayar";
import { oturumOku } from "./depo";
import { yanitOlayi, yenilemeOlayi } from "./oturum-olay";
import { ISTEMCI_SURUMU, surumBasligi } from "./surum";
import { hataAnahtari } from "./hata";
import { hataKoduMu, type OnlineHata } from "./protokol";
import { EK_HATALAR, ekHataMi, ekMetinAnahtari, ozelHataMi } from "./hata-kodlari";
import { izAl, izKapat } from "./istek-izi";
import { izDus } from "./akis-izi";
export { EK_HATALAR, ekHataMi } from "./hata-kodlari";

export type EkHataKodu = (typeof EK_HATALAR)[number];
export type EkHata = OnlineHata | EkHataKodu;
/** `ham`: sunucunun istemcinin henüz tanımadığı hata kodu (hata "gecersiz_istek"e düşer; ekran kendi metnini arayabilir). */
export type EkSonuc<T> = { ok: true; deger: T } | { ok: false; hata: EkHata; bitis?: number | null; ham?: string };

export const ekBasarili = <T,>(deger: T): EkSonuc<T> => ({ ok: true, deger });
export const ekBasarisiz = <T = never,>(hata: EkHata, bitis?: number | null): EkSonuc<T> => (bitis !== undefined ? { ok: false, hata, bitis } : { ok: false, hata });

export const bilinenHata = (v: unknown): v is EkHata => hataKoduMu(v) || ekHataMi(v) || ozelHataMi(v);

/** Ek hata kodu → i18n anahtarı ("onl.hh.<kod>", i18n-sayfa/online6.ts); ortak kodlar hata.ts'ten. */
export function ekHataAnahtari(kod: EkHata): string {
  return ekMetinAnahtari(kod) ?? hataAnahtari(kod as OnlineHata);
}

const uyu = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const gecici = (h: string, durum: number) => h === "ag_yok" || h === "zaman_asimi" || durum >= 500;
function durumdanHata(durum: number): EkHata {
  if (durum === 401) return "oturum_gecersiz";
  if (durum === 404) return "bulunamadi";
  if (durum === 429) return "hiz_siniri";
  if (durum >= 500) return "sunucu_hatasi";
  return "gecersiz_istek";
}

export interface EkIstek {
  yontem: "GET" | "POST";
  yol: string;
  govde?: unknown;
  /** Aynı gövdeyle tekrar güvenli mi (GET ya da istekNo'lu POST). */
  tekrar: boolean;
}

/** Tek uç çağrısı: biçim denetiminden geçmeyen yanıt "gecersiz_yanit" olur. */
export async function ekCagir<T>(istek: EkIstek, bicim: (v: unknown) => v is T): Promise<EkSonuc<T>> {
  const taban = sunucuAdresi();
  if (!taban) return ekBasarisiz("sunucu_yok");
  const belirtec = await oturumOku();
  const basliklar: Record<string, string> = { accept: "application/json", ...surumBasligi() };
  if (istek.govde !== undefined) basliklar["content-type"] = "application/json";
  if (belirtec) basliklar.authorization = `Bearer ${belirtec}`;
  const sinir = istek.tekrar ? Math.max(1, DENEME_SAYISI) : 1;
  let son: EkSonuc<unknown> = ekBasarisiz("ag_yok");
  const izli = istek.yontem === "POST" ? izAl(istek.yol, istek.govde) : { govde: istek.govde, imza: null };
  const govde = izli.govde === undefined ? undefined : JSON.stringify(izli.govde);
  for (let n = 0; n < sinir; n++) {
    if (n > 0) await uyu(400 * 3 ** (n - 1));
    const iptal = new AbortController();
    const zamanlayici = setTimeout(() => iptal.abort(), ZAMAN_ASIMI_MS);
    let durum = 0;
    try {
      const yanit = await fetch(taban + istek.yol, {
        method: istek.yontem,
        headers: basliklar,
        body: govde,
        signal: iptal.signal,
      });
      durum = yanit.status;
      let veri: unknown;
      try { veri = await yanit.json(); } catch { veri = undefined; }
      if (yanit.ok) yenilemeOlayi(yanit, belirtec);
      if (yanit.ok) son = veri === undefined ? ekBasarisiz("gecersiz_yanit") : ekBasarili(veri);
      else {
        const g = typeof veri === "object" && veri !== null ? (veri as { hata?: unknown; bitis?: unknown }) : {};
        const bitis = typeof g.bitis === "number" || g.bitis === null ? g.bitis : undefined;
        const kod = bilinenHata(g.hata) ? g.hata : durumdanHata(yanit.status);
        yanitOlayi(kod, yanit.status, !!belirtec);
        const ham = !bilinenHata(g.hata) && typeof g.hata === "string" && /^[a-z_]{2,40}$/.test(g.hata) ? g.hata : undefined;
        son = ham ? { ok: false, hata: kod, ...(bitis !== undefined ? { bitis } : {}), ham } : ekBasarisiz(kod, bitis);
      }
    } catch {
      son = ekBasarisiz(iptal.signal.aborted ? "zaman_asimi" : "ag_yok");
    } finally {
      clearTimeout(zamanlayici);
    }
    izKapat(izli.imza, son, durum);
    if (son.ok || !gecici(son.hata, durum)) break;
  }
  if (!son.ok) return son;
  if (istek.yontem === "POST") izDus(istek.yol, izli.govde, son.deger);
  return bicim(son.deger) ? ekBasarili(son.deger) : ekBasarisiz("gecersiz_yanit");
}

/** WebSocket adresi: https → wss, http → ws (sunucu adresi boşsa undefined). */
export function soketAdresi(yol: string): string | undefined {
  const taban = sunucuAdresi();
  if (!taban) return undefined;
  // WebSocket'te özel başlık her platformda gitmez: sürüm sorguyla da gönderilir (sunucu ?surum= okur).
  const s = ISTEMCI_SURUMU > 0 ? `${yol.includes("?") ? "&" : "?"}surum=${ISTEMCI_SURUMU}` : "";
  return taban.replace(/^http/, "ws") + yol + s;
}

/** Oyun ayı (sunucunun mutlak ay sayacı) → takvim yılı ve ayı; şimdiki saatle hizalanır. */
export function ayTakvimi(a: number, saat: { oyunAyi: number; yil: number; ay: number }): { yil: number; ay: number } {
  const fark = saat.ay - 1 + (a - saat.oyunAyi);
  return { yil: saat.yil + Math.floor(fark / 12), ay: ((fark % 12) + 12) % 12 + 1 };
}

export const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const metinMi = (v: unknown): v is string => typeof v === "string";
export const sayiMi = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
