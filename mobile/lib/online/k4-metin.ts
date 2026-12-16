// Kanca partisi 2 metin tabloları: yeni olay, kalem ve günlük anahtarlarının parametre sırası (metin.ts PARAM'a katılır),
// anahtara özgü değer çevirileri, biçim seçimi ve simgeler. Metinler i18n-sayfa/online25.ts'te (6 dil, "onl.k4.*").
// Sunucu anahtarı "onl." önekiyle değil, buradaki ANAHTAR tablosuyla "k4.*" altına eşlenir. Yaprak dosyadır.

type Ceviri = (k: string) => string;

/** Sunucu anahtarı → metin anahtarı (önekiz; metin.ts "onl." ekler). */
const ANAHTAR: Record<string, string> = {
  "olay.tezgah.konsinyeSatis": "k4.olay.konsinyeSatis",
  "olay.tezgah.hileYakalandi": "k4.olay.hileYakalandi",
  "olay.ucgen.casusKapi": "k4.olay.casusKapi",
  "olay.ortakDert.zahireAlimi": "k4.olay.zahireAlimi",
  "olay.ortakDert.acildi": "k4.olay.dertAcildi",
  "olay.ortakDert.katki": "k4.olay.dertKatki",
  "olay.ortakDert.basardi": "k4.olay.dertBasardi",
  "olay.ortakDert.basarisiz": "k4.olay.dertBasarisiz",
  "olay.senlik.ilan": "k4.olay.senlikIlan",
  "olay.senlik.acildi": "k4.olay.senlikAcildi",
  "olay.senlik.katki": "k4.olay.senlikKatki",
  "olay.senlik.bitti": "k4.olay.senlikBitti",
  "ortakDert.puan.hak": "k4.kalem.dertHak",
  "sans.tanikSozu": "k4.kalem.tanikSozu",
  "sans.kalite": "k4.kalem.sansKalite",
  "gorus.ilkGorus": "k4.kalem.ilkGorus",
  "donus.olan.yoksulCorbasi": "k4.donus.yoksulCorbasi",
};

export const K4_PARAM: Record<string, string[]> = {
  "k4.olay.konsinyeSatis": ["ad", "tutar", "komisyon"],
  "k4.olay.hileYakalandi": ["ad", "bitis", "nam"],
  "k4.olay.casusKapi": ["casus", "muhafiz"],
  "k4.olay.zahireAlimi": ["dert", "akce"],
  "k4.olay.dertAcildi": ["dert", "esik", "bitis"],
  "k4.olay.dertKatki": ["kisi", "dert", "katki", "puan"],
  "k4.olay.dertBasardi": ["dert", "katilan", "fark"],
  "k4.olay.dertBasarisiz": ["dert", "katilan", "fark"],
  "k4.olay.senlikIlan": ["senlik", "acilis"],
  "k4.olay.senlikAcildi": ["senlik", "bitis"],
  "k4.olay.senlikKatki": ["senlik"],
  "k4.olay.senlikBitti": ["senlik", "katilan", "moral"],
  "k4.olay.senlikBittiSusleme": ["senlik", "katilan", "moral", "susleme"],
  "k4.olay.teslimIsKalite": ["kisi", "tutar", "kalite"],
  "k4.kalem.dertHak": ["hak"],
  "k4.kalem.tanikSozu": [],
  "k4.kalem.sansKalite": ["kalite"],
  "k4.kalem.ilkGorus": [],
  "k4.donus.yoksulCorbasi": ["bedel"],
};

/** Biçim seçimi: kaliteli iş teslimi ve nakkaş süslü şenlik kendi şablonuyla; başka anahtar eşlenir ya da aynen döner. */
export function k4Anahtar(k: string, p: Record<string, unknown>): string {
  if (k === "olay.teklif.teslim.is" && typeof p.kalite === "number" && p.kalite > 0 && !p.sonuc) return "k4.olay.teslimIsKalite";
  if (k === "olay.senlik.bitti" && typeof p.susleme === "number" && p.susleme > 0) return "k4.olay.senlikBittiSusleme";
  return ANAHTAR[k] ?? k;
}

const DEGER: Record<string, string> = {
  dert: "onl.topluluk.dert.", senlik: "onl.topluluk.senlik.", katki: "onl.topluluk.katki.", hak: "onl.k4.hak.",
};
/** k4.* anahtarlarında kimlik değerleri kendi tablosuyla (dert, şenlik, katkı, hak); başka parametreye karışmaz. */
export function k4Deger(k: string, ad: string, v: unknown, t: Ceviri): string | undefined {
  if (!k.startsWith("k4.") || typeof v !== "string") return undefined;
  if (ad === "ad") return v || t("onl.mk.tur.dukkan");
  const o = DEGER[ad];
  if (!o) return undefined;
  const a = o + v;
  const s = t(a);
  return s === a ? t("onl.k4.bilinmez") : s;
}

/** Olay simgesi (GameIcon adı) ya da undefined. */
export function k4Ikon(k: string): string | undefined {
  if (k === "olay.tezgah.konsinyeSatis") return "coins";
  if (k === "olay.tezgah.hileYakalandi") return "scales";
  if (k === "olay.ucgen.casusKapi") return "hood";
  if (k.startsWith("olay.ortakDert.")) return k.endsWith("zahireAlimi") ? "wheat" : "shield";
  if (k.startsWith("olay.senlik.")) return "banner";
  return undefined;
}
