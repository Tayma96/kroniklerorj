// Mumdan muma: devir kayda yazıldıktan SONRA oynar, yalnız gösterir. ~7,8 sn; dokunuş ve geri tuşu atlar,
// uygulama arkaya giderse kapanır. Sade modda (ya da gölgelendirici derlenemezse) iki durağan kare.
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAnlatimMetni } from "../../anlar";
import { hap } from "../../haptics";
import { useI18n } from "../../i18n";
import { ortamiSus, playEffect, pushSoundscape } from "../../sound";
import { C, F } from "../../theme";
import { useSadeMod } from "../../use-sade-mod";
import { useAnKapisi } from "../../canli/tuval";
import { AltinYazi, KulYazi } from "../../canli/yazi";
import { MumSahnesi, type Kisi, type useMumResimleri } from "./mum-sahnesi";
import { Z, mumDuzeni } from "./mum-ciz";
import { ZEMIN } from "./parca";

const GREN = require("../../../assets/sinematik/gren.png");

/** `resimler`: seçim sırasında çözülen kareler (useMumResimleri); geçiş karanlıkta beklemesin diye dışarıdan gelir. */
export function MumGecisi({ olen, varis, soz, sahne = "gecis", resimler, onBitti }: { olen?: Kisi | null; varis: Kisi; soz: string; resimler: ReturnType<typeof useMumResimleri>; sahne?: "gecis" | "kul"; onBitti: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), insets = useSafeAreaInsets(), { t, rtl } = useI18n();
  const sade = useSadeMod(), duragan = sade || resimler.yok;
  const d = useMemo(() => mumDuzeni(W, H, insets.top + 14, insets.bottom + 26), [W, H, insets.top, insets.bottom]);
  const ms = useSharedValue(0), { kara, bitir, bitirRef } = useAnKapisi(onBitti, duragan);
  const [basladi, setBasladi] = useState(false), [kare, setKare] = useState(0), [adEn, setAdEn] = useState(0);
  useAnlatimMetni(); // anlatıcı burada da konuşur; genel altyazı şeridi adın üstüne binmez
  const ileri = () => { if (duragan && kare === 0) setKare(1); else bitir(); };
  const ileriRef = useRef(ileri); ileriRef.current = ileri;

  useEffect(() => pushSoundscape({ music: "miras", ambiance: "ocak" }), []);
  // Resimler çözülünce başlar; çözülemezse 1,5 sn sonra yine başlar (oyuncu karanlıkta beklemez).
  useEffect(() => {
    if (basladi) return;
    if (resimler.hazir) { setBasladi(true); return; }
    const id = setTimeout(() => setBasladi(true), 1500); return () => clearTimeout(id);
  }, [resimler.hazir, basladi]);
  useEffect(() => {
    if (!basladi) return;
    if (duragan) { kara.value = 0; return; }
    const zaman = [
      setTimeout(() => ortamiSus(Z.tutusma - Z.kisilma, 2200), Z.kisilma), // ocak mumla birlikte söner, tutuşunca döner
      setTimeout(() => playEffect("ney_nefes"), Z.kisilma + 150), setTimeout(() => hap("tap"), Z.sonus),
      setTimeout(() => { playEffect("zil"); hap("success"); }, Z.tutusma), setTimeout(() => bitirRef.current(), Z.kapanis + 200),
    ];
    kara.value = withTiming(0, { duration: 420 });
    ms.value = withTiming(Z.toplam, { duration: Z.toplam, easing: Easing.linear });
    return () => { zaman.forEach(clearTimeout); cancelAnimation(ms); };
  }, [basladi, duragan, kara, ms]);
  useEffect(() => { // durağan iki kare
    if (!basladi || !duragan) return;
    ms.value = kare === 0 ? 600 : 6100;
    if (kare === 1) { playEffect("zil"); hap("success"); }
    const id = setTimeout(() => ileriRef.current(), kare === 0 ? 1800 : 3200); return () => clearTimeout(id);
  }, [basladi, duragan, kare, ms]);

  const sozSt = useAnimatedStyle(() => { const k = Math.min(1, Math.max(0, (ms.value - Z.soz) / 620)); return { opacity: k, transform: [{ translateY: 6 * (1 - k) }] }; });
  const karaSt = useAnimatedStyle(() => ({ opacity: Math.max(kara.value, Math.min(1, Math.max(0, (ms.value - Z.kapanis) / (Z.toplam - Z.kapanis)))) }));
  const gecSt = useAnimatedStyle(() => ({ opacity: 0.75 * Math.min(1, Math.max(0, (ms.value - 700) / 500)) * (1 - Math.min(1, Math.max(0, (ms.value - Z.soz) / 400))) }));
  const eskiGor = !duragan || kare === 0, yeniGor = !duragan || kare === 1;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${varis.ad}. ${soz} ${t("toren.gec")}`} onPress={ileri} style={[StyleSheet.absoluteFill, { backgroundColor: ZEMIN, overflow: "hidden" }]}>
    <MumSahnesi d={d} ms={ms} sahne={sahne} resimler={resimler} adEn={eskiGor && !duragan ? adEn : 0} yedek={kare ? varis : olen} />
    <Image source={GREN} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: W, height: H, opacity: 0.07 }]} />
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: d.ad, height: d.adBoy }}>
      {eskiGor && !!olen && <View style={[StyleSheet.absoluteFill, { alignItems: "center" }]}><KulYazi yazi={olen.ad} ms={ms} bas={Z.kul} duragan={duragan} onLayout={(e) => setAdEn(e.nativeEvent.layout.width)} />
      </View>}
      {yeniGor && <View style={{ alignItems: "center" }}>
        <AltinYazi yazi={varis.ad} ms={ms} bas={Z.ad} />
        <Animated.Text style={[{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 24, color: C.parchment, textAlign: "center", marginTop: 6, writingDirection: rtl ? "rtl" : "ltr" }, sozSt]}>{soz}</Animated.Text>
      </View>}
    </View>
    {!duragan && <Animated.Text style={[{ position: "absolute", left: 20, right: 20, bottom: insets.bottom + 10, fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentMuted, textAlign: "center" }, gecSt]}>{t("toren.gec")}</Animated.Text>}
    {!duragan && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, karaSt]} />}
  </Pressable>;
}
