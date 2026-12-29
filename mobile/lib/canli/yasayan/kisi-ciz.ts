// Yaşayan karar sahneleri: kartın kişisi portresinin AYNISIDIR; yüz, saydam maske ve 24 yüz noktasıyla (scripts/gorsel/kisi-maske.py) kıpırdar.
// Bükme çok küçüktür (yüz boyunun en çok %6'sı): baş omuzdan ayrı eğilir ve döner, kapak alttan gelen gözü örter, kaş ve ağız duyguyu taşır.
import { Skia, FilterMode, MipmapMode, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { npcEvre, npcKimlik, npcPortreFrame } from "../../npc-portre";
import { derle, yum } from "../cizim";
import NOKTA from "./yuz-nokta.json";

const KISI = `uniform shader foto;uniform shader maske;
uniform float2 yer;uniform float olc;uniform float2 kare;uniform float boy;uniform float2 hucre;
uniform float4 g1;uniform float4 g2;uniform float2 gy;uniform float4 kas;uniform float4 agz;uniform float4 bas;
uniform float4 dur;uniform float4 goz;uniform float4 duygu;uniform float nefes;uniform float3 sicak;uniform float3 soguk;uniform float poz;uniform float ac;uniform float4 ust;uniform float4 gul;
float yu(float a,float b,float x){float k=clamp((x-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}
float ga(float2 d,float s){return exp(-dot(d,d)/(s*s));}
float ma(float2 u){u=clamp(u,float2(.006),float2(.994));return maske.eval(hucre+u*144.).r;}
// göz: x orta, y orta, yarı en, üst; alt ayrı gelir. k kapanma, b bakış
float2 gozBuk(float2 u,float4 e,float alt,float k,float2 b,inout float cizgi,float R){
 float x=(u.x-e.x)/(e.z*1.18);if(abs(x)>1.25)return u;
 float yay=sqrt(max(0.,1.-x*x*.80)),h=max(alt-e.w,.012*R*4.),ust=e.y-(e.y-e.w)*yay-.10*h,al=e.y+(alt-e.y)*yay,kap=mix(ust,al,k);
 float kenar=1.-yu(.92,1.25,abs(x));
 float bant=h*1.6;
 float q=u.y-kap;
 cizgi=kenar*yu(.02,.35,k)*exp(-q*q/(h*h*.030))*step(-h*.5,q);
 if(u.y<kap&&u.y>ust-bant){float v=(u.y-(ust-bant))/(kap-ust+bant);u.y=mix(u.y,ust-bant+v*bant*.96,kenar);return u;}
 float ic=yu(.95,.55,length(float2((u.x-e.x)/e.z,(u.y-e.y)/(h*.75))))*(1.-k);
 return u-b*ic*e.z*.30;}
half4 main(float2 p){
 float2 u=(p-yer)/olc;
 if(u.x<-.6||u.x>1.6||u.y<-.22)return half4(0);
 float2 u0=u;float2 alin=bas.xy,cene=bas.zw,F=(alin+cene)*.5;float R=distance(alin,cene);
 float wh=1.-yu(cene.y-.02*R,cene.y+.62*R,u.y);            // baş: boyundan aşağı söner
 float om=yu(cene.y+.15*R,cene.y+.9*R,u.y);
 u.y+=nefes*.012*R*om;u.x-=(u.x-F.x)*nefes*.010*om;          // omuz ve göğüs nefesi
 float2 N=float2(F.x,cene.y+.42*R);float a=dur.x*wh,cs=cos(a),sn=sin(a);
 u=N+float2(cs*(u.x-N.x)+sn*(u.y-N.y),-sn*(u.x-N.x)+cs*(u.y-N.y));
 u.y-=dur.w*R*wh;                                            // baş aşağı/yukarı kayar
 float2 d=(u-F)/R;float tum=max(0.,1.-dot(d*float2(1.15,.85),d*float2(1.15,.85)));
 u.x-=dur.y*R*.16*tum;                                       // dönüş: yüzün ortası kenarından çok kayar
 u.y-=dur.z*R*.17*tum;u.y=mix(u.y,F.y+(u.y-F.y)*(1.+.12*abs(dur.z)),wh);
 // kaş içi, kaş çatma, ağız köşeleri
 if(ust.x>.5)u.y=mix(u0.y,u.y,yu(.0,.36,u0.y));
 float s=.115*R;
 u.y+=(duygu.x-duygu.y)*.040*R*(ga(u-kas.xy,s)+ga(u-kas.zw,s));
 u.x+=duygu.y*.022*R*(ga(u-kas.zw,s)-ga(u-kas.xy,s));
 u.y+=duygu.z*.034*R*(ga(u-agz.xy,s*.85)+ga(u-agz.zw,s*.85));
 u.x+=duygu.z*.020*R*(ga(u-agz.xy,s)-ga(u-agz.zw,s));
 // portredeki gülüş geri alınır: ağız köşeleri iner, daralır, dişler kapanan dudakların arasında kalır (gul: güç, üst ve alt iç dudak, köşe payı)
 float dud=0.,dis_=0.;if(gul.x>.01){float2 ao=(agz.xy+agz.zw)*.5;float aw=abs(agz.z-agz.x)*.5;
  u.y-=gul.x*gul.w*R*1.15*(ga(u-agz.xy-float2(0.,gul.w*R*.5),.15*R)+ga(u-agz.zw-float2(0.,gul.w*R*.5),.15*R));
  float dx=(u.x-ao.x)/aw,dy=(u.y-ao.y)/(.17*R);u.x+=gul.x*.13*(u.x-ao.x)*exp(-dy*dy)*yu(2.1,.9,abs(dx));
  float x=(u.x-ao.x)/aw,w=pow(max(0.,1.-x*x),.62),cy=mix(agz.y,agz.w,clamp(x*.5+.5,0.,1.)),pay=.014*R*w*yu(.02,.06,(gul.z-gul.y)/R),a1=mix(cy,gul.y,w)-pay,b1=mix(cy,gul.z,w)+pay,mm=mix(a1,b1,.40),r=.15*R;
  float qy=(u.y-mm)/(.044*R);dud=gul.x*yu(.004,.03,(b1-a1)/R)*exp(-qy*qy*16.);
  dis_=gul.x*yu(.02,.05,(gul.z-gul.y)/R)*exp(-qy*qy)*yu(1.25,1.0,abs(x));
  if(u.y<mm)u.y-=gul.x*(mm-a1)*yu(r,0.,mm-u.y);else u.y+=gul.x*(b1-mm)*yu(r,0.,u.y-mm);}
 float c1=0.,c2=0.;
 u=gozBuk(u,g1,gy.x,goz.x,goz.yz,c1,R);u=gozBuk(u,g2,gy.y,goz.x,goz.yz,c2,R);
 float alt=yu(.80,1.0,u.y);float ox=max(0.,max(-u.x,u.x-1.)),tepe=1.;
 if(ust.z>.02&&u.y<.02){float k=clamp((.02-u.y)/ust.w,0.,1.),w=ust.z*pow(1.-k,.52);tepe=yu(w+.006,w-.010,abs(u.x-ust.y))*(1.-step(1.,k));u.y=.02+(.02-u.y)*.5;}else tepe=yu(-.004,.016,u.y);
 float m=ma(float2(u.x,min(u.y-1.1*ox-6.*ox*ox,.97)))*tepe;
 float dol=yu(.84,.96,u.y);if(dol>0.){float x=u.x,q=.97;float y=max(max(ma(float2(x-.07,q)),ma(float2(x+.07,q))),max(ma(float2(x-.15,q)),ma(float2(x+.15,q))));m=max(m,dol*y);}
 m=yu(.42,.94,m);if(m<=.002)return half4(0);
 float3 c=foto.eval(kare+clamp(u,float2(.004),float2(.996))*boy).rgb;c*=c;
 if(dis_>.01){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));c=mix(c,float3(.17,.062,.045),dis_*yu(.72,.52,(mx-mn)/max(mx,.001)));} // kalan diş ışığı dudağın gölgesine iner
 c*=1.-.72*clamp(c1+c2+dud*1.1,0.,1.);
 float l=dot(c,float3(.3,.59,.11));c=mix(float3(l),c,.90)*poz;c=mix(c,float3(.010,.007,.006),alt);
 // ışık: ocak önden soldan aşağıdan (sıcak), dışarının soğuğu arkadan kenara vurur; göğüs karanlığa iner
 float yan=.80-.55*d.x*.5+.22*clamp(d.y,-1.,1.);
 float e=ma(u+float2(.030,-.020)),e2=ma(u+float2(-.030,-.022));float kenar=clamp(m-min(e,e2)*1.02,0.,1.)*yu(1.1,.2,d.y);
 float in_=1.-yu(.80,1.75,d.y);
 float3 r=c*sicak*yan*(.10+.90*in_)+c*soguk*.30+soguk*kenar*(.05+l*1.5)*.6*(1.-alt);
 r=1.-exp(-r*1.5);r=sqrt(max(r,0.));
 float al=m*ac;return half4(half3(r*al),al);}`;
export const kisiKaynagi: () => { kisi: SkRuntimeEffect } | null = derle({ kisi: KISI });

const KIMLIK = ["e01", "e02", "e03", "e04", "e05", "e06", "e07", "e08", "k01", "k02", "k03", "k04", "k05", "k06", "k07", "k08"], EVRE = ["ergen", "genc", "olgun", "yasli"];
/** Portrenin kaynak karesi ve noktaları; portresi tek dosya olmayan ya da çocuk olan kişide null (sahne eski hâliyle kalır). */
export interface KisiYuz { kaynak: number; sutun: number; satir: number; sx: number; sy: number; h: [number, number]; n: number[] }
export function kisiYuzu(k: { yas: number; cins: "erkek" | "kadın"; seed: string }): KisiYuz | null {
  const evre = npcEvre(k.yas), f = npcPortreFrame(k.yas, k.cins, k.seed); if (!evre || evre === "cocuk" || !f) return null;
  const id = npcKimlik(k.seed, k.cins), n = (NOKTA as Record<string, number[]>)[`${id}_${evre}`]; if (!n) return null;
  return { kaynak: f.source as number, sutun: f.columns, satir: f.rows, sx: f.column, sy: f.row, h: [KIMLIK.indexOf(id) * 144, EVRE.indexOf(evre) * 144], n };
}
/** Yüzün o anki hâli. egim: başın yana yatışı (rad) · don/bas: sağa dönüş, öne eğiliş (−1..1) · kay: başın aşağı kayışı (yüz boyu) · kapak 0 açık 1 kapalı. */
export interface Hal { egim: number; don: number; bas: number; kay: number; kapak: number; bakX: number; bakY: number; uzgun: number; catik: number; gulus: number; nefes: number }
/** Sakin duruş: nefes, düzensiz göz kırpma, bakışın kaçıp dönmesi. t saniye. */
export function sakin(t: number, iz: number): Hal {
  "worklet";
  const kir = (p: number, f: number) => Math.exp(-Math.pow((((t + iz + f) % p) - 0.4) / 0.075, 2)), kac = yum(0.55, 0.8, Math.sin(t * 0.9 + iz * 2)) ;
  return { egim: 0.022 * Math.sin(t * 0.7 + iz) + 0.010 * Math.sin(t * 1.63), don: 0.10 * Math.sin(t * 0.52 + iz * 1.7), bas: 0.10 + 0.07 * Math.sin(t * 0.83 + iz) + 0.10 * kac, kay: 0.006 * Math.sin(t * 1.65 - 0.6),
    kapak: Math.min(1, 0.05 + kir(3.4, 0) + kir(5.3, 1.1)), bakX: 0.25 * Math.sin(t * 0.52 + iz) * kac, bakY: 0.55 * kac, uzgun: 0.5, catik: 0, gulus: -0.12, nefes: Math.sin(t * 1.65) };
}
export const kar = (a: Hal, b: Partial<Hal>, k: number): Hal => { "worklet"; const s = { ...a }; for (const x in b) { const q = x as keyof Hal; s[q] = a[q] + ((b[q] as number) - a[q]) * k; } return s; };

/** Figürün ekrandaki ölçüsü (kare boyu, px): yüz en az `yuzBoy`; karenin kenarından taşan figür o kenar açıklığın dışında kalacak kadar büyür. `ustA, sol, sag`: yüzün ortasından açıklığın üstüne, soluna, sağına uzaklık. */
export function kisiOlcu(f: KisiYuz, yuzBoy: number, ustA: number, sol: number, sag: number): number {
  const n = f.n, R = Math.hypot(n[19] - n[21], n[20] - n[22]), fx = (n[19] + n[21]) / 2, fy = (n[20] + n[22]) / 2;
  return Math.min(yuzBoy * 1.62 / R, Math.max(yuzBoy / R, n[29] ? ustA / fy : 0, n[30] ? sol / fx : 0, n[31] ? sag / (1 - fx) : 0)) * R;
}
/** Kişiyi çizer: `x, y` yüzün ortası, `yuzBoy` alından çeneye yükseklik (px). `isik` ocağın, `dis` dışarının gücü. */
export function kisiCiz(c: SkCanvas, k: SkRuntimeEffect, foto: SkImage, maske: SkImage, f: KisiYuz, h: Hal, x: number, y: number, yuzBoy: number, isik: number, dis: number, ac: number, alan: { x: number; y: number; w: number; h: number }) {
  "worklet";
  const n = f.n, hw = foto.width() / f.sutun, hh = foto.height() / f.satir, boy = Math.min(hw, hh) - (f.sutun > 1 ? 2 : 0), R = Math.hypot(n[19] - n[21], n[20] - n[22]), o = yuzBoy / R, ox = x - ((n[19] + n[21]) / 2) * o, oy = y - ((n[20] + n[22]) / 2) * o;
  const p = Skia.Paint(), i = isik, gg = n[35] > 0 ? (n[37] - n[36] > 0.045 * R ? 0.35 : 1) * (1 - yum(0.15, 0.8, h.gulus)) : 0; // gülen portre isterken durgundur; gülüşü ancak iyilik görünce geri gelir. Dişi görünen ağız kapatılmaz (çarpılır), çekingen bir gülümsemeye iner
  p.setShader(k.makeShaderWithChildren([ox, oy, o, f.sx * hw + (f.sutun > 1 ? 1 : n[0] * hw), f.sy * hh + (f.sutun > 1 ? 1 : 0), boy, f.h[0], f.h[1], n[1], n[2], n[3], n[4], n[6], n[7], n[8], n[9], n[5], n[10], n[11], n[12], n[13], n[14], n[15], n[16], n[17], n[18], n[19], n[20], n[21], n[22],
    h.egim, h.don, h.bas, h.kay, h.kapak, h.bakX, h.bakY, 0, h.uzgun + 0.45 * gg, h.catik, n[35] > 0 && h.gulus > 0 ? h.gulus * (1 - n[35]) : h.gulus, 0, h.nefes, 1.12 * i, 0.72 * i, 0.42 * i, 0.26 * dis, 0.37 * dis, 0.60 * dis, 0.155 / n[25], ac, n[29], n[32], n[33], n[34], gg, n[36], n[37], n[38]],
    [foto.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None), maske.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None)]));
  c.drawRect(Skia.XYWHRect(alan.x, alan.y, alan.w, alan.h), p);
}
