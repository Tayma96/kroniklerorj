// Dövüş ekranı: sahne (tur satırı, rakibin niyeti ve duruş seçici içinde) ve altta dört hamle. Bütün sayılar Bilgi'dedir.
// Karar burada verilir, sonucu motor hesaplar (lib/combat.ts), arena gösterir. Canlandırma sürerken dokunmak onu atlar; hamle kuyruğa girmez.
import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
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
  cekilSor: boolean; setCekilSor: (x: boolean) => void; cekil: () => void; cekilBedeli: string; onHazir?: () => void;
}
const YENER: Record<"hamle" | "savustur" | "ozel", Move> = { hamle: "ozel", savustur: "hamle", ozel: "savustur" };
const DUZEN: Move[] = ["hamle", "ozel", "savustur", "toparlan"];

export function DovusEkrani({ bs, encId, state, stance, setStance, ad, satir, kim, oyna, bitir, uygulandi, cekilSor, setCekilSor, cekil, cekilBedeli, onHazir }: Props) {
  const insets = useSafeAreaInsets(); const { width: W, height: EH } = useWindowDimensions(); const { t, lang, rtl } = useI18n(); const sade = useSadeMod();
  const p = state.player, yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const mekan = dovusMekani(encId), wc = weaponClass(p), silah = wc ?? (eliBos(p) ? "yumruk" as const : "hizli" as const);
  const [bolge, setBolge] = useState(0), [panel, setPanel] = useState<"gunluk" | "bilgi" | null>(null);
  // Yayın açılış oku da bir vuruştur: ekran açılınca kendi canlandırmasıyla iner.
  const ok = bs.son ? 0 : Number(bs.log.find((x) => x.k === "cb.log.volley")?.p?.[0] || 0);
  const [okIndi, setOkIndi] = useState(!ok);
  const [hazir, setHazir] = useState(false);
  useEffect(() => { if (okIndi || !hazir) return; const z = setTimeout(() => setOkIndi(true), 450); return () => clearTimeout(z); }, [hazir]); // eslint-disable-line react-hooks/exhaustive-deps
  const okVurus = useMemo<SonVurus | null>(() => (ok ? { mv: "hamle", em: "hamle", sonuc: "isabet", verilen: ok, alinan: 0 } : null), [ok]);
  const no = bs.son ? bs.round : okIndi ? 1 : 0, vurus = bs.son ?? okVurus;
  const [biten, setBiten] = useState(no), [temas, setTemas] = useState(no), [atla, setAtla] = useState(0);
  const oynuyor = biten !== no;
  // Hareket sürerken düğmeler ve rozetler bir önceki turu gösterir; yenisi hareket bitince açılır.
  const eski = useRef(bs); useEffect(() => { if (!oynuyor) eski.current = bs; }, [oynuyor, bs]);
  useEffect(() => { if (!oynuyor) return; const z = setTimeout(() => { setTemas(no); setBiten(no); }, 6000); return () => clearTimeout(z); }, [oynuyor, no]); // hareket haber vermezse düğmeler kilitli kalmasın
  const g = oynuyor ? eski.current : bs, bitti = bs.over && !oynuyor;
  useEffect(() => { if (!bitti) return; if (bs.won) { playVictory(); hap("success"); } else { playDefeat(); hap("error"); } }, [bitti]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kayda geçecek sonuç tek yerden okunur: çubuk, sayı ve satır aynı canı gösterir.
  const son = useMemo(() => (!bs.over || uygulandi ? null : encId === "nemesis" ? applyNemesisOutcome(state, bs.won, bs.playerHp) : applyBattleOutcome(state, encId, bs.won, bs.playerHp)), [state, encId, bs, uygulandi]);
  const sonCan = bitti && son ? Math.round(son.player.health) : null;
  const niyet = useMemo<ArenaNiyet | null>(() => {
    const a = bs.intentShown ?? bs.enemyIntent;
    return bs.over || a === "toparlan" ? null : { gorunen: a, oteki: bs.intentAlt && bs.intentAlt !== "toparlan" ? bs.intentAlt : null };
  }, [bs]);
  const arenaW = Math.min(W - 16, 560), arenaH = Math.max(196, Math.min(620, (bolge || EH - insets.top - insets.bottom - 193) - 4));

  // Tur satırı: temas anında değişir. Açılışta günlüğün son satırı durur.
  const okunan = temas === no ? bs : eski.current;
  const girdi: CbLogEntry | undefined = bitti || !okunan.son ? okunan.log[okunan.log.length - 1] : sonSatiri({ ...okunan.son, fent: false }); // yalan niyet satırı uzatmaz, uyarıda durur
  const v = okunan.son, iyi = bitti ? bs.won : !v || v.sonuc === "nefes" ? null : v.verilen > v.alinan ? true : v.verilen < v.alinan ? false : null;
  const kimlik = silahKimligi(p), kimlikMetni = applyParams(t("cb.wp." + kimlik.tur), [yuzdeL(kimlik.yuzde, lang)]);
  const blok = hasShield(p) ? yuzdeL(Math.round(shieldBlockChance(p, stance === "savunmaci") * 100), lang) : null;
  // Huy yalnız çözüldüğü tur söylenir; sonra Bilgi'de durur.
  const h = foeRhythm(g), huyTuru = useRef<{ dizi: number; care: number }>({ dizi: 0, care: 0 });
  if (h.acik && !huyTuru.current.dizi) huyTuru.current.dizi = no; if (h.caresiz && !huyTuru.current.care) huyTuru.current.care = no;
  const huyYeni = !oynuyor && !bs.over && (h.caresiz ? huyTuru.current.care === no : h.acik && huyTuru.current.dizi === no);
  // Satırın yanında en çok bir uyarı: yapılabilecek bir şey söyleyen önce gelir.
  const uyari = bs.over || !v ? null : (okunan.repetition || 0) >= 2 ? { icon: "eye", metin: t("war.predictable") } : v.fent ? { icon: "eye", metin: t("cb.cip.fent") } : v.nefessiz ? { icon: "hourglass", metin: t("cb.cip.nefessiz") } : null;
  const gor = bs.intentShown ?? bs.enemyIntent, niyetAdi = bs.intentAlt ? applyParams(t("cb.intentOr"), [ad(gor, "o"), ad(bs.intentAlt, "o")]) : ad(gor, "o");
  const metin = bitti && !bs.lethal ? t(`enc.${encId}.${bs.won ? "w" : "l"}`) : !v && !p.zafer && !p.bozgun ? t("cb.b.ucgen") : girdi ? satir(girdi) : ""; // ilk dövüşte üçgen bir kez sahnede
  const siradaki = STANCES[(STANCES.findIndex((x) => x.id === stance) + 1) % STANCES.length].id, bekle = oynuyor || bs.over;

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
        <Pressable accessible={false} hitSlop={0} style={{ width: arenaW, height: arenaH, alignSelf: "center" }} onPress={() => { if (oynuyor) setAtla((x) => x + 1); }}>
          <DuelArena genislik={arenaW} yukseklik={arenaH} mekan={mekan} no={no} vurus={vurus} bitti={bs.over ? (bs.won ? "sag" : "sol") : null} niyet={niyet} atla={atla} sonCan={sonCan} onHazir={() => { setHazir(true); onHazir?.(); }}
            sol={{ ad: t("cb.you"), can: bs.playerHp, azami: bs.playerMax, silah, kadin: p.gender === "kadın", kalkan: hasShield(p), zirhli: armorDefense(p) >= 8, ikiElli: isTwoHanded(p.equipped?.silah), ustunluk: g.momentum || 0, nefes: bs.breath ?? 100, nefesAzami: bs.breathMax ?? 100, durus: stance === "saldirgan" ? 1 : stance === "savunmaci" ? -1 : 0 }}
            sag={{ ad: kim, can: okIndi ? bs.enemyHp : bs.enemyHp + ok, azami: bs.enemyMax, silah: encounterWeapon(encId), agir: bs.arch === "kaba" && mekan.rakip.zirhli, kalkan: bs.arch === "asker" && encounterWeapon(encId) === "kesici" }}
            onTemas={() => setTemas(no)} onBitti={() => { setTemas(no); setBiten(no); }} />
          {/* Senin duruşun solda (dokun: sıradaki), rakibin niyeti sağda; arena yönü bütün dillerde aynıdır */}
          {!bs.over && <View pointerEvents="box-none" style={{ position: "absolute", top: 50, left: 8, right: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, opacity: bekle ? 0 : 1 }}>
            <Pressable hitSlop={0} disabled={bekle} accessibilityRole="button" accessibilityState={{ disabled: bekle }} accessibilityLabel={`${t("cb.stance." + stance)}. ${t("cb.stanceHint." + stance)}. ${t("cb.stance." + siradaki)}`} onPress={() => { hap("selection"); setStance(siradaki); }} style={{ minHeight: 44, justifyContent: "center" }}>
              <View style={[rozet, { flexDirection: yon, borderColor: C.goldDim }]}><GameIcon name={stance === "savunmaci" ? "shield" : stance === "saldirgan" ? "crossed-swords" : "scales"} size={14} color={C.goldBright} /><Text style={rozetYazi}>{t("cb.stance." + stance)}</Text>
                <View style={{ gap: 2 }}>{STANCES.map((x) => <View key={x.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: x.id === stance ? C.goldBright : C.goldDim + "88" }} />)}</View></View>
            </Pressable>
            <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${t("cb.gorunen")}: ${niyetAdi}`} style={[rozet, { flexShrink: 1, flexDirection: yon, borderColor: "rgba(208,83,63,0.75)" }]}><GameIcon name={hamleIkon(gor)} size={15} color="#F0A08E" /><Text numberOfLines={2} style={[rozetYazi, { flexShrink: 1, textAlign: ta }]}>{niyetAdi}</Text></View>
          </View>}
          <View pointerEvents="none" style={{ position: "absolute", left: 1, right: 1, bottom: 1, borderBottomLeftRadius: 11, borderBottomRightRadius: 11, overflow: "hidden", paddingTop: 16, paddingBottom: 9, paddingHorizontal: 12, gap: 5, alignItems: "center" }}>
            <LinearGradient colors={["rgba(8,5,3,0)", "rgba(8,5,3,0.82)"]} locations={[0, 0.5]} style={StyleSheet.absoluteFill} />
            {huyYeni && <Animated.View entering={sade ? undefined : FadeInDown.duration(260)}><HuySatiri h={h} ad={ad} /></Animated.View>}
            <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: yon, flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: 8, rowGap: 4 }}>
              {!!metin && <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 16, lineHeight: 20, color: iyi === null ? C.parchment : iyi ? C.goldBright : "#F0A08E", textAlign: "center" }}>{metin}</Text>}
              {uyari && !huyYeni && <Cip dolu {...uyari} renk={C.ember} />}
            </View>
          </View>
        </Pressable>
        {panel && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,7,4,0.96)" }]}>
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {panel === "gunluk" ? [...okunan.log].reverse().map((l, i) => <Text key={i} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: i ? C.parchmentMuted : C.parchment, marginBottom: 6, textAlign: ta }}>{satir(l)}</Text>)
              : <BilgiListesi satirlar={[
                { icon: "crossed-swords", metin: t("cb.b.ucgen") }, { icon: "eye", metin: t("cb.b.niyet") }, { icon: "hourglass", metin: t("cb.b.huy") }, { icon: "star", metin: t("cb.b.bitiris") }, { icon: "undo", metin: t("cb.b.tekrar") },
                { icon: "hourglass", metin: h.acik || h.caresiz ? <HuySatiri h={h} ad={ad} /> : applyParams(t("cb.huyBekle"), [Math.min(HUY_TUR, g.round - 1)]) },
                { icon: "eye", metin: <Text>{t("cb.gorunen")}: <Text style={{ color: ORAN_RENK[yzOran(g.readP ?? 0.5)] }}>{t("yz.oran." + yzOran(g.readP ?? 0.5))}</Text></Text> },
                ...DUZEN.map((m) => ({ icon: hamleIkon(m), metin: m === "toparlan" ? `${ad(m, "sen")}: ${t("war.breath")} +${recoverAmount(g, p)}` : `${ad(m, "sen")}: ${applyParams(t("cb.yener"), [ad(YENER[m], "o")])} · ${t("war.breath")} −${battleMoveCost(m, stance)}` })),
                ...STANCES.map((x) => ({ icon: x.id === "savunmaci" ? "shield" : x.id === "saldirgan" ? "crossed-swords" : "scales", metin: `${t("cb.stance." + x.id)} ${Math.round(x.atk * 100)} / ${Math.round(x.def * 100)}: ${t("cb.stanceHint." + x.id)}` })),
                ...(blok ? [{ icon: "kite", metin: `${t("cb.block")} ${blok}` }] : []),
                { icon: "fist", metin: `${kimlik.tur === "bos" || kimlik.tur === "bicak" ? "" : t("wc." + kimlik.tur) + ": "}${kimlikMetni}` },
                ...(tekeTek(encId) && (p.retinue || 0) > 0 ? [{ icon: "family", metin: t("cb.teke") }] : []),
              ]} />}
          </ScrollView>
        </View>}
        <AnlatimYuvasi gizli />
      </View>

      <View style={{ paddingHorizontal: 8, paddingTop: 6, paddingBottom: insets.bottom + 8 }}>
        <View style={{ width: "100%", maxWidth: 560, alignSelf: "center" }}>
          {bitti ? <Sonuc bs={bs} encId={encId} state={state} son={son} bitir={bitir} ad={ad} sade={sade} />
            : cekilSor && !bs.over ? <View accessibilityLiveRegion="polite" style={{ gap: 10, paddingVertical: 6 }}>
              <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: "center" }}>{t("cb.fleeTitle")}</Text>
              <View style={{ flexDirection: yon, flexWrap: "wrap", justifyContent: "center", gap: 6 }}><Cip icon="walk" metin={cekilBedeli} renk={C.emberSoft} /></View>
              <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 19, color: C.parchmentMuted, textAlign: "center" }}>{t("cb.fleeWounds")}</Text>
              <View style={{ flexDirection: yon, gap: 8 }}>
                <Dugme ton="kan" metin={t("cb.fleeYes")} etiket={`${t("cb.fleeYes")}. ${cekilBedeli}`} onPress={cekil} style={{ flex: 1 }} />
                <Dugme ton="altin" metin={t("cb.fleeNo")} onPress={() => { hap("tap"); setCekilSor(false); }} style={{ flex: 1 }} />
              </View>
            </View>
            : <Kumanda bs={g} p={p} stance={stance} ad={ad} bas={bas} bekle={bekle} genis={W} />}
        </View>
      </View>
    </View>
  );
}

const rozet = { alignItems: "center", gap: 7, minHeight: 32, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, backgroundColor: "rgba(10,7,4,0.72)" } as const;
const rozetYazi = { fontFamily: F.display, fontSize: 13, lineHeight: 17, color: C.parchment } as const;

/** Rakibin huyu: hamle ritmi simgelerle, sıradaki yanık. */
function HuySatiri({ h, ad }: { h: ReturnType<typeof foeRhythm>; ad: Props["ad"] }) {
  const { t, rtl } = useI18n(), yon = rtl ? "row-reverse" as const : "row" as const;
  const yazi = h.caresiz ? t("cb.huyCaresiz") : h.dizi ? "" : t("cb.huyUsta");
  return <View accessible accessibilityLabel={`${t("cb.huyBas")}: ${yazi || h.dizi!.map((m) => ad(m, "o")).join(", ")}`} style={[rozet, { flexDirection: yon, borderColor: C.goldBright }]}>
    <Text style={[rozetYazi, { color: C.goldBright }]}>{yazi || t("cb.huyBas")}</Text>
    {!yazi && h.dizi!.map((m, i) => <View key={i} style={{ flexDirection: yon, alignItems: "center", gap: 5 }}>{i > 0 && <Text style={{ fontSize: 12, color: C.goldDim }}>{rtl ? "‹" : "›"}</Text>}<GameIcon name={hamleIkon(m)} size={16} color={i === h.yer ? C.goldBright : C.goldDim} /></View>)}
  </View>;
}

/** 2×2 hamle: ad ve tek sonuç. Üçgen, nefes bedeli ve duruş payları Bilgi'dedir (okuyucuya burada da söylenir). */
function Kumanda({ bs, p, stance, ad, bas, bekle, genis }: { bs: BattleState; p: GameState["player"]; stance: Stance; ad: Props["ad"]; bas: (m: Move) => void; bekle: boolean; genis: number }) {
  const { t, rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const nefes = bs.breath ?? 100, dolu = nefes >= (bs.breathMax ?? 100);
  return <View style={{ gap: 7, opacity: bekle ? 0.55 : 1 }}>
    {[DUZEN.slice(0, 2), DUZEN.slice(2)].map((satir, si) => <View key={si} style={{ flexDirection: yon, gap: 7 }}>
      {satir.map((m) => {
        const kapali = m === "toparlan" && dolu, bitiris = m === "ozel" && bitirHazir(bs, stance), bedel = battleMoveCost(m, stance), eksik = m !== "toparlan" && nefes < bedel;
        const adi = bitiris ? t("cb.bitiris") : ad(m, "sen"), alt = m === "toparlan" ? t("cb.toparlanD") : bitiris ? t("cb.bitirisD") : applyParams(t("cb.yener"), [ad(YENER[m], "o")]);
        const vurur = m === "toparlan" ? 0 : tahminiVurus(bs, p, m, stance), renk = bitiris ? C.inkOnGold : C.parchment;
        return <Pressable key={m} hitSlop={0} accessibilityRole="button" accessibilityState={{ disabled: kapali, busy: bekle }} disabled={kapali} onPress={() => bas(m)}
          accessibilityLabel={`${adi}. ${alt}. ${t("war.breath")} ${m === "toparlan" ? `+${recoverAmount(bs, p)}` : `−${bedel}`}${vurur ? `. ${t("yz.rakip")} −${vurur}` : ""}`}
          style={({ pressed }) => ({ flex: 1, minHeight: 62, flexDirection: yon, alignItems: "center", gap: genis < 360 ? 6 : 8, paddingHorizontal: genis < 360 ? 9 : 12, borderRadius: 11, borderWidth: 1.5, borderBottomWidth: pressed ? 1.5 : 4, borderColor: bitiris ? C.goldBright : eksik ? C.ember + "AA" : pressed ? C.gold : C.borderHi, backgroundColor: bitiris ? C.gold : pressed ? C.cardHi : C.card, opacity: kapali ? 0.42 : 1, transform: [{ translateY: pressed ? 2 : 0 }, { scale: pressed ? 0.98 : 1 }] })}>
          <GameIcon name={bitiris ? "star" : hamleIkon(m)} size={22} color={bitiris ? C.inkOnGold : C.gold} />
          <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, fontFamily: F.display, fontSize: genis < 360 ? 14 : 16, lineHeight: genis < 360 ? 18 : 20, color: renk, textAlign: ta }}>{adi}</Text>
          {m === "toparlan" ? <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><Text style={{ fontFamily: F.display, fontSize: 16, color: "#8FBFE0" }}>+{recoverAmount(bs, p)}</Text></View>
            : <Text style={{ fontFamily: F.display, fontSize: 18, color: bitiris ? C.inkOnGold : eksik ? C.ember : C.goldBright }}>−{vurur}</Text>}
        </Pressable>;
      })}
    </View>)}
  </View>;
}

/** Bitiş: kayda yazılacak sonucun aynısı sahnenin altında; ayrı pencere açılmaz. */
function Sonuc({ bs, encId, state, son, bitir, ad, sade }: { bs: BattleState; encId: string; state: GameState; son: GameState | null; bitir: () => void; ad: Props["ad"]; sade: boolean }) {
  const { t, rtl } = useI18n(); const yon = rtl ? "row-reverse" as const : "row" as const; const p = state.player;
  if (!son) return null;
  const q = son.player, olum = !bs.won && !!bs.lethal, fark = (a: number, b: number) => Math.round(b) - Math.round(a), im = (n: number) => (n > 0 ? "+" : "−") + Math.abs(n);
  const c: { icon: string; metin: string; renk: string }[] = [];
  const akce = fark(p.money, q.money), un = fark(p.fame, q.fame), seref = fark(p.honor, q.honor), korku = fark(p.fear, q.fear), can = fark(p.health, q.health);
  if (akce) c.push({ icon: "coins", metin: im(akce), renk: akce > 0 ? C.goldBright : C.emberSoft });
  if (un) c.push({ icon: "star", metin: `${t("cb.fame")} ${im(un)}`, renk: un > 0 ? C.gold : C.emberSoft });
  if (seref) c.push({ icon: "medal", metin: `${t("soc.honor.l")} ${im(seref)}`, renk: seref > 0 ? C.gold : C.emberSoft });
  if (korku > 0) c.push({ icon: "skull", metin: `${t("soc.fear.l")} ${im(korku)}`, renk: C.parchmentDim });
  if (can && !olum) c.push({ icon: "saglik", metin: applyParams(t("cb.can"), [Math.round(q.health)]), renk: can < -20 ? C.emberSoft : C.parchmentDim });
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
