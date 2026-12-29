// Diyar maketi — gölgelendiriciler. Işık yönü, gök rengi ve ton eşleme bütün malzemelerde aynıdır (ORTAK).
// Pişmiş haritalar (scripts/gorsel/diyar/pisir.py): isik = normal.x, normal.z, gece ocak ışığı · ufuk = üç yönde arazinin kapattığı açı (gölge) · zemin = gök açıklığı, su, yol/yerleşim
// ortu = orman, tarla, nem · sinir = kıyı uzaklığı, sınır uzaklığı, beylik no · doku = döşenebilir gürültü (bulut, taş, lif).

export const ORTAK = /* glsl */`
precision highp float;
uniform sampler2D tIsik, tZemin, tOrtu, tSinir, tDoku, tUfuk, tYer;
uniform vec4 uMevsim;      // ilkbahar, yaz, sonbahar, kış
uniform float uT, uYar, uBulut, uYakin;
uniform vec2 uEv;
uniform vec3 uGun, uGunR, uGokR; // güneşin yönü (oyunun ayı ve akşam), rengi, göğün rengi
uniform vec2 uUfuk;              // güneşin ufuk haritasındaki yeri (0–2) ve yükseklik açısının tanjantı
uniform float uGece;             // 0 gündüz, 1 gece
#define GUNES uGun
#define GUN_R uGunR
#define GOK_R uGokR
const vec3 OCAK = vec3(1.0, 0.44, 0.125);
const vec3 AY = vec3(0.36, 0.80, -0.48);
const vec3 AY_R = vec3(0.17, 0.29, 0.56);
float gec(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float golgeAl(vec2 uv) { vec3 u = texture2D(tUfuk, uv).rgb; u *= u * 1.8; float h = uUfuk.x < 1.0 ? mix(u.r, u.g, uUfuk.x) : mix(u.g, u.b, uUfuk.x - 1.0); return gec(h - 0.07, h + 0.12, uUfuk.y); }
float evde(vec2 p) { vec2 q = p - uEv; return exp(-dot(q, q) * 5.0); }
vec2 uvAl(vec2 p) { return vec2(p.x / 15.0 + 0.5, p.y / 10.0 + 0.5); }
float bulutAl(vec2 p) {
  vec2 q = p * 0.052 + vec2(uT * 0.0045, uT * 0.0016);
  float a = texture2D(tDoku, q).r * 0.62 + texture2D(tDoku, q * 2.7 + vec2(uT * 0.003, 0.3)).r * 0.26 + texture2D(tDoku, q * 7.1 - vec2(uT * 0.004, 0.1)).r * 0.12;
  return a;
}
float bulutGolge(vec2 p) { return 1.0 - 0.56 * uBulut * gec(0.53, 0.70, bulutAl(p + GUNES.xz / max(GUNES.y, 0.30) * 1.9)); }
vec3 ton(vec3 c) { // yumuşak filmsel eğri
  c *= mix(0.98, 0.78, uYakin) * mix(1.0, 1.22, uGece); c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); float l = dot(c, vec3(0.30, 0.59, 0.11)); c = mix(vec3(l), c, 0.90); return c * mix(vec3(0.90, 0.97, 1.10), vec3(1.04, 1.0, 0.93), gec(0.08, 0.55, l));
}
// Canlanma dalgası: evden dışa yayılır; 0 = düz parşömen, 1 = yaşayan arazi.
float dalga(vec2 p) { return uYar - distance(p, uEv) + (texture2D(tDoku, p * 0.11).r - 0.5) * 2.2; }
float yuksel(vec2 p) { float k = clamp((uYar - distance(p, uEv)) / 2.6, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k); return k * (1.0 + 0.22 * sin(k * 3.14159)); }
vec3 parsomen(vec2 p) {
  float lif = texture2D(tDoku, p * 0.21).b, leke = texture2D(tDoku, p * 0.043 + 0.37).r, ince = texture2D(tDoku, p * 0.9).g;
  vec3 c = mix(vec3(0.50, 0.335, 0.165), vec3(0.72, 0.53, 0.30), gec(0.25, 0.75, leke * 0.65 + lif * 0.35));
  return c * (0.94 + 0.12 * ince);
}
float kabart(vec2 p, vec2 yon) { return texture2D(tDoku, p + yon).g - texture2D(tDoku, p - yon).g; }
`;

export const ARAZI_V = /* glsl */`
${ORTAK}
varying vec3 vP; varying float vH; varying float vYuk;
void main() { vH = position.y; vYuk = yuksel(position.xz); vP = vec3(position.x, position.y * vYuk + 0.004, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;

export const ARAZI_F = /* glsl */`
${ORTAK}
uniform vec3 uTon[5]; uniform float uHasar[5]; uniform float uSecili, uSec; uniform vec3 uGoz; uniform vec4 uFener[3];
varying vec3 vP; varying float vH; varying float vYuk;
float kare(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vP.xz, uv = uvAl(p);
  vec4 si = texture2D(tSinir, uv); float kiyi = (si.r - 0.5) * 42.5; // kıyıdan piksel
  kiyi += (texture2D(tDoku, p * 0.9).g - 0.5) * 3.2;
  if (kiyi < 0.0) discard;
  vec4 is_ = texture2D(tIsik, uv), ze = texture2D(tZemin, uv), or_ = texture2D(tOrtu, uv);
  vec4 d1 = texture2D(tDoku, p * 0.33), d2 = texture2D(tDoku, p * 1.6);
  vec2 nxz = is_.rg * 2.0 - 1.0; float ny = sqrt(max(0.02, 1.0 - dot(nxz, nxz))); vec3 n = vec3(nxz.x, ny, nxz.y);
  float dik = 1.0 - ny, h = vH + (d2.g - 0.5) * 0.10 + (d1.r - 0.5) * 0.12;
  // ince kabartı: kayalıkta taş, ovada ot
  float ka = 0.35 + 2.2 * gec(0.08, 0.4, dik); vec2 e = vec2(0.006, 0.0);
  vec3 nn = normalize(n + vec3(-kabart(p * 1.6, e.xy), 0.0, -kabart(p * 1.6, e.yx)) * ka + vec3(-kabart(p * 5.3, e.xy), 0.0, -kabart(p * 5.3, e.yx)) * ka * 0.7 * uYakin);

  int no = int(floor(si.b * 5.1 + 0.5)); vec3 tn = uTon[0]; float hasar = uHasar[0];
  if (no == 2) { tn = uTon[1]; hasar = uHasar[1]; } else if (no == 3) { tn = uTon[2]; hasar = uHasar[2]; } else if (no == 4) { tn = uTon[3]; hasar = uHasar[3]; } else if (no == 5) { tn = uTon[4]; hasar = uHasar[4]; }
  float sec = uSec * (1.0 - step(0.5, abs(float(no) - 1.0 - uSecili)));

  // ── mevsimin örtüsü ──
  vec3 cayir = uMevsim.x * vec3(0.120, 0.150, 0.048) + uMevsim.y * vec3(0.300, 0.235, 0.070) + uMevsim.z * vec3(0.265, 0.150, 0.045) + uMevsim.w * vec3(0.210, 0.175, 0.110);
  vec3 bozkir = uMevsim.x * vec3(0.235, 0.190, 0.092) + uMevsim.y * vec3(0.440, 0.300, 0.125) + uMevsim.z * vec3(0.330, 0.190, 0.080) + uMevsim.w * vec3(0.300, 0.245, 0.170);
  vec3 kaya = mix(vec3(0.165, 0.125, 0.095), vec3(0.340, 0.262, 0.190), gec(0.25, 0.75, d2.g * 0.6 + texture2D(tDoku, vec2(vP.y * 0.9 + d1.r * 0.3, 0.2)).g * 0.4));
  vec3 al = mix(bozkir, cayir, clamp(or_.b * 0.95 + (d1.r - 0.5) * 1.5 + 0.12, 0.0, 1.0));
  al = mix(al, kaya, gec(0.10, 0.34, dik + (d2.g - 0.5) * 0.16 + max(0.0, h - 0.30) * 0.45));
  al *= 0.70 + 0.62 * texture2D(tDoku, p * 0.71 + 0.4).g; al = mix(al, vec3(0.225, 0.155, 0.090), gec(0.52, 0.68, texture2D(tDoku, p * 0.57).r * 0.6 + d2.g * 0.4) * 0.55 * (1.0 - or_.b * 0.5));
  float cali = gec(0.60, 0.70, texture2D(tDoku, p * 3.7).g) * uYakin; al *= 1.0 - 0.42 * cali * (1.0 - dik);
  vec3 agac = uMevsim.x * vec3(0.040, 0.058, 0.022) + uMevsim.y * vec3(0.046, 0.058, 0.024) + uMevsim.z * mix(vec3(0.200, 0.072, 0.018), vec3(0.085, 0.075, 0.025), d2.r) + uMevsim.w * vec3(0.060, 0.065, 0.045);
  al = mix(al, agac, gec(0.18, 0.62, or_.r + (d2.g - 0.5) * 0.5) * 0.86);
  // ekili tarlalar: her parselin kendi yönü ve ürünü
  vec2 tp = p * 5.2 + (vec2(d1.r, d1.g) - 0.5) * 0.9; vec2 hu = floor(tp); float kr = kare(hu), ac = kr * 3.1; vec2 ic = fract(tp) - 0.5;
  float saban = 0.5 + 0.5 * sin(dot(p, vec2(cos(ac), sin(ac))) * 120.0); float cit = gec(0.5, 0.42, max(abs(ic.x), abs(ic.y)));
  vec3 ekin = uMevsim.x * mix(vec3(0.115, 0.230, 0.040), vec3(0.210, 0.135, 0.065), step(0.6, kr)) + uMevsim.y * mix(vec3(0.560, 0.380, 0.095), vec3(0.330, 0.290, 0.080), step(0.7, kr)) + uMevsim.z * mix(vec3(0.235, 0.140, 0.066), vec3(0.420, 0.270, 0.100), step(0.55, kr)) + uMevsim.w * vec3(0.240, 0.190, 0.130);
  al = mix(al, ekin * (0.78 + 0.34 * mix(0.6, saban, uYakin)) * mix(0.55, 1.0, cit), gec(0.25, 0.6, or_.g) * 0.88);
  al = mix(al, vec3(0.370, 0.270, 0.165) * (0.8 + 0.4 * d2.g), gec(0.15, 0.7, ze.b) * 0.82);
  al = mix(al, vec3(0.055, 0.042, 0.036), hasar * gec(0.42, 0.62, d1.r * 0.7 + d2.g * 0.3) * 0.8);
  // kar: doruklarda her mevsim, kışın her yerde (dik kaya ve çam altı açık kalır)
  float karH = dot(uMevsim, vec4(0.43, 0.56, 0.45, -0.25)); float kar = gec(karH, karH + 0.11, h + (d2.g - 0.5) * 0.08 * (1.0 - uMevsim.w)) * gec(0.62, 0.36, dik + (d2.g - 0.5) * 0.3) * (1.0 - mix(0.40, 0.72, uYakin) * gec(0.3, 0.7, or_.r) * uMevsim.w);
  kar *= 1.0 - uMevsim.w * max(0.75 * gec(0.2, 0.7, ze.b), max(0.30 * gec(0.25, 0.6, or_.g), mix(0.30, 0.58, uYakin) * gec(0.50, 0.68, d1.r * 0.55 + d2.g * 0.45) * gec(0.26, 0.10, h))); al = mix(al, vec3(0.80, 0.83, 0.88), kar * 0.94);

  // ── yerleşim izi: beylik boyası üstüne binmez; altı basılmış koyu toprak, çevresi ince açık hale ──
  vec3 yi = texture2D(tYer, uv).rgb; float yr = mix(yi.g, yi.b, gec(0.0, 0.8, uYakin)), uzk = 1.0 - uYakin, yp = (texture2D(tDoku, p * 0.83 + 0.3).g - 0.5) * 1.5 + (d1.g - 0.5) * 0.9 + (d2.g - 0.5) * mix(0.45, 0.20, uYakin), yq = yi.r * 1.5 / yr + yp;
  float yic = gec(1.55, 0.45, yq), ygol = gec(1.20, 0.40, texture2D(tYer, uvAl(p + GUNES.xz * yr * 0.42)).r * 1.5 / yr + yp * 0.35) * (1.0 - uGece);

  // ── beylik boyası ve sınır ──
  float su = si.g * 31.875; // piksel
  float kal = mix(5.2, 1.7, uYakin); float ince = gec(kal, kal * 0.35, su), yay = exp(-su * 0.060);
  al = mix(al, tn * (0.28 + dot(al, vec3(0.5))), (0.25 + 0.40 * yay + 0.14 * sec) * (1.0 - 0.18 * kar) * mix(1.0, 0.45, uYakin) * mix(0.10, 1.0, gec(0.75, 1.25, yq)));
  // basılmış toprak: arazinin dokusu altından görünür; güneşin karşı yanına yapıların ortak gölgesi düşer
  al = mix(al, mix(vec3(0.105, 0.060, 0.034), vec3(0.120, 0.068, 0.036), uYakin) * (0.55 + 0.9 * d2.g), yic * (mix(0.64, 0.86, uYakin) + 0.5 * uYakin * uzk) * (1.0 - uMevsim.w * uYakin * mix(0.12, 0.62, gec(0.42, 0.60, texture2D(tDoku, p * 1.15).b)))); al *= 1.0 - ygol * mix(0.72, 0.52, uYakin);

  // ── ışık ──
  float gol_ = golgeAl(uv) * bulutGolge(p), ndl = max(0.0, dot(nn, GUNES)), ao = ze.r;
  vec3 gn = GUN_R * 3.35 * ndl * gol_, gk = GOK_R * (0.58 + 0.42 * nn.y) * ao * mix(1.35, 1.05, uYakin), sek = vec3(0.42, 0.25, 0.12) * 0.24 * ao * (1.0 - nn.y * 0.6);
  float ev = evde(p); vec3 gc = AY_R * (0.35 + 1.5 * max(0.0, dot(nn, AY))) * ao + OCAK * is_.b * (0.95 + 2.1 * ev) * (0.80 + 0.20 * nn.y);
  for (int i = 0; i < 3; i++) { vec3 f = uFener[i].xyz - vP; gc += OCAK * uFener[i].w * 1.9 * exp(-dot(f, f) * 26.0) * (0.35 + 0.65 * max(0.0, dot(nn, normalize(f)))); }
  vec3 c = al * (gn + gk + sek * (1.0 - 0.85 * uGece) + gc * uGece);
  c += OCAK * uGece * uzk * gec(1.35, 0.35, yq) * (0.20 + 0.25 * ev); // gece uzaktan: sokağa vuran ocak ışığı
  vec3 gz = normalize(uGoz - vP);
  // ── ırmak ve göl ──
  float irm = gec(0.30, 0.62, ze.g + (d2.g - 0.5) * 0.12);
  if (irm > 0.0) {
    vec2 ak = vec2(uT * 0.020, uT * 0.013); float w1 = texture2D(tDoku, p * 1.9 + ak).r - texture2D(tDoku, p * 1.9 + ak + 0.02).r, w2 = texture2D(tDoku, p * 1.9 - ak.yx).r - texture2D(tDoku, p * 1.9 - ak.yx + vec2(0.0, 0.02)).r;
    vec3 sn = normalize(vec3(-w1 * 2.2, 1.0, -w2 * 2.2)); float fr = 0.05 + 0.65 * pow(1.0 - max(0.0, dot(sn, gz)), 4.0), pr = pow(max(0.0, dot(sn, normalize(GUNES + gz))), 90.0);
    // kışın buz: çatlak damarlı, kar gibi ışığı geri verir
    float buz = uMevsim.w * (0.62 + 0.25 * gec(0.40, 0.62, texture2D(tDoku, p * 0.9).b)); vec3 dc = mix(vec3(0.020, 0.075, 0.090), vec3(0.40, 0.50, 0.58), buz);
    vec3 sc = dc * (0.45 + 0.9 * gol_ * GUN_R.r) * (1.0 - 0.5 * uGece) + mix(GOK_R * 0.8, GUN_R * vec3(0.85, 0.80, 0.75) + AY_R * uGece, 0.5 + 0.5 * sn.x) * fr + GUN_R * pr * 1.1 * gol_ + buz * uGece * AY_R * 0.55 + OCAK * is_.b * uGece * 0.30;
    c = mix(c, sc, irm);
  }
  c = mix(c, mix(vec3(0.95, 0.66, 0.26), vec3(0.50, 0.17, 0.035), uMevsim.w * (1.0 - uGece)) * (0.50 + 0.60 * gol_ * ndl * GUN_R.r + 0.9 * sec) * (1.0 - 0.68 * uGece), ince * (0.62 + 0.30 * sec) * mix(1.0, 0.5, uYakin));
  c += vec3(1.0, 0.62, 0.22) * sec * yay * 0.10;
  // vadi pusu ve uzaklık
  float pus = gec(0.24, 0.0, vP.y) * gec(0.40, 0.66, texture2D(tDoku, p * 0.10 + vec2(uT * 0.0022, uT * 0.001)).r) * (0.10 + 0.22 * uMevsim.z + 0.20 * uMevsim.w + 0.08 * uMevsim.x) * (1.0 - or_.g * 0.5) * (1.0 - 0.85 * yic);
  c = mix(c, mix(vec3(0.62, 0.50, 0.40) * (0.35 + 0.55 * gol_), vec3(0.040, 0.062, 0.120) + OCAK * is_.b * 0.22, uGece), pus);

  // ── canlanmadan önceki parşömen: mürekkep çizim ──
  float dl = dalga(p), can = gec(0.0, 0.5, dl);
  if (can < 1.0) {
    vec3 pr = parsomen(p) * 1.05; float g0 = dot(n, GUNES);
    float tara = gec(0.28, 0.0, g0 + 0.22 * (texture2D(tDoku, p * vec2(2.2, 0.35)).b - 0.5) - 0.05); // dağ taraması
    pr = mix(pr, vec3(0.13, 0.075, 0.035), tara * 0.62 + gec(0.45, 0.9, or_.r) * 0.22);
    pr = mix(pr, vec3(0.10, 0.20, 0.24), gec(0.35, 0.7, ze.g) * 0.8); pr = mix(pr, vec3(0.22, 0.09, 0.04), gec(0.3, 0.8, ze.b) * 0.7);
    pr = mix(pr, tn * 0.34, yay * 0.55); pr = mix(pr, vec3(0.16, 0.06, 0.03), max(ince * 0.7, gec(5.0, 1.0, kiyi) * 0.85));
    c = mix(pr * 0.86, c, can) + vec3(1.0, 0.30, 0.055) * 1.25 * gec(0.34, 0.0, abs(dl - 0.10)) + vec3(1.0, 0.60, 0.22) * 1.1 * gec(0.07, 0.0, abs(dl - 0.06)); c *= 1.0 - 0.75 * gec(-0.42, -0.04, dl) * gec(0.02, -0.04, dl);
  }
  gl_FragColor = vec4(ton(c), 1.0);
}`;

export const DENIZ_V = /* glsl */`
varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;

// Tek düzlem üç katman: canlı su → eski parşömen → koyu ceviz masa.
export const DENIZ_F = /* glsl */`
${ORTAK}
uniform vec3 uGoz; uniform vec2 uBak; varying vec3 vP;
float cizgi(float x, float k) { return gec(k, k * 0.35, abs(x)); }
float yildiz(vec2 q, float n, float r0, float r1) { float a = atan(q.x, q.y), r = length(q); a = abs(mod(a + 3.14159 / n, 6.28318 / n) - 3.14159 / n); vec2 v = r * vec2(cos(a), sin(a)); vec2 A = vec2(r1, 0.0), B = r0 * vec2(cos(3.14159 / n), sin(3.14159 / n)); vec2 d = B - A; return (d.x * (v.y - A.y) - d.y * (v.x - A.x)) / length(d); }
void main() {
  vec2 p = vP.xz, uv = uvAl(p); vec3 gz = normalize(uGoz - vP);
  vec4 d1 = texture2D(tDoku, p * 0.33), d2 = texture2D(tDoku, p * 1.6);
  vec2 kutu = abs(p) - vec2(9.05, 6.95); float kenar = max(kutu.x, kutu.y) + (d1.r - 0.5) * 0.65 + (d2.g - 0.5) * 0.16; // <0 kâğıt
  // ── masa ──
  vec2 mp = p * vec2(0.055, 0.42); float damar = texture2D(tDoku, mp).b * 0.6 + texture2D(tDoku, mp * vec2(2.0, 3.1)).b * 0.4; float tahta = fract(p.y / 3.4 + 0.2);
  vec3 c = mix(vec3(0.034, 0.018, 0.009), vec3(0.120, 0.062, 0.028), gec(0.3, 0.72, damar)) * (0.35 + 0.65 * gec(0.0, 0.03, min(tahta, 1.0 - tahta)));
  float lamba = exp(-dot(p - vec2(-8.5, -9.0), p - vec2(-8.5, -9.0)) * 0.0065); c *= 0.14 + 1.25 * lamba;
  c *= mix(0.22, 1.0, gec(-0.1, 1.1, kenar - 0.12 * (p.x + p.y) / 9.0)); // kâğıdın gölgesi
  vec3 yarim = normalize(gz + normalize(vec3(-0.5, 0.6, -0.8))); c += vec3(1.0, 0.62, 0.28) * pow(max(0.0, yarim.y), 40.0) * 0.05 * damar * lamba;
  if (kenar < 0.02) {
    // ── parşömen ──
    vec3 pr = parsomen(p); float yan = gec(-1.5, 0.0, kenar); pr *= mix(1.0, 0.34, yan * yan); pr = mix(pr, vec3(0.050, 0.022, 0.010), gec(-0.16, -0.02, kenar));
    float kirik = kabart(p * 0.33, vec2(0.004, 0.003)); pr *= 1.0 + kirik * 0.7;
    vec3 mur = vec3(0.085, 0.045, 0.022); vec2 cc = abs(p) - vec2(8.25, 6.15); float cer = max(cc.x, cc.y);
    float ize = 0.72 + 0.5 * (d2.g - 0.5); pr = mix(pr, mur, max(cizgi(cer, 0.045), cizgi(cer + 0.16, 0.022)) * 0.78 * ize);
    vec2 q = p - vec2(-7.05, -5.05); float rq = length(q);
    if (rq < 1.05) {
      float y1 = yildiz(q, 4.0, 0.10, 0.92), y2 = yildiz(q * mat2(0.7071, -0.7071, 0.7071, 0.7071), 4.0, 0.11, 0.62);
      float yan2 = step(0.0, sin(atan(q.x, q.y) * 4.0)); float gv = max(gec(-0.012, 0.012, y1) * (0.35 + 0.6 * yan2), gec(-0.012, 0.012, y2) * (0.25 + 0.4 * (1.0 - yan2)));
      pr = mix(pr, mur, max(gv, max(cizgi(rq - 0.70, 0.022), cizgi(rq - 0.76, 0.012))) * 0.85 * ize);
    }
    float kiyi = (texture2D(tSinir, uv).r - 0.5) * 240.0; vec2 ote = max(abs(p) - vec2(7.45, 4.95), 0.0);
    float uz = -kiyi / 102.4; uz = sqrt(uz * uz + dot(ote, ote) + 2.0 * max(uz, 0.0) * max(ote.x, ote.y)); // birim olarak kıyıdan uzaklık
    // gravür dalgalar: kıyıyı izleyen mürekkep çizgileri açıkta söner
    float gd = uz * 7.0 + (d1.r - 0.5) * 1.1; float gr = gec(0.30, 0.10, abs(fract(gd) - 0.5)) * gec(1.18, 0.2, uz) * gec(0.35, 0.6, texture2D(tDoku, p * vec2(0.5, 0.9)).b + 0.12);
    pr = mix(pr, vec3(0.07, 0.10, 0.10), gr * 0.55 * step(cer, 0.0)); pr = mix(pr, mur, gec(0.05, 0.0, uz) * 0.8);
    float golg = golgeAl(uv); vec3 pi = pr * ((GUN_R * 1.02 * mix(0.45, 1.0, golg) * bulutGolge(p) + GOK_R * 0.30) * (0.44 + 0.72 * lamba) + vec3(1.0, 0.56, 0.25) * uGece * (0.05 + 0.52 * lamba));
    // ── canlı su: kıyının çevresinde parşömene işlemiş ──
    float dl = dalga(p); float gen = 0.92 + (texture2D(tDoku, p * 0.13 + 0.2).r - 0.5) * 0.62 + (d1.r - 0.5) * 0.40 + (d2.g - 0.5) * 0.10; float sk = gec(gen, gen - 0.30, uz) * gec(0.0, 0.5, dl);
    if (sk > 0.0) {
      vec2 e = vec2(0.006, 0.0); vec2 a1 = vec2(uT * 0.011, uT * 0.007), a2 = vec2(-uT * 0.008, uT * 0.012);
      vec2 k1 = p * 0.62 + a1, k2 = p * 1.7 + a2, o1 = vec2(0.022, 0.0); float gx = (texture2D(tDoku, k1 + o1).r - texture2D(tDoku, k1 - o1).r) + (texture2D(tDoku, k2 + o1).r - texture2D(tDoku, k2 - o1).r) * 0.8, gy = (texture2D(tDoku, k1 + o1.yx).r - texture2D(tDoku, k1 - o1.yx).r) + (texture2D(tDoku, k2 + o1.yx).r - texture2D(tDoku, k2 - o1.yx).r) * 0.8;
      float dk = mix(0.34, 0.46, uYakin); vec3 sn = normalize(vec3(-gx * dk, 1.0, -gy * dk)); float fr = 0.03 + 0.60 * pow(1.0 - max(0.0, dot(sn, gz)), 4.0), ph = max(0.0, dot(sn, normalize(GUNES + gz)));
      float sig = exp(-uz * 4.2); vec3 sc = mix(vec3(0.007, 0.026, 0.040), vec3(0.022, 0.092, 0.098), sig); sc = mix(sc, vec3(0.16, 0.14, 0.09), exp(-uz * 22.0) * 0.55);
      float gun_ = mix(0.35, 1.0, golg) * bulutGolge(p); sc *= (0.35 + 1.25 * gun_ * GUN_R.r) * (1.0 - 0.30 * uGece);
      sc += mix(GOK_R * 0.55, GUN_R * vec3(0.95, 0.84, 0.75) + AY_R * uGece * 0.7, gec(-0.25, 0.35, sn.x * -1.0 + sn.z * -1.0)) * fr * 0.8 + GUN_R * (pow(ph, 60.0) * 0.20 + pow(ph, 18.0) * 0.05) * gun_;
      // güneş izi: ışığın geldiği yönde suya düşen, yumuşak dalgalı tek altın yol; gece ayın soluk izi
      vec2 yon = normalize(GUNES.xz), rb = p - uBak; float ileri = dot(rb, yon), yana = dot(rb, vec2(-yon.y, yon.x)), eni = 0.26 + 0.13 * max(ileri, 0.0);
      float iz = exp(-yana * yana / (eni * eni)) * gec(0.6, 3.0, ileri), kiv = gec(0.36, 0.66, texture2D(tDoku, vec2(yana * 0.16 + uT * 0.004, ileri * 0.62 - uT * 0.012)).r);
      sc += (GUN_R * vec3(1.0, 0.84, 0.50) * gun_ * 0.36 * exp(-4.2 * max(0.0, GUNES.y - 0.06)) + AY_R * uGece * 0.34) * iz * (0.14 + 0.95 * kiv);
      // kıyıya vuran köpük: ağır ağır gelir, kıyıda erir
      float vur = uz * 9.0 + uT * 0.16 + (d1.r - 0.5) * 2.0; float kf = gec(0.80, 0.98, fract(vur)) * gec(0.20, 0.02, uz) * gec(0.30, 0.74, d2.g + 0.08); kf = max(kf, gec(0.045, 0.0, uz) * 0.55 * (0.6 + d2.g));
      sc = mix(sc, vec3(0.70, 0.60, 0.46) * (0.20 + 0.62 * gun_ * GUN_R.r) * (1.0 - 0.55 * uGece), clamp(kf, 0.0, 1.0) * 0.40);
      float islak = gec(0.0, 0.5, sk) * (1.0 - gec(0.5, 1.0, sk)); pi = mix(pi, pi * vec3(0.36, 0.42, 0.42), islak); pi = mix(pi, sc, gec(0.30, 0.95, sk));
    }
    pi += vec3(1.0, 0.30, 0.055) * 0.9 * gec(0.34, 0.0, abs(dl - 0.10)) * gec(1.4, 0.7, uz);
    c = mix(pi, c, gec(-0.03, 0.02, kenar));
  }
  gl_FragColor = vec4(ton(c), 1.0);
}`;

// Yapılar ve kervan: köşe renkli, pencere ışıklı tek ağ. aKok = oturduğu nokta (x, taban yüksekliği, z).
export const YAPI_V = /* glsl */`
${ORTAK}
attribute vec4 aKok, aEv; attribute vec3 aRenk; attribute float aIsik; varying vec3 vN, vR, vW; varying float vIs, vG, vE;
// İskelet her uzaklıkta aynı ağ, yalnız ölçüsü değişir; iri çatılar tek tek sönerken yerlerine evler tek tek yükselir.
vec3 kat(vec3 p) {
  if (aKok.w == 0.0) return p * mix(1.75, 1.0, uYakin);
  float e = 1.0; if (aEv.z > 0.5) { float s = 0.10 + 0.33 * fract(sin(dot(aEv.xy, vec2(127.1, 311.7))) * 43758.5); e = gec(s, s + 0.22, uYakin); if (aEv.z < 1.5) e = 1.0 - e; if (e <= 0.0) return vec3(0.0, -1.0, 0.0); }
  p.xz = aEv.xy + (p.xz - aEv.xy) * e; p.y *= e * mix(1.0, 0.86, uYakin); return p * aKok.w * mix(1.0, aEv.w, gec(0.0, 0.8, uYakin));
}
void main() {
  float k = yuksel(aKok.xz); vec3 q = vec3(aKok.x, aKok.y * k, aKok.z) + kat(position) * gec(0.55, 1.0, k); vN = normal; vR = aRenk; vIs = aIsik; vW = q; vE = evde(aKok.xz);
  vG = golgeAl(uvAl(aKok.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
}`;
export const YAPI_F = /* glsl */`
${ORTAK}
varying vec3 vN, vR, vW; varying float vIs, vG, vE;
void main() {
  vec3 n = normalize(vN); float g = mix(0.30, 1.0, vG) * bulutGolge(vW.xz), dk = texture2D(tDoku, vW.xz * 6.0 + vW.y * 5.0).g;
  // yakında taş örgü: sıralar ve tek tek taşlar; uzakta düz renk kalır
  float yatay = (abs(n.x) > abs(n.z) ? vW.z : vW.x) * 26.0, sira = vW.y * 52.0, tas = fract(sin(floor(sira) * 12.7 + floor(yatay + 0.5 * mod(floor(sira), 2.0)) * 78.2) * 437.5), duv = uYakin * step(n.y, 0.4) * step(0.42, vR.g);
  vec3 al = vR * (0.80 + 0.42 * dk) * mix(vec3(1.0), vec3(0.90, 0.82, 0.71) * (0.80 + 0.36 * tas) * (0.74 + 0.26 * gec(0.0, 0.22, fract(sira))), duv); al = mix(al, vec3(0.80, 0.83, 0.88), uMevsim.w * gec(0.45, 0.9, n.y) * mix(0.08, 0.62, gec(0.46, 0.60, dk)) * 0.68 * (1.0 - 0.45 * gec(1.6, 3.2, vR.r / max(vR.g, 0.01)))); // rüzgâr karı yer yer süpürür, kiremit görünür
  vec3 c = al * (GUN_R * 3.3 * max(0.0, dot(n, GUNES)) * g + GOK_R * (0.62 + 0.38 * n.y) * 1.25 + vec3(0.62, 0.38, 0.19) * 0.42 * (1.0 - 0.7 * uGece)
    + uGece * (AY_R * (0.22 + 0.85 * max(0.0, dot(n, AY))) + OCAK * (0.10 + 0.34 * (1.0 - uYakin) + 0.55 * vE) * (1.15 - 0.8 * n.y)));
  // pencereler hep birden değil, ev ev yanar; oyuncunun yurdu ilk ve en sıcak
  float yanik = gec(0.0, 0.12, uGece * 1.1 - fract(vIs * 53.7) * 0.8 * (1.0 - vE)) * step(0.01, vIs);
  c += OCAK * vIs * ((0.75 + 1.1 * uMevsim.w) * (1.0 - uGece) + yanik * (4.2 + 1.2 * vE)) * (0.90 + 0.10 * sin(uT * 2.3 + vIs * 90.0));
  gl_FragColor = vec4(ton(c), 1.0);
}`;

export const AGAC_V = /* glsl */`
${ORTAK}
attribute vec4 aYer; varying vec3 vN, vW; varying float vR, vG, vT; // aYer: x, taban, z, ölçek
void main() {
  float k = yuksel(aYer.xz); float r = fract(sin(dot(aYer.xz, vec2(12.98, 78.23))) * 43758.5); float ruz = sin(uT * 1.1 + aYer.x * 3.0 + aYer.z) * 0.05 * position.y;
  vec3 q = vec3(position.x + ruz, position.y * (0.8 + 0.5 * r), position.z) * aYer.w * gec(0.6, 1.0, k) * gec(0.0, 0.35, uYakin + 0.02); vW = vec3(aYer.x, aYer.y * k, aYer.z) + q; vN = normal; vR = r; vT = position.y;
  vG = golgeAl(uvAl(aYer.xz)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const AGAC_F = /* glsl */`
${ORTAK}
varying vec3 vN, vW; varying float vR, vG, vT;
void main() {
  vec3 yaz = mix(vec3(0.026, 0.044, 0.018), vec3(0.066, 0.074, 0.026), vR), guz = mix(vec3(0.090, 0.085, 0.028), mix(vec3(0.360, 0.120, 0.022), vec3(0.420, 0.235, 0.040), fract(vR * 7.0)), step(0.35, vR));
  vec3 al = uMevsim.x * yaz * vec3(1.1, 1.2, 1.0) + uMevsim.y * yaz + uMevsim.z * guz + uMevsim.w * yaz * 0.75; vec3 n = normalize(vN);
  al = mix(al, vec3(0.80, 0.83, 0.88), uMevsim.w * gec(0.35, 0.75, n.y + (vR - 0.5) * 0.4) * 0.72); float g = vG * bulutGolge(vW.xz);
  gl_FragColor = vec4(ton(al * (0.35 + 0.65 * gec(0.0, 0.7, vT)) * (GUN_R * 3.3 * max(0.0, dot(n, GUNES) * 0.8 + 0.2) * g + GOK_R * 1.05 + uGece * AY_R * (0.5 + max(0.0, dot(n, AY))))), 1.0);
}`;

// Bulut: üst üste beş ince tül; yaklaşınca dağılır.
export const BULUT_V = /* glsl */`
attribute float aKat; varying vec2 vQ; varying float vK;
void main() { vQ = position.xz; vK = aKat; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
export const BULUT_F = /* glsl */`
${ORTAK}
varying vec2 vQ; varying float vK;
void main() {
  // Yayvan tül: tek yönde uzamış, kenarı eriyen ince örtü. Adanın üstü tepeden bakışta açık kalır.
  vec2 y = vec2(vQ.x * 0.55 + vQ.y * 0.22, vQ.y); float a = bulutAl(y), ip = texture2D(tDoku, y * vec2(0.055, 0.16) + vec2(uT * 0.004, 0.0)).b;
  float ada = gec(8.6, 5.2, length(vQ * vec2(0.94, 1.32))); float o = gec(0.50, 0.72, a * 0.72 + ip * 0.28 - 0.055 * ada); vec2 kn = abs(vQ) / vec2(8.2, 6.0);
  o *= gec(1.0, 0.60, max(kn.x, kn.y)) * uBulut * gec(0.2, 1.2, uYar - distance(vQ, uEv) - 2.0) * mix(1.0, 0.34, ada);
  if (o < 0.004) discard;
  float is_ = clamp(0.55 + (a - bulutAl(y + GUNES.xz * 0.5)) * 5.0, 0.0, 1.0);
  gl_FragColor = vec4(ton(mix(GOK_R * 0.9 + 0.10 * GUN_R.r + AY_R * 0.3 * uGece, GUN_R * vec3(1.05, 1.13, 1.45) + AY_R * 0.8 * uGece, is_)), o * mix(0.24, 0.15, ada));
}`;

// Işık haleleri, duman ve köz: kameraya dönük kareler. aTur: 0 hale, 1 duman, 2 köz, 3 seçim halkası (yere yatık).
export const PARCA_V = /* glsl */`
${ORTAK}
attribute vec3 aMerkez, aRenk; attribute vec4 aAyar; uniform vec4 uFener[3]; varying vec2 vQ; varying vec3 vR; varying float vT, vO, vF; // aAyar: tür, boy, evre, güç
void main() {
  vQ = position.xy; vR = aRenk; vT = aAyar.x; float k = yuksel(aMerkez.xz); vec3 m = vec3(aMerkez.x, aMerkez.y * k, aMerkez.z); float b = aAyar.y * (vT < 0.5 || vT > 2.5 ? mix(1.0, 0.55, uYakin) : 1.0); vO = aAyar.w * gec(0.8, 1.0, k); vF = aAyar.z;
  if (vT > 4.5) { vec4 f = aMerkez.x < 0.5 ? uFener[0] : aMerkez.x < 1.5 ? uFener[1] : uFener[2]; m = f.xyz; b *= mix(1.0, 0.62, uYakin); vO *= f.w * uGece * (0.92 + 0.08 * sin(uT * 5.1 + aMerkez.x * 3.0)); }
  else if (vT > 3.5) { float y = fract(aAyar.z + uT * 0.055); m += vec3(y * y * 0.30 + 0.012 * sin(y * 11.0 + aAyar.z * 30.0 + uT * 0.4), y * 0.40, -y * y * 0.10); b *= 0.35 + y * 1.5; vO *= gec(0.0, 0.12, y) * gec(1.0, 0.25, y); vF = y; }
  else if (vT < 0.5) { vO *= mix(1.0, 0.6, uYakin) * 0.90 + 0.06 * sin(uT * (1.3 + aAyar.z) + aAyar.z * 40.0); vO *= 0.30 + uGece * (0.62 + 0.55 * evde(aMerkez.xz)); }
  else if (vT < 1.5) { float y = fract(aAyar.z + uT * 0.045); m += vec3(y * y * 0.85 + 0.07 * sin(y * 9.0 + aAyar.z * 30.0), y * 1.55, -y * 0.20); b *= 0.22 + y * 1.05; vO *= gec(0.0, 0.10, y) * gec(1.0, 0.35, y); vF = y; }
  else if (vT < 2.5) { float y = fract(aAyar.z + uT * 0.14); m += vec3(y * 0.35 + 0.10 * sin(y * 14.0 + aAyar.z * 50.0), y * 0.75, 0.08 * cos(y * 11.0 + aAyar.z * 20.0)); vO *= gec(1.0, 0.3, y); }
  if (vT > 2.5 && vT < 3.5) { float g = 1.0 + 0.10 * sin(uT * 1.6); gl_Position = projectionMatrix * viewMatrix * vec4(m + vec3(position.x * b * g, 0.03, position.y * b * g), 1.0); }
  else { vec4 g = viewMatrix * vec4(m, 1.0); g.xy += position.xy * b; gl_Position = projectionMatrix * g; if (vT < 0.5 || vT > 4.5) gl_Position.z -= 0.004 * gl_Position.w; }
}`;
export const PARCA_F = /* glsl */`
${ORTAK}
varying vec2 vQ; varying vec3 vR; varying float vT, vO, vF;
void main() {
  float r = length(vQ); if (r > 1.0) discard;
  if (vT > 3.5 && vT < 4.5) { float g = texture2D(tDoku, vQ * 0.13 + vec2(vF * 0.2, vF * 0.4)).r, a = gec(1.0, 0.1, r + (g - 0.5) * 0.9) * vO * 0.42; gl_FragColor = vec4(ton(mix(GOK_R * 0.55 + AY_R * uGece * 0.5 + OCAK * uGece * 0.5 * gec(0.5, 0.0, vF), GUN_R * vec3(0.85, 1.0, 1.2), 0.55 * (1.0 - uGece) + 0.2)) * a, a); }
  else if (vT < 0.5 || vT > 4.5) { float a = pow(1.0 - r, 2.6) + 0.55 * gec(0.16, 0.0, r); gl_FragColor = vec4(vR * vec3(1.0, 0.86, 0.66) * a * vO * 0.8, 0.0); }
  else if (vT < 1.5) { float g = texture2D(tDoku, vQ * 0.16 + vec2(vF * 0.10, vF * 0.55)).r; float a = gec(1.0, 0.25, r + (g - 0.5) * 1.6) * vO * 0.40; vec3 c = mix(vec3(0.115, 0.095, 0.088), vec3(0.42, 0.33, 0.27) * (0.45 + 0.55 * GUN_R.r), clamp(-vQ.x * 0.5 - vQ.y * -0.4 + 0.35 + (g - 0.5), 0.0, 1.0)); c = mix(vec3(0.95, 0.36, 0.08), c, gec(0.0, 0.16, vF)); gl_FragColor = vec4(c * a, a); }
  else if (vT < 2.5) { float a = gec(1.0, 0.0, r); gl_FragColor = vec4(vec3(1.0, 0.45, 0.12) * a * a * vO * 1.6, 0.0); }
  else { float a = gec(0.10, 0.0, abs(r - 0.84)) + 0.16 * gec(0.9, 0.2, r); gl_FragColor = vec4(vR * a * vO * 0.55, 0.0); }
}`;

// Kervan izi: yolun üstünde akan kesik altın çizgi.
export const IZ_V = /* glsl */`
${ORTAK}
attribute float aBoy; varying float vB; varying vec2 vQ;
void main() { vB = aBoy; vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position.x, position.y * yuksel(position.xz) + 0.018, position.z, 1.0); gl_Position.z -= 0.006 * gl_Position.w; }`;
export const IZ_F = /* glsl */`
${ORTAK}
varying float vB; varying vec2 vQ;
void main() { float a = gec(0.30, 0.42, fract(vB * 6.0 - uT * 0.35)) * gec(1.0, 0.88, fract(vB * 6.0 - uT * 0.35)) * gec(0.5, 1.5, uYar - distance(vQ, uEv) - 1.0); gl_FragColor = vec4(vec3(0.95, 0.60, 0.20) * a * 0.62, 0.0); }`;

export const SANCAK_V = /* glsl */`
${ORTAK}
uniform vec3 uYer; uniform float uBoy; varying vec2 vU; varying float vI;
void main() {
  float k = gec(0.7, 1.0, yuksel(uYer.xz)); vU = uv; vec3 q = position; float s = q.x * 5.2 - uT * 2.6; float g = sin(s) * 0.085 + sin(s * 1.9 + q.y * 4.0) * 0.035; q.z += g * q.x; q.y -= q.x * q.x * 0.05; vI = cos(s) * q.x;
  // bez kameraya döner: arma hangi yönden bakılırsa bakılsın yuvarlak ve okunur kalır; direğin ucuna asılıdır
  vec3 sag = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), yuk = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.88)), one = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 tepe = vec3(uYer.x, uYer.y * yuksel(uYer.xz) + 0.655 * mix(1.75, 1.0, uYakin) * k, uYer.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(tepe + (sag * q.x + yuk * (q.y - 0.64) + one * q.z) * uBoy * k, 1.0);
}`;
export const SANCAK_F = /* glsl */`
${ORTAK}
uniform sampler2D tArma; uniform vec3 uRenk; varying vec2 vU; varying float vI;
void main() {
  vec2 q = vU; if (q.x > 0.80 + 0.20 * abs(q.y - 0.5) * 2.0) discard; vec2 a = (q - vec2(0.40, 0.5)) / vec2(0.246, 0.46) * 0.5 + 0.5;
  vec3 c = uRenk; float dk = texture2D(tDoku, q * 1.7).g; float ker = min(min(q.y, 1.0 - q.y), q.x * 1.2); c = mix(vec3(0.62, 0.40, 0.13), c, gec(0.055, 0.075, ker));
  if (a.x > 0.0 && a.x < 1.0 && a.y > 0.0 && a.y < 1.0) { vec3 ar = texture2D(tArma, a).rgb; float r = distance(a, vec2(0.5)); c = mix(c, ar * ar * vec3(1.75, 1.45, 1.05), gec(0.5, 0.46, r)); c = mix(c, vec3(0.70, 0.46, 0.15), gec(0.035, 0.0, abs(r - 0.48))); }
  gl_FragColor = vec4(ton(c * (0.82 + 0.35 * dk) * (GUN_R * (1.75 + vI * 0.9) + GOK_R * 0.6 + uGece * OCAK * (1.5 + vI * 0.6 - vU.y * -0.5))), 1.0);
}`;

export const SON_V = /* glsl */`varying vec2 vU; void main() { vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Son geçiş: kenar yumuşatma, maket derinliği (odak dışı bulanıklık), köşe kararması, hafif gren.
export const SON_F = /* glsl */`
precision highp float; uniform sampler2D tKare; uniform vec2 uPx; uniform float uT, uOdak, uBulanik, uAlt; varying vec2 vU;
float gec(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float lu(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 m = texture2D(tKare, vU).rgb; vec3 a = texture2D(tKare, vU + uPx * vec2(-1.0, -1.0)).rgb, b = texture2D(tKare, vU + uPx * vec2(1.0, -1.0)).rgb, d = texture2D(tKare, vU + uPx * vec2(-1.0, 1.0)).rgb, e = texture2D(tKare, vU + uPx).rgb;
  float la = lu(a), lb = lu(b), ld = lu(d), le = lu(e), lm = lu(m); float en = min(lm, min(min(la, lb), min(ld, le))), ek = max(lm, max(max(la, lb), max(ld, le)));
  vec3 c = m;
  if (ek - en > max(0.05, ek * 0.14)) { vec2 y = vec2(-((la + lb) - (ld + le)), (la + ld) - (lb + le)); float az = 1.0 / (min(abs(y.x), abs(y.y)) + max((la + lb + ld + le) * 0.03125, 0.0078)); y = clamp(y * az, -6.0, 6.0) * uPx;
    vec3 k1 = 0.5 * (texture2D(tKare, vU + y * -0.1667).rgb + texture2D(tKare, vU + y * 0.1667).rgb); vec3 k2 = k1 * 0.5 + 0.25 * (texture2D(tKare, vU - y * 0.5).rgb + texture2D(tKare, vU + y * 0.5).rgb); float l2 = lu(k2); c = (l2 < en || l2 > ek) ? k1 : k2; }
  else c = clamp(m + (m - 0.25 * (a + b + d + e)) * 0.35, 0.0, 1.0);
  float bl = gec(0.24, 0.62, abs(vU.y - uOdak)) * uBulanik;
  if (bl > 0.02) { vec3 t = c; float r = bl * 7.0;
    for (int i = 0; i < 10; i++) { float f = float(i); float an = f * 2.39996, rr = sqrt((f + 0.5) / 10.0) * r; t += texture2D(tKare, vU + vec2(cos(an), sin(an)) * rr * uPx).rgb; } c = t / 11.0; }
  vec2 q = vU - 0.5; c *= 1.0 - gec(0.30, 0.86, length(q * vec2(1.0, 0.92))) * 0.62;
  c = mix(c, vec3(0.055, 0.039, 0.024), gec(uAlt, 0.0, vU.y));
  c += (fract(sin(dot(gl_FragCoord.xy + fract(uT) * 60.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.016;
  gl_FragColor = vec4(c, 1.0);
}`;
