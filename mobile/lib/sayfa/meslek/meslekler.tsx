// Zanaatlar sekmesi: tezgâhın, sana açık meslekler ve henüz kapalı olanlar. Satır açılır, şartlar ve geçiş düğmesi görünür.
import { sicilNotu } from "../../sicil-notu";
import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { changeProfession, PROFESSIONS, meslekSarti, meslekEksik, meslekSermaye, meslegeUygun, effStat, meslekXpMin, meslekYoluGucu, npcLonca, meslekDegisimBedeli, ustaKapisiAcik, irgatMi, ustaKapisiYasi, mektepEvresi, irgatUcreti, inJail, type Profession } from "../../game";
import { professionNameL } from "../../locale-data";
import { useGame } from "../../store";
import { useI18n, applyParams } from "../../i18n";
import { hap } from "../../haptics";
import { playTap } from "../../sound";
import { GameIcon } from "../../icons";
import { Panel } from "../../ui";
import { C, F } from "../../theme";
import { Madalyon, Etiket, Rozet, EylemDugmesi, meslekIkonu, yon, hiza, yolEtkiMetni, MeslekRozetleri } from "./ortak";

export function MeslekListesi({ onGecti }: { onGecti: () => void }) {
  const { state, apply } = useGame();
  const { t, lang } = useI18n();
  const rtl = lang === "ar";
  const [acik, setAcik] = useState<string | null>(null);
  if (!state) return null;
  const p = state.player, kadin = p.gender === "kadın", hapis = inJail(p);
  const kilitli = (id: string) => id !== p.profession && !meslegeUygun(state, id);
  const mevcut = PROFESSIONS.filter((pr) => pr.id === p.profession);
  const uygun = PROFESSIONS.filter((pr) => pr.id !== p.profession && !kilitli(pr.id));
  const kapali = PROFESSIONS.filter((pr) => kilitli(pr.id));

  const satir = (pr: Profession, i: number) => {
    const cur = pr.id === p.profession, kilit = kilitli(pr.id), on = acik === pr.id;
    // Meslek hak edilir: yetenek (özellik) + emek (beceri tecrübesi) + gerekirse sermaye. Eksik şart kırmızı, yanında sendeki değer.
    const m = meslekSarti(pr.id), ek = meslekEksik(state, pr.id), ser = meslekSermaye(state, pr.id);
    const herkese = !!m && m.statMin === 0 && m.xpMin === 0 && !m.sermaye;
    const eksikSay = m ? [m.statMin > 0 && ek.stat, m.xpMin > 0 && ek.xp, ser > 0 && ek.sermaye].filter(Boolean).length : 0;
    const ad = professionNameL(pr.id, lang, kadin);
    const sart = (txt: string, eksik: boolean, sende: string) => (
      <View key={txt} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7, marginTop: 3 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: eksik ? C.blood : C.sage }} />
        <Text style={[{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: eksik ? C.blood : C.sage }, hiza(rtl)]}>{txt}{eksik ? `  ·  ${applyParams(t("mes.youHave"), [sende], lang)}` : ""}</Text>
      </View>
    );
    return (
      <View key={pr.id} style={{ borderTopWidth: i === 0 ? 0 : 1, borderColor: C.border + "AA" }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${ad}. ${t("st." + pr.stat)} · ${pr.tiers.length} ${t("mes.tier")}`}
          onPress={() => { hap("selection"); playTap(); setAcik(on ? null : pr.id); }}
          style={({ pressed }) => ({ flexDirection: yon(rtl), alignItems: "center", gap: 11, minHeight: 60, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 6, backgroundColor: pressed ? C.cardHi : on ? "rgba(221,180,90,0.07)" : "transparent" })}>
          <Madalyon icon={meslekIkonu(pr.id)} size={40} dim={kilit} tone={cur ? C.goldBright : C.gold} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={[{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: cur ? C.goldBright : kilit ? C.parchmentDim : C.parchment }, hiza(rtl)]}>{ad}</Text>
            <Text numberOfLines={2} style={[{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentMuted }, hiza(rtl)]}>{t("st." + pr.stat)} · {pr.tiers.length} {t("mes.tier")}</Text>
          </View>
          {cur ? <Rozet text={t("mes.current")} tone={C.goldBright} />
            : kilit ? <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 4 }}><GameIcon name="hourglass" size={15} color={C.parchmentMuted} /><Text style={{ fontFamily: F.display, fontSize: 12.5, color: C.blood }}>{eksikSay}</Text></View>
            : <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.sage }} />}
          <Text accessible={false} style={{ fontFamily: F.display, fontSize: 18, color: C.goldDim, width: 14, textAlign: "center" }}>{on ? "⌄" : rtl ? "‹" : "›"}</Text>
        </Pressable>
        {on && (
          <View style={{ paddingBottom: 12, paddingHorizontal: 4 }}>
            <Text style={[{ fontFamily: F.display, fontSize: 13.5, lineHeight: 19, color: C.goldDim }, hiza(rtl)]}>{t("my." + pr.id + ".n")}</Text>
            <Text style={[{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 22, color: C.parchmentDim, marginTop: 2 }, hiza(rtl)]}>{t("my." + pr.id + ".d")}</Text>
            <View style={{ flexDirection: yon(rtl), alignItems: "flex-start", gap: 8, marginTop: 7 }}>
              <GameIcon name="scroll-open" size={15} color={C.gold} />
              <Text style={[{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment }, hiza(rtl)]}>{t("ms.yol.baslik")}: {yolEtkiMetni(t, lang, pr.id, cur ? meslekYoluGucu(p) : 1, state)}{cur ? `  ·  ${applyParams(t("ms.yol.guc"), [meslekYoluGucu(p)], lang)}` : ""}</Text>
            </View>
            <MeslekRozetleri id={pr.id} t={t} lang={lang} rtl={rtl} mt={8} />
            {npcLonca(pr.id) ? <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, marginTop: 4 }}>
              <GameIcon name="banner" size={15} color={C.goldDim} />
              <Text style={[{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim }, hiza(rtl)]}>{applyParams(t("ms.lonca.bagli"), [t("fac." + npcLonca(pr.id) + ".n")], lang)}{p.faction === npcLonca(pr.id) ? `  ·  ${t("org.youMember")}` : ""}</Text>
            </View> : null}
            {!cur && m && (herkese ? (
              <Text style={[{ fontFamily: F.serifItalic, fontSize: 15, color: C.sage, marginTop: 6 }, hiza(rtl)]}>{t("mes.open")}</Text>
            ) : (
              <View style={{ marginTop: 8 }}>
                <Etiket rtl={rtl} tone={C.parchmentMuted}>{t("mes.need")}</Etiket>
                {m.statMin > 0 && sart(`${t("st." + m.stat)} ${m.statMin}`, ek.stat, String(Math.floor(effStat(p, m.stat))))}
                {m.xpMin > 0 && sart(applyParams(t("mes.xp"), [t("skill." + m.skill), meslekXpMin(p, pr.id, state.turn)], lang), ek.xp, String(p.skill_xp?.[m.skill] || 0))}
                {m.xpMin > 0 && sicilNotu(state, "xp", t, lang) ? <Text style={[{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.emberSoft }, hiza(rtl)]}>{sicilNotu(state, "xp", t, lang)}</Text> : null}
                {ser > 0 && sart(applyParams(t("mes.capital"), [ser], lang), ek.sermaye, String(Math.floor(p.money)))}
              </View>
            ))}
            {!cur && p.profession !== "işsiz" && (() => { const b = meslekDegisimBedeli(state, pr.id); return (
              <Text style={[{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 21, color: C.emberSoft, marginTop: 8 }, hiza(rtl)]}>{applyParams(t("ms.degisim"), [b.xpOnce, b.xpSonra], lang)}{b.sermaye > 0 ? " " + applyParams(t("ms.degisimSermaye"), [b.sermaye], lang) : ""}</Text>
            ); })()}
            {!cur && <EylemDugmesi label={hapis ? t("neden.zindan") : kilit ? t("meslek.kilit") : t("meslek.gec")} icon={kilit || hapis ? "hourglass" : meslekIkonu(pr.id)} variant="secondary" disabled={kilit || p.dead || hapis} rtl={rtl}
              onPress={() => { if (p.dead || kilit || hapis) return; hap("tap"); apply((s) => changeProfession(s, pr.id)); setAcik(null); onGecti(); }} />}
          </View>
        )}
      </View>
    );
  };
  const grup = (baslik: string, icon: string, liste: Profession[]) => liste.length === 0 ? null : (
    <Panel title={`${baslik} · ${liste.length}`} icon={icon}>{liste.map(satir)}</Panel>
  );
  return (
    <View>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10, marginBottom: 12, padding: 11, borderRadius: 8, borderWidth: 1, borderColor: C.ember + "66", backgroundColor: "rgba(40,16,8,0.78)" }}>
        <GameIcon name="scales" size={18} color={C.emberSoft} />
        <Text style={[{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment }, hiza(rtl)]}>{hapis ? t("neden.zindan") : p.profession !== "işsiz" ? t("mes.switchWarn") : ustaKapisiAcik(state) ? t("ms.kapi.bekliyor") + " " + t("ms.kapi.sekme") : irgatMi(state) ? applyParams(t("ms.kapi.irgat"), [Math.max(0, (p.usta_kapisi?.sonra ?? state.turn) - state.turn)], lang) + " " + applyParams(t("ms.irgat.ucret"), [irgatUcreti(state)], lang) : mektepEvresi(p) === "medrese" || p.age < ustaKapisiYasi(p) ? applyParams(t("ms.kapi.yas"), [ustaKapisiYasi(p), t(p.egitim_yolu === "medrese" ? "ms.egitim.medrese" : "ms.egitim.cirak")], lang) : t("meslek.issizNot")}</Text>
      </View>
      {mevcut.length > 0 && <Panel title={t("scr.meslek")} icon="anvil">{mevcut.map(satir)}</Panel>}
      {grup(t("meslek.grup.acik"), "compass", uygun)}
      {grup(t("meslek.grup.kapali"), "hourglass", kapali)}
    </View>
  );
}
