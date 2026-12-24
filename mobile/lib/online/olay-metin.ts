// Yerleşim olaylarının geri kalanı (pazar, ısmarlama, hamilik, zaviye, levha, beceri, armağan, kasaba, komşu derdi):
// parametre sırası, biçim seçimi, değer adları, simge; ayrıca bir olayın hangi ekrana götürdüğü (olayYolu) ve oyuncudan
// yanıt bekleyip beklemediği (yanitBekler). Metinler i18n-sayfa/online30.ts'te. Yaprak dosyadır.
type Ceviri = (k: string) => string;
type Param = Record<string, unknown>;

const KALITE_SIRA = ["sade", "iyi", "ustun", "saheser", "nadide", "efsanevi", "tilsimli"];
const kaliteAdi = (t: Ceviri, v: string) => {
  const n = Math.max(0, KALITE_SIRA.indexOf(v));
  return t(n < 4 ? "onl.eko.q." + (n as 0 | 1 | 2 | 3) : "onl.es.q." + (n as 4 | 5 | 6));
};

export const OLAY_PARAM: Record<string, string[]> = {
  "olay.pazar.ilan.sat": ["kim", "adet", "mal", "fiyat"],
  "olay.pazar.ilan.al": ["kim", "adet", "mal", "fiyat"],
  "olay.pazar.islem.sat": ["kim", "adet", "mal", "tutar"],
  "olay.pazar.islem.al": ["kim", "adet", "mal", "tutar"],
  "olay.pazar.dustu": [],
  "olay.pazar.dustuMal": ["adet", "mal"],
  "olay.pazar.dustuAkce": ["akce", "mal"],
  "olay.ismarlama.geldi": ["kim", "adet", "mal", "kalite", "ucret"],
  "olay.ismarlama.kabul": ["kim", "adet", "mal"],
  "olay.ismarlama.ret": ["kim", "adet", "mal"],
  "olay.ismarlama.geri": ["kim", "adet", "mal"],
  "olay.ismarlama.teslim": ["kim", "adet", "mal", "kalite", "musteri"],
  "olay.ismarlama.dustu": ["adet", "mal"],
  "olay.ismarlama.gecikti": ["adet", "mal"],
  "olay.hami.iste": ["kisi"], "olay.hami.teklif": ["kisi"], "olay.hami.kabul": ["kisi"], "olay.hami.ret": ["kisi"], "olay.hami.birakti": ["kisi"],
  "olay.hami.asama": ["kisi", "asama", "nam"],
  "olay.zaviye.kuruldu": ["kisi", "zaviye"], "olay.zaviye.davet": ["kisi", "zaviye"], "olay.zaviye.katildi": ["kisi", "zaviye"], "olay.zaviye.ayrildi": ["kisi", "zaviye"],
  "olay.zaviye.acildi": ["zaviye", "uye"], "olay.zaviye.cikarildi": ["zaviye"], "olay.zaviye.kasadan": ["zaviye", "tutar"], "olay.zaviye.dagildi": ["zaviye"],
  "olay.zaviye.ahiBasi": ["zaviye", "oy"], "olay.zaviye.ahiBasiKisi": ["zaviye", "oy", "kisi"],
  "olay.levha": ["kim", "mal", "kalite"],
  "olay.mudavim.rozet": ["rozet", "ziyaret"],
  "olay.beceri.tamam": ["dugum", "seviye", "meslek"],
  "olay.beceri.yeniden": ["meslek"],
  "olay.debdebe.armagan": ["urun"], "olay.debdebe.armaganKisi": ["urun", "kim"], "olay.debdebe.verdin": ["urun", "kisi"], "olay.debdebe.tellal": ["urun", "kim", "kisi"], "olay.debdebe.geri": ["urun"], "olay.debdebe.tesekkur": ["kisi", "urun"],
  "kronik.debdebe.hilat": ["kisi", "kim"],
  "olay.kasaba.kitlik": ["sure", "sebep"], "olay.kasaba.haydut": ["sure", "sebep"],
  "olay.gundem.yeni": ["kisi", "gundem"], "olay.gundem.cozuldu": ["kisi", "gundem"],
  "olay.hizmetGorevTamam": ["oyuncu", "odul"],
  "olay.teklif.retKimsesiz": [],
  "olay.suc.davet": ["kisi"], "olay.suc.kabul": ["kisi"], "olay.suc.ret": ["kisi"], "olay.suc.vazgecti": ["kisi"], "olay.suc.davetBitti": ["kisi"], "olay.suc.satti": ["kisi"], "olay.suc.sadik": ["kisi"],
  "olay.suc.ortakOldu": ["kisi", "is"], "olay.suc.ortakBosa": ["kisi", "is"], "olay.suc.aydinlattin": ["is", "nam"],
  "olay.suc.teslim": ["kisi", "is", "ceza"], "olay.suc.hukum.0": ["kisi", "is", "ceza"], "olay.suc.hukum.1": ["kisi", "is", "ceza"], "olay.suc.hukum.2": ["kisi", "is", "ceza"], "olay.suc.hukum.3": ["kisi", "is", "ceza"],
  "olay.suc.celp": ["is"], "olay.suc.iz": ["is"], "olay.suc.soguk": ["is"], "olay.suc.sezilmedi": ["is"], "olay.suc.mechul": ["is"], "olay.suc.iade": ["is"], "olay.suc.siyrildi": ["is"], "olay.suc.gezgin": ["is"], "olay.suc.kacak": ["is"], "olay.suc.tesebbus": ["is"],
  "olay.suc.kesif.kese": [], "olay.suc.kesif.ambar": [], "olay.suc.kesif.kervansaray": [],
  "kronik.suc.hukum": ["kisi", "is"],
  "ortakDert.puan.mal": ["adet", "mal"], "ortakDert.puan.elEmegi": [], "ortakDert.puan.emek": [], "ortakDert.puan.kademe": [], "ortakDert.puan.carpan": ["carpan"],
};

const kisiMi = (v: unknown) => typeof v === "object" && v !== null && typeof (v as { ad?: unknown }).ad === "string";
const arti = (v: unknown) => typeof v === "number" && v > 0;
/** Aynı sunucu anahtarının gelen parametreye göre biçimi. */
export function olayAnahtar(k: string, p: Param): string {
  if (k === "olay.pazar.dustu") return arti(p.akce) ? k + "Akce" : arti(p.adet) ? k + "Mal" : k;
  if (k === "olay.zaviye.ahiBasi" && kisiMi(p.kisi)) return k + "Kisi";
  // Armağanı gönderen ancak adıyla gelirse yazılır; ham oyuncu numarası gösterilmez.
  if (k === "olay.debdebe.armagan" && kisiMi(p.kim)) return k + "Kisi";
  if (k.startsWith("olay.teklif.ret.") && !kisiMi(p.kisi)) return "olay.teklif.retKimsesiz";
  return k;
}

const ad = (t: Ceviri, onek: string, v: string, yedek: string) => { const a = onek + v; const s = t(a); return s === a ? yedek : s; };
/** Kimlik değerlerinin adı; başka parametreye karışmaz (undefined). */
export function olayDeger(k: string, param: string, v: unknown, t: Ceviri): string | undefined {
  if (typeof v !== "string") return undefined;
  if (param === "kalite" && k.startsWith("olay.")) return kaliteAdi(t, v);
  if (param === "asama" && k === "olay.hami.asama") return ad(t, "onl.topluluk.hami.asama.", v, t("onl.k4.bilinmez"));
  if (param === "rozet") return ad(t, "onl.topluluk.rozet.", v, t("onl.k4.bilinmez"));
  if (param === "dugum") return ad(t, "onl.ba.", v, t("onl.k4.bilinmez"));
  if (param === "is" && (k.startsWith("olay.suc.") || k.startsWith("kronik.suc."))) return ad(t, "onl.sc.is.", v, t("onl.k4.bilinmez"));
  if (param === "urun") return ad(t, "onl.db.urun.", v, t("onl.db.baslik"));
  return undefined;
}

export function olayIkon(k: string): string | undefined {
  if (k.startsWith("olay.pazar.")) return "scales";
  if (k.startsWith("olay.ismarlama.")) return k.endsWith("teslim") ? "medal" : "scroll-open";
  if (k.startsWith("olay.hami.")) return "ring";
  if (k.startsWith("olay.zaviye.")) return "banner";
  if (k.startsWith("olay.beceri.")) return "graduate-cap";
  if (k.startsWith("olay.gundem.")) return "scroll";
  if (k === "olay.levha" || k === "olay.mudavim.rozet" || k === "olay.hizmetGorevTamam") return "medal";
  if (k.startsWith("olay.suc.")) return k.startsWith("olay.suc.hukum") || k === "olay.suc.celp" || k === "olay.suc.teslim" ? "scales" : "hood";
  if (k.startsWith("olay.debdebe.")) return "gems";
  if (k === "olay.kasaba.kitlik") return "wheat";
  if (k === "olay.kasaba.haydut") return "crossed-swords";
  return undefined;
}

/** Olayın işinin görüldüğü ekran; önek sırayla aranır (özel olan önce). */
const YOLLAR: readonly (readonly [string, string])[] = [
  ["olay.teklif.", "/online/gelen"], ["olay.npcTeklif.", "/online/gelen"], ["olay.dostluk.istek", "/online/gelen"], ["olay.borc.", "/online/gelen"], ["olay.npcBorc.", "/online/gelen"],
  ["olay.ismarlama.", "/online/ismarlama"], ["olay.pazar.", "/online/pazar"], ["olay.levha", "/online/levha"], ["olay.esya.", "/online/levha"],
  ["olay.zaviye.", "/online/topluluk"], ["olay.hami.", "/online/topluluk"], ["olay.ortakDert.", "/online/topluluk"], ["olay.senlik.", "/online/topluluk"],
  ["olay.kasaba.", "/online/topluluk"], ["olay.hayrat.", "/online/topluluk"], ["olay.mudavim.", "/online/topluluk"],
  ["olay.siparis.", "/online/siparisler"], ["olay.hizmetTalep", "/online/hizmet"], ["olay.hizmetGorev", "/online/hizmet"],
  ["olay.beceri.", "/online/beceri-agaci"],
  ["olay.tezgah.", "/online/mulk"], ["olay.kervan.", "/online/kervan"], ["olay.oda.", "/online/han"], ["olay.han.", "/online/han"],
  ["olay.darbe.", "/online/siyaset"], ["olay.suc.", "/online/yeralti"],
];
type OlayBenzeri = { tur?: string; hedef?: string | null; ay?: number; ozet: { k: string; p?: Param } };
/** Dokununca açılacak ekran; kişiye bağlı olay kişinin sayfasına, geri kalanı null (satır düğme olmaz). */
export function olayYolu(o: OlayBenzeri): string | null {
  const k = o.ozet.k;
  if (k === "olay.ucgen.araciTalebi") {
    const id = (o.ozet.p?.npc as { id?: unknown } | undefined)?.id;
    return typeof id === "string" ? `/online/kisi/${id}` : null;
  }
  if (k.startsWith("olay.debdebe.")) {
    // Alana ve tellalı duyana sahnenin kendisi: vitrindeki kayıt açılınca oynar. Verene alanın, teşekküre verenin sayfası.
    const p = o.ozet.p ?? {}, id = (p.kisi as { id?: unknown } | undefined)?.id, izle = typeof p.armagan === "string" ? `?izle=${p.armagan}` : "";
    if (k === "olay.debdebe.armagan") return `/online/oyuncu/ben${izle}`;
    return typeof id === "string" && id ? `/online/oyuncu/${encodeURIComponent(id)}${k === "olay.debdebe.tellal" ? izle : ""}` : null;
  }
  return YOLLAR.find(([on]) => k.startsWith(on))?.[1] ?? null;
}

const YANIT = ["olay.teklif.geldi.", "olay.npcTeklif.", "olay.dostluk.istek", "olay.ismarlama.geldi", "olay.zaviye.davet", "olay.hami.iste", "olay.hami.teklif", "olay.ucgen.araciTalebi", "olay.suc.davet"];
/** Oyuncudan yanıt isteyen olay mı (yalnız muhatabına)? */
export const yanitBekler = (o: OlayBenzeri, benId?: string): boolean =>
  (benId === undefined || !o.hedef || o.hedef === benId) && YANIT.some((x) => o.ozet.k.startsWith(x));
