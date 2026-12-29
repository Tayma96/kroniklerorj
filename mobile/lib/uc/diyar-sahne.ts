// Diyar maketi sahnesi — saf three.js (React Native bilmez; taban.tsx çalıştırır).
// Girdi oyunun gerçek durumudur: mevsim, bulunulan yer, mülkler, kervan, cephe ve savaş hasarı.
import { BufferAttribute, BufferGeometry, Color, CustomBlending, DataTexture, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Mesh, NoColorSpace, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, type IUniform, type Texture } from "three";
import * as G from "./diyar-golge";
import { AGAC, IZGARA, YER, YOL, YUKSELTI } from "./diyar-veri";
import { coz64, tohum } from "./arac";

export interface DiyarDurum {
  mevsim: 0 | 1 | 2 | 3;                       // ilkbahar, yaz, sonbahar, kış
  ay: number;                                  // 1–12: güneşin yüksekliği ve yönü
  ev: string;                                  // oyuncunun bulunduğu yerleşim
  tonlar: readonly string[];                   // beş beyliğin rengi (BEYLIKS sırası)
  turler: Readonly<Record<string, string>>;    // yerleşim → şehir | kale | köy
  bolge: Readonly<Record<string, number>>;     // yerleşim → beylik sırası
  mulk: Readonly<Record<string, number>>;      // yerleşim → oyuncunun oradaki mülk sayısı
  kervan?: { duraklar: readonly string[]; adim: number };
  hasar: readonly number[];                    // 0–1, beylik başına savaş hasarı
  cephe: readonly number[];                    // savaşan beyliklerin sırası
  yalin?: boolean;                             // durağan resim: oyuncuya özel sancak ve halka çizilmez
}
export interface DiyarDoku { isik: Texture; ufuk: Texture; zemin: Texture; ortu: Texture; sinir: Texture; doku: Texture; arma: Texture }
export interface Bakis { x: number; z: number; uzak: number; egim: number; yon: number }
type Yolcu = { ag: Mesh; yol: number[][]; boy: number; bas: number; son: number; hiz: number };

const M_ADLAR = Object.keys(YER);
export const GENEL: Bakis = { x: 0, z: 0.25, uzak: 24.6, egim: 1.02, yon: 0 };
const kis = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

let _yuk: Uint16Array | null = null;
const yukselti = () => _yuk ?? (_yuk = new Uint16Array(coz64(YUKSELTI).buffer));
/** Kale düzlüğü: burçların oturduğu yer kale tabanına getirilir, çevresi yamaca yumuşak iner. Izgara bir kez işlenir. */
let _duz = false;
function duzle(turler: Readonly<Record<string, string>>, boylar: Record<string, number>) {
  if (_duz) return; _duz = true; const yk = yukselti(), { w, h, en, boy, tepe } = IZGARA;
  for (const ad of M_ADLAR) { if (turler[ad] !== "kale") continue; const [x, z, y] = YER[ad], R = boylar[ad], X = (x / en + 0.5) * (w - 1), Z = (z / boy + 0.5) * (h - 1), K = Math.ceil(1.4 * R / en * w);
    for (let j = Math.max(0, Math.floor(Z) - K); j <= Math.min(h - 1, Z + K); j++) for (let i = Math.max(0, Math.floor(X) - K); i <= Math.min(w - 1, X + K); i++) { const n = j * w + i; if (!yk[n]) continue; const u = Math.hypot((i - X) / (w - 1) * en, (j - Z) / (h - 1) * boy) / R, t = kis((1.18 - u) / 0.42, 0, 1), k = t * t * (3 - 2 * t) * kis((yk[n] / 65535 * tepe - 0.02) / 0.14, 0, 1); // kıyı çizgisi yerinde kalır
      yk[n] = Math.max(1, Math.round(yk[n] * (1 - k) + (y / tepe * 65535) * k)); } }
}
/** Arazinin o noktadaki yüksekliği (ızgaradan çift doğrusal). */
export function yerYuk(x: number, z: number): number {
  const y = yukselti(), { w, h, en, boy, tepe } = IZGARA; const fx = kis((x / en + 0.5) * (w - 1), 0, w - 1.001), fz = kis((z / boy + 0.5) * (h - 1), 0, h - 1.001); const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j;
  const q = (m: number, n: number) => y[n * w + m]; return ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) / 65535 * tepe;
}
/** Yol ağında iki yerleşim arasındaki en kısa yol: [x, y, z] noktaları. */
export function yolBul(a: string, b: string): number[][] {
  if (!YER[a] || !YER[b] || a === b) return [];
  const uz: Record<string, number> = { [a]: 0 }, once: Record<string, [string, number, boolean]> = {}, bitti = new Set<string>();
  const L = YOL.map(([, , p]) => { let t = 0; for (let i = 2; i < p.length; i += 2) t += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return t; });
  for (;;) {
    let s = "", en = Infinity; for (const k in uz) if (!bitti.has(k) && uz[k] < en) { en = uz[k]; s = k; }
    if (!s) return []; if (s === b) break; bitti.add(s);
    YOL.forEach(([u, v], i) => { const o = u === s ? v : v === s ? u : ""; if (o && en + L[i] < (uz[o] ?? Infinity)) { uz[o] = en + L[i]; once[o] = [s, i, u === s]; } });
  }
  const par: number[][] = []; for (let k = b; k !== a;) { const [o, i, duz] = once[k], p = YOL[i][2], q: number[][] = []; for (let j = 0; j < p.length; j += 2) q.push([p[j], p[j + 1]]); if (duz) q.reverse(); par.push(...q); k = o; }
  par.reverse();
  // sık örnekle ve araziye oturt
  const sik: number[][] = []; for (let i = 1; i < par.length; i++) { const [x0, z0] = par[i - 1], [x1, z1] = par[i], u = Math.hypot(x1 - x0, z1 - z0); if (u < 1e-4) continue; const n = Math.max(1, Math.ceil(u / 0.05)); for (let j = 0; j < n; j++) { const x = x0 + (x1 - x0) * j / n, z = z0 + (z1 - z0) * j / n; sik.push([x, yerYuk(x, z), z]); } }
  return sik;
}

// ── yapı ustası: köşe renkli kutu, kırma çatı, kubbe, kule ──
class Orgu {
  p: number[] = []; n: number[] = []; r: number[] = []; k: number[] = []; i: number[] = []; e: number[] = [];
  /** Oturduğu nokta ve uzak yarıçapı; 0 tek parça (sancak, deve). */
  kok: [number, number, number, number] = [0, 0, 0, 0];
  /** Parçanın kendi ortası, türü (0 iskelet: sur, kubbe, kule; 1 yalnız uzakta; 2 yalnız yakında), yakın/uzak yarıçap oranı. */
  ev: [number, number, number, number] = [0, 0, 0, 1];
  ucgen(a: number[], b: number[], c: number[], ra: number[], rb = ra, rc = ra, isik = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.k.push(...this.kok); this.e.push(...this.ev); this.i.push(isik); } this.r.push(...ra, ...rb, ...rc);
  }
  dort(a: number[], b: number[], c: number[], d: number[], alt: number[], ust = alt, isik = 0) { this.ucgen(a, b, c, alt, alt, ust, isik); this.ucgen(a, c, d, alt, ust, ust, isik); }
  /** Dönmüş kutu; tabanı koyu (temas gölgesi). cati: 0 düz dam, >0 kırma çatı yüksekliği. */
  kutu(x: number, z: number, en: number, boy: number, yuk: number, don: number, duvar: number[], cati: number, dam: number[], isik = 0, y0 = -0.03) {
    const c = Math.cos(don), s = Math.sin(don), q = (a: number, y: number, b: number) => [x + a * c - b * s, y, z + a * s + b * c]; const e = en / 2, b = boy / 2, al = duvar.map((v) => v * 0.45), y1 = y0 + yuk + 0.03;
    const A = [q(-e, y0, b), q(e, y0, b), q(e, y0, -b), q(-e, y0, -b)], U = [q(-e, y1, b), q(e, y1, b), q(e, y1, -b), q(-e, y1, -b)];
    for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; this.dort(A[j], A[j2], U[j2], U[j], al, duvar); }
    if (isik) { const h0 = y0 + 0.03 + yuk * 0.32, h1 = h0 + yuk * 0.34, pr = [0.3, 0.12, 0.03]; // her cephede bir pencere: harita hangi yöne çevrilirse çevrilsin ışık görünür
      for (let j = 0; j < 4; j++) { const [ax, az, bx, bz] = [[-e, b, e, b], [e, b, e, -b], [e, -b, -e, -b], [-e, -b, -e, b]][j], m = 0.34 + 0.12 * ((j * 7 + ((isik * 97) | 0)) % 3), w = 0.15, dx_ = bx - ax, dz_ = bz - az, l = Math.hypot(dx_, dz_), nx = dz_ / l * -0.0016, nz = dx_ / l * 0.0016, P = (t: number, y: number) => q(ax + dx_ * t + nx, y, az + dz_ * t + nz); this.dort(P(m - w, h0), P(m + w, h0), P(m + w, h1), P(m - w, h1), pr, pr, isik); } }
    if (cati > 0) { const t = 1.14, V = [q(-e * t, y1, b * t), q(e * t, y1, b * t), q(e * t, y1, -b * t), q(-e * t, y1, -b * t)], m0 = q(-e * 0.45, y1 + cati, 0), m1 = q(e * 0.45, y1 + cati, 0), kd = dam.map((v) => v * 0.8); this.dort(V[0], V[1], m1, m0, kd, dam); this.dort(V[2], V[3], m0, m1, kd, dam); this.ucgen(V[1], V[2], m1, kd, kd, dam); this.ucgen(V[3], V[0], m0, kd, kd, dam); }
    else { const g = 0.86, ic = [q(-e * g, y1 - 0.004, b * g), q(e * g, y1 - 0.004, b * g), q(e * g, y1 - 0.004, -b * g), q(-e * g, y1 - 0.004, -b * g)], kr = duvar.map((v) => v * 1.12); for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; this.dort(U[j], U[j2], ic[j2], ic[j], kr); } this.dort(ic[0], ic[1], ic[2], ic[3], dam); }
  }
  /** Dönel yüzey: [yarıçap, yükseklik] profili. */
  donel(x: number, z: number, prof: number[][], kenar: number, renk: number[] | ((j: number) => number[])) {
    for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], c = typeof renk === "function" ? renk(j) : renk, al = j === 1 ? c.map((v) => v * 0.5) : c;
      for (let m = 0; m < kenar; m++) { const a = (m / kenar) * 6.28318, b = ((m + 1) / kenar) * 6.28318, P = (r: number, y: number, t: number) => [x + r * Math.sin(t), y, z + r * Math.cos(t)]; if (r0 > 1e-5) this.ucgen(P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), al, al, c); if (r1 > 1e-5) this.ucgen(P(r0, y0, a), P(r1, y1, b), P(r1, y1, a), al, c, c); } }
  }
  ag(mat: ShaderMaterial) { const g = new BufferGeometry(), f = (a: number[], n: number) => new BufferAttribute(new Float32Array(a), n); g.setAttribute("position", f(this.p, 3)); g.setAttribute("normal", f(this.n, 3)); g.setAttribute("aRenk", f(this.r, 3)); g.setAttribute("aKok", f(this.k, 4)); g.setAttribute("aEv", f(this.e, 4)); g.setAttribute("aIsik", f(this.i, 1)); const m = new Mesh(g, mat); m.frustumCulled = false; return m; }
}
const TAS = [0.40, 0.315, 0.225], DAM = [0.250, 0.130, 0.075], KIREMIT = [0.250, 0.044, 0.018], AHSAP = [0.17, 0.10, 0.055];
/** Çatı koyu sıcak kiremit, duvar açık kireç: kum rengi toprağın iki yanına düşer, küçük boyda da ayrılır. */
const KIREC = [0.80, 0.72, 0.60], TASA = [0.86, 0.79, 0.68], KURSUNA = [0.040, 0.120, 0.150]; const BASKENT = new Set(["Demirhan", "Yenişehir", "Gümüşhisar", "Akşehir", "Beyşehir"]);

/** Yerleşimin yarıçapı (birim), uzak ve yakın bakışta; komşusuna değecekse ikisi birden küçülür. */
const UZAK_R: Record<string, number> = { "şehir": 0.50, "kale": 0.36, "köy": 0.32 }, YAKIN_R: Record<string, number> = { "şehir": 0.42, "kale": 0.28, "köy": 0.25 };
function boyKur(turler: Readonly<Record<string, string>>, olcu: Record<string, number>, pay: number): Record<string, number> {
  const R: Record<string, number> = {}; for (const a of M_ADLAR) R[a] = olcu[turler[a] ?? "köy"] * (BASKENT.has(a) ? 1.16 : 1);
  for (let t = 0; t < 4; t++) for (const a of M_ADLAR) for (const b of M_ADLAR) if (a < b) { const u = Math.hypot(YER[a][0] - YER[b][0], YER[a][1] - YER[b][1]) * pay, k = u / (R[a] + R[b]); if (k < 1) { R[a] *= k; R[b] *= k; } }
  return R;
}
/** Bir yerleşim: iskeleti (şehirde sur + kubbe + minare, kalede burç + iç kule) her uzaklıkta AYNI ağdır, kamera yaklaşınca yalnız ölçüsü değişir.
 *  Uzakta içinde az ve iri çatı (U), yakında ev ev mahalle ve sur dişleri (Y) vardır; her biri kendi yerinde büyür ya da söner. Ölçüler yarıçapa göredir. */
function yerlesimKur(I: Orgu, U: Orgu, Y: Orgu, ad: string, tur: string, R: number, Rn: number) {
  const [x, z, y] = YER[ad], r = tohum(ad + "u"), ry = tohum(ad), bas = BASKENT.has(ad), sehir = tur === "şehir"; for (const o of [I, U, Y]) { o.kok = [x, y, z, R]; o.ev = [0, 0, 0, Rn / R]; }
  const oynat = (c: number[], m = 0.12, q = r) => { const k = 1 - m / 2 + q() * m; return c.map((v) => v * k); };
  const yb = r() * 3.14, yc = Math.cos(yb), ys = Math.sin(yb), ez = sehir ? 0.78 : 1, yer = (a: number, u: number) => { const p = Math.cos(a) * u * 1.04, q = Math.sin(a) * u * ez; return [p * yc - q * ys, p * ys + q * yc]; }; // şehir yuvarlak değil, arazisine göre uzar
  const iri = (a: number, u: number, e: number, h: number) => { const [X, Z] = yer(a, u); U.ev = [X, Z, 1, Rn / R]; U.kutu(X, Z, e, e * (0.58 + r() * 0.26), h, r() * 3.1, oynat(KIREC), h * 0.72, oynat(r() < 0.8 ? KIREMIT : DAM, 0.4), 0.6 + r() * 0.4); };
  const zemin = (X: number, Z: number) => kis((yerYuk(x + X * Rn, z + Z * Rn) - y) / Rn / 0.86, -0.9, 0.1); // yapının altındaki toprak: temel yamaca göre iner
  const burc = (cx: number, cz: number, q: number, h: number, kulah: number, y0 = zemin(cx, cz) - 0.07) => I.donel(cx, cz, kulah ? [[q, y0], [q * 0.92, h], [q * 1.22, h + 0.01], [0, h + kulah]] : [[q, y0], [q * 0.9, h], [q * 1.14, h + 0.02], [q * 1.14, h + 0.07], [0, h + 0.05]], 6, (j) => j < (kulah ? 2 : 4) ? TASA : kulah ? KIREMIT : DAM);
  const dolu: number[][] = []; // yakın evlerin girmeyeceği yerler: [x, z, yarıçap]
  const sur = (q: number, n: number, h: number, en: number, kr: number, kh: number, kulah: number) => { const P = Array.from({ length: n }, (_, j) => { const a = (j / n) * 6.283 + 0.35, u = q * (0.90 + r() * 0.2); return yer(a, u); });
    P.forEach((a, j) => { const b = P[(j + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.hypot(dx, dz), yon = Math.atan2(dz, dx); const y0 = Math.min(zemin(a[0], a[1]), zemin(b[0], b[1]), zemin((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) - 0.03; I.kutu((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, u, en, h - 0.03 - y0, yon, oynat(TASA, 0.08), 0, TASA, 0, y0); burc(a[0], a[1], kr, kh, kulah);
      for (let m = 0; m <= 8; m++) dolu.push([a[0] + dx * m / 8, a[1] + dz * m / 8, en * 0.5]); dolu.push([a[0], a[1], kr]);
      const dis = Math.max(2, Math.round(u / 0.13)); for (let m = 0; m < dis; m++) { const t = (m + 0.5) / dis, X = a[0] + dx * t, Z = a[1] + dz * t; Y.ev = [X, Z, 2, Rn / R]; Y.kutu(X, Z, u / dis * 0.5, en * 0.9, 0.05, yon, TASA, 0, TASA, 0, h - 0.03); } }); };
  const minare = (cx: number, cz: number, h: number) => { I.donel(cx, cz, [[0.050, -0.05], [0.042, h * 0.70], [0.075, h * 0.72], [0.042, h * 0.78], [0, h]], 6, (j) => j === 4 ? KURSUNA : KIREC); dolu.push([cx, cz, 0.05]); };
  const cami = (o: Orgu, cx: number, cz: number, b: number, yan: number) => { o.kutu(cx, cz, b, b, b * 0.50, 0.2, KIREC, 0, DAM, 0.9); const K: number[][] = [[b * 0.56, b * 0.46], [b * 0.56, b * 0.67]]; for (let j = 0; j <= 4; j++) K.push([Math.cos(j / 4 * 1.5708) * b * 0.56, b * 0.67 + Math.sin(j / 4 * 1.5708) * b * 0.56]); o.donel(cx, cz, K, yan, (j) => j < 2 ? KIREC : KURSUNA); dolu.push([cx, cz, b * 0.62]); };
  // yakın mahalle: evler birbirine ve sura girmez, sırtını kabaca merkeze verir
  const evler = (n: number, u0: number, u1: number, by: number) => { for (let t = 0, k = 0; k < n && t < n * 16; t++) { const a = ry() * 6.283, [X, Z] = yer(a, u0 + (u1 - u0) * Math.sqrt(ry())), e = by * (0.80 + ry() * 0.5); if (dolu.some((d) => Math.hypot(d[0] - X, d[1] - Z) < d[2] + e * 0.56)) continue; const dy = zemin(X, Z); if (dy < -0.15) continue; dolu.push([X, Z, e * 0.52]); k++; // sarp yere ev konmaz
    Y.ev = [X, Z, 2, Rn / R]; Y.kutu(X, Z, e, e * (0.64 + ry() * 0.22), by * (ry() < 0.3 ? 0.92 : 0.62), Math.round(a * 4 / 6.283) * 1.571 + (ry() - 0.5) * 0.7, oynat(KIREC, 0.2, ry), by * 0.46, oynat(ry() < 0.88 ? KIREMIT : DAM, 0.4, ry), ry() < 0.6 ? 0.55 + ry() * 0.45 : 0, dy - 0.05); } };
  if (sehir) {
    sur(0.86, 8, 0.17, 0.085, 0.092, 0.25, 0); cami(I, 0, -0.06, 0.46, 12); minare(0.34, 0.06, bas ? 1.25 : 1.05); if (bas) minare(-0.34, 0.06, 1.25);
    for (let j = 0; j < 8; j++) iri(j / 8 * 6.283 + r() * 0.5, 0.48 + r() * 0.20, 0.25 + r() * 0.17, 0.12 + r() * 0.08);
    { const [X, Z] = yer(2.2, 0.56); Y.ev = [X, Z, 2, Rn / R]; cami(Y, X, Z, 0.17, 8); } evler(24, 0.30, 0.76, 0.155); evler(8, 1.02, 1.26, 0.15);
  } else if (tur === "kale") {
    sur(0.66, 5, 0.30, 0.10, 0.15, 0.50, 0.24); I.kutu(-0.06, 0, 0.46, 0.44, bas ? 0.86 : 0.74, 0.35, TASA, 0.30, KIREMIT, 1); burc(0.20, -0.16, 0.17, bas ? 1.22 : 1.06, 0.38); if (bas) burc(-0.30, 0.16, 0.14, 1.02, 0.32); dolu.push([0, 0, 0.42]);
    evler(6, 0.92, 1.24, 0.19);
  } else {
    const a0 = r() * 6.283; for (let j = 0; j < 4; j++) iri(a0 + j * 1.571 + r() * 0.35, 0.56, 0.44 + r() * 0.12, 0.27 + r() * 0.05); iri(a0, 0.04, 0.52, 0.36);
    if (ry() < 0.6) { const a = ry() * 6.28, X = Math.cos(a) * 0.9, Z = Math.sin(a) * 0.9; Y.ev = [X, Z, 2, Rn / R]; Y.donel(X, Z, [[0.11, -0.05], [0.09, 0.32], [0.12, 0.33], [0, 0.52]], 7, (j) => j > 2 ? AHSAP : KIREC); dolu.push([X, Z, 0.12]); }
    evler(9, 0.05, 0.90, 0.315);
  }
}
function deve(o: Orgu, dx: number, yuk: number[]) { // yan duruş +x; 0.13 birim boy
  const D = [0.40, 0.26, 0.135], K = [0.28, 0.17, 0.085], s = 0.62; const el = (x: number, y: number, z: number, a: number, b: number, c: number, r: number[]) => { const n = 7, m = 4, P = (i: number, j: number) => { const t = (i / n) * 6.2832, f = (j / m) * 3.1416; return [dx + s * (x + a * Math.cos(t) * Math.sin(f)), s * (y + b * Math.cos(f)), s * (z - c * Math.sin(t) * Math.sin(f))]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const alt = r.map((v) => v * (1 - 0.35 * (j / m))); if (j < m - 1) o.ucgen(P(i, j), P(i, j + 1), P(i + 1, j + 1), r, alt, alt); if (j > 0) o.ucgen(P(i, j), P(i + 1, j + 1), P(i + 1, j), r, alt, r); } };
  el(0, 0.105, 0, 0.066, 0.036, 0.031, D); el(0, 0.140, 0, 0.026, 0.026, 0.020, K); el(0.076, 0.122, 0, 0.032, 0.014, 0.013, D); el(0.098, 0.156, 0, 0.012, 0.036, 0.011, D); el(0.117, 0.188, 0, 0.022, 0.011, 0.011, D);
  el(0.0, 0.110, 0.034, 0.034, 0.026, 0.016, yuk); el(0.0, 0.110, -0.034, 0.034, 0.026, 0.016, yuk); for (const [a, b] of [[0.044, 0.016], [0.044, -0.016], [-0.044, 0.016], [-0.044, -0.016]]) o.donel(dx + a * s, b * s, [[0.0075 * s, 0], [0.006 * s, 0.05 * s], [0.010 * s, 0.095 * s]], 5, K);
}

/** Yerleşim izi: R en yakın yerleşime uzaklık (1.5 birimde doyar), G uzak, B yakın yarıçap. Zemin gölgesi ve boya maskesi bundan okunur. */
function yerDoku(boylar: Record<string, number>, yakinlar: Record<string, number>): DataTexture {
  const w = 384, h = 256, v = new Uint8Array(w * h * 4).fill(255), en = new Float32Array(w * h).fill(9);
  for (const ad of M_ADLAR) { const [x, z] = YER[ad], X = (x / IZGARA.en + 0.5) * w - 0.5, Z = (z / IZGARA.boy + 0.5) * h - 0.5, K = Math.ceil(1.5 * w / IZGARA.en); for (let j = Math.max(0, (Z | 0) - K); j <= Math.min(h - 1, (Z | 0) + K); j++) for (let i = Math.max(0, (X | 0) - K); i <= Math.min(w - 1, (X | 0) + K); i++) { const u = Math.hypot((i - X) / w * IZGARA.en, (j - Z) / h * IZGARA.boy), n = j * w + i, g = u / boylar[ad]; if (g >= en[n]) continue; en[n] = g; v[n * 4] = Math.min(255, u * 170); v[n * 4 + 1] = boylar[ad] * 255; v[n * 4 + 2] = yakinlar[ad] * 255; } }
  const t = new DataTexture(v, w, h, RGBAFormat, UnsignedByteType); t.colorSpace = NoColorSpace; t.magFilter = t.minFilter = LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}

export function diyarKur(doku: DiyarDoku, d: DiyarDurum) {
  const sahne = new Scene(), kamera = new PerspectiveCamera(28, 1, 1, 90), agac = coz64(AGAC), yk = yukselti(); const evYer = YER[d.ev] ?? YER.Demirhan;
  const mv = [0, 0, 0, 0]; mv[d.mevsim] = 1;
  const ort: Record<string, IUniform> = { tIsik: { value: doku.isik }, tZemin: { value: doku.zemin }, tOrtu: { value: doku.ortu }, tSinir: { value: doku.sinir }, tDoku: { value: doku.doku }, tUfuk: { value: doku.ufuk }, uGun: { value: new Vector3() }, uGunR: { value: new Vector3() }, uGokR: { value: new Vector3() }, uUfuk: { value: new Vector2() }, uGece: { value: 0 }, uFener: { value: [new Vector4(), new Vector4(), new Vector4()] }, uBak: { value: new Vector2() }, uMevsim: { value: new Vector4(...mv) }, uT: { value: 0 }, uYar: { value: 0 }, uBulut: { value: [0.85, 0.55, 0.95, 1][d.mevsim] }, uYakin: { value: 0 }, uEv: { value: { x: evYer[0], y: evYer[1] } }, uGoz: { value: kamera.position } };
  const mat = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform> = {}, ek: object = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...ort, ...uniforms }, ...ek });
  const saydam = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor };
  const ekle = (m: Mesh, sira = 0) => { m.frustumCulled = false; m.renderOrder = sira; sahne.add(m); return m; };
  const boylar = boyKur(d.turler, UZAK_R, 1.10), yakinlar = boyKur(d.turler, YAKIN_R, 0.92); ort.tYer = { value: yerDoku(boylar, yakinlar) }; duzle(d.turler, boylar);
  const uSecili = { value: -1 }, uSec = { value: 0 }; const lin = (h: string) => new Color(h); // Color sRGB → doğrusal

  // ── arazi ──
  { const { w, h, en, boy, tepe } = IZGARA, no = new Int32Array(w * h).fill(-1), p: number[] = [], ix: number[] = []; const kose = (i: number) => { if (no[i] < 0) { no[i] = p.length / 3; const x = i % w, z = (i / w) | 0; p.push((x / (w - 1) - 0.5) * en, yk[i] ? yk[i] / 65535 * tepe : -0.05, (z / (h - 1) - 0.5) * boy); } return no[i]; };
    for (let z = 0; z < h - 1; z++) for (let x = 0; x < w - 1; x++) { const a = z * w + x, b = a + 1, c = a + w, e = c + 1; if (!yk[a] && !yk[b] && !yk[c] && !yk[e]) continue; const A = kose(a), B = kose(b), C = kose(c), E = kose(e); if (Math.abs(yk[a] - yk[e]) < Math.abs(yk[b] - yk[c])) ix.push(A, C, E, A, E, B); else ix.push(A, C, B, B, C, E); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setIndex(new BufferAttribute(p.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1));
    ekle(new Mesh(g, mat(G.ARAZI_V, G.ARAZI_F, { uTon: { value: d.tonlar.map((t) => { const c = lin(t); return new Vector3(c.r, c.g, c.b); }) }, uHasar: { value: [...d.hasar] }, uSecili, uSec })), 1); }
  { const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-30, 0, -26, -30, 0, 20, 30, 0, 20, -30, 0, -26, 30, 0, 20, 30, 0, -26]), 3)); ekle(new Mesh(g, mat(G.DENIZ_V, G.DENIZ_F)), 0); }

  // ── yerleşimler ──
  const yapiMat = mat(G.YAPI_V, G.YAPI_F); let katman = () => {}; // sıra: yakın evler, iskelet, uzak çatılar; görünmeyen uç çizilmez
  { const I = new Orgu(), U = new Orgu(), Y = new Orgu(); for (const ad of M_ADLAR) yerlesimKur(I, U, Y, ad, d.turler[ad] ?? "köy", boylar[ad], yakinlar[ad]); const y1 = Y.i.length, i1 = y1 + I.i.length, hep = i1 + U.i.length; for (const o of [I, U]) for (const n of ["p", "n", "r", "k", "i", "e"] as const) Y[n] = Y[n].concat(o[n]);
    const m = ekle(Y.ag(yapiMat), 2); katman = () => { const y = ort.uYakin.value, a = y <= 0.10 ? y1 : 0; m.geometry.setDrawRange(a, (y >= 0.65 ? i1 : hep) - a); }; }

  // ── ağaçlar: iki yerleşim katmanı birlikteyken seyrelir (üçgen bütçesi) ──
  { const a16 = new Uint16Array(agac.buffer), n = a16.length / 2, yer = new Float32Array(n * 4), r = tohum("orman"); for (let i = 0; i < n; i++) { const x = (a16[i * 2] / 65535 - 0.5) * IZGARA.en, z = (a16[i * 2 + 1] / 65535 - 0.5) * IZGARA.boy; yer.set([x, yerYuk(x, z) - 0.006, z, 0.030 + r() * r() * 0.038], i * 4); }
    const P: number[] = [], N: number[] = []; const koni = (r0: number, y0: number, y1: number) => { for (let j = 0; j < 5; j++) { const a = j / 5 * 6.2832 + y0, b = (j + 1) / 5 * 6.2832 + y0; P.push(r0 * Math.sin(a), y0, r0 * Math.cos(a), r0 * Math.sin(b), y0, r0 * Math.cos(b), 0, y1, 0); for (const t of [a, b, (a + b) / 2]) N.push(Math.sin(t) * 0.8, 0.6, Math.cos(t) * 0.8); } }; koni(0.46, 0, 0.95); koni(0.32, 0.5, 1.45);
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3)); g.setAttribute("aYer", new InstancedBufferAttribute(yer, 4)); g.instanceCount = n; const m = ekle(new Mesh(g, mat(G.AGAC_V, G.AGAC_F)), 2), once = katman; katman = () => { once(); const y = ort.uYakin.value; m.visible = y > 0; g.instanceCount = Math.round(n * (0.49 + 0.27 * kis((y - 0.66) / 0.16, 0, 1))); }; }

  // ── sancak: oyuncunun bulunduğu yer ──
  const sancakYer = new Vector3(evYer[0], evYer[2], evYer[1]); const uBoy = { value: 1 };
  if (!d.yalin) { const o = new Orgu(); o.kok = [evYer[0], evYer[2], evYer[1], 0]; o.donel(0, 0, [[0.009, -0.02], [0.007, 0.66], [0.016, 0.668], [0.012, 0.69], [0, 0.735]], 6, (j) => j < 2 ? AHSAP : [0.75, 0.48, 0.14]); ekle(o.ag(yapiMat), 3);
    const g = new BufferGeometry(), nx = 12, ny = 3, p: number[] = [], u: number[] = [], ix: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(i / nx * 0.56, 0.64 - j / ny * 0.30, 0); u.push(i / nx, j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); const c = new Color(0.30, 0.035, 0.028); ekle(new Mesh(g, mat(G.SANCAK_V, G.SANCAK_F, { tArma: { value: doku.arma }, uRenk: { value: new Vector3(c.r, c.g, c.b) }, uYer: { value: sancakYer }, uBoy }, { side: DoubleSide })), 3); }

  // ── ışıklar, duman, köz ──
  { const m: number[] = [], rk: number[] = [], ay: number[] = []; const parca = (x: number, y: number, z: number, c: number[], tur: number, boy: number, ev: number, guc: number) => { m.push(x, y, z); rk.push(...c); ay.push(tur, boy, ev, guc); }; const r = tohum("isik");
    for (const ad of M_ADLAR) { const [x, z, y] = YER[ad], t = d.turler[ad]; parca(x, y + 0.05, z, [1, 0.56, 0.20], 0, t === "şehir" ? 0.62 : t === "kale" ? 0.42 : 0.36, r(), t === "şehir" ? 0.42 : 0.30); const mk = Math.min(4, d.mulk[ad] ?? 0); for (let i = 0; i < mk; i++) { const a = i * 1.7 + 0.6; parca(x + Math.cos(a) * 0.13, y + 0.10, z + Math.sin(a) * 0.13, [1, 0.78, 0.36], 0, 0.20, r(), 1.5); } }
    // bacadan ince duman: soğukta her evden, yazın birkaç ocaktan
    const baca = d.mevsim === 3 ? 3 : d.mevsim === 1 ? 1 : 2; for (const ad of M_ADLAR) { const [x, z, y] = YER[ad], t = d.turler[ad]; for (let k = 0; k < (t === "şehir" ? baca + 1 : Math.max(1, baca - 1)); k++) { const a = r() * 6.28, u = t === "şehir" ? 0.15 : 0.09, ev = r(); for (let i = 0; i < 5; i++) parca(x + Math.cos(a) * u, y + 0.045, z + Math.sin(a) * u, [1, 1, 1], 4, 0.034, i / 5 + ev, 0.8); } }
    for (let i = 0; i < 3; i++) parca(i, 0, 0, [1, 0.60, 0.22], 5, 0.30, i * 0.3, 1.5); // kervan fenerleri
    if (!d.yalin) { parca(evYer[0], evYer[2], evYer[1], [1, 0.74, 0.30], 3, 0.46, 0, 0.9); parca(evYer[0], evYer[2] + 0.12, evYer[1], [1, 0.66, 0.26], 0, 1.05, 0.2, 0.42); }
    // cephe: savaşan beyliklerin kale ve köylerinden yükselen duman; ağır hasarda ince tüten yurt
    const bolge = (i: number) => M_ADLAR.filter((ad) => d.bolge[ad] === i);
    const yangin = (ad: string, g: number, kal: number) => { const [x, z, y] = YER[ad], a = r() * 6.28, X = x + Math.cos(a) * 0.16, Z = z + Math.sin(a) * 0.12; for (let i = 0; i < 16; i++) parca(X, y + 0.03, Z, [1, 1, 1], 1, kal, i / 16 + r() * 0.03, g); parca(X, y + 0.06, Z, [1, 0.36, 0.08], 0, 0.55 * kal + 0.2, r(), 1.5 * g); for (let i = 0; i < 9; i++) parca(X, y + 0.04, Z, [1, 1, 1], 2, 0.014, r(), g); };
    d.cephe.forEach((b, s) => { bolge(b).filter((ad) => ad !== d.ev).sort((p, q) => (d.turler[p] === "kale" ? 0 : 1) - (d.turler[q] === "kale" ? 0 : 1)).slice(0, s ? 4 : 2).forEach((ad) => yangin(ad, 1, 0.72)); });
    d.hasar.forEach((h, b) => { if (h > 0.12 && !d.cephe.includes(b)) bolge(b).slice(0, h > 0.35 ? 3 : 1).forEach((ad) => yangin(ad, 0.55, 0.42)); });
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute("aMerkez", new InstancedBufferAttribute(new Float32Array(m), 3)); g.setAttribute("aRenk", new InstancedBufferAttribute(new Float32Array(rk), 3)); g.setAttribute("aAyar", new InstancedBufferAttribute(new Float32Array(ay), 4)); g.instanceCount = m.length / 3; ekle(new Mesh(g, mat(G.PARCA_V, G.PARCA_F, {}, { ...saydam, side: DoubleSide })), 6); }

  // ── bulut kabukları ──
  { const p: number[] = [], k: number[] = []; for (let i = 0; i < 5; i++) { const y = 1.86 + i * 0.075, t = i / 4; for (const [x, z] of [[-8.2, -6], [-8.2, 6], [8.2, 6], [-8.2, -6], [8.2, 6], [8.2, -6]]) { p.push(x, y, z); k.push(t); } } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("aKat", new BufferAttribute(new Float32Array(k), 1)); ekle(new Mesh(g, mat(G.BULUT_V, G.BULUT_F, {}, { transparent: true, depthWrite: false })), 8); }

  // ── kervanlar: oyuncununki izli ve fenerli, bir de ana yolda gelip geçen ──
  const yolcular: Yolcu[] = []; const YUKLER = [[0.36, 0.05, 0.035], [0.05, 0.13, 0.20], [0.42, 0.25, 0.06], [0.10, 0.16, 0.07]];
  const uBoyK = { value: 1 }; const deveMat = new ShaderMaterial({ vertexShader: G.YAPI_V.replace("vec3 q =", "float ad_ = sin(uT * 5.0 + aKok.y * 9.0) * 0.004; vec3 q =").replace("vec3(aKok.x, aKok.y * k, aKok.z) + kat(position) * gec(0.55, 1.0, k)", "(modelMatrix * vec4(position + vec3(0.0, ad_, 0.0), 1.0)).xyz").replace("float k = yuksel(aKok.xz);", "vec3 kk = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = yuksel(kk.xz);").replace("vN = normal", "vN = normalize(mat3(modelMatrix) * normal)").replace("uvAl(aKok.xz)", "uvAl(kk.xz)"), fragmentShader: G.YAPI_F, uniforms: ort });
  const deveAglari: { ag: Mesh; y: Yolcu; sira: number }[] = [];
  const kervanKur = (yol: number[][], bas: number, son: number, hiz: number, n: number) => { if (yol.length < 8) return; let ilk: Yolcu | null = null; for (let i = 0; i < n; i++) { const o = new Orgu(); o.kok = [0, i, 0, 0]; deve(o, 0, YUKLER[i % 4]); const ag = ekle(o.ag(deveMat), 3); const y: Yolcu = ilk ?? { ag, yol, boy: yol.length - 1, bas, son, hiz }; ilk ??= y; deveAglari.push({ ag, y, sira: i }); } yolcular.push(ilk!); };
  if (d.kervan && d.kervan.duraklar.length > 1) {
    const D = d.kervan.duraklar, iz: number[][] = []; let bas = 0, son = 0; for (let i = 1; i < D.length; i++) { if (i === Math.min(D.length - 1, d.kervan.adim + 1)) bas = iz.length; iz.push(...yolBul(D[i - 1], D[i])); if (i === Math.min(D.length - 1, d.kervan.adim + 1)) son = iz.length - 1; }
    if (iz.length > 8) { const p: number[] = [], b: number[] = []; let top = 0; for (let i = 0; i < iz.length - 1; i++) { const a = iz[i], c = iz[i + 1], u = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1e-4; if (u > 0.4) continue; const nx = -(c[2] - a[2]) / u * 0.021, nz = (c[0] - a[0]) / u * 0.021, Y = (q: number[]) => q[1]; p.push(a[0] - nx, Y(a), a[2] - nz, a[0] + nx, Y(a), a[2] + nz, c[0] + nx, Y(c), c[2] + nz, a[0] - nx, Y(a), a[2] - nz, c[0] + nx, Y(c), c[2] + nz, c[0] - nx, Y(c), c[2] - nz); b.push(top, top, top + u, top, top + u, top + u); top += u; } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); g.setAttribute("aBoy", new BufferAttribute(new Float32Array(b), 1)); ekle(new Mesh(g, mat(G.IZ_V, G.IZ_F, {}, { ...saydam, side: DoubleSide })), 4); }
    kervanKur(iz, bas, son, 0.075, 5);
  }
  { const iz = yolBul("Yenişehir", "Gümüşhisar"); kervanKur(iz, 0, iz.length - 1, 0.05, 3); }

  // ── güneş: oyunun ayına göre açı; haritaya bakıp dokunmayana akşam çöker (0 gündüz → 1 gece), dokununca gün döner ──
  let aksam = 0, bosta = 0; const yil = Math.cos((d.ay - 6.3) / 12 * 6.2832), ALT = 31 + 12 * yil, YON = 38.5 + 9.5 * yil; const ara = (a: number, b: number, v: number) => { const q = kis((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  const isikKur = () => { const b = ara(0, 0.62, aksam), sonra = ara(0.50, 0.80, aksam), g = ara(0.42, 0.95, aksam), al = (ALT + (3.5 - ALT) * b) * 0.0174533, yn = YON + (8 - YON) * b, yr = yn * 0.0174533, guc = (1 - sonra) * (1.10 - 0.10 * yil + 0.25 * b);
    ort.uGun.value.set(-Math.cos(yr) * Math.cos(al), Math.sin(al), -Math.sin(yr) * Math.cos(al)); ort.uUfuk.value.set(kis((yn - 4) / 26, 0, 2), Math.tan(al)); ort.uGece.value = g;
    const sg = 0.5 - 0.5 * yil; ort.uGunR.value.set(guc, guc * (0.645 + 0.050 * sg - 0.27 * b), guc * (0.330 + 0.110 * sg - 0.21 * b)); ort.uGokR.value.set(0.25 + 0.06 * b - 0.235 * g, 0.36 - 0.06 * b - 0.205 * g, 0.58 - 0.05 * b - 0.27 * g); };
  isikKur();
  // ── kamera ──
  const bak: Bakis = { ...GENEL }, hedef: Bakis = { ...GENEL }; let oran = 1, uzCarp = 1; let secHedef = -1, yarHedef = 1; let t = 0, giris = -1; const gc = new Vector3();
  const yerlestir = () => { const u = bak.uzak * uzCarp, y0 = 0.35 * (1 - (bak.uzak - 5) / 25); kamera.position.set(bak.x + Math.sin(bak.yon) * Math.cos(bak.egim) * u, y0 + Math.sin(bak.egim) * u, bak.z + Math.cos(bak.yon) * Math.cos(bak.egim) * u); kamera.lookAt(bak.x, y0, bak.z); kamera.near = Math.max(0.3, u * 0.2); kamera.far = u * 3 + 20; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld(); ort.uBak.value.set(bak.x, bak.z); ort.uYakin.value = kis((15 - bak.uzak) / 7, 0, 1); katman(); ort.uBulut.value = [0.85, 0.55, 0.95, 1][d.mevsim] * kis((bak.uzak - 7.5) / 9, 0.0, 1); uBoy.value = kis(bak.uzak / 13, 0.8, 1.75); };
  const sikistir = (b: Bakis) => { b.uzak = kis(b.uzak, 4.6, 31); const s = kis((b.uzak - 4.6) / 23, 0, 1); b.x = kis(b.x, -7 * (1 - s * 0.72), 7 * (1 - s * 0.72)); b.z = kis(b.z, -4.4 * (1 - s * 0.72), 4.6 * (1 - s * 0.72)); b.egim = kis(b.egim, 0.42, 1.25); b.yon = kis(b.yon, -0.75, 0.75); };
  // fener taşıyanlar: oyuncunun kervanında ilk ve son deve, yoldan geçende ilk deve
  const fenerler = [...new Set(yolcular.length > 1 ? [deveAglari[0].ag, deveAglari[4].ag, deveAglari[5].ag] : deveAglari.slice(0, 1).map((x) => x.ag))];
  const kareYolcu = () => { for (const { ag, y, sira } of deveAglari) { const L = y.son - y.bas, s = y.hiz * 20 * t, ic = ((s + L * 0.35 - sira * 2.6) % (L * 1.0) + L) % L, i = Math.min(y.boy - 1, y.bas + (ic | 0)), f = ic - (ic | 0), a = y.yol[i], b = y.yol[i + 1]; const x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f; ag.position.set(x, yerYuk(x, z) * 1.0, z); const c = y.yol[Math.min(y.boy, i + 3)]; ag.rotation.y = -Math.atan2(c[2] - a[2], c[0] - a[0]); const o = kis(Math.min(ic, L - ic) / 5, 0, 1) * kis((ort.uYar.value - Math.hypot(x - evYer[0], z - evYer[1]) - 2) / 1.5, 0, 1); const ol = Math.max(0.0001, o * kis(bak.uzak / 11, 1, 2.1)); ag.scale.setScalar(ol); const fn = fenerler.indexOf(ag); if (fn >= 0) ort.uFener.value[fn].set(x, yerYuk(x, z) + 0.14 * ol, z, o * ara(0.10 + 0.22 * fn, 0.38 + 0.22 * fn, ort.uGece.value)); } };

  return {
    sahne, kamera, son: { uOdak: 0.5, uBulanik: 0.8 },
    boyut(en: number, boy: number) { oran = en / boy; kamera.aspect = oran; uzCarp = 1.25 / oran; yerlestir(); },
    /** Açılış: ev ovasında alçaktan başlar, parşömen dışa doğru canlanır, kamera bütün diyara yükselir. */
    girisYap(kisa: boolean) { if (kisa) { giris = -1; ort.uYar.value = 24; Object.assign(bak, hedef); } else { giris = 0; ort.uYar.value = 0; Object.assign(bak, { x: evYer[0], z: evYer[1] + 0.15, uzak: 5.4, egim: 0.52, yon: 0.42 }); } yerlestir(); },
    sec(no: number) { bosta = 0; secHedef = no; uSecili.value = no >= 0 ? no : uSecili.value; },
    git(b: Partial<Bakis>) { bosta = 0; Object.assign(hedef, b); sikistir(hedef); },
    surukle(dx: number, dy: number, W: number) { bosta = 0; giris = giris >= 0 ? -2 : giris; const k = bak.uzak * uzCarp * 0.5 / W; const c = Math.cos(hedef.yon), s = Math.sin(hedef.yon), a = -dx * k, b = -dy * k / Math.sin(hedef.egim); hedef.x += a * c + b * s; hedef.z += b * c - a * s; sikistir(hedef); },
    cevir(aci: number, egim: number, olcek: number) { bosta = 0; hedef.yon += aci; hedef.egim += egim; hedef.uzak /= olcek; sikistir(hedef); },
    hedef: () => hedef, bak: () => bak,
    /** Bir adım ilerletir; kamera ya da açılış hâlâ sürüyorsa true. `hiz` ortam zamanının akışı (0 = durgun). */
    adim(dt: number, hiz: number): boolean {
      t += dt * hiz; ort.uT.value = t; let suruyor = false;
      if (giris >= 0) { giris += dt; const k = kis((giris - 1.1) / 3.4, 0, 1), e = k * k * k * (k * (k * 6 - 15) + 10); const a = { x: evYer[0], z: evYer[1] + 0.15, uzak: 5.4 + giris * 0.10, egim: 0.52, yon: 0.42 - giris * 0.05 }; for (const n of ["x", "z", "egim", "yon"] as const) bak[n] = a[n] + (hedef[n] - a[n]) * e; bak.uzak = Math.exp(Math.log(a.uzak) + (Math.log(hedef.uzak) - Math.log(a.uzak)) * e); ort.uYar.value = giris < 0.3 ? 0 : 3.4 * (1 - Math.exp(-(giris - 0.3) * 1.5)) + Math.pow(Math.max(0, giris - 1.3), 1.7) * 2.1; if (k >= 1 && ort.uYar.value > 22) giris = -1; suruyor = true; bosta = 0; }
      else { if (ort.uYar.value < 24) { ort.uYar.value = Math.min(24, ort.uYar.value + dt * 9); suruyor = true; } const f = 1 - Math.exp(-dt * 6.5); for (const n of ["x", "z", "uzak", "egim", "yon"] as const) { const u = hedef[n] - bak[n]; bak[n] += u * f; if (Math.abs(u) > (n === "uzak" ? 0.01 : 0.0015)) suruyor = true; } }
      const sh = secHedef >= 0 && giris < 0 ? 1 : 0; if (Math.abs(uSec.value - sh) > 0.004) { uSec.value += (sh - uSec.value) * (1 - Math.exp(-dt * 5)); suruyor = true; }
      bosta += dt; const once = aksam; if (!d.yalin) aksam = bosta > 4.5 ? Math.min(1, aksam + dt / 7) : Math.max(0, aksam - dt / 1.5); if (aksam !== once) { isikKur(); if (aksam < once) suruyor = true; }
      yerlestir(); kareYolcu(); this.son.uBulanik = 0.35 + 0.65 * kis(1 - (bak.egim - 0.5) / 0.6, 0, 1); return suruyor;
    },
    /** Dünya noktasının ekrandaki yeri (0–1) ve kameranın önünde mi. */
    izdusum(x: number, y: number, z: number): [number, number] { gc.set(x, y, z).project(kamera); return [gc.x * 0.5 + 0.5, 0.5 - gc.y * 0.5]; },
    canli: (x: number, z: number) => kis((ort.uYar.value - Math.hypot(x - evYer[0], z - evYer[1]) - 1.6) / 1.4, 0, 1),
    birak() { sahne.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); } }); (ort.tYer.value as DataTexture).dispose(); sahne.clear(); },
  };
}
export type DiyarSahne = ReturnType<typeof diyarKur>;

/** Durağan resimde beş beylik merkezinin, sonra öteki şehirlerin (SEHIRLER) yeri (kesir); scripts/onizleme/diyar-durgun.cjs yazdırır. */
export const DURGUN_YER: readonly (readonly [number, number])[] = [[0.342, 0.554], [0.506, 0.363], [0.72, 0.363], [0.254, 0.346], [0.666, 0.58], [0.397, 0.646], [0.478, 0.59], [0.471, 0.439], [0.666, 0.58], [0.745, 0.58]];
