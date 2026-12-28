// Canlı meydan: konumunu, yönünü, erini, moralini taşıyan birliklerin sabit adımlı muharebesi.
// Saf ve belirlenimci: aynı kuruluş + aynı emir günlüğü = aynı muharebe. Trigonometri yok (motorlar arası fark), yalnız + − × ÷ √.
import { nextRandom } from "./random";

export type Tur = "mizrak" | "azap" | "okcu" | "atliokcu" | "agiratli" | "sancak";
export type Huy = "temkinli" | "atak" | "kurnaz";
export type Yer = "ova" | "tepe" | "dere" | "orman";
export type Yan = 0 | 1;
/** git: yürü · saldir: birliğe yüklen (h yoksa önüne çıkana) · tut: safı kur · atis: yerinde ok · cekil: yüzü düşmana dönük geri çekil · serbest: subaya bırak · manga: erin kendi hamlesi (h: 0 safını tut, 1 ileri atıl, 2 yoldaşını taşı) */
export type EmirTur = "git" | "saldir" | "tut" | "atis" | "cekil" | "serbest" | "manga";
export interface Komut { t: number; b: number[]; e: EmirTur; x?: number; y?: number; h?: number }
export type Rolu = "hat" | "ok" | "kanat" | "akinci" | "yedek" | "sancak";
export type Hal = "bekle" | "yuru" | "kos" | "vurus" | "atis" | "kac" | "kirik";

export interface Birlik {
  i: number; yan: Yan; tur: Tur; rolu: Rolu;
  er: number; er0: number; moral: number; yorgun: number; duzen: number; ok: number;
  x: number; y: number; fx: number; fy: number; // yer ve bakış
  hal: Hal; emir: EmirTur; hx: number; hy: number; hedef: number; // -1: hedef yok
  oyuncu: boolean; // emri oyuncudan alır
  subay: boolean; // oyuncunun birliği ama şimdilik subayına bırakılmış; ilk emirde oyuncuya döner
  sx: number; // saftaki yanal yeri
  temas: number; // şu an göğüs göğüse olduğu düşman sayısı
  av: boolean; // hedefi düşünce en yakına geçer (Hücum düğmesi)
  carp: number; // hücum hızının sürdüğü adım
  carpT: number; // son hücum darbesinin adımı
  durdu: number; // kaç adımdır yerinde (mızrak duvarı bunun üstüne kurulur)
  hiz: number; kac: number; topla: number; // anlık hız · kaçış adımı · toparlanma hakkı
  nitel: number; // o günkü formu, 0,86–1,14: aynı ordu her gün aynı dövüşmez
  vurdu: number; // düşürdüğü düşman (günün en iyi birliği)
  gorunur: boolean; // karşı tarafın gözünde
}
interface Plan { huy: Huy; faz: "bekle" | "ilerle"; hatY: number; yedek: boolean; taraf: 1 | -1; bozuk: number }
export type Olay =
  | { k: "ok"; b: number; h: number; n: number } | { k: "carp"; b: number; h: number; g: number } | { k: "kac" | "topla" | "kirik"; b: number }
  | { k: "boru"; yan: Yan; e: "ilerle" | "yedek" | "cekil" };
export interface Sonuc {
  galip: "biz" | "dusman" | "yok"; sebep: "bozgun" | "boru" | "gece"; kayip: number; dkayip: number; enIyi: number; sancak: [boolean, boolean];
  /** Beyin emirleri: yerine gelen, toplam; emri dinlemeyip iş gören sipahi inisiyatif almıştır. */
  bey?: [number, number]; inisiyatif?: boolean; bolukKirik?: boolean;
  /** Erin günü: doğru anda yaptığı, çağrılan, taşıdığı yoldaş, yarası (0–60). */
  manga?: [number, number, number, number];
}
/** Beyin sipahiye ya da kol komutanına emri. kanat: saf çarpışana dek yanını tut · vur: h birliğine yüklen. durum: 0 sürüyor · 1 yerine geldi · 2 gelmedi */
export interface BeyEmri { tur: "kanat" | "vur"; h: number; t0: number; ic: number; durum: 0 | 1 | 2 }
/** Erin mangası. cagri: borunun o an istediği hamle (−1 yok). */
export interface Manga { b: number; cagri: number; cagriT: number; son: number; hamle: number; uyum: number; toplam: number; kurtar: number; yara: number; erSon: number }
export interface Kurulus {
  tohum: number; yer: Yer; er: [number, number]; moral: [number, number]; ikmal: [number, number]; huy: [Huy, Huy];
  kesif: number; saldiran: Yan; oyuncu: "ordu" | "kol" | "birlik" | "manga" | "yok";
}
export interface Sim { k: Kurulus; t: number; rng_state: number; b: Birlik[]; plan: [Plan, Plan]; olay: Olay[]; olcek: [number, number]; ben: number; bey: BeyEmri[]; manga?: Manga; son?: Sonuc }

export const ADIM = 10; // saniyede benzetim adımı
/** Hattın başlangıçtaki yeri: ilk çarpışma 15–20. saniyede olsun diye ordular ok menzilinin az dışında kurulur. */
export const HAT_Y = 17;
export const GECE = 240 * ADIM; // gün batımı: hava kararınca iki ordu da çekilir
export const YARI_EN = 36, YARI_BOY = 42;
export const TURLER: Tur[] = ["mizrak", "azap", "okcu", "atliokcu", "agiratli", "sancak"];
export const HUYLAR: Huy[] = ["temkinli", "atak", "kurnaz"];

interface Nitelik { hiz: number; kos: number; vur: number; dur: number; moral: number; en: number; boy: number; menzil: number; at: boolean }
export const NITELIK: Record<Tur, Nitelik> = {
  mizrak:   { hiz: 1.9, kos: 2.5, vur: 0.95, dur: 1.4,  moral: 4,  en: 4.6, boy: 1.9, menzil: 0,  at: false },
  azap:     { hiz: 2.0, kos: 3.1, vur: 1.12, dur: 0.95, moral: -2, en: 4.6, boy: 1.9, menzil: 0,  at: false },
  okcu:     { hiz: 1.9, kos: 2.8, vur: 0.5,  dur: 0.62, moral: -4, en: 4.6, boy: 1.6, menzil: 21, at: false },
  atliokcu: { hiz: 3.9, kos: 5.6, vur: 0.8,  dur: 0.8,  moral: 0,  en: 4.4, boy: 2.6, menzil: 14, at: true },
  agiratli: { hiz: 3.4, kos: 6.2, vur: 1.5, dur: 1.2,  moral: 7,  en: 4.4, boy: 2.6, menzil: 0,  at: true },
  sancak:   { hiz: 3.0, kos: 4.8, vur: 1.5,  dur: 1.35, moral: 16, en: 3.0, boy: 2.0, menzil: 0,  at: true },
};

const kis = (n: number, lo: number, hi: number) => n < lo ? lo : n > hi ? hi : n;
const uz = (x: number, y: number) => Math.sqrt(x * x + y * y);
export const kaciyor = (b: Birlik) => b.hal === "kac" || b.hal === "kirik";
export const sagMi = (b: Birlik) => !kaciyor(b) && b.er > 0;

// ── Arazi ── (çizilen zeminle aynı yerler)
const DERE: readonly (readonly [number, number])[] = [[-38, -3.3], [-11.4, -3.8], [0, 1.1], [11.4, 6], [22.8, 3.3], [38, 1.1]];
export function dereY(x: number): number { let i = 0; while (i < DERE.length - 2 && x > DERE[i + 1][0]) i++; const [a, b] = [DERE[i], DERE[i + 1]]; return a[1] + (b[1] - a[1]) * kis((x - a[0]) / (b[0] - a[0]), 0, 1); }
export const sudaMi = (k: Kurulus, x: number, y: number) => k.yer === "dere" && Math.abs(y - dereY(x)) < 3.2;
export const ormanMi = (k: Kurulus, x: number) => k.yer === "orman" && Math.abs(x) > 25;
/** Sırt: ortadaki yükselti, 0–1. */
export const yukselti = (k: Kurulus, y: number) => k.yer === "tepe" ? kis(1 - Math.abs(y) / 9, 0, 1) : 0;

// ── Kuruluş ──
/** Ordunun birliklere bölünüşü; kalabalık ordu hem daha çok birlik hem daha dolu saf çıkarır. */
export function orduKur(er: number, oteki: number): { tur: Tur; rolu: Rolu; pay: number }[] {
  const oran = er / Math.max(1, er + oteki), n = Math.round(kis(8 + (oran - 0.5) * 7, 6, 9));
  const l: { tur: Tur; rolu: Rolu; pay: number }[] = [
    { tur: "sancak", rolu: "sancak", pay: 5 }, { tur: "mizrak", rolu: "hat", pay: 17 }, { tur: "azap", rolu: "hat", pay: 17 }, { tur: "agiratli", rolu: "kanat", pay: 10 },
    { tur: "okcu", rolu: "ok", pay: 13 }, { tur: "atliokcu", rolu: "akinci", pay: 9 }, { tur: "mizrak", rolu: "hat", pay: 17 }, { tur: "azap", rolu: "yedek", pay: 15 }, { tur: "agiratli", rolu: "yedek", pay: 9 },
  ];
  return l.slice(0, n);
}
export function simKur(k: Kurulus): Sim {
  // Meydan dardır: kalabalık ordunun hepsi aynı anda saf tutamaz. Sayı üstünlüğü sıkışarak işler; ekrandaki asker sayısı `olcek` ile gerçektir.
  const pay = Math.sqrt(k.er[0] / Math.max(1, k.er[1])), oran = kis(pay * (0.55 + 0.45 / pay), 0.6, 1.7), kok = Math.sqrt(oran), icEr = [900 * kok, 900 / kok];
  const s: Sim = { k, olcek: [k.er[0] / icEr[0], k.er[1] / icEr[1]], t: 0, rng_state: (k.tohum >>> 0) || 1, b: [], plan: [] as unknown as Sim["plan"], olay: [], ben: -1, bey: [] };
  for (const yan of [0, 1] as Yan[]) {
    const l = orduKur(k.er[yan], k.er[1 - yan]), top = l.reduce((t, x) => t + x.pay, 0), S = yan ? -1 : 1, taraf: 1 | -1 = nextRandom(s) < 0.5 ? 1 : -1;
    const hat = l.filter(x => x.rolu === "hat"), say: Partial<Record<Rolu, number>> = {};
    s.plan[yan] = { huy: k.huy[yan], faz: "bekle", hatY: -HAT_Y * S, yedek: false, taraf, bozuk: 0 };
    for (const x of l) {
      const j = say[x.rolu] = (say[x.rolu] ?? -1) + 1, n = NITELIK[x.tur];
      // hatta mızrak ortada, azap yanında; atlı kanatlarda, okçu hattın ardında
      const sx = x.rolu === "hat" ? (j - (hat.length - 1) / 2) * 10.6 : x.rolu === "kanat" ? taraf * 23 : x.rolu === "akinci" ? -taraf * 23 : x.rolu === "ok" ? 0 : x.rolu === "yedek" ? (j ? -taraf : taraf) * 9 : 0;
      const ger = x.rolu === "ok" ? 6 : x.rolu === "yedek" ? 11.5 : x.rolu === "sancak" ? 12.5 : x.rolu === "kanat" || x.rolu === "akinci" ? 1 : 0;
      // Sipahinin bölüğü ordunun küçük bir parçasıdır: iyi yönetmek işe yarar, tek başına günü kazandırmaz (iki tarafta aynı küçülme)
      const kucuk = k.oyuncu === "birlik" && x.rolu === "kanat" ? 0.6 : 1;
      const er = Math.max(6, Math.round(icEr[yan] * kucuk * x.pay / top * (0.96 + nextRandom(s) * 0.08)));
      s.b.push({ i: s.b.length, yan, tur: x.tur, rolu: x.rolu, er, er0: er, moral: kis(34 + k.moral[yan] * 0.5 + n.moral + (k.huy[yan] === "atak" ? 6 : 0), 15, 96), yorgun: k.ikmal[yan] < 25 ? 22 : 0, duzen: 100, ok: n.menzil ? Math.round(8 + k.ikmal[yan] * 0.14) : 0,
        x: sx, y: S * (-HAT_Y - ger), fx: 0, fy: S, hal: "bekle", emir: "serbest", hx: sx, hy: S * (-HAT_Y - ger), hedef: -1, oyuncu: false, subay: false, sx, temas: 0, av: false, carp: 0, carpT: -99, durdu: 30, hiz: 0, kac: 0, topla: 2, nitel: 0.86 + nextRandom(s) * 0.28, vurdu: 0, gorunur: false });
    }
  }
  if (k.oyuncu === "ordu") for (const b of s.b) if (b.yan === 0) { b.oyuncu = true; b.emir = "tut"; }
  gorus(s);
  return s;
}
/** Komuta rütbe kadardır: er → hiçbir birlik (yalnız mangası) · sipahi → kendi atlı bölüğü · kol komutanı → bir kanadın 2–3 birliği · hükümdar → ordu. */
export function komutaBirlikleri(s: Sim): number[] {
  const biz = s.b.filter(b => b.yan === 0), kendi = biz.find(b => b.rolu === "kanat") || biz.find(b => NITELIK[b.tur].at)!, q = Math.sign(kendi.sx) || 1;
  if (s.k.oyuncu === "ordu") return biz.map(b => b.i);
  if (s.k.oyuncu === "birlik") return [kendi.i];
  if (s.k.oyuncu !== "kol") return [];
  const hat = biz.filter(b => b.rolu === "hat").sort((a, b) => b.sx * q - a.sx * q)[0], yed = biz.find(b => b.rolu === "yedek" && b.sx * q > 0) || biz.find(b => b.rolu === "ok");
  return [kendi, hat, yed].filter((b): b is Birlik => !!b).map(b => b.i);
}
/** Oyuncunun birlikleri kuruluştan sonra bağlanır; ilk emre kadar kethüdaları yönetir. */
export function komutaVer(s: Sim, birlikler: number[], kethuda = false) {
  for (const b of s.b) if (b.yan === 0) { b.oyuncu = birlikler.includes(b.i); b.subay = b.oyuncu && kethuda; if (b.oyuncu && b.emir === "serbest") b.emir = "tut"; }
  const biz = s.b.filter(b => b.yan === 0);
  if (s.k.oyuncu === "ordu") s.ben = biz.find(b => b.tur === "sancak")!.i; else if (birlikler.length) s.ben = birlikler[0];
  if (s.k.oyuncu === "manga") { const m = biz.find(b => b.tur === "mizrak")!; s.ben = m.i; s.manga = { b: m.i, cagri: -1, cagriT: 0, son: -99, hamle: -1, uyum: 0, toplam: 0, kurtar: 0, yara: 0, erSon: m.er }; }
}

// ── Görüş ── keşif ne kadarsa o kadar; ormandaki birlik ancak yakından seçilir. İki taraf da aynı kuralla görür.
function gorus(s: Sim) {
  for (const b of s.b) {
    const er = b.yan === 1 ? [26, 36, 200][s.k.kesif] ?? 26 : 36, saklı = ormanMi(s.k, b.x) && b.temas === 0;
    b.gorunur = false;
    for (const g of s.b) if (g.yan !== b.yan && sagMi(g)) { const m = saklı ? 10 : er * (1 + 0.25 * yukselti(s.k, g.y)); const dx = g.x - b.x, dy = g.y - b.y; if (dx * dx + dy * dy < m * m) { b.gorunur = true; break; } }
  }
}

// ── Geometri ──
/** Birliğin verilen yöne doğru uzanımı: saf geniş, derinliği az. */
function uzanim(b: Birlik, nx: number, ny: number): number { const n = NITELIK[b.tur], o = nx * b.fx + ny * b.fy, y = nx * b.fy - ny * b.fx, k = 0.75 + 0.25 * b.er / b.er0; return uz(n.en * k * y, n.boy * o); }
const aralik = (a: Birlik, b: Birlik) => { const dx = b.x - a.x, dy = b.y - a.y, d = uz(dx, dy) || 0.01; return d - uzanim(a, dx / d, dy / d) - uzanim(b, dx / d, dy / d); };
/** Saldırı savunanın neresine geliyor: 1 ön · −1 arka. */
export function vurusYonu(savunan: Birlik, vuran: Birlik): number { const dx = vuran.x - savunan.x, dy = vuran.y - savunan.y, d = uz(dx, dy) || 0.01; return (dx * savunan.fx + dy * savunan.fy) / d; }

// ── Emir ──
export function emirVer(s: Sim, k: Komut) {
  if (k.e === "manga") { mangaHamle(s, k.h ?? 0); return; }
  for (const i of k.b) {
    const b = s.b[i]; if (!b || b.yan !== 0 || !b.oyuncu || !sagMi(b)) continue;
    b.subay = k.e === "serbest"; if (!b.subay) uygula(s, b, k.e, k.x, k.y, k.h);
  }
}
function uygula(s: Sim, b: Birlik, e: EmirTur, x?: number, y?: number, h?: number) {
  const S = b.yan ? -1 : 1;
  b.av = e === "saldir" && h === undefined;
  if (b.av) { const y = yakin(s, b, q => q.yan !== b.yan && sagMi(q) && q.gorunur); if (!y) { b.emir = "git"; b.hedef = -1; b.hx = b.x; b.hy = kis(b.y + S * 14, -YARI_BOY + 3, YARI_BOY - 3); return; } h = y.i; }
  if (e === "saldir") { const d = h !== undefined ? s.b[h] : undefined; if (!d || d.yan === b.yan || d.hal === "kirik") return; b.emir = "saldir"; b.hedef = h!; return; }
  if (b.emir === e && e !== "git" && e !== "cekil") return;
  b.emir = e; b.hedef = e === "atis" && h !== undefined && s.b[h]?.yan !== b.yan ? h : -1;
  if (e === "git" && x !== undefined && y !== undefined) { b.hx = kis(x, -YARI_EN + 3, YARI_EN - 3); b.hy = kis(y, -YARI_BOY + 3, YARI_BOY - 3); }
  else if (e === "cekil") { b.hx = kis(x ?? b.x, -YARI_EN + 3, YARI_EN - 3); b.hy = kis(y ?? b.y - S * 15, -YARI_BOY + 3, YARI_BOY - 3); }
  else { b.hx = b.x; b.hy = b.y; }
}

// ── Subay aklı ── iki taraf için aynı; yalnız gördüğüne göre karar verir.
const AYAR: Record<Huy, { bekle: number; atliCik: number; yedekMoral: number; yedekSure: number; kovala: number; durak: number }> = {
  temkinli: { bekle: 16, atliCik: 1, yedekMoral: 44, yedekSure: 260, kovala: 5, durak: 1 },
  atak:     { bekle: 1,  atliCik: 0, yedekMoral: 32, yedekSure: 90,  kovala: 22, durak: 0 },
  kurnaz:   { bekle: 8, atliCik: 2, yedekMoral: 38, yedekSure: 170, kovala: 9, durak: 0 },
};
const yakin = (s: Sim, b: Birlik, f: (e: Birlik) => boolean): Birlik | null => { let en: Birlik | null = null, m = 1e9; for (const e of s.b) if (f(e)) { const d = (e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y); if (d < m) { m = d; en = e; } } return en; };
const arasi = (a: Birlik, b: Birlik) => uz(a.x - b.x, a.y - b.y);

function subaylar(s: Sim, yan: Yan) {
  const S = yan ? -1 : 1, p = s.plan[yan], a = AYAR[p.huy], ben = s.b.filter(b => b.yan === yan && sagMi(b)), on = s.b.filter(b => b.yan !== yan && sagMi(b) && b.gorunur);
  if (!ben.length) return;
  const hat = ben.filter(b => b.rolu === "hat" || b.rolu === "yedek" && p.yedek && !NITELIK[b.tur].at), temasta = ben.filter(b => b.temas > 0).length, saniye = s.t / ADIM;
  const enYakin = on.length ? Math.min(...ben.map(b => Math.min(...on.map(e => arasi(b, e))))) : 99;
  // Hat ne zaman yürür: huya, saldıran olmaya ve gün ışığına göre
  if (p.faz === "bekle") {
    const sabir = a.bekle * (s.k.saldiran === yan ? 0.55 : 1.25), okBitti = ben.every(b => NITELIK[b.tur].menzil === 0 || b.ok <= 2);
    if (saniye > sabir || okBitti && saniye > 20 || temasta >= 2 && p.huy !== "temkinli" || on.some(e => e.duzen < 55 && Math.abs(e.y - p.hatY) < 16)) { p.faz = "ilerle"; s.olay.push({ k: "boru", yan, e: "ilerle" }); }
  }
  if (p.faz === "ilerle") {
    // Hat birlikte yürür: önden giden arkadakini bekler
    const boslar = hat.filter(b => !b.temas), geri = boslar.length ? Math.min(...boslar.map(b => b.y * S)) : p.hatY * S;
    const dur = s.k.yer === "tepe" && p.huy !== "atak" && p.hatY * S > -1.5 && p.hatY * S < 1.5 && enYakin < 26 && saniye < 110; // sırtı tutan inmez
    if (!dur && !(temasta && p.hatY * S > geri + 3)) p.hatY = S * Math.min(p.hatY * S + 2, geri + 4.4, 30);
  }
  const yedekler = ben.filter(b => b.rolu === "yedek");
  if (!p.yedek && yedekler.length) {
    const sikisan = ben.filter(b => b.temas > 0 && b.moral < a.yedekMoral), bozulan = on.some(e => e.temas > 0 && e.moral < 30);
    if (temasta) p.bozuk += 1;
    if (sikisan.length || bozulan && p.huy !== "temkinli" || p.bozuk * 5 > a.yedekSure || ben.length <= 4) { p.yedek = true; s.olay.push({ k: "boru", yan, e: "yedek" }); }
  }
  for (const b of ben) if ((!b.oyuncu || b.subay) && (s.t / 5 + b.i) % 4 === 0) birSubay(s, b, p, a, ben, on, S);
}
function birSubay(s: Sim, b: Birlik, p: Plan, a: (typeof AYAR)[Huy], ben: Birlik[], on: Birlik[], S: number) {
  const n = NITELIK[b.tur], ver = (e: EmirTur, x?: number, y?: number, h?: number) => { if (e === "saldir" && b.emir === "saldir" && b.hedef === h) return; b.emir = e; b.hedef = h ?? -1; if (x !== undefined) { b.hx = kis(x, -YARI_EN + 3, YARI_EN - 3); b.hy = kis(y!, -YARI_BOY + 3, YARI_BOY - 3); } else if (e !== "saldir") { b.hx = b.x; b.hy = b.y; } };
  const dusman = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur), u = dusman ? arasi(b, dusman) : 99, kacan = yakin(s, b, e => e.yan !== b.yan && e.hal === "kac");
  if (b.temas > 0 && b.rolu !== "akinci" && b.rolu !== "ok") { // göğüs göğüse: atlı uzun boğuşmaz, çekilip yeniden vurur
    if (n.at && b.rolu !== "sancak" && b.carp <= 0 && dusman && dusman.tur === "mizrak" && vurusYonu(dusman, b) > 0.3 && b.moral > 20) ver("cekil", b.x - Math.sign(dusman.x - b.x || p.taraf) * 5, b.y - S * 13);
    else if (dusman) ver("saldir", undefined, undefined, dusman.i);
    return;
  }
  if (b.emir === "cekil" && uz(b.hx - b.x, b.hy - b.y) > 2 && (n.at || u < 14)) return; // çekiliş bitsin
  if (b.rolu === "sancak") { const h = ben.filter(x => x.rolu === "hat"), g = h.length ? h : ben; ver("git", kis(g.reduce((t, x) => t + x.x, 0) / g.length, -14, 14), S * Math.min(p.hatY * S, g.reduce((t, x) => t + x.y * S, 0) / g.length) - S * 11.5); return; }
  if (b.rolu === "ok") {
    const tehdit = dusman && u < 11 && !dusman.temas && !n.at;
    if (tehdit && s.b.some(x => x.yan === b.yan && x.rolu === "hat" && sagMi(x))) { ver("git", b.sx, p.hatY - S * 8); return; }
    const hedef = okHedefi(s, b, n.menzil * (1 + 0.22 * yukselti(s.k, b.y)));
    if (b.ok > 0 && hedef) { ver("atis", undefined, undefined, hedef.i); return; }
    if (b.ok <= 0 && dusman && u < 15 && ben.filter(x => x.temas).length > 1) { ver("saldir", undefined, undefined, dusman.i); return; }
    ver("git", b.sx, p.hatY - S * (p.faz === "ilerle" ? 4.6 : 5.4)); return;
  }
  if (b.rolu === "akinci") { // atlı okçu: sokulur, atar, kovalanınca çekilir ve düşmanı hattan koparır
    const kovalayan = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur && (e.emir === "saldir" && e.hedef === b.i || NITELIK[e.tur].at) );
    if (kovalayan && arasi(kovalayan, b) < (NITELIK[kovalayan.tur].at ? 13 : 8)) { ver("cekil", b.x * 0.7, b.y - S * 16); return; }
    if (b.ok > 0) {
      const hedef = okHedefi(s, b, n.menzil); if (hedef) { ver("atis", undefined, undefined, hedef.i); return; }
      const av = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur && (p.huy !== "temkinli" || p.faz === "ilerle" || arasi(e, b) < 24));
      if (av && (p.huy !== "atak" || p.faz === "ilerle")) { const yanx = av.x + (b.x < av.x ? -6 : 6); ver("git", yanx, av.y - S * 11.5); return; }
    } else { const av = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur && (e.tur === "okcu" || e.temas > 0 && vurusYonu(e, b) < 0.2)); if (av && arasi(av, b) < 30) { ver("saldir", undefined, undefined, av.i); return; } }
    ver("git", b.sx, p.hatY - S * 2); return;
  }
  if (b.rolu === "kanat" || b.rolu === "yedek" && n.at) {
    const acik = b.rolu === "kanat" ? a.atliCik === 0 ? p.faz === "ilerle" : a.atliCik === 2 ? ben.some(x => x.temas > 0 && x.rolu === "hat") || s.t > 700 : ben.filter(x => x.temas > 0).length >= 2 || !!dusman && u < 15 : p.yedek;
    if (kacan && acik && arasi(kacan, b) < a.kovala * 0.6 && !on.some(e => arasi(e, b) < 24)) { ver("saldir", undefined, undefined, kacan.i); return; }
    if (acik) {
      let en: Birlik | null = null, puan = -1e9;
      for (const e of on) {
        const d = arasi(e, b), yon = vurusYonu(e, b), mizrakOn = e.tur === "mizrak" && yon > 0.2 && !e.temas;
        const q = (e.tur === "okcu" ? 16 : e.tur === "atliokcu" ? -6 : e.tur === "sancak" ? (p.huy === "atak" ? 9 : 2) : 4) + (e.temas ? 13 : 0) + (yon < -0.2 ? 12 : yon < 0.35 ? 7 : 0) - d * 0.55 - (mizrakOn ? 26 : 0) + (e.moral < 40 ? 6 : 0);
        if (q > puan) { puan = q; en = e; }
      }
      if (en && puan > -14) {
        const yon = vurusYonu(en, b), d = arasi(en, b);
        if (yon > 0.35 && d > 9 && (en.temas > 0 || en.tur !== "atliokcu")) { // önden değil, dolanıp yandan
          const q = b.x < en.x ? -1 : 1, dx = en.x + q * 13, dy = en.y + en.fy * -3; // hattın yanı ve biraz ardı
          if (Math.abs(b.x - dx) > 4 || (b.y - dy) * S < -3) { ver("git", dx, dy); return; }
        }
        ver("saldir", undefined, undefined, en.i); return;
      }
    }
    ver("git", b.sx, p.hatY - S * (b.rolu === "yedek" ? 11 : 2.5)); return;
  }
  // yedek yaya ve hat
  if (b.rolu === "yedek" && !p.yedek) { ver("git", b.sx, p.hatY - S * 11); return; }
  const atli = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur && e.tur === "agiratli");
  if (b.tur === "mizrak" && atli && arasi(atli, b) < 15 && atli.emir === "saldir") { ver("tut"); return; }
  if (b.rolu === "yedek") { const dar = ben.filter(x => x.temas > 0).sort((x, y) => x.moral - y.moral)[0], h = dar ? yakin(s, dar, e => e.yan !== b.yan && sagMi(e) && e.gorunur && e.temas > 0) : null; if (h) { ver("saldir", undefined, undefined, h.i); return; } }
  if (dusman) {
    const yem = dusman.emir === "cekil" || NITELIK[dusman.tur].at && !NITELIK[b.tur].at && dusman.temas === 0 && dusman.tur === "atliokcu", ileri = (b.y - p.hatY) * S;
    const sinir = yem ? a.kovala * 0.5 : p.faz === "ilerle" ? 13 : 6.5;
    if (u < sinir + 4 && ileri < (yem ? a.kovala : 14)) { ver("saldir", undefined, undefined, dusman.i); return; }
  }
  // boştaki hat birliği komşusunun dövüştüğü düşmanın yanına vurur
  if (p.faz === "ilerle") { const h = yakin(s, b, e => e.yan !== b.yan && sagMi(e) && e.gorunur && e.temas > 0); if (h && arasi(h, b) < 20) { ver("saldir", undefined, undefined, h.i); return; } }
  ver(p.faz === "bekle" && uz(b.sx - b.x, p.hatY - b.y) < 1.2 ? "tut" : "git", b.sx, p.hatY);
}
/** Menzildeki en iyi ok hedefi: dost safına karışmamış, yakın ve açık olan. */
function okHedefi(s: Sim, b: Birlik, menzil: number): Birlik | null {
  let en: Birlik | null = null, puan = -1e9;
  for (const e of s.b) { if (e.yan === b.yan || !sagMi(e) || !e.gorunur) continue; const d = arasi(e, b); if (d > menzil) continue; const q = -d * 0.5 - (e.temas ? 9 : 0) - (e.tur === "mizrak" ? 3 : 0) + (e.tur === "azap" || e.tur === "okcu" ? 2 : 0) + (b.hedef === e.i ? 2 : 0); if (q > puan) { puan = q; en = e; } }
  return en;
}

// ── Adım ──
const ARA = 0.7; // dost birlikler arasında kalan boşluk: her birlik tek başına seçilir
const D = 1 / ADIM;
export function simAdim(s: Sim) {
  if (s.son) return;
  s.olay.length = 0; s.t++;
  if (s.t % 3 === 0) gorus(s);
  if (s.t % 5 === 0) { subaylar(s, 0); subaylar(s, 1); }
  const n = s.b.length;
  for (const b of s.b) hareket(s, b);
  // Ayrışma: dostlar birbirini iter, düşmanlar iç içe geçmez
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = s.b[i], b = s.b[j]; if (a.hal === "kirik" || b.hal === "kirik") continue;
    const dost = a.yan === b.yan; if (dost && (kaciyor(a) || kaciyor(b)) || !dost && (kaciyor(a) && kaciyor(b))) continue;
    const g = aralik(a, b) - (dost ? ARA : 0); if (g >= 0) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = uz(dx, dy) || 0.01, it = dost ? Math.min(0.2, -g * 0.14) : Math.min(0.5, -g * 0.5), agA = a.hiz > 0.3 || !dost ? 0.5 : 0.15, agB = b.hiz > 0.3 || !dost ? 0.5 : 0.15, t = agA + agB;
    a.x -= dx / d * it * agA / t * 2; a.y -= dy / d * it * agA / t * 2; b.x += dx / d * it * agB / t * 2; b.y += dy / d * it * agB / t * 2;
    if (dost) { a.duzen = Math.max(35, a.duzen - 0.25); b.duzen = Math.max(35, b.duzen - 0.25); }
  }
  for (const b of s.b) { b.x = kis(b.x, -YARI_EN + 2, YARI_EN - 2); if (!kaciyor(b)) b.y = kis(b.y, -YARI_BOY + 2, YARI_BOY - 2); }
  dovus(s); oklar(s); ruh(s); if (s.bey.length || s.t === 1) beyBak(s); if (s.manga) mangaBak(s); bitis(s);
}

/** Hedefin bu yüzünde zaten bir dost dövüşüyorsa sırtına binmez, boş yanına açılır: kaç metre (sağ +). */
function doluYan(s: Sim, b: Birlik, e: Birlik): number {
  const d = arasi(b, e) || 0.01, ux = (e.x - b.x) / d, uy = (e.y - b.y) / d; if (d > 20) return 0;
  for (const f of s.b) if (f !== b && f.yan === b.yan && f.temas > 0 && !kaciyor(f)) {
    const fx = f.x - b.x, fy = f.y - b.y, on = fx * ux + fy * uy, sag = fx * b.fy - fy * b.fx;
    if (on > 0 && on < d && Math.abs(sag) < NITELIK[f.tur].en + NITELIK[b.tur].en) return (sag > 0 || sag === 0 && b.sx < 0 ? -1 : 1) * (NITELIK[f.tur].en + NITELIK[b.tur].en + 1 - Math.abs(sag));
  }
  return 0;
}
function hareket(s: Sim, b: Birlik) {
  if (b.hal === "kirik") return;
  const n = NITELIK[b.tur], S = b.yan ? -1 : 1, su = sudaMi(s.k, b.x, b.y), or = ormanMi(s.k, b.x);
  let hx = b.hx, hy = b.hy, kos = false, bakX = 0, bakY = 0, dur = false;
  if (b.hal === "kac") { const e = yakin(s, b, x => x.yan !== b.yan && sagMi(x)); hx = b.x + (e && arasi(e, b) < 12 ? kis(b.x - e.x, -4, 4) : 0); hy = b.y - S * 20; kos = true; }
  else if (b.emir === "saldir") {
    const e = s.b[b.hedef];
    if (b.av && (!e || kaciyor(e))) { const y = yakin(s, b, q => q.yan !== b.yan && sagMi(q) && q.gorunur); if (y && arasi(y, b) < 34) b.hedef = y.i; }
    if (!e || e.hal === "kirik" || e.er <= 0 || Math.abs(e.y) > YARI_BOY) { b.emir = "tut"; b.hedef = -1; b.hx = b.x; b.hy = b.y; dur = true; }
    else { hx = e.x; hy = e.y; const d = arasi(e, b); const y = b.temas ? 0 : doluYan(s, b, e); if (y) { hx += b.fy * y; hy -= b.fx * y; } kos = d < (n.at ? 17 : 9) || kaciyor(e); if (aralik(b, e) < 0.35) { dur = true; } }
  } else if (b.emir === "tut" || b.emir === "atis" || b.emir === "serbest") dur = true;
  else if (b.emir === "cekil") kos = n.at || (() => { const e = yakin(s, b, x => x.yan !== b.yan && sagMi(x)); return !!e && arasi(e, b) < 12; })();
  let dx = hx - b.x, dy = hy - b.y, d = uz(dx, dy);
  if (!dur && b.emir !== "saldir" && b.hal !== "kac" && d < 0.6) { dur = true; if (b.emir === "git" || b.emir === "cekil") { if (b.oyuncu && !b.subay) b.emir = "tut"; } }
  if (b.temas > 0 && b.hal !== "kac" && b.emir !== "cekil" && !(b.emir === "git")) dur = true;
  // Duran birlik yüzünü en yakın görünen düşmana çevirir; dövüşürken dönmek ağırdır (yandan vurulanın derdi budur)
  if (dur) {
    const e = b.emir === "saldir" && b.hedef >= 0 ? s.b[b.hedef] : yakin(s, b, x => x.yan !== b.yan && sagMi(x) && x.gorunur);
    if (e && (b.temas > 0 || arasi(e, b) < (NITELIK[b.tur].at ? 18 : 13) || b.emir === "atis")) { bakX = e.x - b.x; bakY = e.y - b.y; } else { bakX = 0; bakY = S; }
    don(b, bakX, bakY, b.temas > 0 ? 0.35 : n.at ? 2.6 : 1.5);
    b.hiz = 0; b.durdu++; if (b.hal !== "atis" || b.emir !== "atis") b.hal = b.temas > 0 ? "vurus" : "bekle";
    b.yorgun = Math.max(0, b.yorgun - (b.temas ? 0 : 0.85) * D); b.duzen = Math.min(100, b.duzen + (b.temas ? 0 : b.emir === "tut" ? 7 : 4.5) * D);
    if (b.carp > 0) b.carp--;
    return;
  }
  dx /= d || 1; dy /= d || 1;
  const geri = b.emir === "cekil" && !n.at && !kos, yakinIs = d < 4 && b.emir === "git"; // kısa düzeltmede ve yavaş çekilişte yüz düşmanda kalır
  if (!geri && !yakinIs) don(b, dx, dy, b.hal === "kac" ? 6 : n.at ? 2.8 : 2);
  const yon = Math.max(0.15, geri || yakinIs ? 0.55 : (dx * b.fx + dy * b.fy) * 0.75 + 0.25);
  let v = (kos ? n.kos : n.hiz) * yon * (1 - 0.3 * b.yorgun / 100) * (su ? 0.45 : 1) * (or ? n.at ? 0.45 : 0.8 : 1);
  if (b.temas > 0 && b.hal !== "kac") v *= 0.45; // düşmandan sıyrılmak ağırdır
  const yk = yukselti(s.k, b.y); if (yk > 0 && dy * -Math.sign(b.y || 1) > 0) v *= 0.82; // yokuş yukarı
  if (b.emir === "git" && b.oyuncu === false && b.rolu === "hat") v = Math.min(v, 2);
  b.hiz += kis(v - b.hiz, -1.2, n.at ? 0.45 : 0.4); v = Math.min(b.hiz, d / D);
  b.x += dx * v * D; b.y += dy * v * D;
  if (b.hal !== "kac") b.hal = kos ? "kos" : "yuru";
  b.durdu = 0; if (kos && b.hiz > n.hiz * 1.05) b.carp = Math.min(20, b.carp + 1); else if (b.carp > 0) b.carp--;
  b.yorgun = Math.min(100, b.yorgun + (kos ? n.at ? 1.5 : 1.9 : 0.32) * D * (su || yk > 0 ? 1.4 : 1));
  const kovar = b.emir === "saldir" && b.hedef >= 0 && (kaciyor(s.b[b.hedef]) || s.b[b.hedef].emir === "cekil");
  b.duzen = kis(b.duzen + (kovar ? -8 : kos ? -2.2 : su ? -6 : or ? -2.5 : b.duzen < 85 ? 1.5 : 0) * D, 25, 100);
}
function don(b: Birlik, x: number, y: number, hiz: number) {
  const u = uz(x, y); if (u < 0.01) return; x /= u; y /= u;
  if (x * b.fx + y * b.fy < -0.85) { const q = x * b.fy - y * b.fx >= 0 ? 1 : -1; x = b.fy * q; y = -b.fx * q; } // tam arkaya dönüş yandan başlar
  const nx = b.fx + x * hiz * D, ny = b.fy + y * hiz * D, k = uz(nx, ny) || 1; b.fx = nx / k; b.fy = ny / k;
}

// Safın önü sınırlı: kalabalık birlik daha güçlüdür ama katı oranında değil
const erGucu = (er: number) => { const x = er / 100; return x / (0.42 + 0.58 * x); };
const guc = (b: Birlik) => b.nitel * erGucu(b.er) * (0.45 + 0.55 * b.duzen / 100) * (1 - 0.38 * b.yorgun / 100) * (0.72 + 0.28 * Math.min(1, b.moral / 60));
function dovus(s: Sim) {
  const n = s.b.length, kayip = new Array<number>(n).fill(0), sars = new Array<number>(n).fill(0), once = s.b.map(b => b.temas);
  for (const b of s.b) b.temas = 0;
  const es: [Birlik, Birlik][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = s.b[i], b = s.b[j]; if (a.yan === b.yan || a.hal === "kirik" || b.hal === "kirik" || kaciyor(a) && kaciyor(b)) continue; if (aralik(a, b) < 0.8) { es.push([a, b]); if (!kaciyor(b)) a.temas++; if (!kaciyor(a)) b.temas++; } }
  for (const [p, q] of es) for (const [a, d] of [[p, q], [q, p]] as const) {
    if (kaciyor(a)) continue;
    const na = NITELIK[a.tur], nd = NITELIK[d.tur], yon = vurusYonu(d, a), kendi = vurusYonu(a, d); // savunanın yönü · vuranın düşmana göre yönü
    const kanat = kaciyor(d) ? 2 : yon > 0.45 ? 1 : yon > -0.35 ? 1.3 : 1.65;
    const onunde = kendi > 0.45 ? 1 : kendi > -0.35 ? 0.5 : 0.25; // yandan sıkışan tam vuramaz
    const duvar = d.tur === "mizrak" && yon > 0.45 && d.duzen > 45 && !kaciyor(d);
    let k = 0.105 * guc(a) * na.vur / nd.dur * kanat * onunde / Math.max(1, a.temas * 0.75);
    if (na.at) k *= duvar ? 0.5 : ormanMi(s.k, a.x) ? 0.6 : 1;
    if (a.tur === "mizrak" && nd.at && kendi > 0.45) k *= 1.9;
    if (sudaMi(s.k, a.x, a.y)) k *= 0.75;
    if (yukselti(s.k, a.y) > yukselti(s.k, d.y) + 0.12) k *= 1.18;
    if (d.emir === "tut" && yon > 0.45) k *= 0.8; // safı kurulmuş, yüzü dönük birlik zor sökülür
    // Hücum darbesi: ilk temasta bir kez
    if (a.carp >= 8 && once[a.i] === 0 && s.t - a.carpT > 40) {
      a.carpT = s.t;
      const g = (na.at ? a.tur === "atliokcu" ? 0.45 : 1 : 0.4) * Math.min(1, a.carp / 14) * (0.6 + 0.4 * a.duzen / 100) * (ormanMi(s.k, a.x) || sudaMi(s.k, a.x, a.y) ? 0.35 : 1);
      if (na.at && duvar && d.durdu > 8) { kayip[a.i] += a.er0 * 0.1; sars[a.i] += 17; s.olay.push({ k: "carp", b: d.i, h: a.i, g: 1 }); }
      else { kayip[d.i] += Math.min(d.er * 0.16, a.er * 0.14 * g * kanat); sars[d.i] += 8 * g * kanat; a.vurdu += Math.min(d.er * 0.16, a.er * 0.14 * g * kanat); s.olay.push({ k: "carp", b: a.i, h: d.i, g: g * kanat }); const u = arasi(a, d) || 1, it = Math.min(1.2, 1.1 * g * kanat * (d.emir === "tut" ? 0.6 : 1)); d.x += (d.x - a.x) / u * it; d.y += (d.y - a.y) / u * it; }
      a.carp = na.at ? 6 : 0;
    }
    const v = Math.min(d.er, k); kayip[d.i] += v; a.vurdu += v;
    if (!kaciyor(d) && kanat > 1) sars[d.i] += (kanat > 1.6 ? 2.9 : 1.6) * D * Math.min(1.2, a.er / Math.max(20, d.er) + 0.35);
  }
  for (const b of s.b) { if (b.temas > 0) { b.yorgun = Math.min(100, b.yorgun + 1.25 * D); b.duzen = Math.max(30, b.duzen - 1.1 * D); if (b.hal !== "kac" && b.hiz === 0) b.hal = "vurus"; } dusur(b, kayip[b.i]); b.moral -= sars[b.i]; }
}
function dusur(b: Birlik, n: number) { if (n <= 0) return; n = Math.min(n, b.er); b.er -= n; if (!kaciyor(b)) b.moral -= n / b.er0 * 112; }

function oklar(s: Sim) {
  for (const b of s.b) {
    const n = NITELIK[b.tur]; if (!n.menzil || b.ok <= 0 || !sagMi(b) || b.temas > 0) { if (b.hal === "atis") b.hal = "bekle"; continue; }
    const at = b.tur === "atliokcu"; if (!at && b.hiz > 0.2 || b.emir === "saldir" && !at) continue;
    if (b.emir === "tut" && b.oyuncu && b.hal === "yuru") continue;
    const m = n.menzil * (1 + 0.22 * yukselti(s.k, b.y)) * (ormanMi(s.k, b.x) ? 0.7 : 1), sec = b.emir === "atis" && b.hedef >= 0 ? s.b[b.hedef] : null;
    const h = sec && sagMi(sec) && sec.gorunur && arasi(sec, b) <= m ? sec : okHedefi(s, b, m); if (!h) { if (b.hal === "atis") b.hal = "bekle"; continue; }
    if (b.hiz < 0.2) b.hal = "atis";
    if ((s.t + b.i * 7) % (at ? 28 : 32)) continue;
    b.ok--;
    const d = arasi(h, b), nh = NITELIK[h.tur], yon = vurusYonu(h, b);
    let v = b.er * (at ? 0.042 : 0.05) * (1.15 - 0.45 * d / m) * (0.75 + nextRandom(s) * 0.5) * (0.6 + 0.4 * b.duzen / 100) * (1 - 0.25 * b.yorgun / 100);
    v *= (yon > 0.3 ? h.tur === "mizrak" ? 0.62 : h.tur === "azap" ? 0.9 : 1 : 1.3) * (nh.at ? 0.85 : 1) * (h.emir === "tut" ? 0.85 : 1) * (ormanMi(s.k, h.x) ? 0.4 : 1) * (h.temas ? 0.5 : 1) * (b.hiz > 0.5 ? 0.6 : 1);
    dusur(h, v); b.vurdu += v; h.moral -= 0.7; s.olay.push({ k: "ok", b: b.i, h: h.i, n: v });
    if (h.temas) { const dost = yakin(s, h, x => x.yan === b.yan && x.temas > 0 && sagMi(x)); if (dost) dusur(dost, v * 0.35); } // karışık safa atılan ok dostu da bulur
  }
}

function ruh(s: Sim) {
  for (const b of s.b) {
    if (b.hal === "kirik") continue;
    const S = b.yan ? -1 : 1, sancak = s.b.find(x => x.yan === b.yan && x.tur === "sancak")!, sy = sagMi(sancak) && sancak !== b ? arasi(sancak, b) : 99;
    const e = yakin(s, b, x => x.yan !== b.yan && sagMi(x)), ed = e ? arasi(e, b) : 99;
    if (b.hal === "kac") {
      b.kac++;
      if (b.topla > 0 && b.kac > 35 && sy < 18 && ed > 10 && b.er > b.er0 * 0.3) { b.topla--; b.hal = "bekle"; b.emir = b.oyuncu ? "tut" : "serbest"; b.moral = 40; b.duzen = 45; b.kac = 0; b.hx = b.x; b.hy = b.y; s.olay.push({ k: "topla", b: b.i }); continue; }
      if (Math.abs(b.y) > YARI_BOY - 1 || b.kac > 26 * ADIM) { b.hal = "kirik"; s.olay.push({ k: "kirik", b: b.i }); }
      continue;
    }
    const tavan = 78 + (sy < 15 ? 8 : 0) - b.yorgun * 0.15;
    if (b.temas === 0 && b.moral < tavan) b.moral = Math.min(tavan, b.moral + (ed > 14 ? 1.1 : 0.4) * D);
    if (sy < 15 && b.temas) b.moral = Math.min(98, b.moral + 0.75 * D);
    if (b.yorgun > 70 && b.temas) b.moral -= 0.7 * D;
    if (b.temas > 1) b.moral -= (b.temas - 1) * 0.55 * D;
    if (b.moral <= 0 || b.er < b.er0 * 0.22) boz(s, b);
    void S;
  }
}
function boz(s: Sim, b: Birlik) {
  b.hal = "kac"; b.kac = 0; b.temas = 0; b.emir = "serbest"; b.hedef = -1; b.moral = 0; b.carp = 0; s.olay.push({ k: "kac", b: b.i });
  for (const d of s.b) if (d !== b && !kaciyor(d)) {
    if (d.yan === b.yan) d.moral -= b.tur === "sancak" ? 16 : arasi(d, b) < 15 ? 3.5 : 1; // yanındakinin kaçışı sarsar; sancak düşerse bütün ordu sarsılır
    else if (arasi(d, b) < 18) { d.moral = Math.min(98, d.moral + (b.tur === "sancak" ? 7 : 2)); if (d.temas > 0 && arasi(d, b) < 9) { d.duzen = Math.min(d.duzen, 48); d.yorgun = Math.min(100, d.yorgun + 8); } } // düşmanını kaçıran saf dağılır, soluklanmadan yenisine tam vuramaz
  }
}

// ── Beyin emri ── sipahi ve kol komutanı bir emir alır; uymak da kendi bildiğini yapmak da sonuç doğurur, süre sayacı yoktur
function beyBak(s: Sim) {
  if (s.k.oyuncu !== "birlik" && s.k.oyuncu !== "kol") return;
  const b = s.b[s.ben]; if (!b) return; const e = s.bey[s.bey.length - 1];
  if (!e) { s.bey.push({ tur: "kanat", h: -1, t0: s.t, ic: 0, durum: 0 }); return; }
  if (e.durum) {
    if (s.bey.length >= 3 || s.t - e.t0 < 15 || !sagMi(b)) return;
    let h: Birlik | null = null, p = -1e9; for (const d of s.b) if (d.yan === 1 && sagMi(d) && d.gorunur && d.tur !== "sancak") { const q = -arasi(d, b) - (d.tur === "mizrak" && !d.temas ? 16 : 0) + (d.tur === "okcu" ? 9 : 0) + (d.temas ? 6 : 0); if (q > p) { p = q; h = d; } }
    if (h) s.bey.push({ tur: "vur", h: h.i, t0: s.t, ic: 0, durum: 0 }); return;
  }
  const bitir = (d: 1 | 2) => { e.durum = d; e.t0 = s.t; };
  if (!sagMi(b)) return bitir(2);
  if (e.tur === "kanat") {
    const S = s.plan[0].hatY; if (b.temas > 0 || uz(b.x - b.sx, b.y - S + 2) < 14) e.ic++;
    if (s.b.filter(x => x.yan === 0 && x.temas > 0 && x.rolu === "hat").length >= 2 || s.t > 400) bitir(e.ic >= (s.t - e.t0) * 0.6 ? 1 : 2);
  } else { const h = s.b[e.h]; if (aralik(b, h) < 1) bitir(1); else if (!sagMi(h)) bitir(1); else if (s.t - e.t0 > 450) bitir(2); }
}

// ── Erin mangası ── boru ne isterse; doğru anda yapılan hamle birliğe yarar, yapılmayan hiçbir şey kaybettirmez
function mangaBak(s: Sim) {
  const m = s.manga!, b = s.b[m.b]; if (m.cagri >= 0 && s.t - m.cagriT > 120) m.cagri = -1;
  if (m.cagri >= 0 || !sagMi(b) || s.t - m.cagriT < 90 || s.t % 5) return;
  const atli = s.b.some(e => e.yan === 1 && sagMi(e) && NITELIK[e.tur].at && e.emir === "saldir" && arasi(e, b) < 15), h = yakin(s, b, e => e.yan === 1 && sagMi(e));
  const c = m.erSon - b.er > b.er0 * 0.1 ? 2 : atli && !b.temas ? 0 : b.temas && h && h.moral < 46 ? 1 : b.temas && b.moral < 45 ? 0 : b.temas && s.t - m.cagriT > 160 ? 1 : -1;
  if (c >= 0) { m.cagri = c; m.cagriT = s.t; m.toplam++; }
}
function mangaHamle(s: Sim, h: number) {
  const m = s.manga, b = m && s.b[m.b]; if (!m || !b || !sagMi(b) || s.t - m.son < 30 || m.yara >= 60) return;
  const uygun = m.cagri === h, k = uygun ? 1 : 0.35, d = yakin(s, b, e => e.yan === 1 && sagMi(e)); m.son = s.t; m.hamle = h; if (uygun) { m.uyum++; m.cagri = -1; m.cagriT = s.t; }
  if (h === 0) { b.duzen = Math.min(100, b.duzen + 14 * k); b.moral = Math.min(98, b.moral + 4 * k); m.yara += b.temas ? 3 * nextRandom(s) : 0; }
  else if (h === 1) { if (b.temas && d) { dusur(d, d.er0 * 0.02 * k); b.vurdu += d.er0 * 0.02 * k; d.moral -= 3 * k; } b.moral = Math.min(98, b.moral + 3 * k); m.yara += (b.temas ? 5 + 9 * nextRandom(s) : 1) * (uygun ? 0.7 : 1.2); }
  else { m.erSon = b.er; if (uygun) { m.kurtar++; b.moral = Math.min(98, b.moral + 5); } m.yara += b.temas ? 6 * nextRandom(s) : 0; }
}

const kalanGuc = (s: Sim, yan: Yan) => { let g = 0, t = 0; for (const b of s.b) if (b.yan === yan && b.tur !== "sancak") { t += b.er0; if (sagMi(b)) g += b.er; } return g / Math.max(1, t); };
function bitis(s: Sim) {
  const ayakta = [0, 1].map(y => s.b.filter(b => b.yan === y && sagMi(b) && b.tur !== "sancak").length), g = [kalanGuc(s, 0), kalanGuc(s, 1)];
  const coktu = [0, 1].map(y => ayakta[y] <= 1 || g[y] < 0.24);
  if (coktu[0] || coktu[1]) return kapat(s, coktu[0] && coktu[1] ? g[0] > g[1] ? "biz" : "dusman" : coktu[1] ? "biz" : "dusman", "bozgun");
  if (s.t >= GECE) { const f = g[0] - g[1]; kapat(s, f > 0.22 ? "biz" : f < -0.22 ? "dusman" : "yok", "gece"); }
}
/** Çekilme borusu: gün verilir ama ordu dağılmadan döner. */
export function boruCal(s: Sim) { if (!s.son) kapat(s, "dusman", "boru"); }
function kapat(s: Sim, galip: Sonuc["galip"], sebep: Sonuc["sebep"]) {
  const pay = (yan: Yan) => { let d = 0, t = 0; for (const b of s.b) if (b.yan === yan) { t += b.er0; d += b.er0 - b.er; } return d / Math.max(1, t); };
  const biz = s.b.filter(b => b.yan === 0), en = biz.reduce((m, b) => b.vurdu > m.vurdu ? b : m, biz[0]);
  const yuv = (x: number) => Math.round(kis(x, 0, 0.6) * 1000) / 1000, sancak = ([0, 1] as Yan[]).map(y => sagMi(s.b.find(b => b.yan === y && b.tur === "sancak")!)) as [boolean, boolean];
  const beyli = s.bey.filter(e => e.durum), ben = s.b[s.ben], uyan = beyli.filter(e => e.durum === 1).length;
  const ek: Partial<Sonuc> = {}; if (beyli.length) { ek.bey = [uyan, beyli.length]; ek.inisiyatif = uyan < beyli.length && ben.vurdu > ben.er0 * 0.45 && sagMi(ben); ek.bolukKirik = !sagMi(ben); }
  if (s.manga) ek.manga = [s.manga.uyum, s.manga.toplam, s.manga.kurtar, Math.round(Math.min(60, s.manga.yara))];
  s.son = { ...ek, galip, sebep, kayip: yuv(pay(0)), dkayip: yuv(pay(1)), enIyi: en.i, sancak };
}

/** Günlükten baştan yürütür; `hedef` adımına ya da sona kadar. */
export function simOyna(k: Kurulus, gunluk: Komut[], hedef = GECE + 1, komuta?: number[], kethuda = false): Sim {
  const s = simKur(k); if (komuta) komutaVer(s, komuta, kethuda);
  let j = 0;
  while (!s.son && s.t < hedef) { while (j < gunluk.length && gunluk[j].t <= s.t) emirVer(s, gunluk[j++]); simAdim(s); }
  return s;
}
