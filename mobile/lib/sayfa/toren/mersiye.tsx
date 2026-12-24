// Törenin ilk sahnesi: ölenin yüzü mumunun ışığında, adı, yılları ve tek cümle. Pencere değil, tam ekran sahne.
import { useMemo, useState } from "react";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAnlatimMetni } from "../../anlar";
import { eulogy, hayatOzeti, kisiOf, knParam, kariyerXp, type GameState } from "../../game";
import { currentCalendar } from "../../calendar";
import { applyParams, renderEvt, useI18n } from "../../i18n";
import { GameIcon } from "../../icons";
import { careerTitleL } from "../../locale-data";
import { DesignPressable as Pressable } from "../../design-pressable";
import { C, F } from "../../theme";
import { GameButton } from "../../ui";
import { useSadeMod } from "../../use-sade-mod";
import { MumSahnesi, useAdPunto, useMumResimleri, type Kisi } from "./mum-sahnesi";
import { mumDuzeni } from "./mum-ciz";
import { CIZGI, Satir, Yaprak, ZEMIN, useMumSaati } from "./parca";

const GREN = require("../../../assets/sinematik/gren.png");

/** Mersiyenin metinleri: sıfat, yıllar, tek cümle ve ayrıntı satırları. */
export function mersiyeMetni(state: GameState, lang: string, t: (k: string) => string) {
  const p = state.player, kad = p.gender === "kadın", e = eulogy(state), yil = currentCalendar(state.turn).year, oz = hayatOzeti(state);
  const f = (k: string, prm?: any[]) => renderEvt(k, "", prm, lang as never, t, kad), kp = (id: string) => { const k = kisiOf(state, id); return k ? knParam(k) : ""; };
  const disil = e.epithet ? t("ep." + e.epithet + ".f") : "";
  return {
    sifat: e.epithet ? (kad && disil !== "ep." + e.epithet + ".f" ? disil : t("ep." + e.epithet)) : "", dogum: yil - p.age, olum: yil, cumle: t("dynnote." + e.close),
    meslek: p.profession !== "işsiz" ? applyParams(t("eul.lived"), [careerTitleL(p.profession, kariyerXp(p), lang as never, kad)]) : "",
    anlar: oz.anlar.map((a) => renderEvt(a.k, a.text, a.p, lang as never, t, kad)),
    insanlar: [...(oz.ananlar.length === 2 ? [f("eul.ananlar", oz.ananlar.map(kp))] : oz.ananlar.length === 1 ? [f("eul.anan", [kp(oz.ananlar[0])])] : []), ...(oz.hasim ? [f("eul.unutmayan", [kp(oz.hasim)])] : [])],
    izler: e.lines.map((l) => f(l.k, l.p)),
  };
}

export function Mersiye({ state, kisi, devam, ayrinti, setAyrinti, onDevam, onKart, onSerit }: { state: GameState; kisi: Kisi; devam: string; ayrinti: boolean; setAyrinti: (a: boolean) => void; onDevam: () => void; onKart: () => void; onSerit: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), insets = useSafeAreaInsets(), { t, lang, rtl } = useI18n(), sade = useSadeMod();
  const m = useMemo(() => mersiyeMetni(state, lang, t), [state, lang]), punto = useAdPunto(kisi.ad), anlatim = useAnlatimMetni();
  const [altBoy, setAltBoy] = useState(288);
  const d = useMemo(() => mumDuzeni(W, H, insets.top + 6, 0, altBoy), [W, H, insets.top, altBoy]);
  const ms = useMumSaati(!ayrinti), im = useMumResimleri(kisi), row = rtl ? "row-reverse" as const : "row" as const;
  const gir = (i: number) => (sade ? undefined : FadeInDown.delay(500 + i * 260).duration(620));
  const kucuk = (ikon: string, ad: string, f: () => void) => <Pressable accessibilityLabel={ad} onPress={f} style={{ flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", gap: 4, borderRadius: 9, borderWidth: 1, borderColor: CIZGI, backgroundColor: "rgba(20,13,7,0.82)", paddingHorizontal: 4, paddingVertical: 6 }}>
    <GameIcon name={ikon} size={18} color={C.gold} /><Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 16, color: C.parchment, textAlign: "center" }}>{ad}</Text></Pressable>;
  return <Animated.View entering={sade ? undefined : FadeIn.duration(700)} style={[StyleSheet.absoluteFill, { backgroundColor: ZEMIN }]}>
    <MumSahnesi d={d} ms={ms} sahne="bekle" resimler={im} yedek={kisi} />
    <Image source={GREN} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: W, height: H, opacity: 0.07 }]} />
    <View onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); if (Math.abs(h - altBoy) > 3) setAltBoy(h); }} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingBottom: insets.bottom + 14, alignItems: "center" }}>
      <Animated.View entering={gir(0)} accessible accessibilityRole="header" accessibilityLabel={`${kisi.ad}. ${m.sifat}. ${m.dogum} – ${m.olum}. ${m.cumle}`} style={{ alignItems: "center" }}>
        <Text style={{ fontFamily: F.display, fontSize: punto, lineHeight: Math.round(punto * 1.3), color: "#F7EBD2", textAlign: "center" }}>{kisi.ad}</Text>
        {!!m.sifat && <Text style={{ fontFamily: F.serifItalic, fontSize: 17, lineHeight: 22, color: C.gold, textAlign: "center" }}>{m.sifat}</Text>}
        <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 21, color: C.parchmentDim, textAlign: "center" }}>{`${rtl ? "\u2067" : "\u2066"}${m.dogum} – ${m.olum}\u2069`}</Text>
      </Animated.View>
      <Animated.View entering={gir(1)} style={{ minHeight: 52, justifyContent: "center", marginTop: 4, marginBottom: 12 }}>
        <Animated.Text key={anlatim ?? "s"} entering={sade ? undefined : FadeIn.duration(500)} accessibilityLiveRegion="polite" style={{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 25, color: C.parchment, textAlign: "center", writingDirection: rtl ? "rtl" : "ltr" }}>{anlatim ?? m.cumle}</Animated.Text>
      </Animated.View>
      <Animated.View entering={gir(2)} style={{ alignSelf: "stretch", gap: 10 }}>
        <GameButton icon="flame" rtl={rtl} haptic="advance" accessibilityLabel={devam} onPress={onDevam}><Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.inkOnGold, textAlign: "center" }}>{devam}</Text></GameButton>
        <View style={{ flexDirection: row, gap: 8 }}>{kucuk("scroll", t("toren.kart"), onKart)}{kucuk("star", t("toren.ani"), () => setAyrinti(true))}{kucuk("hourglass", t("toren.serit"), onSerit)}</View>
      </Animated.View>
    </View>
    {ayrinti && <Yaprak baslik={t("toren.anlar")} kapat={t("toren.kapat")} onKapat={() => setAyrinti(false)} alt={insets.bottom} enCok={H * 0.72}>
      {!!m.meslek && <Satir ikon="meslek" ad={m.meslek} renk={C.parchment} />}
      {m.anlar.map((x, i) => <Satir key={"a" + i} ikon="star" ad={x} renk={C.parchment} />)}
      {m.insanlar.map((x, i) => <Satir key={"i" + i} ikon="users" ad={x} />)}
      {m.izler.map((x, i) => <Satir key={"z" + i} ikon="leaf" ad={x} />)}
    </Yaprak>}
  </Animated.View>;
}
