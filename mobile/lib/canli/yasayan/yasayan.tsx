// Yaşayan karar sahnesini ekrana basar: Tek Sahne'nin görüntü kutusunu doldurur, dokunuş almaz. Kare hesabı kapi-ciz.ts ve kese-ciz.ts'tedir.
// Saat: açılış ve sonuç her karede, sakin bekleyiş ~30 kare/sn; ekran arkadayken durur. Resimler hazır olmadan sahne başlamaz (onHazir), biri açılmazsa eski durağan sahne kalır.
import { useCallback, useEffect } from "react";
import { useIsFocused } from "expo-router";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import { cancelAnimation, Easing, useFrameCallback, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { CanliTuval } from "../tuval";
import { elKaynagi } from "./el-ciz";
import { kapiDuzeni, kapiKaresi, KV, type KapiEylem } from "./kapi-ciz";
import { keseDuzeni, keseKaresi, KSV, type KeseEylem } from "./kese-ciz";
import { kisiKaynagi } from "./kisi-ciz";
import type { CanliSahne, Eylem } from "./sozluk";

export type SahneHareketi = { eylem: Eylem; v: SharedValue<number> } | null;
/** Temasın ağırlığı: o anda kare bu kadar (ms) tutulur. */
const TUTUS = 66;
export const eylemSuresi = (e: Eylem) => { const z = e in KV ? KV[e as KapiEylem] : KSV[e as KeseEylem]; return { soz: z.soz + TUTUS, son: z.son + TUTUS, temas: z.temas }; };
/** Gölgelendirici derlenmeyen aygıtta false: kart eski sahnesiyle açılır. */
export const yasayanVar = () => !!kisiKaynagi() && !!elKaynagi();

function useSahneSaati(basla: boolean, v: SharedValue<number>) {
  const odak = useIsFocused(), ms = useSharedValue(0), birik = useSharedValue(0), son = useSharedValue(0);
  const kare = useFrameCallback((f) => { birik.value += Math.min(50, f.timeSincePreviousFrame ?? 16); if (birik.value < 2300 || v.value !== son.value || birik.value - ms.value >= 31) { ms.value = birik.value; son.value = v.value; } }, false);
  const calis = basla && odak; useEffect(() => { kare.setActive(calis); return () => kare.setActive(false); }, [calis, kare]);
  return ms;
}
type Ortak = { w: number; h: number; hava: number; eylem: Eylem | null; v: SharedValue<number>; onHazir: () => void };
const tut = (v: number, T: number) => { "worklet"; return v < T ? v : v < T + TUTUS ? T : v - TUTUS; };

function Kapi({ s, w, h, hava, eylem, v, onHazir }: Ortak & { s: Extract<CanliSahne, { yer: "kapi" }> }) {
  const kk = kisiKaynagi()!.kisi, ke = elKaynagi()!.yen, { yuz, iz } = s, d = kapiDuzeni(w, h, yuz), e = eylem as KapiEylem | null, T = e ? KV[e].temas : 0;
  const duvar = useImage(require("../../../assets/canli/yasayan/kapi-duvar.webp")), kanat = useImage(require("../../../assets/canli/yasayan/kapi-kanat.webp")), dis = useImage(require("../../../assets/canli/yasayan/kapi-dis.webp")), el = useImage(require("../../../assets/canli/yasayan/el.webp")), maske = useImage(require("../../../assets/canli/yasayan/kisi-maske.webp")), foto = useImage(yuz.kaynak);
  const hazir = !!(duvar && kanat && dis && el && maske && foto), ms = useSahneSaati(hazir, v);
  useEffect(() => { if (hazir) onHazir(); }, [hazir]);
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; if (duvar && kanat && dis && el && maske && foto) kapiKaresi(c, kk, ke, { duvar, kanat, dis, el, maske, foto }, yuz, d, t, tut(v.value, T), e, hava, iz); }, [hazir, w, h, e, hava, iz, yuz.kaynak, yuz.sx, yuz.sy]);
  return hazir ? <CanliTuval w={w} h={h} ms={ms} ciz={ciz} kat={2} /> : null;
}
function Kese({ s, w, h, eylem, v, onHazir }: Ortak & { s: Extract<CanliSahne, { yer: "kese" }> }) {
  const ke = elKaynagi()!.yen, d = keseDuzeni(w, h), e = eylem as KeseEylem | null, T = e ? KSV[e].temas : 0, dusen = s.dusen;
  const zemin = useImage(require("../../../assets/canli/yasayan/kese-zemin.webp")), kese = useImage(require("../../../assets/canli/yasayan/kese.webp")), el = useImage(require("../../../assets/canli/yasayan/el.webp"));
  const hazir = !!(zemin && kese && el), ms = useSahneSaati(hazir, v);
  useEffect(() => { if (hazir) onHazir(); }, [hazir]);
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; if (zemin && kese && el) keseKaresi(c, ke, { zemin, kese, el }, d, t, tut(v.value, T), e, dusen); }, [hazir, w, h, e, dusen]);
  return hazir ? <CanliTuval w={w} h={h} ms={ms} ciz={ciz} kat={2} /> : null;
}
export function YasayanKarar({ s, ...o }: Ortak & { s: CanliSahne }) { return s.yer === "kapi" ? <Kapi s={s} {...o} /> : <Kese s={s} {...o} />; }

/** Sonucun saati: `oynat` baştan yürütür, `hizlan` kalanını üçte bir sürede bitirir (ikinci dokunuş). */
export function useSonucSaati() {
  const v = useSharedValue(0);
  const oynat = useCallback((e: Eylem) => { const { son } = eylemSuresi(e); cancelAnimation(v); v.value = 0; v.value = withTiming(son, { duration: son, easing: Easing.linear }); }, []);
  const hizlan = useCallback((e: Eylem) => { const { son } = eylemSuresi(e), kalan = Math.max(0, son - v.value); v.value = withTiming(son, { duration: Math.min(620, kalan / 3), easing: Easing.linear }); }, []);
  return { v, oynat, hizlan };
}
