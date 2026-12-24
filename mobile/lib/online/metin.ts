// Sunucunun {k, p} metinlerini çevirir: anahtar "onl." + k (i18n-sayfa/online2.ts), parametreler sırayla %1, %2 …
// Kişi parametresi {id, ad} adıyla, kimlik değerleri (gündem, meslek, özellik …) kendi tablosuyla yazılır.
// Meslek, huy, tuhaflık ve hayal kanonik Türkçe gelir; tek oyunculudaki locale-data tablolarıyla çevrilir.
import { applyParams } from "../i18n";
import { goalL, professionNameL, quirkL, traitL, type Lang } from "../locale-data";
import { rows as MESLEK_SATIR } from "../i18n-sayfa/online3";
import type { Kalem, Olay, Ozet } from "./protokol";
import { TOPLUM_PARAM } from "./toplum-metin";
import { HANEDAN_PARAM } from "./hanedan-metin";
import { ESYA_PARAM, esyaAnahtar, esyaDeger, esyaIkon } from "./esya-metin";
import { UCGEN_BARINMA_PARAM, ucgenBarinmaAnahtar, ucgenBarinmaDeger, ucgenBarinmaIkon } from "./ucgen-barinma-metin";
import { K4_PARAM, k4Anahtar, k4Deger, k4Ikon } from "./k4-metin";
import { OLAY_PARAM, olayAnahtar, olayDeger, olayIkon } from "./olay-metin";
export { olayYolu, yanitBekler } from "./olay-metin";

type Ceviri = (k: string) => string;

/** Her anahtarın parametre sırası (şablondaki %1, %2 …). */
const PARAM: Record<string, string[]> = {
  ...TOPLUM_PARAM,
  ...UCGEN_BARINMA_PARAM,
  ...ESYA_PARAM,
  ...K4_PARAM,
  ...OLAY_PARAM,
  "olay.olum": ["kisi", "yas"],
  "olay.olum.bebek": ["kisi"],
  "olay.ustaOldu": ["kisi"],
  "olay.yakinOldu": ["kisi"],
  "olay.gundem": ["kisi", "gundem"],
  "olay.isBuldu": ["kisi", "meslek"],
  "olay.evlilik": ["a", "b"],
  "olay.dostluk": ["a", "b"],
  "olay.dogum": ["anne", "baba", "cocuk"],
  "olay.goc": ["kisi", "sayi"],
  "olay.kulYemini": ["kisi"],
  "olay.ogrenme.gun": ["gun"],
  "olay.hamle.corba": ["kisi", "sebep"],
  "olay.hamle.laf": ["kisi", "sebep"],
  "olay.yeniSakin": ["kisi"],
  "olay.eylem.mektep": ["kisi"],
  "olay.ciraklik": ["kisi", "usta", "meslek"],
  "olay.karar": ["kisi", "secim"],
  "sonuc.puan": ["ozellik"],
  "sonuc.muhur": [],
  "olay.kulYemini.kabul": ["kisi"],
  "sonuc.karar": ["secim"],
  "gorus.huyNam": ["huy", "nam"],
  "gorus.kibir": ["huy"],
  "sans.bakis": ["gorus"],
  "sans.huy": ["huy"],
  "sans.ozellik": ["ozellik"],
  "sans.beceri": ["beceri"],
  "sans.tekrar": ["tekrar"],
  "sans.gonul": ["gonul"],
  // Dikey dilim: lonca siparişi olayları (isteyen ölmüşse "…Kimsesiz" biçimi) ve Hal etkileri.
  "olay.siparis.acildi": ["isteyen", "adet", "mal", "odul"],
  "olay.siparis.baslangic": ["isteyen", "adet", "mal", "odul"],
  "olay.siparis.dustu": ["isteyen", "adet", "mal"],
  "olay.siparis.dustuKimsesiz": ["adet", "mal"],
  "olay.siparis.teslim": ["kim", "adet", "mal", "isteyen"],
  "olay.siparis.teslimKimsesiz": ["kim", "adet", "mal"],
  "olay.hizmetTalep": ["kisi", "hizmet", "odul"],
  "olay.hizmetTalepTeslim": ["oyuncu", "hizmet", "kisi", "odul"],
  "olay.yonetim.telafiAkce": ["tutar", "gerekce"],
  "olay.yonetim.telafiEsya": ["adet", "mal", "gerekce"],
  // Han eylemleri (H5): tanıklık olayları; yalnız orada oturanlar görür.
  "olay.han.yemin": ["kisi", "masa"],
  "olay.han.yeminKisiye": ["kisi", "hedef", "masa"],
  "olay.han.sozlesme": ["kisi", "hedef", "masa"],
  "olay.han.ittifak": ["kisi", "hedef", "masa"],
  "olay.han.ihbar": ["kisi", "hedef", "masa"],
  "olay.han.meydanOku": ["kisi", "hedef", "masa"],
  "olay.han.kabul.sozlesme": ["kisi", "hedef", "masa"],
  "olay.han.kabul.ittifak": ["kisi", "hedef", "masa"],
  "olay.han.duello": ["kisi", "hedef", "masa", "kazanan", "kisiToplam", "hedefToplam", "nam"],
  "olay.han.duelloOlmadi": ["kisi", "hedef", "masa", "neden"],
  "olay.han.ziyafet": ["kisi", "masa", "konuk", "bedel"],
  "olay.han.atisma": ["kisi", "hedef", "masa"],
  "olay.han.kabul.atisma": ["kisi", "hedef", "masa"],
  "olay.han.atismaKazandi": ["kisi", "hedef", "masa", "oyA", "oyB"],
  "olay.han.atismaBerabere": ["kisi", "hedef", "masa", "oyA", "oyB"],
  "olay.oda.davet": ["ev"],
  "olay.oda.katildi": ["kim"],
  "olay.oda.ayrildi": ["kim"],
  "olay.oda.bitti": ["ev"],
  "olay.oda.gorusme": ["kim", "ev", "sart"],
  "olay.kervan.vardi": ["hedefAd", "hasilat", "satilan", "kalan"],
  "olay.kervan.dondu": ["hedefAd", "kalan"],
  "olay.goc.geldi": ["kisi", "kaynakAd"],
  "olay.goc.gitti": ["kisi", "hedefAd"],
  // Tezgâh modeli Dilim 1: dükkân gün sonu, raf boşaldı (kepenk), devralma ve han yolcu payı (yalnız sahibine).
  "olay.tezgah.gunSonu": ["ad", "adet", "hasilat", "mal"],
  "olay.tezgah.kepenkIndi": ["ad"],
  "olay.tezgah.devralindi": ["ad", "bedel", "mal", "kepenkAy"],
  "olay.tezgah.devralmaKasasi": ["tutar"],
  "olay.tezgah.devralmaUyari": ["ad", "kepenkAy", "kalan"],
  "olay.hayrat.yapildi": ["kisi", "hayrat", "kademe"],
  "olay.hayrat.sofra": ["kisi", "moral"],
  "olay.han.yolcuPayi": ["ad", "tutar", "payYuzde"],
  // Dilim 2: atölye ay sonu üretimi, kasabaya yeni toplu sipariş, toplu teslim.
  "olay.tezgah.uretim": ["ad", "yapim", "adet", "mal"],
  "olay.tezgah.topluSiparis": ["adet", "mal", "meslek", "odul"],
  "olay.tezgah.topluTeslim": ["ad", "adet", "mal", "odul"],
  // Çalışan teklifi, ödenemeyen ücret ve sözleşme sonu (yalnız ilgilisine).
  "olay.is.teklif": ["ad", "maas"],
  "olay.is.devirTeklif": ["ad", "fiyat"],
  "olay.is.devirKabul": ["ad", "kisi"],
  "olay.ortakIs.acildi": ["kisi"],
  "olay.ortakIs.sira": ["kisi"],
  "olay.ortakIs.bitti": ["kisi"],
  "olay.is.kabul": ["ad", "calisan"],
  "olay.is.red": ["ad", "calisan"],
  "olay.is.gecikti": ["ad", "maas"],
  "olay.is.gecikti.isveren": ["ad", "calisan", "maas"],
  "olay.is.fesih": ["ad"],
  "olay.is.fesih.isveren": ["ad", "calisan"],
  "olay.is.cikarildi": ["ad"],
  "olay.is.istifa": ["ad", "calisan"],
  "olay.is.gecikenOdendi": ["ad", "maas"],
  "olay.is.askida": ["ad"],
  "olay.is.gecikenKaldi": ["ad", "maas"],
  "olay.is.gecikenKaldi.isveren": ["ad", "calisan", "maas"],
  "olay.darbe.ganimetKayip": ["tutar", "yuzde"],
  "olay.darbe.ganimetPay": ["tutar"],
  "hal.can.saglam": ["toparlama", "esik", "taban"],
  "hal.can.yarali": ["kondisyonToparlama", "toparlama", "esik"],
  "hal.kondisyon.iyi": ["takatAylik", "isBasina"],
  "hal.kondisyon.yorgun": ["takatAylik", "isBasina"],
  "hal.kondisyon.bitkin": ["takatAylik", "isBasina"],
  "hal.gonul.sen": ["sans", "denge"],
  "hal.gonul.olagan": ["denge"],
  "hal.gonul.kirgin": ["sans", "denge"],
};
/** İşaretli yazılan sayılar (görüş, şans puanı, emek başına kondisyon). */
const ISARETLI = new Set(["gorus", "sans", "isBasina"]);
/** Sunucu anahtarının (gerekirse biçimi seçilip) %1, %2 … parametre adları; denetim betiği de bunu okur. */
export function paramSirasi(kHam: string, ham: Record<string, unknown> = {}): string[] {
  const k = metinAnahtari(kHam, ham);
  const p = PARAM[k] ?? HANEDAN_PARAM[k];
  if (p) return p;
  if (k.startsWith("olay.eylem.")) return ["kisi", "hedef"];
  if (k.startsWith("sonuc.")) return ["hedef", "meslek"];
  if (k.startsWith("ogrenme.hedef.")) return ["sayi"];
  return [];
}

/** İşaretli sayı: +5 · −3 · 0 (eksi için tipografik işaret). */
export const isaretli = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

/** Görüş kaleminin neden olarak kısa adı: "Kibri (%1): şöhretini çekemiyor" → "Kibri: şöhretini çekemiyor" (kalemin sayısı burada bilinmez). */
export const sebepAdi = (t: (k: string) => string, v: string): string => t("onl." + v).replace(/\s*[(（]%\d[)）]/g, "");
function degerYaz(ad: string, v: unknown, t: Ceviri, lang: Lang, k = ""): string {
  // Mutlak ay taşıyan olay parametreleri takvimle yazılır.
  if ((ad === "bitis" || ad === "acilis") && typeof v === "number") return ayTarihi(t, v);
  const ozel = ucgenBarinmaDeger(k, ad, v, t);
  if (ozel !== undefined) return ozel;
  const es = esyaDeger(k, ad, v, t);
  if (es !== undefined) return es;
  const k4 = k4Deger(k, ad, v, t);
  if (k4 !== undefined) return k4;
  const ol = olayDeger(k, ad, v, t);
  if (ol !== undefined) return ol;
  if (v && typeof v === "object") return String((v as { ad?: unknown }).ad ?? "?");
  if (typeof v === "number") return ISARETLI.has(ad) ? isaretli(v) : String(v);
  if (typeof v !== "string") return "";
  switch (ad) {
    case "gundem": return t("onl.gundem." + v);
    case "meslek": return meslekYaz(v, lang);
    case "secim": return t("onl.karar." + v);
    case "sebep": return sebepAdi(t, String(v));
    case "ozellik": return t("onl.ozellik." + v);
    case "beceri": return t("onl.beceri." + v);
    case "nam": return t("onl.nam." + v);
    case "huy": return traitL(v, lang);
    case "mal": return t("onl.mal." + v);
    case "hizmet": return t("onl.hizmet.ad." + v);
    case "hayrat": return t("onl.hayrat.ad." + v);
    case "tur": return t("onl.tp.tur." + v);
    case "ad": return v || (k === "olay.tezgah.devralmaUyari" ? t("onl.tz.isletmen") : k === "olay.tezgah.uretim" || k === "olay.tezgah.topluTeslim" ? t("onl.mk.tur.atolye") : k.startsWith("olay.tezgah.") ? t("onl.mk.tur.dukkan") : k === "olay.han.yolcuPayi" ? t("onl.mk.tur.han") : v);
    case "neden": return k === "olay.han.duelloOlmadi" ? t("onl.han.duelloNeden." + v) : v;
    case "sart": return k === "olay.oda.gorusme" ? t("onl.oda.sart." + v) : v;
    default: return v;
  }
}

/** İsteyeni olmayan (ölmüş NPC) sipariş olayı kendi biçimiyle yazılır. */
const KIMSESIZ: ReadonlySet<string> = new Set(["olay.siparis.dustu", "olay.siparis.teslim"]);
const metinAnahtari = (kHam: string, p: Record<string, unknown>) =>
  kHam === "olay.olum" && p.yas === 0 ? "olay.olum.bebek" :
  KIMSESIZ.has(kHam) && !p.isteyen ? kHam + "Kimsesiz" : esyaAnahtar(ucgenBarinmaAnahtar(k4Anahtar(olayAnahtar(kHam, p), p), p));
/** Çevrilmiş ham şablon (denetim betiği için). */
export const sablon = (k: string, p: Record<string, unknown>, t: Ceviri) => t("onl." + metinAnahtari(k, p));
/** Adsız işletme: "Atölye, 2 numara (Develi)" (tür ve numara kimlikten, yerleşim adı sunucudan gelir). */
function isletmeAdiYaz(p: Record<string, unknown>, t: Ceviri, lang: Lang): string | undefined {
  const m = typeof p.isletme === "string" ? /\.(han|dukkan|atolye)\.(\d+)$/.exec(p.isletme) : null;
  if (!m) return undefined;
  const ad = applyParams(t("onl.mk.yuvaAd"), [t("onl.mk.tur." + m[1]), Number(m[2])], lang);
  return typeof p.yer === "string" && p.yer ? `${ad} (${p.yer})` : ad;
}
function sablonYaz(kHam: string, p: Record<string, unknown>, t: Ceviri, lang: Lang): string {
  const k = metinAnahtari(kHam, p);
  const anahtar = "onl." + k;
  const metin = t(anahtar);
  if (metin === anahtar) return t("onl.olay.bilinmeyen");
  return applyParams(metin, paramSirasi(kHam, p).map((ad) => (ad === "ad" && !p.ad ? isletmeAdiYaz(p, t, lang) : undefined) ?? degerYaz(ad, p[ad], t, lang, k)), lang);
}

/** Dünyanın başlangıç yılı (sunucu saat.ts BASLANGIC_YILI; ay sayacı 0 = bu yılın 1. ayı). `istemci-metin` testi eşitliği korur. */
export const BASLANGIC_YILI = 1250;
/** Sunucunun mutlak ay sayacı → oyuncunun gördüğü takvim ("1251 · 3. ay"). */
export const ayTarihi = (t: Ceviri, ay: number): string => applyParams(t("onl.kr.tarih"), [BASLANGIC_YILI + Math.floor(ay / 12), ((ay % 12) + 12) % 12 + 1]);

/** Olay özeti ya da eylem sonucu; `ek` sunucunun koymadığı parametreleri (ör. hedefin adı) ekler. */
export function ozetYaz(o: Ozet, t: Ceviri, lang: Lang, ek?: Record<string, unknown>): string {
  return sablonYaz(o.k, { ...o.p, ...ek }, t, lang);
}
/** Hal etkisi (sunucu {k, p}): sayılar açıkça yazılır. */
export function etkiYaz(e: { k: string; p: Record<string, number> }, t: Ceviri, lang: Lang): string {
  return sablonYaz(e.k, e.p, t, lang);
}
/** Görüş ya da şans dökümünde bir kalem. */
export function kalemYaz(k: Kalem, t: Ceviri, lang: Lang): string {
  return sablonYaz(k.k, k.p ?? {}, t, lang);
}

const DIL_SIRA: readonly Lang[] = ["tr", "en", "es", "pt", "ar", "ru"];
/** Meslek adı. Sunucunun Türkçe harfsiz anahtarları ("ciftci", "ozan") tek oyunculu tabloda yoktur; adları `onl.mes.*`ten gelir. */
export const meslekYaz = (m: string, lang: Lang, kadin = false) => {
  const ad = professionNameL(m, lang, kadin);
  return ad !== m ? ad : MESLEK_SATIR["onl.mes." + m]?.[DIL_SIRA.indexOf(lang)] ?? m;
};
export const huyYaz = (h: string, lang: Lang) => traitL(h, lang);
export const tuhaflikYaz = (q: string, lang: Lang) => quirkL(q, lang);
export const hayalYaz = (r: string, lang: Lang) => goalL(r, lang);

/** Görüş değerinin kaba adı (§13.9'daki "kızgın görünüyor" dili): 1 düşmanca … 7 can yoldaşı. */
export function ruhDerecesi(d: number): number {
  if (d <= -50) return 1;
  if (d <= -25) return 2;
  if (d <= -8) return 3;
  if (d < 8) return 4;
  if (d < 25) return 5;
  if (d < 50) return 6;
  return 7;
}
export const ruhAnahtari = (d: number) => `onl.ruh.${ruhDerecesi(d)}`;

/** Olay türünün simgesi (GameIcon adı). */
export function olayIkonu(o: Pick<Olay, "ozet" | "tur">): string {
  const k = o.ozet.k;
  if (k.startsWith("olay.eylem.")) return eylemIkonu(k.slice(11));
  if (k.startsWith("olay.is.")) return "scroll";
  if (k === "olay.evlendin" || k === "olay.esAyrildi" || k === "olay.evlilikDustu") return "ring";
  const ub = olayIkon(k) ?? k4Ikon(k) ?? ucgenBarinmaIkon(k) ?? esyaIkon(k);
  if (ub) return ub;
  const tablo: Record<string, string> = {
    "olay.olum": "tombstone", "olay.ustaOldu": "tombstone", "olay.yakinOldu": "tombstone", "olay.gundem": "scroll",
    "olay.isBuldu": "anvil", "olay.evlilik": "ring", "olay.dostluk": "family", "olay.dogum": "baby", "olay.goc": "camel",
    "olay.kulYemini": "flame", "olay.ogrenme.gun": "graduate-cap", "olay.hamle.corba": "bread", "olay.hamle.laf": "speaker",
    "olay.yeniSakin": "house", "olay.ortakIs.acildi": "family", "olay.ortakIs.sira": "family", "olay.ortakIs.bitti": "family", "olay.ciraklik": "anvil", "olay.karar": "compass", "olay.kulYemini.kabul": "flame",
    "olay.han.yemin": "flame", "olay.han.yeminKisiye": "flame", "olay.han.sozlesme": "scroll", "olay.han.ittifak": "ring",
    "olay.han.ihbar": "speaker", "olay.han.meydanOku": "crossed-swords", "olay.han.kabul.sozlesme": "scroll", "olay.han.kabul.ittifak": "ring",
    "olay.han.duello": "crossed-swords", "olay.han.ziyafet": "bread", "olay.goc.geldi": "camel", "olay.kervan.vardi": "camel", "olay.oda.davet": "ring", "olay.oda.katildi": "ring", "olay.oda.ayrildi": "ring", "olay.oda.bitti": "ring", "olay.oda.gorusme": "scroll", "olay.kervan.dondu": "camel", "olay.goc.gitti": "camel", "olay.han.duelloOlmadi": "crossed-swords", "olay.han.atisma": "lyre", "olay.han.kabul.atisma": "lyre", "olay.han.atismaKazandi": "lyre", "olay.han.atismaBerabere": "lyre",
    "olay.siparis.acildi": "scroll-open", "olay.siparis.baslangic": "scroll-open", "olay.siparis.dustu": "hourglass", "olay.siparis.teslim": "medal",
    "olay.hizmetTalep": "scroll-open", "olay.hizmetTalepTeslim": "medal",
    "olay.yonetim.telafiAkce": "gift", "olay.yonetim.telafiEsya": "gift",
    "olay.darbe.ganimetKayip": "scales", "olay.darbe.ganimetPay": "scales",
    "olay.tezgah.gunSonu": "coins", "olay.tezgah.kepenkIndi": "hourglass", "olay.tezgah.devralindi": "crown",
    "olay.tezgah.devralmaUyari": "hourglass", "olay.hayrat.yapildi": "bucket", "olay.hayrat.sofra": "bread", "olay.tezgah.devralmaKasasi": "coins", "olay.han.yolcuPayi": "camel",
    "olay.tezgah.uretim": "anvil", "olay.tezgah.topluSiparis": "scroll-open", "olay.tezgah.topluTeslim": "medal",
  };
  return tablo[k] ?? "scroll-open";
}
const EYLEM_IKON: Record<string, string> = {
  sohbet: "amphora", yardim: "bucket", hediye: "gems", ayakIsi: "walk", cirak: "anvil", cirakRed: "anvil", mektep: "graduate-cap", puan: "star", karar: "compass", muhur: "flame",
};
export const eylemIkonu = (tur: string) => EYLEM_IKON[tur] ?? "scroll";
export const MEKAN_IKON: Record<string, string> = {
  carsi: "scales", cami: "prayer-beads", kahvehane: "amphora", meydan: "banner", han: "camel", degirmen: "wheat", mektep: "graduate-cap",
};
export const OZELLIK_IKON: Record<string, string> = { guc: "fist", ceviklik: "bow", dayaniklilik: "shield", zeka: "book", karizma: "lyre", sezgi: "star" };
export const BECERI_IKON: Record<string, string> = { dovus: "crossed-swords", soz: "scroll", ticaret: "scales", zanaat: "anvil", ilim: "book", gizlilik: "hood" };
export const NAM_IKON: Record<string, string> = { comertlik: "bread", dindarlik: "prayer-beads", mertlik: "shield", caliskanlik: "wheat" };
export const KARAR_IKON: Record<string, string> = { zanaat: "anvil", ilim: "book", ticaret: "scales", yol: "crossed-swords" };
export const SISTEM_IKON: Record<string, string> = { mahalle: "map", ciraklik: "anvil", mektep: "graduate-cap", ayakIsi: "walk", dostluk: "family", karar: "compass" };
export const ISARET_IKON: Record<string, string> = { tanidik: "walk", dost: "family", dusman: "crossed-swords" };
