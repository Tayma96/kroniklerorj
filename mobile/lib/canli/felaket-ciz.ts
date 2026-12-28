// Felaket havası — hero'nun üstüne tek katman: is ve kor (yangın), toz (kıtlık), kırağı (kış kıtlığı), pus (salgın), uzak dumanlar (akın).
// Örtü yarı boyda çizilir: duman zaten yumuşaktır, telefon dörtte bir iş yapar (kırağı ince olduğu için tam boy). Yerler hero kamerasıyla birlikte kayar.
import { Skia, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { GURULTU, derle, sac } from "./cizim";

export type Felaket = "yangin" | "akin" | "salgin" | "kitlik" | "ayaz";
export const FELAKET_NO: Record<Felaket, number> = { yangin: 0, akin: 1, salgin: 2, kitlik: 3, ayaz: 4 };
const RESIM = 640;
const KAYNAK = `
uniform shader M;uniform shader B;uniform float kare;uniform float pay;uniform float3 kb;uniform float t;uniform float guc;uniform float tur;uniform float3 el;uniform float2 kutu;uniform float4 kok;uniform float olc;${GURULTU}
float kab(float2 p){return 1.-(abs(g(p)*2.-1.)*.55+abs(g(p*2.1+5.3)*2.-1.)*.29+abs(g(p*4.3+2.9)*2.-1.)*.16);} // karnabahar kabarcığı
// Sütun: k kökünden yükselir, rüzgârla sağa yatar, açılır ve seyrelir. x: yoğunluk, y: kabarcığın aydınlık yanı.
float2 sutun(float2 u,float2 k,float en,float yat,float iz){
 float y=k.y-u.y;if(y<-.03)return float2(0);y=max(y,0.);
 float hiz=t*.060;float2 b=float2(u.x-k.x-yat*y*(.30+y*1.6),y-hiz);
 b.x+=(g(float2(b.y*7.,iz))-.5)*(.03+.34*y);
 float2 r=b*float2(17.,14.)+iz*5.;r+=(float2(g(r*.7+3.),g(r*.7+11.))-.5)*1.5;
 float n=kab(r),i=kab(r+float2(-.30,.42));float w=en*(.50+3.6*y+.55*sqrt(y));
 float d=1.-abs(b.x)/w;float a=smoothstep(.02,.50+.55*smoothstep(.05,.45,y),d*1.1+(n-.62)*1.15);
 return float2(a*smoothstep(-.03,.04,y)*(1.-smoothstep(.18,.60,y)*.50),clamp(.30+(n-i)*1.5+(n-.5)*.9,0.,1.));}
half4 ust(half4 a,half3 c,float k){k=clamp(k,0.,1.);return half4(a.rgb*(1.-k)+c*k,a.a*(1.-k)+k);}
half4 main(float2 p0){
 float2 p=p0*olc;float2 q=(p-float2(kare*.5-pay,kare*.5))/kb.x-kb.yz;float2 uv=(q+kare*.5)/kare;
 float2 de=(p-el.xy)/78.;float ep=el.z*exp(-dot(de,de));uv-=de*ep*.055; // parmak havayı yarar
 float ac=1.-.88*ep;float gk=M.eval(clamp(uv,0.,1.)*${RESIM}.).r;half4 c=half4(0);float dip=p.y/kutu.y;
 if(tur<1.5){
  bool akin=tur>.5;float U=kok.w;float2 a=float2(kok.x,U),b=float2(kok.y,U-.01),e=float2(kok.z,U),s1,s2,s3;
  if(akin){s1=sutun(uv,a,.022,.62,2.);s2=sutun(uv,b,.026,.66,7.);s3=sutun(uv,e,.019,.58,11.);}
  else{s1=sutun(uv,a,.044,.40,2.);s2=sutun(uv,b,.060,.34,7.);s3=sutun(uv,e,.036,.44,11.);}
  float isi=smoothstep(U-.32,U,uv.y);float ti=.84+.16*sin(t*7.3)*sin(t*3.1+1.)+.12*(g(float2(t*5.,1.))-.5);
  half3 koyu=akin?half3(.085,.074,.070):half3(.060,.046,.043),acik=akin?half3(.33,.27,.235):mix(half3(.31,.215,.18),half3(.86,.36,.12)*ti,isi*isi);
  c=ust(c,akin?half3(.20,.14,.11):half3(.20,.085,.045),(akin?.22:.36)*(.5+.5*gk)*ac);
  float tav=smoothstep(U-.05,.0,uv.y)*(.35+.65*o(float2(uv.x*4.-t*.05,uv.y*7.+t*.02)));
  c=ust(c,akin?half3(.15,.125,.115):half3(.10,.066,.054),tav*gk*(akin?.50:.80)*ac);
  float on=mix(akin?.05:.16,1.,gk),kt=(akin?.80:.92)*on*ac; // gökte tam, evlerin önünde ince: duman surların ardından yükselir
  c=ust(c,mix(koyu,acik,s3.y),s3.x*kt*.85);c=ust(c,mix(koyu,acik,s1.y),s1.x*kt);c=ust(c,mix(koyu,acik,s2.y),s2.x*kt);
  float2 da=uv-a,db=uv-b,dc=uv-e;float r=akin?.0022:.011;
  float iz=(exp(-dot(da,da)/r)*.75+exp(-dot(db,db)/(r*1.5))+exp(-dot(dc,dc)/r)*.7)*(.35+.65*(1.-gk*.8))*ti*(akin?.42:.66);
  half3 isik=half3(1.,.43,.12)*iz*(.6+.5*o(float2(uv.x*13.-t*.1,uv.y*15.+t*.2)));c.rgb=c.rgb+isik*(1.-c.rgb);c.a=max(c.a,max(c.r,max(c.g,c.b)));
 }else if(tur<2.5){
  float y=uv.y;float k1=o(float2(uv.x*2.6-t*.035,y*9.-t*.012)),k2=o(float2(uv.x*4.4+t*.050+5.,y*15.+t*.010));
  c=ust(c,half3(.135,.128,.112),.42);
  float yer=smoothstep(.26,.60,y);float pus=smoothstep(.30,.80,k1*.62+k2*.42+yer*.24-.10)*(.25+.75*yer);
  c=ust(c,half3(.60,.59,.52)*(.62+.5*k2),pus*.78*ac);
 }else if(tur<3.5){
  float es=.5+.5*sin(t*.42+uv.x*2.);float2 w=float2(uv.x*2.2-t*.17,uv.y*7.+.5*sin(uv.x*5.+t*.3));
  float k1=o(w),k2=o(float2(uv.x*5.-t*.42,uv.y*20.+g(float2(uv.x*3.-t*.2,2.))*3.));
  c=ust(c,half3(.52,.36,.18),.30);
  c=ust(c,half3(.74,.56,.33)*(.66+.5*k1),(smoothstep(.34,.86,k1*.7+k2*.35+smoothstep(.30,.62,uv.y)*.20-.02))*(.55+.35*es)*ac);
  float cz=smoothstep(.70,.93,g(float2(uv.x*9.-t*2.1,uv.y*120.+sin(uv.x*6.)*4.)));c=ust(c,half3(.93,.79,.55),cz*.16*smoothstep(.25,.6,uv.y)*ac);
 }else{
  // kırağı: kenardan içeri büyüyen buz eğreltileri (doku); parmağın değdiği yerde erir. Arkada savrulan kar pusu.
  float2 q2=p+de*ep*9.;float bz=B.eval(q2/kutu*float2(640.,400.)).r;float ke=min(min(q2.x,kutu.x-q2.x),(kutu.y-q2.y)*.9);
  float al=smoothstep(kutu.x*(.40+.03*sin(t*.35)),kutu.x*.02,ke)*(1.-.98*smoothstep(.10,.55,ep));
  float sis=o(float2(uv.x*2.6-t*.10,uv.y*8.+.4*sin(uv.x*6.+t*.3))),ince=o(float2(uv.x*6.-t*.34,uv.y*22.));
  c=ust(c,half3(.54,.43,.46),.26);c=ust(c,half3(.86,.85,.88),smoothstep(.36,.86,sis*.72+ince*.30+smoothstep(.26,.58,uv.y)*.16)*.46*ac);
  c=ust(c,mix(half3(.62,.71,.84),half3(1.),smoothstep(.25,.95,bz)),smoothstep(.03,.80,bz)*al*.94);
 }
 return half4(half3(c.rgb),c.a)*guc*smoothstep(1.02,.90,dip+.02);}`;

export const felaketKaynagi: () => { hava: SkRuntimeEffect } | null = derle({ hava: KAYNAK });
/** Dumanın çıktığı yerler hero başına: üç x ve ufkun y'si (resmin kesri; gök maskesinden ölçüldü). */
export const KOK: Record<string, [number, number, number, number]> = {
  cocuk_ilkbahar: [0.42, 0.68, 0.9, 0.31], cocuk_yaz: [0.52, 0.72, 0.92, 0.37], cocuk_sonbahar: [0.3, 0.62, 0.86, 0.4], cocuk_kis: [0.28, 0.6, 0.86, 0.45],
  genc_ilkbahar: [0.16, 0.46, 0.62, 0.36], genc_yaz: [0.47, 0.62, 0.88, 0.33], genc_sonbahar: [0.16, 0.46, 0.68, 0.46], genc_kis: [0.18, 0.44, 0.92, 0.46],
  orta_ilkbahar: [0.2, 0.52, 0.88, 0.42], orta_yaz: [0.42, 0.55, 0.92, 0.5], orta_sonbahar: [0.2, 0.46, 0.88, 0.32], orta_kis: [0.24, 0.6, 0.9, 0.42],
  yasli_ilkbahar: [0.16, 0.44, 0.92, 0.41], yasli_yaz: [0.16, 0.46, 0.92, 0.56], yasli_sonbahar: [0.5, 0.72, 0.95, 0.58], yasli_kis: [0.16, 0.42, 0.95, 0.6],
};
export interface HavaKare { /** tuval kaç kat küçük: duman 2, kırağı 1 (iğneler ince) */ olcek: number; kok: readonly [number, number, number, number]; tur: number; w: number; h: number; kare: number; pay: number }

/** Tuvale bir kare. `kb`: hero kamerası (ölçek, x, y); `el`: parmak (x, y, güç) tam boy ölçüsünde. */
export function havaKaresi(c: SkCanvas, k: SkRuntimeEffect, maske: SkImage, buz: SkImage, d: HavaKare, ms: number, guc: number, kb: [number, number, number], el: [number, number, number]) {
  "worklet";
  if (guc <= 0.004) return;
  const t = ms / 1000, m = Skia.Matrix(), n = Skia.Matrix(); m.scale(RESIM / maske.width(), RESIM / maske.height()); n.scale(640 / buz.width(), 400 / buz.height());
  const p = Skia.Paint();
  p.setShader(k.makeShaderWithChildren([d.kare, d.pay, kb[0], kb[1], kb[2], t, guc, d.tur, el[0], el[1], el[2], d.w, d.h, ...d.kok, d.olcek], [maske.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m), buz.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, n)]));
  c.drawRect(Skia.XYWHRect(0, 0, d.w / d.olcek, d.h / d.olcek), p);
  if (d.tur > 1) return;
  korYagmuru(c, d, t, guc, d.tur === 0 ? 26 : 9, el);
}
/** Rüzgârla sağa savrulan korlar; parmak yakınındakileri iter. */
function korYagmuru(c: SkCanvas, d: HavaKare, t: number, guc: number, n: number, el: [number, number, number]) {
  "worklet";
  const p = Skia.Paint(), yer = d.h * 0.80;
  for (let i = 0; i < n; i++) {
    const om = 3.2 + 3.4 * sac(i, 1), z = t / om + sac(i, 2), tur = Math.floor(z), q = z - tur, son = Math.sin(Math.PI * Math.min(1, q * 1.15));
    let x = sac(i + tur * 3, 3) * d.w * 1.1 - d.w * 0.12 + q * d.w * 0.24 + Math.sin(q * 9 + i) * 9, y = yer - q * d.h * (0.45 + 0.45 * sac(i, 4)) + Math.cos(q * 7 + i * 2) * 5;
    const dx = x - el[0], dy = y - el[1], u = Math.sqrt(dx * dx + dy * dy) + 1, it = el[2] * 34 * Math.exp(-u / 60); x += (dx / u) * it; y += (dy / u) * it;
    const a = Math.max(0, son) * guc * (0.62 + 0.38 * Math.sin(t * 11 + i * 5)), r = 0.55 + 0.75 * sac(i, 5);
    p.setColor(Float32Array.of(1, 0.40, 0.10, a * 0.24)); c.drawCircle(x / d.olcek, y / d.olcek, r * 2.4, p);
    p.setColor(Float32Array.of(1, 0.74, 0.36, a)); c.drawCircle(x / d.olcek, y / d.olcek, r * 0.62, p);
  }
}
