// Süslerin tek çizim yeri: portre çerçevesi, ışık ve hilat yakası, sancaklı ad, nişan, cömert el, sohbet balonu, masa süsü,
// işletme tabelası. Portre ve ad çizen her ekran buradan geçer; veri sus-defteri.ts'ten gelir. Yalnız görünüştür.
// Satışta duran her Debdebe görünüşünün burada bir çizimi olmalı (online-server/test/debdebe.test.ts CIZILEN listesi).
import type { ReactNode } from "react";
import { Text, View, type StyleProp, type TextStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient as SvgGecis, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { C } from "../theme";
import { applyParams, useI18n } from "../i18n";
import { yon } from "./ui";
import { useSus, type Sus } from "./sus-defteri";

/** Debdebe seviyesinin rengi (cömert el). */
export const SEVIYE_RENK: Record<string, string> = { bakir: "#D08A58", gumus: "#CDD3DB", altin: "#F3D27A", lacivert: "#8FA9E8", zumrut: "#63CFA4" };

// ---------------------------------------------------------------- portre

const YILDIZ = "M0 -6L1.8 -1.8L6 0L1.8 1.8L0 6L-1.8 1.8L-6 0L-1.8 -1.8Z";
const aci = (i: number, n: number, r: number): [number, number] => [65 + Math.cos((i / n) * Math.PI * 2) * r, 65 + Math.sin((i / n) * Math.PI * 2) * r];

/** Portrenin arkası: 24 saatlik ışık (gül yağmuru ve sini). */
export function PortreIsigi({ sus, boyut }: { sus: Sus; boyut: number }) {
  if (!sus.isik) return null;
  const k = boyut * 1.62;
  return <View pointerEvents="none" style={{ position: "absolute", left: (boyut - k) / 2, top: (boyut - k) / 2, width: k, height: k }}>
    <Svg width={k} height={k} viewBox="0 0 162 162">
      <Defs><RadialGradient id="susIsik" cx="81" cy="81" r="81" gradientUnits="userSpaceOnUse">
        <Stop offset="0.56" stopColor="#FFD98A" stopOpacity="0.95" /><Stop offset="0.68" stopColor="#FFB04E" stopOpacity="0.5" /><Stop offset="0.84" stopColor="#FF9A3C" stopOpacity="0.14" /><Stop offset="1" stopColor="#FF9A3C" stopOpacity="0" />
      </RadialGradient></Defs>
      <Circle cx="81" cy="81" r="81" fill="url(#susIsik)" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, u = i % 2 ? 70 : 78; return <Path key={i} d={`M${81 + Math.cos(a - 0.05) * 52} ${81 + Math.sin(a - 0.05) * 52}L${81 + Math.cos(a) * u} ${81 + Math.sin(a) * u}L${81 + Math.cos(a + 0.05) * 52} ${81 + Math.sin(a + 0.05) * 52}Z`} fill="#FFE2A0" opacity={0.75} />; })}
    </Svg>
  </View>;
}

function Oymali() {
  return <G>
    <Circle cx="65" cy="65" r="55" stroke="#4A2C14" strokeWidth="13" fill="none" />
    <Circle cx="65" cy="65" r="55" stroke="#8A5A2C" strokeWidth="9" fill="none" />
    <Circle cx="65" cy="65" r="58" stroke="#C08A4A" strokeWidth="1.6" fill="none" />
    {Array.from({ length: 16 }, (_, i) => { const [x, y] = aci(i, 16, 55); return <Path key={i} d="M0 -5C3 -2 3 2 0 5C-3 2 -3 -2 0 -5Z" transform={`translate(${x} ${y}) rotate(${(i / 16) * 360 + 90})`} fill="#3A2010" stroke="#D3A05C" strokeWidth="0.9" />; })}
    <Circle cx="65" cy="65" r="49" stroke="#D3A05C" strokeWidth="1.4" fill="none" />
  </G>;
}
function Yaldizli() {
  return <G>
    <Circle cx="65" cy="65" r="55" stroke="#6A4312" strokeWidth="11" fill="none" />
    <Circle cx="65" cy="65" r="55" stroke="url(#susAltin)" strokeWidth="8" fill="none" />
    <Circle cx="65" cy="65" r="50" stroke="#FFF0BE" strokeWidth="1.2" fill="none" />
    {Array.from({ length: 24 }, (_, i) => { const [x, y] = aci(i, 24, 55); return <Circle key={i} cx={x} cy={y} r="1.7" fill="#FFF6D6" stroke="#8A5A18" strokeWidth="0.6" />; })}
    {[0, 1, 2, 3].map((i) => { const [x, y] = aci(i, 4, 58.5); return <Path key={i} d="M0 -7L4.4 0L0 7L-4.4 0Z" transform={`translate(${x} ${y}) rotate(${i * 90 + 90})`} fill="#B31F2B" stroke="#FFE7A6" strokeWidth="1.4" />; })}
  </G>;
}
function Muhurlu() {
  return <G>
    <Circle cx="65" cy="65" r="55" stroke="#3A0B10" strokeWidth="12" fill="none" />
    <Circle cx="65" cy="65" r="55" stroke="#8E1B26" strokeWidth="8.5" fill="none" />
    <Circle cx="65" cy="65" r="59.5" stroke="url(#susAltin)" strokeWidth="1.8" fill="none" /><Circle cx="65" cy="65" r="50" stroke="url(#susAltin)" strokeWidth="1.8" fill="none" />
    <Circle cx="65" cy="65" r="55" stroke="#E9C46A" strokeWidth="1.3" strokeDasharray="2 5" fill="none" />
    {[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2, x = 65 + Math.cos(a) * 55, y = 65 + Math.sin(a) * 55; return <G key={i} transform={`translate(${x} ${y})`}>
      <Circle r="9" fill="#C2432F" stroke="#FCE7A6" strokeWidth="1.6" /><Path d={YILDIZ} fill="#FCE7A6" /></G>; })}
  </G>;
}
const CERCEVE: Record<string, () => ReactNode> = { cerceve_oymali: Oymali, cerceve_yaldizli: Yaldizli, cerceve_muhurlu: Muhurlu };

/** Portrenin önü: çerçeve ve (yedi gün) hilat yakası. */
export function PortreSusu({ sus, boyut }: { sus: Sus; boyut: number }) {
  const Cer = sus.cerceve ? CERCEVE[sus.cerceve] ?? Yaldizli : null;
  if (!Cer && !sus.hilat) return null;
  const k = boyut * 1.3;
  return <View pointerEvents="none" style={{ position: "absolute", left: (boyut - k) / 2, top: (boyut - k) / 2, width: k, height: k }}>
    <Svg width={k} height={k} viewBox="0 0 130 130">
      <Defs>
        <SvgGecis id="susAltin" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF0B8" /><Stop offset="0.45" stopColor="#C58A2E" /><Stop offset="0.7" stopColor="#F6D27A" /><Stop offset="1" stopColor="#8A5A18" /></SvgGecis>
        <SvgGecis id="susKadife" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1C7A62" /><Stop offset="1" stopColor="#063A30" /></SvgGecis>
        <ClipPath id="susDaire"><Circle cx="65" cy="65" r="49" /></ClipPath>
      </Defs>
      {sus.hilat ? <G clipPath="url(#susDaire)">
        <Path d="M10 130L14 98C24 88 36 85 47 80L65 108L83 80C94 85 106 88 116 98L120 130Z" fill="url(#susKadife)" />
        {[[26, 98], [39, 94], [30, 110], [44, 107], [91, 94], [104, 98], [86, 107], [100, 110]].map(([x, y], i) => <Path key={i} d={YILDIZ} transform={`translate(${x} ${y}) scale(0.72)`} fill="#F6D27A" />)}
        <Path d="M46 78L65 107L84 78M65 107L65 130" stroke="#2A140A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M46 78L65 107L84 78M65 107L65 130" stroke="#6B4126" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M45 78L64 106M85 78L66 106" stroke="#A9764C" strokeWidth="2.4" strokeDasharray="1.5 2.6" fill="none" />
        <Circle cx="65" cy="106" r="5.6" fill="#E9B94E" stroke="#6A4312" strokeWidth="1" /><Circle cx="65" cy="106" r="2.7" fill="#B31F2B" />
      </G> : null}
      {Cer ? <Cer /> : sus.hilat ? <G>
        <Circle cx="65" cy="65" r="51.5" stroke="#6A4312" strokeWidth="6" fill="none" /><Circle cx="65" cy="65" r="51.5" stroke="url(#susAltin)" strokeWidth="4" fill="none" />
      </G> : null}
    </Svg>
  </View>;
}

// ---------------------------------------------------------------- ad

function Lale({ boyut }: { boyut: number }) {
  return <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
    <Path d="M12 14V22M12 20C8 20 6.500 17.500 6 15M12 20C16 20 17.500 17.500 18 15" stroke="#5FAE73" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    <Path d="M12 2C14 5 14.500 8 12 14C9.500 8 10 5 12 2Z" fill="#F4645C" /><Path d="M7 4C6 9 7.500 13 12 14.500C10.500 10 9.500 6.500 7 4Z" fill="#D93A3E" /><Path d="M17 4C18 9 16.500 13 12 14.500C13.500 10 14.500 6.500 17 4Z" fill="#B9262F" />
  </Svg>;
}
function MevsimNisani({ boyut }: { boyut: number }) {
  return <Svg width={boyut} height={boyut} viewBox="-12 -12 24 24">
    <Path d="M-8 -8H8V8H-8Z" fill="#2F6F8F" stroke="#F6D27A" strokeWidth="1.500" /><Path d="M0 -11.300L11.300 0L0 11.300L-11.300 0Z" fill="#2F6F8F" stroke="#F6D27A" strokeWidth="1.500" /><Circle r="3.600" fill="#F6D27A" />
  </Svg>;
}
/** Kuşanılmış sancak: gönderde iki dilimli küçük flama (kervan al-yeşil, mevsim lacivert). */
function KucukSancak({ id, boyut }: { id: string; boyut: number }) {
  const [a, b] = id === "sezon_sancak" ? ["#2E4F8C", "#F6D27A"] : ["#B3262C", "#2E8B62"];
  return <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
    <Path d="M5 2V23" stroke="#D8A64A" strokeWidth="2.200" strokeLinecap="round" /><Circle cx="5" cy="2.400" r="1.800" fill="#FFE7A6" />
    <Path d="M6 4H21L17 7.500L21 11H6Z" fill={a} /><Path d="M6 11H21L17 14.500L21 18H6Z" fill={b} opacity={0.95} />
    <Circle cx="10.500" cy="11" r="2.600" fill="#FFE7A6" />
  </Svg>;
}
/** Cömert el: avuçta altın; rengi verenin Debdebe seviyesidir. */
export function ComertEl({ seviye, boyut = 15 }: { seviye: string; boyut?: number }) {
  const r = SEVIYE_RENK[seviye] ?? SEVIYE_RENK.bakir;
  return <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
    <Circle cx="12" cy="7" r="5" fill={r} stroke="#3A2010" strokeWidth="1" /><Path d="M12 4L12.900 6.100L15 7L12.900 7.900L12 10L11.100 7.900L9 7L11.100 6.100Z" fill="#3A2010" />
    <Path d="M1.500 13.500C3.200 12.300 4.800 13 6.200 14.200C8 15.600 10 15.800 12 15.800C14.500 15.800 17.500 14.800 20 12.600C21.300 11.600 23.200 13 22.200 14.500C19.800 18.200 16.200 21.500 11.500 21.500C7.500 21.500 4.500 20.300 1.500 18Z" fill={r} stroke="#3A2010" strokeWidth="0.800" />
  </Svg>;
}

/** Adın yanındaki işaretler: kuşanılmış sancak, nişan, cömert el. Yoksa hiçbir şey çizmez. */
function AdIsaretleri({ s, boyut, comertsiz }: { s: Sus; boyut: number; comertsiz?: boolean }) {
  return <>
    {s.sancak ? <KucukSancak id={s.sancak} boyut={boyut} /> : null}
    {s.nisan ? s.nisan === "nisan_lale" ? <Lale boyut={boyut} /> : <MevsimNisani boyut={boyut} /> : null}
    {s.comert && !comertsiz ? <ComertEl seviye={s.comert} boyut={boyut} /> : null}
  </>;
}
/** Ekran okuyucuya süslerin sözlü karşılığı. */
export function susMetni(t: (k: string) => string, s: Sus | null): string {
  if (!s) return "";
  return [s.flama ? t("onl.sus.sancakli") : "", s.hilat ? t("onl.sus.hilatli") : "", s.isik ? t("onl.sus.isikli") : "", s.comert ? t("onl.sus.comert") : ""].filter(Boolean).join(", ");
}

/**
 * Oyuncu adı, süsüyle. Armağan sancağı süren kişinin adı al flamanın üstünde yazar; işaretler adın yanında durur.
 * `id` yerleşim kimliğidir (o3); süsü olmayan ad sıradan metindir. `sus` verilirse deftere bakılmaz (künye).
 */
export function SusluAd({ id, sus: verilen, ad, stil, satir = 1, orta, rtl: rtlVer, kapsa = true }: {
  id?: string; sus?: Sus | null; ad: string; stil: StyleProp<TextStyle>; satir?: number; orta?: boolean; rtl?: boolean; kapsa?: boolean;
}) {
  const kayit = useSus(verilen === undefined ? id : undefined);
  const { rtl: dilRtl } = useI18n(), rtl = rtlVer ?? dilRtl;
  const s = verilen === undefined ? kayit : verilen;
  if (!s || !(s.flama || s.sancak || s.nisan || s.comert)) return <Text numberOfLines={satir} style={stil}>{ad}</Text>;
  const boyut = Math.max(13, Math.min(22, Math.round(((stil && !Array.isArray(stil) && typeof stil === "object" ? (stil as TextStyle).fontSize : undefined) ?? 14) * 1.1)));
  return <View style={{ flexDirection: yon(rtl), alignItems: "center", justifyContent: orta ? "center" : "flex-start", gap: 5, ...(kapsa ? { flexShrink: 1 } : {}) }}>
    {s.flama ? <Flama ad={ad} stil={stil} satir={satir} rtl={rtl} /> : <Text numberOfLines={satir} style={[stil, { flexGrow: 0, flexShrink: 1, flexBasis: "auto" }]}>{ad}</Text>}
    <AdIsaretleri s={s} boyut={boyut} />
  </View>;
}
/** Al flama: gönderi başta, kırlangıç ucu sonda; ad ortasında. */
function Flama({ ad, stil, satir, rtl }: { ad: string; stil: StyleProp<TextStyle>; satir: number; rtl: boolean }) {
  return <View style={{ flexShrink: 1, flexDirection: yon(rtl), alignItems: "stretch" }}>
    <View style={{ width: 3, borderRadius: 2, backgroundColor: "#E9C46A", marginVertical: -2 }} />
    <View style={{ flexShrink: 1, borderTopWidth: 1, borderBottomWidth: 1, borderColor: "#E9C46A", overflow: "hidden", justifyContent: "center" }}>
      <LinearGradient colors={["#B3202B", "#8A1420", "#A81C28"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <Text numberOfLines={satir} style={[stil, { flexGrow: 0, flexShrink: 1, flexBasis: "auto", color: "#FFEFC4", paddingHorizontal: 7, paddingVertical: 1 }]}>{ad}</Text>
    </View>
    <View style={{ width: 9, transform: [{ scaleX: rtl ? -1 : 1 }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 9 20" preserveAspectRatio="none"><Path d="M0 0H9L2.500 10L9 20H0Z" fill="#A81C28" /><Path d="M0 .6H8.400L2.200 10L8.400 19.400H0" stroke="#E9C46A" strokeWidth="1.200" fill="none" /></Svg>
    </View>
  </View>;
}

/** Künye ve kişi sayfasındaki tek satır: süslerin sözü ("Hilatlı · 5 gün"). */
export function SusSatiri({ sus: s, rtl, stil, kalan }: { sus: Sus | null; rtl: boolean; stil: StyleProp<TextStyle>; kalan: (ms: number) => string }) {
  const { t } = useI18n();
  if (!s || !(s.flama || s.hilat || s.isik || s.comert)) return null;
  const satir: ReactNode[] = [];
  if (s.comert) satir.push(<View key="c" style={{ flexDirection: yon(rtl), alignItems: "center", gap: 6 }}><ComertEl seviye={s.comert} boyut={18} /><Text style={[stil, { color: SEVIYE_RENK[s.comert] ?? C.gold }]}>{t("onl.sus.el." + s.comert)}</Text></View>);
  if (s.hilat) satir.push(<Text key="h" style={stil}>{applyParams(t("onl.sus.sure"), [t("onl.sus.hilatli"), kalan(s.hilat)])}</Text>);
  if (s.flama) satir.push(<Text key="f" style={stil}>{applyParams(t("onl.sus.sure"), [s.flama.kimden ? applyParams(t("onl.sus.sancakKimden"), [s.flama.kimden]) : t("onl.sus.sancakli"), kalan(s.flama.bitis)])}</Text>);
  if (s.isik) satir.push(<Text key="i" style={stil}>{applyParams(t("onl.sus.sure"), [t("onl.sus.isikli"), kalan(s.isik)])}</Text>);
  return <View style={{ gap: 3, alignItems: rtl ? "flex-end" : "flex-start" }}>{satir}</View>;
}

// ---------------------------------------------------------------- masa

/** Sohbet balonunun kumaşı; kuşanılmamışsa null. */
export function balonStili(id: string | undefined): { zemin: [string, string]; kenar: string; ad: string; yazi: string } | null {
  if (!id) return null;
  if (id === "balon_parsomen") return { zemin: ["#EBD9AE", "#CDB27C"], kenar: "#8A6430", ad: "#6B2A16", yazi: "#2A1B0E" };
  if (id === "sezon_balon") return { zemin: ["#1F4A63", "#12303F"], kenar: "#8FD0E0", ad: "#BFE9F2", yazi: "#F2EBDD" };
  return { zemin: ["#8E2233", "#571522"], kenar: "#F3D27A", ad: "#FFE2A0", yazi: "#FBF1DC" };
}
export function BalonZemini({ id }: { id: string }) {
  const s = balonStili(id)!;
  return <><LinearGradient pointerEvents="none" colors={s.zemin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: 9 }} />
    <View pointerEvents="none" style={{ position: "absolute", left: 3, right: 3, top: 3, bottom: 3, borderRadius: 7, borderWidth: 1, borderStyle: id === "balon_parsomen" ? "solid" : "dashed", borderColor: s.kenar, opacity: 0.45 }} /></>;
}

/** Koltuğun önündeki masa süsü (halı portrenin altına serilir, öbürleri yanında durur). */
export function MasaSusuResmi({ id, boyut }: { id: string; boyut: number }) {
  if (id === "masa_hali") return <Svg width={boyut} height={boyut} viewBox="0 0 64 64">
    <Rect x="2" y="2" width="60" height="60" rx="5" fill="#7A1E26" stroke="#E9C46A" strokeWidth="1.600" /><Rect x="6.500" y="6.500" width="51" height="51" rx="3" fill="none" stroke="#1F3A5F" strokeWidth="4" /><Rect x="6.500" y="6.500" width="51" height="51" rx="3" fill="none" stroke="#E9C46A" strokeWidth="1" strokeDasharray="3 3" />
    {[[12, 12], [52, 12], [12, 52], [52, 52]].map(([x, y]) => <Path key={x + "-" + y} d={YILDIZ} transform={`translate(${x} ${y}) scale(0.9)`} fill="#F1D9A0" />)}
  </Svg>;
  if (id === "masa_mum") return <Svg width={boyut} height={boyut} viewBox="0 0 32 32">
    <Circle cx="16" cy="8" r="8" fill="#FFB347" opacity={0.28} /><Path d="M16 2C19 6 19 9 16 11C13 9 13 6 16 2Z" fill="#FFD27A" /><Path d="M16 6C17.300 8 17.200 9.500 16 10.500C14.800 9.500 14.700 8 16 6Z" fill="#FFF6DC" />
    <Rect x="13.500" y="11" width="5" height="11" rx="1" fill="#F0DDB0" /><Path d="M7 22H25L22 26H18V28H22V30H10V28H14V26H10Z" fill="#C98F3A" stroke="#5A3A10" strokeWidth="0.900" />
  </Svg>;
  if (id === "sezon_masa") return <Svg width={boyut} height={boyut} viewBox="0 0 32 32">
    <Path d="M16 16V8M16 16C12 14 11 11 10 8M16 16C20 14 21 11 22 8" stroke="#5FAE73" strokeWidth="1.600" fill="none" /><Circle cx="16" cy="6" r="3.600" fill="#F4645C" /><Circle cx="9.500" cy="7.500" r="3" fill="#F6B24A" /><Circle cx="22.500" cy="7.500" r="3" fill="#E77FA5" />
    <Path d="M11 16H21C20 19 24 21 23 26C22 30 10 30 9 26C8 21 12 19 11 16Z" fill="#2F6F8F" stroke="#F6D27A" strokeWidth="1.200" /><Path d="M9.500 23H22.500" stroke="#F6D27A" strokeWidth="1.300" />
  </Svg>;
  return <Svg width={boyut} height={boyut} viewBox="0 0 32 32">
    <Ellipse cx="16" cy="22" rx="14.500" ry="6.500" fill="#7A3F1C" /><Ellipse cx="16" cy="20.500" rx="14.500" ry="6.500" fill="#D58A50" stroke="#5A2A10" strokeWidth="0.800" /><Ellipse cx="16" cy="20.500" rx="11.500" ry="4.700" fill="#8E4A22" />
    <Circle cx="12" cy="18" r="3.300" fill="#C2432F" /><Circle cx="18.500" cy="17.200" r="3.500" fill="#E0A23A" /><Circle cx="21.500" cy="20" r="2.400" fill="#7B3A6E" />
  </Svg>;
}

// ---------------------------------------------------------------- işletme

/** İşletme adı: sahibi han tabelası kuşandıysa ad oyma tahta tabelada yazar, fener kuşandıysa yanında fener yanar. */
export function TabelaAdi({ sahip, tabela, rtl, children, esne = true }: { sahip?: string; tabela?: string; rtl: boolean; children: ReactNode; esne?: boolean }) {
  const s = useSus(tabela ? undefined : sahip), id = tabela ?? s?.tabela;
  if (!id) return <>{children}</>;
  if (id === "han_fener") return <View style={{ ...(esne ? { flex: 1 } : {}), flexDirection: yon(rtl), alignItems: "center", gap: 6 }}><View style={{ flex: 1 }}>{children}</View><Fener /></View>;
  return <View style={{ ...(esne ? { flex: 1 } : {}), paddingTop: 7 }}>
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: "14%", width: 2, height: 9, backgroundColor: "#C9A24E" }} /><View pointerEvents="none" style={{ position: "absolute", top: 0, right: "14%", width: 2, height: 9, backgroundColor: "#C9A24E" }} />
    <View style={{ borderRadius: 7, borderWidth: 2, borderColor: "#C9A24E", paddingHorizontal: 10, paddingVertical: 6, overflow: "hidden", backgroundColor: "#5B371A" }}>
      <LinearGradient pointerEvents="none" colors={["#7A4C25", "#4A2B12", "#6B4120", "#3C210D"]} locations={[0, 0.45, 0.55, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 3, right: 3, top: 3, bottom: 3, borderRadius: 4, borderWidth: 1, borderColor: "rgba(243,210,122,0.45)" }} />
      {children}
    </View>
  </View>;
}
export function Fener({ boyut = 40 }: { boyut?: number }) {
  return <Svg width={boyut * 0.8} height={boyut} viewBox="0 0 32 40">
    <Defs><RadialGradient id="susFener" cx="16" cy="22" r="16" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#FFD98A" stopOpacity="0.9" /><Stop offset="1" stopColor="#FF9A3C" stopOpacity="0" /></RadialGradient></Defs>
    <Circle cx="16" cy="22" r="16" fill="url(#susFener)" /><Path d="M16 0V6" stroke="#C9A24E" strokeWidth="1.800" /><Path d="M9 13C10 8 22 8 23 13Z" fill="#C9A24E" stroke="#5A3A10" strokeWidth="0.800" />
    <Path d="M9.500 13H22.500L24 30H8Z" fill="#FFC55E" stroke="#8A5A18" strokeWidth="1.600" /><Path d="M16 13V30M8.700 21.500H23.300" stroke="#8A5A18" strokeWidth="1.300" /><Path d="M16 18C18 21 18 24 16 26C14 24 14 21 16 18Z" fill="#FFF6DC" />
    <Path d="M7 30H25L22 34H10Z" fill="#C9A24E" stroke="#5A3A10" strokeWidth="0.800" /><Circle cx="16" cy="36" r="1.800" fill="#C9A24E" />
  </Svg>;
}
