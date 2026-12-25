// Kül Anısı anı: ağır bir seçim yıllar sonra dönerken o günün sahnesi dumanın içinde belirir. Süre ~3,3 sn; dokunuş atlar.
// Ana sayfada, sıradaki sahneden önce oynar (sade modda ve ekran okuyucuda hiç kurulmaz; aynı bilgi duyuru satırındadır).
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Platform, Pressable, StyleSheet, View } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { hap } from "../haptics";
import { SAHNE_GORSEL, type SahneTema } from "../sahne-tema";
import { playEffect } from "../sound";
import { C, F } from "../theme";
import { A, aniKaresi, aniKaynagi, dumanDokusu } from "./ani-ciz";
import { CanliTuval } from "./tuval";
import { AltinYazi } from "./yazi";

/** `ust`: küçük satır ("16 yaşında"), `ad`: o günün adı. */
export function KulAnisi({ w, h, tema, ust, ad, onBitti }: { w: number; h: number; tema: SahneTema; ust: string; ad: string; onBitti: () => void }) {
  const [k] = useState(aniKaynagi), [doku] = useState(() => (k ? dumanDokusu(k) : null)), im = useImage(SAHNE_GORSEL[tema] as number), ms = useSharedValue(0), perde = useSharedValue(1);
  const bitti = useRef(false), son = useRef(onBitti); son.current = onBitti;
  const bitir = () => { if (bitti.current) return; bitti.current = true; son.current(); };
  const gec = () => { if (bitti.current) return; hap("tap"); perde.value = withTiming(0, { duration: 160 }); setTimeout(bitir, 170); };
  const gecRef = useRef(gec); gecRef.current = gec;
  useEffect(() => {
    const b = Platform.OS === "web" ? null : BackHandler.addEventListener("hardwareBackPress", () => { gecRef.current(); return true; });
    const a = AppState.addEventListener("change", (s) => { if (s === "background") bitir(); });
    return () => { b?.remove(); a.remove(); };
  }, []);
  const [hazir, setHazir] = useState(false);
  useEffect(() => { if (!k || !doku) { bitir(); return; } if (im) { setHazir(true); return; } const z = setTimeout(bitir, 900); return () => clearTimeout(z); }, [k, im]); // resim çözülmezse an atlanır
  useEffect(() => {
    if (!hazir) return;
    ms.value = withTiming(A.toplam, { duration: A.toplam, easing: Easing.linear });
    const z = [setTimeout(() => playEffect("ney_nefes"), 160), setTimeout(() => hap("selection"), A.ac), setTimeout(() => playEffect("cip_yanki"), A.yan), setTimeout(bitir, A.toplam)];
    return () => { z.forEach(clearTimeout); cancelAnimation(ms); };
  }, [hazir]);
  const ciz = useCallback((c: SkCanvas, t: number) => { "worklet"; if (k) aniKaresi(c, k, im, doku, w, h, t); }, [k, im, doku, w, h]);
  const kok = useAnimatedStyle(() => ({ opacity: perde.value }));
  const yazi = useAnimatedStyle(() => { const v = ms.value; const g = Math.min(1, Math.max(0, (v - A.yas) / 380)), c = Math.min(1, Math.max(0, (v - A.yan) / 420)); return { opacity: g * (1 - c), transform: [{ translateY: -10 * c }] }; });
  if (!k) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${ust}. ${ad}`} onPress={gec} style={StyleSheet.absoluteFill}>
    <Animated.View style={[StyleSheet.absoluteFill, kok]}>
      <CanliTuval w={w} h={h} ms={ms} ciz={ciz} />
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 24, right: 24, top: h * 0.62, alignItems: "center" }, yazi]}>
        <Animated.Text style={{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 24, color: C.parchment, textAlign: "center", textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } }}>{ust}</Animated.Text>
        <View style={{ marginTop: 2 }}><AltinYazi yazi={ad} ms={ms} bas={A.ad} /></View>
      </Animated.View>
    </Animated.View>
  </Pressable>;
}
