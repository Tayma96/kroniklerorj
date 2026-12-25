// Ay geçişinin göğü: hero resminin KENDİSİ yeniden ışıklandırılır (güneş batar, hilal doğar, tan ağarır, mevsim yağar).
// Göğün yeri resim başına çizilmiş maskeden gelir (assets/hero/gok): ay ve yıldızlar surların, dağın, ağacın ardında kalır.
// Çizim yalnız `f`ten okunur (0 gündüz → 0,5 gece → 1 gündüz): f 0 ve 1'de resim olduğu gibi durur, örtü görünmeden girer çıkar.
import { Skia, type SkRuntimeEffect } from "@shopify/react-native-skia";

export const RESIM = 640; // hero ve maske bu kareye oturtulur
const KAYNAK = `
uniform shader A;uniform shader B;uniform shader MA;uniform shader MB;
uniform float kare;uniform float pay;uniform float3 kb;uniform float f;uniform float ab;uniform float t;uniform float hava;uniform float2 mev;
float h(float2 p){p=fract(p*float2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float g(float2 p){float2 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);return mix(mix(h(i),h(i+float2(1,0)),r.x),mix(h(i+float2(0,1)),h(i+float2(1,1)),r.x),r.y);}
float2x2 don(float a){float c=cos(a),s=sin(a);return float2x2(c,-s,s,c);}
// Yağan taneler: hücre başına bir tane, hücresinden taşmaz. b: boyut (hücre payı), en: basıklık, s: savrulma
float yagar(float2 p,float hucre,float2 hiz,float b,float en,float s,float doner,float tohum){
 float2 q=(p+hiz*t)/hucre;float2 i=floor(q),r=fract(q)-.5;float z=h(i+tohum),z2=h(i*1.7+tohum+9.);if(z<.42)return 0.;
 float2 o=float2(z2-.5+sin(t*(1.+z)+z*40.)*s,h(i+tohum+3.)-.5)*(1.-2.2*b);r=don(z*6.28+doner*t*(z2-.5))*(r-o);
 return smoothstep(1.,.35,length(r/float2(b,b*en)));}
half4 mevsim(float m,float2 p,float n){
 if(m<.5){float a=yagar(p,26.,float2(9,-46),.09,1.,.18,0.,1.)*.55+yagar(p,44.,float2(16,-78),.10,1.,.22,0.,5.)*.8+yagar(p,78.,float2(26,-128),.085,1.,.22,0.,8.);return half4(half3(.94,.97,1.),min(a,1.)*.92);}
 if(m<1.5){float a=yagar(p,40.,float2(22,-52),.10,.55,.28,3.,2.)*.8+yagar(p,74.,float2(38,-84),.085,.5,.28,3.,6.);return half4(mix(half3(1.,.90,.92),half3(.98,.72,.78),g(p*.05)),min(a,1.)*.92);}
 if(m<2.5){float2 q=p/46.;float2 i=floor(q),r=fract(q)-.5;float z=h(i+4.);float2 o=float2(sin(t*(.7+z)+z*30.),cos(t*(.9+z)+z*17.))*.24;float d=length(r-o);float y=step(.5,z)*(.45+.55*sin(t*3.+z*50.));
  return half4(half3(1.,.84,.42),clamp((smoothstep(.05,.0,d)+.55*exp(-d*15.))*y,0.,1.)*(.25+.75*n));}
 float a1=yagar(p,48.,float2(34,-62),.12,.46,.30,5.,3.),a2=yagar(p,88.,float2(58,-98),.10,.42,.30,5.,7.);
 half3 k=mix(half3(.85,.38,.10),half3(.95,.68,.20),step(.5,h(floor((p+float2(58,-98)*t)/88.))));return half4(k,min(a1*.85+a2,1.)*.95);}
half4 main(float2 p){
 float2 q=(p-float2(kare*.5-pay,kare*.5))/kb.x-kb.yz;float2 uv=(q+kare*.5)/kare;float2 px=uv*${RESIM}.;
 half3 gun=mix(A.eval(px).rgb,B.eval(px).rgb,ab);float m=mix(MA.eval(px).r,MB.eval(px).r,ab);
 float isik=dot(gun,half3(.3,.55,.15));
 float n=smoothstep(.16,.42,f)*(1.-smoothstep(.60,.88,f));
 float aks=smoothstep(.0,.16,f)*(1.-smoothstep(.36,.52,f)),tan=smoothstep(.50,.66,f)*(1.-smoothstep(.84,1.,f));
 float y=clamp(uv.y/.42,0.,1.);float akis=sin(3.14159*f);
 // gök
 float bulut=g(float2(uv.x*2.6+f*2.4,uv.y*9.))*.62+g(float2(uv.x*6.+f*4.6,uv.y*21.+4.))*.38;float b2=smoothstep(.46,.86,bulut);
 half3 batis=mix(mix(half3(.20,.13,.30),half3(.72,.27,.20),smoothstep(.05,.6,y)),half3(1.,.60,.22),smoothstep(.5,1.,y));batis=mix(batis,batis*.62+half3(.34,.10,.04),b2);
 half3 safak=mix(mix(half3(.30,.38,.58),half3(.86,.60,.52),smoothstep(.1,.7,y)),half3(1.,.86,.60),smoothstep(.6,1.,y));safak=mix(safak,half3(1.,.80,.66),b2*.5);
 half3 gece=mix(half3(.018,.030,.085),half3(.075,.125,.25),y*y);gece+=(isik-.6)*half3(.03,.04,.07);
 float2 sp=don(f*.55-.27)*(uv-float2(.5,-.12))*30.;float2 si=floor(sp),sr=fract(sp)-.5;float sz=h(si+2.);
 float yildiz=step(.80,sz)*smoothstep(.13*(.45+sz*.6),.0,length(sr-(float2(h(si),h(si+7.))-.5)*.7))*(1.-y*.75)*(.55+.45*h(si+11.));
 // hilal: gecenin başından sonuna göğün üstünden geçer
 float a=clamp((f-.30)/.42,0.,1.);float2 mc=float2(.16+.66*a,.365-.15*sin(3.14159*a));float2 md=(uv-mc)*kare;float R=kare*.034;
 float dis=smoothstep(1.,-1.,length(md)-R),oyuk=smoothstep(1.,-1.,length(md-float2(R*.52,-R*.20))-R*.88);float hil=dis*(1.-oyuk);
 float hale=exp(-length(md)/(R*2.1));
 gece=mix(gece,gece*1.0+half3(.10,.12,.17),b2*(.35+hale));gece+=yildiz*(1.-b2*.8)*(1.-dis)*half3(.95,.95,1.);
 gece+=hale*half3(.34,.31,.22)*.85;gece=mix(gece,half3(.13,.15,.21),dis*.75*(1.-hil));gece=mix(gece,half3(1.,.95,.78),hil);
 half3 gok=mix(gun,batis*(.55+.6*isik),aks*(1.-n));gok=mix(gok,gece,n);gok=mix(gok,safak*(.5+.6*isik),tan*(1.-n)*.85);
 // güneş: sağda batar, solda doğar
 float s1=clamp(f/.30,0.,1.),s2=clamp((1.-f)/.30,0.,1.);float2 b=float2(.70+.12*s1,.205+.20*s1*s1),d=float2(.30-.12*s2,.205+.20*s2*s2);
 float l1=length((uv-b)*kare),l2=length((uv-d)*kare);float gb=smoothstep(.0,.07,f)*(1.-smoothstep(.27,.33,f)),gd=smoothstep(.67,.74,f)*(1.-smoothstep(.93,1.,f));
 half3 gunes=gb*(exp(-l1/(kare*.13))*half3(.95,.42,.12)*.8)+gd*(exp(-l2/(kare*.14))*half3(.90,.62,.34)*.7);
 gok+=gunes;gok=mix(gok,half3(1.,.80,.46),gb*smoothstep(kare*.036,kare*.031,l1));gok=mix(gok,half3(1.,.985,.90),gd*smoothstep(kare*.034,kare*.029,l2));
 // yer: önce kızıl, sonra ay ışığı; güneşin sıcağı ufuktan yere de vurur
 half3 yer=mix(gun,gun*half3(1.05,.62,.42),aks*.9);yer=mix(yer,isik*half3(.16,.21,.36)+gun*.05,n);yer=mix(yer,gun*half3(1.0,.80,.70),tan*(1.-n)*.8);
 yer+=gunes*.16*half3(1.,.7,.5)+hale*n*half3(.05,.06,.08);
 half3 c=mix(yer,gok,m);
 half4 k=ab<.5?mevsim(mev.x,p,n):mevsim(mev.y,p,n);float g1=k.a*hava*(1.-smoothstep(.10,.0,abs(ab-.5)));
 c=mix(c,k.rgb*(1.-.45*n*step(.5,abs(mev.x-2.))),g1);
 return half4(min(c,half3(1.)),1.);}`;

let gok: SkRuntimeEffect | null | undefined;
/** Derlenmiş gölgelendirici; çizim motoru yoksa null (ay geçişi o zaman yalnız örtüyle oynar). */
export function gokKaynagi(): SkRuntimeEffect | null {
  if (gok === undefined) { try { gok = Skia.RuntimeEffect.Make(KAYNAK); } catch { gok = null; } }
  return gok ?? null;
}
const MEVSIM: Record<string, number> = { "Kış": 0, "İlkbahar": 1, "Yaz": 2, "Sonbahar": 3 };
export const mevsimNo = (m: string): number => MEVSIM[m] ?? 2;
/** Gecenin koyuluğu (0–1): sayfanın kalanı da aynı eğriyle kararır. */
export function geceMi(f: number): number { "worklet"; const e = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (f - a) / (b - a))); return x * x * (3 - 2 * x); }; return e(0.16, 0.42) * (1 - e(0.6, 0.88)); }
