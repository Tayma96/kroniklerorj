// Dokunuşla ilerleyen anların saf makineleri (canli-check.cjs sahte saatle sınar). Çizim ve ses çağırandadır; kayda hiç dokunmaz.
export interface Saat { simdi: () => number; kur: (f: () => void, ms: number) => unknown; iptal: (x: unknown) => void }
export const saat: Saat = { simdi: Date.now, kur: setTimeout, iptal: (x) => clearTimeout(x as ReturnType<typeof setTimeout>) };

/** Kuşak: dışa çekildikçe 0→1; bırakılınca kaldığı yerde durur; tek dokunuş ya da `bos` ms bekleyiş kendi çeker. `bagla` bir kez, sonrasında dokunuş `bitir`. */
export function cekis(s: Saat, w: number, bos: number, o: { basla: () => void; q: (n: number) => void; kademe: () => void; dur: () => void; kendi: (ms: number) => void; bagla: () => void; bitir: () => void }) {
  let q = 0, bas = 0, x0 = 0, y0 = 0, yon = 0, oynadi = false, ceken = false, bagli = false, an = 0, adim = 0, basili = false; const z = new Set<unknown>(); let b: unknown = null;
  const kur = (f: () => void, ms: number) => { const x = s.kur(() => { z.delete(x); f(); }, ms); z.add(x); return x; };
  const bekle = () => { if (b) s.iptal(b); b = bagli || ceken ? null : kur(() => tek(1300), bos); };
  const bagla = () => { if (bagli) return; bagli = true; q = 1; an = s.simdi(); if (b) s.iptal(b); o.bagla(); };
  const tek = (ms: number) => { if (bagli || ceken) return; ceken = true; if (b) s.iptal(b); o.kendi(ms); kur(bagla, ms); };
  return {
    ac: bekle, tek,
    bas: (x: number, y: number) => { basili = true; x0 = x; y0 = y; bas = q; yon = 0; oynadi = false; bekle(); },
    surukle: (x: number, y: number) => {
      if (!basili || bagli || ceken) return; const dx = x - x0, dy = y - y0;
      if (!oynadi) { if (Math.abs(dx) + Math.abs(dy) < 9) return; oynadi = true; yon = Math.abs(dx) > 4 ? Math.sign(dx) : x0 < w / 2 ? -1 : 1; o.basla(); }
      const yol = Math.max(64, Math.min(w * 0.42, (yon > 0 ? w - x0 : x0) - 14)); // parmağın önünde kalan yer düğüme yeter
      q = Math.min(1, Math.max(0, bas + (1 - bas) * (dx * yon + Math.max(0, dy) * 0.4) / yol)); o.q(q);
      const a = Math.floor(q * 6); if (a !== adim) { adim = a; o.kademe(); }
      if (q >= 0.94) bagla();
    },
    birak: () => { if (!basili) return; basili = false; if (bagli) { if (s.simdi() - an > 1100) o.bitir(); } else if (oynadi) { o.dur(); bekle(); } else tek(1100); },
    kapat: () => { z.forEach((x) => s.iptal(x)); z.clear(); bagli = true; },
  };
}
/** Üç vuruş: her dokunuş aleti bir kez indirir; alet inerken gelen dokunuş bir kez sıraya girer; `bos` ms dokunulmazsa kendi vurur. Üçüncüden sonra `son` bir kez, ardından dokunuş `bitir`. */
export function vuruslar(s: Saat, sure: { dus: number; tur: number; son: number; bos: number; erken: number }, o: { indir: (n: number) => void; vur: (n: number) => void; son: () => void; bitir: () => void }) {
  let n = 0, inen = false, sira = false, bitti = false, an = 0, kapali = false; const z = new Set<unknown>(); let b: unknown = null;
  const kur = (f: () => void, ms: number) => { const x = s.kur(() => { z.delete(x); if (!kapali) f(); }, ms); z.add(x); return x; };
  const bekle = () => { if (b) s.iptal(b); b = kur(indir, sure.bos); };
  const indir = () => {
    if (inen || n >= 3) return; inen = true; if (b) s.iptal(b); b = null; const k = ++n; o.indir(k);
    kur(() => { o.vur(k); if (k === 3) kur(() => { bitti = true; an = s.simdi(); o.son(); }, sure.son); }, sure.dus);
    if (k < 3) kur(() => { inen = false; if (sira) { sira = false; indir(); } else bekle(); }, sure.tur);
  };
  return { ac: bekle, dokun: () => { if (kapali) return; if (bitti) { if (s.simdi() - an > sure.erken) o.bitir(); } else if (n >= 3) return; else if (inen) sira = true; else indir(); }, kapat: () => { kapali = true; z.forEach((x) => s.iptal(x)); z.clear(); } };
}
/** Beşik: ilk dokunuş (ya da `bos` ms bekleyiş) eli uzatır, bir kez; el tutulmadan (`erken` ms) gelen dokunuş anı kapatmaz. */
export function uzanis(s: Saat, bos: number, erken: number, o: { uzan: () => void; bitir: () => void }) {
  let uzandi = false, an = 0, b: unknown = null;
  const uzan = () => { if (uzandi) return; uzandi = true; an = s.simdi(); if (b) s.iptal(b); o.uzan(); };
  return { ac: () => { if (!b) b = s.kur(uzan, bos); }, dokun: () => { if (!uzandi) uzan(); else if (s.simdi() - an > erken) o.bitir(); }, kapat: () => { if (b) s.iptal(b); uzandi = true; an = Infinity; } };
}
/** Basamak: her dokunuş ya da yukarı doğru `yol` px sürükleyiş bir basamak ilerletir (en sık `ara` ms); `bos` ms beklenirse kendi yürür. Son basamaktan `erken` ms sonra dokunuş `bitir`. */
export function basamak(s: Saat, n: number, yol: number, ara: number, bos: number, erken: number, o: { adim: (i: number) => void; bitir: () => void }) {
  let i = 0, an = -Infinity, y0 = 0, yurudu = false, basili = false, kapali = false, b: unknown = null;
  const bekle = () => { if (b) s.iptal(b); b = i < n && !kapali ? s.kur(ilerle, bos) : null; };
  const ilerle = () => { if (kapali || i >= n || s.simdi() - an < ara) return false; an = s.simdi(); o.adim(i++); bekle(); return true; };
  return {
    ac: bekle,
    bas: (y: number) => { basili = true; y0 = y; yurudu = false; },
    surukle: (y: number) => { if (!basili || y0 - y < yol) return; if (ilerle()) { y0 = y; yurudu = true; } },
    birak: () => { if (!basili) return; basili = false; if (i >= n) { if (!yurudu && !kapali && s.simdi() - an > erken) o.bitir(); } else if (!yurudu) ilerle(); },
    kapat: () => { kapali = true; if (b) s.iptal(b); },
  };
}
