import { PageHeader } from "../../lib/ui";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { View, Text, Alert, Switch, ScrollView, Share, TextInput, Linking } from "react-native";
import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { useGame, exportSaveText } from "../../lib/store";
import { useI18n } from "../../lib/i18n";
import { LANGS } from "../../lib/locale-data";
import { isSoundEnabled, setSoundEnabled, isMusicEnabled, setMusicEnabled, isAmbianceEnabled, setAmbianceEnabled, subscribeAudioPreferences, playTap } from "../../lib/sound";
import { isHapticsEnabled, setHapticsEnabled, hap } from "../../lib/haptics";
import { isOgreticiEnabled, setOgreticiEnabled, loadOgreticiSetting } from "../../lib/ogretici";
import { BackLabel, ScreenFresk } from "../../lib/ui";
import { isReduceMotion, setReduceMotion } from "../../lib/perf";
import { C, F } from "../../lib/theme";
import { GameIcon } from "../../lib/icons";
import { oturumOzeti, oturumSil, OturumOzeti } from "../../lib/oturum";
import { buyuk } from "../../lib/ad-bicim";

// Tam politika adresi (derlemede verilirse); yoksa kısa metin ekranda açılır.
const GIZLILIK_URL = (process.env.EXPO_PUBLIC_GIZLILIK_URL ?? "").trim();

// Oturum kaydındaki ekran adı → ekranın kendi başlığı
const EKRAN_ADI: Record<string, string> = { index: "tab.home", karakter: "tab.character", iliskiler: "tab.relations", menu: "tab.menu", copcatan: "cc.title" };

export default function Ayarlar() {
  const insets = useSafeAreaInsets(); const router = useRouter();
  const { state, resetGame, importSave } = useGame();
  const { t, lang, setLang, rtl } = useI18n();
  const [gizlilik, setGizlilik] = useState(false);
  const [sound, setSound] = useState(isSoundEnabled());
  const toggleSound = async (v: boolean) => { setSound(v); await setSoundEnabled(v); if (v) playTap(); };
  const [music, setMusicState] = useState(isMusicEnabled());
  const toggleMusic = async (v: boolean) => { setMusicState(v); await setMusicEnabled(v); };
  const [ambiance, setAmbiance] = useState(isAmbianceEnabled());
  useEffect(() => {
    const refresh = () => { setSound(isSoundEnabled()); setMusicState(isMusicEnabled()); setAmbiance(isAmbianceEnabled()); };
    refresh(); return subscribeAudioPreferences(refresh);
  }, []);
  const toggleAmbiance = async (v: boolean) => { setAmbiance(v); await setAmbianceEnabled(v); };
  const [haptics, setHaptics] = useState(isHapticsEnabled());
  const toggleHaptics = async (v: boolean) => { setHaptics(v); await setHapticsEnabled(v); if (v) hap("selection"); };
  const [reduceM, setReduceM] = useState(isReduceMotion());
  const [ogretici, setOgretici] = useState(isOgreticiEnabled());
  useEffect(() => { let on = true; loadOgreticiSetting().then((v) => { if (on) setOgretici(v); }).catch(() => {}); return () => { on = false; }; }, []);
  const toggleOgretici = async (v: boolean) => { setOgretici(v); await setOgreticiEnabled(v); };
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [oturum, setOturum] = useState<OturumOzeti | null>(null);
  useEffect(() => { oturumOzeti().then(setOturum).catch(() => {}); }, []);
  const ekranAdi = (ad: string) => t(EKRAN_ADI[ad] || "scr." + ad);
  const [restoreText, setRestoreText] = useState("");
  const doRestore = () => {
    const raw = restoreText.trim(); if (!raw) return;
    Alert.alert(t("settings.restore"), t("settings.restoreWarn"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: "✓", style: "destructive", onPress: async () => {
        const ok = await importSave(raw);
        if (ok) { hap("success"); setRestoreOpen(false); setRestoreText(""); Alert.alert(t("settings.restore"), t("settings.restoreOk")); }
        else { hap("warning"); Alert.alert(t("settings.restore"), t("settings.restoreBad")); }
      } },
    ]);
  };
  const toggleReduceM = async (v: boolean) => { setReduceM(v); await setReduceMotion(v); };
  const reset = () => Alert.alert(t("settings.newLife"), t("settings.reset"), [
    { text: t("common.cancel"), style: "cancel" },
    { text: "✓", style: "destructive", onPress: async () => { try { await resetGame(); router.replace("/yeni-oyun"); } catch {} } },
  ]);
  return (
    <ScreenFresk style={{ paddingTop: insets.top }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 }}>
        <Pressable accessibilityLabel={t("common.back")} onPress={() => router.back()}><BackLabel /></Pressable>
        
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}>
        <PageHeader title={t("settings.title")} />
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", marginBottom: 18 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: C.goldDim, opacity: 0.6 }} />
          <View style={{ width: 6, height: 6, backgroundColor: C.gold, transform: [{ rotate: "45deg" }], marginHorizontal: 8 }} />
          <View style={{ flex: 1, height: 1, backgroundColor: C.goldDim, opacity: 0.6 }} />
        </View>
        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 18 }}>
          <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchmentMuted }}>{buyuk(t("settings.generation"), lang)}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, marginTop: 4 }}>{state?.player.generation || 1}.</Text>
        </View>

        {/* Nasıl Oynanır / SSS */}
        <Pressable onPress={() => { hap("tap"); router.push("/oyun/sss"); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <GameIcon name="haberler" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.sss")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.sssDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>
        </Pressable>

        {/* Açılışı yeniden izle: Küllerin Mirası sinematiği */}
        <Pressable onPress={() => { hap("tap"); router.push("/sinematik"); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 14 }}>
          <GameIcon name="scroll" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("sin.izle")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("sin.izleDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>
        </Pressable>
        {/* Emeği Geçenler: üçüncü taraf atıfları ve lisanslar (CC BY simgeler, OFL yazı tipleri, YZ görselleri) */}
        <Pressable onPress={() => { hap("tap"); router.push("/oyun/emek"); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 14 }}>
          <GameIcon name="scroll" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("scr.emek")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.emekDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>
        </Pressable>
        {/* Gizlilik politikası: adres varsa tarayıcıda açılır; yoksa ya da açılamazsa kısa metin burada görünür */}
        <Pressable accessibilityState={{ expanded: gizlilik }} onPress={() => { hap("tap"); if (gizlilik || !GIZLILIK_URL) setGizlilik((v) => !v); else Linking.openURL(GIZLILIK_URL).catch(() => setGizlilik(true)); }} style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: gizlilik ? 8 : 14 }}>
          <GameIcon name="scroll" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.privacy")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.privacyDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{gizlilik ? "×" : "›"}</Text>
        </Pressable>
        {gizlilik && <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 14 }}>
          <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 22, color: C.parchment, writingDirection: rtl ? "rtl" : "ltr" }}>{t("settings.privacyText")}</Text>
        </View>}

        {/* Dil */}
        <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.gold, marginBottom: 8 }}>{buyuk(t("menu.language"), lang)}</Text>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
          {LANGS.map((l) => {
            const active = l.code === lang;
            return (
              <Pressable key={l.code} accessibilityState={{ selected: active }} onPress={() => setLang(l.code)} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 5, borderWidth: 1, borderColor: active ? "rgba(201,168,76,0.7)" : C.border, backgroundColor: active ? "#2E2413" : C.card }}>
                <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.gold }}>{l.code.toUpperCase()}</Text>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: active ? C.gold : C.parchment }}>{l.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.sound")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.soundDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.sound")} value={sound} onValueChange={toggleSound} trackColor={{ false: "#3a2f1c", true: "rgba(201,168,76,0.6)" }} thumbColor={sound ? C.gold : "#8a7a55"} />
        </View>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.music")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.musicSceneDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.music")} value={music} onValueChange={toggleMusic} trackColor={{ false: "#3a2f1c", true: "rgba(201,168,76,0.6)" }} thumbColor={music ? C.gold : "#8a7a55"} />
        </View>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.ambiance")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.ambianceDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.ambiance")} value={ambiance} onValueChange={toggleAmbiance} trackColor={{ false: C.borderHi, true: C.gold }} thumbColor={ambiance ? C.goldBright : C.parchmentMuted} />
        </View>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.haptics")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.hapticsDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.haptics")} value={haptics} onValueChange={toggleHaptics} trackColor={{ false: "#3a2f1c", true: "rgba(201,168,76,0.6)" }} thumbColor={haptics ? C.gold : "#8a7a55"} />
        </View>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.perf")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.perfDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.perf")} value={reduceM} onValueChange={toggleReduceM} trackColor={{ false: "#3a2f1c", true: "rgba(201,168,76,0.6)" }} thumbColor={reduceM ? C.gold : "#8a7a55"} />
        </View>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.tutorial")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.tutorialDesc")}</Text>
          </View>
          <Switch accessibilityLabel={t("settings.tutorial")} value={ogretici} onValueChange={toggleOgretici} trackColor={{ false: "#3a2f1c", true: "rgba(201,168,76,0.6)" }} thumbColor={ogretici ? C.gold : "#8a7a55"} />
        </View>
        {/* Kayıt yedeği: ham kayıt JSON'unu paylaş — tek offline kayıt cihazla birlikte kaybolmasın */}
        <Pressable onPress={async () => { hap("tap"); const j = await exportSaveText(); if (j) Share.share({ message: j }).catch(() => {}); else Alert.alert(t("settings.backup"), t("settings.backupNone")); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <GameIcon name="scroll" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.backup")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.backupDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>
        </Pressable>
        {/* Yedeği geri yükle: dışa aktarılan JSON yapıştırılır → doğrulanır → onayla mevcut kaydın üstüne yazılır */}
        <Pressable onPress={() => { hap("tap"); setRestoreOpen((v) => !v); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: restoreOpen ? 8 : 16 }}>
          <GameIcon name="scroll" size={20} color={C.gold} />
          <View style={{ flex: 1, paddingHorizontal: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("settings.restore")}</Text>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("settings.restoreDesc")}</Text>
          </View>
          <Text style={{ fontFamily: F.display, fontSize: 16, color: C.goldDim }}>{restoreOpen ? "×" : "›"}</Text>
        </Pressable>
        {restoreOpen && (
          <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 12, marginBottom: 16 }}>
            <TextInput accessibilityLabel={t("settings.restorePaste")} value={restoreText} onChangeText={setRestoreText} multiline placeholder={t("settings.restorePaste")} placeholderTextColor={C.parchmentMuted}
              style={{ minHeight: 90, maxHeight: 160, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 10, color: C.parchment, fontFamily: F.serif, fontSize: 15, textAlignVertical: "top" }} />
            <Pressable disabled={!restoreText.trim()} onPress={doRestore} style={{ marginTop: 10, paddingVertical: 11, borderRadius: 5, borderWidth: 1, alignItems: "center", borderColor: restoreText.trim() ? "rgba(201,168,76,0.6)" : C.border, backgroundColor: restoreText.trim() ? "rgba(201,168,76,0.12)" : C.bg }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: restoreText.trim() ? C.gold : C.parchmentMuted }}>{t("settings.restoreGo")}</Text>
            </Pressable>
          </View>
        )}
        {/* Oturum kaydı: yalnız bu cihazda; gerçek oyuncu testinde nerede takıldığını gösterir (TASARIM_PUSULASI Faz 4) */}
        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 16 }}>
          <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchment }}>{t("oturum.baslik")}</Text>
          <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t("oturum.not")}</Text>
          {!oturum || !oturum.n ? (
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentDim, marginTop: 10 }}>{t("oturum.bos")}</Text>
          ) : (
            <View style={{ marginTop: 10, gap: 5 }}>
              {([["oturum.n", oturum.n], ["oturum.sure", oturum.sureDk], ["oturum.ilk", oturum.ilkEylemSn ?? "—"], ["oturum.eylem", oturum.eylem], ["oturum.dk", oturum.dkBasinaEylem], ["oturum.ay", oturum.ay]] as [string, number | string][]).map(([k, v]) => (
                <View key={k} style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between" }}>
                  <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>{t(k)}</Text>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment }}>{v}</Text>
                </View>
              ))}
              {([["oturum.ekran", oturum.ekranlar], ["oturum.birak", oturum.birakilan]] as [string, [string, number][]][]).filter(([, l]) => l.length).map(([k, l]) => (
                <Text key={k} style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t(k)}: {l.map(([ad, n]) => `${ekranAdi(ad)} (${n})`).join(" · ")}</Text>
              ))}
              <Pressable onPress={() => { hap("tap"); oturumSil().then(() => oturumOzeti().then(setOturum)); }} style={{ alignSelf: "flex-start", marginTop: 8, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 5, borderWidth: 1, borderColor: C.border }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.parchmentMuted }}>{t("oturum.sil")}</Text>
              </Pressable>
            </View>
          )}
        </View>
        <Pressable onPress={reset} style={{ paddingVertical: 14, borderRadius: 5, borderWidth: 1, borderColor: "rgba(200,64,64,0.4)", backgroundColor: "rgba(200,64,64,0.08)", alignItems: "center" }}>
          <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.blood }}>{t("settings.newLife")}</Text>
        </Pressable>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, textAlign: "center", marginTop: 24 }}>Kronikler: Küllerin Mirası · v{Constants.expoConfig?.version || "1.0.0"}</Text>
      </ScrollView>
    </ScreenFresk>
  );
}
