// Gece işi anının çizimi ve yürüyüşü. Sokak üç kattan ışıklanır (yüzey rengi, yön+derinlik, ay ışığı): fenerin ve bekçinin ışığı
// gölgeyi o anda düşürür; küp, teker ve saçak ışık gezdikçe duvarda yürür. Resimler scripts/gorsel/sokak.py ve zanaat.py (fener) çıktısı.
import { BlendMode, BlurStyle, FilterMode, MipmapMode, Skia, TileMode, type SkCanvas, type SkImage } from "@shopify/react-native-skia";
import { derle, hale, titre, yum, zemin } from "./cizim";

// L: fener (x, y, duvardan uzaklık) · B: bekçinin ışığı · olc: bir metrenin pikseli. Gölge: ışığa doğru on adımda yükseklik yoklanır.
const SOKAK = `uniform shader renk;uniform shader yon;uniform shader yuks;uniform shader ay;uniform float3 L;uniform float Lg;uniform float3 B;uniform float Bg;uniform float sal;uniform float olc;uniform float ayg;uniform float3 K;uniform float2 A;
float yuk(float2 p){return yuks.eval(p).r*.60*olc;}
float isi(float2 p,float z,float3 n,float3 S,float R){
 float3 v=float3(S.xy-p,S.z-z);float d=length(v);if(d>=R)return 0.;
 float lam=max(dot(n,v/d),0.);if(lam<=.002)return 0.;
 float go=1.,j=.8*fract(52.98*fract(dot(p,float2(.06711,.00584))));for(int i=1;i<11;i++){float s=(float(i)-j)/10.4;s=s*s*.92+.012;float f=yuk(p+(S.xy-p)*s)-(z+(S.z-z)*s);go=min(go,1.-smoothstep(.014*olc,(.026+.075*s)*olc,f));if(go<=0.)return 0.;}
 float u=d/R,a=1.-u*u;return lam*go*a*a/(.10+2.6*u*u);}
half4 main(float2 p){
 float3 y=yon.eval(p).rgb;float3 r=renk.eval(p).rgb;r*=r;
 float2 xy=float2(y.r*2.-1.,1.-y.g*2.);float3 n=float3(xy,sqrt(max(.02,1.-dot(xy,xy))));float z=yuk(p);
 float3 c=ay.eval(p).rgb;c=c*c*ayg;
 if(Lg>.003)c+=r*float3(1.,.52,.19)*isi(p,z,n,L,1.02*olc)*Lg;
 if(Bg>.003){float2 q=p-B.xy;float a=atan(q.y,q.x);float kafes=.62+.38*smoothstep(-.55,.25,cos(a*3.+sal));c+=r*float3(1.,.62,.30)*isi(p,z,n,B,1.18*olc)*Bg*mix(1.,kafes,smoothstep(.10,.34,length(q)/olc));}
 if(K.z>0.){float2 q=(p-K.xy)/olc;float bo=(1.-smoothstep(.040,.030,abs(q.x))*smoothstep(.050,.040,abs(q.y)))*smoothstep(A.x-.012,A.x+.03,q.y)*smoothstep(A.y+.012,A.y-.03,q.y);float yar=exp(-pow(abs(q.x)/(.0014+.0050*K.z),1.8));c+=float3(1.,.56,.20)*bo*(yar*1.15+.085*exp(-abs(q.x)*16.)+.03*exp(-abs(q.x)*5.))*K.z*(.86+.14*sin(q.y*31.+sal*3.));}
 c=1.-exp(-c*2.1);return half4(half3(sqrt(c)),1);}`;
export const sokakKaynagi = derle({ sokak: SOKAK });
export type SokakKaynagi = NonNullable<ReturnType<typeof sokakKaynagi>>;
export interface GeceResim { renk: SkImage; yon: SkImage; yuk: SkImage; ay: SkImage; fener: SkImage }

/** Resmin kapsadığı alan (m) ve hedeflerin yeri: dükkânın kepengi, konağın kapısı. */
export const SOKAK_EN = 3.3636, SOKAK_BOY = 1.72, UST = 1.66;
export const HEDEF = { dukkan: { x: 1.73, z: 0.76, ust: -0.33, alt: 0.30 }, konak: { x: 2.87, z: 0.69, ust: -0.47, alt: 0.62 } } as const;
export type HedefAd = keyof typeof HEDEF;
export interface GeceDuzen { W: number; H: number; h: number; olc: number; gor: number; metin: number }
export function geceDuzeni(W: number, H: number, alt: number): GeceDuzen {
  const h = Math.max(W * 0.9, H - alt - 128), olc = h / SOKAK_BOY; return { W, H, h, olc, gor: W / olc, metin: H - alt - 112 };
}

/** Yürüyüşün hâli. b: bekçi geçişinin süresi (−1: yok) · yak: kıpırdarken ışığa yakalanma payı · son: kapıya varalı (−1: yolda). */
export interface Yuru { x: number; z: number; v: number; kam: number; ortu: number; sal: number; salv: number; bos: number; n: number; b: number; bx: number; yak: number; gordu: boolean; son: number; ms: number }
export const G = { hiz: 0.66, oto: 0.46, bos: 3200, gecis: 3000, yakin: 0.46, mola: 1000, uzak: 1.30 } as const;
export const yuruBas = (x: number, oto: boolean): Yuru => ({ x, z: 0.72, v: 0, kam: x, ortu: 0, sal: 0, salv: 0, bos: oto ? G.bos : 0, n: 0, b: -1, bx: 0, yak: 0, gordu: false, son: -1, ms: 0 });
/** Bekçilerin beklediği yerler: uzun yolda iki, kısa yolda bir; kısa hâlde hiç. */
export const nobetler = (bas: number, hedef: number, kisa: boolean): number[] => { const y = hedef - bas; return kisa ? [] : y > 1.8 ? [bas + y * 0.26, bas + y * 0.66] : [bas + y * 0.40]; };
/** Bir adım (saf; girdi parmağın dünyadaki yeri ya da null). Olay döner: 1 bekçi yaklaştı · 2 kıpırdarken fark etti · 3 geçti · 4 kapıya varıldı. Sonucu DEĞİŞTİRMEZ. */
export function yuruAdim(s: Yuru, dt: number, parmak: { x: number; z: number } | null, hedef: { x: number; z: number }, nob: number[]): number {
  "worklet";
  const sn = dt / 1000; let olay = 0; s.ms += dt;
  if (s.son >= 0) {
    s.son += dt; const k = 1 - Math.exp(-sn * 4); s.x += (hedef.x - 0.17 - s.x) * k; s.z += (hedef.z + 0.02 - s.z) * k; s.v *= Math.exp(-sn * 6); s.ortu *= Math.exp(-sn * 6);
  } else {
    s.bos = parmak ? 0 : s.bos + dt;
    const oto = !parmak && s.bos >= G.bos, dur = s.yak > 0 || (oto && s.b >= 0); // kendi yürürken bekçiyi kendi bekler
    const ist = dur ? 0 : parmak ? Math.max(-1, Math.min(1, (parmak.x - s.x) / 0.22)) * G.hiz : oto ? G.oto : 0;
    s.v += (ist - s.v) * (1 - Math.exp(-sn * (ist === 0 ? 14 : 5))); s.x = Math.max(0.16, Math.min(hedef.x, s.x + s.v * sn));
    s.z += (Math.max(0.40, Math.min(1.12, parmak ? parmak.z : 0.72)) - s.z) * (1 - Math.exp(-sn * 6));
    if (s.b < 0 && s.n < nob.length && s.x >= nob[s.n]) { s.b = 0; s.bx = s.x + G.uzak; s.gordu = false; olay = 1; }
    else if (s.b >= 0) {
      if (s.yak > 0) s.yak = Math.max(0, s.yak - dt); else s.b += dt;
      const uz = bekciX(s) - s.x;
      if (!s.gordu && Math.abs(uz) < G.yakin && Math.abs(s.v) > 0.10) { s.gordu = true; s.yak = G.mola; olay = 2; }
      if (s.b >= G.gecis) { s.b = -1; s.n++; olay = 3; }
    }
    s.ortu += ((s.b >= 0 && Math.abs(s.v) < 0.08 ? 1 : 0) - s.ortu) * (1 - Math.exp(-sn * 7));
    if (s.b < 0 && s.x >= hedef.x - 0.20) { s.son = 0; olay = 4; }
  }
  const iv = -s.sal * 46 - s.salv * 3.4 - s.v * 3.2; s.salv += iv * sn; s.sal += s.salv * sn; s.kam += (s.x - s.kam) * (1 - Math.exp(-sn * 3.2));
  return olay;
}
/** Bekçinin ışığı sağdan girer, oyuncunun üstünden geçip soldan çıkar; ortada ağırlaşır. */
export function bekciX(s: Yuru): number { "worklet"; const q = s.b / G.gecis, k = q + 0.10 * Math.sin(2 * Math.PI * q); return s.bx - (G.uzak + 1.35) * k; }

/** Tezgâhın altındaki kedi: gözleri yalnız fenerin ışığını geri yansıtır; bakışı feneri izler, bekçi gelince siner. */
function kediGozu(c: SkCanvas, x: number, y: number, o: number, t: number, lx: number, ly: number, isik: number, bekci: number, yer: number) {
  "worklet";
  const uz = Math.hypot(lx - x, ly - y) / o, a = isik * yum(0.85, 0.42, uz) * (1 - yum(0.05, 0.4, bekci)); if (a < 0.02) return;
  const kirp = 1 - 0.95 * Math.max(Math.exp(-Math.pow((((t + 0.7) % 3.1) - 1.6) / 0.07, 2)), Math.exp(-Math.pow((((t + 0.7) % 7.3) - 2.0) / 0.07, 2))), bak = Math.max(-1, Math.min(1, (yer - 1.60) / 0.4)), r = 0.0105 * o, p = Skia.Paint();
  for (const s of [-1, 1]) {
    const gx = x + s * 0.021 * o + bak * 0.004 * o, gy = y + s * 0.0015 * o; hale(c, gx, gy, r * 3.4, [0.62, 0.95, 0.42], 0.20 * a);
    p.setColor(Float32Array.of(0.78, 0.98, 0.46, a)); c.drawOval(Skia.XYWHRect(gx - r, gy - r * 0.86 * kirp, r * 2, r * 1.72 * kirp), p);
    p.setColor(Float32Array.of(0.02, 0.03, 0.01, a)); c.drawOval(Skia.XYWHRect(gx - r * 0.20 + bak * r * 0.35, gy - r * 0.80 * kirp, r * 0.42, r * 1.60 * kirp), p);
  }
}
/** Kapıdaki demir asma kilit: ışığı fenerin geldiği yandan alır; iş tutarsa halkası atar, gövdesi sallanır. */
function kilit(c: SkCanvas, x: number, y: number, o: number, isik: number, yan: number, ac: number) {
  "worklet";
  const g = 0.043 * o, h = 0.046 * o, p = Skia.Paint(), i = Math.min(1.25, isik), renk = (k: number) => Float32Array.of(Math.min(1, 0.98 * k * i + 0.018), Math.min(1, 0.66 * k * i + 0.020), Math.min(1, 0.40 * k * i + 0.030), 1);
  p.setColor(Float32Array.of(0.01, 0.007, 0.01, 0.62)); p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 0.012 * o, true)); c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - g * 1.15 - yan * 0.018 * o, y - h * 1.5, g * 2.3, h * 2.7), g * 0.5, g * 0.5), p); p.setMaskFilter(null); // gölgesi ışığın karşısına düşer
  c.save(); c.translate(x, y - h); c.rotate(-13 * ac + 3 * ac * Math.sin(ac * 9), 0, 0);
  const l = Skia.Paint(), hr = Skia.XYWHRect(-g * 0.60, -g * 1.02 - 0.020 * o * ac, g * 1.2, g * 1.5); l.setStyle(1);
  for (const [en, k, kay] of [[0.017, 0.10, 0], [0.011, 0.24, 0], [0.004, 0.60, 0.0022]] as const) { l.setStrokeWidth(en * o); l.setColor(renk(k)); c.save(); c.translate(yan * kay * o, 0); c.drawArc(hr, 180, 180, false, l); c.drawLine(-g * 0.60, -g * 0.27 - 0.020 * o * ac, -g * 0.60, g * 0.15, l); c.drawLine(g * 0.60, -g * 0.27 - 0.020 * o * ac, g * 0.60, ac > 0.5 ? -g * 0.10 : g * 0.15, l); c.restore(); }
  const b = Skia.RRectXY(Skia.XYWHRect(-g, 0, g * 2, h * 2), g * 0.34, g * 0.34);
  p.setShader(Skia.Shader.MakeLinearGradient({ x: yan * g, y: 0 }, { x: -yan * g, y: h * 2 }, [renk(0.42), renk(0.22), renk(0.07)], [0, 0.45, 1], TileMode.Clamp)); c.drawRRect(b, p); p.setShader(null);
  l.setStrokeWidth(0.0042 * o); l.setColor(renk(0.62)); c.drawLine(yan * g * 0.93, h * 0.35, yan * g * 0.93, h * 1.6, l); c.drawLine(-g * 0.72, 0.002 * o, g * 0.72, 0.002 * o, l);
  l.setStrokeWidth(0.0030 * o); l.setColor(renk(0.09)); c.drawLine(-g * 0.9, h * 0.44, g * 0.9, h * 0.44, l); c.drawLine(-g * 0.9, h * 1.62, g * 0.9, h * 1.62, l);
  for (const sx of [-1, 1]) for (const sy of [0.23, 1.80]) { p.setColor(renk(0.50)); c.drawCircle(sx * g * 0.72, h * sy, 0.0042 * o, p); }
  p.setColor(Float32Array.of(0.006, 0.004, 0.006, 1)); c.drawCircle(0, h * 0.88, 0.0088 * o, p); c.drawRRect(Skia.RRectXY(Skia.XYWHRect(-0.0042 * o, h * 0.9, 0.0084 * o, 0.021 * o), 1, 1), p);
  c.restore();
}
/** İş bozulunca: bekçinin ışığı arkandan vurur, kendi gölgen (sarık, omuz) duvara düşer. */
function govdeGolgesi(c: SkCanvas, x: number, y: number, o: number, a: number, t: number) {
  "worklet";
  const k = Skia.Paint(), p = Skia.Paint(), n = 0.006 * o * Math.sin(t * 9); k.setAlphaf(a); p.setColor(Float32Array.of(0.012, 0.010, 0.020, 1)); p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 0.022 * o, true));
  c.saveLayer(k);
  c.drawOval(Skia.XYWHRect(x - 0.088 * o, y - 0.13 * o + n, 0.176 * o, 0.23 * o), p); // baş
  c.save(); c.translate(x, y - 0.115 * o + n); c.rotate(-7, 0, 0); c.drawOval(Skia.XYWHRect(-0.135 * o, -0.062 * o, 0.27 * o, 0.125 * o), p); c.drawOval(Skia.XYWHRect(-0.095 * o, -0.115 * o, 0.19 * o, 0.13 * o), p); c.restore(); // sarık
  c.drawRect(Skia.XYWHRect(x - 0.05 * o, y + 0.06 * o + n, 0.10 * o, 0.12 * o), p);
  c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 0.245 * o, y + 0.145 * o + n, 0.49 * o, 1.2 * o), 0.17 * o, 0.13 * o), p); // omuzlar, kaftan
  c.restore();
}
export function geceKaresi(c: SkCanvas, k: SokakKaynagi, im: GeceResim, d: GeceDuzen, ms: number, s: Yuru, hedef: { x: number; z: number; ust: number; alt: number }, iyi: boolean, dokunus: number) {
  "worklet";
  const t = ms / 1000, f = s.son, ac = yum(0, 900, ms), solu = (yerel: number) => Math.max(0, Math.min(SOKAK_EN - d.gor, yerel - d.gor * 0.42)), bx = solu(s.kam), o = d.olc;
  const X = (m: number) => (m - bx) * o, Y = (m: number) => (UST - m) * o + 4 * Math.abs(Math.sin(s.x * 9)) * Math.min(1, Math.abs(s.v) * 2);
  zemin(c); c.save();
  const y = f < 0 ? 0 : yum(0, 1500, f), ol = 1 + 0.42 * y, hx = X(hedef.x), hy = Y(hedef.z); c.translate(hx + (d.W / 2 - hx) * y * 0.55, hy); c.scale(ol, ol); c.translate(-hx, -hy);
  const kap = !iyi && f >= 0 ? yum(300, 950, f) : 0, alev = 1 + 0.07 * titre(t, 2.3), isik = (1 - 0.90 * s.ortu) * alev * ac * (1 - 0.35 * kap), sx = X(s.x) + Math.sin(s.sal) * 0.20 * o, sy = Y(s.z) + 0.10 * o * s.ortu;
  // bekçi: yolda gelip geçer; iş bozulduysa sonunda sağdan gelip üstüne dikilir
  let Bx = X(bekciX(s)), Bg = s.b >= 0 ? 1.15 * yum(0, 350, s.b) * yum(G.gecis, G.gecis - 350, s.b) * (1 + 0.45 * yum(0, 260, s.yak)) : 0;
  if (kap > 0) { Bx = X(hedef.x + 1.2 - 1.12 * yum(300, 1000, f)); Bg = 2.1 * kap; }
  const g0 = Math.max(0, 1 - 1.15 * s.ortu) * ac, adim = Math.sin(t * 5.2), By = Y(1.04 + 0.03 * Math.abs(adim)), p = Skia.Paint(), en = SOKAK_EN * o;
  const kendi = (r: SkImage) => r.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, Skia.Matrix().translate(-bx * o, Y(UST)).scale(en / r.width(), en / r.width()));
  p.setShader(k.sokak.makeShaderWithChildren([sx, sy, 0.27 * o, 0.92 * isik, Bx, By, 0.42 * o, 0.88 * Bg * (1 + 0.05 * titre(t, 5.1)), 0.9 * adim, o, 0.74 * ac * (1 - 0.30 * yum(0, 1, Bg)), hx, hy, iyi && f >= 0 ? yum(620, 1500, f) : 0, hedef.ust, hedef.alt], [kendi(im.renk), kendi(im.yon), kendi(im.yuk), kendi(im.ay)]));
  c.drawRect(Skia.XYWHRect(-d.W * 0.5, -40, d.W * 2, d.h + 40), p);
  kilit(c, hx, hy, o, 0.10 + 0.95 * isik * Math.exp(-Math.pow(Math.hypot(sx - hx, sy - hy) / (0.62 * o), 2)) + 0.42 * Bg * Math.exp(-Math.pow((Bx - hx) / (0.8 * o), 2)), sx < hx ? -1 : 1, iyi && f >= 0 ? yum(480, 700, f) : 0);
  if (kap > 0) govdeGolgesi(c, hx + (1.05 - 0.94 * yum(350, 1350, f)) * o, Y(0.95), o * (0.80 + 0.08 * kap), 0.72 * kap, t);
  kediGozu(c, X(1.60), Y(0.335), o, t, sx, sy, isik * g0, Math.max(kap, Bg), s.x);
  // fener: elde salınır; dur deyince pelerinin altına iner
  const fb = 0.62 * o, fe = fb * im.fener.width() / im.fener.height(), g = g0;
  if (g > 0.01) {
    const q = Skia.Paint(), e = 0.80 + 0.20 * alev; q.setAlphaf(g); q.setColorFilter(Skia.ColorFilter.MakeBlend(Float32Array.of(e, e, e, 1), BlendMode.Modulate));
    c.save(); c.translate(X(s.x), sy - 0.20 * o); c.rotate(s.sal * 57.3, 0, 0);
    c.drawImageRectOptions(im.fener, Skia.XYWHRect(0, 0, im.fener.width(), im.fener.height()), Skia.XYWHRect(-fe * 0.42, -fb * 0.521, fe, fb), FilterMode.Linear, MipmapMode.None, q); c.restore();
    hale(c, sx, sy, 0.34 * o, [1, 0.56, 0.22], 0.30 * isik * g);
  }
  c.restore();
  const w = Skia.Paint(); w.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: d.h * 0.80 }, { x: 0, y: d.h }, [Float32Array.of(0.0275, 0.0157, 0.0118, 0), Float32Array.of(0.0275, 0.0157, 0.0118, 1)], null, TileMode.Clamp)); c.drawRect(Skia.XYWHRect(0, d.h * 0.80, d.W, d.H - d.h * 0.80), w);
  if (dokunus > 0.02) { const q = (ms / 1500) % 1, r = Skia.Paint(); r.setStyle(1); r.setBlendMode(BlendMode.Plus); r.setStrokeWidth(1.8); const xx = X(s.x) + 0.32 * o * yum(0.1, 0.8, q); r.setColor(Float32Array.of(1, 0.78, 0.42, 0.60 * dokunus * Math.sin(Math.PI * q))); c.drawCircle(xx, sy, 15, r); }
}
