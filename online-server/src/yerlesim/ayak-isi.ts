// Ayak işi: ilk günden açık dört küçük iş. Her biri 1 takat, ayda bir kez; 1–2 akçe ve küçük bir beceri, nam ya da
// tanışıklık verir. 13 altında herkese, 13'ten sonra yalnız mesleği olmayana açıktır; meslek seçilince kapanır.
// NPC'ye yapılan "ayakIsi" eyleminden (eylem.ts, zarlı, öğrenmenin 4. günü) ayrıdır: burada zar ve hedef seçimi yoktur.

import type { Dil } from "../icerik/adlar.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { GONUL_KUCUK, halDegistir, halGorunumu, IS_KONDISYON } from "./hal.ts";
import { beceriEkle, karakterYasi, namEkle, takatHarca, takatTazele, type Beceri, type Nam } from "./karakter.ts";
import { karma } from "./rastgele.ts";
import { gorusKat } from "./siparis.ts";
import { TEMEL_IS_YASI } from "./temel-is.ts";
import { kisiAdi, npcKimlik, yas } from "./ortak.ts";
import type { IliskiHaritasi, Karakter, Kasaba, Npc } from "./tipler.ts";

/** [PARAMETRE] Ayak işinin alt yaşı ve takat bedeli. */
export const AYAK_ISI_ALT_YAS = 7;
export const AYAK_ISI_TAKAT = 1;
/** [PARAMETRE] Haber götürülen komşunun görüşüne katılan puan (NPC başına aylık görüş tavanı içinde). */
export const HABER_GORUS = 3;

interface AyakIsi { akce: number; beceri?: [Beceri, number]; nam?: [Nam, number]; tanisik?: boolean }
/** [PARAMETRE] İşler ve ücretleri. Ayda toplam 6 akçe: temel işin takat başına ücretinin (kapı ücreti 5) en çok %40'ı. */
export const AYAK_ISLERI = {
  su: { akce: 1, nam: ["caliskanlik", 1] },
  supur: { akce: 2, beceri: ["ticaret", 1] },
  haber: { akce: 1, beceri: ["soz", 1], tanisik: true },
  suru: { akce: 2, beceri: ["zanaat", 1] },
} as const satisfies Record<string, AyakIsi>;
export type AyakIsiId = keyof typeof AYAK_ISLERI;
export const AYAK_ISI_IDLERI = Object.keys(AYAK_ISLERI) as AyakIsiId[];

const bit = (id: AyakIsiId) => 1 << AYAK_ISI_IDLERI.indexOf(id);
const maske = (k: Karakter, ay: number) => (k.kc && k.kc[0] === ay ? k.kc[1] : 0);
/** Ayak işi açık mı: 7 yaş ve üstü; 13'ten sonra yalnız mesleksiz (mesleği olan temel işlerden kazanır). */
export const ayakIsiAcik = (k: Karakter, ay: number) => {
  const y = karakterYasi(k, ay);
  return y >= AYAK_ISI_ALT_YAS && (y < TEMEL_IS_YASI || !k.ms?.a);
};

/** Haberin gittiği komşu: hane dışından bir yetişkin; oyuncuya ve aya göre deterministik. */
function haberKomsusu(kasaba: Kasaba, k: Karakter, ay: number): Npc | undefined {
  const adaylar = kasaba.npc.filter((n) => n.e !== k.e && yas(n.d, ay) >= 18);
  return adaylar.length ? adaylar[karma("haber", kasaba.y, k.o, ay) % adaylar.length] : undefined;
}

/** GET yerleşim `ben.ayakIsleri`: açık değilse null; her iş için ücret, kazanç ve bu ay yapıldı mı. */
export function ayakIsiOnizleme(k: Karakter, ay: number) {
  if (!ayakIsiAcik(k, ay)) return null;
  const m = maske(k, ay);
  return AYAK_ISI_IDLERI.map((id) => {
    const is: AyakIsi = AYAK_ISLERI[id];
    return {
      is: id, takat: AYAK_ISI_TAKAT, akce: is.akce, yapildi: (m & bit(id)) !== 0,
      ...(is.beceri ? { beceri: is.beceri[0] } : {}), ...(is.nam ? { nam: is.nam[0] } : {}), tanisik: is.tanisik === true,
    };
  });
}

export function ayakIsiYap(kasaba: Kasaba, k: Karakter, ili: IliskiHaritasi, idHam: unknown, ay: number, dil: Dil): Sonuc<Record<string, unknown>> {
  if (typeof idHam !== "string" || !Object.hasOwn(AYAK_ISLERI, idHam)) return hata("eylem_gecersiz");
  const id = idHam as AyakIsiId;
  if (karakterYasi(k, ay) >= TEMEL_IS_YASI && k.ms?.a) return hata("ayak_isi_buyudun");
  if (!ayakIsiAcik(k, ay)) return hata("yas_kapisi");
  const m = maske(k, ay);
  if (m & bit(id)) return hata("ayak_isi_yapildi");
  takatTazele(k, ay);
  if (!takatHarca(k, ay, AYAK_ISI_TAKAT)) return hata("takat_yok");
  const is: AyakIsi = AYAK_ISLERI[id];
  k.kc = [ay, m | bit(id)];
  k.pa += is.akce;
  const beceri = is.beceri ? beceriEkle(k, ay, is.beceri[0], is.beceri[1]) : 0;
  const nam = is.nam ? namEkle(k, ay, is.nam[0], is.nam[1]) : 0;
  const komsu = is.tanisik ? haberKomsusu(kasaba, k, ay) : undefined;
  const gorus = komsu ? gorusKat(ili, komsu.i, HABER_GORUS, ay, "ayakIsi") : 0;
  halDegistir(k, ay, { kondisyon: -IS_KONDISYON * AYAK_ISI_TAKAT, gonul: GONUL_KUCUK }, "hal.neden.ayakIsi");
  return basarili({
    is: id, akce: is.akce,
    beceri: is.beceri && beceri > 0 ? { [is.beceri[0]]: beceri } : {},
    nam: is.nam && nam > 0 ? { [is.nam[0]]: nam } : {},
    komsu: komsu ? { id: npcKimlik(komsu.i), ad: kisiAdi(kasaba, npcKimlik(komsu.i), dil) ?? "", gorus } : null,
    ayakIsleri: ayakIsiOnizleme(k, ay),
    hal: halGorunumu(k, ay),
  });
}
