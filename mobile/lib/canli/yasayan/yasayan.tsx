// Yaşayan karar sahnesini ekrana basar: Tek Sahne'nin görüntü kutusunu doldurur, dokunuş almaz. Kare hesabı kapi-ciz.ts ve kese-ciz.ts'tedir.
// Saat: açılış ve sonuç her karede, sakin bekleyiş ~30 kare/sn; ekran arkadayken durur. Resimler hazır olmadan sahne başlamaz (onHazir), biri açılmazsa eski durağan sahne kalır.
import { useCallback, useEffect, useRef } from "react";
import { useIsFocused } from "expo-router";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import { cancelAnimation, Easing, useFrameCallback, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { insanSesi } from "../../ses-insan";
import { playEffect } from "../../sound";
import { CanliTuval } from "../tuval";
import { EL_RESIM, elKaynagi, elYer, KARSI_RESIM } from "./el-ciz";
import { K, kapiDuzeni, kapiKaresi, KV, type KapiEylem } from "./kapi-ciz";
import { KS, keseDuzeni, keseKaresi, KSV, type KeseEylem } from "./kese-ciz";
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
/** Sahnenin sesleri kareyle aynı saatten çalar. Hızlanınca bekleyenlerden yalnız sonuncusu (temas ya da kapanış) hemen duyulur. Eksik kayıtların listesi: SES.md. */
type SesAni = [ms: number, cal: () => void];
function acilisSesleri(s: CanliSahne): SesAni[] {
  if (s.yer === "kese") return s.dusen ? [[KS.yer, () => playEffect("akce_kese")]] : [];
  const vur = () => playEffect("tas_koy"); return [[K.vur1, vur], [K.vur2, vur], [K.ac, () => playEffect("kapi")], ...(s.yabanci ? [[1000, () => insanSesi("rica", s.kisi)] as SesAni] : [])];
}
function sonucSesleri(s: CanliSahne, e: Eylem): SesAni[] {
  if (s.yer === "kese") { const z = KSV[e as KeseEylem]; return [[z.kavra, () => playEffect("akce_tek")], [z.temas, () => playEffect("akce_kese")]]; }
  const z = KV[e as KapiEylem], ses = (a: "gulus" | "icceki", ms: number): SesAni => [ms, () => insanSesi(a, s.kisi)];
  return e === "ver" || e === "al" ? [[z.temas, () => playEffect("akce_kese")], ses("gulus", 1250)] : e === "reddet" ? [ses("icceki", 420), [900, () => playEffect("kapi")]] : e === "buyur" ? [ses("gulus", 380), [1700, () => playEffect("kapi")]] : [ses("gulus", 380)];
}
function useSesler(basla: boolean, s: CanliSahne, eylem: Eylem | null, hizli: boolean) {
  const bek = useRef<{ z: ReturnType<typeof setTimeout>; cal: () => void }[]>([]);
  const kur = (l: SesAni[]) => { for (const [ms, cal] of l) { const x = { cal, z: setTimeout(() => { bek.current = bek.current.filter((y) => y !== x); cal(); }, ms) }; bek.current.push(x); } };
  const sus = () => { bek.current.forEach((x) => clearTimeout(x.z)); bek.current = []; };
  useEffect(() => { if (basla) kur(acilisSesleri(s)); return sus; }, [basla]);
  useEffect(() => { if (basla && eylem) { sus(); kur(sonucSesleri(s, eylem)); } }, [eylem]);
  useEffect(() => { const son = bek.current[bek.current.length - 1]; if (hizli && son) { sus(); son.cal(); } }, [hizli]);
}
type Ortak = { w: number; h: number; hava: number; eylem: Eylem | null; hizli: boolean; v: SharedValue<number>; onHazir: () => void };
const tut = (v: number, T: number) => { "worklet"; return v < T ? v : v < T + TUTUS ? T : v - TUTUS; };

function Kapi({ s, w, h, hava, eylem, hizli, v, onHazir }: Ortak & { s: Extract<CanliSahne, { yer: "kapi" }> }) {
  const kk = kisiKaynagi()!.kisi, ke = elKaynagi()!.yen, { yuz, iz, ben } = s, ey = elYer(ben), ky = elYer("karsi"), d = kapiDuzeni(w, h, yuz), e = eylem as KapiEylem | null, T = e ? KV[e].temas : 0;
  const duvar = useImage(require("../../../assets/canli/yasayan/kapi-duvar.webp")), kanat = useImage(require("../../../assets/canli/yasayan/kapi-kanat.webp")), dis = useImage(require("../../../assets/canli/yasayan/kapi-dis.webp")), el = useImage(EL_RESIM[ben]), karsi = useImage(KARSI_RESIM), maske = useImage(require("../../../assets/canli/yasayan/kisi-maske.webp")), foto = useImage(yuz.kaynak);
  const hazir = !!(duvar && kanat && dis && el && karsi && maske && foto), ms = useSahneSaati(hazir, v); useSesler(hazir, s, eylem, hizli);
  useEffect(() => { if (hazir) onHazir(); }, [hazir]);
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; if (duvar && kanat && dis && el && karsi && maske && foto) kapiKaresi(c, kk, ke, { duvar, kanat, dis, el, elYer: ey, karsi, karsiYer: ky, maske, foto }, yuz, d, t, tut(v.value, T), e, hava, iz); }, [hazir, w, h, e, hava, iz, ben, yuz.kaynak, yuz.sx, yuz.sy]);
  return hazir ? <CanliTuval w={w} h={h} ms={ms} ciz={ciz} kat={2} /> : null;
}
function Kese({ s, w, h, eylem, hizli, v, onHazir }: Ortak & { s: Extract<CanliSahne, { yer: "kese" }> }) {
  const ke = elKaynagi()!.yen, d = keseDuzeni(w, h), e = eylem as KeseEylem | null, T = e ? KSV[e].temas : 0, { dusen, bakan, ben } = s, ey = elYer(ben), ky = elYer("karsi");
  const zemin = useImage(require("../../../assets/canli/yasayan/kese-zemin.webp")), el = useImage(EL_RESIM[ben]), karsi = useImage(KARSI_RESIM);
  const hazir = !!(zemin && karsi && el), ms = useSahneSaati(hazir, v); useSesler(hazir, s, eylem, hizli);
  useEffect(() => { if (hazir) onHazir(); }, [hazir]);
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; if (zemin && karsi && el) keseKaresi(c, ke, { zemin, el, elYer: ey, karsi, karsiYer: ky }, d, t, tut(v.value, T), e, dusen, bakan); }, [hazir, w, h, e, dusen, bakan, ben]);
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
