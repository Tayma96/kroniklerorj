// Boş hana NPC müdavimler (yayın öncesi 2. tur; docs/yayin/oynanabilirlik.md öneri 10): masada gerçek oyuncu
// NPC_MUDAVIM_ESIK'ten azsa bu ay handa vakit geçiren yerleşim NPC'lerinden en çok iki kişi masada "oturur" görünür ve
// tek replik söyler (kısa söz ya da bildiği bir han söylentisi). Koltuk tutmazlar (oyuncu oturunca yer açarlar), sohbet
// etmezler, ses yok, ödül yok, hiçbir eylemin hedefi olmazlar (kimlikleri "n…" biçimindedir; hesap değildir).
//
// Sunucu yetkili ve deterministik: seçim ve replik (yerleşim, han, masa, zaman dilimi) tohumundan; aynı dilimde
// herkes aynı kişileri ve aynı sözü görür. Hız sınırı: MasaDO yerleşime dilim başına en çok bir kez sorar
// (başarısızlıkta NPC_HATA_BEKLE_MS bekler); söz dilim boyunca değişmez.

import { DILLER, type Dil } from "../icerik/adlar.ts";
import { npcMekani } from "../yerlesim/cizelge.ts";
import { npcAdi, npcKimlik, yas } from "../yerlesim/ortak.ts";
import { karma } from "../yerlesim/rastgele.ts";
import { GUVEN_ESIGI, SOYLENTI_OMUR } from "../yerlesim/soylenti.ts";
import type { SoylentiTuru } from "../yerlesim/toplum.ts";
import type { Kasaba } from "../yerlesim/tipler.ts";
import { SALON_NO } from "./kurallar.ts";

/** [PARAMETRE] Bir masada en çok görünen NPC müdavim. */
export const NPC_MUDAVIM_EN_COK = 2;
/** [PARAMETRE] Oturan gerçek oyuncu bu sayının altındaysa NPC'ler görünür (0 oyuncu: 2 NPC, 1 oyuncu: 1 NPC). */
export const NPC_MUDAVIM_ESIK = 2;
/** [PARAMETRE] Salonda en çok NPC ve eşik: boş salonda dört kişi oturur, her oyuncuyla biri yer açar. */
export const NPC_SALON_EN_COK = 4;
/** [PARAMETRE] Seçim ve sözün değiştiği zaman dilimi (gerçek zaman, ms). */
export const NPC_DILIM_MS = 3 * 60 * 60 * 1000;
/** [PARAMETRE] Yerleşim yanıt vermezse yeniden sormadan önce bekleme (ms). */
export const NPC_HATA_BEKLE_MS = 5 * 60 * 1000;
/** [PARAMETRE] Genel söz havuzunun büyüklüğü (istemci metinleri `onl.han.npc.s0..s{N-1}`, 6 dil). */
export const NPC_SOZ_SAYISI = 8;
/** [PARAMETRE] NPC'nin söylentiyi anması için en az yaşı. */
export const NPC_MUDAVIM_YAS = 16;
/** Söylenti repliği olabilen han söylentileri (istemci `onl.han.npc.y.<tur>`; %1 konu oyuncunun adı). */
export const NPC_SOYLENTI_TURLERI = ["hanYemin", "hanAnlasma", "hanIhbar", "hanDuello"] as const satisfies readonly SoylentiTuru[];
/** İstemcinin tanıdığı söz anahtarlarının öneki (başka anahtar gönderilmez). */
export const NPC_SOZ_ONEKI = "onl.han.npc.";

export interface NpcSozu {
  /** i18n anahtarı (`onl.han.npc.s<i>` ya da `onl.han.npc.y.<tur>`). */
  k: string;
  /** Söylentide konu oyuncunun adı (%1). */
  p?: string;
}

export interface NpcMudavim {
  /** NPC kimliği ("n123"); hesap değildir, şikâyet/engel/çıkarma hedefi olamaz. */
  id: string;
  adlar: Record<Dil, string>;
  soz: NpcSozu;
}

export function npcDilimi(simdi: number): number {
  return Math.floor(simdi / NPC_DILIM_MS);
}

/** Bu kadar oyuncu oturunca NPC kalmaz. */
export const npcEsigi = (salon: boolean): number => (salon ? NPC_SALON_EN_COK : NPC_MUDAVIM_ESIK);

/** Masada görünen NPC'ler: oturan gerçek oyuncu sayısına göre (eşik ve üstünde hiç). */
export function gorunenNpc(liste: readonly NpcMudavim[] | undefined, oturan: number, salon = false): NpcMudavim[] {
  const esik = npcEsigi(salon);
  if (!liste?.length || oturan >= esik) return [];
  return liste.slice(0, Math.min(salon ? NPC_SALON_EN_COK : NPC_MUDAVIM_EN_COK, esik - oturan));
}

/**
 * Bu ay handa vakit geçiren yetişkin NPC'lerden deterministik seçim (tohum: yerleşim, han, masa, dilim). Söz: NPC'nin
 * bildiği (güveni eşiğin üstünde, yalanlanmamış, yayılan) bir han söylentisi varsa onu anar; yoksa genel söz havuzundan.
 */
export function npcMudavimSec(k: Kasaba, han: number, masa: number, dilim: number): NpcMudavim[] {
  const tohum = `${k.y}:han${han}:masa${masa}:${dilim}`;
  const aday = k.npc.filter((n) => yas(n.d, k.ay) >= NPC_MUDAVIM_YAS && npcMekani(k, n, k.ay) === "han").map((n) => n);
  aday.sort((a, b) => karma(tohum, a.i) - karma(tohum, b.i) || a.i - b.i);
  const soylentiler = (k.tp?.sy ?? []).filter((s) => !s.y && k.ay - s.a < SOYLENTI_OMUR && (NPC_SOYLENTI_TURLERI as readonly string[]).includes(s.t));
  return aday.slice(0, masa === SALON_NO ? NPC_SALON_EN_COK : NPC_MUDAVIM_EN_COK).map((n) => {
    const bilinen = soylentiler
      .filter((s) => (s.b[String(n.i)] ?? 0) >= GUVEN_ESIGI)
      .sort((a, b) => karma(tohum, n.i, a.i) - karma(tohum, n.i, b.i) || a.i - b.i);
    let soz: NpcSozu | undefined;
    for (const s of bilinen) {
      const ad = k.sakin.find((x) => x.o === s.k)?.ad;
      if (ad) {
        soz = { k: `${NPC_SOZ_ONEKI}y.${s.t}`, p: ad };
        break;
      }
    }
    soz ??= { k: `${NPC_SOZ_ONEKI}s${karma(tohum, "soz", n.i) % NPC_SOZ_SAYISI}` };
    const adlar = Object.fromEntries(DILLER.map((d) => [d, npcAdi(n, d)])) as Record<Dil, string>;
    return { id: npcKimlik(n.i), adlar, soz };
  });
}

const SOZ_ANAHTARI = new RegExp(`^${NPC_SOZ_ONEKI.replace(/\./g, "\\.")}(s[0-9]{1,2}|y\\.[A-Za-z]{1,24})$`);

/** MasaDO: yerleşimden gelen listeyi doğrular (bozuksa boş liste; masa bozulmaz). */
export function npcListesiCoz(ham: unknown, enCok = NPC_MUDAVIM_EN_COK): NpcMudavim[] {
  if (!Array.isArray(ham)) return [];
  const sonuc: NpcMudavim[] = [];
  for (const v of ham.slice(0, enCok)) {
    if (typeof v !== "object" || v === null) continue;
    const o = v as Record<string, unknown>;
    const adlar = o.adlar as Record<string, unknown> | undefined;
    const soz = o.soz as Record<string, unknown> | undefined;
    if (typeof o.id !== "string" || !/^n[0-9]{1,9}$/.test(o.id) || typeof adlar !== "object" || adlar === null) continue;
    if (!DILLER.every((d) => typeof adlar[d] === "string" && (adlar[d] as string).length <= 64)) continue;
    if (typeof soz !== "object" || soz === null || typeof soz.k !== "string" || !SOZ_ANAHTARI.test(soz.k)) continue;
    if (soz.p !== undefined && (typeof soz.p !== "string" || soz.p.length > 64)) continue;
    sonuc.push({
      id: o.id,
      adlar: Object.fromEntries(DILLER.map((d) => [d, adlar[d] as string])) as Record<Dil, string>,
      soz: { k: soz.k, ...(typeof soz.p === "string" ? { p: soz.p } : {}) },
    });
  }
  return sonuc;
}
