// Çatışma ekranlarının ortak küçük parçaları: çip, şans rengi, düğme, hamle simgesi.
import type { ReactNode } from "react";
import { View, Text, type StyleProp, type ViewStyle } from "react-native";
import { DesignPressable as Pressable } from "../../design-pressable";
import { GameIcon } from "../../icons";
import { MOVES, type Move } from "../../combat";
import { useI18n } from "../../i18n";
import { C, F } from "../../theme";

export const ORAN_RENK = { iyi: C.sage, orta: C.gold, zor: C.ember, cokzor: C.blood } as const;
export const hamleIkon = (m: Move) => MOVES.find((x) => x.id === m)?.icon || "crossed-swords";

/** Küçük etiket: ikon + kısa yazı. */
export function Cip({ icon, metin, renk = C.parchmentDim, dolu }: { icon?: string; metin: string; renk?: string; dolu?: boolean }) {
  const { rtl } = useI18n();
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 5, borderWidth: 1, borderColor: renk + "66", backgroundColor: dolu ? renk + "22" : "rgba(12,8,4,0.55)" }}>
    {icon ? <GameIcon name={icon} size={12} color={renk} /> : null}
    <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 12, lineHeight: 17, color: renk }}>{metin}</Text>
  </View>;
}

type Ton = "altin" | "kan" | "yalin" | "yesil";
const TON: Record<Ton, { kenar: string; zemin: string; basili: string; yazi: string }> = {
  altin: { kenar: "rgba(243,210,122,0.8)", zemin: C.gold, basili: C.goldDim, yazi: C.inkOnGold },
  kan: { kenar: "rgba(200,64,64,0.7)", zemin: "#3A1512", basili: "#57201A", yazi: "#F0A08E" },
  yesil: { kenar: "rgba(74,154,90,0.7)", zemin: "#16241A", basili: "#223828", yazi: "#8FCB9B" },
  yalin: { kenar: C.borderHi, zemin: C.card, basili: C.cardHi, yazi: C.parchment },
};
/** Tek satırlık düğme: basılınca koyulaşır ve hafifçe çöker, kapalıyken soluktur. */
export function Dugme({ metin, onPress, ton = "yalin", kapali, icon, style, etiket }: { metin: string; onPress: () => void; ton?: Ton; kapali?: boolean; icon?: string; style?: StyleProp<ViewStyle>; etiket?: string }) {
  const r = TON[ton]; const { rtl } = useI18n();
  return <Pressable accessibilityRole="button" accessibilityLabel={etiket || metin} accessibilityState={{ disabled: !!kapali }} disabled={kapali} onPress={onPress}
    style={({ pressed }) => [{ minHeight: 46, flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "center", gap: 7, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 7, borderWidth: 1.5, borderColor: kapali ? C.border : r.kenar, backgroundColor: kapali ? C.card : pressed ? r.basili : r.zemin, opacity: kapali ? 0.55 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
    {icon ? <GameIcon name={icon} size={15} color={kapali ? C.parchmentMuted : r.yazi} /> : null}
    <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 14, lineHeight: 19, color: kapali ? C.parchmentMuted : r.yazi, textAlign: "center" }}>{metin}</Text>
  </Pressable>;
}

/** Bilgi satırları: ikon + tek cümle. */
export function BilgiListesi({ satirlar }: { satirlar: { icon: string; metin: ReactNode }[] }) {
  const { rtl } = useI18n();
  return <View style={{ gap: 9 }}>
    {satirlar.map((x, i) => <View key={i} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "flex-start", gap: 9 }}>
      <View style={{ marginTop: 2 }}><GameIcon name={x.icon} size={15} color={C.goldDim} /></View>
      <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchmentDim, textAlign: rtl ? "right" : "left" }}>{x.metin}</Text>
    </View>)}
  </View>;
}
