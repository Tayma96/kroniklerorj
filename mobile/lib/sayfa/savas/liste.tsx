// Çatışma sayfası: bugün yapılabilecek dövüşler (rakip, şans, ödül), hasım, talim ve maiyet. Kurallar "bilgi" altında kapalı durur.
import { useState, type ReactNode } from "react";
import { View, Text, Image, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { DesignPressable as Pressable } from "../../design-pressable";
import { ArmyFront } from "../../army-ui";
import { armorDefense, buyItem, buyPrice, combatPower, diyetBedeli, diyetOde, diyetSansi, dismissGuards, dovusOdulu, duelPower, efsaneAcik, efsaneSilsile, efsaneSohretSarti, encounterMinAge, ENCOUNTERS, guncelRakip, hireGuard, inJail, kisiProfil, nemesisEncounter, rakipTanima, reconcileCost, reconcileNemesis, RETINUE_MAX, retinueHireCost, retinueWage, SIRADAN_SOHRET_TAVAN, TANI_PAY, tekeTek, trainCombat, trainCost, yaraKorumasizGirer, type Encounter, type GameState } from "../../game";
import { eliBos, silahKimligi } from "../../combat";
import { yzOran } from "../../yuzlesme";
import { dovusMekani } from "../../dovus-mekan";
import { RakipBusti } from "../../dovus-tasvir";
import { YaraKarti } from "../../yara-ui";
import { SansDokumu } from "../../sans-etiketi";
import { Katlan } from "../../suc-ui";
import { GameIcon } from "../../icons";
import { hap } from "../../haptics";
import { playCoin } from "../../sound";
import { applyParams, kucukHarf, useI18n, yuzdeL } from "../../i18n";
import { BackLabel, PageHeader, ScreenFresk } from "../../ui";
import { C, F } from "../../theme";
import { BilgiListesi, Cip, Dugme, ORAN_RENK } from "./parca";

const BUST = 78;
export interface ListeProps { state: GameState; apply: (f: (s: GameState) => GameState) => void; odds: Record<string, number>; basla: (id: string) => void; hasimAdi: string; hasimBaslik: string; yarimKaldi: boolean }

/** Rakip kartının sahnesi: dövüş yerinden bir kesit ve rakibin büstü. */
function Sahne({ id, children }: { id: string; children?: ReactNode }) {
  const m = dovusMekani(id);
  return <View style={{ width: BUST, alignSelf: "stretch", minHeight: 92, overflow: "hidden", borderRadius: 7, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.bg }}>
    <Image accessible={false} source={m.gorsel} resizeMode="cover" style={{ position: "absolute", width: "100%", height: "100%" }} />
    <View style={[StyleSheet.absoluteFill, { backgroundColor: m.ton }]} />
    <View style={{ position: "absolute", bottom: 0, left: 0 }}><RakipBusti k={m.rakip} isik={m.isik} hayvan={m.hayvan} boy={BUST - 2} /></View>
    {children}
  </View>;
}

export function CatismaListesi({ state, apply, odds, basla, hasimAdi, hasimBaslik, yarimKaldi }: ListeProps) {
  const insets = useSafeAreaInsets(); const router = useRouter(); const { t, lang, rtl } = useI18n();
  const [acik, setAcik] = useState<"bilgi" | "kan" | "diyet" | null>(null); const ac = (x: "bilgi" | "kan" | "diyet") => setAcik(acik === x ? null : x);
  const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const p = state.player, gt = (k: string, fb: string) => { const v = t(k); return v === k ? fb : v; };
  const zayif = p.health < 15, dovustu = p.battle_turn === state.turn, kapali = inJail(p);
  // Tek satırlık engel: en başta gelen neden yazılır.
  const engel = p.dead ? null : p.age < 13 ? "cb.tooYoung" : kapali ? "cb.inJail" : zayif ? "cb.tooWeak" : dovustu ? "cb.foughtMonth" : null;
  const girebilir = !p.dead && !engel;
  const kimlik = silahKimligi(p), hasim = nemesisEncounter(state);

  const kart = (ham: Encounter) => {
    const e = guncelRakip(state, ham), oran = odds[e.id] !== undefined ? yzOran(odds[e.id]) : null, genc = p.age < encounterMinAge(e.id), can = girebilir && !genc;
    const od = dovusOdulu(state, e), tani = rakipTanima(state, e.id), ad = gt(`enc.${e.id}.t`, e.title), benim = duelPower(p, e.id), onun = Math.round(e.power);
    const notlar = [
      genc ? t(encounterMinAge(e.id) < 16 ? "cb.tooYoungReis" : "cb.tooYoungWar") : "",
      od.bitti ? t("cb.efsaneBitti") : od.oran < 1 ? applyParams(t("cb.seri"), [yuzdeL(Math.round(od.oran * 100), lang)]) : "",
      tani > 0 ? applyParams(t("cb.tani"), [yuzdeL(Math.round(tani * TANI_PAY * 100), lang)]) : "",
      tekeTek(e.id) && (p.retinue || 0) > 0 ? t("cb.teke") : "",
    ].filter(Boolean);
    const oranAd = oran ? t("yz.oran." + oran) : "", oduller = `${od.bitti ? "" : `${t("cb.reward")} +${od.akce}`}${!od.tekrar && !od.tavan ? `. ${t("cb.fame")} +${od.fame}` : ""}`;
    return <Pressable key={e.id} hitSlop={0} accessibilityRole="button" accessibilityState={{ disabled: !can }} disabled={!can} onPress={() => basla(e.id)}
      accessibilityLabel={[ad, oranAd, `${t("cb.yourPower")} ${benim}, ${t("cb.enemyPower")} ${onun}`, oduller, ...notlar, can ? t("cb.fight") : ""].filter(Boolean).join(". ")}
      style={({ pressed }) => ({ flexDirection: yon, gap: 10, padding: 9, marginBottom: 9, borderRadius: 10, borderWidth: 1, borderBottomWidth: pressed || !can ? 1 : 3, borderColor: pressed ? C.gold : ham.minFame ? "rgba(201,168,76,0.6)" : C.borderHi, backgroundColor: pressed ? C.cardHi : C.card, opacity: can || !genc ? 1 : 0.6, transform: [{ translateY: pressed ? 2 : 0 }] })}>
      <Sahne id={e.id}>{p.enc_won?.[e.id] ? <View style={{ position: "absolute", top: 4, right: 4 }}><GameIcon name="star" size={15} color={C.goldBright} /></View> : null}</Sahne>
      <View style={{ flex: 1, justifyContent: "space-between", gap: 5 }}>
        <View>
          <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: ta }}>{ad}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, textAlign: ta }}>{t(`enc.${e.id}.k`)}</Text>
          {notlar.map((x) => <Text key={x} style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: genc || od.oran < 1 ? C.emberSoft : C.goldDim, textAlign: ta }}>{x}</Text>)}
        </View>
        <View style={{ flexDirection: yon, flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4 }}>
          {oran ? <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 18, color: ORAN_RENK[oran] }}>{oranAd}</Text> : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={[sayi, { color: C.sage }]}>{benim}</Text><GameIcon name="crossed-swords" size={11} color={C.parchmentMuted} /><Text style={[sayi, { color: "#E8705F" }]}>{onun}</Text></View>
          {!od.bitti && <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><GameIcon name="coins" size={12} color={C.gold} /><Text style={[sayi, { color: C.gold }]}>+{od.akce}</Text></View>}
          {!od.tekrar && !od.tavan && <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><GameIcon name="medal" size={12} color={C.gold} /><Text style={[sayi, { color: C.gold }]}>+{od.fame}</Text></View>}
        </View>
      </View>
      {can && <View style={{ alignSelf: "center" }}><GameIcon name="crossed-swords" size={20} color={C.gold} /></View>}
    </Pressable>;
  };
  const acikRakipler = ENCOUNTERS.filter((e) => efsaneAcik(p, e)), sirali = (l: Encounter[]) => [...l.filter((e) => p.age >= encounterMinAge(e.id)), ...l.filter((e) => p.age < encounterMinAge(e.id))];
  const siradan = sirali(acikRakipler.filter((e) => !e.minFame)), efsane = sirali(acikRakipler.filter((e) => e.minFame));
  const kilitli = ENCOUNTERS.filter((e) => !efsaneAcik(p, e)).sort((x, y) => efsaneSohretSarti(p, x) - efsaneSohretSarti(p, y))[0], silsile = efsaneSilsile(p);
  const baslik = (metin: string, sag?: string) => <View style={{ flexDirection: yon, justifyContent: "space-between", alignItems: "baseline", gap: 8, marginTop: 6, marginBottom: 8, paddingHorizontal: 2 }}>
    <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 15, color: C.gold, textAlign: ta, flexShrink: 1, textShadowColor: "#000", textShadowRadius: 5 }}>{metin}</Text>
    {sag ? <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldBright, textShadowColor: "#000", textShadowRadius: 5 }}>{sag}</Text> : null}
  </View>;

  return <ScreenFresk style={{ paddingTop: insets.top }}>
    <View style={{ flexDirection: yon, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("common.back")} onPress={() => router.back()}><BackLabel /></Pressable>
      <View accessible accessibilityLabel={`${t("cb.yourPower")} ${combatPower(p)}`} style={{ flexDirection: yon, alignItems: "center", gap: 10 }}>
        <View style={{ flexDirection: yon, alignItems: "center", gap: 4 }}><GameIcon name="crossed-swords" size={14} color={C.gold} /><Text style={[sayi, { fontSize: 15 }]}>{combatPower(p)}</Text></View>
        <View style={{ flexDirection: yon, alignItems: "center", gap: 4 }}><GameIcon name="shield" size={14} color={C.gold} /><Text style={[sayi, { fontSize: 15 }]}>{armorDefense(p)}</Text></View>
      </View>
    </View>
    <ScrollView contentContainerStyle={{ width: "100%", maxWidth: 620, alignSelf: "center", paddingHorizontal: 14, paddingBottom: insets.bottom + 80 }}>
      <PageHeader kicker={t("scr.savas")} title={t("scr.savas")} />
      <YaraKarti ek={zayif ? t("cb.tooWeak") : t("cb.korumasiz")} />
      <ArmyFront />
      {(yarimKaldi || (engel && !(engel === "cb.tooWeak"))) && <View accessibilityLiveRegion="polite" style={{ flexDirection: yon, alignItems: "center", gap: 9, minHeight: 44, paddingHorizontal: 12, paddingVertical: 7, marginBottom: 10, borderRadius: 8, borderWidth: 1, borderColor: C.borderHi, backgroundColor: "rgba(26,19,10,0.94)" }}>
        <GameIcon name={yarimKaldi ? "walk" : "hourglass"} size={16} color={C.gold} />
        <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: ta }}>{t(yarimKaldi ? "cb.fledNotice" : engel!)}</Text>
      </View>}
      {eliBos(p) && p.age >= 13 && !p.dead && (() => {
        const fiyat = buyPrice(state, "bicak"), alir = p.money >= fiyat && !kapali;
        return <View style={{ gap: 9, padding: 11, marginBottom: 10, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,168,76,0.6)", backgroundColor: "rgba(26,19,10,0.94)" }}>
          <View style={{ flexDirection: yon, alignItems: "center", gap: 9 }}><GameIcon name="fist" size={18} color={C.gold} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: ta }}>{t("cb.elBos")}</Text></View>
          <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 8 }}>
            <Dugme ton="altin" kapali={!alir} metin={applyParams(t("cb.bicakAl"), [fiyat])} onPress={() => { hap("tap"); playCoin(); apply((x) => buyItem(x, "bicak")); }} style={{ flexGrow: 1, flexBasis: 130 }} />
            <Dugme metin={t("cb.pazaraGit")} onPress={() => { hap("tap"); router.push("/oyun/pazar"); }} style={{ flexGrow: 1, flexBasis: 100 }} />
          </View>
        </View>;
      })()}

      {hasim && <Hasim {...{ state, apply, hasim, hasimAdi, hasimBaslik, oran: odds.nemesis, girebilir, diyetAcik: acik === "diyet", diyetAc: () => ac("diyet") }} basla={() => basla("nemesis")} />}

      {baslik(t("cb.bugun"))}
      {siradan.map(kart)}
      {(efsane.length > 0 || kilitli) && baslik(t("cb.efsaneler"), silsile.n || efsane.length ? `${silsile.n}/${silsile.toplam}` : undefined)}
      {efsane.map(kart)}
      {kilitli && <View style={{ flexDirection: yon, alignItems: "center", gap: 9, minHeight: 46, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10, borderRadius: 10, borderWidth: 1, borderStyle: "dashed", borderColor: C.borderHi, backgroundColor: "rgba(16,11,6,0.8)" }}>
        <GameIcon name="medal" size={16} color={C.goldDim} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentDim, textAlign: ta }}>{applyParams(t("cb.legendTeaser"), [efsaneSohretSarti(p, kilitli)])}</Text>
      </View>}

      {p.age >= 14 && !p.dead && (() => {
        const ucret = trainCost(state), olur = p.money >= ucret && p.train_turn !== state.turn && !kapali, n = p.retinue || 0, tut = retinueHireCost(state), tutar = n < RETINUE_MAX && p.money >= tut && !kapali;
        return <View style={{ borderRadius: 10, borderWidth: 1, borderColor: C.borderHi, backgroundColor: C.card, paddingHorizontal: 11, paddingVertical: 4, marginBottom: 9, marginTop: 4 }}>
          <Satir icon="graduate-cap" ad={t("cb.trainTitle")} alt={t("cb.trainDesc")}><Dugme kapali={!olur} metin={applyParams(t("cb.train"), [ucret])} onPress={() => { hap("tap"); apply((s) => trainCombat(s)); }} /></Satir>
          {p.age >= 16 && <View style={{ borderTopWidth: 1, borderTopColor: C.border }}><Satir icon="family" ad={t("ret.title")} alt={`${n}/${RETINUE_MAX}${n ? " · " + applyParams(t("ret.wage"), [retinueWage(state)]) : ""}`}>
            {n < RETINUE_MAX && <Dugme kapali={!tutar} metin={applyParams(t("ret.hire"), [tut])} onPress={() => { hap("tap"); apply((s) => hireGuard(s)); }} />}
            {n > 0 && <Dugme metin={t("ret.dismiss")} onPress={() => { hap("tap"); apply((s) => dismissGuards(s)); }} />}
          </Satir></View>}
        </View>;
      })()}
      <KanDefteri state={state} acik={acik === "kan"} ac={() => ac("kan")} />
      <Katlan icon="book" baslik={t("cb.bilgi")} acik={acik === "bilgi"} onPress={() => ac("bilgi")}>
        <BilgiListesi satirlar={[
          { icon: "hourglass", metin: t("cb.kural.ay") }, { icon: "healing", metin: t("cb.kural.kayip") }, { icon: "skull", metin: t("cb.lossRule") },
          { icon: "crossed-swords", metin: `${kimlik.tur === "bos" || kimlik.tur === "bicak" ? "" : t("wc." + kimlik.tur) + ": "}${applyParams(t("cb.wp." + kimlik.tur), [yuzdeL(kimlik.yuzde, lang)])}` },
          { icon: "coins", metin: t("cb.seriD") }, { icon: "eye", metin: t("cb.taniD") }, { icon: "medal", metin: applyParams(t("cb.sohretTavan"), [SIRADAN_SOHRET_TAVAN]) },
          ...(yaraKorumasizGirer(p) ? [{ icon: "healing", metin: t("cb.korumasiz") }] : []),
          ...(p.age >= 16 ? [{ icon: "family", metin: t("ret.desc") }] : []),
        ]} />
      </Katlan>
      <Pressable accessibilityRole="button" accessibilityLabel={t("war.soldier")} onPress={() => router.push("/oyun/meslek")} style={{ flexDirection: yon, alignItems: "center", gap: 9, minHeight: 46, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: C.border, backgroundColor: "rgba(20,14,8,0.86)" }}>
        <GameIcon name="anvil" size={17} color={C.goldDim} /><Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchmentDim, textAlign: ta }}>{t("war.soldier")}</Text>
      </Pressable>
    </ScrollView>
  </ScreenFresk>;
}
const sayi = { fontFamily: F.display, fontSize: 13, lineHeight: 18, color: C.parchment } as const;

function Satir({ icon, ad, alt, children }: { icon: string; ad: string; alt: string; children: ReactNode }) {
  const { rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  return <View style={{ flexDirection: yon, flexWrap: "wrap", alignItems: "center", gap: 8, paddingVertical: 8 }}>
    <GameIcon name={icon} size={19} color={C.gold} />
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 130 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.parchment, textAlign: ta }}>{ad}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, textAlign: ta }}>{alt}</Text>
    </View>
    <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 7 }}>{children}</View>
  </View>;
}

/** Hasım: ölümüne hesaplaşma ya da barış. */
function Hasim({ state, apply, hasim, hasimAdi, hasimBaslik, oran, girebilir, diyetAcik, diyetAc, basla }: { state: GameState; apply: ListeProps["apply"]; hasim: Encounter; hasimAdi: string; hasimBaslik: string; oran?: number; girebilir: boolean; diyetAcik: boolean; diyetAc: () => void; basla: () => void }) {
  const { t, lang, rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const p = state.player, nem = state.story?.nemesis, kanli = !!nem?.olen, olen = nem?.olen ? kisiProfil(state, nem.olen, lang) : null, ds = kanli ? diyetSansi(state) : null;
  const bedel = kanli ? diyetBedeli(state) : reconcileCost(state), baris = p.money >= bedel && p.reconcile_turn !== state.turn && !p.dead, o = oran !== undefined ? yzOran(oran) : null;
  return <View style={{ gap: 10, padding: 10, marginBottom: 10, borderRadius: 10, borderWidth: 1.5, borderColor: "rgba(200,60,60,0.65)", backgroundColor: "#210E0B" }}>
    <View style={{ flexDirection: yon, gap: 10 }}>
      <Sahne id="nemesis" />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: "#F0A08E", textAlign: ta }}>{hasimBaslik}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentDim, textAlign: ta }}>{olen ? applyParams(t("cb.kanFor"), [yakAdi(t, lang, nem?.yak, olen.npc.gender), olen.npc.name]) : applyParams(t("cb.nemDesc"), [hasimAdi])}</Text>
        <View style={{ flexDirection: yon, flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4 }}>
          {o && <Text style={{ fontFamily: F.display, fontSize: 13, color: ORAN_RENK[o] }}>{t("yz.oran." + o)}</Text>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={[sayi, { color: C.sage }]}>{duelPower(p, "nemesis")}</Text><GameIcon name="crossed-swords" size={11} color={C.parchmentMuted} /><Text style={[sayi, { color: "#E8705F" }]}>{hasim.power}</Text></View>
        </View>
        <View style={{ flexDirection: yon, flexWrap: "wrap" }}><Cip dolu icon="skull" metin={t("cb.lethalDesc")} renk="#E8705F" /></View>
      </View>
    </View>
    <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 8 }}>
      <Dugme ton="kan" icon="crossed-swords" kapali={!girebilir} metin={t("cb.settle")} onPress={basla} style={{ flexGrow: 1, flexBasis: 120 }} />
      <Dugme ton="yesil" kapali={!baris} metin={applyParams(t(kanli ? "cb.diyet" : "cb.peaceOffer"), [bedel])} onPress={() => { hap("tap"); apply((s) => (kanli ? diyetOde(s) : reconcileNemesis(s))); }} style={{ flexGrow: 1, flexBasis: 120 }} />
      {ds && <Dugme metin={yuzdeL(ds.yuzde, lang)} etiket={`${t("sans.title")}: ${yuzdeL(ds.yuzde, lang)}`} onPress={diyetAc} />}
    </View>
    {ds && diyetAcik ? <SansDokumu kalemler={ds.kalemler} yuzde={ds.yuzde} /> : null}
  </View>;
}
type Dil = ReturnType<typeof useI18n>;
/** Hasım gerçek bir kişiyse kimin kanı için geldiği. */
const yakAdi = (t: Dil["t"], lang: Dil["lang"], yak: string | undefined, olenG?: string) => kucukHarf(t("kan.yak." + (yak || "kardes") + (yak === "baba" || yak === "anne" ? "" : olenG === "kadın" ? ".k" : ".e")), lang);

function KanDefteri({ state, acik, ac }: { state: GameState; acik: boolean; ac: () => void }) {
  const { t, lang, rtl } = useI18n(); const ta = rtl ? "right" as const : "left" as const;
  const kd = (state.kanDefteri || []).filter((x) => x.tur !== "canborcu"); if (!kd.length || state.player.dead) return null;
  return <Katlan icon="tombstone" baslik={t("kd.baslik")} ozet={String(kd.length)} acik={acik} onPress={ac}>
    {kd.map((x) => {
      const k = kisiProfil(state, x.id, lang); if (!k) return null;
      const o = x.olen ? kisiProfil(state, x.olen, lang) : null;
      const neden = x.tur === "yuzkarasi" ? t("kd.donus") : o ? applyParams(t("kd.satir"), ["", yakAdi(t, lang, x.yak, o.npc.gender), o.npc.name]).trim() : "";
      const durum = k.npc.age < 16 ? t("kd.cocuk") : state.turn >= x.vade ? t("kd.yakin") : t("kd.bekliyor");
      return <Text key={x.id} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: C.parchment, paddingVertical: 3, textAlign: ta }}>{k.npc.name}<Text style={{ color: C.parchmentMuted }}>{neden ? " · " + neden : ""} · {durum}</Text></Text>;
    })}
  </Katlan>;
}
