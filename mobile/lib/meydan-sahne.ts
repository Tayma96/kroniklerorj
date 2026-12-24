// Meydan sahnesinin koreografisi: hesaplanmış safhayı 2–3 saniyelik harekete çevirir. Sonucu değiştirmez, yalnız okur.
// Sahne JS tarafında bir kez kurulur (düz sayı dizileri); kareyi `kareHesapla` arayüz iş parçacığında, ayırma yapmadan yazar.
import { PAY, yukKolu, type Meydan, type Safha } from "./meydan";

/** Yaprak pikseli / mantıksal piksel ve yaprak boyu (scripts/gorsel/meydan_yaprak.py ile aynı). */
export const YAPRAK_OLCEK = 1.25;
export const SURE = 2900; // bir safhanın süresi (ms); dokununca kısalır
export const TEMAS = 0.42, TEMAS_SON = 0.66; // çubuklar bu aralıkta, çarpışmayla birlikte iner
const EN_COK = 300; // bir karedeki en çok parça
export const KARE_BOY = EN_COK * 9;

const ANLAR = [0, 0.1, 0.24, 0.42, 0.56, 0.72, 0.86, 1]; // hazırlık · yürüyüş · temas · çarpışma · dönüş
const KANAL = 7; // x, y, yay (hat eğilmesi), dag (dağılma), sav (çarpışma), don (dönme), gor (görünürlük)
type An = { x: number; y: number; yay: number; dag: number; sav: number; don: number; gor: number };
type Yol = An[];
export type SahneTuru = "bekle" | "safha" | "son";
export interface Sahne {
  no: number; tur: SahneTuru; n: number; oyuncu: number; // oyuncu: halkalı sancağın grubu
  cins: number[]; grup: number[]; lx: number[]; ly: number[]; r1: number[]; r2: number[]; ol: number[]; ox: number[]; oy: number[];
  yol: number[]; // grup × an × kanal
  oklar: number[]; // x0,y0,x1,y1,t0,sure,yuk
  toz: number[]; // x,y,t0,omur,boy,tur (0 toz, 1 kar, 2 sis, 3 su, 4 toprak, 5 çakım)
  ceset: number[]; // x,y,hücre
  sancak: number[]; // grup başına: 0 yok · 1 dikili · 2 bu safhada düşer · x,y (düştüğü yer)
  okcuNisan: number; isaretToz: number[]; // düşmanın okunan hazırlığı: okçular yay kaldırır, yüklenecek kol toz kaldırır
  sarsinti: number;
  odak: number[]; // kameranın yaklaştığı yer (metre); boşsa kamera durur
  dik: number[]; // galibiyette sancağın dikildiği yer
  gizli: number[]; // keşfin göstermediği düşman kolları (yalnız düzen seçilirken sis altında)
}

const DIK_BAS = 0.4; export const DIK = 0.62; // sancak havalanır, toprağa saplanır
const COS = Math.cos, SIN = Math.sin;
function tohum(n: number) { let s = (n >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ── Kare matematiği (worklet) ──
/** Bir grubun u anındaki hâli: konum Hermite, öbür kanallar yumuşak geçiş. */
function grupAn(yol: number[], g: number, u: number, cik: number[], o: number) {
  "worklet";
  let i = 0; while (i < 6 && u > ANLAR[i + 1]) i++;
  const a = ANLAR[i], h = ANLAR[i + 1] - a, t = Math.max(0, Math.min(1, (u - a) / h)), t2 = t * t, t3 = t2 * t, b = (g * 8 + i) * KANAL, e = b + KANAL;
  for (let k = 0; k < 2; k++) {
    const p0 = yol[b + k], p1 = yol[e + k];
    const m0 = i === 0 ? 0 : (p1 - yol[b - KANAL + k]) / (ANLAR[i + 1] - ANLAR[i - 1]), m1 = i === 6 ? 0 : (yol[e + KANAL + k] - p0) / (ANLAR[i + 2] - a);
    cik[o + k] = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * p1 + (t3 - t2) * h * m1;
  }
  const s = 3 * t2 - 2 * t3;
  for (let k = 2; k < KANAL; k++) cik[o + k] = yol[b + k] + (yol[e + k] - yol[b + k]) * s;
}
const KOVA = 4, KOVA_BOY = 13; // aynı kolun içinde dört gecikme: saflar tek blok kaymaz
/** Figürün dünyadaki yeri (metre). `k`: grup kovasının ham verisi. */
function figurYeri(q: number[], o: number, lx: number, ly: number, r1: number, r2: number, u: number, cik: number[]) {
  "worklet";
  const dag = q[o + 3], sav = q[o + 4], c = q[o + 9], s = q[o + 10], sik = dag < 0 ? 1 + dag * 0.22 : 1, d = dag > 0 ? dag : 0;
  const yx = lx * sik, yy = ly * sik + q[o + 2] * yx * yx * 0.05, sal = sav > 0 ? sav * 0.24 * SIN(u * 46 + r1 * 9) : 0;
  cik[0] = q[o] + yx * c - yy * s + r1 * d * 1.7 + sal * r2;
  cik[1] = q[o + 1] + yx * s + yy * c + r2 * d * 1.5 + sal;
}
function kovaYaz(yol: number[], g: number, u: number, cik: number[], o: number, ara: number[]) {
  "worklet";
  grupAn(yol, g, u, cik, o); grupAn(yol, g, Math.min(1, u + 0.012), ara, 0); grupAn(yol, g, Math.max(0, u - 0.012), ara, 7);
  const vx = (ara[0] - ara[7]) / 0.024, vy = (ara[1] - ara[8]) / 0.024, hiz = Math.sqrt(vx * vx + vy * vy), don = cik[o + 5];
  cik[o + 9] = COS(don); cik[o + 10] = SIN(don); cik[o + 7] = hiz;
  // yön: yürüyorsa gittiği yer, duruyorsa hattın baktığı yer (0 yukarı, saat yönünde sekiz)
  const yon = g < 4 ? 1 : -1, dx = hiz > 5 ? vx : -SIN(don) * yon, dy = hiz > 5 ? vy : COS(don) * yon;
  cik[o + 8] = (Math.round(Math.atan2(dx, dy) / 0.785398) + 8) % 8;
}

/** Bir kareyi `cik`e yazar: parça başına kaynak x,y,en,boy · scos,ssin,tx,ty · saydamlık. Parça sayısını döndürür. */
export function kareHesapla(s: Sahne, zaman: number, saat: number, sis: number, en: number, boy: number, cik: number[]): number {
  "worklet";
  const u = Math.max(0, Math.min(1, zaman - s.no)), pm = Math.min(en / 32, boy / 25.2), py = pm * 0.6947, BUY = 1.42, mx = en / 2, my = boy / 2;
  const sars = s.tur === "safha" && s.sarsinti > 0 && u > TEMAS && u < 0.68 ? s.sarsinti * (1 - (u - TEMAS) / 0.26) : 0; // isabetin sancaklara vuran sarsıntısı
  const dikF = s.dik.length ? Math.max(0, Math.min(1, (u - DIK_BAS) / (DIK - DIK_BAS))) : 0;
  let n = 0;
  const yaz = (hx: number, hy: number, hw: number, hh: number, ax: number, ay: number, x: number, y: number, olc: number, c: number, si: number, alfa: number) => {
    "worklet";
    if (n >= EN_COK || alfa <= 0.01) return;
    const o = n * 9, K = YAPRAK_OLCEK, k = olc * pm / 27 / K, cc = c * k, ss = si * k, X = mx + x * pm, Y = my - y * py;
    cik[o] = hx * K; cik[o + 1] = hy * K; cik[o + 2] = hw * K; cik[o + 3] = hh * K; cik[o + 4] = cc; cik[o + 5] = ss;
    cik[o + 6] = X - (cc * ax - ss * ay) * K; cik[o + 7] = Y - (ss * ax + cc * ay) * K; cik[o + 8] = alfa; n++;
  };
  for (let i = 0; i < s.ceset.length; i += 3) { const c = s.ceset[i + 2]; if (c < 0) yaz(1024 + (-c - 1) * 128, 1120, 128, 128, 64, 70, s.ceset[i], s.ceset[i + 1], 1.35, 1, 0, 0.95); else yaz(c * 96, 1024, 96, 96, 48, 52, s.ceset[i], s.ceset[i + 1], BUY, 1, 0, 0.8); }
  // Gruplar × gecikme kovaları
  const q: number[] = [], ara: number[] = [], yer = [0, 0];
  for (let g = 0; g < 8; g++) for (let k = 0; k < KOVA; k++) { const o = (g * KOVA + k) * KOVA_BOY; kovaYaz(s.yol, g, Math.max(0, Math.min(1, (u - k * 0.018) / 0.946)), q, o, ara); if (s.gizli.indexOf(g) >= 0) q[o + 6] *= 1 - sis; }
  // Oyuncunun halkası her an görünür
  { const o = s.oyuncu * KOVA * KOVA_BOY; if (s.sancak[s.oyuncu * 3] === 1) yaz(768, 1120, 256, 128, 128, 62, q[o], q[o + 1], 0.98 + 0.03 * SIN(saat * 2.4), 1, 0, 0.9 * q[o + 6] * (1 - dikF)); }
  // Yere saplanan oklar
  for (let i = 0; i < s.oklar.length; i += 7) { const f = (u - s.oklar[i + 4]) / s.oklar[i + 5]; if (f >= 1) yaz(560, 1120, 32, 64, 18, 57, s.oklar[i + 2], s.oklar[i + 3], 0.95, 1, 0, Math.min(1, (1 - u) * 7)); }
  // Figürler: y'ye göre kovalara dizilir (arkadaki önce)
  const bas: number[] = [], son: number[] = []; for (let i = 0; i < 48; i++) { bas[i] = -1; son[i] = -1; }
  const fx: number[] = [], fy: number[] = [], sonra: number[] = [];
  const ekle = (i: number) => { "worklet"; const b = Math.max(0, Math.min(47, Math.floor((17 - fy[i]) * 1.4))); sonra[i] = -1; if (bas[b] < 0) bas[b] = i; else sonra[son[b]] = i; son[b] = i; };
  for (let i = 0; i < s.n; i++) {
    const o = (s.grup[i] * KOVA + i % KOVA) * KOVA_BOY;
    if (u >= s.ol[i]) { fx[i] = s.ox[i]; fy[i] = s.oy[i]; } else { figurYeri(q, o, s.lx[i], s.ly[i], s.r1[i], s.r2[i], u, yer); fx[i] = yer[0]; fy[i] = yer[1]; }
    ekle(i);
  }
  for (let g = 0; g < 8; g++) { const o = g * KOVA * KOVA_BOY, i = s.n + g; fx[i] = q[o]; fy[i] = q[o + 1] - (g < 4 ? 0.4 : -0.4); if (dikF > 0 && g === s.oyuncu) { const e = dikF * dikF * (3 - 2 * dikF); fx[i] += (s.dik[0] - fx[i]) * e; fy[i] += (s.dik[1] - fy[i]) * e; } if (s.sancak[g * 3]) ekle(i); }
  for (let b = 0; b < 48; b++) for (let i = bas[b]; i >= 0; i = sonra[i]) {
    if (i >= s.n) { // sancaklar
      const g = i - s.n, o = g * KOVA * KOVA_BOY, dus = s.sancak[g * 3] === 2 ? Math.max(0, Math.min(1, (u - 0.52) / 0.12)) : 0;
      const hc = (g === s.oyuncu ? 0 : g < 4 ? 4 : 8) + (Math.floor(saat * 7) + g) % 4, sal = sars * SIN((u - TEMAS) * 74 + g * 2) * (q[o + 4] > 0.3 ? 0.34 : 0.12), dikme = dikF > 0 && g === s.oyuncu, otur = dikme && dikF >= 1 ? Math.max(0, 1 - (u - DIK) / 0.24) : 0, egim = dikme ? (dikF < 1 ? -0.3 * SIN(dikF * 3.14159) : 0.24 * otur * SIN((u - DIK) * 58)) : dus > 0 ? dus * dus * 1.35 * (g % 2 ? 1 : -1) : q[o + 3] > 0.4 ? 0.14 * SIN(saat * 6 + g) * Math.min(1.6, q[o + 3]) + sal : sal;
      if (dus < 1) yaz(hc * 128, 896, 128, 128, 64, 122, fx[i], fy[i] + (dikme ? 9 * dikF * (1 - dikF) : 0), dikme ? 1.75 + 0.75 * dikF : g === s.oyuncu ? 1.75 : 1.35, COS(egim), SIN(egim), q[o + 6]);
      else yaz(1024 + (g < 4 ? 0 : 128), 1120, 128, 128, 64, 70, s.sancak[g * 3 + 1], s.sancak[g * 3 + 2], 1.35, 1, 0, 0.95);
      continue;
    }
    const g = s.grup[i], o = (g * KOVA + i % KOVA) * KOVA_BOY, t = g < 4 ? 0 : 1, c = s.cins[i], x = fx[i], y = fy[i];
    if (u >= s.ol[i]) { const f = Math.min(1, (u - s.ol[i]) / 0.05), e = (1 - f) * 0.9 * (s.r1[i] > 0 ? 1 : -1); yaz((t * 3 + (c === 0 ? 2 : i % 2)) * 96, 1024, 96, 96, 48, 52, x, y, BUY, COS(e), SIN(e), 0.35 + 0.65 * f); continue; }
    let yon = q[o + 8]; const hiz = q[o + 7], sav = q[o + 4], adim = Math.floor(saat * (hiz > 12 ? 11 : 7) + s.r1[i] * 4 + 8);
    if (q[o + 3] > 1.1) yon = (yon + (s.r2[i] > 0.45 ? 1 : s.r2[i] < -0.45 ? 7 : 0)) % 8; // dağılanlar her yana kaçar
    const vur = sav > 0.35 && (adim + (i % 3)) % 3 !== 0;
    if (c === 0) { const sat = hiz > 5 ? 1 + adim % 4 : vur ? 5 : sav > 0.35 ? 1 + adim % 4 : 0; yaz((yon + 8 * t) * 96, sat * 96, 96, 96, 48, 74, x, y + (hiz > 5 && adim % 4 === 1 ? 0.12 : 0), BUY, 1, 0, q[o + 6]); }
    else {
      const y4 = ((yon + (s.r1[i] > 0 ? 1 : 0)) >> 1) % 4, nisan = c === 2 && (t === 1 ? s.okcuNisan & 2 : s.okcuNisan & 1) && (s.tur === "bekle" || u > 0.08 && u < 0.5);
      const poz = hiz > 3 ? 1 + adim % 2 : nisan || vur && c === 1 ? 3 : c === 1 && q[o + 3] < -0.3 ? 4 : 0, hc = t * 36 + (c === 2 ? 20 : 0) + poz * 4 + y4;
      yaz(hc % 19 * 80, 576 + Math.floor(hc / 19) * 80, 80, 80, 40, 64, x, y, BUY, 1, 0, q[o + 6]);
    }
  }
  // Uçan oklar: yay çizer, düştüğü yerde toprak sıçrar
  for (let i = 0; i < s.oklar.length; i += 7) {
    const f = (u - s.oklar[i + 4]) / s.oklar[i + 5]; if (f <= 0 || f > 1.35) continue;
    const x0 = s.oklar[i], y0 = s.oklar[i + 1], x1 = s.oklar[i + 2], y1 = s.oklar[i + 3], H = s.oklar[i + 6];
    if (f < 1) { const vx = (x1 - x0) * pm, vy = -(y1 - y0) * py - H * 4 * (1 - 2 * f) * pm * 0.72, l = Math.sqrt(vx * vx + vy * vy) || 1; yaz(480, 1120, 80, 40, 40, 20, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + H * 4 * f * (1 - f) * 1.036, 1.05, vx / l, vy / l, 1); }
    else yaz(592, 1120, 64, 64, 32, 50, x1, y1, 0.8 + (f - 1) * 1.6, 1, 0, 1 - (f - 1) / 0.35);
  }
  // Toz, kar, su, çakım
  for (let i = 0; i < s.toz.length; i += 6) {
    const f = (u - s.toz[i + 2]) / s.toz[i + 3]; if (f <= 0 || f >= 1) continue;
    const tr = s.toz[i + 5], b = s.toz[i + 4];
    if (tr === 5) yaz(672, 1120, 64, 64, 32, 32, s.toz[i], s.toz[i + 1] + 1.4, b * (0.5 + f), COS(f + i), SIN(f + i), 1 - f);
    else if (tr === 3) yaz(384, 1120, 96, 96, 48, 74, s.toz[i], s.toz[i + 1], b * (0.6 + f * 0.7), 1, 0, 1 - f);
    else yaz(tr * 128, 1120, 128, 128, 64, 80, s.toz[i], s.toz[i + 1] + f * 1.1, b * (0.55 + 0.75 * f), COS(i * 1.7 + f * 0.5), SIN(i * 1.7 + f * 0.5), (f < 0.2 ? f * 5 : 1 - (f - 0.2) / 0.8) * 0.62);
  }
  for (let i = 0; i < s.isaretToz.length; i += 3) { const f = (saat * 0.55 + i * 0.29) % 1; yaz(s.isaretToz[i + 2] * 128, 1120, 128, 128, 64, 80, s.isaretToz[i] + SIN(i * 3.1) * 1.8 * f, s.isaretToz[i + 1] + f * 1.4, 0.7 + 0.8 * f, 1, 0, 0.75 * SIN(f * 3.14159)); }
  if (sis > 0) for (let g = 0; g < s.gizli.length; g++) { const o = s.gizli[g] * KOVA * KOVA_BOY; for (let i = 0; i < 5; i++) yaz(256, 1120, 128, 128, 64, 64, q[o] + (i - 2) * 1.9 + 0.5 * SIN(saat * 0.5 + i * 2), q[o + 1] + (i % 2 ? 1.4 : -0.9), 1.9, COS(i * 1.3), SIN(i * 1.3), 0.95 * sis); }
  return n;
}

const yumusak = (a: number, b: number, x: number) => { "worklet"; const f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); };
/** Kamera: çarpışmada temas yerine yaklaşır, isabette sarsılır, safha biterken geri açılır. Zemin ile birlikler birlikte oynar. */
export function kameraAn(s: Sahne, zaman: number, en: number, boy: number): { x: number; y: number; k: number } {
  "worklet";
  const u = Math.max(0, Math.min(1, zaman - s.no)); if (!s.odak.length || !en) return { x: 0, y: 0, k: 1 };
  const son = s.tur === "son", pm = Math.min(en / 32, boy / 25.2), z = son ? 0.13 * yumusak(DIK_BAS, 0.95, u) : (0.1 + 0.05 * s.sarsinti) * yumusak(0.3, TEMAS + 0.03, u) * (1 - yumusak(0.6, 0.9, u));
  const fx = Math.max(-0.3 * en, Math.min(0.3 * en, s.odak[0] * pm)), fy = Math.max(-0.3 * boy, Math.min(0.3 * boy, -s.odak[1] * pm * 0.6947));
  const t0 = son ? DIK : TEMAS, vur = u > t0 && u < t0 + 0.2 ? (son ? 0.8 : s.sarsinti) * (1 - (u - t0) / 0.2) * pm * 0.2 : 0;
  return { x: -fx * z + vur * SIN(u * 210), y: -fy * z + vur * COS(u * 250), k: 1 + z };
}
// İsabet anında zaman ağırlaşır: [gerçek süre payı, sahne anı]
const AKIS_T = [0, 0.4, 0.4455, 0.6062, 0.6562, 1.1562], AKIS_U = [0, 0.4, 0.425, 0.47, 0.5, 1];
export const AGIR = 1.1562, TEMAS_ANI = 0.4364 / AGIR; // safha bu kadar uzar; çarpışma sürenin bu payında duyulur
export function akis(t: number): number { "worklet"; const x = Math.max(0, Math.min(1, t)) * AGIR; let i = 0; while (i < 4 && x > AKIS_T[i + 1]) i++; return AKIS_U[i] + (AKIS_U[i + 1] - AKIS_U[i]) * (x - AKIS_T[i]) / (AKIS_T[i + 1] - AKIS_T[i]); }

// ── Kurulum (JS) ──
const KOL_X = [-9.2, 0, 9.2];
const kis = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const ANI = (x: number, y: number, o: Partial<An> = {}): An => ({ x, y, yay: 0, dag: 0, sav: 0, don: 0, gor: 1, ...o });
interface Durum { x: number; y: number }
const kup = (v: readonly number[]) => v[0] + v[1] + v[2];

/** Grupların durduğu yer: düzen şekli gözle okunur (hilalde kanatlar önde, kamada merkez). */
function duruslar(m: Pick<Meydan, "duzen" | "dusman">, yedekKol: number | null): Durum[] {
  const on = (d: Meydan["duzen"], S: number): Durum[] => {
    const ileri = d === "hilal" ? [2.2, -0.8, 2.2] : d === "kama" ? [-1, 2.4, -1] : d === "sol" ? [1.6, 0, -0.8] : d === "sag" ? [-0.8, 0, 1.6] : [0, 0, 0];
    const kay = d === "sol" ? [0.6, 1.8, 0.6] : d === "sag" ? [-0.6, -1.8, -0.6] : [0, 0, 0];
    return [0, 1, 2].map(k => ({ x: KOL_X[k] + kay[k], y: -S * (7.6 - ileri[k]) }));
  };
  const b = on(m.duzen, 1), d = on(m.dusman, -1);
  return [...b, yedekKol === null ? { x: 0, y: -13.6 } : { x: b[yedekKol].x * 0.86, y: b[yedekKol].y - 3.4 }, ...d, { x: 0, y: 13.6 }];
}

const ADET = 44; // taraf başına figür
function figurler(m: Meydan) {
  const r = tohum(m.arazi.length * 7919 + Math.round(m.oran * 1e4) + 17), cins: number[] = [], grup: number[] = [], lx: number[] = [], ly: number[] = [], r1: number[] = [], r2: number[] = [];
  for (const t of [0, 1]) for (let k = 0; k < 4; k++) {
    const pay = PAY[t ? m.dusman : m.duzen][k], oran = t ? 1 - m.oran : m.oran, n = Math.max(4, Math.round(ADET * (k === 1 ? 1.4 : 1) * pay / 100 * kis(0.7 + 0.6 * oran, 0.8, 1.2))), S = t ? -1 : 1;
    // kanatlar ve yedek atlıdır; merkezde önde mızrak, arkada ok
    const atli = k !== 1, sira = atli ? n > 14 && k !== 3 ? 3 : 2 : n > 15 ? 4 : 3, en = Math.ceil(n / sira), ar = atli ? 1.55 : 1.3, der = atli ? 2.5 : 1.65;
    for (let i = 0; i < n; i++) {
      const s = Math.floor(i / en), bu = Math.min(en, n - s * en), a = r() * 2 - 1, b = r() * 2 - 1;
      cins.push(atli ? 0 : s >= sira - (sira > 3 ? 2 : 1) ? 2 : 1); grup.push(t * 4 + k);
      lx.push((i % en - (bu - 1) / 2) * ar + a * 0.22 + (s % 2 ? 0.35 : 0)); ly.push(S * (0.8 - s * der) + b * 0.25); r1.push(a); r2.push(b);
    }
  }
  return { cins, grup, lx, ly, r1, r2 };
}

/** Bir safhanın sekiz grup için hareket planı. `B`: duruş, `N`: safha sonunda dönülecek duruş. */
function planla(s: Safha, B: Durum[], N: Durum[], saf: boolean[]) {
  const yol: Yol[] = B.map((b, g) => ANLAR.map((u, i) => { const f = kis((u - 0.72) / 0.28, 0, 1), e = f * f * (3 - 2 * f); return ANI(b.x + (N[g].x - b.x) * e, b.y + (N[g].y - b.y) * e, { gor: saf[g] || i < 0 ? 1 : 0 }); }));
  const temas: [number, number][] = [], carpan = kis((kup(s.ver) - kup(s.al)) / 26, -1, 1), P = carpan * 3.1;
  const koy = (g: number, i: number, a: Partial<An>) => Object.assign(yol[g][i], a);
  const canli = (g: number) => saf[g] ? g : [g < 4 ? 0 : 4, g < 4 ? 1 : 5, g < 4 ? 2 : 6, g < 4 ? 3 : 7].find(x => saf[x]) ?? g;
  const S = (g: number) => g < 4 ? 1 : -1, yon = (g: number) => B[g].x < 0 ? -1 : 1;
  /** Göğüs göğüse: a saldırır, h bekler (ya da ortada buluşurlar). p>0 bizim itişimiz. */
  const vurus = (a: number, h: number, p: number, orta = false) => {
    const sa = S(a), kayb = sa * p < -0.7, ka = Math.abs(p), hx = B[h].x, gx = orta ? (B[a].x + hx) / 2 : hx, gy = orta ? -sa * 1.35 : B[h].y - sa * 2.7;
    koy(a, 1, { y: B[a].y - sa * 0.7, dag: -0.3 }); koy(a, 2, { x: B[a].x + (gx - B[a].x) * 0.4, y: B[a].y + (gy - B[a].y) * 0.42, dag: 0.15 });
    koy(a, 3, { x: gx, y: gy, sav: 1, yay: -sa * 0.35 }); koy(a, 4, { x: gx, y: gy + p * 0.6, sav: 1, dag: kayb ? 0.7 : 0.25, yay: kayb ? sa * 1.1 : -sa * 0.6 });
    koy(a, 5, kayb ? { x: (gx + B[a].x) / 2, y: gy + (B[a].y - gy) * 0.55, dag: 1.5, sav: 0 } : { x: gx, y: gy + p, sav: 1, dag: 0.35 });
    koy(a, 6, { x: gx + (N[a].x - gx) * 0.75, y: gy + (N[a].y - gy) * (kayb ? 0.95 : 0.62), dag: kayb ? 0.8 : 0.2 });
    const khed = -sa * p < -0.7; // bekleyen eziliyor
    if (orta) { koy(h, 1, { y: B[h].y + sa * 0.7, dag: -0.3 }); koy(h, 2, { x: hx + (gx - hx) * 0.4, y: B[h].y + (sa * 1.35 - B[h].y) * 0.42 }); koy(h, 3, { x: gx, y: sa * 1.35, sav: 1 }); koy(h, 4, { x: gx, y: sa * 1.35 + p * 0.6, sav: 1, dag: khed ? 0.7 : 0.25, yay: khed ? -sa * 1.1 : 0 }); koy(h, 5, khed ? { x: (gx + hx) / 2, y: (sa * 1.35 + B[h].y) / 2, dag: 1.5 } : { x: gx, y: sa * 1.35 + p, sav: 1, dag: 0.35 }); koy(h, 6, { x: gx + (N[h].x - gx) * 0.75, y: N[h].y * 0.8, dag: khed ? 0.8 : 0.2 }); }
    else {
      koy(h, 2, { dag: -0.8 }); koy(h, 3, { y: B[h].y + sa * 0.15, sav: 1, dag: -0.6, yay: -sa * 0.3 });
      koy(h, 4, { y: B[h].y + sa * (khed ? 1.2 : 0.35) + p * 0.3, sav: 1, yay: khed ? -sa * 2.2 : -sa * 0.8, dag: khed ? 0.6 : -0.3 }); // hat eğilir; ezilen açılır, dayanan toparlanır
      koy(h, 5, { y: B[h].y + sa * (khed ? 1.4 + ka : 0.1), sav: khed ? 0.6 : 0.7, yay: khed ? -sa * 1.6 : 0, dag: khed ? 1.6 : -0.2 }); koy(h, 6, { y: N[h].y + sa * (khed ? 1.3 : 0), dag: khed ? 0.9 : 0 });
    }
    temas.push([a, h]);
  };
  /** Kanat dolanır: yanından geçip içeri döner; kesilirse yarı yolda geri çekilir. */
  const sarma = (a: number, h: number, p: number, kesildi: boolean) => {
    const sa = S(a), q = yon(a), don = q * sa * 1.5;
    koy(a, 1, { x: B[a].x + q * 1.2, y: B[a].y - sa * 0.5 }); koy(a, 2, { x: q * 14, y: B[a].y + sa * 6.2, dag: 0.1, don: don * 0.1 });
    if (kesildi) { koy(a, 3, { x: q * 13.2, y: B[a].y + sa * 8.4, don: don * 0.35, sav: 1 }); koy(a, 4, { x: q * 13.4, y: B[a].y + sa * 7, sav: 1, dag: 0.9, don: don * 0.2 }); koy(a, 5, { x: q * 12.6, y: B[a].y + sa * 3, dag: 1.6 }); koy(a, 6, { x: N[a].x, y: N[a].y + sa * 0.5, dag: 0.8 }); return; }
    const ust = sa * p > 0.7, ic = B[h].x + q * 3.6, hy = [3, 4, 5].map(i => yol[h][i].y);
    koy(a, 3, { x: ic + q * 1.6, y: hy[0] + sa * 0.6, don, sav: 1 }); koy(a, 4, { x: ic - q * (ust ? 1.6 : 0), y: hy[1] + sa * 0.9, don, sav: 1, dag: 0.2 }); koy(a, 5, { x: ic - q * (ust ? 3.2 : -0.6), y: hy[2] + sa * 0.6, don, sav: 1, dag: ust ? 0.2 : 0.8 }); koy(a, 6, { x: q * 13.4, y: (B[h].y + N[a].y) / 2, don: 0, dag: 0.3 });
    koy(h, 2, { dag: -0.5 }); koy(h, 3, { don: -don * 0.3, sav: 1 }); koy(h, 4, { x: B[h].x - q * (ust ? 1.4 : 0.2), don: -don * 0.5, sav: 1, dag: ust ? 0.9 : 0, yay: ust ? -sa * 1 : 0 }); koy(h, 5, { x: B[h].x - q * (ust ? 2.6 : 0.3), y: hy[2] + sa * (ust ? 1.2 : 0), sav: 0.7, dag: ust ? 1.9 : 0.1, don: -don * 0.3 }); koy(h, 6, { dag: ust ? 0.9 : 0, y: N[h].y + sa * (ust ? 0.8 : 0) });
    temas.push([a, h]);
  };
  const { emir, niyet } = s, hd = canli(4 + s.hedef), yk = canli(4 + s.kol), kolBiz = canli(s.kol);
  const okBiz = emir === "ok", okOn = niyet === "ok";
  if (emir === "ricat") {
    // İmza hamle: ileri çık, dön, çek. Tutarsa kanatlar kapanır; tutmazsa çekiliş bozguna döner; yutmazlarsa boş dönülür.
    const tuttu = !!s.tuttu, bozgun = !tuttu && s.sonuc === "zayif";
    for (const g of [0, 1, 2]) { if (!saf[g]) continue; const kan = g !== 1, q = yon(g);
      koy(g, 1, { y: B[g].y + 2.4 }); koy(g, 2, { y: B[g].y - (kan ? 0.2 : 1.8), x: B[g].x + (kan ? q * 2.2 : 0), dag: 0.5 });
      if (tuttu) { koy(g, 3, kan ? { x: q * 9.6, y: -6.6, don: q * 1.1 } : { y: -12.4, dag: 0.6 }); koy(g, 4, kan ? { x: q * 5.4, y: -5.2, don: q * 1.5, sav: 1 } : { y: -10.6, sav: 1, dag: -0.3 }); koy(g, 5, kan ? { x: q * 3.9, y: -4.8, don: q * 1.5, sav: 1, dag: -0.2 } : { y: -9.4, sav: 1, dag: -0.4 }); koy(g, 6, kan ? { x: q * 7, y: -7, don: q * 0.4 } : { y: -8.6 }); }
      else if (bozgun) { koy(g, 3, { y: -11.4, dag: 1.2, sav: 0.6 }); koy(g, 4, { y: -13.6, x: B[g].x * 1.06, dag: 2.4 }); koy(g, 5, { y: -14.8, dag: 3 }); koy(g, 6, { y: -11.6, dag: 1.6 }); }
      else { koy(g, 3, { y: -11.8, dag: 0.6 }); koy(g, 4, { y: -12, dag: 0.1 }); koy(g, 5, { y: -11.6 }); koy(g, 6, { y: N[g].y - 1.6 }); }
    }
    if (tuttu || bozgun) for (const g of [4, 5, 6]) { if (!saf[g] || !tuttu && g !== 5 && g !== yk) continue; const cx = g === 5 ? 0 : B[g].x * 0.34;
      koy(g, 1, { y: B[g].y - 0.6 }); koy(g, 2, { x: (B[g].x + cx) / 2, y: 1.4, dag: 0.4 }); koy(g, 3, { x: cx, y: -5.6 - (bozgun ? 2.6 : 0), dag: 0.4, sav: bozgun ? 1 : 0.2 });
      if (tuttu) { koy(g, 4, { x: cx * 0.6, y: -6, sav: 1, dag: 0.5 }); koy(g, 5, { x: cx * 0.5, y: -5.4, sav: 0.8, dag: 0.9 }); koy(g, 6, { x: B[g].x * 0.6, y: 4, dag: 2 }); }
      else { koy(g, 4, { x: cx, y: -10.6, sav: 1, dag: 0.6 }); koy(g, 5, { x: cx, y: -10, sav: 0.6, dag: 0.5 }); koy(g, 6, { x: B[g].x * 0.8, y: 1, dag: 0.3 }); }
      temas.push([g, 1]); }
    else for (const g of [4, 5, 6]) if (saf[g]) { koy(g, 2, { dag: -0.7 }); koy(g, 3, { y: B[g].y - 0.9, dag: -0.8 }); koy(g, 4, { y: B[g].y - 0.9, dag: -0.8 }); }
  } else {
    // Önce düşmanın hamlesi, sonra bizimki
    if (niyet === "ricat") {
      koy(5, 1, { y: B[5].y - 4.6 }); koy(5, 2, { y: B[5].y - 1.5, dag: 0.6 }); koy(5, 3, { y: 11.4, dag: 0.7 }); koy(5, 4, { y: 13, dag: 0.4 }); koy(5, 5, { y: 12 }); koy(5, 6, { y: 9.6 });
      if (emir === "hucum") { const a = canli(1); koy(a, 1, { y: B[a].y - 0.6 }); koy(a, 2, { x: B[a].x * 0.4, y: 0.6, dag: 0.3 }); koy(a, 3, { x: 0, y: 6.8, dag: 0.5 }); koy(a, 4, { x: 0, y: 8, sav: 1, dag: 0.8 }); koy(a, 5, { x: 0, y: 6.4, sav: 1, dag: 1.4 }); koy(a, 6, { x: N[a].x * 0.6, y: -3, dag: 1.6 });
        for (const g of [4, 6]) if (saf[g]) { const q = yon(g); koy(g, 2, { x: q * 9.4, y: 7.4 }); koy(g, 3, { x: q * 5.6, y: 6.6, don: q * -1.4, sav: 1 }); koy(g, 4, { x: q * 4, y: 7, don: q * -1.5, sav: 1 }); koy(g, 5, { x: q * 3.6, y: 6.4, don: q * -1.5, sav: 1 }); koy(g, 6, { x: q * 7.4, y: 7.4 }); temas.push([g, a]); } }
    } else if (niyet === "hucum" && emir === "hucum" && s.hedef === s.kol) vurus(canli(s.hedef), hd, P, true);
    else if (niyet === "hucum") vurus(yk, emir === "kanat" && kolBiz === canli(s.hedef) ? canli(1) : kolBiz, P);
    else if (niyet === "kanat") sarma(yk === 5 || yk === 7 ? canli(4) : yk, kolBiz, P, emir === "yedek" || emir === "kanat" && s.hedef === s.kol);
    if (emir === "hucum" && niyet !== "ricat" && !(niyet === "hucum" && s.hedef === s.kol)) vurus(canli(s.hedef), hd, P);
    if (emir === "kanat") { const a = canli(s.hedef === 1 ? 0 : s.hedef); sarma(a, hd, P, s.sonuc === "zayif" || niyet === "kanat" && s.hedef === s.kol); }
    if (emir === "yedek") { const x = B[kolBiz].x, q = x < -1 ? -1 : x > 1 ? 1 : 0, y = B[kolBiz].y;
      if (niyet === "kanat") { koy(3, 1, { x: q * 1.5 }); koy(3, 2, { x: q * 6.4, y: -12 }); koy(3, 3, { x: q * 11, y: y + 0.4, sav: 1, don: q * -0.7 }); koy(3, 4, { x: q * 12, y: y + 1.6, sav: 1, don: q * -0.6 }); koy(3, 5, { x: q * 12, y: y + 2.8, sav: 0.4 }); koy(3, 6, { x: q * 10, y: y - 1 }); temas.push([yk, 3]); }
      else if (niyet === "hat" || niyet === "ricat") { // boşuna sürülen yedek: ileri atılır, ya kalkanlara dayanır ya boşluğa
        const e = canli(5), son = niyet === "hat"; koy(3, 1, { x: 4.4, y: B[3].y + 0.6 }); koy(3, 2, { x: 5.4, y: -7.4, dag: 0.2 }); koy(3, 3, { x: son ? 2 : 1, y: son ? -1.6 : 1.6, sav: son ? 0.8 : 0, dag: 0.3 }); koy(3, 4, { x: son ? 1.4 : 0.6, y: son ? -1.4 + P * 0.4 : 3, sav: son ? 0.8 : 0, dag: 0.6 }); koy(3, 5, { x: 2, y: son ? -2 : 1.8, sav: son ? 0.5 : 0, dag: 0.9 }); koy(3, 6, { x: 4.6, y: -7.2, dag: 0.4 });
        if (son) { koy(e, 2, { y: B[e].y - 3, dag: -0.7 }); koy(e, 3, { x: B[e].x * 0.4 + 0.6, y: 1.6, dag: -0.7, sav: 0.6 }); koy(e, 4, { x: B[e].x * 0.4 + 0.6, y: 1.8 + P * 0.4, dag: P > 0.7 ? 0.5 : -0.6, sav: 0.6 }); koy(e, 5, { y: 3, dag: P > 0.7 ? 0.9 : -0.5, sav: 0.4 }); koy(e, 6, { y: 6 }); temas.push([3, e]); }
      } else { koy(3, 1, { x: x * 0.1 }); koy(3, 2, { x: x * 0.55, y: -11.6 }); koy(3, 3, { x: x * 0.92, y: y - 2 }); koy(3, 4, { x, y: y + (niyet === "hucum" ? 1.2 : -1.4), sav: niyet === "hucum" ? 1 : 0 }); koy(3, 5, { x, y: y + (niyet === "hucum" ? 1.6 : -2), sav: niyet === "hucum" ? 0.6 : 0 }); koy(3, 6, { x: N[3].x, y: N[3].y + 0.6 }); } }
    if (emir === "hat" && niyet === "hat") for (const g of [1, 5]) if (saf[g]) { const k = S(g); koy(g, 1, { dag: -0.4 }); koy(g, 2, { y: -k * 4, dag: -0.6 }); koy(g, 3, { y: -k * 1.7, dag: -0.6, sav: 0.4 }); koy(g, 4, { y: -k * 1.5, dag: -0.5, sav: 0.5 }); koy(g, 5, { y: -k * 1.8, dag: -0.5, sav: 0.4 }); koy(g, 6, { y: -k * 5 }); if (g === 5) temas.push([5, 1]); }
    if (emir === "hat") for (const g of [0, 1, 2]) if (saf[g]) for (const i of [1, 2, 3, 4, 5]) if (!yol[g][i].sav && yol[g][i].dag === 0) koy(g, i, { dag: i === 1 ? -0.5 : -0.9 });
    if (niyet === "hat") for (const g of [4, 5, 6]) if (saf[g]) for (const i of [1, 2, 3]) if (!yol[g][i].sav && yol[g][i].dag === 0) koy(g, i, { dag: -0.8 });
    // Ok altında kalan hat dalgalanır, ezilirse dağılır
    if (okBiz) koy(hd, 4, { yay: yol[hd][4].yay || 0.9, dag: Math.max(yol[hd][4].dag, s.sonuc === "ustun" ? 1.3 : 0.4) }), koy(hd, 5, { dag: Math.max(yol[hd][5].dag, s.sonuc === "ustun" ? 1.5 : 0.2) });
    if (okOn) koy(kolBiz, 4, { yay: yol[kolBiz][4].yay || -0.9, dag: Math.max(yol[kolBiz][4].dag, s.sonuc === "zayif" ? 1.2 : 0.3) }), koy(kolBiz, 5, { dag: Math.max(yol[kolBiz][5].dag, s.sonuc === "zayif" ? 1.4 : 0.2) });
  }
  return { yol, temas, okBiz, okOn, hd, kolBiz, carpan };
}

const duzYol = (y: Yol[]) => y.flatMap(g => g.flatMap(a => [a.x, a.y, a.yay, a.dag, a.sav, a.don, a.gor]));
function yerAn(yol: number[], g: number, kova: number, u: number, lx: number, ly: number, r1: number, r2: number): [number, number] {
  const q: number[] = [], c = [0, 0]; kovaYaz(yol, g, kis((u - kova * 0.018) / 0.946, 0, 1), q, 0, []); figurYeri(q, 0, lx, ly, r1, r2, u, c); return [c[0], c[1]];
}

/**
 * Sahneyi kurar. `no` safha sırası; `tur` "bekle" emir beklenirken, "safha" oynarken, "son" günün akıbetinde.
 * Aynı kayıt aynı sahneyi verir; safha sonundaki yerler bir sonraki sahnenin başlangıcıdır (sıçrama yok).
 */
export function sahneKur(m: Meydan, no: number, tur: SahneTuru, o: { kis?: boolean; gizli?: number[]; isaretli?: boolean; onceki?: Sahne | null } = {}): Sahne {
  const gizli = o.gizli || [];
  const f = figurler(m), n = f.cins.length, diri = f.cins.map(() => true), ayakta = Array(8).fill(true) as boolean[], ceset: number[] = [], ilk = Array(8).fill(0) as number[];
  f.grup.forEach(g => ilk[g]++);
  let yedekKol: number | null = null, B = duruslar(m, null);
  const oyuncu = m.rol === "er" ? m.kol ?? 1 : 1, dusen: Record<number, [number, number]> = {};
  const bos = (yol: number[]): Sahne => ({ no, tur, n: 0, oyuncu: ayakta[oyuncu] ? oyuncu : [1, 0, 2, 3].find(g => ayakta[g]) ?? 3, cins: [], grup: [], lx: [], ly: [], r1: [], r2: [], ol: [], ox: [], oy: [], yol, oklar: [], toz: [], ceset, sancak: ayakta.flatMap((a, g) => a ? [1, 0, 0] : dusen[g] ? [0, ...dusen[g]] : [0, 0, 0]), okcuNisan: 0, isaretToz: [], sarsinti: 0, odak: [], dik: [], gizli });
  const doldur = (s: Sahne, ol?: number[], ox?: number[], oy?: number[]) => { for (let i = 0; i < n; i++) if (diri[i]) { s.cins.push(f.cins[i]); s.grup.push(f.grup[i]); s.lx.push(f.lx[i]); s.ly.push(f.ly[i]); s.r1.push(f.r1[i]); s.r2.push(f.r2[i]); s.ol.push(ol ? ol[i] : 9); s.ox.push(ox ? ox[i] : 0); s.oy.push(oy ? oy[i] : 0); } s.n = s.cins.length; return s; };
  const tozTur = o.kis ? 1 : 0;
  for (let k = 0; k <= no; k++) {
    const s = m.gunluk[k], son = k === no;
    if (son && tur !== "safha" || !s) break;
    const r = tohum(k * 7717 + Math.round(kup(s.ver) * 97 + kup(s.al) * 31) + 5), yk2: number | null = s.emir === "yedek" ? s.kol : yedekKol, N = duruslar(m, yk2), pl = planla(s, B, N, ayakta), yol = pl.yol;
    // Kırılan kol: çarpışmanın sonunda çözülür, dağılarak meydanı terk eder; sancağı düşer
    const kirik = [...(s.kirB || []), ...(s.kirD || []).map(x => x + 4)], ol = f.cins.map(() => 9), ox = f.cins.map(() => 0), oy = f.cins.map(() => 0);
    for (const g of kirik) { const S = g < 4 ? 1 : -1, y4 = yol[g][4]; Object.assign(yol[g][4], { dag: Math.max(1.3, y4.dag) }); yol[g][5] = ANI(y4.x * 1.05, y4.y - S * 3.2, { dag: 2.4 }); yol[g][6] = ANI(y4.x * 1.15, -S * 13, { dag: 3 }); yol[g][7] = ANI(y4.x * 1.2, -S * 27, { dag: 3.4, gor: 0 }); }
    const duz = duzYol(yol);
    if (son && o.onceki) for (let g = 0; g < 8; g++) duz[g * 8 * KANAL + 3] = o.onceki.yol[g * 8 * KANAL + 3]; // beklerken sıkışmış ya da gevşemiş saf oradan yürür
    for (let g = 0; g < 8; g++) {
      if (!ayakta[g]) continue;
      const temasli = pl.temas.some(x => x.includes(g)) || (g < 4 ? pl.okOn : pl.okBiz) || s.emir === "ricat" && !s.tuttu && s.sonuc === "zayif" && g < 4; // düşen, dövüşülen yerde düşer
      const kayip = !temasli ? 0 : g % 4 === 3 ? (g === 3 && s.emir === "yedek" ? 6 : 0) : (g < 4 ? s.al : s.ver)[g % 4], uye = f.cins.map((_, i) => i).filter(i => f.grup[i] === g && diri[i]).sort((a, b) => f.r1[a] - f.r1[b]);
      const olu = kirik.includes(g) ? Math.ceil(uye.length * 0.45) : Math.min(uye.length - 2, Math.round(ilk[g] * kayip / 78));
      for (let j = 0; j < olu; j++) { const i = uye[j], u = 0.43 + 0.24 * (j + r()) / Math.max(1, olu); ol[i] = u; [ox[i], oy[i]] = yerAn(duz, g, 0, u, f.lx[i], f.ly[i], f.r1[i], f.r2[i]); }
    }
    for (const g of kirik) { const [x, y] = yerAn(duz, g, 0, 0.6, 0, 0, 0, 0); dusen[g] = [x, y]; }
    if (son) {
      const sh = doldur(bos(duz), ol, ox, oy);
      for (const g of kirik) sh.sancak.splice(g * 3, 3, 2, ...dusen[g]);
      sh.okcuNisan = (pl.okBiz ? 1 : 0) | (pl.okOn ? 2 : 0);
      sh.sarsinti = pl.temas.length ? 0.6 + Math.abs(pl.carpan) : pl.okBiz || pl.okOn ? 0.35 : 0;
      const vurulan = pl.temas.length ? pl.temas.flat() : [...(pl.okBiz ? [pl.hd] : []), ...(pl.okOn ? [pl.kolBiz] : [])], yerler = vurulan.map(g => yerAn(duz, g, 0, TEMAS + 0.04, 0, 0, 0, 0));
      if (yerler.length) sh.odak = [0, 1].map(k => yerler.reduce((n, y) => n + y[k], 0) / yerler.length);
      // Oklar: üç yaylım, hedefin düşüş anındaki yerine
      const yaylim = (kay: number, hed: number, adet: number) => { for (let i = 0; i < adet; i++) { const t0 = 0.17 + (i % 3) * 0.07 + r() * 0.03, sure = 0.2 + r() * 0.03, h = r() < 0.72 ? hed : (kay < 4 ? 4 : 0) + Math.floor(r() * 3), [hx, hy] = yerAn(duz, h, 0, kis(t0 + sure, 0, 1), 0, 0, 0, 0), kx = B[kay].x + (r() - 0.5) * 7, ky = B[kay].y - (kay < 4 ? 2.2 : -2.2); sh.oklar.push(kx, ky, hx + (r() - 0.5) * 8, hy + (r() - 0.5) * 4.4, t0, sure, 5 + r() * 2.4); } };
      if (pl.okBiz) yaylim(ayakta[1] ? 1 : [0, 2].find(g => ayakta[g]) ?? 3, pl.hd, 30);
      if (pl.okOn) yaylim(ayakta[5] ? 5 : [4, 6].find(g => ayakta[g]) ?? 7, pl.kolBiz, 30);
      // Toz atların ardından, çakım ve toprak temas yerinden
      const hizli = [0, 1, 2, 3, 4, 5, 6, 7].filter(g => ayakta[g]);
      for (const g of hizli) for (let u = 0.08; u < 0.96; u += 0.052) { const a = yerAn(duz, g, 1, u, 0, 0, 0, 0), b = yerAn(duz, g, 1, u + 0.03, 0, 0, 0, 0), v = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03; if (v < (g % 4 === 1 ? 34 : 18) || sh.toz.length > 6 * 46) continue; const x = a[0] + (r() - 0.5) * 5, y = a[1] + (r() - 0.5) * 2; sh.toz.push(x, y, u, 0.2 + r() * 0.1, 1.05 + r() * 0.6, m.arazi === "dere" && Math.abs(y) < 2.2 ? 3 : tozTur); }
      // İsabet anı: temas hattı boyunca tek seferde kalkan toz ve çakım perdesi
      for (const [a, h] of pl.temas) { const p = yerAn(duz, a, 0, TEMAS, 0, 0, 0, 0), q = yerAn(duz, h, 0, TEMAS, 0, 0, 0, 0), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; for (let i = 0; i < 6; i++) { const k = (i - 2.5) * 1.5; sh.toz.push(x + k, y - 0.7 + (r() - 0.5) * 1.2, TEMAS - 0.005, 0.24 + r() * 0.1, 1.7 + r() * 0.7, m.arazi === "dere" && Math.abs(y) < 2.2 ? 3 : tozTur); if (i % 2) sh.toz.push(x + k * 0.8, y + (r() - 0.5), TEMAS + i * 0.004, 0.07, 1.9 + r() * 0.6, 5); } }
      for (const [a, h] of pl.temas) for (let i = 0; i < 9; i++) { const u = TEMAS + i * 0.03, p = yerAn(duz, a, 0, u, 0, 0, 0, 0), q = yerAn(duz, h, 0, u, 0, 0, 0, 0), x = (p[0] + q[0]) / 2 + (r() - 0.5) * 6.5, y = (p[1] + q[1]) / 2 + (r() - 0.5) * 1.6; if (sh.toz.length < 6 * 100) sh.toz.push(x, y, u, 0.05, 1 + r() * 0.5, 5); if (i % 3 === 0) sh.toz.push(x, y - 0.6, u, 0.26, 1.5, tozTur); }
      return sh;
    }
    for (let i = 0; i < n; i++) if (diri[i] && ol[i] < 9) { diri[i] = false; ceset.push(ox[i], oy[i], (f.grup[i] < 4 ? 0 : 3) + (f.cins[i] === 0 ? 2 : i % 2)); }
    for (const g of kirik) { ayakta[g] = false; for (let i = 0; i < n; i++) if (f.grup[i] === g) diri[i] = false; ceset.push(dusen[g][0], dusen[g][1], g < 4 ? -1 : -2); }
    yedekKol = yk2; B = N;
  }
  if (tur === "son" && m.son) {
    // Akıbet: yenilen dağılıp gider, yenen sancağını kaldırıp ilerler; gece ayırdıysa iki hat da çekilir
    const g_ = m.son.galip, yol = B.map((b, g) => { const S = g < 4 ? 1 : -1, yener = g_ === "yok" ? 0 : (g_ === "biz") === (g < 4) ? 1 : -1;
      return ANLAR.map((u): An => { const e = u * u * (3 - 2 * u); return yener > 0 ? ANI(b.x * (1 - 0.12 * e), b.y + S * 6 * e, { sav: u > 0.5 ? 0.5 : 0, gor: ayakta[g] ? 1 : 0 }) : yener < 0 ? ANI(b.x * (1 + 0.2 * e), b.y - S * 24 * e, { dag: 3.2 * Math.min(1, u * 2), gor: ayakta[g] && u < 0.99 ? 1 : 0 }) : ANI(b.x, b.y - S * 3.4 * e, { gor: ayakta[g] ? 1 : 0 }); }); }), duz = duzYol(yol), sh = doldur(bos(duz)), r = tohum(91);
    if (g_ !== "yok") for (let i = 0; i < 22; i++) { const g = (g_ === "biz" ? 4 : 0) + i % 4; if (!ayakta[g]) continue; const u = 0.06 + i * 0.034, [x, y] = yerAn(duz, g, 1, u, 0, 0, 0, 0); sh.toz.push(x + (r() - 0.5) * 6, y, u, 0.3, 1.5, tozTur); }
    if (g_ === "biz") { // yenen sancağını düşmanın bıraktığı yere diker
      const b = B[sh.oyuncu], x = b.x * 0.6, y = b.y + 6 + 5.4; sh.dik = [x, y]; sh.odak = [x, y];
      for (let i = 0; i < 9; i++) sh.toz.push(x + (i - 4) * 0.75, y - 0.5 + (r() - 0.5), DIK - 0.01, 0.3 + r() * 0.08, 1.2 + r() * 0.6, tozTur);
    }
    return sh;
  }
  const duz = duzYol(B.map((b, g) => ANLAR.map(() => ANI(b.x, b.y, { gor: ayakta[g] ? 1 : 0 })))), sh = doldur(bos(duz));
  // Okunan işaret: gerçek niyet ile öbür ihtimal aynı güçte gösterilir, hangisinin doğru olduğu sahneden sızmaz
  if (o.isaretli !== false && !m.son && no === m.gunluk.length) for (const nyt of m.isaret) {
    const kol = 4 + yukKolu(m, nyt), g = ayakta[kol] ? kol : [5, 4, 6, 7].find(x => ayakta[x]) ?? 5, q = B[g].x < 0 ? -1 : 1, kay = (o: Partial<An>, h: number) => { for (let i = 0; i < 8; i++) for (const [k, v] of Object.entries(o)) sh.yol[(h * 8 + i) * KANAL + ["x", "y", "yay", "dag", "sav", "don", "gor"].indexOf(k)] = v; };
    if (nyt === "ok") sh.okcuNisan |= 2;
    else if (nyt === "kanat") sh.isaretToz.push(q * 13.4, B[g].y - 0.6, tozTur, q * 13, B[g].y + 1.6, tozTur, q * 13.8, B[g].y + 0.4, tozTur, q * 12.6, B[g].y - 1.4, tozTur);
    else if (nyt === "hucum") sh.isaretToz.push(B[g].x - 2.4, B[g].y - 2.4, tozTur, B[g].x + 0.4, B[g].y - 2.8, tozTur, B[g].x + 2.6, B[g].y - 2.2, tozTur);
    else if (nyt === "hat") for (const h of [4, 5, 6]) kay({ dag: -0.8 }, h);
    else kay({ dag: 0.55 }, 5);
  }
  return sh;
}
