// Kronikler Online'ın giriş ekranı: logo, vaat, Google ile giriş ya da kaldığın yerden devam; sağ üstte ayarlar.
// Geliştirici derlemesinde ayrıca sahte veriyle ilerleyen geliştirici oturumu görünür.
import { useRef, useState } from "react";
import { View, Text, TextInput, ScrollView, ActivityIndicator, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { useI18n } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { GameIcon } from "../../lib/icons";
import { hap } from "../../lib/haptics";
import { YasayanSahne } from "../../lib/yasayan-sahne";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi, useOnline } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { ONLINE_TEST_GIRIS, TEST_KOD_EN_AZ } from "../../lib/online/ayar";
import { genelHataMi, hataAnahtari, profilBelirsizMi } from "../../lib/online/hata";
import { googleAcik, googleIleGiris } from "../../lib/online/google";
import { AltinDugme, Bant, Cerceve, CizgiDugme, giris, Madalyon, Ornament, ONL, hiza, yon } from "../../lib/online/ui";

const SAHNE = require("../../assets/hero/genc_sonbahar.webp"); // akşam vakti hana inen kervan: herkesin buluştuğu kapı
const VAATLER = [
  { icon: "castle", key: "onl.g.vaat1" },
  { icon: "hourglass", key: "onl.g.vaat2" },
  { icon: "family", key: "onl.g.vaat3" },
] as const;

const LOGO_GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 10 };

function GirisEkran() {
  const router = useRouter();
  const { t, rtl } = useI18n();
  const ins = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const o = useOnline();
  const [testKod, setTestKod] = useState("");
  const [testHata, setTestHata] = useState<string | null>(null);
  const [testBekliyor, setTestBekliyor] = useState(false);
  const [testGoster, setTestGoster] = useState(false);
  const dar = W < 360;
  const agYok = o.hata === "ag_yok" || o.hata === "zaman_asimi";
  const [googleBekliyor, setGoogleBekliyor] = useState(false);
  const [googleHata, setGoogleHata] = useState<string | null>(null);
  // Çift dokunuş kilidi: hesap seçici açılırken ikinci basış ikinci giriş akışı başlatmasın.
  const googleKilit = useRef(false);
  const googleGiris = async () => {
    if (googleKilit.current) return;
    googleKilit.current = true;
    hap("tap");
    setGoogleHata(null);
    setGoogleBekliyor(true);
    try {
      const g = await googleIleGiris();
      if (g.tur === "tamam") {
        const s = await o.googleGiris(g.idToken);
        if (s.ok) { hap("success"); router.replace(s.deger.profilVar ? "/online/varis" : "/online/profil"); }
        else setGoogleHata(t(hataAnahtari(s.hata)));
      } else if (g.tur === "hata") setGoogleHata(t("onl.play.googleHata"));
    } catch {
      setGoogleHata(t("onl.play.googleHata"));
    } finally {
      googleKilit.current = false;
      setGoogleBekliyor(false);
    }
  };
  const testGiris = async () => {
    setTestBekliyor(true); setTestHata(null);
    let r: Awaited<ReturnType<typeof o.testGiris>>;
    try { r = await o.testGiris(testKod); }
    catch { setTestHata(t("onl.h.ag")); return; }
    finally { setTestBekliyor(false); }
    // Sunucu yanlış kodu "gecersiz_istek" ile döndürür; oyuncuya kuru hata yerine sıcak bir not gösterilir.
    if (!r.ok) { setTestHata(t(r.hata === "gecersiz_istek" ? "onl.g.testKodYanlis" : hataAnahtari(r.hata))); return; }
    hap("success"); router.replace(r.deger.profilVar ? "/online/varis" : "/online/profil");
  };
  // Profil okunamadıysa (bağlantı, sunucu) oyuncu yeni sanılmaz: düğme yeniden okur, profil kurma ekranına geçmez.
  const profilBelirsiz = profilBelirsizMi(o.oturum?.tur, !!o.profil, o.hata);
  const devam = () => profilBelirsiz ? void o.geriYukle() : router.push(o.profil ? "/online/varis" : "/online/profil");
  const gelistirici = () => { o.gelistiriciGiris(); router.push("/online/profil"); };

  const gorselBoy = Math.round(Math.max(H * 0.62, W * 1.12));
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: gorselBoy }}>
      <YasayanSahne source={SAHNE} width={W} height={gorselBoy} />
      {/* Logo gökyüzünde okunsun; kervan ve han kapısı açık kalsın; alt kenar zemine erisin */}
      <LinearGradient colors={["rgba(10,7,4,0.74)", "rgba(10,7,4,0.5)", "rgba(10,7,4,0)"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: ins.top + 190 }} />
      <LinearGradient colors={["rgba(13,10,6,0)", "rgba(13,10,6,0.5)", C.bg]} style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: Math.round(gorselBoy * 0.36) }} />
    </View>
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top + 6, paddingBottom: ins.bottom + 20, paddingHorizontal: 16 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: yon(rtl), alignItems: "center", justifyContent: "space-between", minHeight: 46 }}>
        {agYok ? <View accessible accessibilityLabel={t("onl.kb.baglantiYok")} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", backgroundColor: "rgba(14,10,6,0.8)" }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.emberSoft }} />
          <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1, color: C.parchmentDim }}>{t("onl.kb.baglantiYok")}</Text>
        </View> : <View />}
        <Pressable accessibilityRole="button" accessibilityLabel={t("settings.title")} onPress={() => { hap("tap"); router.push("/online/ayarlar"); }} style={{ width: 46, height: 46, alignItems: "center", justifyContent: "center" }}>
          <Madalyon icon="ayarlar" size={42} />
        </Pressable>
      </View>

      <Animated.View entering={giris(80)} accessible accessibilityRole="header" accessibilityLabel="Kronikler Online" style={{ alignItems: "center", marginTop: 2 }}>
        <Text style={[{ fontFamily: F.display, fontSize: dar ? 36 : 44, lineHeight: dar ? 46 : 56, letterSpacing: 1.5, color: C.goldBright }, LOGO_GOLGE]}>KRONİKLER</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: dar ? 34 : 48, height: 1, backgroundColor: "rgba(221,180,90,0.7)" }} />
          <Text style={[{ fontFamily: F.display, fontSize: 16, lineHeight: 22, letterSpacing: 7, marginRight: -7, color: C.parchment }, LOGO_GOLGE]}>ONLINE</Text>
          <View style={{ width: dar ? 34 : 48, height: 1, backgroundColor: "rgba(221,180,90,0.7)" }} />
        </View>
      </Animated.View>

      <View style={{ flexGrow: 1, minHeight: Math.max(dar ? 84 : 130, H * 0.2) }} />

      <Animated.Text entering={giris(160)} style={[{ fontFamily: F.display, fontSize: dar ? 21 : 24, lineHeight: dar ? 28 : 32, color: C.parchment, textAlign: "center" }, LOGO_GOLGE]}>{t("onl.g.baslik")}</Animated.Text>
      <Animated.View entering={giris(220)} style={{ alignItems: "center", marginVertical: 8 }}><Ornament size={16} /></Animated.View>
      {/* Tanıtım yalnız yeni gelene: oturumu olan oyuncu "Devam et"i kaydırmadan görür */}
      {o.oturum ? <View style={{ height: 8 }} /> : <>
        <Animated.Text entering={giris(280)} style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 23, color: C.parchmentDim, textAlign: "center", marginBottom: 16 }}>{t("onl.g.metin")}</Animated.Text>

        <Animated.View entering={giris(360)} style={{ flexDirection: yon(rtl), gap: 8, marginBottom: 16 }}>
          {VAATLER.map((v) => (
            <Cerceve key={v.key} radius={9} style={{ flex: 1 }} ic={{ alignItems: "center", paddingVertical: 11, paddingHorizontal: 6, gap: 7 }}>
              <Madalyon icon={v.icon} size={dar ? 32 : 36} />
              <Text style={{ fontFamily: F.serif, fontSize: dar ? 13 : 14, lineHeight: dar ? 17 : 18, color: C.parchment, textAlign: "center" }}>{t(v.key)}</Text>
            </Cerceve>
          ))}
        </Animated.View>
      </>}

      <Animated.View entering={giris(440)} style={{ gap: 10 }}>
        {o.hazir && !o.oturum && o.oturumNotu ? <Bant tur="bilgi" rtl={rtl} metin={t(o.oturumNotu === "kapatildi" ? "onl.hs.notKapatildi" : "onl.hs.notGecersiz")} /> : null}
        {!o.hazir ? (
          <View style={{ minHeight: 54, alignItems: "center", justifyContent: "center" }} accessibilityLabel={t("onl.yukleniyor")}>
            <ActivityIndicator color={C.goldBright} />
          </View>
        ) : o.oturum ? (
          <Cerceve ic={{ padding: 14, gap: 12 }}>
            <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 12 }}>
              <Madalyon icon={o.profil ? "house" : "karakter"} size={40} aktif />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.display, fontSize: 15, color: C.goldBright, textAlign: hiza(rtl) }}>{o.profil ? o.profil.ad : t("onl.g.oturumVar")}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t(o.profil ? "onl.g.devamProfil" : profilBelirsiz ? hataAnahtari(o.hata!) : "onl.g.devamYeni")}</Text>
              </View>
            </View>
            <AltinDugme etiket={t(profilBelirsiz ? "onl.yenidenDene" : "onl.g.devam")} icon="walk" rtl={rtl} bekliyor={o.islem === "geriYukle"} onPress={devam} />
            <CizgiDugme etiket={t("onl.g.cikis")} rtl={rtl} kucuk onPress={() => { void o.cikis(); }} />
          </Cerceve>
        ) : (
          <>
            {googleAcik() ? <>
              <AltinDugme etiket={t("onl.g.google")} icon="shield" rtl={rtl} bekliyor={googleBekliyor || o.islem === "giris"} kapali={googleBekliyor} onPress={() => void googleGiris()} />
              {googleHata ? <Bant metin={googleHata} rtl={rtl} /> : null}
            </> : <>
            <Pressable disabled accessibilityLabel={`${t("onl.g.google")} — ${t("onl.kb.googleYok")}`} accessibilityState={{ disabled: true }}
                style={{ minHeight: 54, borderRadius: 8, borderWidth: 1.5, borderColor: "rgba(201,162,78,0.45)", backgroundColor: "rgba(238,223,194,0.1)", flexDirection: yon(rtl), alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 14 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(238,223,194,0.22)", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchmentDim }}>G</Text>
                </View>
                <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.display, fontSize: dar ? 13 : 14.5, letterSpacing: rtl || dar ? 0 : 1, color: C.parchmentDim }}>{t("onl.g.google")}</Text>
              </Pressable>
              <View style={{ flexDirection: yon(rtl), alignItems: "center", justifyContent: "center", gap: 7 }}>
                <GameIcon name="hourglass" size={14} color={C.parchmentMuted} />
                <Text style={{ flexShrink: 1, fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: C.parchmentMuted, textAlign: "center" }}>{t("onl.kb.googleYok")}</Text>
              </View>
            </>}
          </>
        )}
        {ONLINE_TEST_GIRIS && !o.oturum ? <View style={{ marginTop: 8, borderRadius: 10, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(201,162,78,0.5)", backgroundColor: "rgba(14,10,6,0.78)", padding: 13, gap: 9 }}>
          <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.g.testGiris")}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.g.testNot")}</Text>
          <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
            <TextInput value={testKod} onChangeText={setTestKod} autoCapitalize="none" autoCorrect={false} secureTextEntry={!testGoster} maxLength={128}
              placeholder={t("onl.g.testKod")} placeholderTextColor={C.parchmentMuted} accessibilityLabel={t("onl.g.testKod")}
              style={{ flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", borderRadius: 8, paddingHorizontal: 12, color: C.parchment, fontFamily: F.display, textAlign: hiza(rtl) }} />
            <Pressable accessibilityRole="button" accessibilityLabel={t(testGoster ? "onl.g.testKodGizle" : "onl.g.testKodGoster")} onPress={() => { hap("tap"); setTestGoster((g) => !g); }}
              style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,162,78,0.45)", backgroundColor: pressed ? "rgba(201,162,78,0.22)" : "rgba(201,162,78,0.1)", alignItems: "center", justifyContent: "center" })}>
              <GameIcon name={testGoster ? "hood" : "sun"} size={20} color={C.goldBright} />
            </Pressable>
          </View>
          {testHata ? <Bant metin={testHata} rtl={rtl} /> : null}
          <AltinDugme etiket={t("onl.g.testGiris")} icon="key-round" rtl={rtl} bekliyor={testBekliyor} kapali={testBekliyor || testKod.trim().length < TEST_KOD_EN_AZ} onPress={() => void testGiris()} />
        </View> : null}
        {genelHataMi(o.hata) && !profilBelirsiz ? <Bant metin={t(hataAnahtari(o.hata))} rtl={rtl} eylem={t("onl.yenidenDene")} onEylem={() => { void o.geriYukle(); }} /> : null}
      </Animated.View>

      {o.gelistiriciAcik && !o.oturum ? (
        <Animated.View entering={giris(520)} style={{ marginTop: 22, borderRadius: 10, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(111,160,192,0.6)", backgroundColor: "rgba(10,16,22,0.78)", padding: 13, gap: 10 }}>
          <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
            <GameIcon name="cog" size={16} color={C.frost} />
            <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1.5, color: C.frost }}>{t("onl.g.gelistirici")}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: "rgba(111,160,192,0.35)" }} />
          </View>
          <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.g.gelistiriciMetin")}</Text>
          <Pressable accessibilityLabel={t("onl.g.gelistiriciDugme")} onPress={() => { hap("tap"); gelistirici(); }}
            style={({ pressed }) => ({ minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: C.frost, backgroundColor: pressed ? "rgba(111,160,192,0.28)" : "rgba(111,160,192,0.14)", flexDirection: yon(rtl), alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 12 })}>
            <GameIcon name="compass" size={17} color={C.frost} />
            <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 13.5, letterSpacing: rtl ? 0 : 1, color: C.parchment, textAlign: "center" }}>{t("onl.g.gelistiriciDugme")}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </ScrollView>
  </View>;
}

export default function OnlineGiris() {
  return onlineEkranAcik() ? <OnlineKapisi><GirisEkran /></OnlineKapisi> : <OnlineYakinda />;
}
