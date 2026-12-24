// Mum sahnesi: mum-ciz.ts'nin karesini tek Skia tuvaline basar. Saat dışarıdan gelir; saat durursa resim de durur.
import { useCallback, useMemo } from "react";
import { Image, View } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import type { SharedValue } from "react-native-reanimated";
import { portreImage } from "../../assets";
import { npcPortreFrame } from "../../npc-portre";
import { Portre } from "../../ui";
import { CanliTuval } from "../../canli/tuval";
import { kulKaresi, mumKaresi, mumKaynagi, type Duzen, type Kaynak, type Resimler, type Sahne, type Yuz } from "./mum-ciz";

const ESKI = require("../../../assets/toren/eski.webp"), YENI = require("../../../assets/toren/yeni.webp"), DOLGU = require("../../../assets/toren/dolgu.webp");
export interface Kisi { ad: string; yas: number; cins: "erkek" | "kadın"; seed?: string }

/** Portrenin Skia karşılığı: atlaslı yaşlarda yalnız o kişinin hücresi, ortadan kare kesilir. */
export function useYuz(k?: Kisi | null): Yuz | null {
  const kare = k ? npcPortreFrame(k.yas, k.cins, k.seed) : null;
  const im = useImage(k ? ((kare?.source ?? portreImage(k.yas, k.cins)) as number) : null);
  const sut = kare?.columns ?? 1, sat = kare?.rows ?? 1, s = kare?.column ?? 0, r = kare?.row ?? 0;
  return useMemo(() => {
    if (!im) return null;
    const w = im.width() / sut, h = im.height() / sat, boy = Math.min(w, h);
    return { resim: im, sx: s * w + (w - boy) / 2, sy: r * h + (h - boy) / 2, boy };
  }, [im, sut, sat, s, r]);
}

/** Kişinin yüzü verilen dikdörtgeni doldurur (büyük vâris kartı). */
export function YuzResmi({ kisi, en, boy }: { kisi: Kisi; en: number; boy: number }) {
  const f = npcPortreFrame(kisi.yas, kisi.cins, kisi.seed), atlas = !!f && f.columns > 1, k = Math.max(en, boy);
  return <View style={{ width: en, height: boy, overflow: "hidden" }}><Image accessible={false} source={f?.source ?? portreImage(kisi.yas, kisi.cins)} resizeMode={atlas ? "stretch" : "cover"}
    style={atlas ? { position: "absolute", width: k * f.columns, height: k * f.rows, left: (en - k) / 2 - k * f.column, top: (boy - k) / 2 - k * f.row } : { width: en, height: boy }} /></View>;
}

/** Resimler çözülünce `hazir` olur; gölgelendirici derlenemeyen aygıtta `yok` döner. */
export function useMumResimleri(olen?: Kisi | null, varis?: Kisi | null) {
  const kaynak = mumKaynagi(), eski = useImage(ESKI), yeni = useImage(YENI), dolgu = useImage(DOLGU), o = useYuz(olen), v = useYuz(varis);
  const im = useMemo(() => (eski && yeni && dolgu ? { eski, yeni, dolgu, olen: o, varis: v } : null), [eski, yeni, dolgu, o, v]);
  return { kaynak, im, yok: !kaynak, hazir: !kaynak || (!!im && (!olen || !!o) && (!varis || !!v)) };
}

export function MumSahnesi({ d, ms, sahne, resimler, adEn = 0, yedek }: { d: Duzen; ms: SharedValue<number>; sahne: Sahne; resimler: ReturnType<typeof useMumResimleri>; adEn?: number; yedek?: Kisi | null }) {
  const { kaynak, im } = resimler;
  if (kaynak) return im ? <Cizim k={kaynak} im={im} d={d} ms={ms} sahne={sahne} adEn={adEn} /> : null;
  return yedek && d.pr ? <View pointerEvents="none" style={{ position: "absolute", left: d.px - d.pr * 0.8, top: d.py - d.pr * 0.8 }}><Portre age={yedek.yas} gender={yedek.cins} seed={yedek.seed} size={d.pr * 1.6} /></View> : null;
}
function Cizim({ k, im, d, ms, sahne, adEn }: { k: Kaynak; im: Resimler; d: Duzen; ms: SharedValue<number>; sahne: Sahne; adEn: number }) {
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; mumKaresi(c, k, im, d, t, sahne); if (adEn > 0) kulKaresi(c, d, adEn, t); }, [k, im, d, sahne, adEn]);
  return <CanliTuval w={d.W} h={d.H} ms={ms} ciz={ciz} />;
}
