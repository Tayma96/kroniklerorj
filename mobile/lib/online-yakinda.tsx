// Sunucu adresi olmayan derlemede çevrimiçi ekranların yerine geçer: dünya yok, ayarlar ve yardım yine açıktır.
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "./i18n";
import { C, F } from "./theme";
import { CizgiDugme, Madalyon, Ornament, Sahne } from "./online/ui";

const SAHNE = require("../assets/arka/mahalle_sokak.webp");

export function OnlineYakinda() {
  const router = useRouter();
  const { t, rtl } = useI18n();
  const ins = useSafeAreaInsets();
  return <Sahne gorsel={SAHNE} oran={0.6}>
    <View style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: ins.bottom + 40 }}>
      <Madalyon icon="compass" size={52} />
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 24, lineHeight: 32, color: C.parchment, textAlign: "center" }}>{t("onl.kb.kapaliBaslik")}</Text>
      <Ornament />
      <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 24, color: C.parchmentDim, textAlign: "center", marginBottom: 10 }}>{t("onl.kb.kapaliMetin")}</Text>
      <View style={{ alignSelf: "stretch" }}><CizgiDugme etiket={t("settings.title")} icon="ayarlar" rtl={rtl} onPress={() => router.push("/online/ayarlar")} /></View>
    </View>
  </Sahne>;
}
