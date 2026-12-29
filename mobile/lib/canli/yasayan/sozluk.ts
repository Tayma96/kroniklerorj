// Hangi kart hangi yaşayan sahneye düşer ve şıkkın sonucu orada NASIL olur. Saf veri ve kural; resim, saat, motor bilmez.
// Kapıya gelen teklifler (komşu borcu, kardeş isteği …) kendiliğinden düşer: sonuç şıkkın kesedeki etkisinden okunur. İkilemlerde kapıdaki yabancının yüzü burada sabittir
// (kart onu adıyla anmaz) ve şıkların karşılığı yazılıdır; motor değişirse scripts/_smoke/yasayan-check.cjs uyarır.
import { npcKimlik } from "../../npc-portre";
import type { SesKisisi } from "../../ses-insan";
import type { SahneModel, SahneSonuc } from "../../sayfa/ana/sahne-model";
import { kisiYuzu, type KisiYuz } from "./kisi-ciz";
import type { KapiEylem } from "./kapi-ciz";
import { elYasi, type ElYasi } from "./el-ciz";
import type { KeseEylem } from "./kese-ciz";

export type CanliSahne = { /** oyuncunun eli */ ben: ElYasi } & ({ yer: "kapi"; yuz: KisiYuz; iz: number; kisi: SesKisisi; /** kartta adı geçmeyen yabancı: açılış sesi buradan gelir */ yabanci: boolean } | { yer: "kese"; dusen: boolean; bakan: boolean });
export type Eylem = KapiEylem | KeseEylem;

/** Kapıda karşılıklı konuşulan teklifler. Dünür heyeti, hakemlik (iki kişi) ve haber gönderen tanıdık kapıda değildir. */
export const KAPI_TEKLIF = "borc kardes yardim kirgin miras canborcu mahkeme araci kefil helal".split(" ");
/** ikilem → kapıdakinin cinsi, yaşı, yüzü; şıkların karşılığı. */
export const KAPI_IKILEM: Record<string, [cins: "e" | "k", yas: number, yuz: string, sonuc: KapiEylem[]]> = {
  gece_misafiri: ["e", 42, "e06", ["buyur", "reddet"]], emanet_kese: ["e", 38, "e01", ["ver", "reddet"]], dervis: ["e", 66, "e04", ["buyur", "reddet"]], yetim: ["e", 14, "e07", ["buyur", "reddet"]],
  yetim_cirak: ["e", 15, "e02", ["buyur", "reddet"]], vali_dilek: ["e", 68, "e08", ["buyur", "reddet"]], eski_rakip: ["e", 62, "e03", ["ver", "reddet"]], gec_hesap: ["e", 30, "e07", ["ver", "reddet"]],
  orta_vergi: ["e", 45, "e02", ["ver", "reddet"]], harac: ["e", 48, "e08", ["al", "reddet"]], usta_siparis: ["e", 50, "e04", ["kabul", "reddet"]], yasli_nasihat: ["e", 20, "e03", ["kabul", "al"]], yasli_eskidost: ["e", 64, "e01", ["kabul", "al"]],
  mulk_kiraci_dert: ["e", 34, "e06", ["kabul", "al"]], fest_kis_3: ["e", 36, "e03", ["buyur", "kabul"]], ata_comert: ["e", 40, "e01", ["al", "kabul"]], ata_hile: ["e", 63, "e06", ["ver", "reddet"]],
};
/** Yerde bir kese: `dusen` gözünün önünde düşer; öteki zaten yerdedir. `bakan`: metindeki gibi uzaktan bakan adam. */
export const KESE_IKILEM: Record<string, { dusen: boolean; bakan?: boolean; sonuc: KeseEylem[] }> = {
  cocukluk_kese: { dusen: true, sonuc: ["yetistir", "cebe"] }, kese: { dusen: false, sonuc: ["cebe", "yetistir"] }, cocuk_kese: { dusen: false, bakan: true, sonuc: ["cebe", "yetistir"] }, bulunan_kese: { dusen: false, sonuc: ["yetistir", "cebe"] },
};
const tohum = (yuz: string, cins: "erkek" | "kadın") => { let n = 0; while (npcKimlik("esik" + n, cins) !== yuz && n < 400) n++; return "esik" + n; };
const ikilemAdi = (m: SahneModel): string | null => (m.olay && (m.olay in KAPI_IKILEM || m.olay in KESE_IKILEM) ? m.olay : null);

export function canliSahne(m: SahneModel): CanliSahne | null {
  const ben = elYasi(m.benYas);
  if (m.tur === "teklif") {
    if (!m.kisi || !KAPI_TEKLIF.includes(m.tur2 ?? "")) return null;
    const yuz = kisiYuzu(m.kisi); return yuz && { ben, yer: "kapi", yuz, iz: (m.kisi.seed.length * 1.7) % 5, kisi: m.kisi, yabanci: false };
  }
  const ad = ikilemAdi(m); if (!ad) return null;
  if (ad in KESE_IKILEM) return { ben, yer: "kese", dusen: KESE_IKILEM[ad].dusen, bakan: !!KESE_IKILEM[ad].bakan };
  const [c, yas, y] = KAPI_IKILEM[ad], cins = c === "e" ? "erkek" as const : "kadın" as const, kisi = { yas, cins, seed: tohum(y, cins) }, yuz = kisiYuzu(kisi);
  return yuz && { ben, yer: "kapi", yuz, iz: ad.length % 5, kisi, yabanci: true };
}
/** Seçilen şıkkın sahnedeki karşılığı. Teklifte: para çıktıysa kese verilir, girdiyse alınır, geri çekilme kapıyı kapatır, gerisi söz ve baş selamıdır. */
export function eylemi(m: SahneModel, i: number, s: Pick<SahneSonuc, "etki">): Eylem {
  const ad = m.tur === "teklif" ? null : ikilemAdi(m); if (ad) return (KESE_IKILEM[ad]?.sonuc ?? KAPI_IKILEM[ad][3])[i] ?? "kabul";
  if (m.siklar[i]?.sonuk) return "reddet";
  const para = s.etki.find((e) => e.k === "money")?.v ?? 0; return para < 0 ? "ver" : para > 0 ? "al" : "kabul";
}
