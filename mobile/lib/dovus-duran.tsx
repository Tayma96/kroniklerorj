// Dövüş dışında duran figür (yüzleşme sahnesi, çatışma kartı): atlas varsa gard karesi, yoksa mafsallı tasvir.
import { useEffect, useMemo } from "react";
import { Image, View } from "react-native";
import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useIsFocused } from "expo-router";
import { figurBul, figurSeti } from "./dovus-figur";
import { GARD } from "./dovus-koreografi";
import { Tasvir, type ElSilah, type FigurHali } from "./dovus-tasvir";
import type { Kiyafet, Mekan } from "./dovus-mekan";
import { useSadeMod } from "./use-sade-mod";

/** `x` ayak ucunun yatay yeri, `boy` figürün yüksekliği; kökü ayak hizasında sıfır boylu bir kutuya konur. */
export function DuranFigur({ x, boy, silah, k, isik, hayvan, ters, agir, canli = true }: { x: number; boy: number; silah: ElSilah; k: Kiyafet; isik: string; hayvan?: Mekan["hayvan"]; ters?: boolean; agir?: boolean; canli?: boolean }) {
  const sade = useSadeMod(), odak = useIsFocused(), nefes = useSharedValue(0.4), hareket = canli && !sade && odak;
  useEffect(() => {
    if (!hareket) return;
    nefes.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(nefes);
  }, [hareket]); // eslint-disable-line react-hooks/exhaustive-deps
  const hal = useDerivedValue<FigurHali>(() => { const n = nefes.value; return { p: [GARD[0] + n * 5, GARD[1] + n * 3, GARD[2], GARD[3] + n * 4, GARD[4] + n * 2, GARD[5], GARD[6]], egim: n * 1.8, coker: 0.07 + n * 0.035, x, don: 0, y: 0 }; });
  const set = hayvan ? null : figurSeti(silah, { kalkan: agir }), kayit = useMemo(() => (set ? figurBul(agir ? "rakip_agir" : "rakip", set) : null), [set, agir]);
  if (!kayit) return <Tasvir hal={hal} u={boy / 124} silah={silah} k={k} isik={isik} kalkan={false} hayvan={hayvan} ters={ters} />;
  const o = boy / kayit.ayakY, G = kayit.kareG * o, Y = kayit.kareY * o, son = Math.max(...Object.values(kayit.klipler).map((c) => (c ? c.ilk + c.adet : 0))), kare = kayit.klipler.gard.ilk;
  return <View pointerEvents="none" style={{ position: "absolute", left: x, top: 0, width: 0, height: 0, transform: ters ? [{ scaleX: -1 }] : [] }}>
    <View style={{ position: "absolute", left: -kayit.ayakX * o, top: -kayit.ayakY * o, width: G, height: Y, overflow: "hidden" }}>
      <Image accessible={false} source={kayit.kaynak} resizeMode="stretch" style={{ position: "absolute", left: -(kare % kayit.sutun) * G, top: -Math.floor(kare / kayit.sutun) * Y, width: G * kayit.sutun, height: Y * Math.ceil(son / kayit.sutun) }} />
    </View>
  </View>;
}
