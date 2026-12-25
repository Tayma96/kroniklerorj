// Mühür: parşömene mum damlar, pirinç mühür iner, kalkınca hanenin mührü kalır. Kare saf: (ms, basış, vuruştan beri ms).
import { FilterMode, MipmapMode, Skia, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { derle, GURULTU, hale, sac, yum } from "./cizim";

/** Vuruştan sonraki akış (ms): bekler, kalkar, mühür görünür, sahne çözülür. */
export const VURUS = { kalk: 130, acik: 430, cozul: 780, toplam: 1040 } as const;
export const DAMLA = [230, 360, 500, 640] as const; // damlaların kâğıda değdiği anlar
export const BASIS = 620, BASIS_KISA = 380; // basılı tutma süresi; oturumun ilk mühründen sonra kısalır, mum da hazır dökülü gelir

// Balmumu: yükseklik alanından ışıklanır. Vuruşla (`iz`) çukurda hanenin arması belirir (lib/assets armaImage; madalyon da sol üstten ışıklı); `sicak` yeni dökülmüş mumun parlaklığıdır.
const MUM = `uniform shader arma;uniform float2 orta;uniform float r;uniform float ez;uniform float iz;uniform float sicak;uniform float a0;uniform float3 yer;uniform float egik;${GURULTU}
float kenar(float a){return 1.+.050*sin(a*2.+a0)+.040*sin(a*3.-a0*2.)+.020*sin(a*5.+a0*3.)+.012*sin(a*8.-a0)+ez*(.045*pow(.5+.5*sin(a*3.+a0*1.7),3.)+.05);}
float yuk(float2 p){
 float2 v=p-orta;float a=atan(v.y,v.x);float d=length(v)/(r*kenar(a));
 float h=pow(max(0.,1.-d*d*d),.55)*.62;
 float ic=length(v)/(r*.70);
 float cukur=smoothstep(1.06,.92,ic);
 float dudak=exp(-pow((ic-1.09)/.085,2.))*.42;
 float damgali=mix(h,.34,cukur)+dudak;
 return mix(h,damgali,iz*smoothstep(1.02,.8,d))+.018*o(p*.11);}
half4 main(float2 p){
 float2 v=p-orta;float a=atan(v.y,v.x);float d=length(v)/(r*kenar(a));
 float kap=smoothstep(1.015,.975,d);if(kap<=0.){return half4(0.);}
 float e=1.3;float h=yuk(p);
 float3 n=normalize(float3(h-yuk(p+float2(e,0)),h-yuk(p+float2(0,e)),.062*46./r));
 float3 L=normalize(float3(-.55,-.72,.62)),H=normalize(L+float3(0,0,1));
 float nl=max(dot(n,L),0.),sp=pow(max(dot(n,H),0.),mix(38.,16.,sicak)),fr=pow(1.-n.z,2.);
 float3 koyu=float3(.20,.012,.014),orta_=float3(.60,.050,.040),acik=float3(.95,.22,.12);
 float3 c=mix(koyu,orta_,.18+.95*nl);c=mix(c,acik,.35*pow(nl,3.)+.30*sicak*(1.-d*.6));
 c+=float3(1.,.80,.62)*sp*(.42+.35*sicak)+float3(.9,.25,.12)*fr*.16;
 float ic=length(v)/(r*.70);
 if(iz>0.&&ic<1.02){
  float2 q=float2(cos(egik)*v.x-sin(egik)*v.y,sin(egik)*v.x+cos(egik)*v.y)/(r*.70)*yer.z*.99+yer.xy;
  float l=dot(arma.eval(q).rgb,half3(.3,.59,.11));float k=smoothstep(.04,.62,l);
  float3 b=mix(float3(.17,.008,.010),float3(.70,.066,.048),smoothstep(0.,.62,k))+float3(1.,.62,.48)*pow(k,3.)*(.34+.5*sicak);
  c=mix(c,b*(.80+.35*nl),smoothstep(1.02,.95,ic));}
 c*=.72+.28*smoothstep(1.,.80,d);
 return half4(half3(c*kap),kap);}`;

// Parşömen: lifli kâğıt, kararmış ve yıpranmış kenar, soldan vuran mum ışığı.
const KAGIT = `uniform float2 yer;uniform float2 boy;uniform float2 isik;${GURULTU}
half4 main(float2 p){
 float2 q=p-yer,k=min(q,boy-q);
 float yir=(o(p*.045)-.5)*9.+(g(p*.32)-.5)*2.4;
 float d=min(k.x,k.y)+yir-3.;if(d<=0.)return half4(0);
 float leke=o(p*.011+3.),ince=o(p*.055+20.),lif=pow(1.-abs(2.*g(float2(p.x*.05+p.y*.012,p.y*.33-p.x*.06)+o(p*.02)*3.)-1.),6.);
 float3 c=mix(float3(.68,.53,.33),float3(.92,.80,.60),clamp(leke*.85+ince*.35-.12,0.,1.));
 c*=1.-.035*lif;c=mix(c,float3(.50,.33,.17),smoothstep(.62,.80,o(p*.021+40.))*.22);
 c*=mix(.42,1.,smoothstep(0.,26.,d))*(.93+.07*g(p*1.7));
 float u=distance(p,isik)/boy.x;float i=(1.22-.86*smoothstep(0.,1.12,u));
 c*=float3(1.,.88,.70)*i;
 float a=smoothstep(0.,1.4,d);return half4(half3(c*a),a);}`;

// Pirinç mühür, tepeden: torna halkaları ve dönen metal parıltısı.
const PIRINC = `uniform float2 orta;uniform float r;uniform float don;uniform float al;
half4 main(float2 p){
 float2 v=(p-orta)/r;float l=length(v);if(l>1.)return half4(0);
 float a=atan(v.y,v.x);
 float hk=.5+.5*sin(l*30.);float bas=smoothstep(.46,.40,l);
 float me=.50+.26*cos(2.*a+1.9+don)+.16*cos(3.*a-.6-don*.5);
 float yu=me*(.70+.22*hk);
 float2 n=v/max(l,.001);float eg=dot(n,float2(-.61,-.79));
 yu+=smoothstep(.10,0.,abs(l-.95))*(.35*eg+.05)+smoothstep(.07,0.,abs(l-.45))*(-.40*eg)+bas*(.10+.38*max(0.,dot(v*2.2,float2(-.61,-.79))));
 float par=exp(-dot(v+float2(.15,.20),v+float2(.15,.20))*34.)*bas;
 float3 c=mix(float3(.16,.080,.025),float3(.93,.66,.30),clamp(yu,0.,1.1))+float3(1.,.90,.70)*par*.8;
 float k=smoothstep(1.,.975,l)*al;return half4(half3(c*k),k);}`;

export type MuhurKaynagi = Record<"mum" | "kagit" | "pirinc", SkRuntimeEffect>;
export const muhurKaynagi: () => MuhurKaynagi | null = derle({ mum: MUM, kagit: KAGIT, pirinc: PIRINC });

/** kx, ky, kw, kh: kâğıt; mx, my: mumun yeri; r: mumun yarıçapı. */
export interface MuhurDuzeni { W: number; H: number; kx: number; ky: number; kw: number; kh: number; mx: number; my: number; r: number }
export function muhurDuzeni(W: number, H: number, alt = 0): MuhurDuzeni {
  const kw = Math.min(W - 28, 420), kh = Math.min(300, Math.max(236, H * 0.40)), kx = (W - kw) / 2, ky = Math.min(H - alt - kh - 76, H * 0.46), r = 47;
  return { W, H, kx, ky, kw, kh, mx: W / 2, my: ky + kh - r - 26, r };
}

/** Parşömen bir kez çizilir, sonra resim olarak basılır: basılı tutarken ekran kartına yalnız mum kalır. */
export function kagitResmi(k: MuhurKaynagi, d: MuhurDuzeni, kat: number): SkImage | null {
  const w = Math.ceil(d.kw * kat), h = Math.ceil(d.kh * kat), s = Skia.Surface.MakeOffscreen(w, h) ?? Skia.Surface.Make(w, h); if (!s) return null;
  const c = s.getCanvas(), p = Skia.Paint(); c.scale(kat, kat); p.setShader(k.kagit.makeShader([0, 0, d.kw, d.kh, d.kw * 0.18, d.kh * 0.18]));
  c.drawRect(Skia.XYWHRect(0, 0, d.kw, d.kh), p); s.flush(); return s.makeImageSnapshot().makeNonTextureImage();
}

/** `basi` 0..1 parmağın basışı; `v` vuruştan beri ms (vurmadıysa −1). */
export function muhurKaresi(c: SkCanvas, k: MuhurKaynagi, kagit: SkImage | null, arma: SkImage | null, yer: readonly number[], d: MuhurDuzeni, ms: number, basi: number, v: number, bas = 0) {
  "worklet";
  const gir = yum(bas, bas + 260, ms), cik = v < 0 ? 0 : yum(VURUS.cozul, VURUS.toplam, v);
  const kay = (1 - gir) * 34;
  c.save(); c.translate(0, kay);
  // kâğıt ve gölgesi
  const p = Skia.Paint(); p.setAlphaf(gir * (1 - cik));
  if (kagit) c.drawImageRectOptions(kagit, Skia.XYWHRect(0, 0, kagit.width(), kagit.height()), Skia.XYWHRect(d.kx, d.ky, d.kw, d.kh), FilterMode.Linear, MipmapMode.None, p);
  hale(c, d.kx + d.kw * 0.2, d.ky + d.kh * 0.2, d.kw * 0.6, [1, 0.62, 0.28], gir * (1 - cik) * (0.10 + 0.05 * Math.sin(ms / 1000 * 8.7) + 0.03 * Math.sin(ms / 1000 * 19.3)));

  // damlalar: yukarıdan ince parlak akış, değdiği anda havuz büyür
  let hac = 0;
  for (let i = 0; i < DAMLA.length; i++) {
    const g = ms - DAMLA[i]; if (g > 0) { const q = Math.min(1, g / 260); hac += (1 - Math.pow(1 - q, 3)) * (i === 0 ? 0.40 : 0.20) + 0.06 * Math.sin(Math.min(1, g / 300) * Math.PI) * (i === 3 ? 1 : 0.5); continue; }
    const f = 1 + g / 210; if (f <= 0) continue;
    const y = d.my - 112 * (1 - f * f) - 4, uz = 8 + 34 * f, sp = Skia.Paint(), x = d.mx + (sac(i, 21) - 0.5) * 12, al = Math.min(1, f * 5); // incelen kuyruk
    for (let j = 7; j >= 0; j--) { const u = j / 7; sp.setColor(Float32Array.of(0.52 + 0.26 * (1 - u), 0.05, 0.035, al * (1 - u * 0.75))); c.drawCircle(x, y - u * uz, 4.1 * Math.pow(1 - u, 0.7) + 0.7, sp); }
    sp.setColor(Float32Array.of(1, 0.66, 0.50, 0.75 * al)); c.drawCircle(x - 1.4, y - 1.4, 1, sp);
  }
  const ez = v >= 0 ? 1 : yum(0.45, 1, basi), r = d.r * Math.sqrt(Math.min(1, hac)) * (1 + 0.05 * ez);
  const sicak = v >= 0 ? 1 - yum(200, 900, v) * 0.75 : 1;
  if (hac > 0.02) {
    const g = Skia.Paint(); // mumun kâğıda düşen gölgesi
    g.setShader(Skia.Shader.MakeRadialGradient({ x: d.mx + 5, y: d.my + 7 }, r * 1.35, [Float32Array.of(0.10, 0.03, 0.01, 0.62 * (1 - cik)), Float32Array.of(0.10, 0.03, 0.01, 0.40 * (1 - cik)), Float32Array.of(0.10, 0.03, 0.01, 0)], [0, 0.68, 1], 0));
    c.drawCircle(d.mx + 5, d.my + 7, r * 1.35, g);
    const w = Skia.Paint(); w.setAlphaf(1 - cik);
    const u = [d.mx, d.my, r, ez, v >= 0 && arma ? 1 : 0, sicak, 1.7 + yer[2], yer[0], yer[1], yer[2], ((yer[2] % 7) - 3) / 30];
    w.setShader(k.mum.makeShaderWithChildren(u, [arma ? arma.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None) : Skia.Shader.MakeColor(Skia.Color("black"))]));
    c.drawCircle(d.mx, d.my, r * 1.3, w);
  }
  // mühür: parmakla iner, vurunca durur, sonra kalkar
  const kalk = v < 0 ? 0 : yum(VURUS.kalk, VURUS.acik, v), in_ = v < 0 ? yum(0, 1, basi) : 1 - kalk, al = v < 0 ? Math.min(1, basi * 5) : 1 - yum(0.35, 1, kalk);
  if (al > 0.01) {
    const u = 1 - in_, sr = d.r * 0.78 * (1 + 0.42 * u), ux = d.mx + 26 * u, uy = d.my - 40 * u, s = Skia.Paint(), gx = d.mx + 6 + 30 * u, gy = d.my + 9 + 34 * u, gr = sr * (1.18 + 0.5 * u);
    s.setShader(Skia.Shader.MakeRadialGradient({ x: gx, y: gy }, gr, [Float32Array.of(0, 0, 0, 0.62 * al * (1 - 0.45 * u)), Float32Array.of(0, 0, 0, 0.45 * al * (1 - 0.45 * u)), Float32Array.of(0, 0, 0, 0)], [0, 0.72 - 0.35 * u, 1], 0));
    c.drawCircle(gx, gy, gr, s);
    const q = Skia.Paint(); q.setShader(k.pirinc.makeShader([ux, uy, sr, u * 2.4 + basi * 0.5, al])); c.drawCircle(ux, uy, sr, q);
  }
  // vuruş: kısa altın ışık ve mumdan sıçrayan kıvılcım
  if (v >= 0) {
    hale(c, d.mx, d.my, d.r * 3.1, [1, 0.62, 0.26], 0.40 * (1 - yum(40, 520, v)));
    // ışık kabartmanın üstünden bir kez geçer
    const g = yum(VURUS.acik - 60, VURUS.cozul, v); if (g > 0 && g < 1) hale(c, d.mx + (g - 0.5) * d.r * 2.2, d.my - (g - 0.5) * d.r, d.r * 0.72, [1, 0.80, 0.52], 0.34 * Math.sin(Math.PI * g));
  }
  c.restore();
}
