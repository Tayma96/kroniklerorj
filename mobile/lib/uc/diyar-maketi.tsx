// Yaşayan diyar haritası: parşömenden yükselen arazi maketi. Beylik adları ve seçili beyliğin yerleşim adları
// gerçek yazı olarak üstte durur (altı dil, ekran okuyucu); yerleri her karede sahneden hesaplanır.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { DesignPressable as Pressable } from "../design-pressable";
import { armaNo } from "../assets";
import { buyuk } from "../ad-bicim";
import { BEYLIKS, PLACES, type GameState } from "../game";
import { hap } from "../haptics";
import { GameIcon } from "../icons";
import { useI18n } from "../i18n";
import { placeName } from "../locale-data";
import { playEffect } from "../sound";
import { C, F } from "../theme";
import { MERKEZ, bolgeNo, diyarDurumu, mevsimNo } from "./diyar-durum";
import { DURGUN_YER, GENEL, diyarKur, type DiyarDoku, type DiyarSahne } from "./diyar-sahne";
import { YER } from "./diyar-veri";
import { UcGorunum, type UcKol } from "./taban";

const DURGUN = [require("../../assets/diyar/durgun-0.webp"), require("../../assets/diyar/durgun-1.webp"), require("../../assets/diyar/durgun-2.webp"), require("../../assets/diyar/durgun-3.webp")];
const ARMA = [require("../../assets/diyar/arma-kurt.jpg"), require("../../assets/diyar/arma-tac.jpg"), require("../../assets/diyar/arma-hancer.jpg"), require("../../assets/diyar/arma-hilal.jpg"), require("../../assets/diyar/arma-kilic.jpg"), require("../../assets/diyar/arma-bugday.jpg")];
const DOKU = { ufuk: { kaynak: require("../../assets/diyar/ufuk.jpg") }, isik: { kaynak: require("../../assets/diyar/isik.jpg") }, zemin: { kaynak: require("../../assets/diyar/zemin.jpg") }, ortu: { kaynak: require("../../assets/diyar/ortu.jpg") }, sinir: { kaynak: require("../../assets/diyar/sinir.png") }, doku: { kaynak: require("../../assets/diyar/doku.png"), tekrar: true } };
/** Durağan resmin en-boy oranı; canlı görünüm de bu orandadır (geniş ekranda alttan üstten kırpılır). */
export const DIYAR_ORAN = 1.25;
const ONEM: Record<string, number> = { "şehir": 0, "kale": 1, "köy": 2 }; const TUR = new Map(PLACES.map((p) => [p.name, p.kind])); const ONEM_BUYUK = (ad: string) => TUR.get(ad) !== "köy";
/** Yan yana iki ad çakışmasın diye etiketin merkezine göre dikey kayması (Yenişehir adı şehrin üstünde durur). */
const KAY = [0, -40, 0, 0, 24] as const;
const N = BEYLIKS.length, YAKIN_N = Math.max(...BEYLIKS.map((b) => PLACES.filter((p) => p.region === b.id).length));
const ADLAR = BEYLIKS.map((b) => PLACES.filter((p) => p.region === b.id).sort((a, z) => ONEM[a.kind] - ONEM[z.kind]).map((p) => p.name));
/** Okunurluk koyu kutudan değil, yazının kendi gölgesinden gelir; arazi görünür kalır. */
const GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } } as const;
let izlendi = false; // uzun açılış oturumda bir kez

/** Bir beyliği çerçeveleyen bakış. */
function beylikBakis(no: number) {
  const n = ADLAR[no]; let x = 0, z = 0; for (const ad of n) { x += YER[ad][0] / n.length; z += YER[ad][1] / n.length; }
  return { x: x * 0.94, z: z + 0.1, uzak: 9.6, egim: 0.72, yon: x < -1.5 ? 0.16 : x > 1.5 ? -0.16 : 0 };
}

export function DiyarMaketi({ state, en, boy, sel, onSel, onYer, onTut }: { state: GameState; en: number; boy: number; sel: string; onSel: (id: string) => void; onYer: (ad: string) => void; onTut: (v: boolean) => void }) {
  const { lang, t } = useI18n(); const kol = useRef<UcKol<DiyarSahne>>({ sahne: null, uyandir() {} }).current;
  const durum = diyarDurumu(state), evNo = bolgeNo(durum.ev), selNo = BEYLIKS.findIndex((b) => b.id === sel); const [yakin, setYakin] = useState(-1); // yaklaşılmış beylik
  const [canli, setCanli] = useState(false); const son = useRef({ yakin: -1, sel, ilk: true }).current; son.yakin = yakin;
  // [x, y, görünürlük] × (beylik adları, sonra yakındaki yerleşim adları)
  const yer = useSharedValue<number[]>(durgunYerler(en, boy)); const ham = useRef(new Array<number>((N + YAKIN_N) * 3).fill(0)).current, ustte = useRef<number[]>([]).current;

  const git = (no: number) => { setYakin(no); const s = kol.sahne; if (!s) return; s.sec(no); s.git(no < 0 ? GENEL : beylikBakis(no)); kol.uyandir(); };
  useEffect(() => { if (son.ilk) { son.ilk = false; return; } if (son.sel !== sel) git(selNo); son.sel = sel; }, [sel]);

  const kare = (s: DiyarSahne) => {
    const u = s.bak().uzak, y0 = Math.min(1, Math.max(0, (14.5 - u) / 3)); const dolu: number[][] = [];
    // Kenara gelen beylik adı yarım kesilmeden söner.
    for (let i = 0; i < N; i++) { const [x, z, y] = YER[MERKEZ[i]], [a, b] = s.izdusum(x, y + 0.05, z); ham[i * 3] = a * en; ham[i * 3 + 1] = b * boy + KAY[i]; ham[i * 3 + 2] = s.canli(x, z) * (1 - y0) * Math.min(1, Math.max(0, (Math.min(a, 1 - a) * en - 30) / 16)); }
    // Döndürürken yan yana gelen iki beylik adı birbirini yumuşakça iter.
    for (let i = 1; i < N; i++) for (let k = 0; k < i; k++) { const dx = Math.abs(ham[i * 3] - ham[k * 3]), dy = ham[i * 3 + 1] - ham[k * 3 + 1], pay = Math.min(1, Math.max(0, (122 - dx) / 14)) * Math.max(0, 27 - Math.abs(dy)); if (pay > 0) { const y = dy < 0 ? -1 : 1; ham[i * 3 + 1] += y * pay / 2; ham[k * 3 + 1] -= y * pay / 2; } }
    const ad = son.yakin >= 0 ? ADLAR[son.yakin] : null;
    // Ad yerleşimin altında durur; orası doluysa üstüne çıkar, o da doluysa yaklaşılana dek gizlenir. Son yeri önceliklidir (titremesin).
    for (let i = 0; i < YAKIN_N; i++) {
      const j = (N + i) * 3; ham[j + 2] = 0; if (!ad || i >= ad.length || y0 < 0.05) continue;
      const [x, z, y] = YER[ad[i]], [a, b] = s.izdusum(x, y, z), X = a * en, g = 12 + placeName(ad[i], lang).length * 3.9; if (X < g || X > en - g) continue;
      for (const ust of ustte[i] ? [1, 0] : [0, 1]) { const Y = b * boy + (ust ? -44 : 7); if (Y < 2 || Y > boy - 34 || dolu.some(([p, q, r]) => Math.abs(p - X) < g + r && Math.abs(q - Y) < 22)) continue; ustte[i] = ust; dolu.push([X, Y, g]); ham[j] = X; ham[j + 1] = Y; ham[j + 2] = y0; break; }
    }
    yer.value = ham.slice();
  };
  // Haritaya dokunuş: en yakın yerleşim. Uzaktayken beyliğine yaklaşır; yakındayken künyesini açar; boşluğa dokununca geri çekilir.
  const dokun = (fx: number, fy: number) => {
    const s = kol.sahne; if (!s) return; let ad = "", en_ = 1e9; for (const k in YER) { const [x, z, y] = YER[k], [a, b] = s.izdusum(x, y + 0.05, z), d = Math.hypot((a - fx) * en, (b - fy) * boy); if (d < en_) { en_ = d; ad = k; } }
    if (yakin >= 0) { if (en_ < 26) { hap("tap"); onYer(ad); return; } const no = en_ < 90 ? bolgeNo(ad) : -1; if (no >= 0 && no !== yakin) sec(no); else { hap("tap"); git(-1); } return; }
    if (en_ < 60) sec(bolgeNo(ad));
  };
  const sec = (no: number) => { hap("tap"); if (BEYLIKS[no].id === sel) git(no); else onSel(BEYLIKS[no].id); };

  const zemin = durum.mevsim === 3 ? "rgba(14,9,4,0.50)" : "rgba(14,9,4,0.28)"; // karın üstünde yazı solmasın
  return <UcGorunum<DiyarSahne> en={en} boy={boy} kol={kol} yedek={DURGUN[mevsimNo(state.turn)]} etiket={`${t("scr.harita")} · ${t("diyar.hereNow")}: ${placeName(durum.ev, lang)}`} dokular={{ ...DOKU, arma: { kaynak: ARMA[armaNo(state.player.surname || state.player.name)] } }}
    kur={(d) => { const s = diyarKur(d as unknown as DiyarDoku, durum); s.girisYap(izlendi); if (!izlendi) playEffect("ney_nefes"); izlendi = true; if (son.yakin >= 0) { s.sec(son.yakin); s.git(beylikBakis(son.yakin)); } return s; }}

    anahtar={`${durum.ay}|${durum.ev}|${durum.kervan?.adim ?? ""}|${durum.cephe.join()}`} kare={kare} dokun={dokun} tut={onTut} durum={(v) => { setCanli(v); if (!v) { setYakin(-1); yer.value = durgunYerler(en, boy); } }}>
    {BEYLIKS.map((b, i) => <Etiket key={b.id} yer={yer} i={i} en={150}>
      <Pressable onPress={() => { if (canli) sec(i); else onSel(b.id); }} accessibilityState={{ selected: b.id === sel }} accessibilityLabel={i === evNo ? `${t("beylik." + b.id)} · ${t("diyar.hereNow")}` : t("beylik." + b.id)} style={{ alignItems: "center", paddingTop: 13, minWidth: 96 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: zemin, borderRadius: 9, borderWidth: 1, borderColor: b.id === sel ? "rgba(221,180,90,0.75)" : "transparent", paddingHorizontal: 6, paddingVertical: 0 }}>
          {i === evNo ? <GameIcon name="banner" size={11} color={C.goldBright} /> : <View style={{ width: 6, height: 6, backgroundColor: b.tone, transform: [{ rotate: "45deg" }] }} />}
          <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontFamily: F.display, fontSize: 12, lineHeight: 17, letterSpacing: 0.2, ...GOLGE, color: b.id === sel || i === evNo ? C.goldBright : C.parchment }}>{buyuk(t(`beylik.${b.id}.ad`), lang)}</Text>
        </View>
      </Pressable>
    </Etiket>)}
    {yakin >= 0 && canli ? ADLAR[yakin].map((ad, i) => <Etiket key={ad} yer={yer} i={N + i} en={150}>
      <Pressable onPress={() => { hap("tap"); onYer(ad); }} accessibilityLabel={placeName(ad, lang)} style={{ alignItems: "center", paddingTop: 4, minWidth: 60 }}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontFamily: ONEM_BUYUK(ad) ? F.display : F.serif, fontSize: ONEM_BUYUK(ad) ? 12 : 12.5, lineHeight: 16, ...GOLGE, color: ad === durum.ev ? C.goldBright : C.parchment, backgroundColor: zemin, borderRadius: 8, overflow: "hidden", paddingHorizontal: 5 }}>{placeName(ad, lang)}</Text>
      </Pressable>
    </Etiket>) : null}
  </UcGorunum>;
}

function Etiket({ yer, i, en, children }: { yer: SharedValue<number[]>; i: number; en: number; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => { const v = yer.value, g = v[i * 3 + 2] ?? 0; return { opacity: g, transform: [{ translateX: g > 0.03 ? (v[i * 3] ?? 0) - en / 2 : -9999 }, { translateY: v[i * 3 + 1] ?? 0 }] }; });
  return <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 0, top: 0, width: en, alignItems: "center" }, st]}>{children}</Animated.View>;
}
function durgunYerler(en: number, boy: number): number[] { const h = en / DIYAR_ORAN, o: number[] = []; DURGUN_YER.forEach(([x, y], i) => o.push(x * en, (y - 0.5) * h + boy / 2 + KAY[i], 1)); return o; }
