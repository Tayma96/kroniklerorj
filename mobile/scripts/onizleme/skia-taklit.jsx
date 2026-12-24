// Önizleme için Skia taklidi: yalnız oyunun kullandığı parçalar 2B tuvale çizilir (yaprak, resim kaydı, saydamlık). Öbür şekiller yer tutucudur.
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
class Tuval { constructor() { this.is = []; this.m = [1, 1, 0, 0]; this.yigin = []; }
  save() { this.yigin.push([...this.m]); } restore() { this.m = this.yigin.pop(); } clipRect() {} translate(x, y) { this.m[2] += x * this.m[0]; this.m[3] += y * this.m[1]; } scale(x, y) { this.m[0] *= x; this.m[1] *= y; } drawAtlas(img, src, dst, _boya, _kip, renk) { this.is.push([img, src.map((r, i) => [r.x, r.y, r.width, r.height, dst[i].scos, dst[i].ssin, dst[i].tx, dst[i].ty, renk ? renk[i][3] : 1])]); }
  drawImageRectOptions(img, a, b) { const m = [...this.m]; this.is.push([null, (g, o) => { g.setTransform(o * m[0], 0, 0, o * m[1], o * m[2], o * m[3]); g.globalAlpha = 1; g.drawImage(img, a.x, a.y, a.width, a.height, b.x, b.y, b.width, b.height); }]); }
  drawRect(r, boya) { const c = boya.renk; this.is.push([null, (g, o) => { g.setTransform(o, 0, 0, o, 0, 0); g.globalAlpha = 1; g.fillStyle = `rgba(${c[0] * 255},${c[1] * 255},${c[2] * 255},${c[3]})`; g.fillRect(r.x, r.y, r.width, r.height); }]); } }
const dik = (x, y, width, height) => ({ x, y, width, height, setXYWH(a, b, c, d) { this.x = a; this.y = b; this.width = c; this.height = d; } });
export const Skia = {
  XYWHRect: dik, Paint: () => ({ renk: [1, 1, 1, 1], setColor(c) { this.renk = c; } }), RSXform: (scos, ssin, tx, ty) => ({ scos, ssin, tx, ty, set(a, b, c, d) { this.scos = a; this.ssin = b; this.tx = c; this.ty = d; } }),
  Color: (c) => { const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(c); return m ? new Float32Array([m[1] / 255, m[2] / 255, m[3] / 255, +m[4]]) : new Float32Array([1, 1, 1, 1]); },
  PictureRecorder: () => { const t = new Tuval(); return { beginRecording: () => t, finishRecordingAsPicture: () => t.is }; },
};
export const ImageFormat = {}, TileMode = {}, FontStyle = {}, BlendMode = { Modulate: 13 }, FilterMode = { Linear: 1 }, MipmapMode = { None: 0 }, ClipOp = { Intersect: 1 };
export function useImage(kaynak) {
  const [img, set] = useState(null), url = typeof kaynak === "string" ? kaynak : kaynak?.default || kaynak?.uri;
  useEffect(() => { const i = new window.Image(); i.onload = () => { const w = i.naturalWidth, h = i.naturalHeight; Object.defineProperty(i, "width", { value: () => w }); Object.defineProperty(i, "height", { value: () => h }); set(i); }; i.src = url; }, [url]);
  return img;
}
const bos = () => null;
export const Group = bos, Circle = bos, Blur = bos, Rect = bos, Path = bos, Fill = bos;
export function Picture() { return null; }
export function Canvas({ style, children }) {
  const ref = useRef(null), resimler = React.Children.toArray(children).filter((c) => c.type === Picture).map((c) => c.props.picture);
  useEffect(() => {
    if (!resimler.length) return;
    const ciz = () => {
      const c = ref.current; if (!c) return; const w = style.width, h = style.height, o = window.devicePixelRatio || 1; if (c.width !== Math.round(w * o)) { c.width = Math.round(w * o); c.height = Math.round(h * o); }
      const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      for (const r of resimler) for (const [img, p] of r.value || []) if (!img) p(g, o); else for (const k of p) { g.setTransform(k[4] * o, k[5] * o, -k[5] * o, k[4] * o, k[6] * o, k[7] * o); g.globalAlpha = k[8]; g.drawImage(img, k[0], k[1], k[2], k[3], 0, 0, k[2], k[3]); }
    };
    ciz(); const birak = resimler.map((r) => r.__dinle?.(ciz)); return () => birak.forEach((b) => b && b());
  });
  if (!resimler.length) return <View style={style} />;
  return <canvas ref={ref} style={{ position: "absolute", left: style.left || 0, top: style.top || 0, width: style.width, height: style.height, pointerEvents: "none" }} />;
}
