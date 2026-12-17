// Hesap silme (Play "hesap ve veri silme" şartı; docs/yayin/denetim-online.md ENGEL 1). Saf kurallar:
//   - İstek gövdesi: ikinci adımın onay metni (istemci iki adımlı onaydan sonra gönderir) + istekNo.
//   - Silinen hesabın kimliği her DO'da tek bir rastgele "silinmiş" kimliğiyle değiştirilir (anon). Bu kimlik hesaptan
//     türetilmez (karma değil, rastgele): yasal saklama için tutulan şikâyet/işlem kaydı artık kişiye bağlanamaz.
//   - Karakter dünyada sahipsiz bir sakin olarak kalır (mülk, işletme, ilan ve sözleşme tutarlılığı bozulmasın; akçe
//     yok edilmez), adı NPC adı havuzundan yeni bir adla değiştirilir ve geçmiş olay/kronik satırlarındaki adı da silinir.
// HesapDO yürütür (src/hesap-do.ts); her adım tekrar güvenlidir, yerel silme en sondadır.

import { AD_HAVUZLARI } from "../icerik/adlar.ts";
import { istekNoCoz } from "../mantik.ts";
import { basarili, hata, type Sonuc } from "../tipler.ts";
import { npcAdi } from "../yerlesim/ortak.ts";
import { dizinSec, tohumlu } from "../yerlesim/rastgele.ts";

/** [PARAMETRE] İkinci adımda istemcinin gönderdiği onay metni (dile bağlı değildir; ekranda oyuncu ayrıca onaylar). */
export const SILME_ONAY_METNI = "HESABIMI_SIL";
/** Silinmiş hesap kimliklerinin öneki (gerçek DO kimliği bu önekle başlamaz). */
export const SILINMIS_ONEK = "silinmis:";
/** [PARAMETRE] Veri dökümü (`GET /v1/hesap/veri`) için iki istek arası en az süre (ms). */
export const VERI_DOKUM_ARALIK_MS = 60_000;

function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** POST /v1/hesap/sil {onay: SILME_ONAY_METNI, istekNo}. */
export function silmeGovdesiCoz(govde: unknown): Sonuc<{ istekNo: string }> {
  const no = istekNoCoz(govde);
  if (!no.ok) return no;
  if (!nesneMi(govde) || govde.onay !== SILME_ONAY_METNI) return hata("silme_onay");
  return basarili({ istekNo: no.deger });
}

/** Rastgele silinmiş kimlik (96 bit; base16). `rastgele` testte sabitlenebilir. */
export function anonKimlik(rastgele: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  return SILINMIS_ONEK + [...rastgele(12)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function silinmisMi(h: unknown): boolean {
  return typeof h === "string" && h.startsWith(SILINMIS_ONEK);
}

/** Sahipsiz kalan karakterin yeni adı: yerleşim ve yerel kimlikten belirlenimli NPC adı (cinsiyet korunur). */
export function anonimAd(o: string, yerlesim: string, k: 0 | 1): string {
  const r = tohumlu("silinmis-ad", yerlesim, o);
  const h = AD_HAVUZLARI.tr;
  return npcAdi({ a: dizinSec((k ? h.f : h.m).length, r), s: dizinSec(h.s.length, r), k }, "tr");
}

/**
 * Derin yürüyüşle kişi başvurularındaki adı değiştirir: `{i: o, ad}` (olay/kronik KisiRef), `{o: o, ad}` (ilan, işletme
 * kişisi) ve `{id: o, ad}` (görünüm) biçimleri. Nesneleri yerinde değiştirir; değişen başvuru sayısını döndürür.
 */
export function adiTemizle(v: unknown, o: string, yeniAd: string, derinlik = 0): number {
  if (derinlik > 24 || typeof v !== "object" || v === null) return 0;
  let n = 0;
  if (Array.isArray(v)) {
    for (const x of v) n += adiTemizle(x, o, yeniAd, derinlik + 1);
    return n;
  }
  const r = v as Record<string, unknown>;
  if ((r.i === o || r.o === o || r.id === o) && typeof r.ad === "string" && r.ad !== yeniAd) {
    r.ad = yeniAd;
    n++;
  }
  for (const x of Object.values(r)) if (typeof x === "object" && x !== null) n += adiTemizle(x, o, yeniAd, derinlik + 1);
  return n;
}

/**
 * Derin kopya: `eski` geçen her metni (`eski` içeren metinler dahil) ve anahtarı `yeni` ile değiştirir. Değişmediyse
 * aynı başvuru döner (çağıran yazıp yazmayacağını buna göre seçer).
 */
export function kimlikDegistir<T>(v: T, eski: string, yeni: string, derinlik = 0): T {
  if (!eski || derinlik > 32) return v;
  if (typeof v === "string") return (v.includes(eski) ? v.split(eski).join(yeni) : v) as T;
  if (typeof v !== "object" || v === null) return v;
  if (Array.isArray(v)) {
    let degisti = false;
    const yeniDizi = v.map((x) => {
      const y = kimlikDegistir(x, eski, yeni, derinlik + 1);
      if (y !== x) degisti = true;
      return y;
    });
    return (degisti ? yeniDizi : v) as T;
  }
  let degisti = false;
  const sonuc: Record<string, unknown> = {};
  for (const [a, x] of Object.entries(v as Record<string, unknown>)) {
    const yA = a.includes(eski) ? a.split(eski).join(yeni) : a;
    const yX = kimlikDegistir(x, eski, yeni, derinlik + 1);
    if (yA !== a || yX !== x) degisti = true;
    sonuc[yA] = yX;
  }
  return (degisti ? sonuc : v) as T;
}

/** Silme sonucu (istemciye döner; tombstone'da saklanır, tekrar gelen aynı istekNo aynısını alır). */
export interface SilmeSonucu {
  silindi: true;
  zaman: number;
}

/**
 * Yarıda kalan silmenin süreç kaydı (HesapDO `silmeSuruyor`). İlk denemenin başında yazılır; yeniden denemeler aynı
 * `anon`u ve ilk denemede yerleşimlerden dönen adları/işletmeleri kullanır (yerleşim ikinci çağrıda hesabı artık
 * tanımadığı için bunları yeniden veremez). Yerel silmeyle birlikte kalkar.
 */
export interface SilmeSureci {
  anon: string;
  /** yerleşim → (yerel karakter kimliği → yeni ad). */
  adlar: Record<string, Record<string, string>>;
  /** Barınma/arşiv kaydından gelen öteki yerleşimler. */
  gecmis: string[];
  /** yerleşim → işletme kimlikleri. */
  isletmeler: Record<string, string[]>;
}

/** Yerleşimin `hesapSil` yanıtını süreç kaydına katar (birleşim; ilk denemenin adları korunur). Saf. */
export function silmeSurecineKat(s: SilmeSureci, yerlesim: string, r: { gecmis?: string[]; isletmeler?: string[]; adlar?: Record<string, string> }): SilmeSureci {
  return {
    anon: s.anon,
    adlar: { ...s.adlar, [yerlesim]: { ...(r.adlar ?? {}), ...(s.adlar[yerlesim] ?? {}) } },
    gecmis: [...new Set([...s.gecmis, ...(r.gecmis ?? [])])].sort(),
    isletmeler: { ...s.isletmeler, [yerlesim]: [...new Set([...(s.isletmeler[yerlesim] ?? []), ...(r.isletmeler ?? [])])].sort() },
  };
}

/** HesapDO'da silmeden sonra kalan tek kayıt: kişisel veri içermez. */
export interface SilmeIzi {
  z: number;
  /** Uygulama içi silmenin istekNo'su (yönetimden silmede yok). */
  n?: string;
}

/** Derin kopya: dizilerden `{hesap: h}` ya da `{h: h}` taşıyan öğeleri atar (levha gibi herkese açık listeler). */
export function hesapAyikla<T>(v: T, h: string, derinlik = 0): T {
  if (derinlik > 16 || typeof v !== "object" || v === null) return v;
  if (Array.isArray(v)) {
    let degisti = false;
    const sonuc: unknown[] = [];
    for (const x of v) {
      if (nesneMi(x) && (x.hesap === h || x.h === h)) {
        degisti = true;
        continue;
      }
      const y = hesapAyikla(x, h, derinlik + 1);
      if (y !== x) degisti = true;
      sonuc.push(y);
    }
    return (degisti ? sonuc : v) as T;
  }
  let degisti = false;
  const sonuc: Record<string, unknown> = {};
  for (const [a, x] of Object.entries(v as Record<string, unknown>)) {
    if (a === h) {
      degisti = true;
      continue;
    }
    const y = hesapAyikla(x, h, derinlik + 1);
    if (y !== x) degisti = true;
    sonuc[a] = y;
  }
  return (degisti ? sonuc : v) as T;
}
