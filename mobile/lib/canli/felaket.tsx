// Felaket havası: şehirde yangın, akın, salgın ya da kıtlık varken ana sayfanın göğü onu taşır; ay bitince diner.
// Parmak dumanı yarar, kırağıyı eritir. Kayda dokunmaz, yalnız gösterir. Sade modda durağan tek kare.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { useImage, type SkCanvas } from "@shopify/react-native-skia";
import Animated, { Easing, FadeIn, runOnJS, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { heroBand, heroMaske } from "../assets";
import { currentCalendar } from "../calendar";
import { locEventsAt, regionalWarEffects, type GameState } from "../game";
import { hap } from "../haptics";
import { useI18n } from "../i18n";
import { F } from "../theme";
import { useSadeMod } from "../use-sade-mod";
import { FELAKET_NO, KOK, felaketKaynagi, havaKaresi, type Felaket } from "./felaket-ciz";
import { CanliTuval, useDonguSaati } from "./tuval";

/** Oyuncunun şehrinde görülecek felaket; en ağırı önce. Kıtlık eşiği suç ve pazar hesabındakiyle aynı (1.2). */
export function felaketTuru(s: GameState): Felaket | null {
  if (s.player.dead) return null;
  const olay = locEventsAt(s, s.player.location_name);
  if (olay.includes("yangin")) return "yangin";
  if (regionalWarEffects(s, s.player.location_name).security <= -6) return "akin";
  if (olay.includes("veba")) return "salgin";
  if (olay.includes("kuraklik") || s.econ >= 1.2) return currentCalendar(s.turn).season === "Kış" ? "ayaz" : "kitlik";
  return null;
}
const BUZ = require("../../assets/canli/felaket/kiragi.webp") as number;
const MEVSIM: Record<string, string> = { "İlkbahar": "ilkbahar", "Yaz": "yaz", "Sonbahar": "sonbahar", "Kış": "kis" };
type Kamera = { sc: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> };
type P = { tur: Felaket | null; yas: number; ay: number; w: number; h: number; kare: number; pay: number; kam: Kamera };

export function FelaketHavasi(p: P) {
  const [son, setSon] = useState(p.tur), [kaynak] = useState(felaketKaynagi), guc = useSharedValue(0), sade = useSadeMod();
  useEffect(() => {
    if (p.tur && p.tur === son) { guc.value = withTiming(1, { duration: sade ? 0 : 1600, easing: Easing.inOut(Easing.quad) }); return; }
    if (!son) { setSon(p.tur); return; }
    if (sade) { guc.value = 0; setSon(p.tur); return; }
    guc.value = withTiming(0, { duration: p.tur ? 700 : 2600, easing: Easing.inOut(Easing.quad) }, (bit) => { if (bit) runOnJS(setSon)(p.tur); });
  }, [p.tur, son, sade]);
  return son && kaynak ? <Hava {...p} tur={son} hava={kaynak.hava} guc={guc} /> : null;
}
function Hava({ tur, yas, ay, w, h, kare, pay, kam, hava, guc }: Omit<P, "tur"> & { tur: Felaket; hava: NonNullable<ReturnType<typeof felaketKaynagi>>["hava"]; guc: SharedValue<number> }) {
  const mevsim = currentCalendar(ay).season, maske = useImage(heroMaske(yas, mevsim)), buz = useImage(BUZ), hazir = !!maske && !!buz;
  const ms = useDonguSaati(hazir, 6000), ex = useSharedValue(0), ey = useSharedValue(0), eg = useSharedValue(0), titredi = useRef(0);
  const olcek = tur === "ayaz" ? 1 : 2, d = useMemo(() => ({ olcek, kok: KOK[`${heroBand(yas)}_${MEVSIM[mevsim]}`] ?? KOK.orta_yaz, tur: FELAKET_NO[tur], w, h, kare, pay }), [tur, yas, mevsim, w, h, kare, pay]);
  const ciz = useCallback((c: SkCanvas, z: number) => {
    "worklet";
    if (maske && buz) havaKaresi(c, hava, maske, buz, d, z, guc.value, [kam.sc.value, kam.tx.value, kam.ty.value], [ex.value, ey.value, eg.value]);
  }, [hava, maske, buz, d]);
  const deg = (e: GestureResponderEvent) => {
    const n = e.nativeEvent, d0 = n.touches?.[0]; ex.value = n.locationX ?? d0?.pageX ?? 0; ey.value = n.locationY ?? d0?.pageY ?? 0; // tarayıcıda yer yalnız sayfa ölçüsünde gelir
    eg.value = withTiming(1, { duration: 160 });
    if (Date.now() - titredi.current > 900) { titredi.current = Date.now(); hap("selection"); }
  };
  const birak = () => { eg.value = withTiming(0, { duration: 1500, easing: Easing.out(Easing.quad) }); };
  const W = w / olcek, H = h / olcek;
  return <View style={StyleSheet.absoluteFill} onTouchStart={deg} onTouchMove={deg} onTouchEnd={birak} onTouchCancel={birak}>
      {hazir ? <CanliTuval w={W} h={H} ms={ms} ciz={ciz} style={olcek === 1 ? undefined : { left: (w - W) / 2, top: (h - H) / 2, transform: [{ scale: olcek }] }} /> : null}
    </View>;
}
/** Tarihin altındaki tek satır söz: "Şehir yanıyor." Göğün değil başlığın katındadır, hero gölgesi üstüne binmez. */
export function FelaketYazisi({ tur }: { tur: Felaket }) {
  const { t } = useI18n(), sade = useSadeMod();
  return <Animated.View key={tur} entering={sade ? undefined : FadeIn.delay(700).duration(900)}>
    <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={{ marginTop: 3, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: "#F3C98A", textAlign: "center", textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 7, textShadowOffset: { width: 0, height: 1 } }}>{t("ana.hava." + tur)}</Text>
  </Animated.View>;
}
