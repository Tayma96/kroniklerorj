// Üç boyutlu sahnelerin küçük araçları (bağımlılıksız).
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function coz64(s: string): Uint8Array {
  const t = new Uint8Array(128); for (let i = 0; i < 64; i++) t[ABC.charCodeAt(i)] = i;
  let n = s.length; while (n && s[n - 1] === "=") n--; const o = new Uint8Array((n * 3) >> 2); let p = 0;
  for (let i = 0; i < n; i += 4) { const v = (t[s.charCodeAt(i)] << 18) | (t[s.charCodeAt(i + 1)] << 12) | (i + 2 < n ? t[s.charCodeAt(i + 2)] << 6 : 0) | (i + 3 < n ? t[s.charCodeAt(i + 3)] : 0); o[p++] = v >> 16; if (p < o.length) o[p++] = (v >> 8) & 255; if (p < o.length) o[p++] = v & 255; }
  return o;
}
/** Metinden tohumlu, kararlı rastgele sayı üretici. */
export function tohum(ad: string): () => number {
  let h = 2166136261; for (let i = 0; i < ad.length; i++) h = Math.imul(h ^ ad.charCodeAt(i), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
