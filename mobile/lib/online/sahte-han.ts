// Geliştirici oturumu ve tasarım önizlemesi için sahte han: bellekte salon, dört masa, uydurma oyuncular ve sahte soket.
// Sunucunun salon ve masa kurallarını (otur/kalk/sıra/söz/at/sustur, saz, masa kurma ve çağırma, butonlu eylem, ikram)
// kabaca taklit eder; sunucuya hiç bağlanmaz. Sohbet örnekleri oyuncu yazısı yerine geçer (çeviri sözlüğü değildir).
// 4.9 çoklu han: şehirde üç han; her hanın kendi salonu, masaları ve panosu vardır (bilinmeyen han `han_yok`).
// Faz 16 ses de taklit edilir (yerel WebRTC modülü olmadan): yayın/konuşan/ses kesme/söz isteme gelir, ses yoktur.
// Önizleme sorgusu: kalabalik=1|5|40|akis (akis: boş salon yavaş yavaş dolar, konuşulur, armağan gelir), konum=hanci, istek=<ms>|0 (masamda yer isteyen), masam=1|gizli|yeni (4. özel masa benim; yeni: çağrılanlar yeni geliyor).
import { ekBasarili, ekBasarisiz, type EkSonuc } from "./ek-istemci";
import {
  SALON_DINLEYICI, SALON_KOLTUK, SALON_NO,
  type PanoIlani, type HamSoket, type HanEylemGirdisi, type HanKarti, type HanOzeti, type IkramGirdisi, type IkramId, type IkramSonucu, type IstemciIletisi,
  type MasaAnonsu, type MasaAyari, type MasaGorunumu, type MasaKurSonucu, type MasaOlayi, type MenuSatiri, type OzelMasaSatiri, type NpcMudavim, type Plaka, type SesDurumu, type SunucuIletisi, type HanIstemci,
} from "./han-veri";
import type { Cinsiyet, Dil } from "./protokol";
import { OYUN_KOMUTLARI, type OyunIletisi } from "./masa-oyun-veri";
import { sahteOyunAyir, sahteOyunBagla, sahteOyunIsle, sahteOyunKalkti, sahteVitrin, type SahteOyunOrtami } from "./sahte-masa-oyun";
import { npcPortreFrame } from "../npc-portre";
import { yuzDefteri } from "./yuz-defteri";

const KOLTUK = 6;
const MENU: MenuSatiri[] = [{ id: "ekmek", fiyat: 2 }, { id: "serbet", fiyat: 3 }, { id: "yemek", fiyat: 6 }, { id: "gulSuyu", fiyat: 10 }];
const HAN_ADI: Record<Dil, string> = { tr: "Han", en: "Inn", es: "Posada", pt: "Estalagem", ar: "خان", ru: "Постоялый двор" };
const AYAR: MasaAyari = { tur: "acik", acik: true, sesli: true, kavgaYasak: false };
const KISILER: Plaka[] = [
  { hesap: "oy-kerim", ad: "Kerim Usta", mudavim: true, kisi: "o2", nam: 64 }, { hesap: "oy-ayse", ad: "Ayşe Hatun", ozan: true, kisi: "o1", nam: 118, masaSusu: "masa_mum" }, { hesap: "oy-osman", ad: "Osman Kalfa", nam: 12 },
  { hesap: "oy-zeynep", ad: "Zeynep" }, { hesap: "oy-mehmet", ad: "Mehmet Çelebi", cerceve: "cerceve_yaldizli", kisi: "o4", masaSusu: "masa_hali" }, { hesap: "oy-hatice", ad: "Hatice Kadın" },
  { hesap: "oy-yakup", ad: "Yakup", ozan: true }, { hesap: "oy-selim", ad: "Selim Ağa" },
];
const KADIN = new Set(["oy-ayse", "oy-zeynep", "oy-hatice"]);
/** Kalabalık salon için ek adlar (e: erkek, k: kadın). */
const EK_ADLAR = "e:Turgut Bey,k:Gülsüm,e:Halil,e:Murad Alp,k:Nesrin Hatun,e:Davud,e:Bekir Ağa,k:Emine,e:Yusuf,e:Hamza Kalfa,k:Safiye,e:İlyas,e:Kasım,k:Meryem,e:Şahin,e:Orhan Çelebi,k:Fatma Bacı,e:Süleyman,e:Cafer,k:Rukiye,e:Abdülkerim Karahisarlı,e:Tahir,k:Zehra,e:Musa,e:İdris Usta,k:Elmas,e:Veli,e:Rıza,k:Hacer,e:Cemal,e:Nasır,k:Sultan,e:Ömer";
const KALABALIK: Plaka[] = [...KISILER, ...EK_ADLAR.split(",").map((x, i): Plaka => { const [c, ad] = x.split(":") as [string, string]; if (c === "k") KADIN.add(`oy-e${i}`); return { hesap: `oy-e${i}`, ad, ...(i % 7 === 2 ? { mudavim: true as const } : {}) }; })];
/** Yüzü bilinmeyen uydurma oyunculara yerleşimdeki yetişkinlerin yüzleri verilir (cinsiyet uyar). */
function yuzVer() {
  const bos: Record<Cinsiyet, string[]> = { erkek: [], "kadın": [] };
  const gorulen = new Set<string>();
  for (let i = 1; i < 400; i++) {
    const y = yuzDefteri(`n${i}`); if (!y || y.yas < 18) continue;
    const f = npcPortreFrame(y.yas, y.cinsiyet, `n${i}`), iz = f ? `${String(f.source)}:${f.column}:${f.row}` : "";
    if (!gorulen.has(iz)) { gorulen.add(iz); bos[y.cinsiyet].push(`n${i}`); }
  }
  for (const p of KALABALIK) if (!p.kisi) { const id = bos[KADIN.has(p.hesap) ? "kadın" : "erkek"].shift(); if (id) p.kisi = id; }
}
const SOZLER = [
  "Kervan yarın sabah Konya yolundan geliyormuş.", "Demirhan'da tuz yine pahalanmış, duydunuz mu?",
  "Lonca bu ay keçe siparişi açtı.", "Hancı, bir şerbet daha!", "Kış erken gelecek, odunu şimdiden yığın.",
  "Kadı efendi çarşı kavgasını yarın dinleyecekmiş.", "Ahi babanın çırağı usta oldu, hayırlı olsun.", "Hoş geldiniz, geçin oturun.", "Zar atmak isteyen var mı?",
];
const sorgu = (ad: string): string | null => { try { return new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? "").get(ad); } catch { return null; } };

/** Ücretli özel masa (sunucu MasaAyari.oz aynası). */
interface SahteOzel { sahip: string; sahipAd: string; ucret: number; pay: number; toplanan: number; odeyen: string[]; gizli: boolean; istek: { hesap: string; ad: string }[] }
interface SahteMasa { koltuklar: (Plaka | null)[]; oturma: number[]; sira: Plaka[]; ayakta: Plaka[]; ayar?: Partial<MasaAyari>; davetli?: boolean; oz?: SahteOzel }
interface Dunya { salon: SahteMasa; masalar: SahteMasa[]; olayNo: number; olaylar: Map<number, MasaOlayi>; istek: Map<string, unknown>; soket: SahteSoket | null }

function masaDoldur(oturan: number[], ayakta: number[] = [], sira: number[] = [], koltuk = KOLTUK): SahteMasa {
  const koltuklar: (Plaka | null)[] = Array.from({ length: koltuk }, () => null);
  const oturma = Array.from({ length: koltuk }, () => 0);
  oturan.forEach((k, i) => { const y = koltuk > KOLTUK ? i : i * 2 % koltuk + Math.floor(i / 3); koltuklar[y] = KALABALIK[k]!; oturma[y] = i + 1; });
  return { koltuklar, oturma, sira: sira.map((k) => KALABALIK[k]!), ayakta: ayakta.map((k) => KALABALIK[k]!) };
}
const aralik = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
/** Önizlemede özel masalarda oturanlar (salonda görünmezler). */
const MASADAKILER = [10, 11, 12, 13, 14, 15, 16, 19, 20, 23];
/** Salonun ilk hâli: sorguya göre boş, küçük ya da kalabalık; sorgusuz han başına farklı. */
function salonKur(han: number): SahteMasa {
  const k = sorgu("kalabalik");
  if (k === "1" || k === "akis" || han === 3) return masaDoldur([], [], [], SALON_KOLTUK);
  if (k === "5") return masaDoldur([0, 1, 4], [3], [], SALON_KOLTUK);
  if (k === "40") return masaDoldur(aralik(0, 9), aralik(9, KALABALIK.length).filter((i) => !MASADAKILER.includes(i)), [], SALON_KOLTUK);
  return han === 1 ? masaDoldur([0, 1, 4, 3, 6], aralik(24, 33), [], SALON_KOLTUK) : masaDoldur([2, 5], [7], [], SALON_KOLTUK);
}

/** Önizleme hanları: 1 NPC (en kalabalık), 2 Kerim Usta'nın ucuz hanı (müdavimisin), 3 Ayşe Hatun'un pahalı ve dolu hanı. */
const SAHTE_HANLAR: Omit<HanKarti, "masa" | "isletme">[] = [
  { no: 1, sahip: "npc", ad: "", seviye: 0, fc: 100, acik: true, oda: null, mudavim: null },
  { no: 2, sahip: "oyuncu", sahipKisi: { id: "o2", ad: "Kerim Usta" }, ad: "Kervan Konağı", seviye: 1, fc: 85, acik: true, oda: { dolu: 3, kapasite: 6 }, mudavim: "mudavim" },
  { no: 3, sahip: "oyuncu", sahipKisi: { id: "o3", ad: "Ayşe Hatun" }, ad: "Gül Bahçesi Hanı", seviye: 3, fc: 135, acik: true, oda: { dolu: 6, kapasite: 6 }, mudavim: null },
];
const ozelMasa = (l: number[], ucret: number, pay: number, gizli = false): SahteMasa => {
  const m = masaDoldur(l), p = KALABALIK[l[0]!]!;
  return { ...m, ayar: { tur: "ozel" }, oz: { sahip: p.hesap, sahipAd: p.ad, ucret, pay, toplanan: 0, odeyen: l.slice(1).map((i) => KALABALIK[i]!.hesap), gizli, istek: [] } };
};
const ILK_MASALAR: Record<number, () => SahteMasa[]> = {
  1: () => (sorgu("kalabalik") === "1" || sorgu("kalabalik") === "akis" ? [masaDoldur([]), masaDoldur([]), masaDoldur([]), masaDoldur([])]
    : [ozelMasa([10, 12, 15], 4, 2), ozelMasa([16, 19], 4, 0, true), { ...ozelMasa([11, 13], 4, 0), davetli: true }, sorgu("masam") ? { ...ozelMasa([20, 14, 23], 4, 2, sorgu("masam") === "gizli"), davetli: true } : masaDoldur([])]),
  2: () => [masaDoldur([14, 17]), masaDoldur([]), masaDoldur([16])],
  3: () => [masaDoldur([18]), masaDoldur([])],
};
const dunyalar = new Map<number, Dunya>();
/** Akçe bütün hanlarda ortak (tek cüzdan). */
let cuzdan = 40;
const hanVarMi = (han: number) => Object.hasOwn(ILK_MASALAR, han);
function dunyaAl(han = 1): Dunya {
  let dunya = dunyalar.get(han);
  if (!dunya) {
    dunya = { salon: salonKur(han), masalar: (ILK_MASALAR[han] ?? ILK_MASALAR[1]!)(), olayNo: 40, olaylar: new Map(), istek: new Map(), soket: null };
    dunyalar.set(han, dunya);
  }
  return dunya;
}
const odaAl = (han: number, no: number): SahteMasa | undefined => (no === SALON_NO ? dunyaAl(han).salon : dunyaAl(han).masalar[no - 1]);

/** Salondaki sıra: gizli odadan yalnız varlığı. */
const ozelSatirlar = (han: number): OzelMasaSatiri[] => dunyaAl(han).masalar.flatMap((m, i): OzelMasaSatiri[] => {
  const l = oturanlar(m).map((x) => x.p), z = m.oz;
  if (!z || !l.length) return [];
  const oyun = sahteVitrin(true).find((v) => v.han === han && v.masa === i + 1)?.oyun;
  return [z.gizli ? { gizli: true } : { masa: i + 1, sahipAd: z.sahipAd, kisiler: l.slice(0, 3), oturan: l.length, dolu: l.length >= KOLTUK, ...(oyun ? { oyun } : {}), pay: z.pay }];
});
const oturanlar = (m: SahteMasa) => m.koltuklar.flatMap((p, i) => (p ? [{ p, i, o: m.oturma[i]! }] : []));
function masaBasi(m: SahteMasa, salon: boolean): string | null {
  if (salon) return m.koltuklar[0]?.hesap ?? null;
  const l = oturanlar(m);
  return l.find((x) => x.p.hesap === m.oz?.sahip)?.p.hesap ?? l.sort((a, b) => a.o - b.o)[0]?.p.hesap ?? null;
}
const NPC_AD: Record<string, string[]> = { n: ["Hancı Nuri", "Innkeeper Nuri", "Posadero Nuri", "Estalajadeiro Nuri", "الخانجي نوري", "Хозяин Нури"], d: ["Deveci Salih", "Salih the Cameleer", "Salih el camellero", "Salih, o cameleiro", "صالح الجمّال", "Погонщик Салих"], m: ["Muhtar Dede", "Old Muhtar", "El viejo Muhtar", "O velho Muhtar", "الشيخ مختار", "Старый Мухтар"] };
function mudavimler(): NpcMudavim[] {
  const yuzler: string[] = [];
  for (let i = 400; i > 0 && yuzler.length < 3; i--) { const y = yuzDefteri(`n${i}`); if (y && y.yas >= 35 && y.cinsiyet === "erkek") yuzler.push(`n${i}`); }
  return Object.values(NPC_AD).map((l, i) => ({ id: yuzler[i] ?? `n${900 + i}`, adlar: Object.fromEntries((["tr", "en", "es", "pt", "ar", "ru"] as Dil[]).map((d, k) => [d, l[k]!])) as Record<Dil, string>, soz: { k: `onl.han.npc.s${i + 1}` } }));
}

class SahteSoket implements HamSoket {
  private d: Parameters<HamSoket["dinle"]>[0] | null = null;
  private zaman: ReturnType<typeof setTimeout>[] = [];
  private donguler: ReturnType<typeof setInterval>[] = [];
  private sessiz = new Set<string>();
  private kapali = false;
  private yayin = new Set<string>();
  private konusan = new Set<string>();
  private sesKesik = new Set<string>();
  private soz: Plaka[] = [];
  private sonSaz = 0;
  /** Masa oyunları (sahte-masa-oyun.ts): bu soketin ortamı. */
  private readonly oyunAnahtar: string;
  private readonly oyunOrtam: SahteOyunOrtami;
  private readonly salon: boolean;
  constructor(readonly no: number, readonly ben: Plaka, readonly han = 1) {
    this.salon = no === SALON_NO;
    this.oyunAnahtar = `${han}:${no}`;
    this.oyunOrtam = {
      ben: { hesap: ben.hesap, ad: ben.ad },
      oturan: () => oturanlar(this.masa()).map((x) => ({ hesap: x.p.hesap, ad: x.p.ad })),
      yolla: (oyun) => this.yolla({ t: "oyun", oyun }),
      hata: (kod, istek) => this.hata(kod, istek),
    };
    yuzVer();
    const benim = sorgu("masam") && han === 1 ? dunyaAl(1).masalar[3]?.oz : undefined;
    if (benim) {
      benim.sahip = ben.hesap; benim.sahipAd = ben.ad;
      if (sorgu("masam") === "yeni") { benim.odeyen = []; dunyaAl(1).masalar[3]!.koltuklar.fill(null); this.cagrilanGelsin(["oy-ayse", "oy-zeynep"]); }
    }
    // Gerçek sunucuda bir hesap aynı anda tek odadadır (4005 başka masa): öteki hanların soketi de kapanır.
    for (const [h, d] of dunyalar) if (h !== han) d.soket?.kapat();
    const w = dunyaAl(han);
    w.soket?.kapat();
    w.soket = this;
    this.sonra(150, () => {
      this.d?.acildi();
      const m = this.masa();
      oturanlar(m).forEach((x, i) => { if (x.p.hesap !== ben.hesap && i % 3 !== 2) this.yayin.add(x.p.hesap); });
      this.yolla({ t: "hosgeldin", ben, susturma: null, masa: this.gor(), ses: this.sesGor(), oyun: sahteOyunBagla(this.oyunAnahtar, this.oyunOrtam), ...(this.salon ? { kisiler: this.herkes(), ozelMasalar: ozelSatirlar(han) } : {}) });
      this.yerIsteyen();
      this.sonra(1500, () => this.durum()); // yerleşim geç gelirse yüzler tamamlansın
      if (!this.salon) return;
      const k = sorgu("kalabalik");
      if (k === "akis") this.akis();
      else if (k !== "1" && han === 1) this.gosteri();
    });
    this.donguler.push(setInterval(() => this.sohbet(), 5200), setInterval(() => this.sesOyna(), 2300));
  }
  /** Önizleme: konuşma, ikram ve Debdebe armağanları arka arkaya. */
  private gosteri() {
    [300, 700, 1200, 1700].forEach((ms) => this.sonra(ms, () => this.sohbet()));
    this.sonra(2300, () => this.anons({ tur: "ikram", kim: "oy-ayse", hedef: "oy-kerim", oge: "serbet", zaman: Date.now() }));
    if (sorgu("sakin")) return;
    this.sonra(9000, () => this.debdebe("armagan_gulyagmuru", 2, KISILER[0]!, KISILER[1]!, { isik: Date.now() + 864e5 }));
    this.sonra(26000, () => this.debdebe("armagan_hilat", 4, KISILER[4]!, KISILER[0]!, { hilat: Date.now() + 7 * 864e5 }, "Ustalığına hürmeten."));
  }
  /** Boş salon → dolan salon: giriş satırları, oturanlar, konuşma. Video ve deneme için. */
  private akis() {
    const m = this.masa();
    const gir = (ms: number, i: number, koltuk?: number) => this.sonra(ms, () => {
      const p = KALABALIK[i]!;
      m.ayakta.push(p);
      this.yolla({ t: "giren", kisi: p, yeni: true });
      if (koltuk !== undefined) this.sonra(900, () => { if (m.koltuklar[koltuk]) return; m.ayakta = m.ayakta.filter((x) => x.hesap !== p.hesap); m.koltuklar[koltuk] = p; m.oturma[koltuk] = Date.now(); this.yayin.add(p.hesap); this.durum(); this.sesYolla(); });
    });
    const soyle = (ms: number, i: number, metin: string) => this.sonra(ms, () => this.soyle(KALABALIK[i]!, metin));
    gir(3500, 0, 0); soyle(5600, 0, "Selamün aleyküm, ocak iyi yanıyor."); gir(6600, 1, 2); gir(8000, 4, 3); soyle(9200, 1, "Hoş geldin! Geç otur, şerbet sıcak.");
    [3, 6, 8, 9].forEach((i, n) => gir(9800 + n * 700, i, 4 + n)); aralik(10, 40).forEach((i, n) => gir(10400 + n * 210, i));
    soyle(12600, 4, "Kervan bu sabah Konya'dan indi."); soyle(15000, 11, "Zar atmak isteyen var mı?"); soyle(17200, 6, "Ben varım, masayı kur.");
    this.sonra(19000, () => this.anons({ tur: "ikram", kim: KALABALIK[1]!.hesap, hedef: KALABALIK[0]!.hesap, oge: "serbet", zaman: Date.now() }));
    this.sonra(22500, () => this.debdebe("armagan_gulyagmuru", 2, KALABALIK[4]!, KALABALIK[0]!, { isik: Date.now() + 864e5 }, "Hanın ustasına."));
  }
  private debdebe(urun: string, olcek: 1 | 2 | 3 | 4, v: Plaka, al: Plaka, sus?: Record<string, unknown>, not?: string) {
    const kisi = (p: Plaka) => ({ id: p.kisi ?? "", ad: p.ad });
    this.anons({ tur: "debdebe", kim: v.hesap, hedef: al.hesap, oge: urun, zaman: Date.now(), olcek, masa: this.no, veren: kisi(v), alan: kisi(al), ...(sus ? { sus } : {}), ...(not ? { not } : {}) });
  }
  private sesGor(): SesDurumu {
    const oturan = new Set(oturanlar(this.masa()).map((x) => x.p.hesap));
    const yayin = [...this.yayin].filter((h) => oturan.has(h) && !this.sesKesik.has(h));
    return { acik: true, yayin: yayin.map((h) => ({ hesap: h, iz: "sahte-" + h })), konusan: [...this.konusan].filter((h) => yayin.includes(h)), kapali: [...this.sesKesik], soz: [...this.soz] };
  }
  private sesYolla() { this.yolla({ t: "sesDurum", ses: this.sesGor() }); }
  /** Uydurma konuşanlar: yayındaki sahte oyunculardan biri konuşur, öteki susar. */
  private sesOyna() {
    const adaylar = this.sesGor().yayin.map((y) => y.hesap).filter((h) => h !== this.ben.hesap);
    if (!adaylar.length) return;
    for (const h of adaylar) this.konusan.delete(h);
    this.konusan.add(adaylar[Math.floor(Math.random() * adaylar.length)]!);
    this.sesYolla();
  }
  /** Sahte yayın: oturan ve sesi kesilmemişse açılır. */
  sesYayin(acik: boolean): "oturmuyor" | "sesi_kesildi" | null {
    if (acik) {
      if (!this.masa().koltuklar.some((p) => p?.hesap === this.ben.hesap)) return "oturmuyor";
      if (this.sesKesik.has(this.ben.hesap)) return "sesi_kesildi";
      this.yayin.add(this.ben.hesap);
    } else {
      this.yayin.delete(this.ben.hesap);
      this.konusan.delete(this.ben.hesap);
    }
    this.sesYolla();
    return null;
  }
  private masa() { return odaAl(this.han, this.no)!; }
  /** Salondaki herkes: oturan, sırada bekleyen, ayakta ve ben. */
  private herkes(): Plaka[] {
    const m = this.masa(), l = [...oturanlar(m).map((x) => x.p), ...m.sira, ...m.ayakta, this.ben];
    return l.filter((p, i) => l.findIndex((q) => q.hesap === p.hesap) === i);
  }
  private gor(): MasaGorunumu {
    yuzVer();
    const m = this.masa(), otur = oturanlar(m).length;
    return { no: this.no, koltuklar: [...m.koltuklar], masaBasi: masaBasi(m, this.salon), sira: [...m.sira], ayakta: this.herkes().length - otur, ayar: { ...AYAR, ...m.ayar }, ...(m.oz ? { ozel: { sahip: m.oz.sahip, sahipAd: m.oz.sahipAd, pay: m.oz.pay, odeyen: [...m.oz.odeyen], gizli: m.oz.gizli, istek: [...m.oz.istek] } } : {}), ...(otur < (this.salon ? 4 : 1) ? { npc: mudavimler().slice(0, this.salon ? 3 : 1) } : {}) };
  }
  private sonra(ms: number, is: () => void) { this.zaman.push(setTimeout(() => { if (!this.kapali) is(); }, ms)); }
  private yolla(v: SunucuIletisi) { if (!this.kapali) this.d?.ileti(v); }
  private durum() { this.yolla({ t: "durum", masa: this.gor() }); }
  private hata(hata: string, istek?: string) { this.yolla({ t: "hata", hata, ...(istek ? { istek } : {}) }); }
  anons(a: MasaAnonsu) { this.yolla({ t: "anons", anons: a }); }
  olay(o: Omit<MasaOlayi, "no" | "masa" | "zaman" | "katilim">): MasaOlayi {
    const w = dunyaAl(this.han);
    const tam: MasaOlayi = { ...o, no: ++w.olayNo, masa: `masa:sahte:${this.han}:${this.no}`, zaman: Date.now(), katilim: oturanlar(this.masa()).sort((a, b) => a.i - b.i).map((x) => x.p.hesap) };
    w.olaylar.set(tam.no, tam);
    this.yolla({ t: "olay", olay: tam });
    return tam;
  }
  private soyle(p: Plaka, metin: string) {
    if (!this.sessiz.has(p.hesap)) this.yolla({ t: "ileti", hesap: p.hesap, ad: p.ad, koltuk: this.masa().koltuklar.findIndex((x) => x?.hesap === p.hesap), metin, zaman: Date.now() });
  }
  private sozSirasi = 0;
  private sohbet() {
    if (sorgu("kalabalik") === "akis" && this.salon) return;
    const digerleri = this.herkes().filter((p) => p.hesap !== this.ben.hesap);
    if (digerleri.length) this.soyle(digerleri[Math.floor(Math.random() * Math.min(digerleri.length, 12))]!, SOZLER[this.sozSirasi++ % SOZLER.length]!);
  }
  dinle(d: Parameters<HamSoket["dinle"]>[0]) { this.d = d; }
  kapat() {
    if (this.kapali) return;
    const m = this.masa();
    m.koltuklar = m.koltuklar.map((p) => (p?.hesap === this.ben.hesap ? null : p));
    m.sira = m.sira.filter((p) => p.hesap !== this.ben.hesap);
    this.kapali = true;
    sahteOyunAyir(this.oyunAnahtar, this.oyunOrtam);
    this.yayin.clear();
    this.zaman.forEach(clearTimeout);
    this.donguler.forEach(clearInterval);
    const w = dunyaAl(this.han);
    if (w.soket === this) w.soket = null;
  }
  gonder(ileti: IstemciIletisi) { this.sonra(120, () => this.isle(ileti)); }
  /** Kendi açık masamda biri yer ister (önizleme; `istek=0` kapatır). */
  private yerIsteyen() {
    if (this.salon || this.masa().oz?.sahip !== this.ben.hesap || sorgu("istek") === "0") return;
    this.sonra(Number(sorgu("istek")) || 14_000, () => {
      const z = this.masa().oz, p = dunyaAl(this.han).salon.ayakta.find((x) => !this.masa().koltuklar.some((k) => k?.hesap === x.hesap));
      if (z && !z.gizli && p) { z.istek.push({ hesap: p.hesap, ad: p.ad }); this.durum(); }
    });
  }
  /** Yer isteğim: masanın sahibi birazdan yer açar. */
  yerAc(no: number) {
    const m = dunyaAl(this.han).masalar[no - 1], z = m?.oz;
    if (m && z) this.sonra(2400, () => { m.davetli = true; this.yolla({ t: "masaDaveti", kim: z.sahip, ad: z.sahipAd, masa: no, ...(z.pay ? { pay: z.pay } : {}), kabul: true }); });
  }
  /** Salondan çağrılan sahte oyuncular birazdan masaya oturur. */
  cagrilanGelsin(kimler: string[]) {
    kimler.forEach((h, i) => this.sonra(1800 + i * 900, () => {
      const m = this.masa(), p = KALABALIK.find((x) => x.hesap === h), bos = m.koltuklar.findIndex((x) => x === null);
      if (!p || bos < 0) return;
      const s = dunyaAl(this.han).salon;
      s.koltuklar = s.koltuklar.map((x) => (x?.hesap === h ? null : x)); s.ayakta = s.ayakta.filter((x) => x.hesap !== h);
      m.koltuklar[bos] = p; m.oturma[bos] = Date.now(); this.yayin.add(h);
      if (m.oz?.pay && !m.oz.odeyen.includes(h)) { const p2 = Math.min(m.oz.pay, m.oz.ucret - m.oz.pay - m.oz.toplanan); m.oz.odeyen.push(h); m.oz.toplanan += p2; cuzdan += p2; }
      this.durum(); this.sesYolla();
    }));
  }
  private isle(ileti: IstemciIletisi) {
    const m = this.masa();
    const ben = this.ben.hesap;
    const benKoltuk = m.koltuklar.findIndex((p) => p?.hesap === ben);
    const yetkili = this.salon ? !!this.ben.hanci : masaBasi(m, false) === ben || !!this.ben.hanci;
    const bulunan = (h: string) => this.herkes().some((p) => p.hesap === h);
    if (OYUN_KOMUTLARI.has(ileti.t)) return this.salon ? this.hata("gecersiz_istek", ileti.t) : sahteOyunIsle(this.oyunAnahtar, ileti as OyunIletisi);
    switch (ileti.t) {
      case "otur": {
        if (benKoltuk >= 0) return this.hata("zaten_oturuyor");
        const z = m.oz;
        if (z && z.pay && z.sahip !== ben && !z.odeyen.includes(ben)) {
          if ((ileti.pay ?? 0) < z.pay) return this.hata("ucret_degisti");
          if (cuzdan < z.pay) return this.hata("para_yok");
          cuzdan -= z.pay; z.odeyen.push(ben);
        }
        const bos = ileti.koltuk ?? m.koltuklar.findIndex((p) => p === null);
        if (ileti.koltuk !== undefined && m.koltuklar[ileti.koltuk]) return this.hata("koltuk_dolu");
        if (bos < 0) { if (!m.sira.some((p) => p.hesap === ben)) m.sira.push(this.ben); }
        else { m.koltuklar[bos] = this.ben; m.oturma[bos] = Date.now(); }
        return this.durum();
      }
      case "kalk":
        if (benKoltuk >= 0) {
          m.koltuklar[benKoltuk] = null;
          const ilk = m.sira.shift();
          if (ilk) { m.koltuklar[benKoltuk] = ilk; m.oturma[benKoltuk] = Date.now(); }
          if (this.yayin.delete(ben)) { this.konusan.delete(ben); this.sesYolla(); }
        } else if (m.sira.some((p) => p.hesap === ben)) m.sira = m.sira.filter((p) => p.hesap !== ben);
        else return this.hata("oturmuyor");
        this.durum();
        return this.salon ? undefined : sahteOyunKalkti(this.oyunAnahtar);
      case "yaz": {
        if (benKoltuk < 0 && !this.salon) return this.hata("oturmuyor");
        const metin = ileti.metin.replace(/[\r\n]+/g, " ").replace(/\s{2,}/g, " ").trim();
        if (!metin || [...metin].length > 240) return this.hata("metin_gecersiz");
        return this.yolla({ t: "ileti", hesap: ben, ad: this.ben.ad, koltuk: benKoltuk, metin, zaman: Date.now() });
      }
      case "saz":
        if (!this.salon || !this.ben.ozan) return this.hata("yetki_yok");
        if (benKoltuk < 0) return this.hata("oturmuyor");
        if (Date.now() - this.sonSaz < 90_000) return this.hata("hiz_siniri");
        this.sonSaz = Date.now();
        return this.yolla({ t: "saz", hesap: ben, ad: this.ben.ad, ezgi: 1, zaman: Date.now() });
      case "sustur":
      case "susturKaldir":
        if (ileti.hedef === ben) return this.hata("kendi_hedef");
        if (ileti.t === "sustur") this.sessiz.add(ileti.hedef); else this.sessiz.delete(ileti.hedef);
        return this.yolla({ t: "sessiz", liste: [...this.sessiz] });
      case "at": {
        if (!yetkili) return this.hata("yetki_yok");
        if (ileti.hedef === ben) return this.hata("kendi_hedef");
        if (!bulunan(ileti.hedef)) return this.hata("hedef_masada_degil");
        this.olay({ tur: "atma", kim: ben, hedef: ileti.hedef, ...(this.ben.hanci ? { hanci: true as const } : {}) });
        m.koltuklar = m.koltuklar.map((p) => (p?.hesap === ileti.hedef ? null : p));
        m.sira = m.sira.filter((p) => p.hesap !== ileti.hedef);
        m.ayakta = m.ayakta.filter((p) => p.hesap !== ileti.hedef);
        if (this.salon) this.yolla({ t: "cikan", hesap: ileti.hedef });
        return this.durum();
      }
      case "oneAl": {
        if (!yetkili) return this.hata("yetki_yok");
        const i = m.sira.findIndex((p) => p.hesap === ileti.hedef);
        if (i < 0) return this.hata("hedef_masada_degil");
        m.sira.unshift(...m.sira.splice(i, 1));
        return this.durum();
      }
      case "rapor":
        if (ileti.hedef === ben) return this.hata("kendini_sikayet", ileti.istekNo);
        return this.yolla({ t: "rapor", sonuc: { sikayet: "s-" + ileti.istekNo.slice(0, 6) } });
      case "konus":
        if (!this.yayin.has(ben)) return this.hata("ses_oturumu_yok");
        if (ileti.acik) this.konusan.add(ben); else this.konusan.delete(ben);
        return this.sesYolla();
      case "sesKapat":
      case "sesAc":
        if (!yetkili) return this.hata("yetki_yok");
        if (ileti.hedef === ben) return this.hata("kendi_hedef");
        if (!bulunan(ileti.hedef)) return this.hata("hedef_masada_degil");
        if (ileti.t === "sesKapat") { this.sesKesik.add(ileti.hedef); this.konusan.delete(ileti.hedef); } else this.sesKesik.delete(ileti.hedef);
        return this.sesYolla();
      case "sozIste":
        if (benKoltuk >= 0) return this.hata("zaten_oturuyor");
        if (!this.soz.some((p) => p.hesap === ben)) this.soz.push(this.ben);
        this.sesYolla();
        // Sahte masa başı birkaç saniye sonra söz verir (boş koltuk varsa).
        return this.sonra(3000, () => {
          if (!this.soz.some((p) => p.hesap === ben)) return;
          const bos = this.masa().koltuklar.findIndex((p) => p === null);
          if (bos >= 0) { this.soz = this.soz.filter((p) => p.hesap !== ben); this.masa().koltuklar[bos] = this.ben; this.masa().oturma[bos] = Date.now(); this.durum(); }
          this.sesYolla();
        });
      case "sozGeri":
        if (!this.soz.some((p) => p.hesap === ben)) return this.hata("soz_istegi_yok");
        this.soz = this.soz.filter((p) => p.hesap !== ben);
        return this.sesYolla();
      case "sozVer":
        return this.hata(yetkili || m.koltuklar[0]?.hesap === ben ? "soz_istegi_yok" : "yetki_yok");
      case "davet": return;
      case "gizli":
        if (!yetkili || !m.oz) return this.hata("yetki_yok");
        m.oz.gizli = ileti.acik; if (ileti.acik) m.oz.istek = [];
        return this.durum();
      case "yerYanit":
        if (!yetkili || !m.oz) return this.hata("yetki_yok");
        m.oz.istek = m.oz.istek.filter((x) => x.hesap !== ileti.hedef);
        this.durum();
        return ileti.kabul ? this.cagrilanGelsin([ileti.hedef]) : undefined;
      case "ayar": {
        if (!yetkili) return this.hata("yetki_yok");
        const { kavgaYasak, kilitli, sesli, tur } = ileti;
        m.ayar = { ...m.ayar, ...(kavgaYasak !== undefined ? { kavgaYasak } : {}), ...(kilitli !== undefined ? { kilitli } : {}), ...(sesli !== undefined ? { sesli } : {}), ...(tur ? { tur } : {}) };
        return this.durum();
      }
    }
  }
}

const EYLEM_KURALI: Record<string, { hedef: boolean; oturan: boolean; sart: boolean }> = {
  yemin: { hedef: false, oturan: true, sart: true }, sozlesme: { hedef: true, oturan: true, sart: true },
  ittifak: { hedef: true, oturan: true, sart: false }, ihbar: { hedef: true, oturan: false, sart: false },
  meydanOku: { hedef: true, oturan: true, sart: false },
};
/** Han başına özel masa ücreti (NPC hanı en ucuz kademe). */
const SAHTE_UCRET: Record<number, number> = { 1: 4, 2: 8, 3: 14 };
const gecikme = <T,>(v: T, ms = 220) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const SAHTE_PANO = new Map<number, PanoIlani[]>();
const panoAl = (han: number) => { let l = SAHTE_PANO.get(han); if (!l) { l = []; SAHTE_PANO.set(han, l); } return l; };
const isletme = (no: number) => `develi.han.${no}`;
export function sahteHanIstemci(hesap: string, ad: string, hanNo = 1): HanIstemci {
  const ben: Plaka = { hesap, ad, ...(sorgu("ozan") ? { ozan: true as const } : {}), ...(sorgu("konum") === "hanci" ? { hanci: true as const } : {}) };
  const han = hanNo;
  const yok = <T,>() => gecikme(ekBasarisiz<T>("han_yok"));
  const pano = panoAl(han);
  return {
    hanNo: han,
    han: (dil) => {
      if (!hanVarMi(han)) return yok();
      const masaOzetleri = (h: number) => {
        const w = dunyaAl(h);
        return w.masalar.map((m, i) => {
          return { no: i + 1, oturan: oturanlar(m).length, ayakta: m.ayakta.length, sira: m.sira.length, ayar: { ...AYAR, ...m.ayar }, ...(m.davetli ? { davetli: true as const } : {}) };
        });
      };
      const salonda = (h: number) => { const s = dunyaAl(h).salon; return oturanlar(s).length + s.ayakta.length + s.sira.length; };
      const hanlar: HanKarti[] = SAHTE_HANLAR.map((k) => {
        const l = masaOzetleri(k.no);
        return { ...k, isletme: isletme(k.no), ucret: SAHTE_UCRET[k.no] ?? 8, masa: { sayi: l.length, acik: l.filter((m) => m.ayar.acik).length, oturan: l.reduce((t, m) => t + m.oturan, 0), ...(salonda(k.no) ? { salon: salonda(k.no) } : {}) } };
      });
      const ozet: HanOzeti = {
        yerlesim: { id: "develi", ad: "Develi" },
        han: { tur: "han", ad: HAN_ADI[dil], no: han, isletme: isletme(han) },
        koltuk: KOLTUK,
        salon: { no: SALON_NO, koltuk: SALON_KOLTUK, dinleyici: SALON_DINLEYICI, kisi: salonda(han) },
        masalar: masaOzetleri(han),
        menu: MENU,
        hanlar,
      };
      return gecikme(ekBasarili(ozet));
    },
    eylem: (g: HanEylemGirdisi): Promise<EkSonuc<{ olay: MasaOlayi }>> => {
      if (!hanVarMi(han)) return yok();
      const w = dunyaAl(han);
      const onceki = w.istek.get("e" + g.istekNo) as { olay: MasaOlayi } | undefined;
      if (onceki) return gecikme(ekBasarili(onceki));
      const s = w.soket;
      const m = w.masalar[g.masa - 1];
      if (!m || !s || s.no !== g.masa) return gecikme(ekBasarisiz("masa_gecersiz"));
      const oturan = new Set(oturanlar(m).map((x) => x.p.hesap));
      if (!oturan.has(hesap)) return gecikme(ekBasarisiz("oturmuyor"));
      let olay: MasaOlayi;
      if (g.tur === "kabul") {
        const t = g.olay !== undefined ? w.olaylar.get(g.olay) : undefined;
        if (!t || t.hedef !== hesap || (t.tur !== "sozlesme" && t.tur !== "ittifak")) return gecikme(ekBasarisiz("olay_yok"));
        if (t.durum !== "teklif") return gecikme(ekBasarisiz("karar_verildi"));
        olay = s.olay({ tur: "kabul", kim: hesap, hedef: t.kim, olay: t.no });
        w.olaylar.set(t.no, { ...t, durum: "kabul", kabulOlay: olay.no });
      } else {
        const k = EYLEM_KURALI[g.tur]!;
        if (k.hedef && !g.hedef) return gecikme(ekBasarisiz("kisi_yok"));
        if (g.hedef === hesap) return gecikme(ekBasarisiz("kendi_hedef"));
        if (g.hedef && k.oturan && !oturan.has(g.hedef)) return gecikme(ekBasarisiz("hedef_masada_degil"));
        if (k.sart && !g.sart?.trim()) return gecikme(ekBasarisiz("metin_gecersiz"));
        const onayli = g.tur === "sozlesme" || g.tur === "ittifak";
        olay = s.olay({ tur: g.tur, kim: hesap, ...(g.hedef ? { hedef: g.hedef } : {}), ...(g.sart?.trim() ? { sart: g.sart.trim() } : {}), ...(onayli ? { durum: "teklif" as const } : {}) });
        // Sahte karşı taraf sözleşmeyi/ittifakı birkaç saniye sonra kabul eder.
        if (onayli && g.hedef) {
          const hedef = g.hedef;
          setTimeout(() => {
            const t = w.olaylar.get(olay.no);
            if (!t || t.durum !== "teklif" || w.soket !== s) return;
            const kabul = s.olay({ tur: "kabul", kim: hedef, hedef: hesap, olay: t.no });
            w.olaylar.set(t.no, { ...t, durum: "kabul", kabulOlay: kabul.no });
          }, 3500);
        }
      }
      const yanit = { olay };
      w.istek.set("e" + g.istekNo, yanit);
      return gecikme(ekBasarili(yanit));
    },
    ikram: (g: IkramGirdisi): Promise<EkSonuc<IkramSonucu>> => {
      if (!hanVarMi(han)) return yok();
      const w = dunyaAl(han);
      const onceki = w.istek.get("i" + g.istekNo) as IkramSonucu | undefined;
      if (onceki) return gecikme(ekBasarili(onceki));
      if (g.hedef === hesap) return gecikme(ekBasarisiz("kendi_hedef"));
      const s = w.soket;
      const m = odaAl(han, g.masa);
      if (!m || !s || s.no !== g.masa) return gecikme(ekBasarisiz("masa_gecersiz"));
      if (g.masa !== SALON_NO && !m.koltuklar.some((p) => p?.hesap === hesap)) return gecikme(ekBasarisiz("oturmuyor"));
      if (![...m.koltuklar, ...m.sira, ...m.ayakta].some((p) => p?.hesap === g.hedef)) return gecikme(ekBasarisiz("hedef_masada_degil"));
      const taban = MENU.find((x) => x.id === g.ikram)?.fiyat;
      if (taban === undefined) return gecikme(ekBasarisiz("ikram_gecersiz"));
      // Oyuncu hanında sunucu gibi fiyat çarpanlı (tavan, en az 1).
      const kart = SAHTE_HANLAR.find((k) => k.no === han);
      const fiyat = kart?.sahip === "oyuncu" ? Math.max(1, Math.ceil((taban * kart.fc) / 100 - 1e-9)) : taban;
      if (cuzdan < fiyat) return gecikme(ekBasarisiz("para_yok"));
      cuzdan -= fiyat;
      const anons: MasaAnonsu = { tur: "ikram", kim: hesap, hedef: g.hedef, oge: g.ikram as IkramId, zaman: Date.now() };
      s.anons(anons);
      const yanit: IkramSonucu = { ikram: g.ikram, fiyat, para: cuzdan, anons };
      w.istek.set("i" + g.istekNo, yanit);
      return gecikme(ekBasarili(yanit));
    },
    soket: (no) => (hanVarMi(han) && odaAl(han, no) ? new SahteSoket(no, ben, han) : undefined),
    masaKur: (g): Promise<EkSonuc<MasaKurSonucu>> => {
      if (!hanVarMi(han)) return yok();
      const l = dunyaAl(han).masalar, i = l.findIndex((m) => !m.koltuklar.some(Boolean) && !m.ayar?.tur);
      if (i < 0) return gecikme(ekBasarisiz("bos_masa_yok"));
      const ucret = SAHTE_UCRET[han] ?? 8, pay = g.bolus && g.davet.length ? Math.max(1, Math.floor(ucret / (g.davet.length + 1))) : 0;
      if (g.ucret !== ucret) return gecikme(ekBasarisiz("ucret_degisti"));
      if (cuzdan < ucret) return gecikme(ekBasarisiz("para_yok"));
      cuzdan -= ucret;
      l[i]!.ayar = { tur: "ozel" }; l[i]!.davetli = true;
      l[i]!.oz = { sahip: hesap, sahipAd: ad, ucret, pay, toplanan: 0, odeyen: [], gizli: !!g.gizli, istek: [] };
      const z = setInterval(() => { const s = dunyaAl(han).soket; if (s?.no === i + 1) { clearInterval(z); s.cagrilanGelsin(g.davet); } }, 400);
      setTimeout(() => clearInterval(z), 8000);
      return gecikme(ekBasarili({ masa: i + 1, davetli: g.davet.length, ucret, pay, para: cuzdan }));
    },
    masayaCagir: (g) => { dunyaAl(han).soket?.cagrilanGelsin(g.davet); return gecikme(ekBasarili({ masa: g.masa, davetli: g.davet.length })); },
    yerIste: (g) => { dunyaAl(han).soket?.yerAc(g.masa); return gecikme(ekBasarili({})); },
    sahte: true,
    // Önizleme: ziyafet ödemesi yalnız gerçek sunucuda; pano bu cihazın belleğinde.
    ziyafet: () => gecikme(ekBasarisiz("sunucu_yok")),
    pano: () => (hanVarMi(han) ? gecikme(ekBasarili({ ilanlar: [...pano] })) : yok()),
    panoAs: (g) => {
      if (!hanVarMi(han)) return yok();
      pano.unshift({ id: `p${han}-${pano.length + 1}`, tur: g.tur, metin: g.metin, kisi: { id: hesap, ad }, zaman: Date.now(), bitis: Date.now() + 7 * 864e5, benim: true });
      return gecikme(ekBasarili({ ilanlar: [...pano] }));
    },
    panoSil: (g) => {
      const i = pano.findIndex((x) => x.id === g.ilan && x.benim);
      if (i < 0) return gecikme(ekBasarisiz("ilan_yok"));
      pano.splice(i, 1);
      return gecikme(ekBasarili({ ilanlar: [...pano] }));
    },
    ilanSikayet: () => gecikme(ekBasarili({ durum: "acik" })),
    ses: (no, alt) => {
      const s = dunyaAl(han).soket;
      if (!s || s.no !== no) return gecikme(ekBasarisiz("masada_degil"));
      if (alt === "yayin" || alt === "kapat") {
        const h = s.sesYayin(alt === "yayin");
        if (h) return gecikme(ekBasarisiz(h));
      }
      return gecikme(ekBasarili({}));
    },
  };
}
