// Kül Anısı: közler toplanır, o günün sahnesi dumanın içinde açılır, kenarından yanıp bugüne çözülür. Kare saf: yalnız ms.
import { BlendMode, FilterMode, MipmapMode, Skia, TileMode, type SkCanvas, type SkImage, type SkRuntimeEffect } from "@shopify/react-native-skia";
import { derle, GURULTU, hale, sac, suzulenKoz, yum } from "./cizim";

/** Zaman çizelgesi (ms). Görünen anı `ac`tan `yan`a dek ~2 sn: yüzler seçilsin. */
export const A = { topla: 620, ac: 640, acik: 1180, yas: 900, ad: 1080, yan: 3200, toplam: 3980 } as const;

// Geçmişin karesi: gürültülü bir ağızdan açılır, köz kenarlıdır; sonunda dıştan içe yanar. Duman ve ısı görüntüyü dalgalandırır.
const ANI = `uniform shader resim;uniform shader doku;uniform float2 boy;uniform float t;uniform float ac;uniform float yan;uniform float yakin;
// o: katmanlı, g: tek katmanlı gürültü; ikisi de önceden pişmiş dokudan okunur
float o(float2 p){return doku.eval(p*32.).r;}
float g(float2 p){return doku.eval(p*8.).g;}
half4 main(float2 p){
 float2 u=(p-boy*float2(.5,.46))/boy.x;
 float n=o(u*3.1+float2(3.,7.-t*.10)),i=g(u*13.+float2(-t*.3,t*.5));
 float r=length(u*float2(.94,.80));
 float doku=(n-.47)*.78+(i-.5)*.10;
 float m=ac*1.16-r-doku-.12;
 float y=yan*1.42-(.86-r)-doku*1.1-.28;
 float gor=smoothstep(0.,.055,m)*(1.-smoothstep(-.03,.025,y));
 float isi=(.012+.030*(1.-ac)+.05*yan);
 float2 q=p+boy.x*isi*float2(g(u*5.+float2(t*.7,0))-.5,g(u*5.+float2(9.,-t*1.1))-.5);
 q=(q-boy*.5)/yakin+boy*.5;
 float3 c=resim.eval(q).rgb;float l=dot(c,float3(.3,.59,.11));
 c=mix(c,float3(l)*float3(1.16,.90,.62),.52);c=c*1.12+.015;
 float is_=smoothstep(.85,0.,r);c*=.34+.86*is_;
 float du=o(float2(u.x*3.4+t*.12,u.y*4.2+t*.42));
 float tel=1.-abs(2.*o(float2(u.x*2.2-t*.06,u.y*3.+t*.30)+du*1.4)-1.);
 float pus=smoothstep(.40,.90,du+r*.55)*.62+pow(tel,5.)*.30+.08*du;
 c=mix(c,float3(.44,.35,.28)*(.45+.65*is_),clamp(pus,0.,.78));
 float cer=smoothstep(.40,.74,r+(du-.5)*.55+(n-.5)*.35);
 c=mix(c,float3(.05,.022,.012),smoothstep(-.16,.0,y)*.85);
 float koz=exp(-abs(m-.012)*30.)*(1.-smoothstep(.86,1.,ac))*smoothstep(0.,.12,ac)+exp(-abs(y+.008)*26.)*step(.001,yan)*step(0.,m);
 float tit=.55+.75*g(u*22.+float2(t*2.,-t*3.));
 float3 at=mix(float3(1.,.24,.03),float3(1.,.72,.30),smoothstep(.45,1.,koz*tit))*koz*tit;
 float alt=1.-smoothstep(.74,1.,p.y/boy.y);
 c*=1.-cer;
 return half4(half3((c*gor+at)*alt),gor*alt);}`;
const DOKU = `${GURULTU}
half4 main(float2 p){return half4(o(p/32.),g(p/8.),0.,1.);}`;
export const aniKaynagi: () => Record<"ani" | "doku", SkRuntimeEffect> | null = derle({ ani: ANI, doku: DOKU });
/** Gürültü bir kez 512'lik dokuya çizilir; duman her karede hesaplanmaz, okunur (zayıf ekran kartı için). */
export function dumanDokusu(k: Record<"doku", SkRuntimeEffect>): SkImage | null {
  const s = Skia.Surface.MakeOffscreen(512, 512) ?? Skia.Surface.Make(512, 512); if (!s) return null;
  const p = Skia.Paint(); p.setShader(k.doku.makeShader([])); s.getCanvas().drawRect(Skia.XYWHRect(0, 0, 512, 512), p); s.flush();
  return s.makeImageSnapshot().makeNonTextureImage();
}

export function aniKaresi(c: SkCanvas, k: Record<"ani", SkRuntimeEffect>, im: SkImage | null, doku: SkImage | null, w: number, h: number, ms: number) {
  "worklet";
  const t = ms / 1000, ac = yum(A.ac, A.acik, ms), yan = Math.min(1, Math.max(0, (ms - A.yan) / (A.toplam - A.yan - 60)));
  const ox = w / 2, oy = h * 0.46;
  // Bugün kararır, anı bitince geri gelir.
  const p = Skia.Paint(), kar = 0.80 * yum(0, A.topla, ms) * (1 - yum(A.yan + 180, A.toplam, ms));
  p.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: 0 }, { x: 0, y: h }, [Float32Array.of(0.024, 0.014, 0.010, kar), Float32Array.of(0.024, 0.014, 0.010, kar), Float32Array.of(0.024, 0.014, 0.010, 0)], [0, 0.72, 1], TileMode.Clamp));
  c.drawRect(Skia.XYWHRect(0, 0, w, h), p);

  // Toplanan közler: kenarlardan sarmal çizerek ortaya akar, ağız açılınca söner.
  if (ms < A.ac + 420) {
    const q = Skia.Paint(); q.setBlendMode(BlendMode.Plus);
    for (let i = 0; i < 54; i++) {
      const b = 260 * sac(i, 41), s = (ms - b) / (A.topla + 60 - b * 0.4); if (s <= 0) continue;
      const e = Math.min(1, s), ic = e * e * (2.2 - 1.2 * e), a0 = sac(i, 42) * Math.PI * 2, R = w * (0.62 + 0.34 * sac(i, 43));
      const son = 1 - yum(A.ac, A.ac + 400, ms), par = Math.min(1, s * 4) * son * (0.45 + 0.55 * sac(i, 46));
      for (let j = 0; j < 4; j++) { // kısa kuyruk
        const f = Math.max(0, ic - j * 0.035), rr = R * (1 - f) + 9 * sac(i, 44), a = a0 + f * 2.1;
        q.setColor(Float32Array.of(1, 0.40 + 0.34 * f - 0.06 * j, 0.08 + 0.20 * f, par * (1 - j * 0.26)));
        c.drawCircle(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr * 0.86, (1.1 + 1.3 * sac(i, 45)) * (1 - j * 0.18), q);
      }
    }
    hale(c, ox, oy, w * 0.34, [1, 0.45, 0.12], 0.62 * yum(180, A.ac, ms) * (1 - yum(A.ac, A.ac + 380, ms)));
  }
  // Geçmiş
  if (im && doku && ms > A.ac && ms < A.toplam) {
    const iw = im.width(), ih = im.height(), o = Math.max(w / iw, h / ih), m = Skia.Matrix(); m.translate((w - iw * o) / 2, (h - ih * o) / 2); m.scale(o, o);
    const s = Skia.Paint(); s.setShader(k.ani.makeShaderWithChildren([w, h, t, ac, yan, 1.04 + 0.05 * (ms - A.ac) / (A.toplam - A.ac)], [im.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Linear, MipmapMode.None, m), doku.makeShaderOptions(TileMode.Mirror, TileMode.Mirror, FilterMode.Linear, MipmapMode.None)]));
    c.drawRect(Skia.XYWHRect(0, 0, w, h), s);
  }
  if (ms > A.ac + 200 && ms < A.toplam) suzulenKoz(c, ox, h * 0.72, w * 0.9, h * 0.62, t, 0.85 * yum(A.ac + 200, A.acik + 300, ms) * (1 - yum(A.toplam - 260, A.toplam, ms)), 26, 60);
  // Yanarken kalkan kül ve köz
  const v = ms - A.yan; if (v > 0) {
    const q = Skia.Paint();
    for (let i = 0; i < 46; i++) {
      const b = 420 * sac(i, 51), om = 520 + 420 * sac(i, 52), s = (v - b) / om; if (s <= 0 || s >= 1) continue;
      const koz = sac(i, 53) > 0.55, a = sac(i, 54) * 6.283, R = w * (0.46 - 0.34 * b / 420) * (0.8 + 0.3 * sac(i, 55));
      const x = ox + Math.cos(a) * R + Math.sin(s * 5 + i) * 10 + 16 * s, y = oy + Math.sin(a) * R * 1.05 - s * (50 + 70 * sac(i, 56)), r = (1 + 1.9 * sac(i, 57)) * (1 - s * 0.5), al = Math.min(1, s * 6) * (1 - s);
      q.setBlendMode(koz ? BlendMode.Plus : BlendMode.SrcOver);
      q.setColor(koz ? Float32Array.of(1, 0.55 - 0.25 * s, 0.14, al * 0.9) : Float32Array.of(0.60, 0.55, 0.50, al * 0.8));
      c.save(); c.translate(x, y); c.rotate((i * 53 + s * 240) % 360, 0, 0); c.drawRect(Skia.XYWHRect(-r, -r * 0.5, r * 2, r), q); c.restore();
    }
  }
}
