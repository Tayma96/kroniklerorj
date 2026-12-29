// Ganimetin görünen yüzü: altı parça ve payın tek kararı. Meydanın akıbet panosu ile ordu sayfası aynı parçaları kullanır.
import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp } from "react-native";
import { DesignPressable as Pressable } from "./design-pressable";
import { applyParams, renderEvt, useI18n } from "./i18n";
import { bekleyenPay, ganimetKarari, type GameState } from "./game";
import { HAZINE_KATI, PAY_KARARLARI, type Ganimet, type PayKarari } from "./ganimet";
import { hap } from "./haptics";
import { playCoin, playTap } from "./sound";
import { C, F } from "./theme";

export type Parca = "silah" | "zirh" | "at" | "esir" | "ordugah" | "sancak";
const SIRA: Parca[] = ["silah", "zirh", "at", "esir", "ordugah", "sancak"], RESIM = require("../assets/meydan/ganimet.webp");
export const ganimetParcalari = (g: Ganimet): [Parca, number][] => SIRA.map(k => [k, Number(g[k] || 0)] as [Parca, number]).filter(q => q[1] > 0);

/** Paftadaki bir parça; `golge` yerini bekleyen parçanın karaltısıdır. */
export function ParcaResim({ ad, boy, golge, style }: { ad: Parca; boy: number; golge?: boolean; style?: StyleProp<ImageStyle> }) {
  return <View style={[{ width: boy, height: boy, overflow: "hidden" }, style]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden><Image source={RESIM} fadeDuration={0} style={[{ position: "absolute", left: -SIRA.indexOf(ad) * boy, top: 0, width: boy * SIRA.length, height: boy }, golge && { tintColor: "#000", opacity: 0.38 }]} /></View>;
}
/** Bekleyen payın düğmeleri. Karar verilmediyse ay dönünce ilk seçenek işler; kaybolan pay yoktur. */
export function PayKararlari({ state, apply, oldu }: { state: GameState; apply: (f: (s: GameState) => GameState) => void; oldu?: (k: PayKarari) => void }) {
  const { t, lang, rtl } = useI18n(), w = bekleyenPay(state); if (!w) return null;
  const { rol, pay } = w.meydan!, tp = (k: string, p: (string | number)[]) => applyParams(t(k), p);
  const alt = (k: PayKarari) => k === "al" || k === "besli" ? pay!.at ? tp("sv.karar.at", [pay!.akce]) : pay!.esya ? tp("sv.karar.esya", [pay!.akce, t("it." + pay!.esya)]) : tp("sv.karar.akce", [pay!.akce]) : k === "hazine" ? tp("sv.karar.hazine.a", [pay!.akce * HAZINE_KATI]) : t(`sv.karar.${k}.a`);
  const sec = (k: PayKarari) => { if (k === "aile" || k === "asker") playTap(); else playCoin(); hap("success"); apply(s => ganimetKarari(s, k)); oldu?.(k); };
  return <View style={{ gap: 7 }}>{PAY_KARARLARI[rol].map((k, i) => <Pressable key={k} onPress={() => sec(k)} accessibilityRole="button" accessibilityLabel={`${t("sv.karar." + k)}. ${alt(k)}`} style={[S.karar, i === 0 && S.ilk]}>
    <Text style={[S.ad, i === 0 && { color: C.inkOnGold }]}>{t("sv.karar." + k)}</Text><Text style={[S.alt, i === 0 && { color: C.inkOnGold }, { writingDirection: rtl ? "rtl" : "ltr" }]} maxFontSizeMultiplier={1.4}>{alt(k)}</Text>
  </Pressable>)}</View>;
}
/** Verilen kararın tek satırlık sonucu; günlükteki satırın kendisi. */
export function PaySonucu({ state }: { state: GameState }) {
  const { t, lang } = useI18n(); if (!state.history.length) return null;
  for (let i = state.history.length - 1, son = Math.max(0, i - 12); i >= son; i--) { const e = state.history[i]; if (e.k && /^sv\.(pay|donen)\./.test(e.k)) return <Text accessibilityLiveRegion="polite" style={S.sonuc}>{renderEvt(e.k, e.text, e.p, lang, t)}</Text>; }
  return null;
}
const S = StyleSheet.create({
  karar: { minHeight: 50, borderRadius: 9, borderWidth: 1, borderColor: C.borderHi, backgroundColor: "rgba(38,26,15,0.96)", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, paddingVertical: 6 }, ilk: { backgroundColor: C.gold, borderColor: C.goldBright },
  ad: { fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: "center" }, alt: { fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentDim, textAlign: "center" },
  sonuc: { fontFamily: F.serif, fontSize: 16, lineHeight: 22, color: C.parchment, textAlign: "center" },
});
