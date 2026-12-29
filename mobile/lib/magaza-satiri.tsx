// Öbür oyunun mağaza sayfasına giden sakin satır. Adres yoksa hiçbir şey çizmez.
import { useState } from "react";
import { Linking, Text, View } from "react-native";
import { DesignPressable as Pressable } from "./design-pressable";
import { GameIcon } from "./icons";
import { hap } from "./haptics";
import { useI18n } from "./i18n";
import { OBUR_OYUN } from "./obur-oyun";
import { C, F } from "./theme";

export const oburOyunVar = /^(https|market):\/\//.test(OBUR_OYUN.url.trim());

export function MagazaSatiri() {
  const { t, rtl } = useI18n();
  const [acilmadi, setAcilmadi] = useState(false);
  if (!oburOyunVar) return null;
  const hiza = rtl ? "right" as const : "left" as const;
  const ac = () => { hap("tap"); setAcilmadi(false); Linking.openURL(OBUR_OYUN.url.trim()).catch(() => setAcilmadi(true)); };
  return <Pressable accessibilityRole="link" accessibilityLabel={`${t(OBUR_OYUN.ad)}. ${t(acilmadi ? OBUR_OYUN.acilmadi : OBUR_OYUN.alt)}`} onPress={ac}
    style={{ minHeight: 48, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
    <View style={{ width: 42, alignItems: "center" }}><GameIcon name={OBUR_OYUN.icon} size={18} color={C.goldDim} /></View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, letterSpacing: rtl ? 0 : 0.6, color: C.parchmentDim, textAlign: hiza }}>{t(OBUR_OYUN.ad)}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza }}>{t(acilmadi ? OBUR_OYUN.acilmadi : OBUR_OYUN.alt)}</Text>
    </View>
  </Pressable>;
}
