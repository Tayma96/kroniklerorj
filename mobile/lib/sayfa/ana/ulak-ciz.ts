// Ulak mektubunun çizimi: parşömen zarf ve kabartmalı mum mühür tek gölgelendiricide. Kırılınca çatlak iner, mum ikiye ayrılıp düşer, zarf kâğıda döner.
import { Skia, type SkRuntimeEffect } from "@shopify/react-native-skia";

export const ZARF_H = 68;
const KAYNAK = `
uniform float2 boy;   // tuval
uniform float t;      // kırılma 0-1
uniform float bas;    // parmak altında ezilme 0-1
uniform float isilti; // mumun üstünden geçen ışık 0-1
const float Z = ${ZARF_H}.0;
const float R = 22.0;
float r1(float2 p) { return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }
float gur(float2 p) { float2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(r1(i), r1(i + float2(1, 0)), f.x), mix(r1(i + float2(0, 1)), r1(i + float2(1, 1)), f.x), f.y); }
float kenar(float2 q) { float a = atan(q.y, q.x); return R + 1.5 * sin(a * 3.0 + 0.7) + 0.9 * sin(a * 5.0 + 2.1); }
float yildiz(float2 q) { float2 a = abs(q); float2 b = abs(float2(q.x + q.y, q.x - q.y)) * 0.7071; return min(max(a.x, a.y), max(b.x, b.y)); }
float yuk(float2 q) {
  float r = length(q), e = kenar(q);
  float h = 3.2 * smoothstep(e, e - 5.0, r);
  h -= 1.5 * smoothstep(16.6, 14.8, r);
  float s = yildiz(q);
  h += 1.5 * smoothstep(9.6, 8.6, s) - 1.1 * smoothstep(7.2, 6.2, s) + 1.3 * smoothstep(3.4, 2.4, r);
  return h + 0.25 * gur(q * 0.6);
}
float catlak(float2 q) { return q.x - 2.6 * (abs(fract(q.y * 0.13 + 0.2) - 0.5) * 4.0 - 1.0) - 1.2 * sin(q.y * 0.9); }
float4 mum(float2 q) {
  float kap = smoothstep(kenar(q) + 0.7, kenar(q) - 0.7, length(q));
  if (kap <= 0.0) return float4(0.0);
  float2 e = float2(0.7, 0.0);
  float3 n = normalize(float3(yuk(q - e.xy) - yuk(q + e.xy), yuk(q - e.yx) - yuk(q + e.yx), 1.5));
  float3 l = normalize(float3(-0.55, -0.75, 0.75));
  float d = max(dot(n, l), 0.0), s = pow(max(dot(reflect(-l, n), float3(0, 0, 1)), 0.0), 18.0);
  float3 c = float3(0.60, 0.085, 0.06) * (0.28 + 0.95 * d) + float3(1.0, 0.62, 0.45) * s * 0.42;
  float g = q.x + q.y * 0.6 - mix(-46.0, 46.0, isilti);
  c += float3(1.0, 0.78, 0.5) * 0.34 * exp(-g * g / 40.0) * (0.35 + d) * step(0.001, isilti) * step(isilti, 0.999);
  return float4(c * (1.0 - 0.16 * bas), 1.0) * kap;
}
float4 ust(float4 a, float4 b) { return b + a * (1.0 - b.a); }
half4 main(float2 p) {
  float2 m = float2(boy.x * 0.5, Z * 0.5);
  float ac = smoothstep(0.34, 0.92, t);
  // kâğıt
  float lif = gur(p * float2(0.05, 0.5)) * 0.5 + gur(p * 0.12) * 0.5;
  float3 k = mix(float3(0.70, 0.575, 0.375), float3(0.845, 0.735, 0.52), 0.35 + 0.65 * lif);
  float2 kn = min(p, boy - p);
  k *= mix(0.62, 1.0, smoothstep(0.0, 13.0, min(kn.x, kn.y) + 6.0 * gur(p * 0.09)));
  // zarfın kapağı mühürde buluşur; açılınca kat izleri silinir
  float v = abs(p.x - m.x) / m.x, d = (1.0 - v) * m.y - p.y, al = p.y - Z + (1.0 - v) * m.y;
  float kat = (1.0 - ac) * step(p.y, Z);
  k *= 1.0 + kat * (0.07 * step(0.0, d) - 0.36 * exp(-max(-d, 0.0) / 3.2) * step(d, 0.0) - 0.13 * exp(-abs(al) / 1.1));
  k *= 1.0 - 0.10 * ac * exp(-abs(p.y - m.y) / 1.4);
  float4 c = float4(k, 1.0);
  // mum
  float2 q = (p - m) / (1.0 + 0.05 * bas);
  float dus = smoothstep(0.26, 0.86, t), sol = 1.0 - smoothstep(0.62, 0.9, t);
  float golge = smoothstep(R + 7.0, R - 4.0, length(q - float2(1.5, 3.0 - 2.0 * bas))) * (1.0 - smoothstep(0.2, 0.42, t));
  c.rgb *= 1.0 - 0.42 * golge;
  if (sol > 0.0 && abs(q.x) < 70.0) {
    for (int i = 0; i < 2; i++) {
      float y = i == 0 ? -1.0 : 1.0, a = -y * 0.75 * dus;
      float2 o = q - float2(y * (1.6 * smoothstep(0.2, 0.3, t) + 20.0 * dus), 46.0 * dus * dus - 9.0 * sin(min(dus * 2.4, 3.1416)) * 0.6);
      o = float2(o.x * cos(a) - o.y * sin(a), o.x * sin(a) + o.y * cos(a));
      float yan = smoothstep(-0.5, 0.5, y * catlak(o));
      if (t < 0.2) yan = i == 0 ? step(o.x, 0.0) : 1.0 - step(o.x, 0.0);
      c = ust(c, mum(o) * yan * sol);
    }
    float iner = smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.2, 0.26, t));
    if (length(q) < R) c.rgb = mix(c.rgb, float3(0.10, 0.01, 0.01), iner * smoothstep(1.5, 0.3, abs(catlak(q))) * step(q.y + R, 2.0 * R * smoothstep(0.0, 0.16, t)));
  }
  // kırıntı ve köz
  if (t > 0.2 && t < 1.0) {
    float z = (t - 0.2) / 0.8;
    for (int i = 0; i < 12; i++) {
      float n = float(i), a = n * 2.399, h = 22.0 + 46.0 * r1(float2(n, 3.0));
      float2 o = float2(cos(a) * h * 1.35 * (1.0 - (1.0 - z) * (1.0 - z)), sin(a) * h * 0.55 * z - 20.0 * z + 62.0 * z * z);
      float b = (1.1 + 1.5 * r1(float2(n, 7.0))) * (1.0 - 0.5 * z), u = smoothstep(b, b - 1.0, length(p - m - o)) * (1.0 - smoothstep(0.45, 0.95, z));
      c.rgb = mix(c.rgb, mix(float3(1.0, 0.66, 0.25), float3(0.45, 0.06, 0.04), smoothstep(0.0, 0.4, z + 0.4 * step(6.0, n))), u);
    }
  }
  return half4(half3(c.rgb), 1.0);
}`;
let ulak: SkRuntimeEffect | null | undefined;
/** Skia yoksa null: zarf durağan kâğıt ve düz mühürle görünür. */
export function ulakKaynagi(): SkRuntimeEffect | null {
  if (ulak === undefined) { try { ulak = Skia.RuntimeEffect.Make(KAYNAK); } catch { ulak = null; } }
  return ulak ?? null;
}
