// Taç anının çizimi: karanlık taht salonu; ışık ilerledikçe şamdanlar yanar, sancaklar çözülür, sonunda taht aydınlanır.
// Salonun beş ışık katı scripts/gorsel/sahne3d/taht.py, sancağın kareleri sancak.py çıktısıdır (assets/canli/tac). Saf kare: rastgelelik yok.
import { Skia, BlendMode, ClipOp, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { ciftYuzu, type CiftYuz } from "./dugun-ciz";
import { GURULTU, alevCiz, derle, hale, isikKati, sac, suzulenKoz, titre, yum, zemin, type Ates } from "./cizim";

export const T = { yan: 420, sancak: 160, kareler: [0, 80, 160, 240, 320, 400, 480, 560, 640, 720, 840, 960, 1120, 1320, 1560, 1840, 2160, 2480], yuz: 2900, ad: 3500, enAz: 7000 } as const;
/** taht.py -> MODEL satırları: şamdan fitili (x, y, alev boyu) ve sancağın askısı (x, y, yarı en), resmin kesri. Her satır bir basamak. */
const ALEV: readonly (readonly [number, number, number])[] = [[0.1200, 0.6101, 0.0476], [0.163, 0.5908, 0.029], [0.2656, 0.5817, 0.0201], [0.3301, 0.5719, 0.0158]];
const SANCAK: readonly (readonly [number, number, number])[] = [[0.1694, 0.0443, 0.114], [0.2823, 0.2207, 0.0751], [0.3377, 0.3072, 0.056]];
/** halk.py: arkadan dört çift insan, uzaktan yakına. Ayak (x, y) ve bir metrenin boyu (en kesri); `k` kadın, `g` diz çöküş gecikmesi (ms). */
const HALK: readonly { x: number; y: number; m: number; k: boolean; g: number }[] = [{ x: 0.315, y: 0.705, m: 0.161, k: false, g: 0 }, { x: 0.262, y: 0.748, m: 0.21, k: true, g: 210 }, { x: 0.185, y: 0.815, m: 0.285, k: false, g: 400 }, { x: 0.0, y: 1.0, m: 0.52, k: true, g: 640 }];
const KUMAS: readonly (readonly [number, number, number])[] = [[0.62, 0.34, 0.16], [0.30, 0.36, 0.40], [0.66, 0.42, 0.22], [0.34, 0.40, 0.20], [0.58, 0.20, 0.13], [0.40, 0.29, 0.20], [0.26, 0.33, 0.36], [0.60, 0.36, 0.18]];
const DIZ: readonly number[] = [0, 260, 400, 510, 620, 730, 840, 950, 1060, 1180, 1330, 1520, 1780, 2140, 2640];
/** halk.py -> MODEL yer: ayağın karedeki yeri ve bir metrenin kareye oranı. */
const KARE = { x: 0.5, y: 0.824, m: 0.665 };
const TAHT = { x: 0.5, y: 0.505, arma: 0.412, r: 0.05 };
export interface TacResim { salon: SkImage[]; sancak: SkImage[]; erkek: SkImage[]; kadin: SkImage[]; arma: SkImage; armaYer: readonly [number, number, number]; renk: readonly [number, number, number]; yuz: CiftYuz | null; maske: SkImage; kare: readonly [number, number] }
// Son bakış: oyuncunun yüzü bütün şamdanların sıcağında. Figür duvarından portre_maske.py atlasıyla ayrılır; omuzlar halkın karaltısına karışır.
const YAKIN = `uniform shader resim;uniform shader maske;uniform float2 orta;uniform float r;uniform float guc;uniform float t;uniform float2 yer;uniform float3 renk;uniform float2 kare;${GURULTU}
half4 main(float2 p){
 float2 d=(p-orta)/r,u=yer+d*.46;if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.)return half4(0);
 float a=kare.x<0.?1.-smoothstep(.55,.95,length(d*float2(1.1,.9))):maske.eval(clamp(u*128.,1.,127.)+kare*128.).r;
 float ic=kare.x<0.?1.:maske.eval(clamp(u*128.+float2(d.x>0.?-5.:5.,3.),1.,127.)+kare*128.).r;
 float bulut=(o(d*2.4+float2(t*.08,t*.11))-.5)*.16;
 a*=smoothstep(1.,.86,u.x)*(1.-smoothstep(.70,.96,u.y+bulut))*smoothstep(0.,kare.y>.5?.13:.03,u.y);
 if(a<=.003)return half4(0);
 float3 c=resim.eval(p).rgb;float l=dot(c,float3(.3,.59,.11)),tit=1.+.06*(g(float2(t*5.,2.))-.5);
 float yan=.82+.42*smoothstep(.05,.8,abs(d.x))+.10*(-d.y);
 float3 s=mix(c,float3(l),.06)*float3(1.24,.96,.70)*guc*yan*tit*(.52+1.0*smoothstep(.0,.42,l))*1.55;
 float kenar=(1.-smoothstep(.25,1.,ic))*smoothstep(-.9,.1,-abs(d.y+.1)+.3);
 s+=mix(float3(1.,.56,.22),renk,.35)*kenar*guc*(.30+l)*.9*tit;
 s=1.-exp(-s*1.35);return half4(half3(s*a),a);}`;
const yakinKaynagi = derle({ yakin: YAKIN });
export interface TacKaynagi { ates: Ates; cift: SkRuntimeEffect; yakin: SkRuntimeEffect }
export function tacKaynagi(d: { ates: Ates; cift: SkRuntimeEffect } | null): TacKaynagi | null { const o = yakinKaynagi(); return d && o ? { ...d, yakin: o.yakin } : null; }
export interface TacDuzen { W: number; H: number; x: number; y: number; en: number; boy: number }
export function tacDuzeni(W: number, H: number): TacDuzen {
  const en = Math.max(W, H / 2), boy = en * 2; return { W, H, en, boy, x: (W - en) / 2, y: (H - boy) * 0.42 };
}
/** Basamağın ışığı 0→1: önce hafif taşar, sonra titreyerek oturur. */
export const yanis = (v: number, t: number, iz: number) => { "worklet"; return v <= 0 ? 0 : yum(0, T.yan, v) * (1 + 0.35 * Math.sin(Math.PI * yum(60, 900, v))) * (1 + 0.045 * titre(t, iz)); };

/** Al kumaş + sırma olarak çizilmiş sancağı hanenin rengine çevirir: yeşil kanal sırmayı kumaştan ayırır; q ışık. */
export function sancakRengi(r: readonly [number, number, number], q: number): number[] {
  "worklet";
  const KU = 0.10, SI = 0.70, SB = 0.26, p = 1 / (SI - KU), o: number[] = []; // kumaşta G/R, sırmada G/R ve B/R
  for (let i = 0; i < 3; i++) { const alt = [1, SI, SB][i], k = r[i] * 1.12, a = -KU * p; o.push(q * (k * (1 - a) + alt * a), q * p * (alt - k), 0, 0, 0); } // sırma payı = (G − KU·R)·p
  o.push(0, 0, 0, 1, 0); return o;
}
function sancakCiz(c: SkCanvas, l: SkImage[], renk: readonly [number, number, number], x: number, y: number, yari: number, v: number, t: number, isik: number, ayna: boolean) {
  "worklet";
  if (v <= 0) return;
  let i = 0; while (i < T.kareler.length - 1 && v >= T.kareler[i + 1]) i++;
  const n = l.length - 1, son = v - T.kareler[T.kareler.length - 1];
  let a = i, b = Math.min(n, i + 1), k = i < n ? (v - T.kareler[i]) / (T.kareler[i + 1] - T.kareler[i]) : 0;
  if (son > 0) { const s = (1 - Math.cos(son / 900)) / 2 * 3; a = n - Math.min(3, Math.floor(s)); b = Math.max(n - 3, a - 1); k = s - Math.floor(s); } // açılınca son kareler arasında usulca salınır
  const en = yari * 2 * 260 / 230, boy = en * 624 / 260, p = Skia.Paint(), q = Math.min(1.25, isik);
  p.setColorFilter(Skia.ColorFilter.MakeMatrix(sancakRengi(renk, q)));
  c.save(); c.translate(x, y); if (ayna) c.scale(-1, 1); c.skew(0.008 * Math.sin(t * 0.9 + yari * 9), 0);
  const ciz = (im: SkImage, al: number) => { if (al <= 0.01) return; p.setAlphaf(al); c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(-en / 2, -boy * 0.018, en, boy), FilterMode.Linear, MipmapMode.None, p); };
  // iki kare üst üste: alttaki tam, üstteki geçişle; çözülürken karışım kısa tutulur ki çift görünmesin
  ciz(l[a], 1); ciz(l[b], son > 0 ? k : yum(0.45, 1, k));
  c.restore();
}
/** Bir insan: ayakta durur, sırası gelince diz çöker. Işık yokken karaltıdır; şamdanlar yandıkça kenarı parlar. */
function insan(c: SkCanvas, l: SkImage[], x: number, y: number, m: number, v: number, t: number, isik: number, ayna: boolean, iz: number) {
  "worklet";
  let i = 0; while (i < DIZ.length - 1 && v >= DIZ[i + 1]) i++;
  const n = l.length - 1, k = v > 0 && i < n ? yum(0.2, 0.8, (v - DIZ[i]) / (DIZ[i + 1] - DIZ[i])) : 0, en = m / KARE.m, boy = en * 600 / 380, q = 0.05 + 0.80 * Math.min(1.15, isik), p = Skia.Paint(), g = Skia.Paint();
  g.setShader(Skia.Shader.MakeRadialGradient({ x: 0, y: 0 }, m * 0.55, [Float32Array.of(0, 0, 0, 0.62), Float32Array.of(0, 0, 0, 0.26), Float32Array.of(0, 0, 0, 0)], [0, 0.55, 1], TileMode.Clamp));
  c.save(); c.translate(x, y); c.save(); c.scale(1, 0.26); c.drawCircle(0, 0, m * 0.55, g); c.restore();
  if (ayna) c.scale(-1, 1);
  const nefes = 1 + 0.004 * Math.sin(t * 1.6 + iz * 2.4); c.scale(1, nefes); c.skew(0.006 * Math.sin(t * 0.7 + iz), 0);
  const [kr, kg, kb] = KUMAS[iz % KUMAS.length]; // kaftan kızılı (R − G) kişinin kumaş rengine döner, sarık ve örtü kalır
  p.setColorFilter(Skia.ColorFilter.MakeMatrix([q * kr, q * (1.12 - kr), 0, 0, 0, q * kg, q * (0.90 - kg), 0, 0, 0, q * kb, q * (0.60 - kb), 0, 0, 0, 0, 0, 0, 1, 0]));
  const ciz = (im: SkImage, a: number) => { if (a <= 0.01) return; p.setAlphaf(a); c.drawImageRectOptions(im, Skia.XYWHRect(0, 0, im.width(), im.height()), Skia.XYWHRect(-en * KARE.x, -boy * KARE.y, en, boy), FilterMode.Linear, MipmapMode.None, p); };
  ciz(l[i], 1); ciz(l[Math.min(n, i + 1)], k); c.restore();
}
/** Işığın yolu: oyuncunun elinden (alt orta) halının üstünden tahta; s 0..4 basamak. */
export function isikYolu(d: TacDuzen, s: number): [number, number, number] {
  "worklet";
  const q = Math.min(1, s / 3.4), y1 = Math.min(d.y + d.boy * 0.76, d.H - 205), y = y1 + (d.y + d.boy * 0.56 - y1) * q * (1.7 - 0.7 * q); return [d.W / 2 + Math.sin(s * 1.7) * d.W * 0.02, y, 1 - 0.62 * q];
}
/** `v`: her basamağın yaşı (ms; başlamadıysa negatif). `el`: parmak (x, y, güç). */
export function tacKaresi(c: SkCanvas, k: TacKaynagi, im: TacResim, d: TacDuzen, ms: number, v: readonly number[], el: readonly [number, number, number]) {
  "worklet";
  const t = ms / 1000, X = (u: number) => d.x + u * d.en, Y = (u: number) => d.y + u * d.boy, son = v[3];
  zemin(c);
  const yak = son > 0 ? 0.34 * yum(700, 4600, son) : 0, s = 1 + yak, oy = Y(TAHT.y - 0.02); // taht aydınlanınca oyuncu tahta yaklaşır
  c.save(); c.translate(d.W / 2, oy); c.scale(s, s); c.translate(-d.W / 2, -oy);
  isikKati(c, im.salon[0], d.x, d.y, d.en, d.boy, yum(1500, 3200, ms));
  const g: number[] = []; for (let i = 0; i < 4; i++) { g.push(yanis(v[i], t, 1.7 + i * 2.3)); isikKati(c, im.salon[i + 1], d.x, d.y, d.en, d.boy, Math.min(1, g[i])); if (g[i] > 1) isikKati(c, im.salon[i + 1], d.x, d.y, d.en, d.boy, g[i] - 1); }
  // hanenin arması tahtın üstünde asılı
  if (g[3] > 0.01 || g[2] > 0.01) {
    const r = TAHT.r * d.en, q = Math.min(1.3, 0.22 * g[2] + 1.15 * g[3]), [ax, ay, ar] = im.armaYer, o = im.arma.width() / 384, p = Skia.Paint(), yol = Skia.Path.Make();
    c.save(); c.translate(X(TAHT.x), Y(TAHT.arma)); const gp = Skia.Paint(); gp.setShader(Skia.Shader.MakeRadialGradient({ x: r * 0.12, y: r * 0.22 }, r * 1.35, [Float32Array.of(0, 0, 0, 0.8), Float32Array.of(0, 0, 0, 0.7), Float32Array.of(0, 0, 0, 0)], [0, 0.7, 1], TileMode.Clamp)); gp.setAlphaf(Math.min(1, q)); c.drawCircle(r * 0.12, r * 0.22, r * 1.35, gp);
    yol.addCircle(0, 0, r); c.clipPath(yol, ClipOp.Intersect, true); p.setColorFilter(Skia.ColorFilter.MakeMatrix([q * 1.25, 0, 0, 0, 0, 0, q * 1.05, 0, 0, 0, 0, 0, q * 0.8, 0, 0, 0, 0, 0, 1, 0])); p.setAlphaf(Math.min(1, q * 1.4));
    c.drawImageRectOptions(im.arma, Skia.XYWHRect((ax - ar) * o, (ay - ar) * o, 2 * ar * o, 2 * ar * o), Skia.XYWHRect(-r, -r, 2 * r, 2 * r), FilterMode.Linear, MipmapMode.Linear, p); c.restore();
  }
  for (let i = 2; i >= 0; i--) for (let y = 0; y < 2; y++) { const [sx, sy, en] = SANCAK[i]; sancakCiz(c, im.sancak, im.renk, X(y ? 1 - sx : sx), Y(sy), en * d.en, v[i] - T.sancak - y * 90, t + y * 2.1, 0.92 * g[i] + 0.12 * g[3], y === 1); }
  if (son > 0) { hale(c, X(0.5), Y(TAHT.y - 0.03), d.en * 0.42, [1, 0.70, 0.36], 0.08 * g[3] + 0.16 * Math.sin(Math.PI * yum(0, 1400, son))); altinToz(c, d, t, yum(300, 2000, son)); }
  for (let i = 3; i >= 0; i--) for (let y = 0; y < 2; y++) {
    const [ax, ay, b] = ALEV[i]; alevCiz(c, k.ates, b * d.boy * 0.9, X(y ? 1 - ax : ax), Y(ay), Math.min(1.15, g[i]), t, 0.02 * Math.sin(t * 1.3 + i), 4.4 + i * 3 + y);
    // halk: uzaktan yakına; ışığı önündeki şamdanlardan alır
    const h = HALK[3 - i], gi = 0.62 * g[Math.min(3, i + 1)] + 0.24 * g[i] + 0.30 * g[3]; insan(c, h.k !== (y === 1) ? im.kadin : im.erkek, X(y ? 1 - h.x : h.x), Y(h.y), h.m * d.en, son - 520 - h.g - y * 130, t, gi, y === 1, i * 2 + y);
  }
  c.restore();
  // son bakış: salon loşalır, tahtın yerinde oyuncunun yüzü belirir; sancaklar ve diz çökenler çevresinde kalır
  if (im.yuz && son > T.yuz) {
    const a = yum(T.yuz, T.yuz + 1300, son), y = im.yuz, r = d.W * (0.50 + 0.02 * yum(T.yuz, T.yuz + 4200, son)), o = r / (0.46 * y.boy), m = Skia.Matrix(), p = Skia.Paint(), px = d.W / 2, py = d.H * 0.365;
    p.setBlendMode(BlendMode.Multiply); p.setShader(Skia.Shader.MakeRadialGradient({ x: px, y: py + d.H * 0.06 }, d.W * 0.98, [Float32Array.of(1 - 0.95 * a, 1 - 0.97 * a, 1 - 0.98 * a, 1), Float32Array.of(1 - 0.88 * a, 1 - 0.93 * a, 1 - 0.96 * a, 1), Float32Array.of(1 - 0.30 * a, 1 - 0.52 * a, 1 - 0.68 * a, 1)], [0, 0.45, 1], TileMode.Clamp)); c.drawRect(Skia.XYWHRect(0, 0, d.W, d.H), p);
    m.translate(px - (y.sx + y.boy * y.yer[0]) * o, py - (y.sy + y.boy * y.yer[1]) * o); m.scale(o, o);
    const q = Skia.Paint(); q.setAlphaf(a); q.setShader(k.yakin.makeShaderWithChildren([px, py, r, (0.35 + 0.65 * yum(T.yuz + 200, T.yuz + 1900, son)) * (1 + 0.03 * titre(t, 0.8)), t, y.yer[0], y.yer[1], im.renk[0], im.renk[1], im.renk[2], im.kare[0], im.kare[1]], [y.resim.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m), im.maske.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None)]));
    c.drawRect(Skia.XYWHRect(0, 0, d.W, py + r * 1.3), q); altinToz(c, d, t, a);
  }
  // başta yalnız oyuncunun yüzü: ışık önce ona düşer, ilk adımda salona döner
  const adim = yum(0, 700, v[0]) + yum(0, 900, v[1]) + yum(0, 900, v[2]) + yum(0, 900, v[3]), [yx, yy, yb] = isikYolu(d, adim), kx = yx + (el[0] - yx) * el[2], ky = yy + (el[1] - yy) * el[2], var1 = yum(150, 800, ms) * (1 - yum(300, 1100, son)), yuzG = yum(500, 1700, ms) * (1 - yum(0, 1100, v[0]));
  if (im.yuz && yuzG > 0.01) ciftYuzu(c, { ates: k.ates, cift: k.cift }, d.W / 2, d.H * 0.40, d.W * 0.36, im.yuz, kx, Math.max(ky, d.H * 0.56), 1.65 * yuzG * (1 + 0.05 * titre(t, 2.2)), im.yuz.yer[0] > 0.5 ? 1 : -1, t);
  if (var1 > 0.02) { const b = 0.115 * d.W * yb; hale(c, kx, ky - b * 0.5, d.W * 0.42 * yb, [1, 0.56, 0.20], 0.30 * var1); alevCiz(c, k.ates, b, kx, ky, var1, t, 0.03 * Math.sin(t * 1.1), 9); suzulenKoz(c, kx, ky - b, d.W * 0.24 * yb, d.H * 0.16, t, var1, 7, 5); }
  // yazının oturacağı yer karanlığa iner
  const p = Skia.Paint(), al = Float32Array.of(0.0275, 0.0157, 0.0118, 0.95), ust = Float32Array.of(0.0275, 0.0157, 0.0118, 0), y0 = d.H - 270; // px: yazı yuvası her boyda aynı yerdedir
  p.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: y0 }, { x: 0, y: d.H - 135 }, [ust, al], null, TileMode.Clamp)); c.drawRect(Skia.XYWHRect(0, y0, d.W, d.H - y0), p);
}
/** Tahtın üstüne inen altın tozu. */
function altinToz(c: SkCanvas, d: TacDuzen, t: number, guc: number) {
  "worklet";
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  for (let i = 0; i < 34; i++) {
    const om = 5 + 4 * sac(i, 21), z = t / om + sac(i, 22), tur = Math.floor(z), q = z - tur, r = 0.5 + 0.9 * sac(i, 23);
    const x = d.W * (0.5 + (sac(i + tur, 24) - 0.5) * 0.62) + Math.sin(q * 6 + i) * 8, y = d.y + d.boy * (0.20 + 0.46 * q);
    p.setColor(Float32Array.of(1, 0.78, 0.42, guc * Math.sin(Math.PI * q) * (0.35 + 0.5 * Math.abs(Math.sin(t * 1.7 + i * 2))))); c.drawCircle(x, y, r, p);
  }
}
