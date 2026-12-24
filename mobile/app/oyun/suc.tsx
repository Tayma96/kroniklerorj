// Suç: ilk bakışta tek ana kart (zindan / son iş / ortağın sözü / ayın fırsatı) ve tek ana düğme; gerisi kapalı başlıklarda.
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { useEffect, useState } from "react";
import { BackHandler, Platform, View, Text, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useRouter } from "expo-router";
import { useGame } from "../../lib/store";
import { IPUCU_BIT, crimeBlock, crimeHeat, diceBigStake, fenceHotGoods, inJail, karaBorsa, ortakBilgisi, playDice, sabikaLeke, tovbeKalan, underworldStanding, underworldTier, UNDERWORLD_TIERS } from "../../lib/game";
import { C, F } from "../../lib/theme";
import { applyParams, useI18n } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { BackLabel, PageHeader, ScreenFresk } from "../../lib/ui";
import { DurusmaSahnesi, FirsatKarti, IsListesi, Kart, KararSatiri, Katlan, KesintiSahnesi, Metin, OrtakBolumu, OrtakSozu, SicilBolumu, SonucIcerik, ZindanKarti, useSuc } from "../../lib/suc-ui";
import { useSucSes } from "../../lib/suc-ses";
import { AgacGorunumu } from "../../lib/suc-agac-ui";
import { agacPuan } from "../../lib/suc-agac";

type Bolum = "son" | "isler" | "ortak" | "sicil" | "zar";

export default function Suc() {
  const { state } = useGame();
  return state ? <SucEkrani /> : <View style={{ flex: 1, backgroundColor: C.bg }} />;
}
function SucEkrani() {
  const insets = useSafeAreaInsets(); const router = useRouter(); const { state, apply, t, P, yz, lang } = useSuc();
  const [acik, setAcik] = useState<Bolum | null>(null); const ac = (b: Bolum) => setAcik((x) => (x === b ? null : b)); const [agac, setAgac] = useState(false);
  const odak = useIsFocused(); // sekme ekranı kaldırılmaz: arkada açık kalan ağaç başka ekranın geri tuşunu yutmasın
  useEffect(() => { if (!agac || !odak || Platform.OS === "web") return; const h = BackHandler.addEventListener("hardwareBackPress", () => { setAgac(false); return true; }); return () => h.remove(); }, [agac, odak]);
  const p = state.player; const heat = crimeHeat(p), leke = sabikaLeke(p, state.turn), son = p.suc_son, tier = underworldTier(p); const jailed = inJail(p);
  const sonra = tier < UNDERWORLD_TIERS.length - 1 ? P("uw.next", [UNDERWORLD_TIERS[tier + 1] - underworldStanding(p), t("uw.tier" + (tier + 1))]) : "";
  const taze = !!son && (son.g ?? son.t) === state.turn; const o = ortakBilgisi(state, lang); const blok = crimeBlock(state, "yankesicilik");
  const durum = tovbeKalan(state) > 0 ? t("suc.durum.tovbe") : [P("suc.durum", [t("uw.tier" + tier), heat]), p.crime_case ? t("suc.durum.dosya") : "", leke ? P("suc.durum.sicil", [leke]) : ""].filter(Boolean).join(" · ");
  useSucSes({ zindan: jailed, yakalandi: state.pendingScene?.kind === "crime", is: son ? `${son.t}:${son.is}:${son.yol}` : null, basarili: !!son && (son.son === "basari" || (son.kaz || 0) > 0) });
  const ilk = !((state.ipucu || 0) & IPUCU_BIT.suc) && !p.dead; const hot = p.hotGoods || 0;
  const ana = p.dead ? null : jailed ? "zindan" : taze ? "son" : p.suc_kart ? "soz" : blok ? "bos" : "firsat";
  return (
    <ScreenFresk style={{ paddingTop: insets.top }} sahne={jailed ? "zindan" : "mahzen"} gerilim={state.pendingScene ? 1 : jailed ? 0 : heat / 100}>
      <View style={{ paddingHorizontal: 14, paddingVertical: 12 }}><Pressable onPress={() => (agac ? setAgac(false) : router.back())}><BackLabel /></Pressable></View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: insets.bottom + 90 }}>
        <PageHeader kicker={t("scr.suc")} title={t(agac ? "suc.bas.agac" : "scr.suc")} sub={p.age < 13 ? t("suc.tooYoung") : agac ? undefined : durum} />
        {agac && <AgacGorunumu />}
        {p.age >= 13 && !agac && <>
          {ilk && <Kart><Metin tone={C.parchment}>{t("suc.ilk")}</Metin><Metin>{t("suc.ilk.2")}</Metin><KararSatiri ad={t("suc.ilk.tamam")} onPress={() => apply((s) => ({ ...s, ipucu: (s.ipucu || 0) | IPUCU_BIT.suc }))} /></Kart>}
          {ana === "zindan" && <ZindanKarti />}
          {ana === "son" && <Kart ton={C.goldDim}><SonucIcerik /></Kart>}
          {ana === "soz" && <OrtakSozu />}
          {ana === "bos" && blok && !state.pendingScene && <Kart><Metin tone={C.parchment}>{P("suc.kapali." + blok, [tovbeKalan(state)])}</Metin></Kart>}
          {ana === "firsat" && <FirsatKarti />}
          {hot > 0 && <KararSatiri ad={`${t("crime.fence")} · ${P("suc.mal.akce", [hot])}`} alt={P("suc.mal.d", [yz(karaBorsa(state).oran), yz(karaBorsa(state).risk)])} neden={jailed ? t("suc.kapali.zindan") : undefined} onPress={() => apply(fenceHotGoods)} />}
          <View style={{ height: hot > 0 ? 12 : 0 }} />
          {son && ana !== "son" && <Katlan icon="scroll" baslik={t("suc.bas.son")} ozet={P("suc.son." + son.son)} acik={acik === "son"} onPress={() => ac("son")}><SonucIcerik /></Katlan>}
          {!jailed && <Katlan icon="hood" baslik={t("suc.bas.isler")} acik={acik === "isler"} onPress={() => ac("isler")}><IsListesi /></Katlan>}
          {p.age >= 18 && <Katlan icon="family" baslik={t("suc.bas.ortak")} ozet={o ? o.ad : t("suc.oz.ortakYok")} acik={acik === "ortak"} onPress={() => ac("ortak")}>{p.suc_kart && ana !== "soz" ? <OrtakSozu /> : null}<OrtakBolumu /></Katlan>}
          {(p.suc_agac?.m.length || 0) > 0 && !p.dead && <Katlan icon="compass" baslik={t("suc.bas.agac")} ozet={agacPuan(p.suc_agac) ? P("suc.oz.puan", [agacPuan(p.suc_agac)]) : P("suc.oz.acik", [p.suc_agac!.d.length])} acik={false} onPress={() => setAgac(true)}>{null}</Katlan>}
          <Katlan icon="scales" baslik={t("suc.bas.sicil")} ozet={heat < 20 && !leke && !p.crime_case ? t("suc.oz.temiz") : undefined} acik={acik === "sicil"} onPress={() => ac("sicil")}>{!!sonra && <Metin size={14}>{sonra}</Metin>}<SicilBolumu /></Katlan>
          {p.age >= 16 && !jailed && <Katlan icon="coins" baslik={t("suc.bas.zar")} acik={acik === "zar"} onPress={() => ac("zar")}><ZarMasasi /></Katlan>}
        </>}
      </ScrollView>
      <KesintiSahnesi />
      <DurusmaSahnesi />
    </ScreenFresk>
  );
}
function ZarMasasi() {
  const { rtl } = useI18n();
  const { state, apply, t } = useSuc(); const played = state.player.gamble_turn === state.turn, jailed = inJail(state.player);
  return (
    <View>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{t(played ? "dice.done" : "dice.desc")}</Text>
      <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.goldDim, marginTop: 9 }}>{t("isl.zar.kucukBaslik")}</Text>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 5 }}>
        {[10, 25, 50].map((bet) => {
          const dis = played || jailed || state.player.money < bet;
          return (
            <Pressable key={bet} disabled={dis} accessibilityRole="button" accessibilityState={{ disabled: dis }} accessibilityLabel={`${t("isl.zar.kucukBaslik")}: ${applyParams(t("dice.btn"), [bet])}`} onPress={() => { hap("advance"); apply((s) => playDice(s, bet)); }} style={{ flex: 1, minHeight: 44, justifyContent: "center", paddingVertical: 10, borderRadius: 5, borderWidth: 1, borderColor: C.goldDim, backgroundColor: C.surface, alignItems: "center", opacity: dis ? 0.4 : 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.gold }}>{applyParams(t("dice.btn"), [bet])}</Text>
            </Pressable>
          );
        })}
      </View>
      {/* F5: büyük masa — bahis dört kat, kayıpta kavga sık ve eksik kalan veresiye borç olur (EV yine eksi) */}
      <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 1, color: C.ember, marginTop: 9 }}>{t("isl.zar.buyukBaslik")}</Text>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 14, color: C.parchmentMuted, marginTop: 2 }}>{t("isl.zar.buyukAcik")}</Text>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 5 }}>
        {[25, 50].map((bet) => {
          const stake = diceBigStake(bet);
          const dis = played || jailed || state.player.money < Math.ceil(stake / 2);
          return (
            <Pressable key={bet} disabled={dis} accessibilityRole="button" accessibilityState={{ disabled: dis }} accessibilityLabel={`${t("isl.zar.buyukBaslik")}: ${applyParams(t("isl.zar.buyukBtn"), [stake])}`} onPress={() => { hap("advance"); apply((s) => playDice(s, bet, true)); }} style={{ flex: 1, minHeight: 44, justifyContent: "center", paddingVertical: 10, borderRadius: 5, borderWidth: 1, borderColor: C.ember, backgroundColor: C.surface, alignItems: "center", opacity: dis ? 0.4 : 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.ember }}>{applyParams(t("isl.zar.buyukBtn"), [stake])}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
