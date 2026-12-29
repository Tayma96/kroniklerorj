// Kronikler Online ayarları: dil, ses, titreşim, sade mod; yardım, belgeler, emeği geçenler ve öbür oyunun mağaza satırı.
// Oturum istemez: giriş ekranından ve Ben sekmesinden açılır. Hesap işlemleri Ben sekmesindedir (karakter.tsx).
import { useEffect, useState } from "react";
import { Linking, ScrollView, Switch, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { GameIcon } from "../../lib/icons";
import { useI18n } from "../../lib/i18n";
import { LANGS } from "../../lib/locale-data";
import { hap, isHapticsEnabled, setHapticsEnabled } from "../../lib/haptics";
import { isReduceMotion, setReduceMotion } from "../../lib/perf";
import { isAmbianceEnabled, isMusicEnabled, isSoundEnabled, playTap, setAmbianceEnabled, setMusicEnabled, setSoundEnabled, subscribeAudioPreferences } from "../../lib/sound";
import { C, F } from "../../lib/theme";
import { MagazaSatiri, oburOyunVar } from "../../lib/magaza-satiri";
import { GIZLILIK_URL, KOSULLAR_URL } from "../../lib/online/ayar";
import { Bant, Bolum, Cerceve, GeriDugme, Ok, Sahne, geriGit, hiza, yon } from "../../lib/online/ui";

const SAHNE = require("../../assets/arka/mahalle_sokak.webp");

function Anahtar({ ad, alt, acik, degis, rtl, son }: { ad: string; alt: string; acik: boolean; degis: (v: boolean) => void; rtl: boolean; son?: boolean }) {
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 9, borderBottomWidth: son ? 0 : 1, borderBottomColor: "rgba(201,162,78,0.18)" }}>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{ad}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{alt}</Text>
    </View>
    <Switch accessibilityLabel={ad} value={acik} onValueChange={degis} trackColor={{ false: C.cardHi, true: "rgba(221,180,90,0.6)" }} thumbColor={acik ? C.goldBright : C.parchmentMuted} />
  </View>;
}

function Satir({ icon, ad, alt, onPress, rtl, son, rol = "button" }: { icon: string; ad: string; alt?: string; onPress: () => void; rtl: boolean; son?: boolean; rol?: "button" | "link" }) {
  return <Pressable accessibilityRole={rol} accessibilityLabel={alt ? `${ad}: ${alt}` : ad} onPress={() => { hap("tap"); onPress(); }}
    style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12, minHeight: 54, paddingVertical: 8, borderBottomWidth: son ? 0 : 1, borderBottomColor: "rgba(201,162,78,0.18)" }}>
    <GameIcon name={icon} size={18} color={C.gold} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{ad}</Text>
      {alt ? <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{alt}</Text> : null}
    </View>
    <Ok ileri rtl={rtl} size={13} color={C.goldDim} />
  </Pressable>;
}

export default function OnlineAyarlar() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { t, lang, setLang, rtl } = useI18n();
  const [ses, setSes] = useState(isSoundEnabled());
  const [muzik, setMuzik] = useState(isMusicEnabled());
  const [ortam, setOrtam] = useState(isAmbianceEnabled());
  const [titresim, setTitresim] = useState(isHapticsEnabled());
  const [sade, setSade] = useState(isReduceMotion());
  const [acilmadi, setAcilmadi] = useState(false);
  useEffect(() => {
    const oku = () => { setSes(isSoundEnabled()); setMuzik(isMusicEnabled()); setOrtam(isAmbianceEnabled()); };
    oku();
    return subscribeAudioPreferences(oku);
  }, []);
  const belge = (url: string) => { setAcilmadi(false); if (!url) setAcilmadi(true); else Linking.openURL(url).catch(() => setAcilmadi(true)); };
  const surum = Constants.expoConfig?.version;

  return <Sahne gorsel={SAHNE} oran={0.34}>
    <ScrollView contentContainerStyle={{ paddingTop: ins.top + 6, paddingBottom: ins.bottom + 28, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, marginBottom: 6 }}>
        <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online")} />
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 22, lineHeight: 30, color: C.goldBright, textAlign: hiza(rtl) }}>{t("settings.title")}</Text>
      </View>

      <Bolum metin={t("menu.language")} rtl={rtl} ust={12} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 8 }}>
        {LANGS.map((l) => {
          const secili = l.code === lang;
          return <Pressable key={l.code} accessibilityRole="radio" accessibilityLabel={l.label} accessibilityState={{ checked: secili, selected: secili }} onPress={() => { hap("selection"); setLang(l.code); }}
            style={{ flexGrow: 1, flexBasis: "30%", minHeight: 48, borderRadius: 8, borderWidth: 1.5, borderColor: secili ? C.goldBright : "rgba(168,130,63,0.6)", backgroundColor: secili ? "rgba(42,31,19,0.95)" : "rgba(14,10,6,0.82)", alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 21, color: secili ? C.goldBright : C.parchment }}>{l.label}</Text>
          </Pressable>;
        })}
      </View>

      <View style={{ height: 14 }} />
      <Cerceve ic={{ paddingHorizontal: 14, paddingVertical: 4 }}>
        <Anahtar rtl={rtl} ad={t("settings.sound")} alt={t("settings.soundDesc")} acik={ses} degis={(v) => { setSes(v); void setSoundEnabled(v).then(() => { if (v) playTap(); }); }} />
        <Anahtar rtl={rtl} ad={t("settings.music")} alt={t("settings.musicSceneDesc")} acik={muzik} degis={(v) => { setMuzik(v); void setMusicEnabled(v); }} />
        <Anahtar rtl={rtl} ad={t("settings.ambiance")} alt={t("settings.ambianceDesc")} acik={ortam} degis={(v) => { setOrtam(v); void setAmbianceEnabled(v); }} />
        <Anahtar rtl={rtl} ad={t("settings.haptics")} alt={t("settings.hapticsDesc")} acik={titresim} degis={(v) => { setTitresim(v); void setHapticsEnabled(v).then(() => { if (v) hap("selection"); }); }} />
        <Anahtar rtl={rtl} ad={t("settings.perf")} alt={t("settings.perfDesc")} acik={sade} degis={(v) => { setSade(v); void setReduceMotion(v); }} son />
      </Cerceve>

      <Bolum metin={t("onl.kb.bilgi")} rtl={rtl} />
      <Cerceve ic={{ paddingHorizontal: 14, paddingVertical: 4 }}>
        <Satir rtl={rtl} icon="book" ad={t("settings.sss")} alt={t("onl.kb.sssAlt")} onPress={() => router.push("/online/sss")} />
        <Satir rtl={rtl} rol="link" icon="shield" ad={t("onl.play.gizlilik")} onPress={() => belge(GIZLILIK_URL)} />
        <Satir rtl={rtl} rol="link" icon="scroll" ad={t("onl.play.kosullar")} onPress={() => belge(KOSULLAR_URL)} />
        <Satir rtl={rtl} icon="star" ad={t("scr.emek")} alt={t("settings.emekDesc")} onPress={() => router.push("/online/emek")} son />
      </Cerceve>
      {acilmadi ? <View style={{ marginTop: 10 }}><Bant metin={t("onl.play.baglantiAcilmadi")} rtl={rtl} /></View> : null}

      {oburOyunVar ? <View style={{ marginTop: 16 }}><MagazaSatiri /></View> : null}
      <Text style={{ marginTop: 18, fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted, textAlign: "center" }}>Kronikler Online{surum ? ` · v${surum}` : ""}</Text>
    </ScrollView>
  </Sahne>;
}
