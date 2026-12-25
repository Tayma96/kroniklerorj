// Dövüş figürü sözleşmesi: Blender'da işlenmiş saydam kare atlasları. Atlas yoksa arena mafsallı tasvire (duel-arena) düşer.
// Figürler sağa bakar; soldaki olduğu gibi, sağdaki aynalanarak çizilir. Bütün klipler gard'ın ilk karesinde başlar ve biter
// (darbe, düşüş ve zaferin sonu hariç). `temas`: vuruşun değdiği kare (0'dan).
import type { ImageSourcePropType } from "react-native";
import type { RakipSilah } from "./combat";

export type FigurSeti = "kilic_kalkan" | "tek_kilic" | "hancer" | "iki_elli" | "mizrak" | "yay" | "silahsiz";
export type FigurTarafi = "oyuncu_e" | "oyuncu_k" | "rakip" | "rakip_agir";
export type FigurKlibi = "gard" | "hamle" | "ozel" | "savustur" | "darbe_hafif" | "darbe_agir" | "toparlan" | "dusus" | "zafer";
/** Turlar arasında tutulan duruşlar (isteğe bağlı döngü): ağır darbe yiyen, dizinin üstünde kalan. Yoksa gard döner. */
export type DurusKlibi = "yarali" | "diz";
/** İsteğe bağlı ikinci vuruş: aynı sonuç yinelenince oynar (temas karesi `hamle` ile aynı kurala uyar). Yoksa `hamle` oynar. */
export type EkKlip = "hamle2";
export interface FigurKlipKaydi { ilk: number; adet: number; fps: number; temas?: number; dongu?: boolean; uc?: readonly [number, number, number?] } // uc: temas karesinde silahın ucu (kare içinde piksel) ve iz açısı
export interface FigurKaydi {
  kaynak: ImageSourcePropType; // assets/dovus/<taraf>-<set>.webp
  kareG: number; kareY: number; sutun: number; satir?: number; // karenin ölçüsü, satırdaki kare ve (kliplerde geçmeyen kare varsa) satır sayısı
  ayakX: number; ayakY: number; // ayakların bastığı nokta (kare içinde piksel)
  klipler: Partial<Record<FigurKlibi | DurusKlibi | EkKlip, FigurKlipKaydi>> & { gard: FigurKlipKaydi };
}

/** Teslim edilen atlaslar. Anahtar: `<taraf>-<set>`. */
export const FIGUR_SETLERI: Partial<Record<`${FigurTarafi}-${FigurSeti}`, FigurKaydi>> = {};

// Aynı elde duruşu en yakın olan setler (önce kendisi, sonra sırayla).
const YAKIN: Record<FigurSeti, FigurSeti[]> = {
  kilic_kalkan: ["tek_kilic"], tek_kilic: ["kilic_kalkan", "hancer"], hancer: ["tek_kilic", "kilic_kalkan"],
  iki_elli: ["tek_kilic", "kilic_kalkan"], mizrak: ["iki_elli"], yay: [], silahsiz: [],
};
const YAKIN_TARAF: Record<FigurTarafi, FigurTarafi[]> = { oyuncu_e: [], oyuncu_k: [], rakip: ["rakip_agir"], rakip_agir: ["rakip"] };

/** İstenen figür yoksa en yakın set; elindeki silahı yanlış gösterecekse (yay, yumruk, mızrak yerine kılıç) null: arena tasvire düşer. */
export function figurBul(taraf: FigurTarafi, set: FigurSeti, setler: typeof FIGUR_SETLERI = FIGUR_SETLERI): FigurKaydi | null {
  for (const s of [set, ...YAKIN[set]]) for (const t of [taraf, ...YAKIN_TARAF[taraf]]) { const k = setler[`${t}-${s}`]; if (k) return k; }
  return null;
}

/** Vuruşun klibi: yinelenen hamlede varsa ikinci vuruş; eksik klipte en yakını. */
export function vurusKlibi(k: FigurKaydi["klipler"], ad: FigurKlibi, cesit: number): FigurKlipKaydi | undefined {
  "worklet";
  return (ad === "hamle" && cesit ? k.hamle2 : undefined) ?? k[ad] ?? (ad === "darbe_agir" ? k.darbe_hafif : ad === "ozel" ? k.hamle : undefined);
}
/** Elindekine göre set. Hayvan (pençe) için atlas yoktur. */
export function figurSeti(silah: RakipSilah | "yumruk", o: { kalkan?: boolean; ikiElli?: boolean } = {}): FigurSeti | null {
  switch (silah) {
    case "pence": return null;
    case "yumruk": return "silahsiz";
    case "hizli": return "hancer";
    case "menzilli": return "yay";
    case "delici": case "asa": case "sancak": return "mizrak";
    default: return o.ikiElli ? "iki_elli" : o.kalkan ? "kilic_kalkan" : "tek_kilic";
  }
}
