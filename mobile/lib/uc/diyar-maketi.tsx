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
import { placeName, type Lang } from "../locale-data";
import { playEffect } from "../sound";
import { C, F } from "../theme";
import { MERKEZ, SEHIRLER, bolgeNo, diyarDurumu, mevsimNo } from "./diyar-durum";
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
/** Yana kayma: Demirhan adı güneyindeki şehri ve kaleleri örtmez. */
const KAYX = [-36, 0, 0, 0, 0] as const;
const N = BEYLIKS.length, YAKIN_N = Math.max(...BEYLIKS.map((b) => PLACES.filter((p) => p.region === b.id).length));
const ADLAR = BEYLIKS.map((b) => PLACES.filter((p) => p.region === b.id).sort((a, z) => ONEM[a.kind] - ONEM[z.kind]).map((p) => p.name));
/** Okunurluk koyu kutudan değil, yazının kendi gölgesinden gelir; arazi görünür kalır. */
const GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } } as const;
/** Yapıların yakın bakıştaki yarı eni (birim). */
const YARI: Record<string, number> = { "şehir": 0.40, "kale": 0.27, "köy": 0.25 };
/** Uzak şehir adları: beylik adlarına ve birbirine değmeyen yere (altına, üstüne, yanlarına) konur; yer yoksa gizlenir. */
function sehirKoy(ham: number[], en: number, boy: number, lang: Lang, yer: (i: number) => readonly [number, number, number], son: number[], G: number[], engel: readonly (readonly number[])[]) {
  const dolu: number[][] = [], sehir = SEHIRLER.map((_, i) => yer(i)); // dolu: [x, y, yarı en, yarı boy]
  for (let i = 0; i < N; i++) if (ham[i * 3 + 2] > 0.03) dolu.push([ham[i * 3], ham[i * 3 + 1] + 28, G[i], 11]);
  for (const e of engel) dolu.push([...e]);
  SEHIRLER.forEach((ad, i) => {
    const j = (N + YAKIN_N + i) * 3, [x, y, o] = sehir[i], g = 5 + placeName(ad, lang).length * 3.7; ham[j + 2] = 0; if (o < 0.04) return;
    const aday = [[0, 7], [0, -26], [g + 11, -8], [-g - 11, -8]], bas = son[i] ?? 0;
    for (const s of [bas, 0, 1, 2, 3]) { const X = x + aday[s][0], Y = y + aday[s][1]; if (X < g + 3 || X > en - g - 3 || Y < 2 || Y > boy - 26 || dolu.some(([p, q, r, d]) => Math.abs(p - X) < g + r && Math.abs(q - Y - 8) < 8 + d) || sehir.some(([p, q], k) => k !== i && Math.abs(p - X) < g + 5 && Math.abs(q - Y - 8) < 11)) continue; son[i] = s; dolu.push([X, Y + 8, g, 9]); ham[j] = X; ham[j + 1] = Y; ham[j + 2] = o; break; }
  });
}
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
  const G = BEYLIKS.map((b) => 14 + buyuk(t(`beylik.${b.id}.ad`), lang).length * 4.2); // beylik adının yarı eni
  // [x, y, görünürlük] × (beylik adları, yakındaki yerleşim adları, uzaktaki şehir adları)
  const yer = useSharedValue<number[]>(durgunYerler(en, boy, lang, G)); const ham = useRef(new Array<number>((N + YAKIN_N + SEHIRLER.length) * 3).fill(0)).current, ustte = useRef<number[]>([]).current, sehirde = useRef<number[]>([]).current;

  const git = (no: number) => { setYakin(no); const s = kol.sahne; if (!s) return; s.sec(no); s.git(no < 0 ? GENEL : beylikBakis(no)); kol.uyandir(); };
  useEffect(() => { if (son.ilk) { son.ilk = false; return; } if (son.sel !== sel) git(selNo); son.sel = sel; }, [sel]);

  const kare = (s: DiyarSahne) => {
    const u = s.bak().uzak, gec = Math.min(1, Math.max(0, (14.5 - u) / 3)), y0 = Math.max(0, gec * 2 - 1), uz = Math.max(0, 1 - gec * 2); const dolu: number[][] = [];
    // Kenara gelen beylik adı yarım kesilmeden söner.
    for (let i = 0; i < N; i++) { const [x, z, y] = YER[MERKEZ[i]], [a, b] = s.izdusum(x, y + 0.05, z); ham[i * 3] = a * en + KAYX[i]; ham[i * 3 + 1] = b * boy + KAY[i]; ham[i * 3 + 2] = s.canli(x, z) * uz * Math.min(1, Math.max(0, (Math.min(a, 1 - a) * en - 30) / 16)); }
    // Döndürürken yan yana gelen iki beylik adı birbirini yumuşakça iter.
    for (let i = 1; i < N; i++) for (let k = 0; k < i; k++) { const dx = Math.abs(ham[i * 3] - ham[k * 3]), dy = ham[i * 3 + 1] - ham[k * 3 + 1], pay = Math.min(1, Math.max(0, (122 - dx) / 14)) * Math.max(0, 27 - Math.abs(dy)); if (pay > 0) { const y = dy < 0 ? -1 : 1; ham[i * 3 + 1] += y * pay / 2; ham[k * 3 + 1] -= y * pay / 2; } }
    const ad = son.yakin >= 0 ? ADLAR[son.yakin] : null;
    // Ad yerleşimin altında durur; orası doluysa üstüne, sağına, soluna geçer. Başka yerin yapısını örtmez; sancağın üstüne çıkmaz; hiç yer yoksa köy adı yaklaşılana dek gizlenir. Son yeri önceliklidir (titremesin).
    const px = en / (u * 0.6233), yapi = ad && y0 >= 0.05 ? Object.keys(YER).map((k) => { const [x, z, y] = YER[k], [a, b] = s.izdusum(x, y, z), R = YARI[durum.turler[k] ?? "köy"] * px; return [a * en, b * boy, R, R * 0.7, k] as const; }) : [];
    for (let i = 0; i < YAKIN_N; i++) {
      const j = (N + i) * 3; ham[j + 2] = 0; if (!ad || i >= ad.length || !yapi.length) continue;
      const [x, y, R, B] = yapi.find((k) => k[4] === ad[i])!, g = 9 + placeName(ad[i], lang).length * 3.7, buyukYer = ONEM_BUYUK(ad[i]); const aday = [[0, B + 9], [0, -B - (buyukYer ? 22 : 15)], [R + g - 8, 0], [8 - R - g, 0]]; // yazının ortası; dokunma alanı 44 olduğundan kutu 24 yukarıdan başlar
      const sigar = ([dx, dy]: number[], siki: boolean) => { const X = x + dx, Y = y + dy; return !(ad![i] === durum.ev && dy < 0) && X > g && X < en - g && Y > 12 && Y < boy - 14 && !dolu.some(([p, q, r]) => Math.abs(p - X) < g + r && Math.abs(q - Y) < 20) && !(siki && yapi.some(([p, q, r, h, k]) => k !== ad[i] && Math.abs(p - X) < g + r * 0.8 && Math.abs(q - r * 0.3 - Y) < h * 0.8 + 8)); };
      const sira = [ustte[i] ?? 0, 0, 1, 2, 3]; let k = sira.find((n) => sigar(aday[n], true)); if (k === undefined && buyukYer) k = sira.find((n) => sigar(aday[n], false)); if (k === undefined) continue;
      ustte[i] = k; const X = x + aday[k][0], Y = y + aday[k][1]; dolu.push([X, Y, g]); ham[j] = X; ham[j + 1] = Y - 24; ham[j + 2] = y0;
    }
    sehirKoy(ham, en, boy, lang, (i) => { const [x, z, y] = YER[SEHIRLER[i]], [a, b] = s.izdusum(x, y, z); return [a * en, b * boy, s.canli(x, z) * uz]; }, sehirde, G, engeller((i) => { const [x, z, y] = YER[i < 0 ? durum.ev : MERKEZ[i]], [a, b] = s.izdusum(x, y, z); return [a * en, b * boy]; }, true));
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

    anahtar={`${durum.ay}|${durum.ev}|${durum.kervan?.adim ?? ""}|${durum.cephe.join()}`} kare={kare} dokun={dokun} tut={onTut} durum={(v) => { setCanli(v); if (!v) { setYakin(-1); yer.value = durgunYerler(en, boy, lang, G); } }}>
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
    {SEHIRLER.map((ad, i) => <Etiket key={ad} yer={yer} i={N + YAKIN_N + i} en={150} sessiz>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontFamily: F.serif, fontSize: 12, lineHeight: 16, ...GOLGE, color: ad === durum.ev ? C.goldBright : C.parchment, backgroundColor: zemin, borderRadius: 8, overflow: "hidden", paddingHorizontal: 5 }}>{placeName(ad, lang)}</Text>
    </Etiket>)}
  </UcGorunum>;
}

function Etiket({ yer, i, en, sessiz, children }: { yer: SharedValue<number[]>; i: number; en: number; sessiz?: boolean; children: React.ReactNode }) {
  const st = useAnimatedStyle(() => { const v = yer.value, g = v[i * 3 + 2] ?? 0; return { opacity: g, transform: [{ translateX: g > 0.03 ? (v[i * 3] ?? 0) - en / 2 : -9999 }, { translateY: v[i * 3 + 1] ?? 0 }] }; });
  return <Animated.View pointerEvents={sessiz ? "none" : "box-none"} style={[{ position: "absolute", left: 0, top: 0, width: en, alignItems: "center" }, st]}>{children}</Animated.View>;
}
function durgunYerler(en: number, boy: number, lang: Lang, G: number[]): number[] {
  const h = en / DIYAR_ORAN, o = new Array<number>((N + YAKIN_N + SEHIRLER.length) * 3).fill(0), P = (i: number) => [DURGUN_YER[i][0] * en, (DURGUN_YER[i][1] - 0.5) * h + boy / 2, 1] as const;
  for (let i = 0; i < N; i++) { const [x, y] = P(i); o[i * 3] = x + KAYX[i]; o[i * 3 + 1] = y + KAY[i]; o[i * 3 + 2] = 1; } sehirKoy(o, en, boy, lang, (i) => P(N + i), [], G, engeller((i) => P(i), false)); return o;
}
/** Şehir adının örtmeyeceği yerler: beylik merkezlerinin yapıları ve oyuncunun sancağı. */
function engeller(yer: (i: number) => readonly number[], sancak: boolean): number[][] { const o = MERKEZ.filter((m) => !SEHIRLER.includes(m)).map((m) => { const [x, y] = yer(MERKEZ.indexOf(m)); return [x, y, 6, 4]; }); if (sancak) { const [x, y] = yer(-1); o.push([x + 9, y - 10, 17, 15]); } return o; }
