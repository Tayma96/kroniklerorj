import { useRef, useState, type ReactNode } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Lang } from "../../lib/locale-data";
import { careerTitleL } from "../../lib/locale-data";
import { DesignPressable as Pressable } from "../../lib/design-pressable";
import { kartPaylas, metinPaylas } from "../../lib/kart-paylas";
import { useGame } from "../../lib/store";
import { WEEKS_PER_YEAR } from "../../lib/calendar";
import { useI18n, applyParams, renderEvt } from "../../lib/i18n";
import { kariyerXp, type GameEvent } from "../../lib/game";
import { hayatRomani } from "../../lib/roman";
import { hap } from "../../lib/haptics";
import { GameIcon } from "../../lib/icons";
import { C, F } from "../../lib/theme";
import { BackLabel, GameButton } from "../../lib/ui";
import { HayatKarti } from "../../lib/sayfa/toren/hayat-karti";

const BANDS = [
  { key: "cocukluk", lo: 7, hi: 12 },
  { key: "ergenlik", lo: 13, hi: 17 },
  { key: "genclik", lo: 18, hi: 24 },
  { key: "yetiskinlik", lo: 25, hi: 32 },
  { key: "olgunluk", lo: 33, hi: 45 },
  { key: "yaslilik", lo: 46, hi: 59 },
  { key: "ihtiyarlik", lo: 60, hi: 200 },
];

// Olay türünü bir temaya indirger (yıllık hikâye özeti — Vercel generate_year_story ruhu).
function catOf(type: string): string {
  if (/savas|savaş|ocak|doruk|combat|kan_dav/.test(type)) return "catisma";
  if (/ticaret|mulk|mülk|hasat|kervan|atolye|zanaat/.test(type)) return "kazanc";
  if (/bagis|bağış/.test(type)) return "hayir"; // bağış harcamadır, kazanç değil — hayır/miras teması
  if (/evlilik|dogum|doğum|nesil|aile/.test(type)) return "aile";
  if (/sohbet|orgut|örgüt|fai/.test(type)) return "dostluk";
  if (/mektep|beceri|cirak|çırak|olgunluk|ihtiyarlik/.test(type)) return "ogrenme";
  if (/suc|suç|ceza|golge|gölge/.test(type)) return "karanlik";
  if (/yonetim|yönetim/.test(type)) return "mevki";
  if (/hikaye|hikâye|seyahat|yolculuk|dunya|dünya|fisilti|fısıltı/.test(type)) return "yollar";
  if (/saglik|sağlık|iyilesme|iyileşme/.test(type)) return "saglik";
  return "gunluk";
}
// Bir çağın olaylarından kısa anlatı özeti üretir.
function bandNarrative(events: { type: string; landmark?: boolean }[], t: (k: string) => string, lang?: Lang): string {
  const counts: Record<string, number> = {};
  let landmarks = 0;
  for (const e of events) { if (e.landmark) landmarks++; const c = catOf(e.type); if (c !== "gunluk") counts[c] = (counts[c] || 0) + 1; }
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 2);
  let s = "";
  if (top.length >= 2) s = applyParams(t("rom.narr.two"), [t("rom.th." + top[0]), t("rom.th." + top[1])], lang);
  else if (top.length === 1) s = applyParams(t("rom.narr.one"), [t("rom.th." + top[0])], lang);
  if (landmarks > 0) s = (s ? s + " " : "") + applyParams(t("rom.narr.landmarks"), [landmarks], lang);
  return s;
}
const SECKI = 5; // açılan bölümde ilk görünen günlük satırı
/** Bölümün seçkisi: dönüm anları önce seçilir, okuma sırası bozulmaz. */
function secki(olaylar: GameEvent[], n: number): GameEvent[] {
  if (olaylar.length <= n) return olaylar;
  const buyuk = olaylar.filter((e) => e.landmark), sec = new Set(buyuk.slice(0, n));
  for (const e of olaylar) if (sec.size < n) sec.add(e);
  return olaylar.filter((e) => sec.has(e));
}

export default function Roman() {
  const insets = useSafeAreaInsets(), router = useRouter(), { width: W } = useWindowDimensions();
  const { state } = useGame(), { lang, t, rtl } = useI18n();
  const [acik, setAcik] = useState<string | null>(null), [hepsi, setHepsi] = useState(false);
  const kartRef = useRef<View>(null);
  if (!state) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const p = state.player, kadin = p.gender === "kadın", ta = rtl ? "right" as const : "left" as const, row = rtl ? "row-reverse" as const : "row" as const;
  const bandOf = (age: number) => BANDS.find((b) => age >= b.lo && age <= b.hi) || BANDS[BANDS.length - 1];
  // Bölümler: dünya gürültüsü değil, yalnız kişisel satırlar.
  const chapters = BANDS.map((b) => ({ band: b, events: state.history.filter((e) => e.scope === "kişisel" && bandOf(p.base_age + Math.floor(e.day / WEEKS_PER_YEAR)) === b) })).filter((c) => c.events.length > 0);
  // «… olarak anıldı»: peştamalla kazanılan unvan, kadına dişil kalıp ve dişil unvan (kart ve kapanış aynı satırı kullanır).
  const anildi = () => { const fk = t("rom.t.recalled.f"); return (kadin && fk !== "rom.t.recalled.f" ? fk : t("rom.t.recalled")).replace("%s", careerTitleL(p.profession, kariyerXp(p), lang, kadin)); };
  // Hayat Romanı (Yankı): hafızadaki seçimlerden kısa, spoiler'sız hikâye. Kart resim olarak, bu satırlar metin olarak paylaşılır.
  const roman = hayatRomani(state).satirlar.map((x) => renderEvt(x.k, "", x.p, lang, t, kadin)).filter(Boolean);
  const mesaj = () => `❧ ${t("roman.kart")} ❧\n${roman.join("\n")}${p.profession !== "işsiz" ? "\n" + anildi() + "." : ""}\n\nKronikler: ${t("sin.baslik")}`;
  const onShare = () => { kartPaylas(kartRef, mesaj(), "kronikler-roman", t("rom.share")); };
  const ozet = p.dead ? [t("rom.t.lived").replace("%n", String(p.age)), p.profession !== "işsiz" ? anildi() : t("rom.t.noTrade"), p.children.length ? t("rom.t.children").replace("%n", String(p.children.length)) : t("rom.t.noChildren"),
    p.properties.length ? t("rom.t.properties").replace("%n", String(p.properties.length)) : null, p.fame >= 50 ? t("rom.t.famed") : null].filter(Boolean).join(" · ") + "." : "";
  const bolum = (id: string, baslik: string, alt: string, icerik: () => ReactNode) => { const ac = acik === id; return (
    <View key={id} style={{ borderWidth: 1, borderColor: ac ? C.borderHi : C.border, borderRadius: 10, backgroundColor: C.card, marginBottom: 9, overflow: "hidden" }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${baslik}. ${alt}`} accessibilityState={{ expanded: ac }} onPress={() => { hap("tap"); setHepsi(false); setAcik(ac ? null : id); }} style={{ flexDirection: row, alignItems: "center", gap: 10, minHeight: 58, paddingHorizontal: 14, paddingVertical: 9 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontFamily: F.display, fontSize: 16, lineHeight: 21, color: C.gold, textAlign: ta }}>{baslik}</Text>
          {!!alt && <Text numberOfLines={ac ? undefined : 1} style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentMuted, textAlign: ta }}>{alt}</Text>}
        </View>
        <View style={{ transform: [{ rotate: ac ? "90deg" : rtl ? "180deg" : "0deg" }] }}><Text style={{ fontFamily: F.display, fontSize: 20, lineHeight: 24, color: C.goldDim }}>›</Text></View>
      </Pressable>
      {ac && <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 8 }}>{icerik()}</View>}
    </View>); };
  const satir = (metin: string, i: number, buyuk: boolean) => <View key={i} style={{ flexDirection: row, gap: 9 }}>
    <View style={{ width: 14, marginTop: 5, alignItems: "center" }}>{buyuk ? <GameIcon name="star" size={12} color={C.gold} /> : <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 4, backgroundColor: C.goldDim }} />}</View>
    <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 15, lineHeight: 21, color: buyuk ? C.parchment : C.parchmentDim, textAlign: ta, writingDirection: rtl ? "rtl" : "ltr" }}>{metin}</Text></View>;
  const kartW = Math.min(W - 32, 420);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 60 }}>
      <View style={{ flexDirection: row, marginBottom: 6 }}><Pressable accessibilityLabel={t("common.back")} onPress={() => router.back()} style={{ minHeight: 44, justifyContent: "center" }}><BackLabel /></Pressable></View>
      <View ref={kartRef} collapsable={false} style={{ alignSelf: "center", width: kartW, backgroundColor: C.bg }}><HayatKarti state={state} w={kartW} /></View>
      <GameButton icon="send" rtl={rtl} haptic="tap" accessibilityLabel={t("rom.share")} onPress={onShare} style={{ marginTop: 12 }}><Text style={{ fontFamily: F.display, fontSize: 15, lineHeight: 20, color: C.inkOnGold, textAlign: "center" }}>{t("rom.share")}</Text></GameButton>
      <Pressable accessibilityLabel={t("paylas.metin")} onPress={() => { metinPaylas(mesaj()); }} style={{ alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginBottom: 8 }}>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: C.parchmentMuted }}>{t("paylas.metin")}</Text>
      </Pressable>
      {bolum("roman", t("rom.eyebrow"), t("roman.alt"), () => roman.map((x, i) => satir(x, i, false)))}
      {chapters.map((c, ci) => bolum(c.band.key, `${ci + 1} · ${t("rom.band." + c.band.key)}`, bandNarrative(c.events, t, lang), () => {
        const gor = hepsi ? c.events : secki(c.events, SECKI), kalan = c.events.length - gor.length;
        return <>{gor.map((e, i) => satir(renderEvt(e.k, e.text, e.p, lang, t, kadin), i, !!e.landmark))}
          {kalan > 0 && <Pressable accessibilityLabel={applyParams(t("rom.gunluk"), [kalan], lang)} onPress={() => { hap("tap"); setHepsi(true); }} style={{ minHeight: 44, justifyContent: "center" }}><Text style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.gold, textAlign: ta }}>{applyParams(t("rom.gunluk"), [kalan], lang)}</Text></Pressable>}</>;
      }))}
      {!!ozet && <View style={{ marginTop: 6, borderTopWidth: 1, borderColor: C.border, paddingTop: 14 }}>
        <Text style={{ fontFamily: F.display, fontSize: 14, lineHeight: 19, color: C.goldDim, textAlign: "center" }}>{t("rom.tallyHeader")}</Text>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 16, lineHeight: 23, color: C.parchment, textAlign: "center", marginTop: 4 }}>{ozet}</Text>
      </View>}
      {!chapters.length && <Text style={{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 21, color: C.parchmentMuted, textAlign: "center", marginTop: 8 }}>{t("rom.empty")}</Text>}
    </ScrollView>
  );
}
