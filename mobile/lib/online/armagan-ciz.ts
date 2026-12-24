// Armağan sahnesinin çizimi: tek saatten (ms) okunan saf kare. Rastgelelik yok; aynı ms hep aynı kareyi verir, bu yüzden
// önizleme ile telefon aynı görüntüyü çizer ve sade modda tek bir dolu kare gösterilebilir. Beş armağan, dört büyüklük:
// gül suyu (masada bir an), gül yağmuru ve sini (bütün masa), sancak (bütün han), hilat (tam ekran tören).
import { Skia, BlendMode, ClipOp, FilterMode, MipmapMode, PaintStyle, StrokeCap, TileMode, type SkCanvas, type SkImage, type SkPath, type SkRuntimeEffect } from "@shopify/react-native-skia";

export type SahneTuru = "gulsuyu" | "gulyagmuru" | "sini" | "sancak" | "hilat";
export type Olcek = 1 | 2 | 3 | 4;
/** Sahne süreleri (ms); hepsi 3-5 sn. `dolu`: sade modda ve küçük resimde gösterilen kare. */
export const SURE: Record<SahneTuru, { toplam: number; yazi: number; dolu: number }> = {
  gulsuyu: { toplam: 3300, yazi: 500, dolu: 1700 },
  gulyagmuru: { toplam: 4000, yazi: 700, dolu: 2300 },
  sini: { toplam: 4000, yazi: 900, dolu: 2500 },
  sancak: { toplam: 4500, yazi: 1200, dolu: 2700 },
  hilat: { toplam: 5000, yazi: 1700, dolu: 3100 },
};
const CIKIS = 420;

const GURULTU = `
float h(float2 p){p=fract(p*float2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float g(float2 p){float2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+float2(1,0)),f.x),mix(h(i+float2(0,1)),h(i+float2(1,1)),f.x),f.y);}
float o(float2 p){return g(p)*.55+g(p*2.03+7.1)*.29+g(p*4.1+3.7)*.16;}
float yildiz(float2 p){float2 a=abs(p);return min(max(a.x,a.y),(a.x+a.y)*.7071);}`;

// Buhar: yükseldikçe açılıp dağılan yumuşak bulut (gül suyu serpintisi ve sıcak yemek).
const BUHAR = `uniform float2 uc;uniform float2 boy;uniform float t;uniform float guc;uniform float3 renk;${GURULTU}
half4 main(float2 p){
 float2 q=(p-uc)/boy;float y=-q.y;if(y<0.||y>1.)return half4(0);
 float k=.30+.85*y;
 float x=(q.x+(g(float2(y*2.4-t*.55,3.1))-.5)*.42*y)/k;
 float a=exp(-x*x*3.4)*smoothstep(0.,.14,y)*smoothstep(1.,.30,y);
 float n=o(float2(q.x*3.6+g(float2(q.x*3.,y*3.-t))*.9,y*3.2-t*.95));
 a*=smoothstep(.30,.78,n)*guc;
 return half4(half3(renk*a),a);}`;

// Sancak kumaşı: tepeden asılı, açıldıkça dalgalanan kırmızı atlas; sırma kuşak, sekiz köşeli yıldız ağı, kırlangıç kuyruk.
const KUMAS = `uniform float2 yer;uniform float2 boy;uniform float t;uniform float ac;${GURULTU}
half4 main(float2 p){
 float2 u=(p-yer)/boy;
 float s=u.y;if(s<0.||s>1.02)return half4(0);
 u.x-=(sin(s*4.2-t*1.9)*.020+sin(s*9.-t*3.1)*.007)*s;
 float px=1.2/boy.x;
 float kenar=smoothstep(0.,px,u.x)*smoothstep(0.,px,1.-u.x);
 float alt=1.-.15*(1.-abs(u.x-.5)*2.);
 kenar*=smoothstep(0.,1.5/boy.y,alt-s)*smoothstep(0.,1.5/boy.y,ac-s);
 if(kenar<=0.)return half4(0);
 float f1=u.x*11.+s*3.4-t*2.3,f2=u.x*23.-s*5.+t*1.7,f3=s*8.-t*2.6+u.x*3.;
 float egim=cos(f1)*.58+cos(f2)*.22+cos(f3)*.30;
 float isik=.70+.50*egim*(.30+.70*s);
 float doku=.93+.07*h(floor(p*1.4));
 float3 al=mix(float3(.34,.022,.045),float3(.66,.075,.085),clamp(isik,0.,1.));
 al+=float3(.30,.10,.07)*pow(max(egim,0.),5.)*(.3+.7*s);
 float3 sirma=mix(float3(.46,.27,.07),float3(1.,.83,.45),clamp(isik*1.02-.10,0.,1.));
 sirma+=float3(.5,.42,.25)*pow(max(egim,0.),7.);
 float dx=min(u.x,1.-u.x)*boy.x/boy.y,dy=min(s,(alt-s)*.94);
 float d=min(dx,dy);
 float kus=smoothstep(.012,.015,d)*smoothstep(.022,.019,d)+smoothstep(.050,.053,d)*smoothstep(.060,.057,d);
 float yol=(dx<dy?s:u.x*boy.x/boy.y)*26.;
 float zig=abs(fract(yol)-.5)*.034+.0275;
 kus=max(kus,smoothstep(.0045,.0025,abs(d-zig)));
 float2 hc=float2(u.x*boy.x/boy.y,s)*8.5;float2 c=fract(hc+float2(.5*mod(floor(hc.y),2.),0.))-.5;
 float y=yildiz(c);
 float ag=smoothstep(.025,.010,abs(y-.215))+smoothstep(.10,.08,length(c))*.9;
 ag*=smoothstep(.064,.075,d)*.40;
 float sac=smoothstep(.985,1.,s/max(alt,.01))*0.;
 float3 r=mix(al*doku,sirma*(.88+.12*h(floor(p*float2(.8,2.4)))),clamp(max(kus,ag)+sac,0.,1.));
 r*=smoothstep(-.02,.10,s)*.55+.45;
 return half4(half3(r*kenar),kenar);}`;

// Hilat: koyu zümrüt kadife üstüne sırma kemer ağı, omuzdan inen kıvrımlar, yakada samur kürk. Tören ışığı geçerken
// teller tek tek parlar. Birim: omuz yarısı; tek yan çizilir, öbürü aynasıdır.
const SIRMA = `uniform float olc;uniform float t;uniform float tarama;uniform float ayna;${GURULTU}
float kat(float2 q){float a=q.x/(.62+q.y*.42);
 float k=g(float2(a*4.6+2.,q.y*.75))*.60+g(float2(a*9.5+5.,q.y*1.1+3.))*.28+g(float2(a*23.,q.y*1.7+8.))*.12;
 return k*smoothstep(-.05,.60,q.y)+.10*sin(a*3.+1.);}
half4 main(float2 p){
 float2 q=p/olc;
 float e=.022;float k0=kat(q);float2 eg=float2(kat(q+float2(e,0))-k0,kat(q+float2(0,e))-k0)/e;
 float kiv=clamp(-eg.x*.36+eg.y*.18,-1.,1.);
 float kol=.80+.09*q.y;float kolg=exp(-pow((q.x-kol)/.045,2.))*smoothstep(.42,.72,q.y);
 float govde=1.-.55*smoothstep(.72,1.30,q.x)-.22*smoothstep(.7,1.7,q.y);
 float omuz=exp(-pow((q.y-.13-.20*q.x*q.x)/.13,2.));
 float isik=clamp((.44+kiv*.50+omuz*.40)*govde*(1.-.62*kolg),0.,1.25);
 float2 d0=q+float2(k0*.055,0.);
 float3 kad=mix(float3(.004,.034,.033),float3(.020,.205,.175),clamp(isik,0.,1.));
 kad+=float3(.07,.20,.165)*pow(clamp(kiv+.10,0.,1.),2.4)*.8;
 float2 w=float2(d0.x*3.0+.30,d0.y*2.35+.18);
 float satir=floor(w.y);float2 c=float2(fract(w.x+.5*mod(satir,2.))-.5,fract(w.y)-.5);
 float2 c2=float2(fract(w.x+.5*mod(satir+1.,2.))-.5,c.y);
 float ko=length(float2(c.x*1.02,c.y*.84-.09*(.5-abs(c.x))));
 float ag=smoothstep(.030,.012,abs(ko-.400))+smoothstep(.016,.006,abs(ko-.345));
 float y=yildiz(c*1.05);
 ag=max(ag,smoothstep(.020,.007,abs(y-.215)));
 float yap=length(c);float acy=atan(c.y,c.x);
 ag=max(ag,smoothstep(.018,.0,yap-.120-.045*cos(acy*8.)));
 ag*=1.-.9*smoothstep(.030,.018,yap);
 ag=max(ag,smoothstep(.018,.004,length(float2(c2.x,abs(c2.y)-.5))-.055));
 ag=clamp(ag,0.,1.);
 float tel=.78+.22*sin(p.x*1.7+p.y*2.9);
 float3 sir=mix(float3(.20,.105,.02),float3(1.,.78,.36),clamp(isik*1.35-.05,0.,1.))*tel;
 float bant=exp(-pow((q.x*ayna*.55+q.y*.50-tarama)/.17,2.));
 float nok=h(floor(p*.6)+floor(t*8.)*.13);
 sir+=float3(1.,.88,.58)*bant*(.55+1.5*step(.90,nok))*(.4+.6*isik);
 kad+=float3(.10,.26,.20)*bant*.55*isik;
 sir+=float3(1.,.9,.6)*step(.993,h(floor(p*.42)+floor(t*5.)))*.8*isik;
 float3 r=mix(kad,sir,ag);
 float u=clamp((q.y+.05)/.71,0.,1.);
 float yx=.27*(1.-u*(.70+.30*u));
 float dx=(q.x-yx)*(q.y<.66?.90:1.);
 float2 kr=float2(q.x*34.+q.y*9.,q.y*17.-q.x*13.);
 float tuy=o(kr)*.6+g(kr*3.1)*.4;
 float en=.135+.050*(tuy-.5);
 float ad=abs(dx);
 float mu=smoothstep(en,en-.022,ad);
 float yuv=sqrt(max(0.,1.-pow(ad/(en+.012),2.)));
 float3 kurk=mix(float3(.045,.020,.012),float3(.40,.245,.145),clamp(pow(tuy,1.5)*1.35*yuv*(.55+.5*smoothstep(.10,-.10,dx)),0.,1.));
 kurk+=float3(.42,.34,.27)*smoothstep(.70,.88,tuy)*yuv*.42;
 kurk*=mix(.30,1.,smoothstep(-.12,.10,q.y));
 kurk+=float3(.5,.36,.2)*bant*.20*yuv;
 r*=1.-.60*smoothstep(en+.13,en,ad)*(1.-mu)*step(0.,dx);
 r=mix(r,kurk,mu);
 return half4(half3(r),1.);}`;

// Işık hüzmeleri: kenarları yumuşak, ağır dönen.
const HUZME = `uniform float2 orta;uniform float r;uniform float t;uniform float guc;${GURULTU}
half4 main(float2 p){
 float2 q=(p-orta)/r;float u=length(q);if(u>1.)return half4(0);
 float a=atan(q.y,q.x);float2 y=float2(cos(a),sin(a));
 float n=g(y*3.4+float2(t*.10,1.3))*g(y*6.8+float2(4.,-t*.13));
 float s=smoothstep(.16,.62,n)*pow(1.-u,1.5)*smoothstep(.10,.34,u);
 return half4(half3(float3(1.,.70,.32)*s*guc),0.);}`;

export interface Kaynak {
  buhar: SkRuntimeEffect; kumas: SkRuntimeEffect; sirma: SkRuntimeEffect; huzme: SkRuntimeEffect;
  yaprak: SkPath; damar: SkPath; sise: SkPath; kapak: SkPath; onYuz: SkPath;
}
let kaynak: Kaynak | null | undefined;
/** Gölgelendiriciler ve biçimler bir kez kurulur; aygıt derleyemezse null döner, sahne durağan yedeğe iner. */
export function armaganKaynagi(): Kaynak | null {
  if (kaynak !== undefined) return kaynak;
  try {
    const e = (x: string) => Skia.RuntimeEffect.Make(x), y = (x: string) => Skia.Path.MakeFromSVGString(x);
    const k = {
      buhar: e(BUHAR), kumas: e(KUMAS), sirma: e(SIRMA), huzme: e(HUZME),
      // Gül yaprağı (birim kare içinde), ortasındaki kıvrım
      yaprak: y("M0 .52C-.34 .40 -.54 .06 -.44 -.24C-.37 -.45 -.16 -.52 0 -.38C.16 -.52 .37 -.45 .44 -.24C.54 .06 .34 .40 0 .52Z"),
      damar: y("M0 .44C-.10 .18 -.10 -.10 0 -.34"),
      // Gülabdan: boğumlu ince boyun, armudi gövde, ayak (boy 1, ağzı 0,0)
      sise: y("M-.018 0L.018 0L.022 .02L.016 .05C.03 .06 .03 .085 .016 .095L.022 .30C.024 .34 .05 .35 .05 .375C.05 .40 .026 .405 .028 .43C.034 .50 .165 .55 .175 .70C.18 .80 .12 .87 .06 .895L.055 .925C.10 .94 .125 .96 .13 1L-.13 1C-.125 .96 -.10 .94 -.055 .925L-.06 .895C-.12 .87 -.18 .80 -.175 .70C-.165 .55 -.034 .50 -.028 .43C-.026 .405 -.05 .40 -.05 .375C-.05 .35 -.024 .34 -.022 .30L-.016 .095C-.03 .085 -.03 .06 -.016 .05L-.022 .02Z"),
      // Sini kapağı (sahan): tabanı y=0, tepesi topuzlu
      kapak: y("M-1 0C-.98 -.10 -.92 -.18 -.86 -.26C-.70 -.62 -.34 -.80 -.10 -.84C-.08 -.90 -.12 -.94 -.10 -1C-.08 -1.08 .08 -1.08 .10 -1C.12 -.94 .08 -.90 .10 -.84C.34 -.80 .70 -.62 .86 -.26C.92 -.18 .98 -.10 1 0C.70 .16 -.70 .16 -1 0Z"),
      // Hilatın bir yanı: boyundan omuza, kola, eteğe; öbür yanı aynası (birim: omuz yarısı)
      onYuz: y("M.17 -.09C.30 -.09 .38 -.03 .47 .01C.60 .06 .76 .09 .91 .16C1.09 .25 1.19 .44 1.27 .70C1.36 1.02 1.42 1.40 1.46 2.2L0 2.2L0 .46C.07 .30 .14 .12 .17 -.09Z"),
    };
    kaynak = Object.values(k).every(Boolean) ? (k as Kaynak) : null;
  } catch { kaynak = null; }
  return kaynak;
}

export interface Yuz { resim: SkImage; sx: number; sy: number; boy: number } // kaynak resimdeki kare yüz penceresi (piksel)
/** Sahnenin yerleşimi: W×H sahne alanı, portrenin yeri, yazının başladığı yükseklik. */
export interface Duzen { tur: SahneTuru; W: number; H: number; ust: number; px: number; py: number; pr: number; yazi: number }

/** Kademe büyüdükçe sahne büyür: masada şerit, bütün masa, neredeyse bütün ekran, tam ekran. `yazi`: yazıya ayrılan boy. */
export function sahneDuzeni(tur: SahneTuru, W: number, ekran: number, ust: number, alt: number, yazi: number): Duzen {
  const pay = tur === "gulsuyu" ? 0.40 : tur === "sancak" ? 0.86 : tur === "hilat" ? 1 : 0.64;
  const H = Math.round(tur === "hilat" ? ekran : Math.min(ekran, Math.max(ekran * pay, ust + yazi + (tur === "sancak" ? 300 : tur === "gulsuyu" ? 150 : 230))));
  const y = H - yazi - (tur === "hilat" ? alt + 26 : 22), bos = y - ust;
  if (tur === "hilat") {
    const pr = Math.min(W * 0.42, bos * 0.335, 190);
    return { tur, W, H, ust, px: W / 2, py: ust + bos * 0.08 + pr, pr, yazi: y };
  }
  if (tur === "sancak") {
    const pr = Math.min(W * 0.17, bos * 0.155, 84);
    return { tur, W, H, ust, px: W / 2, py: ust + bos * 0.40, pr, yazi: y };
  }
  if (tur === "sini") {
    const pr = Math.min(W * 0.14, bos * 0.21, 72);
    return { tur, W, H, ust, px: W / 2, py: ust + 14 + pr, pr, yazi: y };
  }
  const pr = Math.min(tur === "gulsuyu" ? 58 : 88, bos * 0.36);
  return { tur, W, H, ust, px: W / 2, py: ust + bos * 0.52, pr, yazi: y };
}

const yum = (a: number, b: number, x: number) => { "worklet"; const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const sac = (i: number, k: number) => { "worklet"; const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const rk = (r: number, g: number, b: number, a = 1) => { "worklet"; return Float32Array.of(r, g, b, a); };

/** Bütün sahnenin görünürlüğü: yumuşak giriş ve çıkış (yazı da bunu okur). */
export function perde(tur: SahneTuru, ms: number): number {
  "worklet";
  const son = SURE[tur].toplam;
  return yum(0, 320, ms) * (1 - yum(son - CIKIS, son, ms));
}

function hale(c: SkCanvas, x: number, y: number, r: number, renk: [number, number, number], a: number) {
  "worklet";
  if (a <= 0.004 || r <= 0) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Plus);
  const k = (m: number) => rk(renk[0], renk[1], renk[2], Math.min(1, a * m));
  p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, [k(1), k(0.42), k(0.12), k(0)], [0, 0.25, 0.58, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, p);
}

/** Yazının altından sonra perdenin eridiği pay (px); tam ekran sahnede yok. */
export const ERIME = 64;
/** Zemin: hanı karartan sıcak perde; tam ekran değilse altı erir, masanın geri kalanı görünür kalır. */
function zemin(c: SkCanvas, d: Duzen, a: number) {
  "worklet";
  const p = Skia.Paint(), tam = d.tur === "hilat", H = d.H + (tam ? 0 : ERIME);
  const k = (m: number) => rk(0.055, 0.032, 0.022, a * m);
  p.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: 0, y: H }, tam ? [k(0.97), k(0.95), k(0.98)] : [k(0.97), k(0.965), k(0)], tam ? [0, 0.5, 1] : [0, (d.H - 6) / H, 1], TileMode.Clamp));
  c.drawRect(Skia.XYWHRect(0, 0, d.W, H), p);
}

/** Yuvarlak portre: sıcak ışık, yaldızlı çift halka. Yüzü bilinmeyen kişide boş madalyon (baş harfleri yazı katmanı koyar). */
function portre(c: SkCanvas, d: Duzen, yuz: Yuz | null, a: number, parla: number, kay = 0) {
  "worklet";
  const x = d.px + kay, y = d.py, r = d.pr;
  hale(c, x, y, r * 2.5, [0.85, 0.50, 0.18], a * (0.32 + 0.38 * parla));
  c.save();
  const yol = Skia.Path.Circle(x, y, r);
  c.clipPath(yol, ClipOp.Intersect, true);
  const p = Skia.Paint(); p.setAntiAlias(true); p.setAlphaf(a);
  if (yuz) c.drawImageRectOptions(yuz.resim, Skia.XYWHRect(yuz.sx, yuz.sy, yuz.boy, yuz.boy), Skia.XYWHRect(x - r * 1.30, y - r * 1.06, r * 2.60, r * 2.60), FilterMode.Linear, MipmapMode.Linear, p);
  else {
    p.setShader(Skia.Shader.MakeRadialGradient({ x: x - r * 0.3, y: y - r * 0.4 }, r * 1.7, [rk(0.42, 0.20, 0.11, a), rk(0.16, 0.07, 0.045, a)], [0, 1], TileMode.Clamp));
    c.drawCircle(x, y, r, p);
  }
  c.restore();
  const h = Skia.Paint(); h.setAntiAlias(true); h.setStyle(PaintStyle.Stroke); h.setStrokeWidth(Math.max(2, r * 0.045));
  h.setShader(Skia.Shader.MakeLinearGradient({ x: x - r, y: y - r }, { x: x + r, y: y + r }, [rk(1, 0.90, 0.58, a), rk(0.62, 0.40, 0.13, a), rk(0.98, 0.80, 0.42, a)], [0, 0.55, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, h);
  h.setStrokeWidth(Math.max(1, r * 0.014));
  c.drawCircle(x, y, r * 1.09, h);
}

const PEMBE: [number, number, number][] = [[0.80, 0.09, 0.20], [0.92, 0.26, 0.36], [0.97, 0.52, 0.58], [0.64, 0.04, 0.13]];
/** Bir gül yaprağı: kendi ekseninde döner (yandan görününce incelir), ucu açık dibi koyu. */
function yaprak(c: SkCanvas, k: Kaynak, i: number, x: number, y: number, boy: number, don: number, dur: number, a: number) {
  "worklet";
  if (a <= 0.01) return;
  const n = PEMBE[i % 4]!, kos = Math.cos(don), ic = 0.72 + 0.34 * Math.abs(kos);
  c.save(); c.translate(x, y); c.rotate(dur * 57.3, 0, 0); c.scale(boy * (0.18 + 0.82 * Math.abs(kos)), boy);
  const p = Skia.Paint(); p.setAntiAlias(true);
  const s = kos < 0 ? 0.74 : 1; // yaprağın arkası daha mat
  p.setShader(Skia.Shader.MakeLinearGradient({ x: -0.2, y: -0.5 }, { x: 0.15, y: 0.55 }, [
    rk(Math.min(1, n[0] * ic * s + 0.14), Math.min(1, n[1] * ic * s + 0.12), Math.min(1, n[2] * ic * s + 0.12), a), rk(n[0] * ic * s, n[1] * ic * s, n[2] * ic * s, a), rk(n[0] * 0.55 * s, n[1] * 0.4, n[2] * 0.45, a)], [0, 0.5, 1], TileMode.Clamp));
  c.drawPath(k.yaprak, p);
  const z = Skia.Paint(); z.setAntiAlias(true); z.setStyle(PaintStyle.Stroke); z.setStrokeWidth(0.035); z.setStrokeCap(StrokeCap.Round); z.setColor(rk(n[0] * 0.5, n[1] * 0.3, n[2] * 0.4, a * 0.45));
  c.drawPath(k.damar, z);
  c.restore();
}

/** Yukarıdan süzülen yapraklar: üç derinlik; en öndekiler iri ve hızlı, yazının önüne düşmez (yazıya varınca erir). */
function yapraklar(c: SkCanvas, k: Kaynak, d: Duzen, ms: number, adet: number, on: boolean, a: number) {
  "worklet";
  for (let i = 0; i < adet; i++) {
    const kat = i % 3, onde = kat === 2;
    if (onde !== on) continue;
    const hiz = [0.20, 0.27, 0.38][kat]! * (0.85 + 0.3 * sac(i, 1)), t = ms / 1000 - sac(i, 2) * 2.6;
    if (t < 0) continue;
    const dip = onde ? d.yazi - 16 : d.yazi + 6, yol = t * hiz * d.H * 0.92, y = -30 + yol;
    if (y > dip) continue;
    const sal = Math.sin(t * (1.5 + sac(i, 4)) + i * 1.9);
    const x = (sac(i, 3) * 1.12 - 0.06) * d.W + sal * (14 + 22 * sac(i, 5));
    const boy = [10, 15, 23][kat]! * (0.8 + 0.5 * sac(i, 6)) * Math.min(1.25, d.W / 390);
    yaprak(c, k, i, x, y, boy, t * (2.2 + 1.6 * sac(i, 7)) + i, sal * 0.7 + i, a * [0.62, 0.95, 1][kat]! * (1 - yum(dip - 70, dip, y)));
  }
}

function buhar(c: SkCanvas, k: Kaynak, x: number, y: number, en: number, boy: number, t: number, guc: number, renk: [number, number, number]) {
  "worklet";
  if (guc <= 0.01) return;
  const p = Skia.Paint(); p.setBlendMode(BlendMode.Screen);
  p.setShader(k.buhar.makeShader([x, y, en, boy, t, guc, renk[0], renk[1], renk[2]]));
  c.drawRect(Skia.XYWHRect(x - en, y - boy, en * 2, boy), p);
}

// ---------------------------------------------------------------- gül suyu

function gulsuyu(c: SkCanvas, k: Kaynak, d: Duzen, yuz: Yuz | null, ms: number, a: number) {
  "worklet";
  const gel = yum(80, 720, ms), eg = yum(480, 1050, ms) * (1 - yum(2350, 2900, ms)), sallan = Math.sin(Math.max(0, ms - 1000) / 105) * 0.055 * eg;
  const t = ms / 1000, r = d.pr;
  portre(c, d, yuz, a, yum(1000, 1900, ms));
  buhar(c, k, d.px, d.py + r * 1.5, r * 2.5, r * 2.9, t, 0.62 * a * yum(1100, 2000, ms), [0.98, 0.72, 0.74]);
  // şişe sağ üstten gelir, portreye eğilir
  const boy = r * 2.75, aci = -0.35 - 1.72 * eg + sallan;
  const ax = d.px + r * 1.12 + (1 - gel) * r * 1.6, ay = d.py - r * 0.74;
  c.save(); c.translate(ax, ay); c.rotate(aci * 57.3, 0, 0);
  const p = Skia.Paint(); p.setAntiAlias(true); p.setAlphaf(a * gel);
  c.save(); c.scale(boy, boy);
  p.setShader(Skia.Shader.MakeLinearGradient({ x: -0.18, y: 0 }, { x: 0.18, y: 0 }, [rk(0.30, 0.20, 0.09), rk(0.98, 0.88, 0.62), rk(0.72, 0.52, 0.22), rk(0.36, 0.22, 0.09), rk(0.92, 0.74, 0.40), rk(0.22, 0.13, 0.05)], [0, 0.24, 0.44, 0.70, 0.90, 1], TileMode.Clamp));
  c.drawPath(k.sise, p);
  // gövdedeki kazıma kuşaklar
  c.clipPath(k.sise, ClipOp.Intersect, true);
  const z = Skia.Paint(); z.setAntiAlias(true); z.setStyle(PaintStyle.Stroke); z.setColor(rk(0.20, 0.10, 0.03, 0.6 * a * gel)); z.setStrokeWidth(0.007);
  for (const y of [0.60, 0.625, 0.775, 0.80]) c.drawOval(Skia.XYWHRect(-0.2, y - 0.018, 0.4, 0.036), z);
  z.setStrokeWidth(0.009);
  for (let i = -3; i <= 3; i++) { const x = Math.sin(i * 0.42) * 0.17; c.drawOval(Skia.XYWHRect(x - 0.022 * Math.cos(i * 0.42), 0.665, 0.044 * Math.cos(i * 0.42), 0.075), z); }
  c.restore(); c.restore();
  // damlalar: ağızdan yay çizip dağılır
  const dm = Skia.Paint(); dm.setAntiAlias(true);
  for (let i = 0; i < 46; i++) {
    const dog = 1000 + i * 29 + sac(i, 1) * 60, u = (ms - dog) / 1000;
    if (u < 0 || u > 1.15) continue;
    const vx = -(0.9 + 1.7 * sac(i, 2)) * r, vy = -(0.35 + 0.9 * sac(i, 3)) * r;
    const x = ax + vx * u * 1.25, y = ay + vy * u + 2.35 * r * u * u, al = a * (1 - yum(0.75, 1.15, u)), b = r * (0.020 + 0.028 * sac(i, 4));
    if (y > d.yazi - 6) continue;
    hale(c, x, y, b * 5, [0.95, 0.62, 0.55], al * 0.5);
    dm.setColor(rk(1, 0.93, 0.90, al)); c.drawCircle(x, y, b, dm);
  }
  for (let i = 0; i < 7; i++) {
    const t0 = 1050 + i * 190, u = (ms - t0) / 1600; if (u < 0 || u > 1) continue;
    const yn = i % 2 ? 1 : -1;
    yaprak(c, k, i, d.px + yn * r * (0.5 + sac(i, 8) * 1.7) + Math.sin(u * 5 + i) * 10, d.py - r * 1.5 + u * r * 2.9, r * 0.24, u * 7 + i, u * 2 + i, a * yum(0, 0.15, u) * (1 - yum(0.75, 1, u)));
  }
}

// ---------------------------------------------------------------- sini

function kure(c: SkCanvas, x: number, y: number, r: number, n: [number, number, number], a: number) {
  "worklet";
  const p = Skia.Paint(); p.setAntiAlias(true);
  p.setShader(Skia.Shader.MakeRadialGradient({ x: x - r * 0.35, y: y - r * 0.42 }, r * 1.55, [rk(Math.min(1, n[0] * 1.5 + 0.18), Math.min(1, n[1] * 1.5 + 0.14), Math.min(1, n[2] * 1.4 + 0.10), a), rk(n[0], n[1], n[2], a), rk(n[0] * 0.28, n[1] * 0.24, n[2] * 0.22, a)], [0, 0.42, 1], TileMode.Clamp));
  c.drawCircle(x, y, r, p);
}
function kase(c: SkCanvas, x: number, y: number, r: number, dolu: [number, number, number], a: number) {
  "worklet";
  const p = Skia.Paint(); p.setAntiAlias(true);
  p.setShader(Skia.Shader.MakeLinearGradient({ x: x - r, y: 0 }, { x: x + r, y: 0 }, [rk(0.24, 0.10, 0.04, a), rk(0.95, 0.60, 0.34, a), rk(0.55, 0.27, 0.12, a), rk(0.80, 0.46, 0.24, a), rk(0.20, 0.08, 0.03, a)], [0, 0.26, 0.52, 0.80, 1], TileMode.Clamp));
  c.drawOval(Skia.XYWHRect(x - r * 0.72, y - r * 0.05, r * 1.44, r * 0.62), p);
  c.drawOval(Skia.XYWHRect(x - r, y - r * 0.40, r * 2, r * 0.80), p);
  const q = Skia.Paint(); q.setAntiAlias(true);
  q.setShader(Skia.Shader.MakeRadialGradient({ x: x - r * 0.25, y: y - r * 0.2 }, r * 1.1, [rk(Math.min(1, dolu[0] * 1.35), Math.min(1, dolu[1] * 1.35), Math.min(1, dolu[2] * 1.3), a), rk(dolu[0] * 0.55, dolu[1] * 0.5, dolu[2] * 0.45, a)], [0, 1], TileMode.Clamp));
  c.drawOval(Skia.XYWHRect(x - r * 0.88, y - r * 0.34, r * 1.76, r * 0.66), q);
}
function sini(c: SkCanvas, k: Kaynak, d: Duzen, yuz: Yuz | null, ms: number, a: number) {
  "worklet";
  const gel = yum(100, 900, ms), t = ms / 1000;
  const E = Math.min(d.W * 0.43, 210), y0 = d.yazi - E * 0.52, y = y0 + (1 - gel) * E * 0.7, x = d.px, al = a * yum(0, 0.6, gel);
  const kalk = yum(1050, 1950, ms);
  hale(c, x, y, E * 1.7, [0.70, 0.34, 0.10], al * 0.5);
  portre(c, d, yuz, a, yum(1300, 2200, ms));
  // tepsi
  const gl = Skia.Paint(); gl.setAntiAlias(true);
  gl.setShader(Skia.Shader.MakeRadialGradient({ x, y: y + E * 0.16 }, E * 1.15, [rk(0, 0, 0, 0.75 * al), rk(0, 0, 0, 0)], [0.55, 1], TileMode.Clamp));
  c.drawOval(Skia.XYWHRect(x - E * 1.15, y - E * 0.30, E * 2.3, E * 0.86), gl);
  const p = Skia.Paint(); p.setAntiAlias(true);
  const bakir = (m: number) => [rk(0.25 * m, 0.10 * m, 0.04 * m, al), rk(Math.min(1, 1.0 * m), 0.66 * m, 0.38 * m, al), rk(0.60 * m, 0.30 * m, 0.13 * m, al), rk(0.88 * m, 0.52 * m, 0.27 * m, al), rk(0.22 * m, 0.09 * m, 0.03 * m, al)];
  const yatay = (m: number) => Skia.Shader.MakeLinearGradient({ x: x - E, y: y - E * 0.2 }, { x: x + E, y: y + E * 0.2 }, bakir(m), [0, 0.24, 0.52, 0.80, 1], TileMode.Clamp);
  p.setShader(yatay(0.62)); c.drawOval(Skia.XYWHRect(x - E, y - E * 0.33, E * 2, E * 0.74), p);
  p.setShader(yatay(1)); c.drawOval(Skia.XYWHRect(x - E, y - E * 0.37, E * 2, E * 0.74), p);
  p.setShader(yatay(0.5)); c.drawOval(Skia.XYWHRect(x - E * 0.91, y - E * 0.325, E * 1.82, E * 0.665), p);
  const z = Skia.Paint(); z.setAntiAlias(true); z.setStyle(PaintStyle.Stroke); z.setStrokeWidth(1.4); z.setColor(rk(1, 0.78, 0.46, 0.55 * al));
  c.drawOval(Skia.XYWHRect(x - E * 0.84, y - E * 0.30, E * 1.68, E * 0.615), z);
  for (let i = 0; i < 34; i++) { const g = i * 0.1848, cx = Math.cos(g) * E * 0.875, cy = Math.sin(g) * E * 0.318; c.drawCircle(x + cx, y + 0.008 * E + cy, 1.6, z); }
  // nimetler: arkadan öne
  kase(c, x - E * 0.46, y - E * 0.13, E * 0.20, [0.72, 0.22, 0.08], al);
  kase(c, x + E * 0.47, y - E * 0.13, E * 0.20, [0.62, 0.52, 0.20], al);
  for (let i = 0; i < 9; i++) kure(c, x + E * (0.47 + (sac(i, 1) - 0.5) * 0.22), y - E * (0.15 + 0.07 * sac(i, 2)), E * 0.034, i % 2 ? [0.30, 0.34, 0.08] : [0.42, 0.10, 0.14], al);
  for (let i = 0; i < 3; i++) { kure(c, x - E * (0.64 - i * 0.13), y + E * (0.10 + (i === 1 ? 0.06 : 0)), E * 0.082, [0.62, 0.09, 0.07], al); }
  for (let i = 0; i < 12; i++) kure(c, x + E * (0.44 + (i % 4) * 0.075 + (i > 7 ? 0.035 : i > 3 ? 0.02 : 0)), y + E * (0.15 - Math.floor(i / 4) * 0.052), E * 0.046, [0.26, 0.10, 0.26], al);
  // orta sahan: safranlı pilav
  kase(c, x, y + E * 0.04, E * 0.36, [0.86, 0.60, 0.16], al);
  const pl = Skia.Paint(); pl.setAntiAlias(true);
  pl.setShader(Skia.Shader.MakeRadialGradient({ x: x - E * 0.08, y: y - E * 0.20 }, E * 0.44, [rk(1, 0.86, 0.42, al), rk(0.90, 0.60, 0.16, al), rk(0.46, 0.23, 0.05, al)], [0, 0.45, 1], TileMode.Clamp));
  c.save(); c.clipRect(Skia.XYWHRect(x - E * 0.4, y - E * 0.4, E * 0.8, E * 0.455), ClipOp.Intersect, true);
  c.drawOval(Skia.XYWHRect(x - E * 0.28, y - E * 0.20, E * 0.56, E * 0.42), pl); c.restore();
  const tn = Skia.Paint(); tn.setAntiAlias(true); tn.setStyle(PaintStyle.Stroke); tn.setStrokeCap(StrokeCap.Round); tn.setStrokeWidth(E * 0.011);
  for (let i = 0; i < 90; i++) {
    const g = sac(i, 3) * 6.283, u = Math.sqrt(sac(i, 4)), tx = x + Math.cos(g) * u * E * 0.25, ty = y - E * 0.035 + Math.sin(g) * u * E * (Math.sin(g) < 0 ? 0.155 : 0.07), s = sac(i, 5) * 3.1;
    tn.setColor(i % 3 ? rk(1, 0.90, 0.55, 0.8 * al) : rk(0.70, 0.40, 0.08, 0.7 * al));
    c.drawLine(tx, ty, tx + Math.cos(s) * E * 0.018, ty + Math.sin(s) * E * 0.012, tn);
  }
  for (let i = 0; i < 11; i++) kure(c, x + Math.cos(i * 2.4) * E * (0.05 + 0.017 * i), y - E * 0.10 + Math.sin(i * 2.4) * E * (0.02 + 0.008 * i), E * 0.017, [0.70, 0.05, 0.10], al);
  buhar(c, k, x, y - E * 0.02, E * 0.62, E * 1.25, t, 0.75 * al * yum(1300, 2100, ms), [0.95, 0.86, 0.72]);
  buhar(c, k, x - E * 0.46, y - E * 0.12, E * 0.26, E * 0.7, t + 3, 0.55 * al * yum(1500, 2300, ms), [0.95, 0.86, 0.72]);
  // kapak kalkar
  const ka = al * (1 - yum(0.62, 1, kalk));
  if (ka > 0.01) {
    c.save(); c.translate(x + kalk * E * 0.16, y + E * 0.03 - kalk * E * 0.62); c.rotate(kalk * 13, 0, 0); c.scale(E * 0.37, E * 0.37);
    const q = Skia.Paint(); q.setAntiAlias(true);
    q.setShader(Skia.Shader.MakeLinearGradient({ x: -1, y: -0.4 }, { x: 1, y: 0.1 }, [rk(0.26, 0.11, 0.04, ka), rk(1, 0.74, 0.46, ka), rk(0.62, 0.31, 0.14, ka), rk(0.34, 0.14, 0.06, ka), rk(0.92, 0.56, 0.30, ka), rk(0.20, 0.08, 0.03, ka)], [0, 0.26, 0.42, 0.68, 0.88, 1], TileMode.Clamp));
    c.drawPath(k.kapak, q);
    const s = Skia.Paint(); s.setAntiAlias(true); s.setStyle(PaintStyle.Stroke); s.setStrokeWidth(0.016); s.setColor(rk(0.20, 0.08, 0.03, 0.7 * ka));
    c.clipPath(k.kapak, ClipOp.Intersect, true);
    for (const b of [-0.18, -0.24, -0.56, -0.62]) c.drawOval(Skia.XYWHRect(-1.05, b - 0.10, 2.1, 0.24), s);
    c.restore();
  }
}

// ---------------------------------------------------------------- sancak

function sancak(c: SkCanvas, k: Kaynak, d: Duzen, yuz: Yuz | null, ms: number, a: number) {
  "worklet";
  const t = ms / 1000, en = Math.min(d.W * 0.80, 360), ust = d.ust + 14, boy = d.yazi - ust - 6, x = d.W / 2 - en / 2;
  const ac = yum(260, 1350, ms) * 1.02;
  hale(c, d.W / 2, ust + boy * 0.42, d.W * 0.85, [0.55, 0.14, 0.07], a * 0.55);
  c.saveLayer(((): ReturnType<typeof Skia.Paint> => { const p = Skia.Paint(); p.setAlphaf(a); return p; })());
  // kumaşın arkaya düşen gölgesi, sonra kumaş
  const p = Skia.Paint(); p.setAntiAlias(true);
  p.setShader(k.kumas.makeShader([x, ust, en, boy, t, ac]));
  c.drawRect(Skia.XYWHRect(x - en * 0.06, ust, en * 1.12, boy), p);
  // açılmamış rulo
  if (ac < 1) {
    const ry = ust + boy * ac, rr = (1 - ac) * 13 + 5, r = Skia.Paint(); r.setAntiAlias(true);
    r.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: ry - rr }, { x: 0, y: ry + rr }, [rk(0.30, 0.02, 0.04), rk(0.86, 0.16, 0.15), rk(0.22, 0.01, 0.03)], [0, 0.4, 1], TileMode.Clamp));
    c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 2, ry - rr, en + 4, rr * 2), rr, rr), r);
  }
  // gönder ve uçları
  const g = Skia.Paint(); g.setAntiAlias(true);
  g.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: ust - 7 }, { x: 0, y: ust + 6 }, [rk(0.98, 0.84, 0.50), rk(0.62, 0.38, 0.12), rk(0.20, 0.10, 0.03)], [0, 0.5, 1], TileMode.Clamp));
  c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x - 16, ust - 6, en + 32, 11), 5, 5), g);
  kure(c, x - 18, ust, 9, [0.80, 0.56, 0.20], 1); kure(c, x + en + 18, ust, 9, [0.80, 0.56, 0.20], 1);
  c.restore();
  const pa = a * yum(1150, 1750, ms), kay = Math.sin(0.40 * 4.2 - t * 1.9) * 0.020 * 0.40 * en;
  // madalyonun yatağı: kumaşta koyu yuva, çevresinde sırma şemse
  if (pa > 0.01) {
    const y = Skia.Paint(); y.setAntiAlias(true);
    y.setShader(Skia.Shader.MakeRadialGradient({ x: d.px + kay, y: d.py }, d.pr * 1.9, [rk(0.16, 0.01, 0.02, 0.95 * pa), rk(0.16, 0.01, 0.02, 0.80 * pa), rk(0.16, 0.01, 0.02, 0)], [0, 0.66, 1], TileMode.Clamp));
    c.drawCircle(d.px + kay, d.py, d.pr * 1.9, y);
    const s = Skia.Paint(); s.setAntiAlias(true); s.setColor(rk(0.96, 0.76, 0.36, pa));
    for (let i = 0; i < 24; i++) { const q = i * 0.2618, u = d.pr * (i % 2 ? 1.27 : 1.33); c.drawCircle(d.px + kay + Math.cos(q) * u, d.py + Math.sin(q) * u, d.pr * (i % 2 ? 0.026 : 0.050), s); }
    portre(c, d, yuz, pa, yum(1600, 2600, ms) * 0.8, kay);
  }
}

// ---------------------------------------------------------------- hilat

function hilat(c: SkCanvas, k: Kaynak, d: Duzen, yuz: Yuz | null, ms: number, a: number) {
  "worklet";
  const t = ms / 1000, r = d.pr, x = d.px, y = d.py, giy = yum(650, 1750, ms), parla = yum(1650, 2500, ms);
  hale(c, x, y + r * 0.4, r * 3.3, [0.80, 0.46, 0.14], a * (0.30 + 0.42 * parla));
  // ışık hüzmeleri: giydirildiği an açılır, ağır döner
  if (parla > 0.01) {
    const p = Skia.Paint(), u = r * 3.6; p.setBlendMode(BlendMode.Plus);
    p.setShader(k.huzme.makeShader([x, y - r * 0.1, u, t, a * parla * 0.55]));
    c.drawCircle(x, y - r * 0.1, u, p);
  }
  // yüz: kenarı karanlığa erir, omuzları hilat örter
  const ya = a * yum(80, 700, ms);
  if (yuz) {
    c.saveLayer(((): ReturnType<typeof Skia.Paint> => { const p = Skia.Paint(); p.setAlphaf(ya); return p; })());
    const p = Skia.Paint(); p.setAntiAlias(true);
    c.drawImageRectOptions(yuz.resim, Skia.XYWHRect(yuz.sx, yuz.sy, yuz.boy, yuz.boy), Skia.XYWHRect(x - r * 1.30, y - r * 1.12, r * 2.60, r * 2.60), FilterMode.Linear, MipmapMode.Linear, p);
    const m = Skia.Paint(); m.setBlendMode(BlendMode.DstIn);
    m.setShader(Skia.Shader.MakeRadialGradient({ x, y: y - r * 0.02 }, r * 1.16, [rk(0, 0, 0, 1), rk(0, 0, 0, 1), rk(0, 0, 0, 0)], [0, 0.66, 1], TileMode.Clamp));
    c.drawRect(Skia.XYWHRect(x - r * 1.4, y - r * 1.3, r * 2.8, r * 2.9), m);
    c.restore();
  } else portre(c, { ...d, pr: r * 0.8 }, null, ya, parla);
  // hilat: iki yanı omuza kapanır
  if (giy > 0.001) {
    const S = r * 0.93, oy = y + r * 0.66 + (1 - giy) * r * 0.55, ta = a * yum(0, 0.45, giy), tarama = -0.9 + 2.9 * yum(1650, 3000, ms);
    c.saveLayer(((): ReturnType<typeof Skia.Paint> => { const p = Skia.Paint(); p.setAlphaf(ta); return p; })());
    for (const yan of [-1, 1]) {
      const ox = x + yan * (1 - giy) * r * 0.85;
      const p = Skia.Paint(); p.setAntiAlias(true);
      // kesim birim ölçekte, kumaş ekran biriminde boyanır (tel ve kürk ezilmesin)
      c.save(); c.translate(ox, oy); c.rotate(yan * (1 - giy) * 16, 0, 0); c.scale(yan * S, S);
      c.clipPath(k.onYuz, ClipOp.Intersect, true); c.scale(1 / S, 1 / S);
      p.setShader(k.sirma.makeShader([S, t, tarama, yan]));
      c.drawRect(Skia.XYWHRect(-2, -S * 0.15, S * 1.5, S * 2.4), p);
      c.restore();
    }
    // yakanın kavuştuğu yerde yakutlu altın kopça
    if (giy > 0.9) {
      const ka = yum(0.9, 1, giy), ky = oy + S * 0.70;
      hale(c, x, ky, S * 0.42, [0.9, 0.58, 0.2], (0.35 + 0.4 * parla) * ka);
      for (let i = 0; i < 8; i++) kure(c, x + Math.cos(i * 0.7854) * S * 0.092, ky + Math.sin(i * 0.7854) * S * 0.092, S * 0.030, [0.80, 0.54, 0.18], ka);
      kure(c, x, ky, S * 0.082, [0.84, 0.57, 0.19], ka); kure(c, x, ky, S * 0.050, [0.62, 0.03, 0.08], ka);
    }
    // etek karanlığa erir: yazı temiz zeminde durur
    const m = Skia.Paint(); m.setBlendMode(BlendMode.DstIn);
    m.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: d.yazi - r * 0.75 }, { x: 0, y: d.yazi - 8 }, [rk(0, 0, 0, 1), rk(0, 0, 0, 0)], [0, 1], TileMode.Clamp));
    c.drawRect(Skia.XYWHRect(0, 0, d.W, d.H), m);
    c.restore();
  }
  // altın tozu: aşağıdan yükselir
  const tz = Skia.Paint(); tz.setAntiAlias(true);
  for (let i = 0; i < 64; i++) {
    const t0 = 1500 + sac(i, 1) * 1900, u = (ms - t0) / (1500 + 900 * sac(i, 2)); if (u < 0 || u > 1) continue;
    const gx = x + (sac(i, 3) - 0.5) * r * 3.4 + Math.sin(u * 5 + i) * 9, gy = d.yazi - 20 - u * (d.yazi - d.ust) * (0.55 + 0.4 * sac(i, 4)), b = 0.8 + 1.7 * sac(i, 5), al = a * yum(0, 0.15, u) * (1 - yum(0.6, 1, u)) * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7));
    hale(c, gx, gy, b * 5, [1, 0.70, 0.28], al * 0.55); tz.setColor(rk(1, 0.93, 0.66, al)); c.drawCircle(gx, gy, b, tz);
  }
}

/** Armağan sahnesinin tek karesi. */
export function armaganKaresi(c: SkCanvas, k: Kaynak, d: Duzen, yuz: Yuz | null, ms: number) {
  "worklet";
  const a = perde(d.tur, ms);
  if (a <= 0) return;
  zemin(c, d, a);
  if (d.tur === "gulsuyu") gulsuyu(c, k, d, yuz, ms, a);
  else if (d.tur === "gulyagmuru") {
    yapraklar(c, k, d, ms + 500, 84, false, a);
    portre(c, d, yuz, a, yum(700, 2000, ms));
    yapraklar(c, k, d, ms + 500, 84, true, a);
  } else if (d.tur === "sini") sini(c, k, d, yuz, ms, a);
  else if (d.tur === "sancak") sancak(c, k, d, yuz, ms, a);
  else hilat(c, k, d, yuz, ms, a);
}
