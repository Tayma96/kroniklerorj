// Devir töreni: mersiye → vâris → vasiyet → son söz → soydan kalan → mumdan muma. Hesap lib/game.ts'nindir;
// burada yalnız seçim toplanır, devir önce kayda yazılır (varisleDevam sözü), geçiş ondan sonra oynar.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { anlarBeklet } from "../../anlar";
import { DesignPressable as Pressable } from "../../design-pressable";
import { LAST_WORDS, WILL_STYLES, asabiyeBandi, childNature, eduLevel, evlatKadinMi, heirPreview, mirasOnizleme, nufusOf, varisAdayDetaylari, yetenekAdaylari, type GameState } from "../../game";
import { hap } from "../../haptics";
import { applyParams, useI18n } from "../../i18n";
import { GameIcon } from "../../icons";
import { playEffect } from "../../sound";
import { useGame } from "../../store";
import { C, F } from "../../theme";
import { BackLabel, GameButton, Portre } from "../../ui";
import { useSadeMod } from "../../use-sade-mod";
import { MumGecisi } from "./gecis";
import { Mersiye } from "./mersiye";
import { YuzResmi, useMumResimleri, type Kisi } from "./mum-sahnesi";
import { CIZGI, KART, MumSeridi, Noktalar, Satir, Sayan, Secenek, Yaprak, ZEMIN } from "./parca";

type Aday = ReturnType<typeof varisAdayDetaylari>[number];
type Adim = "mersiye" | "varis" | "vasiyet" | "soz" | "soy";
const NITELIK = ["strength", "intelligence", "charisma", "stamina"] as const, BECERI = ["combat", "trade", "crafting", "social"] as const;
const TABAN = { strength: 1, intelligence: 1, charisma: 1, stamina: 2 };
const WILL_IKON: Record<string, string> = { esit: "scales", tek: "crown", hayir: "bread" };

export function adayKisi(s: GameState, a: Aday, yas: number): Kisi {
  const g = a.id ? nufusOf(s).k[a.id]?.g : undefined;
  return { ad: a.ad, yas, cins: g === "kadın" || g === "erkek" ? g : evlatKadinMi(a.ad) ? "kadın" : "erkek", seed: a.id };
}

/** Vârisin bütün ayrıntısı: huy, bağ, yaş, nitelik, beceri, sabıka, yatırım, eğitim, tapu, asabiye. */
function ayrintiSatirlari(s: GameState, a: Aday, will: string, lw: string, yet: string | null, t: (k: string) => string, lang: string) {
  const p = s.player, pv = heirPreview(s, a.key, will, yet || undefined, lw), L = lang as never, out: { ikon: string; ad: string; deger?: string; renk?: string }[] = [];
  if (a.tur === "evlat") {
    const nk = "nat." + childNature(a.ad, p.generation, s), kv = t(nk + ".k");
    out.push({ ikon: "leaf", ad: evlatKadinMi(a.ad) && kv !== nk + ".k" ? kv : t(nk), renk: C.parchment });
  } else out.push({ ikon: "leaf", ad: t("varis.role." + a.tur), renk: C.parchment });
  out.push({ ikon: "hourglass", ad: !pv.available ? t("npc.late") : !pv.ageKnown ? t("evlat.heir.unknown") : pv.children > 0 ? applyParams(t("torun.heir"), [pv.age, pv.children], L) : applyParams(t("evlat.heir.age"), [pv.age], L) });
  if (a.tur === "evlat" && p.child_bond?.[a.ad] != null) out.push({ ikon: "prayer-beads", ad: t("char.bond"), deger: String(p.child_bond[a.ad]) });
  const fark = NITELIK.map((k) => [k, pv.stats[k] - TABAN[k]] as const).filter((x) => x[1]).map(([k, v]) => `${t("st." + k)} ${v > 0 ? "+" : "−"}${Math.abs(v)}`);
  if (fark.length) out.push({ ikon: "fist", ad: t("char.attrs"), deger: fark.join(" · ") });
  const bec = BECERI.filter((k) => pv.skills[k] > 0).map((k) => `${t("skill." + k)} +${pv.skills[k]}`);
  if (bec.length) out.push({ ikon: "meslek", ad: t("char.skills"), deger: bec.join(" · ") });
  if (a.tur === "evlat" && p.child_edu?.[a.ad] && eduLevel(p.child_edu[a.ad].weeks) > 0) out.push({ ikon: "mektep", ad: t("edu.track." + p.child_edu[a.ad].track), deger: String(eduLevel(p.child_edu[a.ad].weeks)) });
  if (a.tur === "evlat" && p.child_invests?.[a.ad]?.length) out.push({ ikon: "akce", ad: `${p.child_invests[a.ad].length} ${t("nes.invests")}` });
  if (pv.sabika > 0) out.push({ ikon: "suc", ad: t(p.gender === "kadın" ? "f6.varis.sabika.a" : "f6.varis.sabika.b"), deger: `−${pv.sabika} ${t("soc.reputation.l")}`, renk: "#E0909F" });
  if (p.properties.length) { const m = mirasOnizleme(s, will); out.push({ ikon: "mulkler", ad: applyParams(t("nes.tapu"), [m.gecen, m.toplam, (m.net >= 0 ? "+" : "") + m.net], L) + (m.yeniVakif > 0 ? " " + t("nes.yeniVakif") : "") }); }
  out.push({ ikon: "users", ad: t("asabiye." + asabiyeBandi(s)) });
  return out;
}

/** Vâris kartı: yüz, ad, yaş. Yana kaydıkça küçülür ve söner; seçilemeyen aday nedeniyle birlikte karanlıkta durur. */
function AdayKarti({ s, a, i, en, boy, x, adim, ek }: { s: GameState; a: Aday; i: number; en: number; boy: number; x: SharedValue<number>; adim: number; ek: string }) {
  const { t, rtl } = useI18n(), k = adayKisi(s, a, a.yas);
  const st = useAnimatedStyle(() => { const u = Math.min(1, Math.abs(x.value / adim - i)); return { opacity: interpolate(u, [0, 1], [1, 0.42]), transform: [{ scale: interpolate(u, [0, 1], [1, 0.9]) }] }; });
  return <Animated.View style={[{ width: en, height: boy, marginHorizontal: (adim - en) / 2, borderRadius: 16, overflow: "hidden", borderWidth: 1.5, borderColor: a.uygun ? C.borderHi : CIZGI, backgroundColor: KART }, st]}>
    <View style={[StyleSheet.absoluteFill, { opacity: a.uygun ? 1 : 0.35 }]}><YuzResmi kisi={k} en={en} boy={boy} /></View>
    <LinearGradient pointerEvents="none" colors={["rgba(10,6,3,0)", "rgba(10,6,3,0.10)", "rgba(10,6,3,0.92)"]} locations={[0, 0.48, 1]} style={StyleSheet.absoluteFill} />
    <View style={{ position: "absolute", left: 14, right: 14, bottom: 12 }}>
      <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontFamily: F.display, fontSize: 23, lineHeight: 29, color: "#F7EBD2", textAlign: rtl ? "right" : "left" }}>{a.ad}</Text>
      <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 16, lineHeight: 20, color: a.uygun ? C.parchmentDim : "#E0909F", textAlign: rtl ? "right" : "left" }}>{a.uygun ? ek : t("npc.late")}</Text>
    </View>
  </Animated.View>;
}

export function DevirToreni({ mersiye, onKapan }: { mersiye: boolean; onKapan: () => void }) {
  const { state, varisleDevam } = useGame(), router = useRouter(), { t, lang, rtl } = useI18n(), insets = useSafeAreaInsets(), { width: W, height: H } = useWindowDimensions(), sade = useSadeMod();
  // Devir yazılınca mağaza hemen vârise geçer; tören kapanmış hayatın son hâliyle konuşmayı sürdürür.
  const sonHal = useRef<GameState | null>(null); if (state?.player.dead) sonHal.current = state;
  const s = (sonHal.current || state)!, p = s.player;
  const adaylar = useMemo(() => varisAdayDetaylari(s), [s]), uygun = useMemo(() => adaylar.filter((a) => a.uygun), [adaylar]), soylar = useMemo(() => yetenekAdaylari(s), [s]);
  const adimlar = useMemo<Adim[]>(() => [...(adaylar.length > 1 ? ["varis" as const] : []), "vasiyet", "soz", ...(soylar.length ? ["soy" as const] : [])], [adaylar, soylar]);
  const [adim, setAdim] = useState<Adim>(mersiye ? "mersiye" : adimlar[0]);
  const [odak, setOdak] = useState<string>(uygun[0]?.key ?? ""); // ekranın ortasındaki aday
  const [will, setWill] = useState<string>(p.will_pref || "esit"), [lw, setLw] = useState("helalles"), [yet, setYet] = useState<string | null>(null);
  const [ayrinti, setAyrinti] = useState(false), [gecis, setGecis] = useState<null | { olen: Kisi; varis: Kisi; soz: string }>(null);
  const kilit = useRef(false), perde = useSharedValue(0);
  const secilen = adaylar.find((a) => a.key === odak && a.uygun) || null, varis = secilen || uygun[0];
  const olen = useMemo<Kisi>(() => ({ ad: p.name, yas: p.age, cins: p.gender === "kadın" ? "kadın" : "erkek" }), [p]);
  const pv = useMemo(() => (varis ? heirPreview(s, varis.key, will, yet || undefined, lw) : null), [s, varis, will, yet, lw]), tapu = useMemo(() => mirasOnizleme(s, will), [s, will]);
  const varisKisi = useMemo(() => (varis ? adayKisi(s, varis, pv?.age ?? varis.yas) : null), [s, varis, pv?.age]);
  const resimler = useMumResimleri(olen, varisKisi); // geçişin resimleri seçim sırasında çözülür

  useEffect(() => { setAdim((a) => (mersiye ? "mersiye" : a === "mersiye" ? adimlar[0] : a)); }, [mersiye]);
  const sira = adimlar.indexOf(adim);
  const geri = useCallback((): boolean => {
    if (kilit.current) return true;
    if (ayrinti) { setAyrinti(false); return true; }
    if (sira > 0) { setAdim(adimlar[sira - 1]); return true; }
    if (sira === 0 && mersiye) { setAdim("mersiye"); return true; }
    return false;
  }, [ayrinti, sira, adimlar, mersiye]);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === "web" || gecis) return;
    const b = BackHandler.addEventListener("hardwareBackPress", geri); return () => b.remove();
  }, [geri, gecis]));

  const devret = () => {
    if (kilit.current) return;
    kilit.current = true; setAyrinti(false);
    const veri = { olen, varis: varisKisi!, soz: t("toren.soz." + lw) };
    hap("heavy"); playEffect("muhur"); anlarBeklet(3100);
    perde.value = withTiming(1, { duration: sade ? 0 : 260 });
    void varisleDevam(will, varis?.key, lw, yet || undefined).then((oldu) => {
      if (oldu) setGecis(veri); else { kilit.current = false; perde.value = 0; }
    });
  };
  const ileri = () => { if (kilit.current) return; playEffect("sayfa"); if (sira < adimlar.length - 1) setAdim(adimlar[sira + 1]); else devret(); };
  const perdeSt = useAnimatedStyle(() => ({ opacity: perde.value }));

  if (gecis) return <MumGecisi {...gecis} resimler={resimler} varis={{ ...gecis.varis, ad: state && !state.player.dead ? state.player.name : gecis.varis.ad }} onBitti={onKapan} />;
  if (adim === "mersiye") return <Mersiye state={s} kisi={olen} devam={t(uygun.length ? (adaylar.length > 1 ? "toren.basla" : "toren.ileri") : "dash.kulOcak")} ayrinti={ayrinti} setAyrinti={setAyrinti}
    onDevam={() => { playEffect("sayfa"); if (uygun.length) setAdim(adimlar[0]); else router.replace("/oyun/ocak"); }} onKart={() => router.push("/oyun/roman")} onSerit={() => router.push("/oyun/tarih?cine=1")} />;
  if (!varis || !pv || !varisKisi) return <View style={{ flex: 1, backgroundColor: ZEMIN, paddingTop: insets.top + 12, paddingHorizontal: 16 }}>
    <Pressable accessibilityLabel={t("common.back")} onPress={() => router.back()}><BackLabel /></Pressable>
    <Text style={{ fontFamily: F.serifItalic, fontSize: 17, lineHeight: 24, color: C.parchment, textAlign: "center", marginTop: 40, marginBottom: 20 }}>{t("evlat.heir.noneAll")}</Text>
    <GameButton icon="flame" rtl={rtl} accessibilityLabel={t("dash.kulOcak")} onPress={() => router.replace("/oyun/ocak")}><Text style={{ fontFamily: F.display, fontSize: 15, color: C.inkOnGold }}>{t("dash.kulOcak")}</Text></GameButton>
  </View>;

  const row = rtl ? "row-reverse" as const : "row" as const, seritBoy = Math.round(Math.min(168, Math.max(96, H * 0.17)));
  const mumGuc = [1, 0.86, 0.72, 0.58][Math.max(0, sira + (adaylar.length > 1 ? 0 : 1))];
  const sonAdim = sira === adimlar.length - 1, kilitli = adim === "varis" && !secilen;
  const kalem: [string, string, number, string?][] = [["star", t("toren.puan"), pv.points], ["akce", t("toren.akce"), pv.money], ["medal", t("toren.saygin"), pv.rep], ...(p.properties.length ? [["mulkler", t("toren.tapu"), tapu.gecen, `/${tapu.toplam}`] as [string, string, number, string]] : [])];
  return <View style={{ flex: 1, backgroundColor: ZEMIN }}>
    <View style={{ height: insets.top + seritBoy }}>
      <View style={{ position: "absolute", top: insets.top, left: 0 }}><MumSeridi W={W} h={seritBoy} guc={mumGuc} /></View>
      <View style={{ flexDirection: row, justifyContent: "space-between", alignItems: "flex-start", paddingTop: insets.top + 8, paddingHorizontal: 14 }}>
        <Pressable accessibilityLabel={t("common.back")} onPress={() => { hap("tap"); if (!geri()) router.back(); }} style={{ minHeight: 44, justifyContent: "center" }}><BackLabel /></Pressable>
        <View style={{ minHeight: 44, justifyContent: "center" }}><Noktalar i={sira} n={adimlar.length} etiket={applyParams(t("toren.adim"), [sira + 1, adimlar.length])} /></View>
      </View>
    </View>
    <Animated.View key={adim} entering={sade ? undefined : FadeIn.duration(320)} style={{ flex: 1 }}>
      <Text accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: F.display, fontSize: 21, lineHeight: 27, color: "#F7EBD2", textAlign: "center", paddingHorizontal: 18, marginTop: 4, marginBottom: 10 }}>{t("toren.s." + adim)}</Text>
      {adim === "varis" ? <AdaySecimi s={s} adaylar={adaylar} odak={odak} setOdak={setOdak} W={W} sade={sade} />
        : <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 16, paddingBottom: 12 }} accessibilityRole="radiogroup">
          {adim === "vasiyet" && WILL_STYLES.map((w) => <Secenek key={w.id} ikon={WILL_IKON[w.id] || "scales"} ad={t("will." + w.id + ".l")} alt={t("toren.w." + w.id)} secili={will === w.id} onPress={() => setWill(w.id)} />)}
          {adim === "soz" && LAST_WORDS.map((w) => <Secenek key={w.id} ikon={w.icon} ad={t("lw." + w.id + ".l")} alt={t("toren.lw." + w.id)} secili={lw === w.id} onPress={() => setLw(w.id)} />)}
          {adim === "soy" && <SoySecenekleri adaylar={soylar} secili={yet} onSec={setYet} />}
        </ScrollView>}
    </Animated.View>
    {/* Vârise kalan: seçim değiştikçe sayarak değişir; dokununca bütün ayrıntı açılır. */}
    <View style={{ borderTopWidth: 1, borderColor: CIZGI, backgroundColor: "#120B06", paddingHorizontal: 14, paddingTop: 8, paddingBottom: insets.bottom + 12 }}>
      <Pressable accessibilityLabel={`${t("toren.kalan")}: ${varis.ad}. ${kalem.map((k) => `${k[2]}${k[3] || ""} ${k[1]}`).join(", ")}. ${t("toren.ayrinti")}`} onPress={() => { hap("tap"); setAyrinti(true); }} style={{ minHeight: 44, opacity: kilitli ? 0.4 : 1 }}>
        <View style={{ flexDirection: row, alignItems: "center", gap: 9 }}>
          <Portre age={varisKisi.yas} gender={varisKisi.cins} seed={varisKisi.seed} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 16, color: C.parchmentMuted, textAlign: rtl ? "right" : "left" }}>{t("toren.kalan")}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: rtl ? "right" : "left" }}>{varis.ad}</Text>
          </View>
          <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.gold, textDecorationLine: "underline" }}>{t("toren.ayrinti")}</Text>
        </View>
        <View style={{ flexDirection: row, marginTop: 7, marginBottom: 9 }}>
          {kalem.map(([ikon, ad, deger, ek], i) => <View key={ikon} style={{ flex: 1, alignItems: "center", borderLeftWidth: i ? 1 : 0, borderColor: CIZGI, paddingHorizontal: 2 }}>
            <View style={{ flexDirection: row, alignItems: "center", gap: 5 }}><GameIcon name={ikon} size={15} color={C.gold} />
              <View style={{ flexDirection: "row" }}><Sayan deger={deger} lang={lang} style={{ fontFamily: F.display, fontSize: 17, lineHeight: 23, color: C.goldBright }} />{!!ek && <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 23, color: C.parchmentMuted }}>{ek}</Text>}</View></View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 17, color: C.parchmentMuted }}>{ad}</Text>
          </View>)}
        </View>
      </Pressable>
      <GameButton icon={sonAdim ? "flame" : undefined} rtl={rtl} disabled={kilitli} haptic={sonAdim ? undefined : "tap"} accessibilityLabel={t(sonAdim ? "toren.devret" : "toren.ileri")} onPress={ileri}>
        <Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.inkOnGold, textAlign: "center" }}>{t(sonAdim ? "toren.devret" : "toren.ileri")}</Text>
      </GameButton>
    </View>
    {ayrinti && <Yaprak baslik={varis.ad} kapat={t("toren.kapat")} onKapat={() => setAyrinti(false)} alt={insets.bottom} enCok={H * 0.74}>{ayrintiSatirlari(s, varis, will, lw, yet, t, lang).map((x, i) => <Satir key={i} {...x} />)}</Yaprak>}
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, perdeSt]} />
  </View>;
}

/** Soydan ne kalsın: ortak seçim (vâris ve yeni ocak). */
export function SoySecenekleri({ adaylar, secili, onSec }: { adaylar: string[]; secili: string | null; onSec: (id: string | null) => void }) {
  const { t } = useI18n();
  return <>{adaylar.map((id) => <Secenek key={id} ikon="hanedan" ad={t("soy." + id + ".ad")} alt={t("soy." + id + ".arti")} alt2={t("soy." + id + ".bedel")} secili={secili === id} onPress={() => onSec(id)} />)}
    <Secenek ikon="leaf" ad={t("soy.yok")} secili={secili === null} onPress={() => onSec(null)} /></>;
}

function AdaySecimi({ s, adaylar, odak, setOdak, W, sade }: { s: GameState; adaylar: Aday[]; odak: string; setOdak: (k: string) => void; W: number; sade: boolean }) {
  const { t, lang, rtl } = useI18n(), liste = useMemo(() => (rtl ? [...adaylar].reverse() : adaylar), [adaylar, rtl]);
  const [boy, setBoy] = useState(0), en = Math.min(W - 96, 380, Math.max(200, boy * 0.98)), adim = en + 14, yan = (W - adim) / 2;
  const i = Math.max(0, liste.findIndex((a) => a.key === odak)), x = useSharedValue(i * adim), ref = useRef<Animated.ScrollView>(null);
  const kay = useAnimatedScrollHandler((e) => { x.value = e.contentOffset.x; });
  const hazir = useRef(false);
  const git = (n: number, canli = !sade) => { const a = liste[n]; if (!a) return; ref.current?.scrollTo({ x: n * adim, animated: canli }); if (a.key !== odak) { hap("selection"); setOdak(a.key); } };
  const dur = (e: NativeSyntheticEvent<NativeScrollEvent>) => { const n = Math.max(0, Math.min(liste.length - 1, Math.round(e.nativeEvent.contentOffset.x / adim))); if (liste[n].key !== odak) { hap("selection"); setOdak(liste[n].key); } };
  const ek = (a: Aday) => (a.yasBiliniyor ? applyParams(t("toren.yas"), [a.yas], lang) : t("evlat.heir.unknown")) + (a.tur === "evlat" ? "" : ` · ${t("varis.role." + a.tur)}`);
  const ok = (n: number, ad: string, sol: boolean) => <Pressable accessibilityLabel={ad} accessibilityState={{ disabled: !liste[n] }} disabled={!liste[n]} onPress={() => git(n)} style={{ position: "absolute", top: boy / 2 - 24, [sol ? "left" : "right"]: 4, width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", opacity: liste[n] ? 1 : 0 }}>
    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(14,9,5,0.88)", borderWidth: 1, borderColor: C.borderHi }}><Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 24, color: C.goldBright }}>{sol ? "‹" : "›"}</Text></View></Pressable>;
  return <View style={{ flex: 1, marginBottom: 10 }} onLayout={(e) => setBoy(Math.min(440, Math.floor(e.nativeEvent.layout.height)))}>
    {boy > 0 && <>
      <Animated.ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={adim} decelerationRate="fast" disableIntervalMomentum onScroll={kay} scrollEventThrottle={16} onMomentumScrollEnd={dur}
        onLayout={() => { if (!hazir.current) { hazir.current = true; x.value = i * adim; ref.current?.scrollTo({ x: i * adim, animated: false }); } }} contentOffset={{ x: i * adim, y: 0 }} contentContainerStyle={{ paddingHorizontal: yan }}>
        {liste.map((a, n) => <Pressable key={a.key} testID={"heir-" + a.key} accessibilityLabel={`${a.ad}. ${a.uygun ? ek(a) : t("npc.late")}`} accessibilityState={{ selected: a.key === odak, disabled: !a.uygun }} onPress={() => git(n)}><AdayKarti s={s} a={a} i={n} en={en} boy={boy} x={x} adim={adim} ek={ek(a)} /></Pressable>)}
      </Animated.ScrollView>
      {ok(i - 1, t(rtl ? "toren.sonraki" : "toren.onceki"), true)}{ok(i + 1, t(rtl ? "toren.onceki" : "toren.sonraki"), false)}
    </>}
  </View>;
}
