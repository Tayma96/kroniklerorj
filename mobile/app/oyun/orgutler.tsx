import { sicilNotu } from "../../lib/sicil-notu";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { View, Text, ScrollView} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useGame } from "../../lib/store";
import { FACTIONS, factionById, doFactionTask, gorevOdulu, ayliktaGelen, cagBedeli, joinFaction, leaveFaction, joinThreshold, playerWar, supportWar, frontWinChance, FACTION_RANKS, factionRankIndex, BEYLIKS, defaultRealm, factionHoldsHere, regionOf, factionBanLeft, canUseFactionPower, useFactionPower, FAC_POWER_COST, inCourt, canEnterCourt, enterCourt, leaveCourt, courtRankId, courtSalary, canServeCourt, serveCourt, courtActionCooldownLeft, canCurryFavor, curryFavor, COURT_FAVOR_GIFT_COST } from "../../lib/game";
import { C, F } from "../../lib/theme";
import { GameIcon } from "../../lib/icons";
import { YaraKarti } from "../../lib/yara-ui";
import { yzOran } from "../../lib/yuzlesme";
import { useI18n, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { BackLabel, PageHeader, ScreenFresk } from "../../lib/ui";
import { buyuk } from "../../lib/ad-bicim";
import { akce, sayi } from "../../lib/para";


function Bar({ value, max }: { value: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <View style={{ height: 4, backgroundColor: "rgba(255,255,255,0.09)", borderRadius: 2, marginTop: 6 }}>
      <View style={{ width: `${pct}%`, height: 4, backgroundColor: C.gold, borderRadius: 2 }} />
    </View>
  );
}

export default function Orgutler() {
  const insets = useSafeAreaInsets(); const router = useRouter();
  const { state, apply } = useGame();
  const { t, lang, rtl } = useI18n();
  if (!state) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const p = state.player;
  const current = factionById(p.faction);
  const wars = state.wars || [];
  const myWar = playerWar(state);
  const realm = state.realm ?? defaultRealm();

  return (
    <ScreenFresk style={{ paddingTop: insets.top }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={() => router.back()}><BackLabel /></Pressable>
        <View style={{ width: 40 }} />
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5 }}>
          <GameIcon name="akce" size={12} color={C.gold} />
          <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{sayi(p.money, lang)}</Text>
        </View>
      </View>

      {current && (
        <View style={{ marginHorizontal: 16, marginBottom: 6, padding: 12, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.45)", backgroundColor: "rgba(201,168,76,0.08)" }}>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}><GameIcon name={current.icon} size={13} color={C.gold} /><Text style={{ flex: 1, fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 1 }}>{t("fac."+current.id+".n")} {t("org.youMember")}</Text></View>
          <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, marginTop: 3 }}>{t("fac."+current.id+".p")}</Text>
          {factionHoldsHere(state, p.faction) && (
            <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, marginTop: 5 }}><GameIcon name="castle" size={11} color={C.sage} /><Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.sage }}>{t("realm.domHere")}</Text></View>
          )}
          {/* Örgütün gücünü kullan (Güvenilir rütbe+) */}
          <View style={{ marginTop: 9, paddingTop: 9, borderTopWidth: 1, borderTopColor: "rgba(201,168,76,0.25)" }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim, marginBottom: 6 }}>{buyuk(t("fac.power"), lang)}</Text>
            {canUseFactionPower(p) && p.faction_power_turn !== state.turn ? (
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={t("fac.himaye")} onPress={() => { hap("success"); apply((s) => useFactionPower(s, "himaye")); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", backgroundColor: "rgba(201,168,76,0.12)", alignItems: "center" }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{t("fac.himaye")}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>−{FAC_POWER_COST} {t("fac.repute").toLowerCase()}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={t("fac.kese")} onPress={() => { hap("tap"); apply((s) => useFactionPower(s, "kese")); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", backgroundColor: "rgba(201,168,76,0.12)", alignItems: "center" }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{t("fac.kese")}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>−{FAC_POWER_COST} {t("fac.repute").toLowerCase()}</Text>
                </Pressable>
                {p.health < 70 && (
                  <Pressable accessibilityRole="button" accessibilityLabel={t("fac.sifa")} onPress={() => { hap("tap"); apply((s) => useFactionPower(s, "sifa")); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.5)", backgroundColor: "rgba(201,168,76,0.12)", alignItems: "center" }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{t("fac.sifa")}</Text>
                    <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>−{FAC_POWER_COST} {t("fac.repute").toLowerCase()}</Text>
                  </Pressable>
                )}
              </View>
            ) : p.faction_power_turn === state.turn ? (
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted }}>{t("fac.powerUsedTurn")}</Text>
            ) : (
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted }}>{applyParams(t("fac.powHint"), [FAC_POWER_COST])}</Text>
            )}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t("fac.leave")} onPress={() => { hap("tap"); apply(leaveFaction); }} style={{ alignSelf: "flex-start", marginTop: 8 }}>
            <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 1 }}>{t("fac.leave")}</Text>
          </Pressable>
        </View>
      )}

      {wars.length > 0 && (
        <View style={{ marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.4)", backgroundColor: "rgba(168,52,52,0.08)" }}>
          {wars.map((w, i) => (
            <View key={i} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, marginBottom: 4 }}>
              <GameIcon name="crossed-swords" size={11} color={C.blood} />
              <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: C.parchment }}>{t("fac."+w.a+".n")} × {t("fac."+w.b+".n")}{w.prize ? ` · ${t("beylik." + w.prize)} ${t("realm.forControl")}` : ""} · {w.turnsLeft} {t("realm.month")}</Text>
            </View>
          ))}
          {myWar && (() => { const fought = p.war_support_turn === state.turn; const kapali = fought || p.health < 15 || p.age < 16; const oran = yzOran(frontWinChance(p)); return (<>
            <Pressable accessibilityRole="button" accessibilityLabel={fought ? t("fac.frontDone") : `${t("fac.front")}. ${applyParams(t("cb.odds"), [t("yz.oran." + oran)])}`} accessibilityState={{ disabled: kapali }} disabled={kapali} onPress={() => { hap("advance"); apply(supportWar); }} style={{ marginTop: 6, alignSelf: "flex-start", paddingVertical: 8, paddingHorizontal: 16, borderRadius: 5, borderWidth: 1, borderColor: "rgba(168,52,52,0.55)", backgroundColor: "rgba(168,52,52,0.16)", opacity: kapali ? 0.5 : 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 1 }}>{fought ? t("fac.frontDone") : t("fac.front")}</Text>
            </Pressable>
            {!fought && <Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentMuted, marginTop: 4 }}>{applyParams(t("cb.odds"), [t("yz.oran." + oran)])}</Text>}
          </>); })()}
        </View>
      )}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}>
        {myWar && <YaraKarti />}
        <PageHeader kicker={t("scr.orgutler")} title={t("scr.orgutler")} sub={t("org.subtitle")} />

        {/* ── Saray / Dîvân kariyeri (taht dışı hizmet yolu) ── */}
        {!p.crowned && (() => {
          const ic = inCourt(p);
          const cd = courtActionCooldownLeft(p, state.turn);
          const fav = p.courtFavor ?? 55;
          const favCol = fav > 55 ? C.sage : fav > 28 ? C.gold : C.blood;
          return (
            <View style={{ marginBottom: 12, padding: 12, borderRadius: 5, borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", backgroundColor: "rgba(201,168,76,0.06)" }}>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <GameIcon name="scroll" size={13} color={C.gold} />
                <Text style={{ flex: 1, fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 1 }}>{t("court.title")}</Text>
              </View>
              {ic ? (
                <>
                  <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between", marginBottom: 6 }}>
                    <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment }}>{t("court.rankLabel")}: <Text style={{ color: C.gold }}>{t("court.rank." + courtRankId(p))}</Text></Text>
                    <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>+{ayliktaGelen(state, courtSalary(p))} {t("court.salary")}</Text>
                  </View>
                  <View style={{ flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between", marginBottom: 4 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.parchmentMuted }}>{buyuk(t("court.favor"), lang)}</Text>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: favCol }}>{fav}/100</Text>
                  </View>
                  <View style={{ height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                    <View style={{ width: `${fav}%`, height: 7, borderRadius: 4, backgroundColor: favCol }} />
                  </View>
                  <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 10 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel={cd > 0 ? applyParams(t("court.serveWait"), [cd], lang) : t("court.serveBtn")} accessibilityState={{ disabled: !canServeCourt(state) }} disabled={!canServeCourt(state)} onPress={() => { hap("success"); apply(serveCourt); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: canServeCourt(state) ? "rgba(201,168,76,0.5)" : C.border, backgroundColor: canServeCourt(state) ? "rgba(201,168,76,0.12)" : C.bg, alignItems: "center", opacity: canServeCourt(state) ? 1 : 0.55 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: canServeCourt(state) ? C.gold : C.parchmentMuted }}>{cd > 0 ? applyParams(t("court.serveWait"), [cd], lang) : t("court.serveBtn")}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={t("court.curryBtn")} accessibilityState={{ disabled: !!(!canCurryFavor(state)) }} disabled={!canCurryFavor(state)} onPress={() => { hap("tap"); apply(curryFavor); }} style={{ flex: 1, paddingVertical: 9, borderRadius: 5, borderWidth: 1, borderColor: canCurryFavor(state) ? "rgba(201,168,76,0.5)" : C.border, backgroundColor: canCurryFavor(state) ? "rgba(201,168,76,0.12)" : C.bg, alignItems: "center", opacity: canCurryFavor(state) ? 1 : 0.55 }}>
                      <Text style={{ fontFamily: F.display, fontSize: 13, color: canCurryFavor(state) ? C.gold : C.parchmentMuted }}>{t("court.curryBtn")}</Text>
                      <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted }}>−{akce(cagBedeli(state, COURT_FAVOR_GIFT_COST), lang)}</Text>
                    </Pressable>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={t("court.leaveBtn")} onPress={() => { hap("tap"); apply(leaveCourt); }} style={{ alignSelf: "flex-start", marginTop: 8 }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: C.blood, letterSpacing: 1 }}>{t("court.leaveBtn")}</Text>
                  </Pressable>
                </>
              ) : canEnterCourt(state) ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t("court.enterBtn")} onPress={() => { hap("success"); apply(enterCourt); }} style={{ paddingVertical: 11, borderRadius: 5, borderWidth: 1.5, borderColor: "rgba(201,168,76,0.6)", backgroundColor: "rgba(201,168,76,0.14)", alignItems: "center" }}>
                  <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.gold }}>{t("court.enterBtn")}</Text>
                </Pressable>
              ) : (
                <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted }}>{[t("court.enterHint"), sicilNotu(state, "divan", t, lang)].filter(Boolean).join(" · ")}</Text>
              )}
            </View>
          );
        })()}

        {/* ── Sancak hakimiyeti (emergent fraksiyon şehir-kontrolü) ── */}
        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 12, marginBottom: 12 }}>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <GameIcon name="castle" size={13} color={C.goldDim} />
            <Text style={{ flex: 1, fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.goldDim }}>{buyuk(t("realm.title"), lang)}</Text>
            {!!p.faction && (() => { const n = realm.filter((sn) => sn.holder === p.faction).length; return (
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>{current?.icon ? <GameIcon name={current.icon} size={11} color={n > 0 ? C.sage : C.parchmentMuted} /> : null}<Text style={{ fontFamily: F.display, fontSize: 13, color: n > 0 ? C.sage : C.parchmentMuted }}>{n}/{realm.length}</Text></View>
            ); })()}
          </View>
          {realm.map((sn) => {
            const b = BEYLIKS.find((x) => x.id === sn.id);
            const holder = factionById(sn.holder);
            const contender = sn.contender ? factionById(sn.contender) : null;
            const here = regionOf(p.location_name) === sn.id;
            const mine = sn.holder === p.faction;
            return (
              <View key={sn.id} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: C.border }}>
                <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: b?.tone || C.gold }} />
                  {here && <GameIcon name="sehir" size={11} color={C.gold} />}
                  <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, color: here ? C.gold : C.parchment }}>{t("beylik." + sn.id)}</Text>
                  <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>{holder?.icon ? <GameIcon name={holder.icon} size={11} color={mine ? C.sage : C.gold} /> : null}<Text style={{ fontFamily: F.display, fontSize: 13, color: mine ? C.sage : C.gold }}>{holder ? t("fac."+holder.id+".n") : sn.holder}</Text></View>
                </View>
                {contender && (
                  <View style={{ marginTop: 5, marginLeft: 16 }}>
                    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5 }}><GameIcon name={contender.icon} size={10} color={C.ember} /><Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.ember }}>{t("fac."+contender.id+".n")} {t("realm.contests")}</Text></View>
                    <View style={{ height: 3, backgroundColor: "rgba(255,255,255,0.09)", borderRadius: 2, marginTop: 4 }}>
                      <View style={{ width: `${Math.min(100, sn.tension)}%`, height: 3, backgroundColor: C.blood, borderRadius: 2 }} />
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Bir ocağa bağlıysan yalnız KENDİ ocağını görürsün (ayrılmadan başka ocakla iş yok). */}
        {(p.faction ? FACTIONS.filter((f) => f.id === p.faction) : FACTIONS).map((f) => {
          const standing = p.faction_standing[f.id] || 0;
          const isMember = p.faction === f.id;
          const need = joinThreshold(p, f, state.turn);
          const banLeft = factionBanLeft(p, f.id, state.turn);
          const canJoin = !isMember && standing >= need && banLeft <= 0;
          const taskDone = p.faction_task_turn === state.turn;
          const canAct = p.age >= 13 && !p.dead;
          return (
            <View key={f.id} style={{ backgroundColor: C.card, borderWidth: 1, borderColor: isMember ? "rgba(201,168,76,0.45)" : C.border, borderRadius: 5, padding: 14, marginBottom: 10 }}>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 40, height: 40, borderRadius: 5, backgroundColor: "rgba(201,168,76,0.08)", borderWidth: 1, borderColor: "rgba(201,168,76,0.22)", alignItems: "center", justifyContent: "center" }}><GameIcon name={f.icon} size={20} color={C.gold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment }}>{t("fac."+f.id+".n")}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.goldDim }}>{t("fac.suitStat")}: {t("st."+f.stat)}</Text>
                </View>
              </View>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 6, lineHeight: 22 }}>{t("fac."+f.id+".b")}</Text>
              <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5, marginTop: 4 }}><GameIcon name="crossed-swords" size={10} color={C.goldDim} /><Text style={{ fontFamily: F.serif, fontSize: 15, color: C.goldDim }}>{t("ftrait." + f.id)}</Text></View>

              <View style={{ marginTop: 10, flexDirection: rtl ? "row-reverse" : "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentMuted, letterSpacing: 1 }}>{t("fac.repute")} {standing}/{need}</Text>
                {isMember && <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold, letterSpacing: 1 }}>{t("misc.member")} ✓</Text>}
              </View>
              <Bar value={standing} max={need} />
              {!isMember && !!sicilNotu(state, "lonca", t, lang, f.id) && <Text style={{ fontFamily: F.serif, fontSize: 14, color: C.parchmentMuted, marginTop: 4 }}>{sicilNotu(state, "lonca", t, lang, f.id)}</Text>}
              {isMember && (() => {
                const ri = factionRankIndex(standing); const rank = FACTION_RANKS[ri]; const next = FACTION_RANKS[ri + 1];
                return (
                  <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border }}>
                    <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 5 }}><GameIcon name="medal" size={11} color={C.gold} /><Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 0.5, color: C.gold }}>{t("frank." + f.id + "." + ri)} <Text style={{ color: C.parchmentMuted, fontSize: 12 }}>({t("fac.reward")} ×{rank.mult})</Text></Text></View>
                    {next ? <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentMuted }}>{t("frank." + f.id + "." + (ri + 1))}: {standing}/{next.min}</Text> : <Text style={{ fontFamily: F.display, fontSize: 13, color: C.sage }}>{t("fac.maxRank")}</Text>}
                  </View>
                );
              })()}

              <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8, marginTop: 12 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={taskDone ? t("fac.taskDone") : t("fac."+f.id+".tl")} accessibilityState={{ disabled: !canAct || !!taskDone }} disabled={!canAct || taskDone} onPress={() => { hap("tap"); apply((s) => doFactionTask(s, f.id)); }} style={{ flex: 1.4, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 5, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.bg, alignItems: "center", justifyContent: "center", opacity: taskDone ? 0.5 : 1 }}>
                  <Text style={{ textAlign: "center", fontFamily: F.display, fontSize: 13, color: (canAct && !taskDone) ? C.parchment : C.parchmentMuted }}>{taskDone ? t("fac.taskDone") : buyuk(t("fac."+f.id+".tl"), lang)}</Text>
                  <Text style={{ textAlign: "center", fontFamily: F.serif, fontSize: 15, color: C.goldDim, marginTop: 2 }}>{(() => { const o = gorevOdulu(state, f.id)!; return `+${sayi(o.min, lang)}–${akce(o.max, lang)} · +${o.itibar}`; })()} {t("fac.repute").toLowerCase()}</Text>
                </Pressable>
                {!isMember && banLeft > 0 ? (
                  <View style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 5, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.blood, letterSpacing: 0.5 }}>{applyParams(t("fac.banLeft"), [banLeft])}</Text>
                  </View>
                ) : !isMember && (
                  <Pressable accessibilityRole="button" accessibilityLabel={t("misc.join")} accessibilityState={{ disabled: !!(!canJoin || !canAct) }} disabled={!canJoin || !canAct} onPress={() => { hap("success"); apply((s) => joinFaction(s, f.id)); }} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 5, borderWidth: 1, borderColor: canJoin ? "rgba(201,168,76,0.5)" : C.border, backgroundColor: canJoin ? "rgba(201,168,76,0.12)" : C.bg, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontFamily: F.display, fontSize: 13, color: canJoin ? C.gold : C.parchmentMuted, letterSpacing: 1 }}>{t("misc.join")}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </ScreenFresk>
  );
}
