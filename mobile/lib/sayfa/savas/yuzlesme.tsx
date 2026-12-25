// Yüzleşme: dövüşten önceki tek karar. Sahne + bir cümle + dört seçenek; sonuç aynı sahnenin altında okunur.
import { View, Text, Image, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignPressable as Pressable } from "../../design-pressable";
import { YUZLESME_YARA, yuzlesmeHarac, type Encounter, type GameState } from "../../game";
import { encounterWeapon, enemyMaxHp } from "../../combat";
import { YZ_SECIMLER, yzDurKey, yzOran, yzSans, yzTuru, type YzCozum, type YzSecim } from "../../yuzlesme";
import { dovusMekani } from "../../dovus-mekan";
import { DuranFigur } from "../../dovus-duran";
import { AnlatimYuvasi } from "../../anlar";
import { GameIcon } from "../../icons";
import { useSadeMod } from "../../use-sade-mod";
import { applyParams, useI18n } from "../../i18n";
import { C, F } from "../../theme";
import { Cip, Dugme, ORAN_RENK } from "./parca";

export function YuzlesmeEkrani({ state, e, rng, cozum, sec, bitir, red, keseMetni }: { state: GameState; e: Encounter; rng: number; cozum: YzCozum | null; sec: (s: YzSecim) => void; bitir: () => void; red: () => void; keseMetni: string }) {
  const insets = useSafeAreaInsets(); const { width: W, height: H } = useWindowDimensions(); const { t, rtl } = useI18n(); const sade = useSadeMod();
  const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const tur = yzTuru(e.id) || "eskiya", mekan = dovusMekani(e.id), sahneH = Math.max(170, Math.min(420, H - insets.top - insets.bottom - 400));
  const cip: { icon: string; metin: string; renk: string }[] = [];
  if (cozum) {
    const k = cozum.etki || {};
    if (k.dusmanPay) cip.push({ icon: "crossed-swords", metin: `${t("yz.rakip")} −${Math.round(enemyMaxHp(e) * -k.dusmanPay)}`, renk: C.goldBright });
    if (k.can) cip.push({ icon: "healing", metin: `${t("cb.you")} −${Math.abs(k.can)}`, renk: C.emberSoft });
    if (k.nefes) cip.push({ icon: "hourglass", metin: `${t("war.breath")} ${k.nefes > 0 ? "+" : "−"}${Math.abs(k.nefes)}`, renk: k.nefes > 0 ? "#8FCB9B" : C.emberSoft });
    if (k.ustunluk) cip.push({ icon: "star", metin: t("yz.ustunluk"), renk: C.goldBright });
    if (cozum.kapanis === "kac_bedel" && tur === "eskiya") cip.push({ icon: "coins", metin: keseMetni, renk: C.emberSoft });
    if (cozum.kapanis === "kac_bedel" && tur === "hayvan") cip.push({ icon: "healing", metin: applyParams(t("yz.etki.yara"), [YUZLESME_YARA]), renk: C.emberSoft });
    if ((cozum.kapanis === "kac" || cozum.kapanis === "kac_bedel") && tur === "duello") cip.push({ icon: "banner", metin: t("yz.etki.seref"), renk: C.emberSoft });
  }
  const harac = applyParams(t("yz.harac.ode"), [yuzlesmeHarac(state, e.id)]);
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} bounces={false}>
      <View style={{ height: sahneH + insets.top, overflow: "hidden" }}>
        <Image accessible={false} source={mekan.gorsel} resizeMode="cover" style={{ position: "absolute", width: "100%", height: "100%" }} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: mekan.ton }]} />
        <Animated.View entering={sade ? undefined : FadeIn.duration(500)} style={{ position: "absolute", left: 0, top: sahneH + insets.top - 18 }}>
          <DuranFigur x={W * (rtl ? 0.3 : 0.7)} boy={sahneH * 0.74} silah={encounterWeapon(e.id)} k={mekan.rakip} isik={mekan.isik} hayvan={mekan.hayvan} ters={!rtl} />
        </Animated.View>
        <LinearGradient colors={["rgba(8,5,3,0.75)", "rgba(8,5,3,0)", "rgba(8,5,3,0)", C.bg]} locations={[0, 0.35, 0.68, 1]} style={StyleSheet.absoluteFill} />
        <View style={{ position: "absolute", top: insets.top + 12, left: 16, right: 16 }}>
          <Text style={{ fontFamily: F.display, fontSize: 22, lineHeight: 28, color: C.parchment, textAlign: "center", textShadowColor: "#000", textShadowRadius: 8 }}>{e.title}</Text>
        </View>
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}><AnlatimYuvasi dar /></View>
      </View>
      <View style={{ width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 14 }}>
        <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 25, color: C.parchment, textAlign: "center", marginTop: 4, marginBottom: 14 }}>{t(cozum ? cozum.metin : yzDurKey(e.id, rng))}</Text>
        {!cozum ? YZ_SECIMLER.map((o, i) => {
          const oran = yzOran(yzSans(state, e, o.id)), ad = t(`yz.${tur}.${o.id}`), alt = t(`yz.${tur}.${o.id}.d`);
          return <Animated.View key={o.id} entering={sade ? undefined : FadeInDown.delay(60 * i).duration(240)}>
            <Pressable hitSlop={0} onPress={() => sec(o.id)} accessibilityRole="button" accessibilityLabel={`${ad}. ${alt}. ${t("yz.oran." + oran)}`}
              style={({ pressed }) => ({ flexDirection: yon, alignItems: "center", gap: 12, minHeight: 62, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 8, borderRadius: 9, borderWidth: 1, borderBottomWidth: pressed ? 1 : 3, borderColor: pressed ? C.gold : C.borderHi, backgroundColor: pressed ? C.cardHi : C.card, transform: [{ translateY: pressed ? 2 : 0 }] })}>
              <GameIcon name={o.icon} size={22} color={C.gold} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: ta }}>{ad}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentMuted, textAlign: ta }}>{alt}</Text>
              </View>
              <Text style={{ maxWidth: 86, fontFamily: F.display, fontSize: 12, lineHeight: 16, color: ORAN_RENK[oran], textAlign: rtl ? "left" : "right" }}>{t("yz.oran." + oran)}</Text>
            </Pressable>
          </Animated.View>;
        }) : <View style={{ gap: 12 }}>
          {cip.length > 0 && <View style={{ flexDirection: yon, flexWrap: "wrap", justifyContent: "center", gap: 7 }}>{cip.map((x, i) => <Animated.View key={x.metin} entering={sade ? undefined : FadeInDown.delay(120 * i).duration(260)}><Cip dolu {...x} /></Animated.View>)}</View>}
          {cozum.kapanis === "harac" ? <>
            <Dugme ton="altin" icon="coins" metin={harac} onPress={bitir} />
            <Dugme ton="kan" icon="crossed-swords" metin={t("yz.harac.red")} onPress={red} />
          </> : <Dugme ton={cozum.kavga ? "kan" : "altin"} icon={cozum.kavga ? "crossed-swords" : "walk"} metin={cozum.kavga ? t("yz.kavgaya") : t("yz.devam")} onPress={bitir} style={{ minHeight: 50 }} />}
        </View>}
      </View>
    </ScrollView>
  </View>;
}
