// Klip katmanı: arenanın üstünde açılır. İlk kare çizilene dek görünmez (altta figürler durur), bitince son karede bekler ve
// alttaki aynı duruşa eriyerek kapanır; siyah kare yoktur. Video açılamazsa `onYok` çağrılır, turu figürler oynar.
import { memo, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useVideoPlayer, VideoView } from "expo-video";
import type { KlipKaydi } from "./dovus-klip";

const ACILIS = 110, KAPANIS = 190, BEKLE = 900; // ms; BEKLE: ilk kare bu sürede gelmezse figürler oynar
export interface KlipProps { k: KlipKaydi; kapida: boolean; atla: number; onTemas: () => void; onYok: () => void; onBitti: () => void }
export const DovusKlip = memo(function DovusKlip({ k, kapida, atla, onTemas, onYok, onBitti }: KlipProps) {
  const player = useVideoPlayer(k.video, (p) => { p.muted = true; p.loop = false; p.audioMixingMode = "mixWithOthers"; });
  const gor = useSharedValue(0), [kare, setKare] = useState(false);
  const g = useRef({ onTemas, onYok, onBitti }); g.current = { onTemas, onYok, onBitti };
  const hal = useRef<"bekler" | "oynar" | "biter">("bekler"), degdi = useRef(false), ilkAtla = useRef(atla);
  const temas = () => { if (!degdi.current) { degdi.current = true; g.current.onTemas(); } };
  const kapandi = useRef(() => g.current.onBitti()).current;
  const kapat = () => {
    if (hal.current === "biter") return;
    temas(); hal.current = "biter"; // sonuç alttaki sahneye yazıldıktan sonra erir
    gor.value = withTiming(0, { duration: KAPANIS }, (tamam) => { "worklet"; if (tamam) scheduleOnRN(kapandi); });
  };
  const yok = () => { if (hal.current === "bekler") { hal.current = "biter"; g.current.onYok(); } };
  useEffect(() => {
    const a = player.addListener("statusChange", ({ status }) => { if (status === "error") { if (hal.current === "oynar") kapat(); else yok(); } });
    const b = player.addListener("playToEnd", kapat), z = setTimeout(yok, BEKLE);
    return () => { a.remove(); b.remove(); clearTimeout(z); };
  }, [player]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!kare || !kapida || hal.current !== "bekler") return;
    hal.current = "oynar"; gor.value = withTiming(1, { duration: ACILIS }); player.play();
    const x = setTimeout(temas, Math.max(0, k.temas)), y = setTimeout(kapat, k.sure + 400); // `playToEnd` gelmezse de kapanır
    return () => { clearTimeout(x); clearTimeout(y); };
  }, [kare, kapida]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (atla === ilkAtla.current) return; if (hal.current === "bekler") yok(); else kapat(); }, [atla]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: gor.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, st]}>
    <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} surfaceType="textureView" useExoShutter={false} onFirstFrameRender={() => setKare(true)} />
  </Animated.View>;
});
