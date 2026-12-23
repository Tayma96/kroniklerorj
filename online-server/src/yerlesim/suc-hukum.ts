// Kadı ve ay dönümü (çevrimiçi suç ve asayiş). Sıra: yeni iş fark edilir → subaşının adamları (NPC) arar ya da iz soğur →
// delil eşiği geçince kadı dosyayı alır ve faile CELP_SURE_AY süre tanır → hüküm. Hüküm NPC kadınındır, delile bakar;
// hiçbir oyuncu bir başkasını suçlayamaz, masum kişinin adı hiçbir yerde anılmaz.
//
// Ceza ödeyebileceğiyle sınırlıdır (GECIM_PAYI hep kalır), kasabaya gider; borç yazılmaz. Karar vermemiş (yokken
// yakalanan) fail en ağır dereceyi hiç görmez: ağır ceza yalnız kendi seçtiği bir hamlenin (açıkça susmak, kaçmaya
// kalkmak) sonucudur. Zar sırrı yoksa (S1) subaşı araması ve gezgin hırsız o ay işlemez; dönüm düşmez.
//
// Gezgin hırsız: kasabada suç işleyen oyuncu olmasa da seyrek iş düşer; onun dosyası da aynı usulleri taşır, böylece
// tahtadaki hiçbir özellik "bu bir oyuncunun işi" demez.

import type { MalId } from "../icerik/mallar.ts";
import { namDus } from "./bilgi.ts";
import { defterYaz } from "./defter.ts";
import { iliskiAl } from "./eylem.ts";
import { halDegistir } from "./hal.ts";
import { hanedanKasabasi, olduMu } from "./hanedan.ts";
import { dostluguSil } from "./iliski.ts";
import { namEkle } from "./karakter.ts";
import { kronikEkle } from "./kronik.ts";
import { stogaEkle } from "./npc-taban.ts";
import { oyuncuRef } from "./ortak.ts";
import { donumNoktasi } from "./suc-agac.ts";
import {
  CELP_SURE_AY, DELIL_ESIK, DELIL_SOGUMA, DELIL_UYARI, DOSYA_OMRU_AY, DOSYA_TUTULAN, IZLER, SUC_ASAYIS_AYLIK, SUC_ASAYIS_TABAN, SUC_ISLERI, SUC_PLANLARI,
  delilEkle, depoDolumu, dosyaAcik, emanetEkle, emanetiVer, kasabaTetikte, sucAl, sucNo, yasayanFailler, type SucDosyasi, type Usul,
} from "./suc-dosya.ts";
import { sicilVar, sicilYaz } from "./suc-sicil.ts";
import { ganimetAl, ganimetDegeri, izTahtasi, ortaklikDonumu, IS_KURALLARI, PLAN_KURALLARI, SUC_IZ } from "./suc.ts";
import { ayniKume } from "./teveccuh.ts";
import { gostergeDegistir, gostergeOku, toplulukAl } from "./topluluk-kayit.ts";
import { sirliZar, zarHazir } from "./zar-sirri.ts";
import type { Karakter, Kasaba, OlayTaslagi } from "./tipler.ts";

/** Ceza derecesi: 0 bağışlanma, 1 hafif, 2 orta, 3 ağır. */
export type Derece = 0 | 1 | 2 | 3;
/** [PARAMETRE] Derece başına: çalınanın üstüne düz ceza ve oranı, mertlik namı, NPC görüşü, sicil ayı. */
export const CEZALAR: readonly { duz: number; oran: number; nam: number; gorus: number; sicil: number }[] = [
  { duz: 0, oran: 0, nam: 1, gorus: 0, sicil: 0 },
  { duz: 2, oran: 0.25, nam: 2, gorus: -4, sicil: 3 },
  { duz: 5, oran: 0.5, nam: 5, gorus: -8, sicil: 6 },
  { duz: 9, oran: 1, nam: 8, gorus: -12, sicil: 9 },
];
/** [PARAMETRE] Ceza kesilirken kişide kalması gereken akçe (geçim payı). */
export const GECIM_PAYI = 5;
/** [PARAMETRE] Sicili sürerken yeniden hüküm giyenin sicil eki (ay). */
export const TEKERRUR_AY = 2;
/** [PARAMETRE] Hükmü duyup görüşü değişen NPC sayısı (en yakın tanıdıkları). */
export const DUYAN_NPC = 6;
/** [PARAMETRE] Dosyayı aydınlatana mertlik namı (aylık nam tavanı içinde): öne çıkan ve öteki. */
export const AYDINLATMA_NAM = [2, 1] as const;
/** [PARAMETRE] Mahkûm ikilemi: satılanın gönlü, satanın ek nam kaybı (söz bağlanmışsa iki katı), ağzı sıkı ikilinin gönlü. */
export const IKILEM = { satilanGonul: -6, satanNam: 3, sadikGonul: 3 } as const;
/** [PARAMETRE] Subaşı araması: aylık olasılık (yüzde) = taban + asayiş / bölen + tetikte eki; bulununca delil. Hiçbir oyuncunun bakmadığı dosyaya
 *  adamlar daha sık bakar (`sahipsiz`): asayişçisi olmayan kasabada gece işi karşılıksız kalmaz. */
export const SUBASI = { taban: 20, bolen: 5, tetikte: 8, delil: 17, sahipsiz: 10 } as const;
/** [PARAMETRE] Gezgin hırsız: kasabada yürüyen dosya azsa aylık olasılık; öteki hamlelerinin olasılığı. */
export const GEZGIN = { olasilik: 14, acikEnCok: 2, izSil: 35, izSilDelil: 7, pisman: 12, usul: 45, gozdagi: 10, siyrilma: 25, kacak: 30 } as const;
/** [PARAMETRE] Asayişe etkiler. */
export const ASAYIS_ETKI = { is: -2, tesebbus: -1, hukum: 2, iade: 1 } as const;
/** [PARAMETRE] Bulandırılan izde kalan delil oranı; gözdağından sonra güçlenen saat izi; sıyrılan failin dosyasının indiği delil. */
export const IZ_SOLMA = 0.5;
export const GOZDAGI_SAAT_IZI = 6;
export const SIYRILMA_DELIL = 45;
export const SIYRILMA_TANIK_IZI = 10;
/** [PARAMETRE] Perde Arkası'nda kiralık elin her ay konuşma olasılığı (yüzde) ve bıraktığı delil. */
export const VEKIL_KONUSMA = { olasilik: 10, delil: 18 } as const;

/** Herkese açık olay (`g` boş) ya da kişiye özel haber. */
const olay = (g: string, n: number, k: string, p: OlayTaslagi["p"]): OlayTaslagi => ({ t: "suc", w: "", h: g, g, n, k, p });

/** Asayişi nedeniyle değiştirir: aylık etki iki yöne tavanlı; suç asayişi SUC_ASAYIS_TABAN altına itemez. */
function asayisDegistir(k: Kasaba, ay: number, neden: keyof typeof ASAYIS_ETKI): void {
  const su = sucAl(k);
  if (!su.as || su.as[0] !== ay) su.as = [ay, {}];
  const toplam = Object.values(su.as[1]).reduce((t, x) => t + x, 0);
  let d = Math.max(-SUC_ASAYIS_AYLIK, Math.min(SUC_ASAYIS_AYLIK, toplam + ASAYIS_ETKI[neden])) - toplam;
  if (d < 0) d = -Math.min(-d, Math.max(0, gostergeOku(k, "asayis") - SUC_ASAYIS_TABAN));
  if (!d) return;
  const oldu = gostergeDegistir(toplulukAl(k), "asayis", d);
  if (oldu) su.as[1][neden] = (su.as[1][neden] ?? 0) + oldu;
}

const stoga = (k: Kasaba) => (mal: string, n: number) => stogaEkle((k.st ??= {}), mal as MalId, n);

/**
 * Mahkûm ikilemi ve tek failin derecesi (saf). İki ortak: ikisi de susarsa hafif; ikisi de itiraf ederse orta; biri
 * itiraf ederse o bağışlanır (söz bağlanmışsa hafif ceza alır), AÇIKÇA susan ağır, karar vermemiş olan orta ceza alır.
 * Zararını yerine koyanın derecesi bir basamak düşer; işi vekile yaptıranınki de (en az hafif); kaçmaya kalkıp tutulanınki
 * bir basamak artar.
 */
export function dereceler(d: Pick<SucDosyasi, "kr" | "ia" | "sy" | "us" | "sz">, failler: readonly string[]): Map<string, Derece> {
  const m = new Map<string, Derece>();
  for (const o of failler) {
    const ben = d.kr?.[o];
    const digeri = failler.length === 2 ? d.kr?.[failler.find((x) => x !== o)!] : undefined;
    let s: number;
    if (failler.length < 2) {
      s = ben === "itiraf" ? 1 : 2;
      if (d.us === "vekil") s = Math.max(1, s - 1);
    } else if (ben === "itiraf") s = digeri === "itiraf" ? 2 : d.sz ? 1 : 0;
    else if (digeri === "itiraf") s = ben === "sus" ? 3 : 2;
    else s = 1;
    if (d.sy?.[o] === 0) s += 1;
    if (d.ia?.includes(o)) s -= 1;
    m.set(o, Math.max(0, Math.min(3, s)) as Derece);
  }
  return m;
}

export interface CezaSonucu {
  derece: Derece;
  akce: number;
  nam: number;
  sicil: number;
}

/** Bir derecenin akçe karşılığı (ödeme gücünden önce): iade edilmemiş pay + ceza. */
export function cezaTutari(derece: Derece, deger: number, iade: boolean): number {
  const c = CEZALAR[derece]!;
  return (iade ? 0 : deger) + c.duz + Math.ceil(deger * c.oran);
}

function cezaKes(k: Kasaba, d: SucDosyasi, kar: Karakter, derece: Derece, ay: number): CezaSonucu {
  const c = CEZALAR[derece]!;
  const akce = Math.min(Math.max(0, kar.pa - GECIM_PAYI), cezaTutari(derece, ganimetDegeri(d.py[kar.o]), !!d.ia?.includes(kar.o)));
  kar.pa -= akce;
  hanedanKasabasi(k).hz += akce;
  const nam = namDus(kar, "mertlik", c.nam);
  const sicil = c.sicil ? c.sicil + (sicilVar(kar, ay) ? TEKERRUR_AY : 0) : 0;
  if (sicil) sicilYaz(kar, ay, sicil);
  const ili = k.ili.get(kar.o);
  if (ili && c.gorus) {
    const yakin = Object.entries(ili).filter(([n]) => k.dizin.has(Number(n))).sort(([a, x], [b, y]) => y.t - x.t || Number(a) - Number(b)).slice(0, DUYAN_NPC);
    for (const [n] of yakin) {
      const iliski = iliskiAl(ili, n);
      iliski.an.push(["suc", c.gorus, ay]);
    }
  }
  return { derece, akce, nam, sicil };
}

/** Ortakların arası: satan ve satılan, ya da ağzı sıkı iki ortak. */
function ortakArasi(k: Kasaba, d: SucDosyasi, x: Karakter, y: Karakter, ay: number): OlayTaslagi[] {
  const satti = (a: Karakter, b: Karakter) => d.kr?.[a.o] === "itiraf" && d.kr?.[b.o] !== "itiraf";
  const satan = satti(x, y) ? x : satti(y, x) ? y : undefined;
  if (satan) {
    const satilan = satan === x ? y : x;
    dostluguSil(k, satilan, satan.o);
    satilan.tn[satan.o] = "dusman";
    halDegistir(satilan, ay, { gonul: IKILEM.satilanGonul }, "hal.neden.sucOrtagi");
    namDus(satan, "mertlik", IKILEM.satanNam * (d.sz ? 2 : 1));
    return [olay(satilan.o, 8, "olay.suc.satti", { kisi: oyuncuRef(satan) })];
  }
  if (d.kr?.[x.o] === "itiraf") return [];
  for (const [a, b] of [[x, y], [y, x]] as const) {
    a.tn[b.o] ??= "tanidik";
    halDegistir(a, ay, { gonul: IKILEM.sadikGonul }, "hal.neden.sucOrtagi");
  }
  return [olay(x.o, 5, "olay.suc.sadik", { kisi: oyuncuRef(y) }), olay(y.o, 5, "olay.suc.sadik", { kisi: oyuncuRef(x) })];
}

/** Aydınlatanların ödülü yalnız namdır (aylık tavanlı); akçe yok. Fail ve faille aynı kümedekiler almaz. */
function aydinlatanlar(k: Kasaba, d: SucDosyasi, failler: readonly Karakter[], ay: number): OlayTaslagi[] {
  const l = Object.entries(d.kt ?? {})
    .flatMap(([o, puan]) => {
      const c = k.kar.get(o);
      return c && puan > 0 && !olduMu(c) && !c.gc && k.sakin.some((s) => s.o === o) && !failler.some((f) => ayniKume(f, c)) ? [{ c, puan }] : [];
    })
    .sort((a, b) => b.puan - a.puan || (a.c.o < b.c.o ? -1 : 1));
  if (l[0]) d.as = oyuncuRef(l[0].c);
  return l.map(({ c }, i) => olay(c.o, 7, "olay.suc.aydinlattin", { is: d.t, nam: namEkle(c, ay, "mertlik", AYDINLATMA_NAM[i === 0 ? 0 : 1]) }));
}

function kapat(k: Kasaba, d: SucDosyasi, durum: "hukum" | "mechul" | "iade", ay: number): void {
  emanetiVer(k, d, stoga(k));
  d.d = durum;
  d.kp = ay;
  d.gd = d.dl;
  // Ortakla iş, iki taraf da kasabada dururken kapanan dosyada sayılır: ortaklık bir gecelik imza değildir.
  const failler = yasayanFailler(k, d);
  if (d.b && failler.length === 2 && !ayniKume(failler[0]!, failler[1]!)) for (const c of failler) donumNoktasi(c, "ortakIs");
  if (d.b && durum !== "hukum") for (const c of failler) donumNoktasi(c, durum === "iade" ? "yerineKonan" : "soguyanIz");
  // Kapanan dosyada failin izi kalmaz: ispatlanmayan kişi unutulur, ispatlanan zaten `hk`dedir.
  d.f = [];
  d.py = {};
  for (const alan of ["hm", "ku", "sp", "si", "iz", "kr", "ia", "kt", "uy", "np", "sy", "sz", "us", "sh"] as const) delete d[alan];
}

/**
 * Hüküm: ceza, nam, sicil, NPC görüşü, ortakların arası, aydınlatanlar ve herkese açık haber. Fail gezgin hırsızsa
 * yakalanır ve çaldığı kasabaya döner; kasabadan ayrılmış biriyse iz kasabanın dışında biter.
 */
export function hukumVer(k: Kasaba, d: SucDosyasi, ay: number, m: ReadonlyMap<string, Derece>, yol: "hukum" | "teslim"): { olaylar: OlayTaslagi[]; cezalar: Map<string, CezaSonucu> } {
  const failler = yasayanFailler(k, d).filter((c) => m.has(c.o));
  const olaylar: OlayTaslagi[] = [];
  const cezalar = new Map<string, CezaSonucu>();
  for (const c of failler) cezalar.set(c.o, cezaKes(k, d, c, m.get(c.o)!, ay));
  for (const c of failler) {
    const x = cezalar.get(c.o)!;
    // `h` failin kendisi: dönüş kartında kendi hükmünü en üstte görür.
    olaylar.push({ t: "suc", w: c.o, h: c.o, g: "", n: 8, k: yol === "teslim" ? "olay.suc.teslim" : `olay.suc.hukum.${x.derece}`, p: { kisi: oyuncuRef(c), is: d.t, ceza: x.akce } });
    // Kalıcı kronik yalnız orta ve ağır hükümde: kendi gelen, geri koyan ya da hafif ceza alan orada anılmaz.
    if (x.derece >= 2) kronikEkle(k, { a: ay, t: "suc", k: "kronik.suc.hukum", p: { kisi: oyuncuRef(c), is: d.t } });
  }
  if (failler.length === 2) olaylar.push(...ortakArasi(k, d, failler[0]!, failler[1]!, ay));
  olaylar.push(...aydinlatanlar(k, d, failler, ay));
  if (!failler.length) {
    // Gezgin de bazen elden kaçar: "kaçtı" haberi, kasabadan yeni ayrılmış bir oyuncuyu göstermesin.
    const tutuldu = !!d.np && !(zarHazir() && sirliZar("sucKacak", k.y, d.i)() * 100 < GEZGIN.kacak);
    if (tutuldu) emanetEkle(d, d.g);
    olaylar.push(olay("", 5, tutuldu ? "olay.suc.gezgin" : "olay.suc.kacak", { is: d.t }));
  }
  d.hk = failler.map((c) => ({ kisi: oyuncuRef(c), sev: m.get(c.o)! }));
  asayisDegistir(k, ay, "hukum");
  kapat(k, d, "hukum", ay);
  return { olaylar, cezalar };
}

/** Subaşının adamlarının bir dosyanın peşine düşme olasılığı (yüzde). */
export const subasiOlasiligi = (k: Kasaba, ay: number): number => Math.round(SUBASI.taban + gostergeOku(k, "asayis") / SUBASI.bolen) + (kasabaTetikte(k, ay) ? SUBASI.tetikte : 0);

/** Bir dosyanın aylık aranma olasılığı: hiçbir asayişçinin bakmadığı dosyaya subaşı daha sık bakar (failin kendi dosyasına hamlesi sayılmaz). */
const dosyaAramasi = (d: SucDosyasi, kasabaYuzde: number): number => kasabaYuzde + (Object.keys(d.kt ?? {}).some((o) => !d.f.includes(o)) ? 0 : SUBASI.sahipsiz);

/** Göz Kulak: bugünkü gidişle subaşının adamları gelecek ay bu dosyanın peşine düşecek mi. */
export function aramaSezisi(k: Kasaba, d: SucDosyasi, ay: number): boolean {
  return d.d === "acik" && zarHazir() && sirliZar("sucSubasi", k.y, d.i, ay + 1)() * 100 < dosyaAramasi(d, subasiOlasiligi(k, ay));
}

/** Failin ay içindeki gizli hamleleri kasabaya şimdi görünür: bulanan izler, susan tanık. */
function hamleleriIsle(d: SucDosyasi): void {
  for (const iz of d.sp ?? []) {
    const z = d.z[IZLER.indexOf(iz)];
    if (z) z[1] = Math.floor(z[1] * IZ_SOLMA);
    if (!d.si?.includes(iz)) (d.si ??= []).push(iz);
  }
  delete d.sp;
  if (d.gz === 1) {
    d.gz = 2;
    // Tanık susar, ama korkusunu gören komşu o gecenin saatini unutmaz.
    if (d.z[1]) d.z[1][1] = 0;
    if (d.z[0]) d.z[0][1] += GOZDAGI_SAAT_IZI;
  }
}

function gezginHirsiz(k: Kasaba, ay: number): void {
  const acik = (k.su?.d ?? []).filter(dosyaAcik).length;
  const zar = sirliZar("sucGezgin", k.y, ay);
  if (zar() * 100 >= GEZGIN.olasilik || acik >= GEZGIN.acikEnCok) return;
  const su = sucAl(k);
  const is = SUC_ISLERI[Math.min(2, Math.floor(zar() * 2.4))]!;
  const plan = SUC_PLANLARI[Math.floor(zar() * SUC_PLANLARI.length)]!;
  const usuller: Usul[] = ["temiz", "sahte", ...(is === "kervansaray" ? (["tek"] as const) : [])];
  const usul = zar() * 100 < GEZGIN.usul ? usuller[Math.floor(zar() * usuller.length)] : undefined;
  const no = sucNo(k, "dosya");
  const { hz, ...g } = zar() < 0.6 ? ganimetAl(k, { is, plan, usul }, zar) : { hz: 0 };
  const oldu = ganimetDegeri(g) > 0;
  const dl = IS_KURALLARI[is].iz + PLAN_KURALLARI[plan].iz + Math.floor(zar() * (SUC_IZ.zar + 1)) + (oldu ? 0 : SUC_IZ.bosa);
  su.d.push({ i: no, t: is, a: ay - 1, d: "yeni", pl: plan, ...(usul ? { us: usul } : {}), b: oldu ? 1 : 0, f: [], np: 1, g: oldu ? g : {}, ...(hz ? { hz } : {}), py: {}, dl, gd: dl, on: dl, ...izTahtasi(k, no, plan, { bosa: !oldu, usul }) });
}

/** Bir dosyanın bir ayı. */
function dosyaAyi(k: Kasaba, d: SucDosyasi, ay: number, aramaYuzde: number): OlayTaslagi[] {
  const olaylar: OlayTaslagi[] = [];
  const failler = yasayanFailler(k, d);
  const herkes = d.f.length > 0 && failler.length === d.f.length;
  const iade = !!d.b && herkes && d.f.every((o) => d.ia?.includes(o));
  const itiraf = failler.some((c) => d.kr?.[c.o] === "itiraf");
  // Yerine Koyan: iş bir ay geç fark edilir; o arada her şey yerine konduysa kimse bir şey sezmez.
  if (d.d === "yeni" && d.us === "gec" && !itiraf) {
    if (iade) {
      for (const c of failler) olaylar.push(olay(c.o, 5, "olay.suc.sezilmedi", { is: d.t }));
      kapat(k, d, "iade", ay);
      sucAl(k).d = sucAl(k).d.filter((x) => x !== d);
      return olaylar;
    }
    if (ay < d.a + 2) return olaylar;
  }
  hamleleriIsle(d);
  // İz kaybettirmenin bedeli ve yerine konan ganimet kasabaya geceyle birlikte döner.
  emanetiVer(k, d, stoga(k));
  if (d.d === "celp") {
    // Sıyrılan failin dosyası kadıdan geri döner; itiraf eden ortak varsa kadının elinde zaten söz vardır.
    if (d.np && !d.sy && zarHazir() && sirliZar("sucKacis", k.y, d.i, ay)() * 100 < GEZGIN.siyrilma) d.sy = { "": 1 };
    if (!itiraf && Object.values(d.sy ?? {}).includes(1)) {
      d.sy = Object.fromEntries(Object.entries(d.sy!).map(([o, x]) => [o, x === 1 ? 2 : x]));
      d.d = "acik";
      delete d.ce;
      if (d.tb) d.tb = Math.min(d.tb, SIYRILMA_DELIL);
      d.dl = d.gd = Math.min(d.dl, SIYRILMA_DELIL);
      if (d.z[1]) d.z[1][1] += SIYRILMA_TANIK_IZI;
      d.sd = ay;
      olaylar.push(olay("", 5, "olay.suc.siyrildi", { is: d.t }));
      return olaylar;
    }
    d.gd = d.dl;
    if (ay >= d.ce! + CELP_SURE_AY) olaylar.push(...hukumVer(k, d, ay, dereceler(d, failler.map((c) => c.o)), "hukum").olaylar);
    return olaylar;
  }
  const yeni = d.d === "yeni";
  if (yeni) {
    d.d = "acik";
    d.ka = ay;
    asayisDegistir(k, ay, d.b ? "is" : "tesebbus");
    olaylar.push(olay("", 5, d.b ? `olay.suc.kesif.${d.t}` : "olay.suc.tesebbus", { is: d.t }));
  } else {
    d.on = d.gd;
    const zar = zarHazir() ? sirliZar("sucSubasi", k.y, d.i, ay) : undefined;
    // Zararın tamamı gizlice yerine konmuş ve iz de zayıfsa kasaba peşini bırakır (gezgin de seyrek pişman olur).
    const pisman = !!zar && !!d.np && !!d.b && sirliZar("sucPisman", k.y, d.i, ay)() * 100 < GEZGIN.pisman;
    if ((iade || pisman) && d.dl < DELIL_UYARI && !itiraf) {
      if (pisman) emanetEkle(d, d.g);
      asayisDegistir(k, ay, "iade");
      olaylar.push(olay("", 4, "olay.suc.iade", { is: d.t }));
      kapat(k, d, "iade", ay);
      return olaylar;
    }
    if (zar && zar() * 100 < dosyaAramasi(d, aramaYuzde)) delilEkle(d, SUBASI.delil, ay);
    else if (d.sd !== ay - 1) d.dl = Math.max(d.tb ?? 0, d.dl - DELIL_SOGUMA);
    if (zar && d.us === "vekil" && zar() * 100 < VEKIL_KONUSMA.olasilik) delilEkle(d, VEKIL_KONUSMA.delil, ay);
    if (zar && d.np && zar() * 100 < GEZGIN.izSil) {
      d.dl = Math.max(d.tb ?? 0, d.dl - GEZGIN.izSilDelil);
      const iz = IZLER[Math.floor(zar() * IZLER.length)]!;
      if (d.z[IZLER.indexOf(iz)]) (d.sp ??= []).push(iz);
    }
    if (zar && d.np && !d.gz && d.z[1] && zar() * 100 < GEZGIN.gozdagi) d.gz = 1;
  }
  d.gd = d.dl;
  if (d.dl >= DELIL_ESIK || itiraf) {
    d.d = "celp";
    d.ce = ay;
    d.dl = d.gd = Math.max(DELIL_ESIK, d.dl);
    for (const c of failler) olaylar.push(olay(c.o, 9, "olay.suc.celp", { is: d.t }));
    return olaylar;
  }
  if (!yeni && (d.dl <= 0 || ay - d.ka! >= DOSYA_OMRU_AY)) {
    for (const c of failler) olaylar.push(olay(c.o, 5, "olay.suc.soguk", { is: d.t }));
    olaylar.push(olay("", 3, "olay.suc.mechul", { is: d.t }));
    kapat(k, d, "mechul", ay);
    return olaylar;
  }
  if (d.dl >= DELIL_UYARI && !d.uy) {
    d.uy = 1;
    for (const c of failler) olaylar.push(olay(c.o, 5, "olay.suc.iz", { is: d.t }));
  }
  return olaylar;
}

/** Ay dönümü (motor: topluluk dönümünden sonra). Bütün sakinler yüklüdür. */
export function sucDonumu(k: Kasaba, ay: number): OlayTaslagi[] {
  const olaylar: OlayTaslagi[] = ortaklikDonumu(k, ay);
  depoDolumu(k, ay);
  if (zarHazir()) gezginHirsiz(k, ay);
  // Hükümden sonra ayağa kalkma: sicili dolan.
  for (const c of k.kar.values()) if (c.sl && !sicilVar(c, ay) && !olduMu(c)) donumNoktasi(c, "dirilis");
  const su = k.su;
  if (!su) return olaylar;
  const pa0 = new Map([...k.kar].map(([o, c]) => [o, c.pa]));
  const aramaYuzde = subasiOlasiligi(k, ay);
  for (const d of [...su.d]) if (dosyaAcik(d)) olaylar.push(...dosyaAyi(k, d, ay, aramaYuzde));
  const kapali = su.d.filter((d) => !dosyaAcik(d));
  if (kapali.length > DOSYA_TUTULAN) {
    const at = new Set(kapali.slice(0, kapali.length - DOSYA_TUTULAN));
    su.d = su.d.filter((d) => !at.has(d));
  }
  for (const [o, c] of k.kar) {
    const fark = c.pa - (pa0.get(o) ?? c.pa);
    if (fark) defterYaz(c, ay, "diger", fark);
  }
  return olaylar;
}
