// Yeraltı ağacı: üç dal (kök → gövde → çatal → usta → doruk) ve üç köprü. Saf tablo ve kurallar; durum ve RNG içermez.
// Düğüm sayı değil seçenek açar. Puan işlem tekrarından değil dönüm noktasından gelir; bir ömre en çok 9 düğüm sığar, geri alınmaz.
import type { SucIs, SucYol } from "./suc-kural";

export type DalId = "ince" | "akil" | "kara";
export type DugumId =
  | "hafif_adim" | "arka_kapi" | "temiz_is" | "yerine_koyan" | "sabirli_el" | "adsiz"
  | "goz_kulak" | "agiz_birligi" | "kiralik_sahit" | "eski_defter" | "koz" | "perde"
  | "gozdagi" | "dis_dis" | "yol_kesen" | "demir_bilek" | "donup_al" | "nami_yurur"
  | "cifte_oyun" | "gece_baskini" | "baskin_plani";
export type DugumYeri = "kok" | "govde" | "catal" | "usta" | "doruk" | "kopru";
export interface Dugum { id: DugumId; dal?: DalId; yer: DugumYeri; icon: string; iki?: [DalId, DalId] }
export const DALLAR: { id: DalId; icon: string }[] = [{ id: "ince", icon: "hood" }, { id: "akil", icon: "scroll" }, { id: "kara", icon: "crossed-swords" }];
export const DUGUMLER: Dugum[] = [
  { id: "hafif_adim", dal: "ince", yer: "kok", icon: "walk" }, { id: "arka_kapi", dal: "ince", yer: "govde", icon: "house" }, { id: "temiz_is", dal: "ince", yer: "catal", icon: "eye" }, { id: "yerine_koyan", dal: "ince", yer: "catal", icon: "coins" }, { id: "sabirli_el", dal: "ince", yer: "usta", icon: "hourglass" }, { id: "adsiz", dal: "ince", yer: "doruk", icon: "hood" },
  { id: "goz_kulak", dal: "akil", yer: "kok", icon: "eye" }, { id: "agiz_birligi", dal: "akil", yer: "govde", icon: "speaker" }, { id: "kiralik_sahit", dal: "akil", yer: "catal", icon: "scales" }, { id: "eski_defter", dal: "akil", yer: "catal", icon: "scroll" }, { id: "koz", dal: "akil", yer: "usta", icon: "star" }, { id: "perde", dal: "akil", yer: "doruk", icon: "crown" },
  { id: "gozdagi", dal: "kara", yer: "kok", icon: "speaker" }, { id: "dis_dis", dal: "kara", yer: "govde", icon: "crossed-swords" }, { id: "yol_kesen", dal: "kara", yer: "catal", icon: "camel" }, { id: "demir_bilek", dal: "kara", yer: "catal", icon: "shield" }, { id: "donup_al", dal: "kara", yer: "usta", icon: "hourglass" }, { id: "nami_yurur", dal: "kara", yer: "doruk", icon: "skull" },
  { id: "cifte_oyun", yer: "kopru", icon: "family", iki: ["ince", "akil"] }, { id: "gece_baskini", yer: "kopru", icon: "star", iki: ["ince", "kara"] }, { id: "baskin_plani", yer: "kopru", icon: "scroll", iki: ["akil", "kara"] },
];
const TABLO = Object.fromEntries(DUGUMLER.map((x) => [x.id, x])) as Record<DugumId, Dugum>;
export const dugumBilgi = (id: DugumId): Dugum => TABLO[id];
const SIRA: DugumYeri[] = ["kok", "govde", "catal", "usta", "doruk"];

// ── Dönüm noktaları: her biri ömürde bir kez, bir puan ──
export const DONUM = ["mertebe1", "mertebe2", "mertebe3", "mertebe4", "ilk_dukkan", "ilk_yol", "ilk_konak", "ortakla", "dosya", "zindan", "buyuk"] as const;
export type DonumId = (typeof DONUM)[number];
export const PUAN_TAVAN = 9;
// d: açılan düğümler · m: dönüm noktaları · c: iş biçimlerinin son kullanıldığı tur · sb: birikmiş sabır · nb: beklenen nöbet · kz: eldeki koz · ga: geri alınabilecek ganimet · sh: yerine konan sahte · cz: iş yapılamayan son tur · y: eli eteği çekince yanan puan
export interface SucAgac { d: DugumId[]; m: DonumId[]; c?: Partial<Record<TarzId, number>>; sb?: number; nb?: { t: number; id: string }; kz?: string; ga?: { is: SucIs; t: number }; sh?: { is: SucIs; id: string; t: number }; cz?: number; y?: number }
export function agacPuan(a?: SucAgac): number { return a ? Math.max(0, Math.min(PUAN_TAVAN, a.m.length) - (a.y || 0) - a.d.length) : 0; }

// Kilit nedeni (ekran ve motor aynı yerden okur); null = açılabilir.
export function dugumKilidi(a: SucAgac | undefined, id: DugumId): "acik" | "once" | "catal" | "doruk" | "kopru" | "govdeler" | "puan" | null {
  const x = TABLO[id], d = a?.d || []; if (d.includes(id)) return "acik"; const var_ = (dal: DalId, yer: DugumYeri) => d.some((q) => TABLO[q].dal === dal && TABLO[q].yer === yer);
  if (x.yer === "kopru") { if (d.some((q) => TABLO[q].yer === "kopru")) return "kopru"; if (!x.iki!.every((dal) => var_(dal, "govde"))) return "govdeler"; }
  else {
    if (x.yer === "catal" && var_(x.dal!, "catal")) return "catal"; if (x.yer === "doruk" && d.some((q) => TABLO[q].yer === "doruk")) return "doruk";
    const s = SIRA.indexOf(x.yer); if (s > 0 && !var_(x.dal!, SIRA[s - 1])) return "once";
  }
  return agacPuan(a) > 0 ? null : "puan";
}
// Kayıttan gelen listeyi kurallardan geçirerek yeniden kurar: geçersiz, yinelenen ya da birlikte olamayacak düğüm düşer.
export function agacTemizle(x: any, tur: number): SucAgac | undefined {
  if (!x || typeof x !== "object" || !Array.isArray(x.d) || !Array.isArray(x.m)) return undefined;
  const m = [...new Set(x.m.filter((q: any) => (DONUM as readonly string[]).includes(q)))] as DonumId[]; const out: SucAgac = { d: [], m }; if (Number.isInteger(x.y) && x.y > 0) out.y = Math.min(m.length, x.y);
  let kaldi = x.d.filter((q: any) => typeof q === "string" && TABLO[q as DugumId]) as DugumId[], degisti = true;
  while (degisti) { degisti = false; for (const id of kaldi) if (!dugumKilidi(out, id)) { out.d.push(id); degisti = true; break; } kaldi = kaldi.filter((q) => !out.d.includes(q)); }
  const say = (n: any) => Number.isFinite(n) && n >= 0 && n <= tur; const c: Partial<Record<TarzId, number>> = {};
  if (x.c && typeof x.c === "object") for (const t of TARZLAR) if (say(x.c[t.id])) c[t.id] = x.c[t.id]; if (Object.keys(c).length) out.c = c;
  if (Number.isInteger(x.sb) && x.sb > 0) out.sb = Math.min(SABIR_TAVAN, x.sb); if (x.nb && say(x.nb.t) && typeof x.nb.id === "string") out.nb = { t: x.nb.t, id: x.nb.id };
  if (Number.isFinite(x.cz) && x.cz >= 0 && x.cz <= tur + 1) out.cz = x.cz;
  if (typeof x.kz === "string") out.kz = x.kz; if (x.ga && say(x.ga.t) && ISLER.includes(x.ga.is)) out.ga = { is: x.ga.is, t: x.ga.t };
  if (x.sh && Number.isFinite(x.sh.t) && x.sh.t >= 0 && x.sh.t <= tur + 12 && ISLER.includes(x.sh.is) && typeof x.sh.id === "string") out.sh = { is: x.sh.is, id: x.sh.id, t: x.sh.t };
  return out;
}
const ISLER: SucIs[] = ["yankesicilik", "dukkan_soyma", "soygun", "konak_soygunu"];
export const SABIR_TAVAN = 2;
export const GERI_AL_AY = 3; // yarım kalan ganimet üç ay bekler

// ── İŞ BİÇİMLERİ: düğümlerin iş seçimine kattığı yollar. Bir işte tek biçim. o: icra eki · l: ganimet · a: takip · h: iz · t: tanık çarpanı · ara: dinlenme ayı ──
export type TarzId = "temiz" | "sahte" | "adsiz" | "perde" | "gozdagi" | "yolcu" | "kervan" | "don" | "ad" | "cifte" | "gece" | "plan";
export interface Tarz { id: TarzId; dugum: DugumId; is?: SucIs[]; yol?: SucYol[]; o: number; l: number; a: number; h: number; t: number; ara?: number; ortak?: 1; kesif?: 1 }
export const TARZLAR: Tarz[] = [
  { id: "temiz", dugum: "temiz_is", yol: ["sessiz", "hile"], o: 0, l: 0.8, a: 0.6, h: 0.3, t: 0 },
  { id: "sahte", dugum: "yerine_koyan", is: ["dukkan_soyma", "konak_soygunu"], yol: ["sessiz", "hile"], o: -0.03, l: 1.25, a: 1, h: 0.25, t: 0 },
  { id: "adsiz", dugum: "adsiz", o: 0, l: 1, a: 1, h: 0, t: 0, ara: 12 },
  { id: "perde", dugum: "perde", is: ["dukkan_soyma", "soygun", "konak_soygunu"], o: 0, l: 0.45, a: 0.6, h: 0.2, t: 0, ortak: 1 },
  { id: "gozdagi", dugum: "gozdagi", yol: ["zor"], o: 0, l: 0.9, a: 0.85, h: 1.2, t: 1 },
  { id: "yolcu", dugum: "yol_kesen", is: ["soygun"], o: 0.09, l: 0.85, a: 0.8, h: 0.6, t: 0.6 },
  { id: "kervan", dugum: "yol_kesen", is: ["soygun"], o: -0.10, l: 1.5, a: 1.1, h: 1.5, t: 1.3 },
  { id: "don", dugum: "donup_al", o: -0.04, l: 1.4, a: 1.2, h: 1.4, t: 1.2 },
  { id: "ad", dugum: "nami_yurur", is: ["yankesicilik", "dukkan_soyma", "soygun"], yol: ["zor"], o: 0.5, l: 0.5, a: 0.4, h: 1.3, t: 2, ara: 4 },
  { id: "cifte", dugum: "cifte_oyun", yol: ["hile"], o: 0, l: 0.4, a: 1, h: 0, t: 0.5, ara: 6 },
  { id: "gece", dugum: "gece_baskini", is: ["dukkan_soyma"], yol: ["sessiz", "zor"], o: -0.08, l: 1.8, a: 1.2, h: 2, t: 1.4, ara: 6 },
  { id: "plan", dugum: "baskin_plani", is: ["dukkan_soyma", "soygun", "konak_soygunu"], o: 0, l: 0.85, a: 1, h: 1.2, t: 1, ara: 6, ortak: 1, kesif: 1 },
];
export const tarzBilgi = (id?: string): Tarz | undefined => TARZLAR.find((x) => x.id === id);
