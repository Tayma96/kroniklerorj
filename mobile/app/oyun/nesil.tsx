import { useCallback, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { useGame } from "../../lib/store";
import { EDU_TRACKS, INVESTMENTS, addDowry, eduLevel, favorChild, investInChild, setChildEducation, varisAdayDetaylari, yasayanEvlatAdlari } from "../../lib/game";
import { GameIcon } from "../../lib/icons";
import { C, F } from "../../lib/theme";
import { useI18n, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { BackLabel, PageHeader, Portre, ScreenFresk } from "../../lib/ui";
import { DevirToreni, adayKisi } from "../../lib/sayfa/toren/toren";
import { useTamEkran } from "../../lib/tam-ekran";

/** Kapanmış hayatta devir töreni, yaşayan hayatta evlat yatırımı. Tören başladıysa vâris başa geçse de sonuna kadar sürer. */
export default function Nesil() {
  const router = useRouter(), { state } = useGame(), { mersiye } = useLocalSearchParams<{ mersiye?: string }>();
  const [toren, setToren] = useState<number | null>(null), kapandi = useRef(false), [odakta, setOdakta] = useState(false);
  const nesil = state?.player.generation ?? 1;
  if (state?.player.dead && toren !== nesil && !kapandi.current) setToren(nesil);
  // Sekme ekranı bağlı kalır: tören bitince ekran arkaya geçer geçmez yaşayan hâline döner.
  useFocusEffect(useCallback(() => { setOdakta(true); return () => { setOdakta(false); if (kapandi.current) { kapandi.current = false; setToren(null); } }; }, []));
  useTamEkran(toren != null && odakta);
  if (!state) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (toren != null) return <DevirToreni key={toren} mersiye={mersiye === "1"} onKapan={() => { kapandi.current = true; router.replace("/oyun"); }} />;
  return <Yatirim />;
}

/** Akçe tutarı: tek simge, dilin yönünde. */
function Akce({ n, renk, rtl, on = "" }: { n: number; renk: string; rtl: boolean; on?: string }) {
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5 }}><Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: renk }}>{on}{n}</Text><GameIcon name="akce" size={14} color={renk} /></View>;
}

function Yatirim() {
  const insets = useSafeAreaInsets(), router = useRouter(), { state, apply } = useGame(), { t, lang, rtl } = useI18n();
  const s = state!, p = s.player, evlatlar = yasayanEvlatAdlari(s), adaylar = varisAdayDetaylari(s);
  const [acik, setAcik] = useState<string | null>(evlatlar[0] ?? null);
  const ta = rtl ? "right" as const : "left" as const, row = rtl ? "row-reverse" as const : "row" as const;
  const kutu = { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 10, marginBottom: 10 } as const;
  return (
    <ScreenFresk style={{ paddingTop: insets.top }}>
      <View style={{ flexDirection: row, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 8, zIndex: 2 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={() => router.back()} style={{ minHeight: 44, justifyContent: "center" }}><BackLabel /></Pressable>
        <View accessible accessibilityLabel={`${p.money} ${t("toren.akce")}`} style={{ minHeight: 34, justifyContent: "center", paddingHorizontal: 13, borderRadius: 17, backgroundColor: "rgba(14,10,6,0.84)", borderWidth: 1, borderColor: "rgba(201,162,78,0.6)" }}><Akce n={p.money} renk={C.goldBright} rtl={rtl} /></View>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}>
        <View style={{ marginTop: -34 }}><PageHeader title={t("scr.nesil")} sub={evlatlar.length ? t("nes.investPrompt") : undefined} /></View>
        {!evlatlar.length ? <Text style={{ fontFamily: F.serifItalic, fontSize: 17, lineHeight: 24, color: C.parchmentDim, textAlign: "center", marginTop: 20 }}>{t("nes.noChildren")}</Text> : <>
          <View style={[kutu, { padding: 14 }]}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 10 }}>
              <GameIcon name="ring" size={18} color={C.gold} />
              <Text style={{ flex: 1, fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.gold, textAlign: ta }}>{t("nes.dowryTitle")}</Text>
              <Akce n={p.dowry_chest || 0} renk={C.goldBright} rtl={rtl} />
            </View>
            <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchmentMuted, marginTop: 5, textAlign: ta }}>{t("nes.dowryDesc")}</Text>
            <View style={{ flexDirection: row, gap: 8, marginTop: 10 }}>
              {[25, 100].map((amt) => { const can = p.money >= amt; return (
                <Pressable key={amt} accessibilityRole="button" accessibilityLabel={applyParams(t("dice.btn"), [amt], lang)} accessibilityState={{ disabled: !can }} disabled={!can} onPress={() => { hap("tap"); apply((x) => addDowry(x, amt)); }}
                  style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: can ? "rgba(201,168,76,0.5)" : C.border, backgroundColor: can ? "rgba(201,168,76,0.1)" : "transparent", opacity: can ? 1 : 0.45 }}><Akce n={amt} on="+" renk={can ? C.gold : C.parchmentMuted} rtl={rtl} /></Pressable>); })}
            </View>
          </View>
          {evlatlar.map((c) => {
            const invs = p.child_invests?.[c] || [], ac = acik === c, gozde = s.succession?.favored === c, aday = adaylar.find((a) => a.tur === "evlat" && a.ad === c), k = aday ? adayKisi(s, aday, aday.yas) : null, edu = p.child_edu?.[c];
            return <View key={c} style={kutu}>
              <Pressable accessibilityRole="button" accessibilityLabel={c} accessibilityState={{ expanded: ac }} onPress={() => { hap("tap"); setAcik(ac ? null : c); }} style={{ flexDirection: row, alignItems: "center", gap: 11, minHeight: 64, paddingHorizontal: 14, paddingVertical: 9 }}>
                {k && <Portre age={k.yas} gender={k.cins} seed={k.seed} size={46} ring={gozde} />}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 21, color: C.gold, textAlign: ta }}>{c}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, textAlign: ta }}>{[k && aday?.yasBiliniyor ? applyParams(t("toren.yas"), [k.yas]) : "", invs.length ? `${invs.length} ${t("nes.invests")}` : "", edu ? t("edu.track." + edu.track) : ""].filter(Boolean).join(" · ")}</Text>
                </View>
                <View style={{ transform: [{ rotate: ac ? "90deg" : rtl ? "180deg" : "0deg" }] }}><Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 24, color: C.goldDim }}>›</Text></View>
              </Pressable>
              {ac && <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                {gozde ? <Text style={{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: C.goldDim, marginBottom: 6, textAlign: ta }}>{t("succ.favoredLine")}</Text>
                  : p.age >= 35 && evlatlar.length >= 2 && <Pressable accessibilityRole="button" accessibilityLabel={t("succ.favorBtn")} onPress={() => { hap("tap"); apply((x) => favorChild(x, c)); }} style={{ minHeight: 44, flexDirection: row, gap: 8, alignItems: "center", justifyContent: "center", borderRadius: 8, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", marginBottom: 6 }}>
                    <GameIcon name="crown" size={15} color={C.gold} /><Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.gold }}>{t("succ.favorBtn")}</Text></Pressable>}
                {INVESTMENTS.map((inv) => { const done = invs.includes(inv.id), afford = p.money >= inv.cost; return (
                  <Pressable key={inv.id} accessibilityRole="button" accessibilityLabel={`${t("inv." + inv.id + ".l")}. ${t("inv." + inv.id + ".d")}${done ? "" : `. ${inv.cost} ${t("toren.akce")}`}`} accessibilityState={{ disabled: done || !afford, checked: done }} disabled={done || !afford} onPress={() => { hap("tap"); apply((x) => investInChild(x, c, inv.id)); }}
                    style={{ flexDirection: row, alignItems: "center", gap: 10, minHeight: 52, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: C.border, opacity: done || afford ? 1 : 0.5 }}>
                    <GameIcon name={inv.icon} size={18} color={done ? C.gold : C.goldDim} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: ta }}>{t("inv." + inv.id + ".l")}</Text>
                      <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, textAlign: ta }}>{t("inv." + inv.id + ".d")}</Text>
                    </View>
                    {done ? <GameIcon name="check" size={16} color={C.gold} /> : <Akce n={inv.cost} renk={afford ? C.gold : C.parchmentMuted} rtl={rtl} />}
                  </Pressable>); })}
                {/* Süregelen eğitim yolu: aylık akçeyle birikir, vâris olunca seviyesi kadar bonus verir */}
                <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.goldDim, marginTop: 12, textAlign: ta }}>{t("edu.head")}</Text>
                <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, marginBottom: 8, textAlign: ta }}>{t("edu.hint")}</Text>
                <View style={{ flexDirection: row, flexWrap: "wrap", gap: 7 }}>
                  {EDU_TRACKS.map((tr) => { const on = edu?.track === tr.id, afford = p.money >= tr.weekly; return (
                    <Pressable key={tr.id} accessibilityRole="button" accessibilityLabel={`${t("edu.track." + tr.id)}. ${applyParams(t("edu.cost"), [tr.weekly], lang)}`} accessibilityState={{ disabled: !on && !afford, selected: on }} disabled={!on && !afford} onPress={() => { hap("tap"); apply((x) => setChildEducation(x, c, on ? null : tr.id)); }}
                      style={{ flexDirection: row, alignItems: "center", gap: 7, minHeight: 44, paddingHorizontal: 11, borderRadius: 8, borderWidth: 1, borderColor: on ? "rgba(201,168,76,0.6)" : C.border, backgroundColor: on ? "#2E2413" : C.card, opacity: !on && !afford ? 0.5 : 1 }}>
                      <GameIcon name={tr.icon} size={15} color={on ? C.gold : C.goldDim} />
                      <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 18, color: on ? C.gold : C.parchment }}>{t("edu.track." + tr.id)}</Text>
                      <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted }}>{applyParams(t("edu.cost"), [tr.weekly], lang)}</Text>
                    </Pressable>); })}
                </View>
                {edu && <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.goldDim, marginTop: 7, textAlign: ta }}>{applyParams(t("edu.months"), [edu.weeks], lang)} · {eduLevel(edu.weeks) > 0 ? applyParams(t("edu.proj"), [eduLevel(edu.weeks)], lang) : t("edu.notyet")}</Text>}
              </View>}
            </View>;
          })}
        </>}
      </ScrollView>
    </ScreenFresk>
  );
}
