// Ustalık anı: üç vuruş. Peştamal sınavında her vuruş bir aşamanın (ustalık, ahlak, sohbet) çoktan atılmış sonucunu açar; geçilirse peştamal kuşanılır.
// Şaheserde aynı üç vuruşla eser biter, adı altınla yazılır. Kayıt andan ÖNCE yazılmıştır; burası yalnız gösteri. Dokunulmazsa el kendiliğinden vurur.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnlatimYuvasi, useAltyazi, useAnlatimBeklet } from "../anlar";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import type { EfektId } from "../ses-katalog";
import { playEffect, playFanfare } from "../sound";
import { C, F } from "../theme";
import { saat as gercek, vuruslar } from "./cekis";
import { CanliTuval, KaraPerde, useAnKapisi, useDonguSaati } from "./tuval";
import { U, ustalikDuzeni, ustalikKaresi, vurIzi, type UstalikResim, type ZanaatTuru } from "./ustalik-ciz";
import { AltinYazi } from "./yazi";

const RESIM: Record<ZanaatTuru, { zemin: number[]; alet: number[]; kor?: number[] }> = {
  cekic: {
    kor: [require("../../assets/canli/ustalik/cekic-e0.webp"), require("../../assets/canli/ustalik/cekic-e1.webp"), require("../../assets/canli/ustalik/cekic-e2.webp"), require("../../assets/canli/ustalik/cekic-e3.webp")],
    zemin: [require("../../assets/canli/ustalik/cekic-k0.webp"), require("../../assets/canli/ustalik/cekic-k1.webp"), require("../../assets/canli/ustalik/cekic-k2.webp"), require("../../assets/canli/ustalik/cekic-k3.webp")],
    alet: [require("../../assets/canli/ustalik/cekic-v0.webp"), require("../../assets/canli/ustalik/cekic-v1.webp"), require("../../assets/canli/ustalik/cekic-v2.webp"), require("../../assets/canli/ustalik/cekic-v3.webp"), require("../../assets/canli/ustalik/cekic-v4.webp"),
      require("../../assets/canli/ustalik/cekic-v5.webp"), require("../../assets/canli/ustalik/cekic-v6.webp"), require("../../assets/canli/ustalik/cekic-v7.webp"), require("../../assets/canli/ustalik/cekic-v8.webp"), require("../../assets/canli/ustalik/cekic-v9.webp")],
  },
  tokmak: {
    zemin: [require("../../assets/canli/ustalik/tokmak-s0.webp"), require("../../assets/canli/ustalik/tokmak-s1.webp"), require("../../assets/canli/ustalik/tokmak-s2.webp"), require("../../assets/canli/ustalik/tokmak-s3.webp")],
    alet: [require("../../assets/canli/ustalik/tokmak-v0.webp"), require("../../assets/canli/ustalik/tokmak-v1.webp"), require("../../assets/canli/ustalik/tokmak-v2.webp"), require("../../assets/canli/ustalik/tokmak-v3.webp"), require("../../assets/canli/ustalik/tokmak-v4.webp"),
      require("../../assets/canli/ustalik/tokmak-v5.webp"), require("../../assets/canli/ustalik/tokmak-v6.webp"), require("../../assets/canli/ustalik/tokmak-v7.webp"), require("../../assets/canli/ustalik/tokmak-v8.webp"), require("../../assets/canli/ustalik/tokmak-v9.webp")],
  },
  kirkit: {
    zemin: [require("../../assets/canli/ustalik/kirkit-s0.webp"), require("../../assets/canli/ustalik/kirkit-s1.webp"), require("../../assets/canli/ustalik/kirkit-s2.webp"), require("../../assets/canli/ustalik/kirkit-s3.webp")],
    alet: [require("../../assets/canli/ustalik/kirkit-v0.webp"), require("../../assets/canli/ustalik/kirkit-v1.webp"), require("../../assets/canli/ustalik/kirkit-v2.webp"), require("../../assets/canli/ustalik/kirkit-v3.webp"), require("../../assets/canli/ustalik/kirkit-v4.webp"),
      require("../../assets/canli/ustalik/kirkit-v5.webp"), require("../../assets/canli/ustalik/kirkit-v6.webp"), require("../../assets/canli/ustalik/kirkit-v7.webp"), require("../../assets/canli/ustalik/kirkit-v8.webp"), require("../../assets/canli/ustalik/kirkit-v9.webp")],
  },
  davul: {
    zemin: [require("../../assets/canli/ustalik/davul-s0.webp"), require("../../assets/canli/ustalik/davul-s0.webp"), require("../../assets/canli/ustalik/davul-s0.webp"), require("../../assets/canli/ustalik/davul-s0.webp")],
    alet: [require("../../assets/canli/ustalik/davul-v0.webp"), require("../../assets/canli/ustalik/davul-v1.webp"), require("../../assets/canli/ustalik/davul-v2.webp"), require("../../assets/canli/ustalik/davul-v3.webp"), require("../../assets/canli/ustalik/davul-v4.webp"),
      require("../../assets/canli/ustalik/davul-v5.webp"), require("../../assets/canli/ustalik/davul-v6.webp"), require("../../assets/canli/ustalik/davul-v7.webp"), require("../../assets/canli/ustalik/davul-v8.webp"), require("../../assets/canli/ustalik/davul-v9.webp")],
  },
};
const PEST = [
  require("../../assets/canli/ustalik/p00.webp"), require("../../assets/canli/ustalik/p01.webp"), require("../../assets/canli/ustalik/p02.webp"), require("../../assets/canli/ustalik/p03.webp"), require("../../assets/canli/ustalik/p04.webp"), require("../../assets/canli/ustalik/p05.webp"), require("../../assets/canli/ustalik/p06.webp"),
  require("../../assets/canli/ustalik/p07.webp"), require("../../assets/canli/ustalik/p08.webp"), require("../../assets/canli/ustalik/p09.webp"), require("../../assets/canli/ustalik/p10.webp"), require("../../assets/canli/ustalik/p11.webp"), require("../../assets/canli/ustalik/p12.webp"), require("../../assets/canli/ustalik/p13.webp"),
] as number[];
const SES: Record<ZanaatTuru, EfektId> = { cekic: "zanaat", tokmak: "tas_koy", kirkit: "tas_koy", davul: "bolum_davul" };
const TUR: Record<string, ZanaatTuru> = { "demirci": "cekic", "kuyumcu": "cekic", "marangoz": "tokmak", "dokumacı": "kirkit" };
export const zanaatTuru = (meslek: string): ZanaatTuru => TUR[meslek] ?? "davul";
const BOS = 3200;
let gorulen = false; // ilkinden sonra final kısalır (oturumda)

/** asama: sınavın üç sonucu (şaheserde yok) · yazi: finalde altınla yazılan ad · alt: altındaki tek cümle · zirve: anlatıcının ustalık sözü beklenir. */
export type UstalikBilgi = { tur: ZanaatTuru; asama?: boolean[]; yazi: string; alt?: string; zirve?: boolean };
const ASAMA = ["ms.asama.ustalik", "ms.asama.ahlak", "ms.asama.sohbet"];

function useResim(tur: ZanaatTuru, pest: boolean): UstalikResim | null {
  const z = RESIM[tur].zemin.map((x) => useImage(x)), a = RESIM[tur].alet.map((x) => useImage(x)), p = PEST.map((x) => useImage(pest ? x : null)), k = [0, 1, 2, 3].map((i) => useImage(RESIM[tur].kor?.[i] ?? null)); // sabit uzunlukta diziler: kanca sırası değişmez
  const tamam = z.every(Boolean) && a.every(Boolean) && (!pest || p.every(Boolean)) && (!RESIM[tur].kor || k.every(Boolean));
  return useMemo(() => (tamam ? { zemin: z as UstalikResim["zemin"], alet: a as UstalikResim["alet"], pest: p as UstalikResim["pest"], kor: RESIM[tur].kor ? k as UstalikResim["zemin"] : undefined } : null), [tamam]);
}
export function UstalikAni({ tur, asama, yazi, alt, zirve, baslik, onBitti }: UstalikBilgi & { baslik: string; onBitti: () => void }) {
  const { t, rtl } = useI18n(), { width: w, height: h } = useWindowDimensions(), ins = useSafeAreaInsets(), altyazi = useAltyazi();
  const eser = !asama, gecti = eser || asama.filter(Boolean).length >= 2, iyi = useMemo(() => (asama ?? [true, true, true]).map(Number), [asama]);
  const im = useResim(tur, gecti && !eser), d = useMemo(() => ustalikDuzeni(w, h, ins.top + 12, ins.bottom + 8), [w, h, ins.top, ins.bottom]);
  const { kara, bitirRef } = useAnKapisi(onBitti, false), saat = useDonguSaati(!!im, 0);
  const n = useSharedValue(0), v = useSharedValue(-1), f = useSharedValue(-1), iz = useSharedValue(0), [vurulan, setVurulan] = useState(0), [final, setFinal] = useState(false), [asgari, setAsgari] = useState(false);
  const z = useRef<ReturnType<typeof setTimeout>[]>([]), kur = (g: () => void, ms: number) => { z.current.push(setTimeout(g, ms)); };
  useAnlatimBeklet(!final);
  const [m] = useState(() => vuruslar(gercek, { dus: U.dus, tur: U.dus + U.tut + U.kalk, son: U.son, bos: BOS, erken: 1000 }, {
    indir: (k) => { iz.value = withTiming(0, { duration: 160 }); n.value = k; v.value = 0; v.value = withTiming(3000, { duration: 3000, easing: Easing.linear }); },
    vur: (k) => { const ok = iyi[k - 1] > 0; setVurulan(k); playEffect(ok ? SES[tur] : "tas_koy"); hap(ok ? "heavy" : "tap"); },
    son: () => {
      setFinal(true); f.value = 0; f.value = withTiming(12000, { duration: 12000, easing: Easing.linear });
      if (gecti && !eser) { kur(() => playEffect("pestamal"), U.pest); kur(() => hap("advance"), U.pest + 180 + U.acil * 0.55); }
      if (gecti) kur(() => { hap("success"); if (zirve || eser) playFanfare(); else playEffect("unvan"); }, eser ? 500 : U.ad); else { playEffect("basarisiz"); hap("error"); }
      kur(() => setAsgari(true), gorulen && !zirve ? U.kisa : U.enAz); gorulen = true;
    },
    bitir: () => bitirRef.current(),
  }));
  useEffect(() => {
    if (!im) { const y = setTimeout(() => bitirRef.current(), 4000); return () => clearTimeout(y); } // resim çözülmezse an atlanır
    kara.value = withTiming(0, { duration: 420 }); kur(() => { if (n.value === 0) iz.value = withTiming(1, { duration: 600 }); }, 900); m.ac();
    return () => { m.kapat(); z.current.forEach(clearTimeout); cancelAnimation(v); cancelAnimation(f); cancelAnimation(iz); };
  }, [!!im]);
  useEffect(() => { if (asgari && !altyazi) { const y = setTimeout(() => bitirRef.current(), 600); return () => clearTimeout(y); } }, [asgari, altyazi]);
  const ciz = useCallback((c: SkCanvas, ms: number) => { "worklet"; if (!im) return; ustalikKaresi(c, im, tur, d, ms, n.value, v.value, f.value, iyi, gecti, eser); vurIzi(c, tur, d, ms, iz.value); }, [im, tur, d, iyi, gecti, eser, n, v, f, iz]);
  const ipucu = useAnimatedStyle(() => ({ opacity: iz.value * (0.74 + 0.26 * Math.sin(saat.value / 385)) })), sonSt = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (f.value - (gecti ? U.ad + 700 : 500)) / 500)) }));
  return <Pressable accessibilityViewIsModal accessibilityRole="button" accessibilityLabel={baslik} onPress={() => { if (im) m.dokun(); }} style={StyleSheet.absoluteFill}>
    {im ? <CanliTuval w={w} h={h} ms={saat} ciz={ciz} /> : null}
    <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, top: d.metin, alignItems: "center" }}>
      {asama ? <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "center", width: "100%", maxWidth: 372, minHeight: 44, marginBottom: 6 }}>{ASAMA.map((k, i) => <Asama key={k} ad={t(k)} sonuc={t(asama[i] ? "ms.sinav.gecti" : "ms.sinav.kaldi")} ok={asama[i]} acik={vurulan > i} />)}</View> : null}
      {final ? <>
        {gecti ? <AltinYazi yazi={yazi} ms={f} bas={eser ? 500 : U.ad} /> : null}
        {alt ? <Animated.Text maxFontSizeMultiplier={1.3} style={[{ marginTop: 6, fontFamily: F.serifItalic, fontSize: 16, lineHeight: 22, color: gecti ? C.parchment : C.parchmentDim, textAlign: "center" }, sonSt]}>{alt}</Animated.Text> : null}
        {zirve ? <View style={{ marginTop: 2 }}><AnlatimYuvasi yalin /></View> : null}
      </> : <Animated.Text maxFontSizeMultiplier={1.3} style={[{ fontFamily: F.serif, fontSize: 18, lineHeight: 26, color: C.goldBright, textAlign: "center" }, ipucu]}>{t("ustalik.vur")}</Animated.Text>}
    </View>
    <KaraPerde kara={kara} />
  </Pressable>;
}
/** Vuruşla açılan aşama: adı hep durur, sonucu değince yanar. */
function Asama({ ad, sonuc, ok, acik }: { ad: string; sonuc: string; ok: boolean; acik: boolean }) {
  const p = useSharedValue(0); useEffect(() => { if (acik) p.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }); }, [acik]);
  const st = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 1.35 - 0.35 * p.value }] })), renk = ok ? C.goldBright : C.ember;
  return <View style={{ flex: 1, maxWidth: 124, alignItems: "center", paddingHorizontal: 3 }}>
    <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: acik ? C.parchment : C.parchmentDim }}>{ad}</Text>
    <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.25} style={[{ fontFamily: F.display, fontSize: 14, lineHeight: 20, color: renk }, st]}>{sonuc}</Animated.Text>
  </View>;
}
