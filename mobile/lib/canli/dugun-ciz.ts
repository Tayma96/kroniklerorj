// Düğün anının çizimi: iki mum, etraflarında kırmızı kuşak. `q` kuşağın ne kadar çekildiği (0 gevşek, 1 düğüm), `v` düğümden beri ms (−1: bağlanmadı).
// Kuşağın 14 karesi scripts/gorsel/kusak.py çıktısıdır (assets/canli/dugun); alev, yüz ve ışık burada çizilir. Saf kare: rastgelelik yok.
import { Skia, BlendMode, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { GURULTU, alevCiz, atesKaynagi, derle, hale, isikKati, kivilcim, suzulenKoz, titre, yum, zemin, type Ates, type Yuz } from "./cizim";

const KADRAJ = 0.42; // maskenin yarıçapı portrenin bu kadarını gösterir
// Çift yüzü: cizim.ts'nin yüzünden dar maskeli; duvar karanlığa karışır, iki yüz yan yana yaslanabilir. `dis`: yüzün dışa bakan yanı (−1 sol).
const CIFT = `uniform shader resim;uniform float2 orta;uniform float r;uniform float2 isik;uniform float guc;uniform float dis;uniform float t;uniform float2 yer;${GURULTU}
half4 main(float2 p){
 float2 d=(p-orta)/r;float bul=(o(d*2.6+float2(t*.10+dis*9.,t*.13))-.5)*.24;
 float2 e=float2(d.x*(d.x*dis>0.?1.22:1.12),d.y*(d.y<0.?1.02:.94));
 float m=1.-smoothstep(.42,1.,length(e)+bul);
 float2 u=yer+d*float2(${KADRAJ.toFixed(3)});m*=smoothstep(0.,.07,u.x)*smoothstep(1.,.93,u.x)*smoothstep(0.,.05,u.y)*smoothstep(1.,.93,u.y);
 if(m<=0.)return half4(0);
 float3 c=resim.eval(p).rgb;float l=dot(c,float3(.3,.59,.11));
 float duvar=smoothstep(.34,.66,length(d*float2(1.14,.84)))*smoothstep(.16,.42,l);
 float yan=clamp(.66+.74*dot(normalize(isik-orta),d),.16,1.35),uz=distance(p,isik)/r;
 float3 s=mix(c,float3(l),.12)*float3(1.16,.84,.56)*guc*yan*1.75/(1.+.26*uz*uz)*(1.-.86*duvar);
 s=1.-exp(-s*1.6);
 return half4(half3(s*m*m),0);}`;
export type CiftYuz = Yuz & { yer: [number, number] };
export interface DugunKaynagi { ates: Ates; cift: SkRuntimeEffect }
const ciftKaynagi = derle({ cift: CIFT });
export function dugunKaynagi(): DugunKaynagi | null { const a = atesKaynagi(), b = ciftKaynagi(); return a && b ? { ates: a, cift: b.cift } : null; }
export function ciftYuzu(c: SkCanvas, k: DugunKaynagi, x: number, y: number, r: number, yuz: CiftYuz, ix: number, iy: number, guc: number, dis: number, t: number) {
  "worklet";
  if (guc <= 0.01) return;
  const o = r / (KADRAJ * yuz.boy), m = Skia.Matrix(), p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  m.translate(x - (yuz.sx + yuz.boy * yuz.yer[0]) * o, y - (yuz.sy + yuz.boy * yuz.yer[1]) * o); m.scale(o, o);
  p.setShader(k.cift.makeShaderWithChildren([x, y, r, ix, iy, guc, dis, t, yuz.yer[0], yuz.yer[1]], [yuz.resim.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m)]));
  c.drawCircle(x, y, r * 1.02, p);
}
/** Masanın yanları: resim ekrandan darsa kenarı karanlığa erir. */
function yanlar(c: SkCanvas, d: DugunDuzen) {
  "worklet";
  if (d.gx < 1) return;
  const e = d.G * 0.10, p = Skia.Paint(), on = Float32Array.of(0.0275, 0.0157, 0.0118, 1), yok = Float32Array.of(0.0275, 0.0157, 0.0118, 0);
  for (const s of [0, 1]) { const x0 = s ? d.gx + d.G : d.gx, x1 = s ? x0 - e : x0 + e; p.setShader(Skia.Shader.MakeLinearGradient({ x: x0, y: 0 }, { x: x1, y: 0 }, [on, yok], null, TileMode.Clamp)); c.drawRect(Skia.XYWHRect(Math.min(x0, x1) - 1, d.gy, e + 2, d.h), p); }
}

/** Zaman çizelgesi (ms): iki mum sırayla yanar, sonra söz oyuncunun. Düğümden sonra (v): iki alev tek olur, adlar yazılır. */
export const D = { sol: 420, sag: 1250, hazir: 2100, birles: 420, ad: 620, enAz: 4200 } as const;
/** kusak.py -> yer.json: kare başına sol fitilin ucu (resim oranı); sağ mum ayna görüntüsü. */
const UC: number[][] = [[0.3605, 0.2070], [0.3605, 0.2070], [0.3616, 0.2070], [0.3665, 0.2071], [0.3747, 0.2072], [0.3854, 0.2076], [0.3978, 0.2084], [0.4110, 0.2095], [0.4243, 0.2110], [0.4369, 0.2127], [0.4479, 0.2146], [0.4567, 0.2162], [0.4626, 0.2174], [0.4647, 0.2178]];
export interface DugunResim { sol: SkImage; sag: SkImage; dolgu: SkImage; kare: SkImage[]; ben: CiftYuz; es: CiftYuz }
export interface DugunDuzen { W: number; H: number; G: number; h: number; gx: number; gy: number; alev: number; py: number; pr: number; metin: number }

/** Yüzler üstte, masa ortada, adlar masanın önünde. */
export function dugunDuzeni(W: number, H: number, ust: number, alt: number): DugunDuzen {
  const pay = Math.max(144, Math.min(156, H * 0.18)), G = Math.min(W, (H - ust - alt - pay) * 0.62, 620), h = G * 1.2, gy = H - alt - pay - h * 0.84, alev = G * 0.155;
  const tepe = gy + h * 0.207 - alev * 0.9, pr = Math.min(W * 0.36, (tepe - ust) * 0.58);
  return { W, H, G, h, gx: (W - G) / 2, gy, alev, py: tepe - pr * 0.80, pr, metin: gy + h * 0.845 };
}
const uc = (q: number, e: 0 | 1) => { "worklet"; const f = Math.min(12.9999, Math.max(0, q * 13)), i = Math.floor(f), a = UC[i][e]; return a + (UC[i + 1][e] - a) * (f - i); };

export function dugunKaresi(c: SkCanvas, kk: DugunKaynagi, im: DugunResim, d: DugunDuzen, ms: number, q: number, v: number) {
  "worklet";
  const k = kk.ates, t = ms / 1000, bagli = v >= 0, bir = bagli ? yum(0, D.birles, v) : 0, parla = bagli ? yum(0, 260, v) * (1 - 0.72 * yum(420, 2200, v)) : 0;
  const a1 = yum(D.sol, D.sol + 420, ms) * 1.18 - 0.18 * yum(D.sol + 420, D.sol + 1000, ms), a2 = yum(D.sag, D.sag + 420, ms) * 1.18 - 0.18 * yum(D.sag + 420, D.sag + 1000, ms);
  const t1 = 1 + 0.06 * titre(t, 0.4), t2 = 1 + 0.06 * titre(t, 2.2), g1 = a1 * t1, g2 = a2 * t2;
  const lx = d.gx + d.G * uc(q, 0), rx = d.W - lx, fy = d.gy + d.h * uc(q, 1), mx = d.W / 2, b = d.alev;
  const s = 1 + 0.035 * q + 0.035 * (bagli ? yum(0, 2600, v) : 0);
  zemin(c);
  c.save(); c.translate(mx, fy); c.scale(s, s); c.translate(-mx, -fy);
  // Yüzler: her biri kendi mumunun ışığıyla karanlıktan çıkar; kuşak çekildikçe birbirine yaklaşır.
  const ara = d.W * (0.235 - 0.075 * yum(0, 1, q)), gz = 1 + 0.30 * parla;
  ciftYuzu(c, kk, mx - ara, d.py, d.pr, im.ben, lx, fy - b * 0.5, g1 * gz, -1, t);
  ciftYuzu(c, kk, mx + ara, d.py, d.pr, im.es, rx, fy - b * 0.5, g2 * gz, 1, t);
  // Masa: açılışta ışıklar ayrı katlar, ikisi de yanınca kuşağın kareleri (iki komşu kare arasında yumuşak geçiş).
  const m = q > 0.001 ? 1 : yum(D.sag + 420, D.hazir - 60, ms);
  if (m < 1) {
    isikKati(c, im.dolgu, d.gx, d.gy, d.G, d.h, 0.75 * yum(0, 500, ms) * (1 - m));
    isikKati(c, im.sol, d.gx, d.gy, d.G, d.h, g1 * 0.92 * (1 - m)); isikKati(c, im.sag, d.gx, d.gy, d.G, d.h, g2 * 0.92 * (1 - m));
  }
  if (m > 0) {
    const f = Math.min(12.9999, Math.max(0, q * 13)), i = Math.floor(f), u = yum(0.2, 0.8, f - i), g = m * (0.95 + 0.05 * titre(t, 1.1));
    isikKati(c, im.kare[i], d.gx, d.gy, d.G, d.h, g * (1 - u)); isikKati(c, im.kare[i + 1], d.gx, d.gy, d.G, d.h, g * u);
    if (parla > 0) isikKati(c, im.kare[13], d.gx, d.gy, d.G, d.h, 0.34 * parla);
  }
  yanlar(c, d);
  // Alevler: yaklaştıkça birbirine eğilir, düğümle tek ve daha uzun bir alev olur.
  const eg = 0.20 * yum(0.45, 1, q) - 0.06 * bir, sn = 1 - 0.56 * bir; // tek alevin dibini iki fitil besler
  alevCiz(c, k, b, lx + (mx - lx) * 0.16 * bir, fy, g1 * sn, t, eg, 3.1); alevCiz(c, k, b, rx + (mx - rx) * 0.16 * bir, fy, g2 * sn, t, -eg, 7.7);
  if (bir > 0) {
    const boy = b * (1.15 + 0.75 * yum(60, 420, v) - 0.38 * yum(420, 1300, v));
    hale(c, mx, fy - boy * 0.5, d.W * (0.5 + 0.3 * parla), [1, 0.5, 0.18], 0.16 * bir + 0.30 * parla);
    alevCiz(c, k, boy, mx, fy - b * 0.05, bir * (1 + 0.05 * titre(t, 1.3)), t, 0, 5.2); kivilcim(c, mx, fy - boy * 0.7, d.H * 0.22, v - 60, 34);
  }
  suzulenKoz(c, mx, fy - b, d.W * 0.7, d.H * 0.34, t, Math.min(g1, g2) * (bagli ? 1.3 : 0.6), bagli ? 14 : 7);
  c.restore();
}
/** Kuşağın iki ucuna doğru akan ışık: "buradan çek". `g` 0..1. */
export function cekIzi(c: SkCanvas, d: DugunDuzen, ms: number, g: number) {
  "worklet";
  if (g < 0.02) return;
  for (let i = 0; i < 5; i++) {
    const u = ((ms / 1500 + i * 0.085) % 1.35); if (u >= 1) continue;
    const w = 1 - u, x = w * w * 0.13 + 2 * w * u * 0.17 + u * u * 0.43, y = w * w * 0.545 + 2 * w * u * 0.76 + u * u * 0.775, a = Math.sin(Math.PI * u) * g * (0.35 + 0.13 * i);
    for (const s of [-1, 1]) { const px = d.W / 2 + s * x * d.G, py = d.gy + y * d.h; hale(c, px, py, 15, [1, 0.62, 0.24], a * 0.9); hale(c, px, py, 3.2, [1, 0.9, 0.65], a); }
  }
}
