// Meydan muharebesi: iki ordunun karşılaştığı tek gün. Karar → hesap → görüntü; görüntü sonucu değiştirmez.
// Bütün zarlar muharebenin kayıtlı tohumundan çekilir: kapatıp açmak aynı günü sürdürür, zarı yenilemez.
import { nextRandom } from "./random";
import { armyStrength, type ArmyWar, type EnemyOrder, type FrontMove } from "./army";

export type Emir = "ok" | "hat" | "hucum" | "kanat" | "ricat" | "yedek";
export type Niyet = "hucum" | "ok" | "hat" | "kanat" | "ricat";
export type Duzen = "denk" | "hilal" | "kama" | "sol" | "sag" | "yedekli";
export type Arazi = "ova" | "tepe" | "dere" | "orman";
export type Rol = "er" | "komutan";
export type Sonuc = "ustun" | "denk" | "zayif";
type Uc = [number, number, number];
export interface Safha {
  emir: Emir; niyet: Niyet; kol: number; hedef: number; ver: Uc; al: Uc; sonuc: Sonuc;
  tuttu?: boolean; // sahte ricat: düşman yemi yuttu mu
  kirB?: number[]; kirD?: number[]; // bu safhada kırılan kollar (biz / düşman)
  er?: { hamle: FrontMove; yara: number; kurtar: number };
}
export interface Meydan {
  tur: number; nesil: number; taraf: "a" | "b"; rol: Rol; rng_state: number; arazi: Arazi;
  kesif: number; // 0–2: düşman düzeninin ve niyetinin ne kadarı okunuyor
  oran: number; // iki ordunun güç payı (0–1), gün başında sabitlenir
  duzen: Duzen; dusman: Duzen; saf: Uc; dsaf: Uc;
  niyet: Niyet; isaret: Niyet[]; // gerçek niyet · oyuncunun gördüğü işaret(ler); gerçek niyet hep içindedir
  gunluk: Safha[]; kol?: number; // erin mangasının durduğu kol
  yoldas?: string; yoldasHal?: "yanda" | "dustu" | "kurtuldu" | "yarali";
  son?: { galip: "biz" | "dusman" | "yok"; bozgun: boolean; kayip: number; dkayip: number };
}

export const EMIRLER: Emir[] = ["ok", "hat", "hucum", "kanat", "ricat", "yedek"];
export const NIYETLER: Niyet[] = ["hucum", "ok", "hat", "kanat", "ricat"];
export const DUZENLER: Duzen[] = ["denk", "hilal", "kama", "sol", "sag", "yedekli"];
export const ARAZILER: Arazi[] = ["ova", "tepe", "dere", "orman"];
/** Kolların asker payı: sol · merkez · sağ · yedek (toplam 100). */
export const PAY: Record<Duzen, readonly [number, number, number, number]> = {
  denk: [27, 28, 27, 18], hilal: [33, 18, 33, 16], kama: [20, 46, 20, 14], sol: [44, 24, 16, 16], sag: [16, 24, 44, 16], yedekli: [21, 24, 21, 34],
};
// Her düzenin bir karşılığı ve bir yatkın yeri vardır: düşmanı görmek (keşif) burada işe yarar.
export const DUZEN_KARSI: Record<Duzen, Duzen> = { hilal: "kama", kama: "hilal", sol: "sag", sag: "sol", denk: "yedekli", yedekli: "denk" };
export const DUZEN_YER: Record<Duzen, Arazi | null> = { hilal: "ova", denk: "tepe", yedekli: "dere", kama: "orman", sol: null, sag: null };
/** Düzenin meydana uygunluğu: karşılık 2, yer 1 puan; her puan verdiğimizi artırır, aldığımızı azaltır. */
export const duzenUygun = (d: Duzen, dusman: Duzen, arazi: Arazi) => (DUZEN_KARSI[d] === dusman ? 2 : 0) + (DUZEN_YER[d] === arazi ? 1 : 0);
export const safhaSayisi = (m: Meydan) => m.rol === "er" ? 3 : 4;

const kis = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const yuv = (n: number) => Math.round(n * 10) / 10;
// [verilen, alınan] — satır bizim emrimiz, sütun düşmanın niyeti. Her emir bir niyete üstün, en az birine zayıftır.
const TABLO: Record<Exclude<Emir, "ricat">, Record<Niyet, readonly [number, number]>> = {
  ok:    { hucum: [0.7, 1.1],  ok: [0.72, 0.78], hat: [0.95, 0.3],  kanat: [0.65, 0.95], ricat: [0.95, 0.15] },
  hat:   { hucum: [1.1, 0.35], ok: [0.15, 0.9],  hat: [0.2, 0.2],   kanat: [0.6, 0.62],  ricat: [0.15, 0.1] },
  hucum: { hucum: [1.0, 1.05], ok: [1.45, 0.45], hat: [0.6, 1.15],  kanat: [1.15, 0.8],  ricat: [0.35, 1.45] },
  kanat: { hucum: [0.85, 1.0], ok: [0.95, 0.75], hat: [1.45, 0.45], kanat: [0.9, 0.9],   ricat: [0.75, 0.9] },
  yedek: { hucum: [0.9, 0.75], ok: [0.7, 0.8],   hat: [0.7, 0.5],   kanat: [1.4, 0.35],  ricat: [0.4, 0.5] },
};
const RICAT_TUTAR = [2.0, 0.25] as const, RICAT_DURAK = [0.35, 0.35] as const, RICAT_BOZGUN = [0.25, 1.7] as const;
const RICAT_SANS: Record<Niyet, number> = { hucum: 0.66, ok: 0.34, hat: 0.2, kanat: 0.42, ricat: 0.12 };
// Arazi: bizim emrimizin verdiği etkiyi değiştirir (aynı yer düşmanın aynı hamlesine de işler).
const ARAZI_ETKI: Record<Arazi, Partial<Record<Emir, number>>> = {
  ova: { kanat: 1.12, ricat: 1.1 }, tepe: { ok: 1.25, hucum: 0.88 }, dere: { hat: 1.35, hucum: 0.82 }, orman: { yedek: 1.15, hucum: 1.1, ok: 0.72 },
};
/** Arayüz için: arazide güçlenen ve zayıflayan emirler. */
export const araziEtkisi = (a: Arazi) => {
  const e = Object.entries(ARAZI_ETKI[a]) as [Emir, number][];
  return { arti: e.filter(([, x]) => x > 1).map(([k]) => k), eksi: e.filter(([, x]) => x < 1).map(([k]) => k) };
};
const DUZEN_AYAR: Record<Duzen, number> = { denk: 1, hilal: 0.93, kama: 1.02, sol: 1, sag: 1, yedekli: 1.03 }; // asker payından doğan farkı dengeler
const TABAN = 25, SICRA = 0.3; // bir safhada hedef kolun yitirdiği düzen · komşu kollara yansıyan pay

const agirlik = (m: Meydan): Record<Niyet, number> => {
  // Düşman son hamlemizden ders alır; aynı oyunu yineleyene karşılığını hazırlar.
  const son = m.gunluk.at(-1), w: Record<Niyet, number> = { hucum: 1.15, ok: 1, hat: 1.1, kanat: 1, ricat: 0.55 };
  if (m.oran < 0.45) w.hucum += 0.45; else if (m.oran > 0.55) w.hat += 0.4;
  if (son) {
    w[son.niyet] *= 0.45;
    if (son.emir === "ok") w.hucum += 0.5;
    if (son.emir === "hat") { w.ok += 0.45; w.kanat += 0.25; }
    if (son.emir === "hucum") { w.hat += 0.4; w.ricat += 0.35; }
    if (son.emir === "ricat") { w.hucum *= 0.5; w.hat += 0.3; }
    if (son.emir === "kanat") w.kanat += 0.35;
  }
  if (m.gunluk.some(x => x.niyet === "ricat")) w.ricat = 0; // düşman da yemi bir kez atar
  if (m.arazi === "tepe" || m.arazi === "dere") w.hat += 0.2;
  return w;
};
function cek(m: Meydan, w: Record<Niyet, number>): Niyet {
  let r = nextRandom(m) * NIYETLER.reduce((t, n) => t + w[n], 0);
  for (const n of NIYETLER) { r -= w[n]; if (r <= 0 && w[n] > 0) return n; }
  return "hucum";
}
function niyetBelirle(m: Meydan) {
  const w = agirlik(m); m.niyet = cek(m, w);
  // İşaret yalan söylemez: ya tek ve kesindir ya da gerçek niyetin yanında bir ihtimal daha gösterir.
  const kesin = nextRandom(m) < [0.15, 0.4, 0.7][m.kesif];
  const oteki = cek(m, { ...w, [m.niyet]: 0 });
  m.isaret = kesin ? [m.niyet] : NIYETLER.filter(n => n === m.niyet || n === oteki);
}

/** Muharebeyi açar. `rng` oyunun kayıtlı tohumudur; bir kez çekilir, gerisi muharebenin kendi tohumundan yürür. */
export function meydanAc(w: ArmyWar, rng: { rng_state?: number }, o: { taraf: "a" | "b"; rol: Rol; tur: number; nesil: number; kesif: number; duzen?: Duzen; yoldas?: string }): Meydan {
  const m = { rng_state: Math.floor(nextRandom(rng) * 0xfffffffe) + 1 } as Meydan;
  const biz = armyStrength(w[o.taraf]), on = armyStrength(w[o.taraf === "a" ? "b" : "a"]);
  const saf = (moral: number) => yuv(kis(52 + moral * 0.42, 30, 95));
  Object.assign(m, { tur: o.tur, nesil: o.nesil, taraf: o.taraf, rol: o.rol, arazi: meydanArazi(w), kesif: kis(Math.floor(o.kesif), 0, 2),
    oran: Math.round(kis(biz / Math.max(1, biz + on), 0.1, 0.9) * 1000) / 1000, dusman: meydanDusman(w), duzen: o.duzen && DUZENLER.includes(o.duzen) ? o.duzen : "denk",
    saf: [0, 0, 0].map(() => saf(w[o.taraf].morale)), dsaf: [0, 0, 0].map(() => saf(w[o.taraf === "a" ? "b" : "a"].morale)), gunluk: [] });
  if (o.rol === "er") { m.duzen = DUZENLER[Math.floor(nextRandom(m) * DUZENLER.length)]; m.kol = Math.floor(nextRandom(m) * 3); }
  if (o.yoldas) { m.yoldas = o.yoldas; m.yoldasHal = "yanda"; if (m.kol === undefined) m.kol = Math.floor(nextRandom(m) * 3); }
  niyetBelirle(m);
  return m;
}
// Arazi ve düşman düzeni savaşın kimliğinden gelir: muharebeden önce gösterilen neyse meydandaki de odur.
function ozet(id: string): number { let h = 2166136261; for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const meydanArazi = (w: Pick<ArmyWar, "id">): Arazi => ARAZILER[(ozet(w.id) >>> 5) % ARAZILER.length];
export const meydanDusman = (w: Pick<ArmyWar, "id">): Duzen => DUZENLER[(ozet(w.id + "|d") >>> 7) % DUZENLER.length];
/** Keşfe göre görünen düşman kolları: 0 → yalnız merkez, 1 → merkez ve sol, 2 → hepsi. */
export const gorunenKollar = (kesif: number): number[] => kesif >= 2 ? [0, 1, 2] : kesif === 1 ? [0, 1] : [1];

const enCok = (v: readonly number[], saf?: readonly number[]) => [1, 0, 2].reduce((en, i) => (saf && saf[i] <= 0 ? -1 : v[i]) > (saf && saf[en] <= 0 ? -1 : v[en]) ? i : en, 1);
const kanatSec = (v: readonly number[], saf: readonly number[], az: boolean) => { const a = saf[0] <= 0 ? null : v[0], b = saf[2] <= 0 ? null : v[2]; if (a === null) return b === null ? 1 : 2; if (b === null) return 0; return (az ? a <= b : a >= b) ? 0 : 2; };
/** Düşmanın bu safhada yükleneceği kol (bizim taraftan bakışla). */
export function yukKolu(m: Meydan, niyet: Niyet = m.niyet): number {
  const biz = PAY[m.duzen], on = PAY[m.dusman];
  if (niyet === "kanat") return kanatSec(biz, m.saf, true);
  if (niyet === "ok") return enCok(biz, m.saf);
  if (niyet === "hucum") return m.saf[enCok(on, m.dsaf)] > 0 ? enCok(on, m.dsaf) : enCok(biz, m.saf);
  return m.saf[1] > 0 ? 1 : enCok(biz, m.saf);
}
/** Emrimizin çalışacağı düşman kolu. */
export function hedefKolu(m: Meydan, emir: Emir): number {
  const biz = PAY[m.duzen], on = PAY[m.dusman];
  if (emir === "kanat") return kanatSec(on, m.dsaf, true);
  if (emir === "ok") return enCok(on, m.dsaf);
  if (emir === "hucum") return m.dsaf[enCok(biz, m.saf)] > 0 ? enCok(biz, m.saf) : enCok(on, m.dsaf);
  const k = yukKolu(m); return m.dsaf[k] > 0 ? k : enCok(on, m.dsaf);
}
/** Emir verilebilir mi? Verilemiyorsa sebebin anahtarı döner. */
export function emirKilit(m: Meydan, emir: Emir, ikmal: number): "kullanildi" | "ikmal" | "moral" | "kanat" | null {
  if ((emir === "ricat" || emir === "yedek") && m.gunluk.some(x => x.emir === emir)) return "kullanildi";
  if (emir === "ok" && ikmal < 10) return "ikmal";
  if (emir === "ricat" && ortSaf(m.saf, m.duzen) < 35) return "moral"; // dağılmak üzere olan ordu geri çekilirken gerçekten bozulur
  if (emir === "kanat" && m.saf[0] <= 0 && m.saf[2] <= 0) return "kanat";
  return null;
}
export const yinelendi = (m: Meydan, emir: Emir) => m.gunluk.at(-1)?.emir === emir;
export function ortSaf(saf: readonly number[], d: Duzen): number { const p = PAY[d]; return (saf[0] * p[0] + saf[1] * p[1] + saf[2] * p[2]) / (p[0] + p[1] + p[2]); }
function ricatSans(m: Meydan, niyet: Niyet, ek: number) {
  return kis(RICAT_SANS[niyet] + (ortSaf(m.saf, m.duzen) - 65) / 220 + (m.duzen === "hilal" ? 0.1 : 0) + (m.arazi === "ova" ? 0.07 : m.arazi === "orman" ? 0 : -0.06) + ek, 0.05, 0.86);
}
/** Düğmede yazan tutma ihtimali: yalnız oyuncunun gördüğü işaretlerden hesaplanır, gizli niyeti ele vermez. */
export function ricatOrani(m: Meydan, ek = 0): number {
  const w = agirlik(m), t = m.isaret.reduce((s, n) => s + Math.max(0.01, w[n]), 0);
  return m.isaret.reduce((s, n) => s + ricatSans(m, n, ek) * Math.max(0.01, w[n]) / t, 0);
}

function carpanlar(m: Meydan, emir: Emir, niyet: Niyet, ikmal: number, hedef: number, yuk: number) {
  const biz = PAY[m.duzen], on = PAY[m.dusman], guc = 2 * m.oran, tekrar = yinelendi(m, emir);
  const vuran = emir === "kanat" ? Math.max(biz[0], biz[2]) : emir === "hucum" ? biz[hedef] : emir === "yedek" ? biz[3] + 14 : 27;
  let ver = 0.82 * Math.pow(guc, 1.3) * Math.pow(vuran / Math.max(12, on[hedef]), emir === "ok" || emir === "hat" ? 0.12 : 0.3) * (ARAZI_ETKI[m.arazi][emir] ?? 1);
  let al = 1.2 * Math.pow(2 - guc, 1.3) * Math.pow(Math.max(12, on[yuk]) / biz[yuk], niyet === "ok" ? -0.15 : 0.22) * (niyet === "ok" || niyet === "hucum" ? ARAZI_ETKI[m.arazi][niyet] ?? 1 : 1);
  const uygun = duzenUygun(m.duzen, m.dusman, m.arazi); ver *= DUZEN_AYAR[m.duzen] + 0.07 * uygun; al *= 1 - 0.05 * uygun;
  if (tekrar) { ver *= 0.68; al *= 1.12; }
  if (ikmal < 25) ver *= 0.8;
  ver *= 0.7 + 0.3 * ortSaf(m.saf, m.duzen) / 70; al *= 0.7 + 0.3 * ortSaf(m.dsaf, m.dusman) / 70;
  return { ver, al };
}
/** Bir safhanın beklenen kazancı (verilen − alınan düzen). Subayların kendi başına kararı ve denge ölçümü bunu kullanır. */
export function beklenen(m: Meydan, emir: Emir, ikmal: number, ek = 0): number {
  const w = agirlik(m), t = m.isaret.reduce((s, n) => s + Math.max(0.01, w[n]), 0);
  return m.isaret.reduce((s, niyet) => {
    const hedef = hedefKolu({ ...m, niyet }, emir), yuk = yukKolu(m, niyet), c = carpanlar(m, emir, niyet, ikmal, hedef, yuk);
    let [v, a] = emir === "ricat" ? [0, 0] : TABLO[emir][niyet];
    if (emir === "ricat") { const p = ricatSans(m, niyet, ek), kotu = niyet === "hucum" || niyet === "kanat" || niyet === "ok" ? RICAT_BOZGUN : RICAT_DURAK; v = p * RICAT_TUTAR[0] + (1 - p) * kotu[0]; a = p * RICAT_TUTAR[1] + (1 - p) * kotu[1]; }
    let deger = (v * c.ver - a * c.al) * TABAN;
    if (v * c.ver * TABAN >= m.dsaf[hedef]) deger += 9; // kol kırılıyor
    if (a * c.al * TABAN >= m.saf[yuk]) deger -= 9;
    if (emir === "yedek") deger += m.saf[enAz(m.saf)] < 45 ? 8 : 2; // yorgun kolu toparlar; erken sürülürse boşa gider
    return s + deger * Math.max(0.01, w[niyet]) / t;
  }, 0);
}
const enAz = (saf: readonly number[]) => [0, 1, 2].reduce((en, i) => saf[i] > 0 && (saf[en] <= 0 || saf[i] < saf[en]) ? i : en, 0);
export function enIyiEmir(m: Meydan, ikmal: number, ek = 0): Emir {
  return EMIRLER.filter(e => !emirKilit(m, e, ikmal)).reduce((en, e) => beklenen(m, e, ikmal, ek) > beklenen(m, en, ikmal, ek) ? e : en, "hat" as Emir);
}
/** Er muharebesinde ve yarım kalan günde emri subaylar verir: çoğu kez işareti doğru okurlar, bazen şaşırırlar. */
export function subayEmri(m: Meydan, ikmal: number): Emir {
  const r = nextRandom(m), acik = EMIRLER.filter(e => !emirKilit(m, e, ikmal)), i = Math.floor(nextRandom(m) * acik.length);
  return r < 0.32 ? enIyiEmir(m, ikmal) : acik[i];
}

/** Bir safhayı çözer ve muharebeyi ilerletir. `er`: sıradan askerin mangasının sınırlı katkısı. */
export function safhaCoz(m: Meydan, ordu: { supplies: number }, emir: Emir, ek = 0, er?: Safha["er"]): Safha {
  const niyet = m.niyet, hedef = hedefKolu(m, emir), yuk = yukKolu(m), c = carpanlar(m, emir, niyet, ordu.supplies, hedef, yuk);
  const zar = nextRandom(m), za = 0.8 + nextRandom(m) * 0.4, zv = 0.8 + nextRandom(m) * 0.4; // sıra sabittir: her emir aynı sayıda zar tüketir
  let tuttu: boolean | undefined, v: number, a: number;
  if (emir === "ricat") {
    const kovalar = niyet === "hucum" || niyet === "kanat" || niyet === "ok";
    tuttu = zar < ricatSans(m, niyet, ek);
    [v, a] = tuttu ? RICAT_TUTAR : kovalar ? RICAT_BOZGUN : RICAT_DURAK;
  } else [v, a] = TABLO[emir][niyet];
  // Tek manga bütün hattı taşımaz: katkısı kendi kolunda en çok 1,4 düzen puanıdır.
  const manga = er ? er.hamle === "advance" ? { ver: niyet === "hucum" ? 0.4 : 1.4, al: 0 } : er.hamle === "hold" ? { ver: 0, al: niyet === "hucum" ? 1.4 : 0.8 } : { ver: 0, al: 0.7 } : { ver: 0, al: 0 };
  const ver: Uc = [0, 0, 0], al: Uc = [0, 0, 0];
  for (const i of [0, 1, 2]) {
    const ciftKol = emir === "ricat" && tuttu ? 0.55 : emir === "ok" ? 0.4 : SICRA; // kapanan hilal bütün hattı sarar
    ver[i] = yuv(Math.min(m.dsaf[i], Math.max(0, v * c.ver * TABAN * zv * (i === hedef ? 1 : ciftKol) + (i === (m.kol ?? 1) ? manga.ver : 0))));
    al[i] = yuv(Math.min(m.saf[i], Math.max(0, a * c.al * TABAN * za * (i === yuk ? 1 : SICRA) - (i === (m.kol ?? 1) ? manga.al : 0))));
  }
  const kirB: number[] = [], kirD: number[] = [];
  for (const i of [0, 1, 2]) {
    if (m.dsaf[i] > 0) { m.dsaf[i] = yuv(m.dsaf[i] - ver[i]); if (m.dsaf[i] <= 4) { m.dsaf[i] = 0; kirD.push(i); } }
    if (m.saf[i] > 0) { m.saf[i] = yuv(m.saf[i] - al[i]); if (m.saf[i] <= 4) { m.saf[i] = 0; kirB.push(i); } }
  }
  // Kırılan kol yanındakini de sarsar; yedek, en yorgun kolu ayağa kaldırır.
  for (const i of [0, 1, 2]) { if (m.dsaf[i] > 0) m.dsaf[i] = yuv(Math.max(5, m.dsaf[i] - 7 * kirD.length)); if (m.saf[i] > 0) m.saf[i] = yuv(Math.max(5, m.saf[i] - 7 * kirB.length)); }
  if (emir === "yedek") { const i = enAz(m.saf); if (m.saf[i] > 0) m.saf[i] = yuv(Math.min(95, m.saf[i] + (m.saf[i] < 45 ? 14 : 6) * (m.duzen === "yedekli" ? 1.35 : 1))); }
  if (emir === "ok") ordu.supplies = Math.max(0, ordu.supplies - 6);
  const top = (x: Uc) => x[0] + x[1] + x[2], fark = top(ver) - top(al);
  const s: Safha = { emir, niyet, kol: yuk, hedef, ver, al, sonuc: tuttu !== undefined ? tuttu ? "ustun" : a > 1 ? "zayif" : "denk" : fark > 7 ? "ustun" : fark < -7 ? "zayif" : "denk",
    ...(tuttu !== undefined ? { tuttu } : {}), ...(kirB.length ? { kirB } : {}), ...(kirD.length ? { kirD } : {}), ...(er ? { er } : {}) };
  m.gunluk.push(s);
  if (m.yoldas && m.yoldasHal === "yanda" && (kirB.includes(m.kol ?? 1) || m.rol === "er" && m.gunluk.length === 1)) m.yoldasHal = m.rol === "er" ? "dustu" : "yarali";
  const bitti = m.saf.filter(x => x <= 0).length >= 2 || m.dsaf.filter(x => x <= 0).length >= 2 || m.gunluk.length >= safhaSayisi(m);
  if (bitti) gunSonu(m); else niyetBelirle(m);
  return s;
}
function gunSonu(m: Meydan) {
  const b = ortSaf(m.saf, m.duzen), d = ortSaf(m.dsaf, m.dusman), bk = m.saf.filter(x => x <= 0).length, dk = m.dsaf.filter(x => x <= 0).length;
  const galip = dk >= 2 && bk < 2 ? "biz" : bk >= 2 && dk < 2 ? "dusman" : Math.abs(b - d) < 6 ? "yok" : b > d ? "biz" : "dusman";
  const top = (al: "ver" | "al") => m.gunluk.reduce((t, s) => t + s[al][0] + s[al][1] + s[al][2], 0);
  // Yitirilen düzenin küçük bir payı can kaybıdır; bozguna uğrayan kaçarken de verir.
  const pay = (x: number, bozuldu: boolean) => Math.round(kis(x * 0.00095 + (bozuldu ? 0.07 : 0), 0.01, 0.4) * 1000) / 1000;
  if (m.yoldasHal === "dustu") m.yoldasHal = "yarali";
  m.son = { galip, bozgun: bk >= 2 || dk >= 2, kayip: pay(top("al"), bk >= 2), dkayip: pay(top("ver"), dk >= 2) };
}

/** Gün sonu iki orduya bir kez işler: kayıp, yaralı, moral, ikmal. */
export function meydanUygula(w: ArmyWar): { kayip: number; dkayip: number; yarali: number } {
  const m = w.meydan!, son = m.son!, biz = w[m.taraf], on = w[m.taraf === "a" ? "b" : "a"];
  const isle = (o: ArmyWar["a"], pay: number, moral: number) => {
    const n = Math.min(o.troops, Math.round(o.troops * pay));
    o.troops -= n; o.wounded = (o.wounded || 0) + Math.round(n * 0.6);
    o.morale = kis(o.morale + moral); o.supplies = kis(o.supplies - 10);
    return n;
  };
  const kayip = isle(biz, son.kayip, son.galip === "biz" ? 12 : son.galip === "dusman" ? -18 : -5);
  const dkayip = isle(on, son.dkayip, son.galip === "dusman" ? 12 : son.galip === "biz" ? -18 : -5);
  return { kayip, dkayip, yarali: Math.round(kayip * 0.6) };
}
/** Ay dönerken yarım kalmış gün subayların emriyle kapanır; kapatmak yenilgiden kaçış değildir. */
export function meydanTamamla(w: ArmyWar): boolean {
  const m = w.meydan; if (!m || m.son) return false;
  while (!m.son) safhaCoz(m, w[m.taraf], subayEmri(m, w[m.taraf].supplies));
  meydanUygula(w);
  return true;
}
/** Vâris geçişi: atanın günü kapanır. Sonucu belli olan muharebe savaşı bağlamayı sürdürür, yarım kalan yeniden açılmaz. */
export function meydanMiras(w: ArmyWar, tur: number): ArmyWar["meydan"] {
  const m = w.meydan; if (!m) return undefined;
  return { ...m, tur: m.tur - tur, yoldas: undefined, yoldasHal: undefined, son: m.son ?? { galip: "yok", bozgun: false, kayip: 0, dkayip: 0 } };
}

// ── Erin payı: mevcut cephe hamleleri (safı koru / ilerle / yaralı taşı) ve onların yara ölçüsü ──
const ER_NIYET: Record<Niyet, EnemyOrder> = { hucum: "charge", ok: "arrows", hat: "press", kanat: "press", ricat: "press" };
export function erYara(niyet: Niyet, hamle: FrontMove, koruma: number, beceri: number): [number, number] {
  const n = ER_NIYET[niyet], taban = hamle === "hold" ? n === "arrows" ? 5 : 8 : hamle === "advance" ? n === "charge" ? 15 : 10 : n === "arrows" ? 6 : 9;
  const x = taban - kis(koruma, 0, 10) * 0.5 - kis(beceri, 0, 10) * 0.2;
  return [Math.max(2, Math.round(x)), Math.max(2, Math.round(x + 3))];
}
export function erYaraAraligi(m: Meydan, hamle: FrontMove, koruma: number, beceri: number): [number, number] {
  const r = m.isaret.map(n => erYara(n, hamle, koruma, beceri)); return [Math.min(...r.map(x => x[0])), Math.max(...r.map(x => x[1]))];
}
export function erSafha(m: Meydan, ordu: ArmyWar["a"], hamle: FrontMove, koruma: number, beceri: number): Safha {
  const [lo, hi] = erYara(m.niyet, hamle, koruma, beceri), yara = lo + Math.floor(nextRandom(m) * (hi - lo + 1));
  const kurtar = hamle === "rescue" ? 2 + Math.floor(nextRandom(m) * 3) : 0;
  if (hamle === "rescue" && m.yoldasHal === "dustu") m.yoldasHal = "kurtuldu";
  return safhaCoz(m, ordu, subayEmri(m, ordu.supplies), 0, { hamle, yara, kurtar });
}

const sayi = (x: unknown, lo: number, hi: number): x is number => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
const uc = (x: unknown): x is Uc => Array.isArray(x) && x.length === 3 && x.every(n => sayi(n, 0, 100));
/** Bozuk kayıt muharebeyi düşürür, savaşı düşürmez. */
export function repairMeydan(raw: unknown, turn: number): Meydan | undefined {
  const m = raw as Meydan;
  if (!m || typeof m !== "object" || !sayi(m.tur, -1e6, turn) || !sayi(m.nesil, 0, 1e6) || !["a", "b"].includes(m.taraf) || !["er", "komutan"].includes(m.rol) || !sayi(m.rng_state, 1, 0xffffffff) ||
      !ARAZILER.includes(m.arazi) || !sayi(m.kesif, 0, 2) || !sayi(m.oran, 0.1, 0.9) || !DUZENLER.includes(m.duzen) || !DUZENLER.includes(m.dusman) || !uc(m.saf) || !uc(m.dsaf) || !NIYETLER.includes(m.niyet) ||
      !Array.isArray(m.isaret) || !m.isaret.includes(m.niyet) || !m.isaret.every(n => NIYETLER.includes(n)) || !Array.isArray(m.gunluk) || m.gunluk.length > 4 ||
      !m.gunluk.every(s => s && EMIRLER.includes(s.emir) && NIYETLER.includes(s.niyet) && uc(s.ver) && uc(s.al) && sayi(s.kol, 0, 2) && sayi(s.hedef, 0, 2))) return undefined;
  if (m.kol !== undefined && !sayi(m.kol, 0, 2)) delete m.kol;
  if (m.yoldas !== undefined && typeof m.yoldas !== "string") { delete m.yoldas; delete m.yoldasHal; }
  if (m.son && (!["biz", "dusman", "yok"].includes(m.son.galip) || !sayi(m.son.kayip, 0, 1) || !sayi(m.son.dkayip, 0, 1))) return undefined;
  return m;
}
