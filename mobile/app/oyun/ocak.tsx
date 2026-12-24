// Küllerden yeni ocak: vârissiz ölümün ardından aynı soyadla yeni bir hayat. Hanedan Defteri ve tek soy yeteneği taşınır;
// atanın en çok anılan kararları yeni hayatta yankılanır (Yankı ata izi). Para, mülk, itibar geçmez (pusula: güç değil kimlik).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { anlarBeklet } from "../../lib/anlar";
import { useGame } from "../../lib/store";
import { yetenekAdaylari, SOY_YETENEKLERI } from "../../lib/game";
import { sonSoy } from "../../lib/defter";
import { C, F } from "../../lib/theme";
import { useI18n, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { playEffect } from "../../lib/sound";
import { BackLabel, GameButton } from "../../lib/ui";
import { useSadeMod } from "../../lib/use-sade-mod";
import { useTamEkran } from "../../lib/tam-ekran";
import { MumGecisi } from "../../lib/sayfa/toren/gecis";
import { YuzResmi, useMumResimleri, type Kisi } from "../../lib/sayfa/toren/mum-sahnesi";
import { MumSeridi, Noktalar, SECILI, ZEMIN, CIZGI, KART } from "../../lib/sayfa/toren/parca";
import { SoySecenekleri } from "../../lib/sayfa/toren/toren";

const COCUK = 7; // yeni hayat bu yaşta başlar (newGame)
export default function Ocak() {
  const insets = useSafeAreaInsets(), router = useRouter(), { width: W, height: H } = useWindowDimensions(), sade = useSadeMod();
  const { state, defter, yeniOcak } = useGame(), { t, rtl } = useI18n();
  const [yet, setYet] = useState<string | null>(null), [cins, setCins] = useState<"erkek" | "kadın">(state?.player.gender === "kadın" ? "erkek" : "kadın");
  const [adim, setAdim] = useState(0), [gecis, setGecis] = useState<null | { olen: Kisi | null; varis: Kisi; sahne: "gecis" | "kul" }>(null), [odakta, setOdakta] = useState(false);
  const kilit = useRef(false), perde = useSharedValue(0), son = sonSoy(defter), olu = state?.player.dead ? state.player : null;
  const adaylar = useMemo(() => (state?.player.dead ? yetenekAdaylari(state) : SOY_YETENEKLERI.slice(0, 3).map((x) => x.id)), [state]);
  const ata = olu ? olu.name : son?.ad, nesil = olu ? olu.generation : son?.nesil;
  const olen = useMemo<Kisi | null>(() => (olu ? { ad: olu.name, yas: olu.age, cins: olu.gender === "kadın" ? "kadın" : "erkek" } : null), [olu]);
  const donuk = useRef(olen); if (!kilit.current) donuk.current = olen; // yeni hayat yazılınca ölen mağazadan gider; tören onu tutar
  const resimler = useMumResimleri(donuk.current, useMemo<Kisi>(() => ({ ad: "", yas: COCUK, cins }), [cins])); // geçişin kareleri seçim sırasında çözülür
  // Sekme ekranı bağlı kalır: arkaya geçince baştan başlar, geri tuşunu da yalnız öndeyken dinler.
  useFocusEffect(useCallback(() => { setOdakta(true); return () => { setOdakta(false); setGecis(null); setAdim(0); kilit.current = false; perde.value = 0; }; }, [perde]));
  useFocusEffect(useCallback(() => {
    if (Platform.OS === "web" || gecis) return;
    const b = BackHandler.addEventListener("hardwareBackPress", () => { if (kilit.current) return true; if (adim > 0) { setAdim(0); return true; } return false; }); return () => b.remove();
  }, [adim, gecis]));
  useTamEkran(odakta);
  useEffect(() => { if (adim >= 2) setAdim(1); }, [adim]);
  const yak = async () => {
    if (kilit.current) return;
    kilit.current = true; hap("heavy"); playEffect("muhur"); anlarBeklet(3100); const onceki = olen;
    perde.value = withTiming(1, { duration: sade ? 0 : 260 });
    try {
      const yeni = await yeniOcak(cins, yet || undefined);
      if (yeni) { setGecis({ olen: onceki, varis: { ad: yeni.player.name, yas: yeni.player.age, cins }, sahne: onceki ? "gecis" : "kul" }); return; }
    } catch { /* kayıt şeridi hatayı gösterir; seçim yerinde durur */ }
    kilit.current = false; perde.value = 0;
  };
  const perdeSt = useAnimatedStyle(() => ({ opacity: perde.value }));
  if (gecis) return <MumGecisi {...gecis} resimler={resimler} soz={t("toren.soz.kul")} onBitti={() => router.replace("/oyun")} />;
  const row = rtl ? "row-reverse" as const : "row" as const, serit = Math.round(Math.min(168, Math.max(96, H * 0.17))), sonAdim = adim === 1;
  return <View style={{ flex: 1, backgroundColor: ZEMIN }}>
    <View style={{ height: insets.top + serit }}>
      <View style={{ position: "absolute", top: insets.top, left: 0 }}><MumSeridi W={W} h={serit} guc={olu ? (adim ? 0.6 : 0.8) : 0} /></View>
      <View style={{ flexDirection: row, justifyContent: "space-between", paddingTop: insets.top + 8, paddingHorizontal: 14 }}>
        <Pressable accessibilityLabel={t("common.back")} onPress={() => { hap("tap"); if (adim > 0) setAdim(0); else router.back(); }} style={{ minHeight: 44, justifyContent: "center" }}><BackLabel /></Pressable>
        <View style={{ minHeight: 44, justifyContent: "center" }}><Noktalar i={adim} n={2} etiket={applyParams(t("toren.adim"), [adim + 1, 2])} /></View>
      </View>
    </View>
    <Animated.View key={adim} entering={sade ? undefined : FadeIn.duration(320)} style={{ flex: 1 }}>
      <Text accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, color: "#F7EBD2", textAlign: "center", paddingHorizontal: 18, marginTop: 4, marginBottom: 6 }}>{t(adim ? "toren.s.soy" : "toren.s.ocak")}</Text>
      {adim === 0 ? <View style={{ flex: 1 }}>
        {!!ata && <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchmentMuted, textAlign: "center", paddingHorizontal: 18 }}>{applyParams(t("ocak.ata"), [ata, nesil || 1])}</Text>}
        <CocukSec cins={cins} setCins={setCins} W={W} />
      </View> : <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}><SoySecenekleri adaylar={adaylar} secili={yet} onSec={setYet} /></ScrollView>}
    </Animated.View>
    <View style={{ borderTopWidth: 1, borderColor: CIZGI, backgroundColor: "#120B06", paddingHorizontal: 14, paddingTop: 12, paddingBottom: insets.bottom + 12 }}>
      <GameButton icon={sonAdim ? "flame" : undefined} rtl={rtl} accessibilityLabel={t(sonAdim ? "ocak.basla" : "toren.ileri")} onPress={() => { if (sonAdim) void yak(); else { playEffect("sayfa"); setAdim(1); } }}>
        <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.inkOnGold, textAlign: "center" }}>{t(sonAdim ? "ocak.basla" : "toren.ileri")}</Text>
      </GameButton>
    </View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, perdeSt]} />
  </View>;
}

/** İki çocuk yan yana: yüzüne dokunulur. */
function CocukSec({ cins, setCins, W }: { cins: "erkek" | "kadın"; setCins: (c: "erkek" | "kadın") => void; W: number }) {
  const { t, rtl } = useI18n(), [boy, setBoy] = useState(0), en = Math.min(260, (W - 44) / 2), h = Math.min(boy - 20, en * 1.85);
  return <View onLayout={(e) => setBoy(e.nativeEvent.layout.height)} accessibilityRole="radiogroup" style={{ flex: 1, flexDirection: rtl ? "row-reverse" : "row", justifyContent: "center", alignItems: "center", gap: 12 }}>
    {h > 60 && (["kadın", "erkek"] as const).map((g) => { const on = cins === g, ad = t(g === "kadın" ? "toren.kadin" : "toren.erkek"); return (
      <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={ad} onPress={() => { if (!on) hap("selection"); setCins(g); }} style={{ width: en, height: h, borderRadius: 14, overflow: "hidden", borderWidth: on ? 2 : 1, borderColor: on ? C.gold : CIZGI, backgroundColor: KART }}>
        <View style={{ position: "absolute", opacity: on ? 1 : 0.42 }}><YuzResmi kisi={{ ad, yas: COCUK, cins: g }} en={en} boy={h} /></View>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 44, justifyContent: "center", backgroundColor: on ? SECILI : "rgba(14,9,5,0.88)" }}><Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 21, color: on ? C.goldBright : C.parchmentDim, textAlign: "center" }}>{ad}</Text></View>
      </Pressable>); })}
  </View>;
}
