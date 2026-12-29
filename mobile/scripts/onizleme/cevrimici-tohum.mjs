// Yalnız tasarım önizlemesi: sahte çevrimiçi istemcileri sorgu parametresine göre boşaltır, hataya düşürür ya da doldurur.
// Uygulama paketine ve tsc'ye girmez. design-preview.cjs `export function sahte…Istemci`leri bununla sarar.
// hata=<kod> (hataM=<yöntem adı kalıbı>: yalnız o çağrılar) · bos=1 (bütün diziler boş) · zaviye=kurucu|uye|yeni ·
// davet=1 (zaviye daveti) · dert=kapali (hak bitti) · oneri=1 (personel önerisi bekler) · konum=hanci (çalışan gözü, öneri formu) ·
// debdebe=1|kapali (mağaza açık/kapalı).
import { ORTAK_DERT_KURALLARI, KATKI_TURLERI, carpanBul } from "@sunucu/yerlesim/ortak-dert.ts";
import { senlikGorunumu } from "@sunucu/yerlesim/senlik.ts";
import { katalogGorunumu, FIYAT_KADEMELERI } from "@sunucu/debdebe/katalog.ts";
import { benGorunumu, bosCosmetic } from "@sunucu/debdebe/cosmetic.ts";
import { sezonGorunumu, sezonKaydi } from "@sunucu/debdebe/sezon.ts";

const q = new URLSearchParams(globalThis.location?.search ?? "");
const bosalt = (v) => Array.isArray(v) ? [] : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bosalt(x)])) : v;
const AY = 15_024;

function zaviyeDoldur(z, tur, ay, benRef) {
  const uye = (id, ad, meslek, rol, oy, kidem = 14) => ({ id, ad, meslek, katilis: ay - kidem, rol, oy });
  const ben = z.benim?.uyeler?.[0] ?? benRef;
  const yonetici = tur !== "uye";
  const uyeler = [uye(ben.id, ben.ad, "demirci", yonetici ? "kurucu" : "uye", 2), uye("o1", "Ayşe", "dokumaci", yonetici ? "uye" : "kurucu", 1), uye("o7", "Abdülkerim Karahisarlı", "marangoz", "uye", 0, 1)];
  return { ...z,
    davetler: q.get("davet") ? [{ id: "z9", ad: "Ahi Evran Demirciler Ocağı", uyeSayisi: 12 }] : [],
    kasabada: [{ id: "z1", ad: "Çınaraltı Zaviyesi", arma: { sekil: "kalkan", renk: "al" }, uyeSayisi: 3, durum: "acik", ahiBasi: "Ayşe" }, { id: "z2", ad: "Kervan Yolu Ocağı", arma: { sekil: "yildiz", renk: "yesil" }, uyeSayisi: 2, durum: "kuruluyor", ahiBasi: null }],
    benim: { id: "z1", ad: "Çınaraltı Zaviyesi", arma: { sekil: "kalkan", renk: "al" }, durum: tur === "yeni" ? "kuruluyor" : "acik", kurulus: ay - 14,
      uyeSayisi: tur === "yeni" ? 1 : 3, sinir: { enAz: 3, enCok: 30 }, ahiBasi: tur === "yeni" ? null : { id: "o1", ad: "Ayşe" }, yonetici: { id: ben.id, ad: ben.ad, vekil: true },
      uyeler: tur === "yeni" ? uyeler.slice(0, 1) : uyeler, kasa: 85, rolum: yonetici ? "yonetici" : "uye", oyum: "o1", oyEsigi: 2,
      kasaDefteri: [{ ay: ay - 2, kim: ben.id, alan: null, tutar: 60 }, { ay: ay - 1, kim: "o1", alan: null, tutar: 40 }, { ay, kim: "o1", alan: "o7", tutar: -15 }],
      davetler: yonetici ? [{ id: "o9", ad: "Hasan Bey", ay }] : [], ustaCirak: [{ usta: "o1", cirak: "o7", meslek: "dokumaci" }] } };
}
function topluluk(d) {
  d.ortakDert.kurallar = ORTAK_DERT_KURALLARI;
  d.ortakDert.uygunKatkilarim = ["elEmegi", "nobet", "moral", "erzak", "malzeme", "alet"];
  d.ortakDert.acik = d.ortakDert.acik.map((x) => ({ ...x, carpanlar: Object.fromEntries(KATKI_TURLERI.map((t) => [t, carpanBul(x.tur, t)])), ...(q.get("dert") === "kapali" ? { benim: { sayi: 3, kalan: 0, puan: 21 } } : {}) }));
  d.senlik.kurallar = senlikGorunumu({}, { o: "o0" }, 0).kurallar;
  if (q.get("zaviye")) d.zaviye = zaviyeDoldur(d.zaviye, q.get("zaviye"), d.ortakDert.acik[0].acilis + 1, d.hami.gelen[0]?.cirak ?? { id: "o0", ad: "Elif Nur" });
  else if (q.get("davet")) d.zaviye = { ...d.zaviye, davetler: [{ id: "z9", ad: "Ahi Evran Demirciler Ocağı", uyeSayisi: 12 }] };
  return d;
}
function isletme(d) {
  if (q.get("oneri") && d.isletme) d.isletme.oneriler = [{ n: 1, oneren: "o4", hedef: { o: "o7", ad: "Abdülkerim Karahisarlı" }, r: "ozan", m: 8, ay: AY }, { n: 2, oneren: "o4", hedef: { n: "n12", ad: "Fatma Ana" }, r: "asci", m: 5, ay: AY }];
  if (q.get("konum") && d.isletme) { d.konum = q.get("konum"); d.yetkiler = ["personel"]; }
  return d;
}
// sus=1: yerleşimde süslü kişiler, vitrinde gösterişli armağan, künyede süs.
const GUN = 86_400_000;
const susler = () => { const s = Date.now(); return {
  o1: { hilat: s + 6 * GUN, comert: "altin" }, o2: { flama: { bitis: s + 2 * GUN, kimden: "Ayşe" }, cerceve: "cerceve_oymali" }, o3: { isik: s + 20 * 3_600_000, comert: "gumus", nisan: "nisan_lale", cerceve: "cerceve_muhurlu", tabela: "han_tabela" }, o4: { sancak: "sancak_kervan", isik: s + 5 * 3_600_000, tabela: "han_fener" },
}; };
export const yerlesimSus = (d) => (q.get("sus") && d?.yerlesim ? { ...d, susler: susler() } : d);
const armaganlar = (ay) => [
  { id: "t91", kimden: { id: "o2", ad: "Kerem" }, ay, yapan: null, urun: "armagan_hilat", an: Date.now(), not: "Ustalığına hürmeten.", tesekkur: false },
  { id: "t90", kimden: { id: "o1", ad: "Ayşe" }, ay: ay - 1, yapan: null, urun: "armagan_gulsuyu", an: Date.now(), tesekkur: true }];
const oyuncuSus = (d) => (q.get("sus") && d?.vitrin && !d.ben ? { ...d, vitrin: [...armaganlar((d.vitrin[0]?.ay ?? AY) + 2), ...d.vitrin].slice(0, 5) } : d);
const dolgu = { gelen: (d) => window.__ANAGELEN?.(d) ?? d, toplulukOku: topluluk, panel: isletme, oyuncu: oyuncuSus };

/** İstemciyi sarar: hata, boş ve dolu hâller. Yanıt kopyası üzerinde çalışır. */
export function sar(ist) {
  const kod = q.get("hata"), kalip = new RegExp(q.get("hataM") || ".", "i");
  return new Proxy(ist, { get(h, ad) {
    const f = h[ad];
    if (typeof f !== "function") return f;
    return (...a) => {
      if (kod && kalip.test(String(ad))) return Promise.resolve({ ok: false, hata: kod });
      const r = f.apply(h, a);
      if (!r || typeof r.then !== "function") return r;
      return r.then((x) => {
        if (!x || !x.ok) return x;
        let d = x.deger;
        try { d = JSON.parse(JSON.stringify(d)); } catch { return x; }
        if (dolgu[ad]) d = dolgu[ad](d);
        return { ...x, deger: q.get("bos") ? bosalt(d) : d };
      });
    };
  } });
}

export function debdebeIstemci() {
  const tur = q.get("debdebe");
  if (!tur) return undefined;
  const simdi = 1_800_000_000_000, c = bosCosmetic(), acik = tur !== "kapali";
  const kat = katalogGorunumu(acik);
  const kalici = kat.filter((x) => x.tur === "kalici").slice(0, 3).map((x) => x.id);
  const ben = benGorunumu(c, simdi);
  if (q.get("stok")) ben.stok = Object.fromEntries(kat.filter((x) => x.tur === "armagan" || x.tur === "kisaltma").map((x) => [x.id, 2]));
  const g = { acik, katalog: kat, fiyatKademeleri: FIYAT_KADEMELERI, seviyeler: [], ben: { ...ben, sahip: kalici }, sezon: sezonGorunumu(sezonKaydi(undefined, simdi), simdi, () => false), armagan: { gunlukTavan: 5, bugunKalan: 3 }, paraliKutu: false };
  const ok = async (deger) => ({ ok: true, deger });
  return sar({ oku: () => ok(g), dene: (urun) => ok({ urun, tur: kat.find((x) => x.id === urun)?.tur ?? "kalici", gercekOyuncuYok: true, sahneler: [{ sahne: "hanMasasi", ben: { ad: "Elif Nur", kusanilan: {} }, figuranlar: [{ id: "f1", figuran: true, ad: "Gülsüm Hatun", kadin: true }] }] }), comertler: () => ok({ sehrinComertleri: ["Ayşe", "Elif Nur", "Kerem"], buHaftaAnilanlar: [] }), kusan: () => ok({ kusanilan: {} }), sezon: () => ok(g.sezon), levhaGorunur: (x) => ok({ levhaGorunur: x }), armagan: () => ok({}) });
}
