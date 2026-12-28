// Hanın sohbeti ve alt çubuğu: akan sohbet (yarı saydam satırlar), tek satır yazı kutusu, beş düğme, bilgi şeritleri,
// süslü oyuncunun gösterişli girişi ve ikramın uçuşu. Salon ve özel masa aynı parçaları kullanır.
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { Easing, FadeInDown, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming, withDelay } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { hap } from "../haptics";
import { isReduceMotion } from "../perf";
import { DesignPressable as Pressable } from "../design-pressable";
import { CizgiDugme, Ok, ONL, hiza, yon } from "./ui";
import { KisiYuzu, Rozet } from "./yasam-ui";
import { BalonZemini, SusluAd, balonStili } from "./sus-ui";
import { sus as susBul, useSus } from "./sus-defteri";
import { ILETI_EN_UZUN, harfSayisi, tekSatir, type MasaAnonsu, type MasaOlayi, type NpcMudavim, type Plaka } from "./han-veri";
import type { AkisOgesi } from "./han-soket";
import { EYLEM_IKON, IKRAM_IKON, debdebeIkon, ogeAdi } from "./han-ui";
import { Simge, type HanSimgesi } from "./han-simge";
import { OdaYuzu } from "./han-yer-ui";
import type { HanOda } from "./han-oda";

const GOLGE = { textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } };
const TEKLIF: ReadonlySet<string> = new Set(["sozlesme", "ittifak", "meydanOku"]);
const ALT_ESIK = 48;
/** [PARAMETRE] Ekranda tutulan son satır sayısı. */
const SATIR_EN_COK = 60;
const satirGirisi = () => (isReduceMotion() ? undefined : FadeInDown.duration(220));

type Ileti = Extract<AkisOgesi, { tur: "ileti" }>;
type Satir = AkisOgesi | { tur: "girisler"; id: string; kisi: Plaka; ek: number };
/** Art arda girişler tek satır olur: kalabalık gelirken sohbet kaybolmaz. */
export function satirla(akis: AkisOgesi[]): Satir[] {
  const l: Satir[] = [];
  for (const a of akis.slice(-SATIR_EN_COK)) {
    const son = l[l.length - 1];
    if (a.tur !== "giris") l.push(a);
    else if (son?.tur === "girisler") l[l.length - 1] = { ...son, id: son.id, kisi: a.kisi, ek: son.ek + 1 };
    else l.push({ tur: "girisler", id: a.id, kisi: a.kisi, ek: 0 });
  }
  return l;
}

const IletiSatiri = memo(function IletiSatiri({ a, kisi, benim, rtl, sen, onKisi }: { a: Ileti; kisi: string | undefined; benim: boolean; rtl: boolean; sen: string; onKisi: (h: string) => void }) {
  const b = balonStili(a.balon), s = useSus(kisi), suslu = !!s && !!(s.flama || s.sancak || s.nisan || s.comert), ad = benim ? sen : a.ad;
  const adRenk = b ? b.ad : benim ? C.goldBright : "#EBC878";
  return <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: ${a.metin}`} onPress={() => { hap("tap"); onKisi(a.hesap); }} style={{ flexDirection: yon(rtl), justifyContent: "flex-start", alignItems: "flex-start", gap: 7 }}>
    <View style={{ marginTop: 1 }}><OdaYuzu p={{ hesap: a.hesap, ad: a.ad, kisi }} boyut={30} ben={benim} sus={null} /></View>
    <View style={{ flexShrink: 1, borderRadius: 14, overflow: "hidden", paddingHorizontal: 11, paddingVertical: 5, borderWidth: b ? 1.5 : 0, borderColor: b?.kenar, backgroundColor: b ? b.zemin[0] : benim ? "rgba(96,66,22,0.72)" : "rgba(52,35,18,0.72)" }}>
      {a.balon ? <BalonZemini id={a.balon} /> : null}
      {suslu ? <SusluAd id={kisi} ad={ad} stil={{ fontFamily: F.display, fontSize: 12.5, lineHeight: 17, color: adRenk, textAlign: hiza(rtl) }} /> : null}
      <Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: b ? b.yazi : "#F7EBD0", textAlign: hiza(rtl) }}>
        {suslu ? null : <Text style={{ fontFamily: F.display, fontSize: 12.5, color: adRenk }}>{ad}{"  "}</Text>}{a.metin}
      </Text>
    </View>
  </Pressable>;
});

function KucukSatir({ ikon, simge, metin, renk = "#D9C08A", zemin, rtl }: { ikon?: string; simge?: HanSimgesi; metin: string; renk?: string; zemin?: string; rtl: boolean }) {
  return <View accessible accessibilityLabel={metin} style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7, alignSelf: rtl ? "flex-end" : "flex-start", maxWidth: "100%", ...(zemin ? { backgroundColor: zemin, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6 } : { paddingHorizontal: 4 }) }}>
    {simge ? <Simge ad={simge} boyut={15} renk={renk} /> : ikon ? <GameIcon name={ikon} size={14} color={renk} /> : null}
    <Text style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: renk, textAlign: hiza(rtl), ...GOLGE }}>{metin}</Text>
  </View>;
}

function OlaySatiri({ x, oda }: { x: MasaOlayi; oda: HanOda }) {
  const { t, rtl, d, ben, adBul } = oda, teklif = TEKLIF.has(x.tur), bekler = teklif && x.durum === "teklif" && d.kabuller[x.no] === undefined, bana = bekler && x.hedef === ben;
  const k = x.tur === "kabul" ? (x.teklifTur === "meydanOku" ? "onl.han.olay.kabulDuello" : "onl.han.olay.kabul") : x.tur === "atma" ? (oda.salon || x.hanci ? "onl.sl.olayAtma" : "onl.han.olay.atma") : x.hedef ? `onl.han.olay.${x.tur}` : `onl.han.olay.${x.tur}Yalniz`;
  return <View style={{ borderRadius: 14, borderWidth: 1, borderColor: "rgba(226,182,90,0.5)", backgroundColor: "rgba(44,29,12,0.86)", paddingHorizontal: 12, paddingVertical: 9, gap: 6 }}>
    <View style={{ flexDirection: yon(rtl), gap: 8, alignItems: "center" }}>
      <GameIcon name={EYLEM_IKON[x.tur] ?? "scroll"} size={16} color={C.goldBright} />
      <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t(k), [adBul(x.kim), x.hedef ? adBul(x.hedef) : "", x.katilim.length])}</Text>
    </View>
    {x.sart ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: C.parchmentDim, textAlign: hiza(rtl) }}>{`“${x.sart}”`}</Text> : null}
    {bekler && !bana ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.han.teklifBekliyor")}</Text> : teklif && !bekler ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, color: C.sage, textAlign: hiza(rtl) }}>{t("onl.han.kabulEdildi")}</Text> : null}
    {bana && x.tur === "meydanOku" ? <Text style={{ fontFamily: F.serifItalic, fontSize: 13, lineHeight: 17, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.han.duelloNot")}</Text> : null}
    {bana ? <CizgiDugme etiket={t(x.tur === "meydanOku" ? "onl.han.duelloKabul" : "onl.han.kabulEt")} icon={x.tur === "meydanOku" ? "crossed-swords" : "ring"} rtl={rtl} kucuk kapali={!oda.acik || !oda.oturuyor} onPress={() => { void oda.kabulEt(x); }} /> : null}
  </View>;
}
const anonsMetni = (a: MasaAnonsu, oda: HanOda) => applyParams(oda.t("onl.han.anons." + a.tur), [a.veren?.ad ?? oda.adBul(a.kim), a.alan?.ad ?? (a.hedef ? oda.adBul(a.hedef) : ""), ogeAdi(a, oda.t)]);

function NpcSatiri({ n, oda }: { n: NpcMudavim; oda: HanOda }) {
  const { t, rtl } = oda, ad = n.adlar[oda.lang as keyof typeof n.adlar] ?? n.adlar.tr, soz = applyParams(t(n.soz.k), [n.soz.p ?? ""]);
  return <View accessible accessibilityLabel={applyParams(t("onl.han.npc.erisim"), [ad, soz])} style={{ flexDirection: yon(rtl), alignItems: "flex-start", gap: 7 }}>
    <View style={{ marginTop: 1, opacity: 0.85 }}><KisiYuzu id={n.id} ad={ad} boyut={30} sus={null} /></View>
    <View style={{ flexShrink: 1, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6, gap: 2, backgroundColor: "rgba(40,28,16,0.66)" }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 6 }}><Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.display, fontSize: 12.5, color: "#CDB98E" }}>{ad}</Text><Rozet metin={t("onl.han.npc.rozet")} renk="#B5A175" /></View>
      <Text style={{ fontFamily: F.serifItalic, fontSize: 14.5, lineHeight: 19, color: "#EAD9B0", textAlign: hiza(rtl) }}>{soz}</Text>
    </View>
  </View>;
}

/** Akan sohbet: yeni satır altta; oyuncu yukarı kaydırdıysa yerinde kalır ve "yeni iletiler" düğmesi çıkar. */
export function Sohbet({ oda, bos }: { oda: HanOda; bos: string }) {
  const { t, rtl, d, ben } = oda, kutu = useRef<ScrollView>(null), altta = useRef(true), elle = useRef(false), boy = useWindowDimensions().height, [yeni, setYeni] = useState(0);
  const satirlar = useMemo(() => satirla(d.akis), [d.akis]), son = d.akis[d.akis.length - 1];
  const inAlta = (hareketli: boolean) => kutu.current?.scrollToEnd({ animated: hareketli && !isReduceMotion() });
  useEffect(() => {
    if (!son || altta.current) return;
    if (son.tur === "ileti" && son.hesap === ben) { altta.current = true; setYeni(0); inAlta(true); } else if (son.tur !== "giris") setYeni((x) => x + 1);
  }, [son?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const kaydirildi = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    // Kendi kaymamız sürerken "yukarıda" sayılmaz; yalnız parmakla kaydırınca sohbet yerinde durur.
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - ALT_ESIK) altta.current = true; else if (elle.current) altta.current = false;
    if (altta.current && yeni) setYeni(0);
  };
  const kartAc = useRef(oda.kartAc); kartAc.current = oda.kartAc;
  const onKisi = useRef((h: string) => kartAc.current(h)).current;
  return <View style={{ flex: 1 }}>
    <LinearGradient pointerEvents="none" colors={["rgba(226,182,90,0)", "rgba(226,182,90,0.4)", "rgba(226,182,90,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 1 }} />
    <ScrollView ref={kutu} accessibilityLabel={t("onl.sl.sohbetErisim")} onScroll={kaydirildi} onScrollBeginDrag={() => { elle.current = true; }} onScrollEndDrag={() => { elle.current = false; }} scrollEventThrottle={100} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      onContentSizeChange={() => { if (altta.current) inAlta(satirlar.length > 1); }} onLayout={() => { if (altta.current) inAlta(false); }} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 12, paddingVertical: 8, gap: 7 }}>
      {satirlar.length ? satirlar.map((a) => <Animated.View key={a.id} entering={satirGirisi()}>{
        a.tur === "ileti" ? <IletiSatiri a={a} kisi={oda.plakaBul(a.hesap)?.kisi} benim={a.hesap === ben} rtl={rtl} sen={t("onl.han.sen")} onKisi={onKisi} />
        : a.tur === "olay" ? <OlaySatiri x={a.olay} oda={oda} />
        : a.tur === "anons" ? <KucukSatir ikon={a.anons.tur === "ikram" ? IKRAM_IKON[a.anons.oge as keyof typeof IKRAM_IKON] ?? "amphora" : a.anons.tur === "ziyafet" ? "bread" : debdebeIkon(a.anons.oge)} metin={anonsMetni(a.anons, oda)} rtl={rtl} renk="#FFE3A0" zemin={a.anons.tur === "debdebe" ? "rgba(122,26,36,0.85)" : "rgba(104,64,20,0.8)"} />
        : a.tur === "saz" ? <KucukSatir simge="saz" metin={applyParams(t("onl.sl.saz"), [a.hesap === ben ? t("onl.han.sen") : a.ad])} rtl={rtl} renk="#FFE3A0" zemin="rgba(104,64,20,0.8)" />
        : a.tur === "girisler" ? <KucukSatir metin={applyParams(t("onl.sl.girdi"), [a.kisi.ad]) + (a.ek ? ` +${a.ek}` : "")} rtl={rtl} /> : null}</Animated.View>)
        : null}
      {/* Kimse konuşmazken yerli müdavimler laflar: oyuncu sanılmasın diye rozetli, dokunulmaz. */}
      {!satirlar.some((a) => a.tur === "ileti") ? oda.masa?.npc?.slice(0, boy < 740 ? 1 : 2).map((n) => <NpcSatiri key={n.id} n={n} oda={oda} />) : null}
      {satirlar.length ? null : <Text style={{ fontFamily: F.serifItalic, fontSize: 15.5, lineHeight: 22, color: "#EAD9B0", textAlign: "center", paddingVertical: 18, paddingHorizontal: 24, ...GOLGE }}>{bos}</Text>}
    </ScrollView>
    {yeni > 0 ? <View style={{ position: "absolute", bottom: 6, alignSelf: "center" }}>
      <Pressable accessibilityRole="button" onPress={() => { altta.current = true; setYeni(0); inAlta(true); }} style={{ minHeight: 44, justifyContent: "center" }}>
        <Text style={{ overflow: "hidden", borderRadius: 15, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: "#E2B65A", fontFamily: F.display, fontSize: 12.5, color: "#2A190A" }}>{applyParams(t("onl.han.yeniIleti"), [yeni])}</Text>
      </Pressable>
    </View> : null}
  </View>;
}

/** Tek dokunuşla söylenecek üç söz. */
function Oneriler({ oda, onSec }: { oda: HanOda; onSec: (metin: string) => void }) {
  const { t, rtl } = oda;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, ...(rtl ? { transform: [{ scaleX: -1 }] } : {}) }} contentContainerStyle={{ gap: 8, paddingHorizontal: 12, alignItems: "center" }}>
    {["onl.sl.oneri1", "onl.sl.oneri2", "onl.sl.oneri3"].map((k) => <Pressable key={k} accessibilityRole="button" onPress={() => { hap("tap"); onSec(t(k)); }} style={({ pressed }) => ({ minHeight: 44, justifyContent: "center", opacity: pressed ? 0.7 : 1, ...(rtl ? { transform: [{ scaleX: -1 }] } : {}) })}>
      <Text style={{ overflow: "hidden", borderRadius: 16, borderWidth: 1, borderColor: "rgba(243,210,122,0.65)", backgroundColor: "rgba(58,37,14,0.82)", paddingHorizontal: 14, paddingVertical: 7, fontFamily: F.serif, fontSize: 14.5, color: "#FBEBC4" }}>{t(k)}</Text>
    </Pressable>)}
  </ScrollView>;
}

export interface AltDugme { id: string; simge: HanSimgesi; ad: string; erisim?: string; etkin?: boolean; kapali?: boolean; onPress: () => void }
/** En alttaki beş düğme: ortadaki (armağan) en parlak. */
function AltCubuk({ dugmeler, rtl }: { dugmeler: AltDugme[]; rtl: boolean }) {
  return <View style={{ flexDirection: yon(rtl), alignItems: "flex-end", paddingHorizontal: 6 }}>
    {dugmeler.map((b, i) => {
      const orta = i === 2, k = orta ? 58 : 46, renk = orta ? "#3A1D08" : b.etkin ? "#F6FBDC" : "#F0D490";
      return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.erisim ?? b.ad} accessibilityState={{ disabled: !!b.kapali, ...(b.etkin === undefined ? {} : { selected: b.etkin }) }} disabled={b.kapali} onPress={() => { hap("tap"); b.onPress(); }}
        style={({ pressed }) => ({ flex: 1, alignItems: "center", gap: 4, opacity: b.kapali ? 0.45 : 1, transform: [{ scale: pressed ? 0.92 : 1 }] })}>
        <View style={{ width: k, height: k, borderRadius: k / 2, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: orta ? 2 : 1, borderColor: orta ? "#FFF0BE" : b.etkin ? "#F3D27A" : "rgba(226,182,90,0.55)", backgroundColor: b.etkin ? "#3E7A4B" : "rgba(28,17,8,0.86)", ...(orta ? { shadowColor: "#FFC75A", shadowOpacity: 0.85, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } } : {}) }}>
          {orta ? <LinearGradient colors={["#FFE9A6", "#F0B63E", "#C97A1E"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} /> : null}
          <View><Simge ad={b.simge} boyut={orta ? 31 : 24} renk={renk} /></View>
        </View>
        <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 12, lineHeight: 15, color: orta ? "#FFE3A0" : "#E7D3A0", ...GOLGE }}>{b.ad}</Text>
      </Pressable>;
    })}
  </View>;
}

function YaziKutusu({ oda, onKapat }: { oda: HanOda; onKapat: () => void }) {
  const { t, rtl } = oda, [metin, setMetin] = useState("");
  const kalan = ILETI_EN_UZUN - harfSayisi(tekSatir(metin)), kapali = !oda.acik || oda.susturuldu || kalan < 0 || !tekSatir(metin);
  const gonder = () => { if (!kapali && oda.yaz(metin)) setMetin(""); };
  return <View style={{ flexDirection: yon(rtl), gap: 8, alignItems: "center", paddingHorizontal: 12 }}>
    <View style={{ flex: 1 }}>
      <TextInput value={metin} onChangeText={(v) => setMetin(v.replace(/[\r\n]+/g, " "))} autoFocus maxLength={ILETI_EN_UZUN * 2} placeholder={t("onl.sl.yazIpucu")} placeholderTextColor="#B5A175" accessibilityLabel={t("onl.sl.sohbetErisim")}
        onSubmitEditing={gonder} onBlur={() => { if (!metin) onKapat(); }} returnKeyType="send" blurOnSubmit={false}
        style={{ height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: ONL.frameHi, backgroundColor: "rgba(20,12,6,0.94)", color: C.parchment, fontFamily: F.serif, fontSize: 16, paddingStart: 18, paddingEnd: kalan < 40 ? 48 : 18, textAlign: hiza(rtl) }} />
      {kalan < 40 ? <Text style={{ position: "absolute", top: 14, ...(rtl ? { left: 16 } : { right: 16 }), fontFamily: F.display, fontSize: 12.5, color: kalan < 0 ? C.ember : "#CDB98E" }}>{kalan}</Text> : null}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={t("onl.han.gonder")} accessibilityState={{ disabled: kapali }} disabled={kapali} onPress={() => { hap("tap"); gonder(); }}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? "#C9A24E" : "#E2B65A", opacity: kapali ? 0.45 : 1 })}><Simge ad="gonder" boyut={24} renk="#2A190A" /></Pressable>
  </View>;
}

/** Oyun sürerken sohbetin son iki sözü tahtanın altında akar; dokununca söyleyenin kartı açılır. */
function SonSozler({ oda }: { oda: HanOda }) {
  const { rtl, ben, t } = oda, son = oda.d.akis.filter((a): a is Ileti => a.tur === "ileti").slice(-2);
  return son.length ? <View accessibilityLiveRegion="polite" style={{ gap: 4, paddingHorizontal: 12, paddingTop: 6 }}>
    {son.map((a) => <Animated.View key={a.id} entering={satirGirisi()}><Pressable accessibilityRole="button" accessibilityLabel={`${a.hesap === ben ? t("onl.han.sen") : a.ad}: ${a.metin}`} hitSlop={{ top: 7, bottom: 7 }} onPress={() => { hap("tap"); oda.kartAc(a.hesap); }}
      style={{ flexDirection: yon(rtl), alignItems: "center", gap: 7, minHeight: 30, alignSelf: rtl ? "flex-end" : "flex-start", maxWidth: "100%", borderRadius: 15, paddingStart: 3, paddingEnd: 11, backgroundColor: a.hesap === ben ? "rgba(96,66,22,0.82)" : "rgba(52,35,18,0.82)" }}>
      <OdaYuzu p={{ hesap: a.hesap, ad: a.ad, kisi: oda.plakaBul(a.hesap)?.kisi }} boyut={24} ben={a.hesap === ben} sus={null} />
      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: "#F7EBD0", textAlign: hiza(rtl) }}><Text style={{ fontFamily: F.display, fontSize: 12.5, color: "#EBC878" }}>{a.hesap === ben ? t("onl.han.sen") : a.ad}{"  "}</Text>{a.metin}</Text>
    </Pressable></Animated.View>)}
  </View> : null;
}

/** Sahnenin altındaki bölüm: `orta` (dinleyenler, şerit), sohbet ya da `yerine`, öneriler ve alt çubuk. */
export function OdaAlti({ oda, ust, orta, bos, dugmeler, yerine }: { oda: HanOda; ust: number; orta?: ReactNode; bos: string; dugmeler: (yazAc: () => void) => AltDugme[]; yerine?: ReactNode }) {
  const ins = useSafeAreaInsets(), [yaziyor, setYaziyor] = useState(false), { d, ben } = oda;
  const yazdim = d.akis.some((a) => a.tur === "ileti" && a.hesap === ben), sohbetVar = d.akis.some((a) => a.tur === "ileti");
  const yazAc = () => { if (oda.susturuldu) oda.setBilgi(susturmaMetni(oda)); else setYaziyor(true); };
  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 0 }}>
    <View pointerEvents="none" style={{ height: ust }} />
    {yaziyor ? null : orta}
    {yerine ?? <Sohbet oda={oda} bos={bos} />}
    {yerine ? <SonSozler oda={oda} /> : null}
    {!yerine && oda.acik && !oda.susturuldu && (oda.salon || oda.oturuyor) && !yazdim && (!sohbetVar || yaziyor) ? <Oneriler oda={oda} onSec={(m) => { oda.yaz(m); }} /> : null}
    <View style={{ paddingTop: 6, paddingBottom: ins.bottom + 8 }}>
      {yaziyor ? <YaziKutusu oda={oda} onKapat={() => setYaziyor(false)} /> : <AltCubuk dugmeler={dugmeler(yazAc)} rtl={oda.rtl} />}
    </View>
  </KeyboardAvoidingView>;
}
export const susturmaMetni = (oda: HanOda) => { const b = oda.d.susturma?.bitis; return b ? applyParams(oda.t("onl.han.susturulduBitis"), [new Date(b).toLocaleString(oda.lang)]) : oda.t("onl.han.susturulduSuresiz"); };
/** Mikrofon düğmesinin hâli: açık, kapalı, otur, sırada. */
export function mikDugmesi(oda: HanOda): AltDugme {
  const { t, ses } = oda;
  if (!oda.oturuyor) return { id: "mik", simge: "mik", ad: oda.siradaYer >= 0 ? applyParams(t("onl.sl.sirada"), [oda.siradaYer + 1]) : t("onl.sl.otur"), kapali: !oda.acik, onPress: oda.mikrofon };
  return { id: "mik", simge: ses.mik ? "mik" : "mikKapali", ad: t(ses.mik ? "onl.sl.mikAcik" : "onl.sl.mik"), erisim: t(ses.mik ? "onl.ses.mikKapatErisim" : "onl.ses.mikAcErisim"), etkin: ses.mik, kapali: !oda.acik || ses.bekliyor || oda.benKesik || oda.susturuldu, onPress: oda.mikrofon };
}

/** Tek satırlık şerit: süren oyun, masa çağrısı, söz isteyen, hata, bilgi. */
export function Serit({ ikon, simge, metin, rtl, renk = "#FFE3A0", eylem, onEylem, eylem2, onEylem2, onPress }: { ikon?: string; simge?: HanSimgesi; metin: string; rtl: boolean; renk?: string; eylem?: string; onEylem?: () => void; eylem2?: string; onEylem2?: () => void; onPress?: () => void }) {
  const dugme = (ad: string, is: () => void, dolu: boolean) => <Pressable accessibilityRole="button" accessibilityLabel={ad} onPress={() => { hap("tap"); is(); }} style={{ minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center" }}>
    <Text style={{ overflow: "hidden", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, fontFamily: F.display, fontSize: 12.5, ...(dolu ? { backgroundColor: "#E2B65A", color: "#2A190A" } : { color: "#E7D3A0" }) }}>{ad}</Text></Pressable>;
  const ic = <>
    {simge ? <Simge ad={simge} boyut={18} renk={renk} /> : ikon ? <GameIcon name={ikon} size={16} color={renk} /> : null}
    <Text numberOfLines={3} style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 18, color: renk, textAlign: hiza(rtl), paddingVertical: 6 }}>{metin}</Text>
    {eylem2 && onEylem2 ? dugme(eylem2, onEylem2, false) : null}
    {eylem && onEylem ? dugme(eylem, onEylem, true) : onPress ? <Ok ileri rtl={rtl} size={13} color={renk} /> : null}
  </>;
  const stil = { marginHorizontal: 12, marginBottom: 4, minHeight: 44, borderRadius: 22, paddingStart: 14, paddingEnd: eylem ? 4 : 14, flexDirection: yon(rtl), alignItems: "center" as const, gap: 8, backgroundColor: "rgba(44,27,11,0.88)", borderWidth: 1, borderColor: "rgba(226,182,90,0.4)" };
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={metin} onPress={() => { hap("tap"); onPress(); }} style={stil}>{ic}</Pressable> : <View accessibilityLiveRegion="polite" style={stil}>{ic}</View>;
}

/** Süslü oyuncu girince: sancaklı şerit yandan süzülür, sahneyi kapatmaz. */
export function GirisGosterisi({ oda, ust }: { oda: HanOda; ust: number }) {
  const g = oda.d.sonGiris, [gor, setGor] = useState<{ id: string; kisi: Plaka } | null>(null);
  useEffect(() => {
    if (!g || g.kisi.hesap === oda.ben) return;
    const s = susBul(g.kisi.kisi);
    if (g.kisi.cerceve || s?.sancak || s?.flama || s?.hilat || s?.isik) setGor(g);
  }, [g?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return gor ? <Gosteri key={gor.id} kisi={gor.kisi} metin={oda.t("onl.sl.girdi")} rtl={oda.rtl} ust={ust} onBitti={() => setGor(null)} /> : null;
}
function Gosteri({ kisi, metin, rtl, ust, onBitti }: { kisi: Plaka; metin: string; rtl: boolean; ust: number; onBitti: () => void }) {
  const x = useSharedValue(isReduceMotion() ? 0 : 1), y = rtl ? -1 : 1;
  useEffect(() => {
    if (isReduceMotion()) { const z = setTimeout(onBitti, 2600); return () => clearTimeout(z); }
    x.value = withSequence(withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }), withDelay(1900, withTiming(-1, { duration: 420, easing: Easing.in(Easing.cubic) }, (b) => { if (b) runOnJS(onBitti)(); })));
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useAnimatedStyle(() => ({ opacity: 1 - Math.abs(x.value) * 0.6, transform: [{ translateX: x.value * 420 * y }] }));
  const [on, son] = metin.split("%1");
  return <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={[{ position: "absolute", top: ust, left: 14, right: 14, height: 58, flexDirection: yon(rtl), alignItems: "center", gap: 12 }, s]}>
    <LinearGradient colors={["rgba(150,28,38,0)", "rgba(150,28,38,0.95)", "rgba(196,132,40,0.95)", "rgba(150,28,38,0)"]} locations={[0, 0.16, 0.72, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 0, right: 0, top: 7, bottom: 7 }} />
    <LinearGradient colors={["rgba(255,233,166,0)", "#FFE9A6", "rgba(255,233,166,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 0, right: 0, top: 6, height: 1.5 }} />
    <LinearGradient colors={["rgba(255,233,166,0)", "#FFE9A6", "rgba(255,233,166,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", left: 0, right: 0, bottom: 6, height: 1.5 }} />
    <View style={{ marginHorizontal: 6 }}><KisiYuzu id={kisi.kisi ?? kisi.hesap} ad={kisi.ad} boyut={50} sus={{ ...(susBul(kisi.kisi) ?? {}), ...(kisi.cerceve ? { cerceve: kisi.cerceve } : {}) }} /></View>
    <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.display, fontSize: 15.5, color: "#FFF3CF", textAlign: hiza(rtl), ...GOLGE }}>{on}{kisi.ad}{son}</Text>
  </Animated.View>;
}

/** İkram: kadeh verenin yerinden alana uçar, vardığında bir ışık halkası bırakır. */
export function IkramUcusu({ oda, nokta }: { oda: HanOda; nokta: (hesap: string) => { x: number; y: number } | null }) {
  const a = oda.d.sonAnons, [uc, setUc] = useState<{ id: string; ikon: string; b: { x: number; y: number }; s: { x: number; y: number } } | null>(null);
  useEffect(() => {
    if (!a || a.tur !== "ikram" || !a.hedef || isReduceMotion()) return;
    const b = nokta(a.kim), s = nokta(a.hedef);
    if (b && s) setUc({ id: a.id, ikon: IKRAM_IKON[a.oge as keyof typeof IKRAM_IKON] ?? "amphora", b, s });
  }, [a?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return uc ? <Ucan key={uc.id} {...uc} onBitti={() => setUc(null)} /> : null;
}
function Ucan({ ikon, b, s, onBitti }: { ikon: string; b: { x: number; y: number }; s: { x: number; y: number }; onBitti: () => void }) {
  const u = useSharedValue(0), h = useSharedValue(0);
  useEffect(() => {
    u.value = withTiming(1, { duration: 950, easing: Easing.inOut(Easing.cubic) });
    h.value = withDelay(900, withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) }, (x) => { if (x) runOnJS(onBitti)(); }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const kadeh = useAnimatedStyle(() => ({ opacity: h.value > 0.4 ? 1 - (h.value - 0.4) / 0.6 : 1, transform: [{ translateX: b.x + (s.x - b.x) * u.value - 21 }, { translateY: b.y + (s.y - b.y) * u.value - 70 * Math.sin(Math.PI * u.value) - 21 }, { scale: 0.7 + 0.6 * Math.sin(Math.PI * u.value) + 0.3 * u.value }] }));
  const halka = useAnimatedStyle(() => ({ opacity: h.value ? 0.85 * (1 - h.value) : 0, transform: [{ scale: 0.6 + 1.3 * h.value }] }));
  return <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
    <Animated.View style={[{ position: "absolute", left: s.x - 36, top: s.y - 36, width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: "#FFE3A0" }, halka]} />
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: "#7A4716", borderWidth: 1.5, borderColor: "#FFE3A0", shadowColor: "#FFC75A", shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } }, kadeh]}><GameIcon name={ikon} size={23} color="#FFE9A6" /></Animated.View>
  </View>;
}
