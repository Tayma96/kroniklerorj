// Son Gelişmeler: hayatın aya göre akan defteri. En yeni ay alttadır; yaptığın her iş sonucuyla birlikte sona eklenir.
// Yalnız arayüz: satırlar kayıttaki geçmişten okunur, sonuç çipleri aynı ay içindeki değer farkından (oturumda) çıkarılır.
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { DesignPressable as Pressable } from "../../design-pressable";
import { effStat, onemliMi, pencereAni, type GameEvent, type GameState } from "../../game";
import { currentCalendar, playerAge } from "../../calendar";
import { applyParams, renderEvt } from "../../i18n";
import type { Lang } from "../../locale-data";
import { GameIcon } from "../../icons";
import { hap } from "../../haptics";
import { playTap } from "../../sound";
import { C, F } from "../../theme";
import { MK } from "../../mk-sus";
import { useSadeMod } from "../../use-sade-mod";
import { anAnahtari, type Duyuru } from "./duyuru";
import { AyDuyurulari, AyKalemleri, sayi, type AyFarki } from "./ay-ozeti";
import { MkPanel } from "./paneller";
import type { HomeSheetId } from "../../home-hud";
import { useSahnede } from "./karar-sirasi";

const EN_COK = 70; // ekranda duran satır; öncesi Yaşam Defteri'nde
type Etki = { icon: string; ad: string; v: number };
export type AkisSatiri = { key: string; icon: string; renk: string; metin: string; soz: boolean; buyuk: boolean; kac: number; etki: Etki[] };
export type AkisAyi = { gun: number; yas: number; satir: AkisSatiri[] };

/** Hayat akışına giren olay: önemli olanlar + oyuncunun kendi yaptıkları (sohbet, iş, alışveriş) ve sonuçları. */
const akistaMi = (e: GameEvent) => e.scope !== "makro" && (onemliMi(e) || e.type === "sohbet" || e.type === "çalışma");

/** Yaş günü duyurusu akışta kendi satırıyla durur. */
export const yasGunuMu = (d: Duyuru) => d.key.startsWith("yil:");
/** Satırları aya göre toplar (eskiden yeniye). `duyurular`: bu ay üstte satır olarak duran büyük anlar yinelenmez; yaş günü akışın kendi satırıdır, yılın farkı ona yazılır. Art arda aynı iş tek satırda "×n" olur. */
export function akisAylari(s: GameState, lang: Lang, t: (k: string) => string, gorsel: (tur: string) => { gi: string; col: string }, etkiler: Map<number, Etki[]>, duyurular: Duyuru[]): AkisAyi[] {
  const kad = s.player.gender === "kadın", aylar: AkisAyi[] = [], atla = new Set(duyurular.map((d) => d.key)), yil = duyurular.find(yasGunuMu)?.etki; let n = 0;
  for (let i = s.history.length - 1; i >= 0 && n < EN_COK; i--) {
    const e = s.history[i];
    if (e.day > s.turn) continue; // önceki neslin takvimi
    if (!akistaMi(e) || (e.day === s.turn && pencereAni(e) && atla.has(anAnahtari(e)))) continue;
    let ay = aylar[aylar.length - 1];
    if (!ay || ay.gun !== e.day) { ay = { gun: e.day, yas: playerAge(s.player.base_age, e.day), satir: [] }; aylar.push(ay); }
    const metin = renderEvt(e.k, e.text, e.p, lang, t, kad), g = gorsel(e.type), etki = (e.q != null && etkiler.get(e.q)) || (yil && e.day === s.turn && e.type === "yıl_dönümü" ? yil.filter((x) => x.icon !== "akce") : []), son = ay.satir[ay.satir.length - 1];
    if (son && son.metin === metin) { son.kac++; son.key = String(e.q ?? i); for (const x of etki) { const y = son.etki.find((z) => z.icon === x.icon); if (y) y.v += x.v; else son.etki.push({ ...x }); } continue; }
    ay.satir.push({ key: String(e.q ?? `${e.day}:${i}`), icon: g.gi, renk: g.col, metin, soz: e.type === "sohbet" && !e.k, buyuk: !!e.landmark, kac: 1, etki: etki.map((x) => ({ ...x })) }); n++;
  }
  for (const a of aylar) a.satir.reverse();
  aylar.reverse();
  if (aylar[aylar.length - 1]?.gun !== s.turn) aylar.push({ gun: s.turn, yas: s.player.age, satir: [] });
  return aylar;
}

type Olcu = { money: number; health: number; rep: number; fame: number; str: number; int: number };
const KALEM: readonly [keyof Olcu, string, string][] = [["money", "akce", "char.money"], ["health", "saglik", "char.health"], ["rep", "karakter", "soc.reputation.l"], ["fame", "crown", "soc.fame.l"], ["str", "fist", "st.strength"], ["int", "graduate-cap", "st.intelligence"]];
const olc = (s: GameState): Olcu => { const p = s.player; return { money: Math.round(p.money), health: Math.round(p.health), rep: Math.round(p.reputation || 0), fame: Math.round(p.fame || 0), str: Math.round(effStat(p, "strength")), int: Math.round(effStat(p, "intelligence")) }; };
/** Ay içinde yapılan işin sonucu: işten önceki ve sonraki değerlerin farkı, o işin son satırına bağlanır. Metinde yazan sayı yinelenmez. */
export function useIsSonuclari(s: GameState | null, t: (k: string) => string): Map<number, Etki[]> {
  const ref = useRef<{ kim: string; ay: number; q: number; v: Olcu; bag: Record<string, number>; m: Map<number, Etki[]> } | null>(null);
  if (s) {
    const kim = `${s.seed}:${s.player.generation || 1}`, q = s.hseq ?? 0, c = ref.current, bag = s.relationships || {};
    if (!c || c.kim !== kim || q < c.q) ref.current = { kim, ay: s.turn, q, v: olc(s), bag, m: new Map() };
    else if (s.turn !== c.ay) ref.current = { ...c, ay: s.turn, q, v: olc(s), bag };
    else if (q > c.q) {
      const v = olc(s), son = s.history[s.history.length - 1], out: Etki[] = [];
      let yazili = false; for (let i = s.history.length - 1; i >= 0 && (s.history[i].q ?? 0) > c.q; i--) yazili ||= /\d[\d.]* akçe/.test(s.history[i].text); // akçe satırda yazıyorsa çipi yinelenmez
      for (const [k, icon, ad] of KALEM) { const d = v[k] - c.v[k]; if (d && !(k === "money" && yazili)) out.push({ icon, ad: t(ad), v: d }); }
      let enCok = 0; for (const id in bag) { const d = (bag[id] || 0) - (c.bag[id] || 0); if (Math.abs(d) > Math.abs(enCok)) enCok = d; }
      if (Math.round(enCok)) out.unshift({ icon: "family", ad: t("ana.akis.bag"), v: Math.round(enCok) });
      const m = out.length && son?.q != null ? new Map(c.m).set(son.q, out) : c.m;
      ref.current = { kim, ay: s.turn, q, v, bag, m };
    } else ref.current = { ...c, v: olc(s), bag };
  }
  return ref.current?.m ?? BOS;
}
const BOS: Map<number, Etki[]> = new Map();
const ARTI = "#8FD07A", EKSI = "#E8796A";

export type AkisDugmesi = { id: HomeSheetId; icon: string; ad: string; alt: string; kirmizi: boolean; sayi?: number };
/** Başlıktaki küçük düğmeler: bekleyen işler ana sayfada satır tutmaz. İlk kırmızı olan adıyla yazar. */
function Dugmeler({ items, onSec, rtl }: { items: AkisDugmesi[]; onSec: (x: AkisDugmesi) => void; rtl: boolean }) {
  const ilk = items.find((x) => x.kirmizi)?.id;
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 2 }}>{items.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.ad}. ${x.alt}`} onPress={() => { hap("tap"); playTap(); onSec(x); }}
    style={({ pressed }) => ({ minWidth: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
    <View style={{ height: 32, minWidth: 32, paddingHorizontal: x.id === ilk ? 9 : 0, borderRadius: 16, borderWidth: 1, borderColor: x.kirmizi ? "#C2553F" : "rgba(201,162,78,0.55)", backgroundColor: x.kirmizi ? "rgba(122,30,20,0.62)" : "rgba(14,10,6,0.55)", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", justifyContent: "center", gap: 5 }}>
      <GameIcon name={x.icon} size={16} color={x.kirmizi ? "#F6B79B" : MK.gold} />
      {x.id === ilk ? <Text numberOfLines={1} style={{ maxWidth: 92, fontFamily: F.serif, fontSize: 13.5, lineHeight: 17, color: "#FBE3D2" }}>{x.ad}</Text> : null}
    </View>
    {x.sayi && x.sayi > 1 ? <View pointerEvents="none" style={{ position: "absolute", top: 1, right: 1, minWidth: 17, height: 17, paddingHorizontal: 3, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: C.goldBright }}><Text style={{ fontFamily: F.display, fontSize: 12, lineHeight: 15, color: "#2A190A" }}>{x.sayi}</Text></View> : null}
  </Pressable>)}</View>;
}

function Satir({ r, canli, yeni, rtl, lang }: { r: AkisSatiri; canli: boolean; yeni: boolean; rtl: boolean; lang: string }) {
  const row = rtl ? "row-reverse" as const : "row" as const, renk = r.buyuk ? C.goldBright : canli ? MK.ink : "#CDBE9F";
  const etki = r.etki.filter((x) => x.v);
  const ic = <View accessible accessibilityLabel={[r.metin, r.kac > 1 ? `×${r.kac}` : "", ...etki.map((x) => `${x.ad} ${x.v > 0 ? "+" : "−"}${Math.abs(x.v)}`)].filter(Boolean).join(". ")} style={{ flexDirection: row, gap: 9, paddingVertical: 4 }}>
    <View style={{ width: 18, alignItems: "center", paddingTop: 2 }}><GameIcon name={r.icon} size={15} color={r.buyuk ? C.goldBright : canli ? r.renk : MK.muted} /></View>
    <Text numberOfLines={r.soz ? 3 : undefined} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: renk, textAlign: rtl ? "right" : "left" }}>{r.metin}{r.kac > 1 ? <Text style={{ color: MK.gold }}>{`  ×${r.kac}`}</Text> : null}</Text>
    {etki.length ? <View style={{ alignItems: rtl ? "flex-start" : "flex-end", gap: 1 }}>{etki.slice(0, 3).map((x) => <View key={x.icon} style={{ flexDirection: row, alignItems: "center", gap: 3, height: 20 }}>
      <GameIcon name={x.icon} size={12} color={MK.gold} />
      <Text style={{ fontFamily: F.display, fontSize: 13, lineHeight: 17, color: x.v > 0 ? ARTI : EKSI }}>{x.v > 0 ? "+" : "−"}{sayi(Math.abs(x.v), lang)}</Text>
    </View>)}</View> : null}
  </View>;
  return yeni ? <Animated.View entering={FadeInDown.duration(360)}>{ic}</Animated.View> : ic;
}

export function HayatAkisi({ aylar, baslik, bos, duyurular, acilan, bekle, fark, not, dugmeler, onDugme, onDefter, rtl, lang, t }: { aylar: AkisAyi[]; baslik: string; bos: string; duyurular: Duyuru[]; /** Kül Anısı'nın çözüldüğü satır */ acilan?: string; bekle: boolean; fark: AyFarki; not?: string; dugmeler: AkisDugmesi[]; onDugme: (x: AkisDugmesi) => void; onDefter: () => void; rtl: boolean; lang: string; t: (k: string) => string }) {
  const kaydir = useRef<ScrollView>(null), sade = useSadeMod(), sahnede = useSahnede(), row = rtl ? "row-reverse" as const : "row" as const, ta = rtl ? "right" as const : "left" as const;
  const son = aylar[aylar.length - 1], ayY = useRef(0), nereye = useRef<"ay" | "son">("ay");
  const say = son ? son.satir.reduce((a, r) => a + r.kac, 0) : 0, once = useRef({ gun: son?.gun ?? 0, say });
  const ilkSayi = useRef(say); // sayfa açılırken duran satırlar canlanmaz; yalnız sonradan eklenen belirir
  if (son && son.gun !== once.current.gun) { nereye.current = "ay"; ilkSayi.current = son.satir.length; once.current = { gun: son.gun, say }; }
  else if (say > once.current.say) { nereye.current = "son"; once.current.say = say; }
  // Yeni ay: ayın başlığı görünür; ay içinde yapılan iş: en son satır görünür.
  const otur = (anim: boolean) => { if (nereye.current === "son") kaydir.current?.scrollToEnd({ animated: anim }); else kaydir.current?.scrollTo({ y: Math.max(0, ayY.current - 6), animated: anim }); };
  useEffect(() => { const z = setTimeout(() => otur(!sade), 60); return () => clearTimeout(z); }, [son?.gun, say, duyurular.length, sahnede]);
  const govde = useMemo<ReactNode[]>(() => aylar.slice(0, -1).map((a, i) => <View key={a.gun}><AyBasligi a={a} onceki={aylar[i - 1]} rtl={rtl} t={t} />{a.satir.map((r) => <Satir key={r.key} r={r} canli={false} yeni={false} rtl={rtl} lang={lang} />)}</View>), [aylar, rtl, lang]);
  return <MkPanel style={{ marginBottom: 8, flex: 1, minHeight: 230 }}>
    <View style={{ flexDirection: row, alignItems: "center", gap: 6, minHeight: 46, paddingLeft: rtl ? 6 : 14, paddingRight: rtl ? 14 : 6, borderBottomWidth: 1, borderColor: "rgba(140,107,55,0.4)" }}>
      <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 17, lineHeight: 22, color: MK.gold, textAlign: ta }}>{baslik}</Text>
      <Dugmeler items={dugmeler} onSec={onDugme} rtl={rtl} />
    </View>
    {/* Kutunun yüksekliği yalnız boş alandan gelir; uzun hayat sayfayı büyütmez, kendi içinde kayar. */}
    <View style={{ flex: 1 }}><ScrollView ref={kaydir} nestedScrollEnabled style={StyleSheet.absoluteFill} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: 12 }} onContentSizeChange={() => otur(false)}>
      {aylar.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={t("ana.akis.eski")} onPress={() => { hap("tap"); playTap(); onDefter(); }} style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}><Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: MK.muted }}>{t("ana.akis.eski")}  {rtl ? "‹" : "›"}</Text></Pressable> : null}
      {govde}
      {son ? <View onLayout={(e) => { ayY.current = e.nativeEvent.layout.y; }}>
        <AyBasligi a={son} onceki={aylar[aylar.length - 2]} rtl={rtl} t={t} canli sag={<AyKalemleri fark={fark} rtl={rtl} lang={lang} t={t} />} />
        <AyDuyurulari duyurular={duyurular} acilan={acilan} bekle={bekle} rtl={rtl} lang={lang} t={t} />
        {son.satir.map((r, i) => <Satir key={r.key} r={r} canli yeni={!sade && i >= ilkSayi.current} rtl={rtl} lang={lang} />)}
        {!son.satir.length && !duyurular.length ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14.5, lineHeight: 20, color: MK.muted, textAlign: ta, paddingVertical: 4 }}>{not ?? bos}</Text>
          : not ? <View style={{ flexDirection: row, gap: 9, paddingTop: 5 }}><View style={{ width: 18, alignItems: "center", paddingTop: 2 }}><GameIcon name="hourglass" size={14} color={MK.muted} /></View><Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: MK.muted, textAlign: ta }}>{not}</Text></View> : null}
      </View> : null}
    </ScrollView>
    <LinearGradient pointerEvents="none" colors={["rgba(20,14,8,0.85)", "rgba(20,14,8,0)"]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14 }} /></View>
  </MkPanel>;
}

/** Yaş değişince iri yaş satırı, altında ay adı. */
function AyBasligi({ a, onceki, canli = false, sag, rtl, t }: { a: AkisAyi; onceki?: AkisAyi; canli?: boolean; sag?: ReactNode; rtl: boolean; t: (k: string) => string }) {
  const yasDegisti = !onceki || onceki.yas !== a.yas, c = currentCalendar(a.gun), row = rtl ? "row-reverse" as const : "row" as const;
  return <View style={{ marginTop: yasDegisti ? 10 : 7 }}>
    {yasDegisti ? <View style={{ flexDirection: row, alignItems: "center", gap: 9, marginBottom: 2 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 23, color: C.goldBright }}>{applyParams(t("ana.akis.yas"), [a.yas])}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: "rgba(201,162,78,0.35)" }} />
    </View> : null}
    <View style={{ flexDirection: row, alignItems: "center", gap: 8, minHeight: 24 }}>
      <Text style={{ flexGrow: 1, fontFamily: F.serif, fontSize: 13.5, lineHeight: 18, color: canli ? MK.gold : MK.muted, textAlign: rtl ? "right" : "left" }}>{`${t("cal.month." + c.month_no)} ${c.year}`}</Text>
      {sag}
    </View>
  </View>;
}
