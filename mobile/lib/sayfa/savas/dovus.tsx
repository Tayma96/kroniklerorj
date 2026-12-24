// Dövüş ekranı: arena, tek satırlık tur sonucu, rakibin niyeti ve huyu, duruş ve dört hamle.
// Karar burada verilir, sonucu motor hesaplar (lib/combat.ts), arena gösterir. Canlandırma sürerken dokunmak onu atlar; hamle kuyruğa girmez.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignPressable as Pressable } from "../../design-pressable";
import { armorDefense, applyBattleOutcome, applyNemesisOutcome, hasShield, shieldBlockChance, tekeTek, weaponClass, yaraHali, yaraSirasi, sporKarsilasma, isTwoHanded, type GameState } from "../../game";
import { battleMoveCost, bitirHazir, eliBos, encounterWeapon, foeRhythm, HUY_TUR, MOVES, recoverAmount, silahKimligi, sonSatiri, STANCES, tahminiVurus, type BattleState, type CbLogEntry, type Move, type SonVurus, type Stance } from "../../combat";
import { yzOran, yzTuru } from "../../yuzlesme";
import { DuelArena, type ArenaNiyet } from "../../duel-arena";
import { dovusMekani } from "../../dovus-mekan";
import { AnlatimYuvasi } from "../../anlar";
import { YaraYolu } from "../../yara-ui";
import { GameIcon } from "../../icons";
import { hap } from "../../haptics";
import { playDefeat, playVictory } from "../../sound";
import { useSadeMod } from "../../use-sade-mod";
import { applyParams, useI18n, yuzdeL } from "../../i18n";
import { C, F } from "../../theme";
import { BilgiListesi, Cip, Dugme, hamleIkon, ORAN_RENK } from "./parca";

interface Props {
  bs: BattleState; encId: string; state: GameState; stance: Stance; setStance: (s: Stance) => void;
  ad: (m: Move, kim: "sen" | "o") => string; satir: (e: CbLogEntry) => string; kim: string;
  oyna: (m: Move) => void; bitir: () => void; uygulandi: boolean;
  cekilSor: boolean; setCekilSor: (x: boolean) => void; cekil: () => void; cekilBedeli: string;
}
const YENER: Record<"hamle" | "savustur" | "ozel", Move> = { hamle: "ozel", savustur: "hamle", ozel: "savustur" };
const DUZEN: Move[] = ["hamle", "ozel", "savustur", "toparlan"];

export function DovusEkrani({ bs, encId, state, stance, setStance, ad, satir, kim, oyna, bitir, uygulandi, cekilSor, setCekilSor, cekil, cekilBedeli }: Props) {
  const insets = useSafeAreaInsets(); const { width: W } = useWindowDimensions(); const { t, lang, rtl } = useI18n(); const sade = useSadeMod();
  const p = state.player, yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const mekan = dovusMekani(encId), wc = weaponClass(p), silah = wc ?? (eliBos(p) ? "yumruk" as const : "hizli" as const);
  const [bolge, setBolge] = useState(0), [panel, setPanel] = useState<"gunluk" | "bilgi" | null>(null);
  // Yayın açılış oku da bir vuruştur: ekran açılınca kendi canlandırmasıyla iner.
  const ok = bs.son ? 0 : Number(bs.log.find((x) => x.k === "cb.log.volley")?.p?.[0] || 0);
  const [okIndi, setOkIndi] = useState(!ok);
  useEffect(() => { if (okIndi) return; const z = setTimeout(() => setOkIndi(true), 450); return () => clearTimeout(z); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const okVurus = useMemo<SonVurus | null>(() => (ok ? { mv: "hamle", em: "hamle", sonuc: "isabet", verilen: ok, alinan: 0 } : null), [ok]);
  const no = bs.son ? bs.round : okIndi ? 1 : 0, vurus = bs.son ?? okVurus;
  const [biten, setBiten] = useState(no), [temas, setTemas] = useState(no), [atla, setAtla] = useState(0);
  const oynuyor = biten !== no;
  // Hareket sürerken düğmeler ve rozetler bir önceki turu gösterir; yenisi hareket bitince açılır.
  const eski = useRef(bs); useEffect(() => { if (!oynuyor) eski.current = bs; }, [oynuyor, bs]);
  useEffect(() => { if (!oynuyor) return; const z = setTimeout(() => { setTemas(no); setBiten(no); }, 6000); return () => clearTimeout(z); }, [oynuyor, no]); // hareket haber vermezse düğmeler kilitli kalmasın
  const g = oynuyor ? eski.current : bs, bitti = bs.over && !oynuyor;
  useEffect(() => { if (!bitti) return; if (bs.won) { playVictory(); hap("success"); } else { playDefeat(); hap("error"); } }, [bitti]); // eslint-disable-line react-hooks/exhaustive-deps

  const niyet = useMemo<ArenaNiyet | null>(() => {
    const a = bs.intentShown ?? bs.enemyIntent;
    return bs.over || a === "toparlan" ? null : { gorunen: a, oteki: bs.intentAlt && bs.intentAlt !== "toparlan" ? bs.intentAlt : null };
  }, [bs]);
  const arenaW = Math.min(W - 16, 560), arenaH = Math.max(196, Math.min(460, (bolge || 300) - (bolge > 330 ? 82 : 62)));

  // Tur satırı: temas anında değişir. Açılışta günlüğün son satırı durur.
  const okunan = temas === no ? bs : eski.current;
  const girdi: CbLogEntry | undefined = bitti || !okunan.son ? okunan.log[okunan.log.length - 1] : sonSatiri({ ...okunan.son, fent: false }); // yalan niyet satırı uzatmaz, çipte durur
  const v = okunan.son, iyi = bitti ? bs.won : !v || v.sonuc === "nefes" ? null : v.verilen > v.alinan ? true : v.verilen < v.alinan ? false : null;
  const kenar = iyi === null ? C.borderHi : iyi ? C.gold : C.blood;
  const kimlik = silahKimligi(p), kimlikMetni = applyParams(t("cb.wp." + kimlik.tur), [yuzdeL(kimlik.yuzde, lang)]);
  const blok = hasShield(p) ? yuzdeL(Math.round(shieldBlockChance(p, stance === "savunmaci") * 100), lang) : null;
  const cipler: { icon: string; metin: string; renk: string }[] = [];
  if (!bs.over && v) {
    if (v.fent && (okunan.repetition || 0) < 2) cipler.push({ icon: "eye", metin: t("cb.log.feint").replace(/^[\s·]+/, ""), renk: C.ember });
    if (v.nefessiz) cipler.push({ icon: "hourglass", metin: t("cb.cip.nefessiz"), renk: C.ember });
    if (v.ustun) cipler.push({ icon: "star", metin: t("cb.cip.ustun"), renk: C.goldBright });
    if (v.pay && wc) cipler.push({ icon: "crossed-swords", metin: `${t("wc." + wc)} +${yuzdeL(kimlik.yuzde, lang)}`, renk: C.gold });
    if ((okunan.repetition || 0) >= 2) cipler.push({ icon: "eye", metin: t("war.predictable"), renk: C.ember });
  } else if (!v) {
    cipler.push({ icon: wc || !eliBos(p) ? "crossed-swords" : "fist", metin: kimlikMetni, renk: kimlik.tur === "bos" ? C.ember : C.gold });
    if (blok) cipler.push({ icon: "kite", metin: `${t("cb.block")} ${blok}`, renk: C.sage });
  }

  const bas = (m: Move) => { if (oynuyor) { setAtla((x) => x + 1); return; } if (panel) setPanel(null); oyna(m); };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: yon, alignItems: "center", minHeight: 46, paddingHorizontal: 6 }}>
        <View style={{ width: 88, alignItems: rtl ? "flex-end" : "flex-start" }}>
          {!bs.over && <Pressable accessibilityRole="button" accessibilityLabel={t("cb.fleeTitle")} onPress={() => { hap("tap"); setCekilSor(!cekilSor); }} style={{ flexDirection: yon, alignItems: "center", gap: 5, paddingHorizontal: 8 }}>
            <GameIcon name="walk" size={14} color={C.parchmentMuted} /><Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentMuted }}>{t("cb.flee")}</Text>
          </Pressable>}
        </View>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text numberOfLines={2} style={{ fontFamily: F.display, fontSize: 15, lineHeight: 19, color: C.parchment, textAlign: "center" }}>{bs.enemyName}</Text>
          {bs.lethal && <View style={{ flexDirection: yon, alignItems: "center", gap: 4 }}><GameIcon name="skull" size={11} color={C.blood} /><Text style={{ fontFamily: F.display, fontSize: 12, color: "#E8705F" }}>{t("cb.lethal")}</Text></View>}
        </View>
        <View style={{ width: 88, flexDirection: yon, justifyContent: "flex-end" }}>
          {(["gunluk", "bilgi"] as const).map((x) => <Pressable key={x} hitSlop={0} accessibilityRole="button" accessibilityLabel={t("cb." + x)} accessibilityState={{ expanded: panel === x }} onPress={() => { hap("tap"); setPanel(panel === x ? null : x); }} style={{ width: 44, alignItems: "center" }}>
            <GameIcon name={x === "gunluk" ? "scroll" : "book"} size={18} color={panel === x ? C.gold : C.parchmentMuted} />
          </Pressable>)}
        </View>
      </View>

      <View style={{ flex: 1 }} onLayout={(e) => setBolge(e.nativeEvent.layout.height)}>
        <ScrollView contentContainerStyle={{ paddingBottom: 4 }} bounces={false}>
          <Pressable accessible={false} hitSlop={0} onPress={() => { if (oynuyor) setAtla((x) => x + 1); }}>
            <DuelArena genislik={arenaW} yukseklik={arenaH} mekan={mekan} no={no} vurus={vurus} bitti={bs.over ? (bs.won ? "sag" : "sol") : null} niyet={niyet} atla={atla}
              sol={{ ad: t("cb.you"), can: bs.playerHp, azami: bs.playerMax, silah, kadin: p.gender === "kadın", kalkan: hasShield(p), zirhli: armorDefense(p) >= 8, ikiElli: isTwoHanded(p.equipped?.silah), ustunluk: g.momentum || 0, nefes: bs.breath ?? 100, nefesAzami: bs.breathMax ?? 100 }}
              sag={{ ad: kim, can: okIndi ? bs.enemyHp : bs.enemyHp + ok, azami: bs.enemyMax, silah: encounterWeapon(encId), agir: bs.arch === "kaba" && mekan.rakip.zirhli, kalkan: bs.arch === "asker" && encounterWeapon(encId) === "kesici" }}
              onTemas={() => setTemas(no)} onBitti={() => { setTemas(no); setBiten(no); }} />
          </Pressable>
          <View accessible accessibilityLiveRegion="polite" style={{ width: arenaW, alignSelf: "center", marginTop: 6, minHeight: 52, paddingHorizontal: 11, paddingVertical: 5, gap: 4, justifyContent: "center", [rtl ? "borderRightWidth" : "borderLeftWidth"]: 3, borderColor: kenar }}>
            <Text style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 20, color: C.parchment, textAlign: ta }}>{bitti && !bs.lethal ? t(`enc.${encId}.${bs.won ? "w" : "l"}`) : girdi ? satir(girdi) : ""}</Text>
            {cipler.length > 0 && <View style={{ flexDirection: yon, flexWrap: "wrap", gap: 5 }}>{cipler.slice(0, 3).map((x) => <Cip key={x.metin} {...x} />)}</View>}
          </View>
        </ScrollView>
        {panel && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,7,4,0.96)" }]}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {panel === "gunluk" ? [...okunan.log].reverse().map((l, i) => <Text key={i} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: i ? C.parchmentMuted : C.parchment, marginBottom: 6, textAlign: ta }}>{satir(l)}</Text>)
              : <BilgiListesi satirlar={[
                { icon: "crossed-swords", metin: t("cb.b.ucgen") }, { icon: "eye", metin: t("cb.b.niyet") }, { icon: "hourglass", metin: t("cb.b.huy") }, { icon: "star", metin: t("cb.b.bitiris") }, { icon: "undo", metin: t("cb.b.tekrar") },
                { icon: "fist", metin: `${kimlik.tur === "bos" || kimlik.tur === "bicak" ? "" : t("wc." + kimlik.tur) + ": "}${kimlikMetni}` },
                { icon: "shield", metin: `${t("cb.yourPower")} ${bs.pp ?? 0} · ${t("cb.stance.savunmaci")}: ${t("cb.stanceHint.savunmaci")}` }, { icon: "flame", metin: `${t("cb.stance.saldirgan")}: ${t("cb.stanceHint.saldirgan")}` },
                ...(tekeTek(encId) && (p.retinue || 0) > 0 ? [{ icon: "family", metin: t("cb.teke") }] : []),
              ]} />}
          </ScrollView>
        </View>}
        <AnlatimYuvasi gizli />
      </View>

      <View style={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: insets.bottom + 8, borderTopWidth: 1, borderTopColor: C.border }}>
        <View style={{ width: "100%", maxWidth: 560, alignSelf: "center" }}>
          {bitti ? <Sonuc bs={bs} encId={encId} state={state} uygulandi={uygulandi} bitir={bitir} ad={ad} sade={sade} />
            : cekilSor && !bs.over ? <View accessibilityLiveRegion="polite" style={{ gap: 10, paddingVertical: 6 }}>
              <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: "center" }}>{t("cb.fleeTitle")}</Text>
              <View style={{ flexDirection: yon, flexWrap: "wrap", justifyContent: "center", gap: 6 }}><Cip icon="walk" metin={cekilBedeli} renk={C.emberSoft} /></View>
              <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentMuted, textAlign: "center" }}>{t("cb.fleeWounds")}</Text>
              <View style={{ flexDirection: yon, gap: 8 }}>
                <Dugme ton="kan" metin={t("cb.fleeYes")} etiket={`${t("cb.fleeYes")}. ${cekilBedeli}`} onPress={cekil} style={{ flex: 1 }} />
                <Dugme ton="altin" metin={t("cb.fleeNo")} onPress={() => { hap("tap"); setCekilSor(false); }} style={{ flex: 1 }} />
              </View>
            </View>
            : <Kumanda bs={g} p={p} stance={stance} setStance={setStance} ad={ad} bas={bas} bekle={oynuyor || bs.over} genis={W} />}
        </View>
      </View>
    </View>
  );
}

/** Rakibin niyeti ve huyu, duruş satırı, 2×2 hamle. */
function Kumanda({ bs, p, stance, setStance, ad, bas, bekle, genis }: { bs: BattleState; p: GameState["player"]; stance: Stance; setStance: (s: Stance) => void; ad: Props["ad"]; bas: (m: Move) => void; bekle: boolean; genis: number }) {
  const { t, lang, rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const gor = bs.intentShown ?? bs.enemyIntent, oran = yzOran(bs.readP ?? 0.5), h = foeRhythm(bs);
  const niyetAdi = bs.intentAlt ? applyParams(t("cb.intentOr"), [ad(gor, "o"), ad(bs.intentAlt, "o")]) : ad(gor, "o");
  const huyMetni = h.caresiz ? t("cb.huyCaresiz") : !h.acik ? applyParams(t("cb.huyBekle"), [Math.min(HUY_TUR, bs.round - 1)]) : h.dizi ? "" : t("cb.huyUsta");
  const kutu = { flex: 1, minHeight: 50, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 7, borderWidth: 1, borderColor: "rgba(201,168,76,0.35)", backgroundColor: "rgba(201,168,76,0.07)", justifyContent: "center" as const };
  const baslik = { fontFamily: F.display, fontSize: 12, lineHeight: 16, color: C.parchmentMuted, textAlign: ta } as const;
  const nefes = bs.breath ?? 100, dolu = nefes >= (bs.breathMax ?? 100);
  return <View style={{ gap: 6, opacity: bekle ? 0.62 : 1 }}>
    <View accessibilityLiveRegion="polite" style={{ flexDirection: yon, gap: 6 }}>
      <View accessible accessibilityLabel={`${t("cb.gorunen")}: ${niyetAdi}. ${t("yz.oran." + oran)}`} style={kutu}>
        <Text style={baslik}>{t("cb.gorunen")} · <Text style={{ color: ORAN_RENK[oran] }}>{t("yz.oran." + oran)}</Text></Text>
        <View style={{ flexDirection: yon, alignItems: "center", gap: 6 }}>
          <GameIcon name={hamleIkon(gor)} size={15} color={C.goldBright} />
          <Text style={{ flexShrink: 1, fontFamily: F.display, fontSize: 13, lineHeight: 18, color: C.parchment, textAlign: ta }}>{niyetAdi}</Text>
        </View>
      </View>
      <View accessible accessibilityLabel={`${t("cb.huyBas")}: ${huyMetni || (h.dizi || []).map((m) => ad(m, "o")).join(", ")}${h.acik && h.beklenen ? ". " + ad(h.beklenen, "o") : ""}`} style={kutu}>
        <Text style={baslik}>{t("cb.huyBas")}</Text>
        {huyMetni ? <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: h.caresiz ? C.emberSoft : C.parchmentDim, textAlign: ta }}>{huyMetni}</Text>
          : <View style={{ flexDirection: yon, alignItems: "center", gap: 3 }}>
            {h.dizi!.map((m, i) => <View key={i} style={{ flexDirection: yon, alignItems: "center", gap: 3 }}>
              {i > 0 && <Text style={{ fontSize: 12, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>}
              <View style={{ width: 25, height: 22, borderRadius: 5, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: i === h.yer ? C.goldBright : "transparent", backgroundColor: i === h.yer ? "rgba(243,210,122,0.2)" : "transparent" }}><GameIcon name={hamleIkon(m)} size={14} color={i === h.yer ? C.goldBright : C.goldDim} /></View>
            </View>)}
          </View>}
      </View>
    </View>
    <View style={{ flexDirection: yon, gap: 6 }}>
      {STANCES.map((s) => {
        const on = stance === s.id;
        return <Pressable key={s.id} hitSlop={0} accessibilityRole="button" accessibilityState={{ selected: on, disabled: bekle }} disabled={bekle} accessibilityLabel={`${t("cb.stance." + s.id)}. ${t("cb.stanceHint." + s.id)}. ${yuzdeL(Math.round(s.atk * 100), lang)} / ${yuzdeL(Math.round(s.def * 100), lang)}`} onPress={() => { hap("selection"); setStance(s.id); }}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, alignItems: "center", paddingVertical: 4, borderRadius: 7, borderWidth: 1, borderColor: on ? C.gold : C.border, backgroundColor: on ? "#2E2413" : pressed ? C.cardHi : C.bg })}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: F.display, fontSize: genis < 360 ? 12 : 13, lineHeight: 17, color: on ? C.goldBright : C.parchmentMuted, paddingHorizontal: 3 }}>{t("cb.stance." + s.id)}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
            <GameIcon name="crossed-swords" size={9} color={C.parchmentMuted} /><Text style={sayi}>{Math.round(s.atk * 100)}</Text>
            <View style={{ width: 3 }} /><GameIcon name="shield" size={9} color={C.parchmentMuted} /><Text style={sayi}>{Math.round(s.def * 100)}</Text>
          </View>
        </Pressable>;
      })}
    </View>
    {[DUZEN.slice(0, 2), DUZEN.slice(2)].map((satir, si) => <View key={si} style={{ flexDirection: yon, gap: 6 }}>
      {satir.map((m) => {
        const kapali = m === "toparlan" && dolu, bitiris = m === "ozel" && bitirHazir(bs, stance), bedel = battleMoveCost(m, stance), eksik = m !== "toparlan" && nefes < bedel;
        const adi = bitiris ? t("cb.bitiris") : ad(m, "sen"), alt = m === "toparlan" ? t("cb.toparlanD") : bitiris ? t("cb.bitirisD") : applyParams(t("cb.yener"), [ad(YENER[m], "o")]);
        const vurur = m === "toparlan" ? 0 : tahminiVurus(bs, p, m, stance), renk = bitiris ? C.inkOnGold : C.parchment, soluk = bitiris ? "#4A3812" : C.parchmentMuted;
        const nefesMetni = m === "toparlan" ? `+${recoverAmount(bs, p)}` : `−${bedel}`;
        return <Pressable key={m} hitSlop={0} accessibilityRole="button" accessibilityState={{ disabled: kapali, busy: bekle }} disabled={kapali} onPress={() => bas(m)}
          accessibilityLabel={`${adi}. ${alt}. ${t("war.breath")} ${nefesMetni}${vurur ? `. ${t("yz.rakip")} −${vurur}` : ""}`}
          style={({ pressed }) => ({ flex: 1, minHeight: 58, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 9, borderWidth: 1.5, borderBottomWidth: pressed ? 1.5 : 3, borderColor: bitiris ? C.goldBright : eksik ? C.ember + "99" : pressed ? C.gold : C.borderHi, backgroundColor: bitiris ? C.gold : pressed ? C.cardHi : C.card, opacity: kapali ? 0.42 : 1, transform: [{ translateY: pressed ? 1.5 : 0 }, { scale: pressed ? 0.98 : 1 }] })}>
          <View style={{ flexDirection: yon, alignItems: "center", gap: 7 }}>
            <GameIcon name={bitiris ? "star" : hamleIkon(m)} size={18} color={bitiris ? C.inkOnGold : C.gold} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, fontFamily: F.display, fontSize: 14, lineHeight: 19, color: renk, textAlign: ta }}>{adi}</Text>
            {vurur > 0 && <Text style={{ fontFamily: F.display, fontSize: 14, color: bitiris ? C.inkOnGold : C.goldBright }}>−{vurur}</Text>}
          </View>
          <View style={{ flexDirection: yon, alignItems: "center", gap: 4, marginTop: 1 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.serif, fontSize: genis < 360 ? 13 : 14, lineHeight: 18, color: soluk, textAlign: ta }}>{alt}</Text>
            <GameIcon name="hourglass" size={10} color={eksik ? C.ember : m === "toparlan" ? C.sage : soluk} />
            <Text style={{ fontFamily: F.display, fontSize: 12, color: eksik ? C.ember : m === "toparlan" ? "#8FCB9B" : soluk }}>{nefesMetni}</Text>
          </View>
        </Pressable>;
      })}
    </View>)}
  </View>;
}
const sayi = { fontFamily: F.serif, fontSize: 13, lineHeight: 16, color: C.parchmentDim } as const;

/** Bitiş: kayda yazılacak sonucun aynısı sahnenin altında; ayrı pencere açılmaz. */
function Sonuc({ bs, encId, state, uygulandi, bitir, ad, sade }: { bs: BattleState; encId: string; state: GameState; uygulandi: boolean; bitir: () => void; ad: Props["ad"]; sade: boolean }) {
  const { t, lang, rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const; const p = state.player;
  const son = useMemo(() => (uygulandi ? null : encId === "nemesis" ? applyNemesisOutcome(state, bs.won, bs.playerHp) : applyBattleOutcome(state, encId, bs.won, bs.playerHp)), [state, encId, bs, uygulandi]);
  if (!son) return null;
  const q = son.player, olum = !bs.won && !!bs.lethal, fark = (a: number, b: number) => Math.round(b) - Math.round(a), im = (n: number) => (n > 0 ? "+" : "−") + Math.abs(n);
  const c: { icon: string; metin: string; renk: string }[] = [];
  const akce = fark(p.money, q.money), un = fark(p.fame, q.fame), seref = fark(p.honor, q.honor), korku = fark(p.fear, q.fear), can = fark(p.health, q.health);
  if (akce) c.push({ icon: "coins", metin: im(akce), renk: akce > 0 ? C.goldBright : C.emberSoft });
  if (un) c.push({ icon: "star", metin: `${t("cb.fame")} ${im(un)}`, renk: un > 0 ? C.gold : C.emberSoft });
  if (seref) c.push({ icon: "medal", metin: `${t("soc.honor.l")} ${im(seref)}`, renk: seref > 0 ? C.gold : C.emberSoft });
  if (korku > 0) c.push({ icon: "skull", metin: `${t("soc.fear.l")} ${im(korku)}`, renk: C.parchmentDim });
  if (can && !olum) c.push({ icon: "saglik", metin: `${Math.round(p.health)} → ${Math.round(q.health)}`, renk: can < -20 ? C.emberSoft : C.parchmentDim });
  for (const y of (q.injuries || []).slice((p.injuries || []).length)) c.push({ icon: "herbs", metin: t("wound." + yaraSirasi(y.label)), renk: C.emberSoft });
  const h = foeRhythm(bs); // yenilgiden kalan ders: rakibin huyu bir dahaki sefere elinde
  return <View style={{ gap: 9, paddingVertical: 4 }}>
    <View style={{ flexDirection: yon, flexWrap: "wrap", justifyContent: "center", gap: 7 }}>
      {c.map((x, i) => <Animated.View key={x.metin} entering={sade ? undefined : FadeInDown.delay(120 + i * 110).duration(260)}><Cip dolu {...x} /></Animated.View>)}
    </View>
    {!bs.won && !olum && h.dizi && <View accessible accessibilityLabel={`${t("cb.huyBas")}: ${h.dizi.map((m) => ad(m, "o")).join(", ")}`} style={{ flexDirection: yon, justifyContent: "center", alignItems: "center", gap: 6 }}>
      <Text style={{ fontFamily: F.display, fontSize: 13, color: C.parchmentMuted }}>{t("cb.huyBas")}</Text>
      {h.dizi.map((m, i) => <View key={i} style={{ flexDirection: yon, alignItems: "center", gap: 6 }}>{i > 0 && <Text style={{ fontSize: 12, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>}<GameIcon name={hamleIkon(m)} size={16} color={C.goldBright} /></View>)}
    </View>}
    {!olum && (!bs.won || yaraHali(son)) && !(sporKarsilasma(encId) && !yaraHali(son)) && <YaraYolu durum={son} once={bitir} />}
    <Dugme ton={olum ? "kan" : "altin"} metin={bs.won ? t("cb.claim") : olum ? t("cb.fate") : t("yz.devam")} onPress={bitir} style={{ minHeight: 50 }} />
  </View>;
}
