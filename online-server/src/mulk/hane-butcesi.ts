// Hane bütçesi (tezgâh modeli §5.2) ve han yolcu havuzu (§5.3): yerleşimin sınırlı NPC talebini raflar ve hanlar
// arasında çekicilikle paylaştıran saf hesap. Rastgelelik yoktur; sıra sabittir (mal kataloğu sırası, dükkân kimliği,
// satır no), bu yüzden aynı girdi her zaman aynı sonucu verir (tekrar güvenli, kaçan aylar sırayla işlenebilir).
//
// Değişmez: bir meslekte harcanan ≤ B + geçen aydan aktarılan (≤ B); aylar toplamında NPC'nin dükkânlara harcadığı
// ≤ ΣB (dükkân sayısı akçe basmaz). Han payları toplamı ≤ Y. Her satır neden kodu ve F/Q/R/H çarpanlarıyla döner (gizli sayı yok).

import type { YerlesimTuru } from "../dunya-veri.ts";
import { MALLAR, MAL_IDLERI, type MalId } from "../icerik/mallar.ts";
import type { MeslekId } from "../icerik/meslekler.ts";
import { KALITE_DEGER_CARPANI, type Kalite } from "../yerlesim/kalite.ts";
import { KALITE_GELIR_YUZDE, NPC_GELIR_TAVAN } from "./kurallar.ts";
import {
  DUKKAN_NPC_TAVAN,
  DUKKAN_TAVAN_AKTARIM_AY,
  F_ALT,
  F_US,
  F_UST,
  HANE_BUTCESI,
  H_TAVAN_YUZDE,
  KITLIK_BUTCE_CARPANI,
  NPC_HAN_CEKICILIK,
  NPC_TAVAN_CARPANI,
  PAY_YONTEMI,
  Q_CARPANI,
  R_BOLEN,
  R_TABAN,
  URETICI_MESLEKLER,
  YOLCU_BUTCESI,
  YOLCU_FIYAT_US,
  YOLCU_TAVAN_CARPANI,
  type PayYontemi,
} from "./tezgah-kurallar.ts";

/** Satırın NPC'ye satılamama/az satılma nedeni (gün sonu dökümü). */
export type Neden = "butce" | "stok" | "tavan" | "rakip" | "seviyeTavani" | "seviyeAsimi" | "pahali";
/** Meslek düzeyi: rafta hiç malı yoksa bütçe "kimse satmadı" diye yanar. */
export type MeslekNedeni = "kimseSatmadi" | "satildi";

export interface TalepSatiri {
  /** Eşsiz satır anahtarı ("<işletme>#<no>"), dükkân kimliği, mal, kalite, rafta adet, birim fiyat. */
  id: string;
  dukkan: string;
  mal: MalId;
  q: Kalite;
  adet: number;
  fiyat: number;
  /** H girdisi: beceri/hizmet etkisi yüzdesi (Dilim 1'de 0). */
  hYuzde?: number;
}

export interface Dukkan {
  id: string;
  itibar: number;
  /** Bu ay kalan NPC hasılat tavanı (seviye tavanı). */
  tavan: number;
  /** Aktarımla birlikte erişilebilecek en yüksek tavan: birim fiyatı bunu aşan satır bu seviyede NPC'ye hiç satılamaz. */
  enCok?: number;
}

/** Dükkânın bu ayki NPC tavanı: seviyenin aylık tavanı + geçen aydan kalan (≤ DUKKAN_TAVAN_AKTARIM_AY ay). */
export function dukkanTavani(seviye: number, devir = 0): { aylik: number; gelen: number; tavan: number; enCok: number } {
  const aylik = DUKKAN_NPC_TAVAN[seviye] ?? DUKKAN_NPC_TAVAN[0]!;
  const gelen = Math.max(0, Math.min(devir, aylik * DUKKAN_TAVAN_AKTARIM_AY));
  return { aylik, gelen, tavan: aylik + gelen, enCok: aylik * (1 + DUKKAN_TAVAN_AKTARIM_AY) };
}

export interface Carpanlar {
  F: number;
  Q: number;
  R: number;
  H: number;
}

export interface SatirSonucu {
  id: string;
  dukkan: string;
  mal: MalId;
  q: Kalite;
  fiyat: number;
  /** Satılan adet ve hasılat; satıştan sonra rafta kalan. */
  adet: number;
  hasilat: number;
  kalan: number;
  /** Pay (0–1) ve çarpanları; çekicilik a = F × Q × R × H. */
  pay: number;
  a: number;
  carpan: Carpanlar;
  /** Bu malın o ayki bütçesi ve NPC fiyat tavanı. */
  bMal: number;
  npcTavan: number;
  neden: Neden;
}

export interface MeslekOzeti {
  meslek: MeslekId;
  B: number;
  kitlik: boolean;
  malSayisi: number;
  harcanan: number;
  /** Geçen aydan aktarılan ve bu aydan sonraya kalan bütçe (akçe). */
  gelen: number;
  devir: number;
  neden: MeslekNedeni;
}

export interface TalepSonucu {
  yontem: PayYontemi;
  satirlar: SatirSonucu[];
  meslekler: MeslekOzeti[];
  /** ΣB ve NPC'nin dükkânlara harcadığı toplam (≤ ΣB). */
  butce: number;
  harcanan: number;
}

const yuvarla = (x: number, b = 4) => Math.round(x * 10 ** b) / 10 ** b;

/** Malın adil birimi taban × kalite değer çarpanı (kç). */
export function adil(mal: MalId, q: Kalite): number {
  return MALLAR[mal].taban * (KALITE_DEGER_CARPANI[q] ?? 1);
}

/** NPC fiyat tavanı (birim; aşan satır NPC'ye satmaz). */
export function npcTavani(mal: MalId, q: Kalite): number {
  return Math.floor(NPC_TAVAN_CARPANI * adil(mal, q) + 1e-9);
}

/** H çarpanı: 1 + toplam% (tavanlı). Dilim 1'de kancalar boştur. */
export function hCarpani(yuzde = 0): number {
  return 1 + Math.max(0, Math.min(H_TAVAN_YUZDE, yuzde)) / 100;
}

/** Satır çekiciliği ve çarpanları (döküm). */
export function cekicilik(mal: MalId, q: Kalite, fiyat: number, itibar: number, hYuzde = 0): Carpanlar & { a: number } {
  const oran = Math.max(F_ALT, Math.min(F_UST, adil(mal, q) / Math.max(1, fiyat)));
  const F = yuvarla(oran ** F_US);
  const Q = Q_CARPANI[q] ?? 1;
  const R = yuvarla(R_TABAN + Math.max(0, itibar) / R_BOLEN);
  const H = hCarpani(hYuzde);
  return { F, Q, R, H, a: yuvarla(F * Q * R * H, 6) };
}

/** Meslek başına aylık bütçe B; o meslekte yerleşimde yaşayan oyuncu yoksa kıtlık çarpanı. */
export function meslekButcesi(tur: YerlesimTuru, oyuncuSayisi: (m: MeslekId) => number): Map<MeslekId, { B: number; kitlik: boolean }> {
  const s = new Map<MeslekId, { B: number; kitlik: boolean }>();
  for (const m of URETICI_MESLEKLER) {
    const kitlik = oyuncuSayisi(m) <= 0;
    s.set(m, { B: Math.floor(HANE_BUTCESI[tur] * (kitlik ? KITLIK_BUTCE_CARPANI : 1)), kitlik });
  }
  return s;
}

/**
 * [PARAMETRE] Harcanmayan hane bütçesi en çok bir ay sonraya, en çok bir aylık B kadar aktarılır (Y3): pahalı mal iki
 * ayda bir satılabilir; bir birimi iki aylık bütçeyi aşan mal NPC'ye hiç satılmaz ("pahali").
 */
export const BUTCE_AKTARIM_AY = 1;
/** Kasabalının bu meslekte bir mala verebileceği en çok birim fiyat (bu ay + aktarılan). */
export const npcBirimEnCok = (B: number): number => B * (1 + BUTCE_AKTARIM_AY);

const MAL_SIRA = new Map(MAL_IDLERI.map((m, i) => [m, i]));

/**
 * Yerleşimin bütün raf satırları için NPC talebini çözer. `satirlar`: rafta adedi olan satırlar (sıra önemsiz;
 * içeride sabitlenir). `dukkanlar`: itibar ve bu ay kalan seviye tavanı. Saf; girdileri değiştirmez.
 */
export function talepCoz(
  tur: YerlesimTuru,
  satirlar: readonly TalepSatiri[],
  dukkanlar: ReadonlyMap<string, Dukkan>,
  oyuncuSayisi: (m: MeslekId) => number,
  yontem: PayYontemi = PAY_YONTEMI,
  devreden: Partial<Record<MeslekId, number>> = {},
): TalepSonucu {
  const butceler = meslekButcesi(tur, oyuncuSayisi);
  const sirali = satirlar
    .filter((s) => s.adet > 0 && MALLAR[s.mal].taban > 0 && dukkanlar.has(s.dukkan))
    .sort((a, b) => (MAL_SIRA.get(a.mal)! - MAL_SIRA.get(b.mal)!) || (a.dukkan < b.dukkan ? -1 : a.dukkan > b.dukkan ? 1 : 0) || (a.id < b.id ? -1 : 1));
  const kalanTavan = new Map([...dukkanlar].map(([id, d]) => [id, Math.max(0, d.tavan)]));
  const sonuc: SatirSonucu[] = [];
  const ozet = new Map<MeslekId, { gelen: number; harcanan: number; malSayisi: number }>();
  const gelenler = new Map(URETICI_MESLEKLER.map((m) => [m, Math.max(0, Math.min(devreden[m] ?? 0, (butceler.get(m)?.B ?? 0) * BUTCE_AKTARIM_AY))]));
  for (const meslek of new Set(sirali.map((s) => MALLAR[s.mal].meslek))) {
    const B = butceler.get(meslek)?.B ?? 0;
    const gelen = gelenler.get(meslek) ?? 0;
    const grup = sirali.filter((s) => MALLAR[s.mal].meslek === meslek);
    const r = meslekCoz(grup, B, gelen, dukkanlar, kalanTavan, yontem);
    ozet.set(meslek, { gelen, harcanan: r.satirlar.reduce((t, x) => t + x.hasilat, 0), malSayisi: r.malSayisi });
    sonuc.push(...r.satirlar);
  }
  const meslekler: MeslekOzeti[] = URETICI_MESLEKLER.map((m) => {
    const b = butceler.get(m)!;
    const o = ozet.get(m);
    const n = o?.malSayisi ?? 0;
    const harcanan = o?.harcanan ?? 0;
    const gelen = n > 0 ? o!.gelen : 0;
    // Rafta o meslekten satılabilir mal yoksa bütçe yanar; varsa artan (en çok bir aylık B) sonraki aya kalır.
    const devir = n > 0 ? Math.max(0, Math.min(b.B * BUTCE_AKTARIM_AY, b.B + gelen - harcanan)) : 0;
    return { meslek: m, B: b.B, kitlik: b.kitlik, malSayisi: n, harcanan, gelen, devir, neden: n > 0 ? "satildi" : "kimseSatmadi" };
  });
  return {
    yontem,
    satirlar: sonuc,
    meslekler,
    butce: meslekler.reduce((t, m) => t + m.B, 0),
    harcanan: sonuc.reduce((t, x) => t + x.hasilat, 0),
  };
}

interface Is {
  s: TalepSatiri;
  c: Carpanlar & { a: number };
  tavan: number;
  uygun: boolean;
  /** Mal içindeki pay (0–1), bu ayki akçe hakkı ve satılan adet. */
  pay: number;
  hak: number;
  adet: number;
}

/**
 * Bir mesleğin rafları. Havuz = B + geçen aydan aktarılan. Hak önce satılabilir mallara eşit, malın içinde satırlara
 * çekicilikle bölünür; her satır hakkı kadar birim alır, kalan havuz hakkı en çok eksik kalan ve fiyatı kalan havuza
 * sığan satırdan başlayarak birer birer harcanır. Böylece çeşit koymak bütçeyi yakmaz. Birimi eşit paydan pahalı
 * mal varsa "önce o maldan bir birim" dağıtımları da denenir ve en çok harcayan dağıtım seçilir (eşitlikte ilki).
 */
function meslekCoz(grup: readonly TalepSatiri[], B: number, gelen: number, dukkanlar: ReadonlyMap<string, Dukkan>, kalanTavan: Map<string, number>, yontem: PayYontemi): { satirlar: SatirSonucu[]; malSayisi: number } {
  const havuz = B + gelen;
  const enCok = npcBirimEnCok(B);
  const temel: Is[] = grup.map((s) => {
    const tavan = npcTavani(s.mal, s.q);
    return { s, c: cekicilik(s.mal, s.q, s.fiyat, dukkanlar.get(s.dukkan)!.itibar, s.hYuzde ?? 0), tavan, uygun: s.fiyat <= tavan && s.fiyat <= enCok && s.fiyat <= (dukkanlar.get(s.dukkan)!.enCok ?? Infinity), pay: 0, hak: 0, adet: 0 };
  });
  // Fiyatı NPC tavanını ya da kasabalının verebileceğini aşan satır bütçeyi sulandırmaz.
  const mallar = [...new Set(temel.filter((x) => x.uygun).map((x) => x.s.mal))];
  const bMal = Math.floor(havuz / Math.max(1, mallar.length));
  for (const mal of mallar) {
    const l = temel.filter((x) => x.uygun && x.s.mal === mal);
    const toplam = l.reduce((t, x) => t + x.c.a, 0);
    for (const x of l) {
      x.pay = toplam > 0 ? x.c.a / toplam : 0;
      x.hak = bMal * x.pay;
    }
  }
  const birim = (x: Is) => (yontem === "adet" ? adil(x.s.mal, x.s.q) : x.s.fiyat);
  const dagit = (once: MalId | undefined) => {
    const isler = temel.map((x) => ({ ...x }));
    const tavan = new Map(kalanTavan);
    let kalan = havuz;
    const sigar = (x: Is) => x.uygun && x.adet < x.s.adet && x.s.fiyat <= kalan && x.s.fiyat <= (tavan.get(x.s.dukkan) ?? 0);
    const ver = (x: Is) => {
      x.adet++;
      kalan -= x.s.fiyat;
      tavan.set(x.s.dukkan, (tavan.get(x.s.dukkan) ?? 0) - x.s.fiyat);
    };
    const eksik = (x: Is) => x.hak - x.adet * x.s.fiyat;
    const enEksik = (l: Is[]) => l.reduce<Is | undefined>((en, x) => (!en || eksik(x) > eksik(en) + 1e-9 ? x : en), undefined);
    if (once) {
      const x = enEksik(isler.filter((y) => y.s.mal === once && sigar(y)));
      if (x) ver(x);
    }
    for (const x of isler) while (sigar(x) && (x.adet + 1) * birim(x) <= x.hak + 1e-9) ver(x);
    for (let x = enEksik(isler.filter(sigar)); x; x = enEksik(isler.filter(sigar))) ver(x);
    return { isler, tavan, harcanan: havuz - kalan };
  };
  let en = dagit(undefined);
  for (const mal of mallar) {
    if (Math.min(...temel.filter((x) => x.uygun && x.s.mal === mal).map((x) => x.s.fiyat)) <= bMal) continue;
    const d = dagit(mal);
    if (d.harcanan > en.harcanan) en = d;
  }
  for (const [id, t] of en.tavan) kalanTavan.set(id, t);
  const satirlar = en.isler.map((x): SatirSonucu => {
    const n = grup.filter((s) => s.mal === x.s.mal).length;
    const tavanDoldu = x.s.fiyat > (kalanTavan.get(x.s.dukkan) ?? 0);
    const neden: Neden = x.s.fiyat > x.tavan ? "tavan" : x.s.fiyat > enCok ? "pahali" : !x.uygun ? "seviyeAsimi" : x.adet >= x.s.adet ? "stok" : tavanDoldu ? "seviyeTavani" : n > 1 && x.pay < 1 / n ? "rakip" : "butce";
    return {
      id: x.s.id,
      dukkan: x.s.dukkan,
      mal: x.s.mal,
      q: x.s.q,
      fiyat: x.s.fiyat,
      adet: x.adet,
      hasilat: x.adet * x.s.fiyat,
      kalan: x.s.adet - x.adet,
      pay: yuvarla(x.pay),
      a: x.c.a,
      carpan: { F: x.c.F, Q: x.c.Q, R: x.c.R, H: x.c.H },
      bMal,
      npcTavan: x.tavan,
      neden,
    };
  });
  return { satirlar, malSayisi: mallar.length };
}

// ── Han yolcu havuzu (§5.3) ──

export interface YolcuHani {
  no: number;
  /** null: NPC hanı (sahipsiz 1. han; sabit çekicilik, payı yanar). */
  isletme: string | null;
  fc: number;
  /** Kalite toplamı (kademe), işletme itibarı, seviye sırası. */
  kalite: number;
  itibar: number;
  seviye: number;
  hYuzde?: number;
}

export interface YolcuPayi {
  no: number;
  isletme: string | null;
  a: number;
  carpan: { F: number; K: number; R: number; H: number };
  pay: number;
  /** Paydan düşen (Y × pay) ve tavanlı tutar (akçe; NPC hanında yanar). */
  hak: number;
  tutar: number;
  tavan: number;
}

export interface YolcuSonucu {
  Y: number;
  hanlar: YolcuPayi[];
  /** Oyuncu hanlarına giden toplam (≤ Y). */
  dagitilan: number;
}

/** Açık hanlar yerleşimin Y bütçesini çekicilikle paylaşır; han başına seviye tavanı sürer. */
export function yolcuCoz(tur: YerlesimTuru, hanlar: readonly YolcuHani[]): YolcuSonucu {
  const Y = YOLCU_BUTCESI[tur];
  const ic = [...hanlar]
    .sort((a, b) => a.no - b.no)
    .map((h) => {
      if (h.isletme === null) return { h, carpan: { F: 1, K: 1, R: 1, H: 1 }, a: NPC_HAN_CEKICILIK };
      const F = yuvarla((100 / Math.max(1, h.fc)) ** YOLCU_FIYAT_US);
      const K = yuvarla(1 + (h.kalite * KALITE_GELIR_YUZDE) / 100);
      const R = yuvarla(R_TABAN + Math.max(0, h.itibar) / R_BOLEN);
      const H = hCarpani(h.hYuzde ?? 0);
      return { h, carpan: { F, K, R, H }, a: yuvarla(F * K * R * H, 6) };
    });
  const toplamA = ic.reduce((t, x) => t + x.a, 0);
  const sonuc = ic.map((x): YolcuPayi => {
    const pay = toplamA > 0 ? x.a / toplamA : 0;
    const hak = Math.floor(Y * pay + 1e-9);
    const tavan = x.h.isletme === null ? hak : Math.floor((NPC_GELIR_TAVAN[x.h.seviye] ?? NPC_GELIR_TAVAN[0]!) * YOLCU_TAVAN_CARPANI[tur]);
    return { no: x.h.no, isletme: x.h.isletme, a: x.a, carpan: x.carpan, pay: yuvarla(pay), hak, tutar: Math.min(hak, tavan), tavan };
  });
  return { Y, hanlar: sonuc, dagitilan: sonuc.filter((x) => x.isletme !== null).reduce((t, x) => t + x.tutar, 0) };
}
