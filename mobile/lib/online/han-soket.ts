// Masa bağlantı yöneticisi: tek WebSocket, kendiliğinden yeniden bağlanma (artan bekleme, sınırlı deneme), kapanış
// kodlarının oyuncu metni, sohbet akışı (yalnız bellekte; ekrandan çıkınca kaybolur, hiçbir yere yazılmaz).
// Sunucu ne derse o: koltuk, sıra ve masa başı yalnız "hosgeldin"/"durum" çerçevesinden okunur.
import { useCallback, useEffect, useReducer, useRef } from "react";
import { istekNoUret } from "./depo";
import { ekHataMi, type EkHata } from "./ek-istemci";
import { hataKoduMu } from "./protokol";
import {
  KAPANIS, useHanIstemci, type HamSoket, type IstemciIletisi, type MasaAnonsu, type MasaGorunumu, type MasaOlayi, type Plaka,
  type SesDurumu, type SikayetNedeni, type SunucuIletisi, type SahneGorunumu, type AtismaGorunumu, type AtismaSonucu,
} from "./han-veri";
import { OYUN_KOMUTLARI, oyunHatasiCoz, type OyunGorunumu, type OyunHatasi, type OyunIletisi, type OyunTuru } from "./masa-oyun-veri";

/** [PARAMETRE] Yanıt gelmezse (ör. etkisiz tekrar) masa oyunu düğme kilidinin açılacağı süre (ms). */
const OYUN_KILIT_MS = 6000;

/** [PARAMETRE] Akışta bellekte tutulan en çok satır. */
const AKIS_EN_COK = 120;
/** [PARAMETRE] Yeniden bağlanma beklemeleri (ms); bitince oyuncunun dokunması beklenir. */
const BEKLEMELER = [1000, 2000, 4000, 8000, 15000, 30000];
/** Bu kapanışlarda kendiliğinden yeniden bağlanılmaz (başka cihaz, uzaklaştırma, masadan atılma, başka masa). */
const SON_KODLAR: ReadonlySet<number> = new Set(Object.values(KAPANIS));

export type BagDurumu = "baglaniyor" | "acik" | "yeniden" | "kapandi";
export type AkisOgesi =
  | { tur: "ileti"; id: string; hesap: string; ad: string; koltuk: number; metin: string; zaman: number; balon?: string }
  | { tur: "olay"; id: string; olay: MasaOlayi }
  | { tur: "anons"; id: string; anons: MasaAnonsu }
  /** H8 atışma kıtası (satır sonları korunur; `sira` 1..toplam). */
  | { tur: "kita"; id: string; hesap: string; ad: string; koltuk: number; metin: string; sira: number; zaman: number; balon?: string; /** Kıta gelirken atışmadan: A tarafı mı (balon rengi/hizası) ve kıta sayısı (yoksa bilinmiyor). */ a: boolean; toplam?: number };

export interface MasaDurumu {
  bag: BagDurumu;
  /** Sıradaki yeniden bağlanma denemesi (0 = ilk bağlantı). */
  deneme: number;
  /** Son kapanış kodu (yeniden bağlanılmayanlar için metin seçer). */
  kapanis: number | null;
  ben: Plaka | null;
  masa: MasaGorunumu | null;
  susturma: { bitis: number | null } | null;
  akis: AkisOgesi[];
  /** Sözleşme/ittifak teklifi → kabul olayı numarası (kabul çerçevesinden türetilir). */
  kabuller: Record<number, number>;
  /** Kişisel sessize alınanlar (sunucunun bu bağlantı için tuttuğu liste). */
  sessiz: string[];
  /** Son anons (masada kısa süre süslü şerit). */
  sonAnons: (MasaAnonsu & { id: string }) | null;
  hata: { kod: EkHata; bitis?: number | null } | null;
  /** Son şikâyet sunucuya ulaştı mı. */
  raporlandi: number;
  /** Faz 16 ses durumu (eski sunucu göndermezse null: ses düğmesi gizli). */
  ses: SesDurumu | null;
  /** H8 ozan sahnesi ve atışma (eski sunucuda gelmez: null). `atismaSon`: son biten atışmanın sonucu (pano kısa süre gösterir). */
  sahne: SahneGorunumu | null;
  atisma: AtismaGorunumu | null;
  atismaSon: (AtismaSonucu & { id: string }) | null;
  /** Kıta harf sınırı (sunucu hosgeldin/atışma `kitaEnCok`; genç hesapta 240). Gelmezse null: KITA_EN_UZUN geçer. */
  kitaEnCok: number | null;
  /** Masa oyunu görünümü (kişiye özel; yeniden bağlanınca hosgeldin ile geri gelir). */
  oyun: OyunGorunumu | null;
  /** Son masa oyunu hatası (yalnız oyun komutlarının hatası; masa bandına düşmez). */
  oyunHata: { kod: OyunHatasi; id: string } | null;
  /** Oyun komutu gönderildi, yanıt bekleniyor (çift dokunuş kilidi). */
  oyunBekle: boolean;
}

const BASLANGIC: MasaDurumu = { bag: "baglaniyor", deneme: 0, kapanis: null, ben: null, masa: null, susturma: null, akis: [], kabuller: {}, sessiz: [], sonAnons: null, hata: null, raporlandi: 0, ses: null, sahne: null, atisma: null, atismaSon: null, kitaEnCok: null, oyun: null, oyunHata: null, oyunBekle: false };

type Eylem =
  | { t: "bag"; bag: BagDurumu; deneme?: number; kapanis?: number | null }
  | { t: "sunucu"; v: SunucuIletisi; id: string }
  | { t: "hata"; kod: EkHata | null; bitis?: number | null }
  | { t: "sifirla" }
  | { t: "oyunKilit"; acik: boolean; hata?: OyunHatasi; id?: string; temizle?: true };

const ekle = (akis: AkisOgesi[], o: AkisOgesi) => (akis.length >= AKIS_EN_COK ? [...akis.slice(akis.length - AKIS_EN_COK + 1), o] : [...akis, o]);
const sinirCoz = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
const hataCoz = (h: string): EkHata => (hataKoduMu(h) || ekHataMi(h) ? h : "gecersiz_istek");
/** Hamle sırası kimliği: oyun hatası yalnız `id`/`n` değişince temizlenir. */
const oyunSirasi = (o: OyunGorunumu | null | undefined) => (o ? `${o.id}:${o.n}` : "-");
/** Kilidi açan ilerleme imzası: sıra, aşama, oyuncu ve dağıtma listesi (katıl/başlat `n`'yi artırmaz).
 *  Başkalarının "yok" işareti gibi değişiklikler kilidi açmaz. */
const oyunImzasi = (o: OyunGorunumu | null | undefined) =>
  (o ? `${oyunSirasi(o)}:${o.asama}:${o.oyuncular.map((x) => x.hesap + (x.cekildi ? "!" : "")).join(",")}:${o.dagit.join(",")}` : "-");

function indirge(d: MasaDurumu, e: Eylem): MasaDurumu {
  switch (e.t) {
    case "sifirla": return BASLANGIC;
    case "oyunKilit": return { ...d, oyunBekle: e.acik, ...(e.hata ? { oyunHata: { kod: e.hata, id: e.id ?? "" } } : e.temizle ?{ oyunHata: null } : {}) };
    case "bag": return { ...d, ...(e.bag !== "acik" ? { oyunBekle: false } : {}), bag: e.bag, deneme: e.deneme ?? d.deneme, kapanis: e.kapanis === undefined ? d.kapanis : e.kapanis };
    case "hata": return { ...d, hata: e.kod ? { kod: e.kod, ...(e.bitis !== undefined ? { bitis: e.bitis } : {}) } : null };
    case "sunucu": {
      const v = e.v;
      switch (v.t) {
        case "hosgeldin": return { ...d, bag: "acik", deneme: 0, kapanis: null, ben: v.ben, masa: v.masa, susturma: v.susturma, hata: null, ses: v.ses ?? null, sahne: v.sahne ?? null, atisma: v.atisma ?? null, oyun: v.oyun ?? null, oyunBekle: false, kitaEnCok: sinirCoz(v.kitaEnCok) ?? sinirCoz(v.atisma?.kitaEnCok) ?? d.kitaEnCok };
        case "sahne": return { ...d, sahne: v.sahne };
        case "oyun": {
          const sira = oyunSirasi(v.oyun) !== oyunSirasi(d.oyun);
          const ilerledi = sira || oyunImzasi(v.oyun) !== oyunImzasi(d.oyun);
          return { ...d, oyun: v.oyun, ...(ilerledi ? { oyunBekle: false } : {}), ...(sira ? { oyunHata: null } : {}) };
        }
        case "atisma": return { ...d, atisma: v.atisma, kitaEnCok: sinirCoz(v.atisma?.kitaEnCok) ?? d.kitaEnCok, ...(v.son ? { atismaSon: { ...v.son, id: e.id } } : {}) };
        case "kita": return { ...d, akis: ekle(d.akis, { tur: "kita", id: e.id, hesap: v.hesap, ad: v.ad, koltuk: v.koltuk, metin: v.metin, sira: v.sira, zaman: v.zaman, a: d.atisma ? v.hesap === d.atisma.a : d.atismaSon ? v.hesap === d.atismaSon.a : v.sira % 2 === 1, ...(d.atisma?.toplam ? { toplam: d.atisma.toplam } : {}), ...(v.balon ? { balon: v.balon } : {}) }) };
        case "sesDurum": return { ...d, ses: v.ses };
        case "durum": return { ...d, masa: v.masa };
        case "ileti":
          if (d.sessiz.includes(v.hesap)) return d;
          return { ...d, akis: ekle(d.akis, { tur: "ileti", id: e.id, hesap: v.hesap, ad: v.ad, koltuk: v.koltuk, metin: v.metin, zaman: v.zaman, ...(v.balon ? { balon: v.balon } : {}) }) };
        case "olay": {
          const kabuller = v.olay.tur === "kabul" && v.olay.olay !== undefined ? { ...d.kabuller, [v.olay.olay]: v.olay.no } : d.kabuller;
          return { ...d, kabuller, akis: ekle(d.akis, { tur: "olay", id: e.id, olay: v.olay }) };
        }
        case "anons": return { ...d, sonAnons: { ...v.anons, id: e.id }, akis: ekle(d.akis, { tur: "anons", id: e.id, anons: v.anons }) };
        case "sessiz": return { ...d, sessiz: v.liste };
        case "rapor": return { ...d, raporlandi: d.raporlandi + 1 };
        case "hata": {
          if (v.istek && OYUN_KOMUTLARI.has(v.istek)) return { ...d, oyunBekle: false, oyunHata: { kod: oyunHatasiCoz(v.hata), id: e.id } };
          const kod = hataCoz(v.hata);
          return { ...d, hata: { kod, ...(v.bitis !== undefined ? { bitis: v.bitis } : {}) }, ...(kod === "susturuldu" ? { susturma: { bitis: v.bitis ?? null } } : {}) };
        }
      }
    }
  }
  return d;
}

/** Kapanış kodunun i18n anahtarı (yeniden bağlanılmayan kodlar); diğerleri genel kopma metni. */
export function kapanisAnahtari(kod: number | null): string {
  switch (kod) {
    case KAPANIS.baskaBaglanti: return "onl.han.kapanis.baskaBaglanti";
    case KAPANIS.uzaklastirildi: return "onl.han.kapanis.uzaklastirildi";
    case KAPANIS.atildi: return "onl.han.kapanis.atildi";
    case KAPANIS.baskaMasa: return "onl.han.kapanis.baskaMasa";
    case KAPANIS.hesapSilindi: return "onl.han.kapanis.hesapSilindi";
    case KAPANIS.oturumKapandi: return "onl.han.kapanis.oturumKapandi";
    default: return "onl.han.kapanis.koptu";
  }
}

let sayac = 0;
const yeniId = () => `a${Date.now().toString(36)}${(sayac++).toString(36)}`;

/** Bir masaya bağlanır; ekrandan çıkınca bağlantıyı kapatır. `no` yoksa bağlanmaz. */
export function useMasa(no: number | undefined, hanNo = 1) {
  const istemci = useHanIstemci(hanNo);
  const [d, gonderD] = useReducer(indirge, BASLANGIC);
  const soket = useRef<HamSoket | null>(null);
  const bekleme = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deneme = useRef(0);
  const canli = useRef(true);

  const temizle = () => {
    if (bekleme.current) clearTimeout(bekleme.current);
    bekleme.current = null;
    const s = soket.current;
    soket.current = null;
    s?.kapat();
  };

  const baglan = useCallback(() => {
    if (no === undefined) return;
    temizle();
    const s = istemci.soket(no);
    if (!s) {
      gonderD({ t: "bag", bag: "kapandi", kapanis: null });
      gonderD({ t: "hata", kod: "sunucu_yok" });
      return;
    }
    soket.current = s;
    gonderD({ t: "bag", bag: deneme.current ? "yeniden" : "baglaniyor", deneme: deneme.current });
    let karsilandi = false;
    s.dinle({
      acildi: () => { /* hosgeldin gelince "acik" olur */ },
      ileti: (v) => {
        if (soket.current !== s) return;
        if (v.t === "hosgeldin") { deneme.current = 0; karsilandi = true; }
        gonderD({ t: "sunucu", v, id: yeniId() });
      },
      kapandi: (kod) => {
        if (soket.current !== s || !canli.current) return;
        soket.current = null;
        // El sıkışmada reddedilen belirteç sokette görünmez (kod 1006). İlk başarısız bağlantıda yetkili bir GET
        // atılır: oturum geçersizse 401, merkezi oturum dinleyicisiyle (oturum-olay.ts) oyuncuyu girişe döndürür.
        if (!karsilandi && deneme.current === 0) void istemci.han("tr").catch(() => undefined);
        if (SON_KODLAR.has(kod) || deneme.current >= BEKLEMELER.length) {
          gonderD({ t: "bag", bag: "kapandi", kapanis: kod });
          return;
        }
        const ms = BEKLEMELER[deneme.current]!;
        deneme.current += 1;
        gonderD({ t: "bag", bag: "yeniden", deneme: deneme.current, kapanis: kod });
        bekleme.current = setTimeout(baglan, ms);
      },
    });
  }, [istemci, no]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    canli.current = true;
    deneme.current = 0;
    gonderD({ t: "sifirla" });
    baglan();
    return () => { canli.current = false; temizle(); };
  }, [baglan]); // eslint-disable-line react-hooks/exhaustive-deps

  const gonder = useCallback((ileti: IstemciIletisi) => {
    const s = soket.current;
    if (!s || d.bag !== "acik") { gonderD({ t: "hata", kod: "ag_yok" }); return false; }
    s.gonder(ileti);
    return true;
  }, [d.bag]);

  // Etkisiz tekrarlarda sunucu yanıt göndermez: kilit bir süre sonra kendiliğinden açılır.
  useEffect(() => {
    if (!d.oyunBekle) return;
    const z = setTimeout(() => gonderD({ t: "oyunKilit", acik: false }), OYUN_KILIT_MS);
    return () => clearTimeout(z);
  }, [d.oyunBekle]);
  // Çift dokunuş kilidi eşzamanlı ref'tedir (aynı karedeki ikinci dokunuş da görür); `oyunBekle` yalnız görüntü içindir.
  // Durum kilidi açınca (ilerleme, kendi komut hatası, kopma, zaman aşımı) ref de bırakılır.
  const kilit = useRef(false);
  useEffect(() => { if (!d.oyunBekle) kilit.current = false; });
  const oyunNo = d.oyun?.n ?? 0;
  const oyunGonder = useCallback((ileti: OyunIletisi) => {
    const s = soket.current;
    if (!s || d.bag !== "acik") { kilit.current = false; gonderD({ t: "oyunKilit", acik: false, hata: "ag_yok", id: yeniId() }); return false; }
    if (kilit.current) return false;
    kilit.current = true;
    gonderD({ t: "oyunKilit", acik: true });
    s.gonder(ileti);
    return true;
  }, [d.bag]);

  return {
    durum: d,
    /** Masa oyunları: niyet gönderilir; sonuç ve geçerlilik sunucudadır. Hamle `n` ile tekrar güvenli. */
    oyunAc: (oyun: OyunTuru) => oyunGonder({ t: "oyunAc", oyun }),
    /** Masada kimse yokken NPC müdavimle Çanak Zarı (ödülsüz). */
    oyunNpc: () => oyunGonder({ t: "oyunNpc" }),
    oyunKatil: () => oyunGonder({ t: "oyunKatil" }),
    oyunAyril: () => oyunGonder({ t: "oyunAyril" }),
    oyunBaslat: () => oyunGonder({ t: "oyunBaslat" }),
    hamle: (hamle: Record<string, unknown>) => oyunGonder({ t: "hamle", n: oyunNo, hamle }),
    oyunPas: () => oyunGonder({ t: "oyunPas", n: oyunNo }),
    oyunDagit: () => oyunGonder({ t: "oyunDagit" }),
    oyunKapat: () => oyunGonder({ t: "oyunKapat" }),
    oyunHataTemizle: () => gonderD({ t: "oyunKilit", acik: d.oyunBekle, temizle: true }),
    otur: (koltuk?: number) => gonder(koltuk === undefined ? { t: "otur" } : { t: "otur", koltuk }),
    kalk: () => gonder({ t: "kalk" }),
    yaz: (metin: string) => gonder({ t: "yaz", metin }),
    sustur: (hedef: string) => gonder({ t: "sustur", hedef }),
    susturKaldir: (hedef: string) => gonder({ t: "susturKaldir", hedef }),
    at: (hedef: string) => gonder({ t: "at", hedef }),
    oneAl: (hedef: string) => gonder({ t: "oneAl", hedef }),
    /** Ham ileti (ses kancası konuşma göstergesini yollar). */
    gonderHam: gonder,
    sesKapat: (hedef: string) => gonder({ t: "sesKapat", hedef }),
    sesAc: (hedef: string) => gonder({ t: "sesAc", hedef }),
    sozIste: () => gonder({ t: "sozIste" }),
    sozGeri: () => gonder({ t: "sozGeri" }),
    ayar: (a: { kavgaYasak?: boolean; kilitli?: boolean; sesli?: boolean; tur?: "acik" | "ozel"; sahneYasak?: boolean }) => gonder({ t: "ayar", ...a }),
    sahneAc: () => gonder({ t: "sahneAc" }),
    sahneKapat: () => gonder({ t: "sahneKapat" }),
    kita: (metin: string) => gonder({ t: "kita", metin }),
    oy: (hedef: string) => gonder({ t: "oy", hedef }),
    atismaKapat: () => gonder({ t: "atismaKapat" }),
    davet: (hedef: string, kaldir = false) => gonder(kaldir ? { t: "davet", hedef, kaldir: true } : { t: "davet", hedef }),
    sozVer: (hedef: string, kabul = true) => gonder(kabul ? { t: "sozVer", hedef } : { t: "sozVer", hedef, kabul: false }),
    rapor: (hedef: string, neden: SikayetNedeni, aciklama?: string) =>
      gonder({ t: "rapor", hedef, neden, ...(aciklama?.trim() ? { aciklama: aciklama.trim() } : {}), istekNo: istekNoUret() }),
    yenidenBaglan: () => { deneme.current = 0; gonderD({ t: "hata", kod: null }); baglan(); },
    hataTemizle: () => gonderD({ t: "hata", kod: null }),
    /** HTTP eylem/ikram yanıtındaki hatayı masadaki banda yazar. */
    hataGoster: (kod: EkHata, bitis?: number | null) => gonderD({ t: "hata", kod, bitis }),
  };
}
