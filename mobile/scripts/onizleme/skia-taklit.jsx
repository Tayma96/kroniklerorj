// Önizleme için Skia taklidi: yalnız oyunun kullandığı parçalar 2B tuvale çizilir (yaprak, resim kaydı, saydamlık). Öbür şekiller yer tutucudur.
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
class Tuval { constructor() { this.is = []; } drawAtlas(img, src, dst, _boya, _kip, renk) { this.is.push([img, src.map((r, i) => [r.x, r.y, r.width, r.height, dst[i].scos, dst[i].ssin, dst[i].tx, dst[i].ty, renk ? renk[i][3] : 1])]); } }
const dik = (x, y, width, height) => ({ x, y, width, height, setXYWH(a, b, c, d) { this.x = a; this.y = b; this.width = c; this.height = d; } });
export const Skia = {
  XYWHRect: dik, Paint: () => ({}), RSXform: (scos, ssin, tx, ty) => ({ scos, ssin, tx, ty, set(a, b, c, d) { this.scos = a; this.ssin = b; this.tx = c; this.ty = d; } }),
  Color: (c) => { const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(c); return m ? new Float32Array([m[1] / 255, m[2] / 255, m[3] / 255, +m[4]]) : new Float32Array([1, 1, 1, 1]); },
  PictureRecorder: () => { const t = new Tuval(); return { beginRecording: () => t, finishRecordingAsPicture: () => t.is }; },
};
export const ImageFormat = {}, TileMode = {}, FontStyle = {}, BlendMode = { Modulate: 13 };
export function useImage(kaynak) {
  const [img, set] = useState(null), url = typeof kaynak === "string" ? kaynak : kaynak?.default || kaynak?.uri;
  useEffect(() => { const i = new window.Image(); i.onload = () => set(i); i.src = url; }, [url]);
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
      for (const r of resimler) for (const [img, p] of r.value || []) for (const k of p) { g.setTransform(k[4] * o, k[5] * o, -k[5] * o, k[4] * o, k[6] * o, k[7] * o); g.globalAlpha = k[8]; g.drawImage(img, k[0], k[1], k[2], k[3], 0, 0, k[2], k[3]); }
    };
    ciz(); const birak = resimler.map((r) => r.__dinle?.(ciz)); return () => birak.forEach((b) => b && b());
  });
  if (!resimler.length) return <View style={style} />;
  return <canvas ref={ref} style={{ position: "absolute", left: style.left || 0, top: style.top || 0, width: style.width, height: style.height, pointerEvents: "none" }} />;
}
