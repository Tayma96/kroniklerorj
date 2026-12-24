import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { useState, useEffect, useRef } from "react";
import { View, Text, ScrollView} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useGame } from "../../lib/store";
import { SOCIAL_AXES, socialTierIndex, unKademesi, unSonraki, UN_ETKI, UnEksen, hostFeast, giveAlms, sadakaTasi, intimidate, factionById, NAM_META, rumorAction, playerDominantNam, GameEvent } from "../../lib/game";
import { GameIcon } from "../../lib/icons";
import { C, F } from "../../lib/theme";
import { SoylentiKarti } from "../../lib/rumor-ui";
import { useI18n, renderEvt, applyParams } from "../../lib/i18n";
import { hap } from "../../lib/haptics";
import { playTap } from "../../lib/sound";
import { BackLabel, PageHeader, ScreenFresk } from "../../lib/ui";
import { buyuk } from "../../lib/ad-bicim";
import { akce } from "../../lib/para";

function Section({ title, sub }: { title: string; sub: string }) {
  const { lang } = useI18n();
  return (
    <>
      <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1, color: C.goldDim, marginTop: 16, marginBottom: 2 }}>{buyuk(title, lang)}</Text>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginBottom: 9 }}>{sub}</Text>
    </>
  );
}

function Axis({ icon, label, value, tier, desc, etki, sonraki }: { icon: string; label: string; value: number; tier: string; desc: string; etki?: string; sonraki?: string }) {
  const { rtl } = useI18n();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 8 }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 6 }}><GameIcon name={icon} size={13} color={C.gold} /><Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchment, letterSpacing: 1 }}>{label}</Text></View>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.gold }}>{tier}</Text>
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>{desc}</Text>
      {/* Kademenin somut etkisi ve bir sonraki kazanım (Hissiyat 2): rakam neye yarıyor, görünsün */}
      {!!etki && <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchment, marginTop: 6, lineHeight: 21 }}>{etki}</Text>}
      <View style={{ height: 5, backgroundColor: "rgba(255,255,255,0.09)", borderRadius: 3, marginTop: 8 }}>
        <View style={{ width: `${pct}%`, height: 5, backgroundColor: C.gold, borderRadius: 3 }} />
      </View>
      {!!sonraki && <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 6, lineHeight: 21 }}>{sonraki}</Text>}
    </View>
  );
}

export default function Sosyal() {
  const insets = useSafeAreaInsets(); const router = useRouter();
  const { soz } = useLocalSearchParams<{ soz?: string }>();
  const { state, apply } = useGame();
  const { t, lang, rtl } = useI18n();
  const [res, setRes] = useState<null | { event: GameEvent; tick: number }>(null);
  const seen = useRef<number | null>(state ? state.hseq ?? 0 : null); // görülen son olay sırası

  // Sosyal eylem sonucunu anlık şerit olarak yansıt.
  useEffect(() => {
    if (!state) return;
    const h = state.history; const q = state.hseq ?? 0; const sn = seen.current;
    if (sn === null || q < sn) { seen.current = q; return; }
    if (q > sn) {
      const fresh = h.filter((e) => (e.q ?? 0) > sn);
      const ev = [...fresh].reverse().find((e) => e.type === "sosyal" || e.type === "söylenti");
      if (ev) setRes({ event: ev, tick: Date.now() });
    }
    seen.current = q;
  }, [state?.hseq]);

  if (!state) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const p = state.player;
  const f = factionById(p.faction);
  const canAct = p.age >= 13 && !p.dead;

  const actions = [
    { key: "feast", fn: hostFeast, cost: akce(40, lang), need: 40, used: p.feast_turn === state.turn, enabled: canAct && p.money >= 40 && p.feast_turn !== state.turn },
    { key: "alms", fn: giveAlms, cost: akce(15, lang), need: 15, used: p.alms_turn === state.turn, enabled: canAct && p.money >= 15 && p.alms_turn !== state.turn },
    { key: "tas", fn: sadakaTasi, cost: akce(10, lang), need: 10, used: p.tas_turn === state.turn, enabled: canAct && p.money >= 10 && p.tas_turn !== state.turn },
    { key: "intim", fn: intimidate, cost: "—", need: 0, used: p.intimidate_turn === state.turn, enabled: canAct && p.intimidate_turn !== state.turn },
  ];

  return (
    <ScreenFresk style={{ paddingTop: insets.top }}>
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 }}>
        <Pressable onPress={() => router.back()}><BackLabel /></Pressable>
        <View style={{ width: 40 }} />
        <Text style={{ fontFamily: F.display, fontSize: 13, color: C.gold }}>{akce(p.money, lang)}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}>
        <PageHeader kicker={t("scr.sosyal")} title={t("scr.sosyal")} />
        <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginBottom: 4 }}>
          {t("soc.intro")} {f ? `${f.name} ${t("soc.memberSuffix")}` : t("soc.noGuild")}
        </Text>

        {res && (
          <Animated.View key={res.tick} entering={FadeInDown.duration(240)} style={{ backgroundColor: "rgba(201,168,76,0.10)", borderWidth: 1, borderColor: "rgba(201,168,76,0.4)", borderLeftWidth: 3, borderLeftColor: C.gold, borderRadius: 5, padding: 12, marginTop: 8 }}>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchment, lineHeight: 22 }}>{renderEvt(res.event.k, res.event.text, res.event.p, lang, t, p.gender === "kadın")}</Text>
          </Animated.View>
        )}

        <Section title={t("soc.mevki.h")} sub={t("soc.mevki.sub")} />
        {SOCIAL_AXES.map((a) => {
          const v = (p as any)[a.key];
          const key = a.key as UnEksen; const ki = unKademesi(key, v); const nx = unSonraki(key, v);
          return <Axis key={a.key} icon={a.icon} label={t("soc." + a.key + ".l")} value={v} tier={t("soc." + a.key + ".t" + ki)} desc={t("soc." + a.key + ".d")}
            etki={UN_ETKI[key].includes(ki) ? t(`un.${key}.${ki}`) : undefined}
            sonraki={nx ? `${applyParams(t("un.sonraki"), [t("soc." + a.key + ".t" + nx.kademe), nx.kalan])}: ${t(`un.${key}.${nx.kademe}`)}` : undefined} />;
        })}

        <Section title={t("soc.nam.h")} sub={t("soc.nam.sub")} />
        <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 5, padding: 14, marginBottom: 6 }}>
          {NAM_META.map((nm) => {
            const val = (p.nam?.[nm.key]) || 0;
            return (
              <View key={nm.key} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <GameIcon name={nm.icon} size={14} color={C.goldDim} />
                <Text style={{ width: 72, fontFamily: F.display, fontSize: 13, color: C.parchmentMuted }}>{t("nam." + nm.key)}</Text>
                <View style={{ flex: 1, height: 4, backgroundColor: "rgba(255,255,255,0.09)", borderRadius: 2 }}>
                  <View style={{ width: `${val}%`, height: 4, backgroundColor: C.gold, borderRadius: 2 }} />
                </View>
                <Text style={{ width: 26, textAlign: "right", fontFamily: F.display, fontSize: 13, color: C.parchment }}>{val}</Text>
              </View>
            );
          })}
        </View>
        {(() => {
          const dom = playerDominantNam(p);
          return (
            <View style={{ backgroundColor: dom ? "rgba(201,168,76,0.1)" : C.card, borderWidth: 1, borderColor: dom ? "rgba(201,168,76,0.4)" : C.border, borderLeftWidth: 3, borderLeftColor: dom ? C.gold : C.border, borderRadius: 5, padding: 12, marginBottom: 6 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, letterSpacing: 1.5, color: C.goldDim }}>{buyuk(t("nam.dominant"), lang)}{dom ? `: ${buyuk(t("nam." + dom), lang)}` : ""}</Text>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentDim, lineHeight: 22, marginTop: 4 }}>{t(dom ? "nam.dom." + dom : "nam.dom.none")}</Text>
            </View>
          );
        })()}

        <Section title={t("rum.title")} sub="" />
        {(() => {
          const rumors = state.player_rumors || [];
          if (!rumors.length) return <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginBottom: 6 }}>{t("rum.none")}</Text>;
          return [...rumors].reverse().sort((a, b) => Number(b.id === soz) - Number(a.id === soz)).map((r) => <SoylentiKarti key={r.id} state={state} rumor={r}
            onAction={(action) => { hap("tap"); playTap(); apply((s) => rumorAction(s, r.id, action)); }}
            onSource={(id) => { hap("tap"); router.push(("/oyun/npc/" + encodeURIComponent(id)) as any); }} />);

        })()}

        <Section title={t("soc.act.h")} sub="" />
        {actions.map((act) => (
          <Pressable key={act.key} disabled={!act.enabled} onPress={() => { hap("tap"); playTap(); apply(act.fn); }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "space-between", backgroundColor: act.enabled ? "#2A2112" : C.card, borderWidth: 1, borderColor: act.enabled ? "rgba(201,168,76,0.4)" : C.border, borderRadius: 5, padding: 13, marginBottom: 8 }}>
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ fontFamily: F.display, fontSize: 13, color: act.enabled ? C.parchment : C.parchmentMuted, letterSpacing: 0.5 }}>{t("soc." + act.key + ".l")}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 15, color: C.parchmentDim, marginTop: 2 }}>{t("soc." + act.key + ".n")}</Text>
              {!act.enabled && canAct && (
                <Text style={{ fontFamily: F.serifItalic, fontSize: 15, color: C.parchmentMuted, marginTop: 3 }}>
                  {act.used ? t("soc.lock.done") : applyParams(t("soc.lock.money"), [act.need], lang)}
                </Text>
              )}
            </View>
            <Text style={{ fontFamily: F.display, fontSize: 13, color: act.enabled ? C.gold : C.parchmentMuted }}>{act.cost}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </ScreenFresk>
  );
}
