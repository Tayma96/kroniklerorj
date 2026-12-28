// Canlı meydan sayfası: iki ordu aralıksız dövüşür; oyuncu rütbesi kadarını sürükleyerek yönetir. Dur düğmesi her an açık, zaman baskısı yok.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { router, useIsFocused } from "expo-router";
import { meydanBitir, meydanKaydet, meydanSuren, playerArmyWar, type GameState } from "../lib/game";
import { EN_COK_EMIR, meydanYurut, type MeydanSon } from "../lib/meydan";
import { boruCal, emirVer, kaciyor, NITELIK, sagMi, YARI_BOY, YARI_EN, type Birlik, type EmirTur, type Komut, type Sim, type Tur } from "../lib/meydan-sim";
import { EGIK, ekranda, toprakta, YER_NO, yukseklik, type Mevsim } from "../lib/meydan-figur";
import { MeydanTuvali, useMuharebe, type Kamera } from "../lib/meydan-tuval";
import { useGame } from "../lib/store";
import { currentCalendar } from "../lib/calendar";
import { GameButton } from "../lib/ui";
import { useEkranOkuyucu } from "../lib/sayfa/ana/tek-sahne";
import { useSadeMod } from "../lib/use-sade-mod";
import { applyParams, useI18n } from "../lib/i18n";
import { GameIcon } from "../lib/icons";
import { hap } from "../lib/haptics";
import { playClash, playDefeat, playHooves, playTap, playThud, playVictory, playWarDrum } from "../lib/sound";
import { insanSesi, type InsanAn } from "../lib/ses-insan";
import { C, F, T } from "../lib/theme";

const YOL: Record<string, string> = {
  mizrak: "M12 1l3 5-2 4v13h-2V10L9 6zM6 11h4v2H8v3c0 2 2 3 4 4 2-1 4-2 4-4v-3h-2v-2h4v5c0 3-3 5-6 7-3-2-6-4-6-7z",
  azap: "M20 2c2 8-3 15-11 18l2 2-1.500 1.500-3-3L3 24l-2-2 3.500-3.500-3-3L3 14l2 2C13 14 18 9 18 2z",
  sancak: "M12 1l2 6 6-2-3 6 6 2-6 2 3 6-6-2-2 6-2-6-6 2 3-6-6-2 6-2-3-6 6 2z",
  tut: "M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM12 4L6 6v5c0 4 3 7 6 9z",
  hucum: "M2 11h12V5l8 7-8 7v-6H2z",
  atis: "M3 21L19 5l-5-1 7-3 2 1-3 7-1-5L5 22zM3 16l5 5-4 2-3-3z",
  cekil: "M10 5L2 12l8 7v-5h4c4 0 6 2 6 6 4-7 0-12-6-12h-4z",
  tasi: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  dur: "M6 4h4v16H6zM14 4h4v16h-4z", oynat: "M6 3l15 9-15 9z", don: "M5 2h2v20H5zM8 3h12l-4 5 4 5H8z", hiz: "M2 4l9 8-9 8zM12 4l10 8-10 8z", birak: "M7 6c0-6 10-6 10 0v2c0 6-10 6-10 0zM2 22c0-6 4-9 10-9s10 3 10 9z", bey: "M4 20h16v2H4zM5 18l-3-12 6 4 4-8 4 8 6-4-3 12z",
};
const OYUN_IKON: Record<string, string> = { okcu: "bow", agiratli: "horse-head" };
const Im = ({ ad, boy = 20, renk = C.parchment }: { ad: string; boy?: number; renk?: string }) => OYUN_IKON[ad] ? <GameIcon name={OYUN_IKON[ad]} size={boy} color={renk} /> : ad === "atliokcu" ? <View style={{ width: boy, height: boy }}><View style={{ position: "absolute", left: 0, bottom: 0 }}><GameIcon name="horse-head" size={boy * 0.72} color={renk} /></View><View style={{ position: "absolute", right: 0, top: 0 }}><GameIcon name="bow" size={boy * 0.52} color={renk} /></View></View> : <Svg width={boy} height={boy} viewBox="0 0 24 24"><Path d={YOL[ad]} fill={renk} /></Svg>;
const EMIRLER: { e: EmirTur; ad: string }[] = [{ e: "tut", ad: "tut" }, { e: "saldir", ad: "hucum" }, { e: "atis", ad: "atis" }, { e: "cekil", ad: "cekil" }], HAMLE = ["tut", "hucum", "tasi"];
/** İlk meydanın ipuçları yalnız bir kez, sırayla ve kısa görünür. */
let ipucuGoruldu = false;

export default function MeydanSayfasi() {
  const { state, apply, loading } = useGame(), sade = useSadeMod(), okuyucu = useEkranOkuyucu(), [olcu, setOlcu] = useState({ en: 0, boy: 0 });
  // Gün bir kez açılır; sayfa sürerken kayıt değişse de ekrandaki muharebe aynı kalır.
  const acilis = useRef<{ sim: Sim; gunluk: Komut[] } | null>(null), w = state ? meydanSuren(state) : null;
  if (!acilis.current && w) acilis.current = { sim: meydanYurut(w.meydan!), gunluk: w.meydan!.gunluk.map(k => ({ ...k })) };
  useEffect(() => { if (!loading && !acilis.current) cik(); }, [loading]);
  const olc = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - olcu.en) > 1 || Math.abs(height - olcu.boy) > 1) setOlcu({ en: width, boy: height }); };
  const m = state ? currentCalendar(state.turn).season : "Yaz", a = acilis.current;
  return <View onLayout={olc} style={{ flex: 1, backgroundColor: C.bg }}>{a && state && olcu.en > 0 && <Meydan sim={a.sim} ilk={a.gunluk} state={state} apply={apply} en={olcu.en} boy={olcu.boy} sade={sade} liste={sade || okuyucu} mevsim={m === "Kış" ? "kis" : m === "İlkbahar" ? "bahar" : "yaz"} />}</View>;
}
const cik = () => { if (router.canGoBack()) router.back(); else router.replace("/oyun/savas"); };

/** Parmağın altında kalan emir: uca yaklaşınca harita kayar, uzağa da emir verilir. */
type El = { px: number; py: number; tur: "emir" | "kay" | "cimdik" | "bos"; x: number; y: number; oynadi: boolean; b: number; kx: number; ky: number; kz: number; ara: number };
function Meydan({ sim, ilk, state, apply, en, boy, sade, liste, mevsim }: { sim: Sim; ilk: Komut[]; state: GameState; apply: (f: (s: GameState) => GameState) => void; en: number; boy: number; sade: boolean; liste: boolean; mevsim: Mevsim }) {
  const { t, rtl } = useI18n(), tp = (k: string, p: string[]) => applyParams(t(k), p), pay = useSafeAreaInsets(), rol = sim.k.oyuncu, tek = rol === "birlik" || rol === "manga";
  const onde = useIsFocused(); // üstüne başka ekran açılınca sayaçlar durur
  const komuta = useMemo(() => sim.b.filter(b => b.oyuncu).map(b => b.i), [sim]), yan = useMemo(() => sim.b.map(b => b.yan === 1 ? 1 : b.i === sim.ben ? 2 : 0), [sim]), yn = YER_NO[sim.k.yer];
  const [evre, setEvre] = useState<"hazir" | "cenk" | "son">(sim.t ? "cenk" : "hazir"), [duruyor, setDuruyor] = useState(sim.t > 0), [emin, setEmin] = useState(false), [bitiyor, setBitiyor] = useState(false), [hiz, setHiz] = useState(1), [secili, setSecili] = useState<number[]>(rol === "birlik" ? komuta : []), [, tikla] = useState(0), [ipucu, setIpucu] = useState(ipucuGoruldu || rol === "yok" ? 3 : 0);
  const gunluk = useRef<Komut[]>(ilk), izle = useRef(true), dokunT = useRef(0), ipBas = useRef(0), el = useRef<El | null>(null), odak = pay.top + 64 + (boy - pay.top - pay.bottom - 64 - 150) * 0.6;
  const ben = Math.max(0, sim.ben), x = useSharedValue(sim.b[ben].x * 0.5), y = useSharedValue(8), z = useSharedValue(en / 96), kamera = useMemo<Kamera>(() => ({ x, y, z }), [x, y, z]), sonKam = useRef("");
  const kam = useRef({ x: sim.b[ben].x * 0.5, y: 8, z: en / 96 }); // JS'teki hedef; dokunma hesabı buna bakar
  const git = useCallback((hx: number, hy: number, hz: number, ms: number) => {
    hz = Math.max(en / 104, Math.min(26, hz)); hx = Math.max(-26, Math.min(26, hx)); hy = Math.max(-34, Math.min(30, hy)); kam.current = { x: hx, y: hy, z: hz }; const o = { duration: ms, easing: Easing.inOut(Easing.quad) };
    if (ms) { x.value = withTiming(hx, o); y.value = withTiming(hy, o); z.value = withTiming(hz, o); } else { x.value = hx; y.value = hy; z.value = hz; }
  }, [en, x, y, z]);
  /** Kamera yönetilen birliği ve önündeki düşmanı ekranın boş alanına oturtur; oyuncu haritayı kaydırınca bırakır. */
  const cerceve = useCallback((s: Sim, ms = 1500, hepsi = false) => {
    const biz = s.b.filter(b => b.yan === 0 && sagMi(b)), on = s.b.filter(b => b.yan === 1 && sagMi(b) && b.gorunur), kendi = tek ? biz.filter(b => b.i === s.ben) : rol === "kol" ? biz.filter(b => komuta.includes(b.i)) : biz.filter(b => b.temas > 0 || b.rolu === "hat"); let l: Birlik[] = kendi.length ? [...kendi] : biz.filter(b => b.temas > 0);
    if (!l.length) l = biz.length ? biz : on; if (hepsi) l = [...biz, ...on]; if (!l.length) return; const ox = l.reduce((a, b) => a + b.x, 0) / l.length, oy = l.reduce((a, b) => a + b.y, 0) / l.length, u = (b: Birlik) => Math.hypot(b.x - ox, b.y - oy), bak = [...on].sort((a, b) => u(a) - u(b));
    if (!hepsi) l = [...l, ...bak.slice(0, rol === "manga" ? 1 : tek ? 2 : 4).filter(b => u(b) < 34), ...(tek ? [...biz].sort((a, b) => u(a) - u(b)).slice(0, rol === "manga" ? 0 : 2) : [])];
    // Birliklerin sancağı ve kenar payıyla ekrandaki kutusu, düğmelerle üst çubuk arasındaki alanın ortasına gelene dek yaklaşılır
    const p: [number, number, number][] = l.flatMap(b => { const g = NITELIK[b.tur].en + 2.2; return [[b.x - g, b.y - 2.4, 0], [b.x + g, b.y - 2.4, 0], [b.x, b.y + 1, 4.4]] as [number, number, number][]; });
    // Büyük orduda göz çarpışmadadır: ağırlık merkezi ekranın ortasına oturur, savaş kızıştıkça kamera az biraz sokulur
    const cenk = hepsi || tek || rol === "kol" ? [] : [...biz, ...on].filter(b => b.temas > 0), odakta = cenk.length > 1, sicak = odakta ? Math.min(1, cenk.length / 8) : 0, er = cenk.reduce((a, b) => a + b.er, 0) || 1, mx = cenk.reduce((a, b) => a + b.x * b.er, 0) / er, my = cenk.reduce((a, b) => a + b.y * b.er, 0) / er;
    if (hepsi && !on.length) p.push([0, 26, 0]);
    if (!hepsi && !bak.some(b => u(b) < 34)) p.push([ox, oy + 17, 0]); // düşman henüz görünmüyor: önünü göster
    const ust = pay.top + 112, alt = boy - pay.bottom - (hepsi ? 330 : tek ? 138 : 176); let k = { x: ox, y: oy, z: 9 };
    for (let i = 0; i < 9; i++) {
      const e = p.map(([x, y, h]) => ekranda(x, y, yukseklik(yn, x, y) + h, k.x, k.y, k.z, en, odak)), xs = e.map(q => q[0]), ys = e.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const z = Math.max(en / (hepsi ? 104 : 88), Math.min(rol === "manga" ? 24 : tek ? 17 : 14.5, k.z * Math.min((en - 20) / (x1 - x0), (alt - ust) / (y1 - y0)))); const o = odakta ? ekranda(mx, my, yukseklik(yn, mx, my), k.x, k.y, k.z, en, odak) : [(x0 + x1) / 2, (y0 + y1) / 2]; k = { x: k.x + (o[0] - en / 2) / k.z, y: k.y - (o[1] - (hepsi ? (ust + alt) / 2 : ust + (alt - ust) * (odakta ? 0.62 : 0.68))) / k.z / EGIK, z: k.z + (Math.max(z, odakta ? (en / 60) * (1 + 0.22 * sicak) : 0) - k.z) * 0.8 };
    }
    const an = [k.x, k.y, k.z * 2].map(v => Math.round(v / 1.2)).join(); if (an === sonKam.current && ms) return; sonKam.current = an; git(k.x, k.y, k.z, ms);
  }, [en, boy, odak, tek, rol, komuta, git, yn, pay.top, pay.bottom]);
  // ── Kayıt ── emirden az sonra, durunca, arka plana geçince ve arada bir; biten gün bir kez yazılır
  const yazildi = useRef(!!sim.son), bekle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kaydet = useCallback(() => { if (bekle.current) { clearTimeout(bekle.current); bekle.current = null; } if (!sim.son) { const t = sim.t, g = gunluk.current.slice(); apply(s => meydanKaydet(s, g, t)); } }, [sim, apply]);
  const birazdan = () => { if (!bekle.current) bekle.current = setTimeout(kaydet, 1500); };
  useEffect(() => {
    const a = AppState.addEventListener("change", st => { if (st !== "active") { setDuruyor(true); kaydet(); } });
    const g = BackHandler.addEventListener("hardwareBackPress", () => { if (sim.son) cik(); else setDuruyor(d => { if (d) setTimeout(cik, 0); return true; }); return true; });
    return () => { a.remove(); g.remove(); kaydet(); };
  }, [kaydet, sim]);
  // Kalabalığın sesi davulun ardından gelir; ekrandan çıkılırsa gelmez
  const nidalar = useRef<ReturnType<typeof setTimeout>[]>([]); useEffect(() => () => nidalar.current.forEach(clearTimeout), []);
  const nida = useCallback((an: InsanAn, ms: number, pay = 1) => { nidalar.current.push(setTimeout(() => insanSesi(an, null, { pay }), ms)); }, []);
  const bitir = useCallback(() => {
    if (!sim.son || yazildi.current) return; yazildi.current = true; const g = gunluk.current; apply(s => meydanBitir(s, sim, g)); setSecili([]); setDuruyor(false); setBitiyor(false);
    if (sim.son.galip === "biz") { playVictory(); hap("success"); nida("halk", 700, 0.9); } else playDefeat();
    izle.current = false; cerceve(sim, 3000, true); setTimeout(() => setEvre("son"), sade ? 0 : 2800);
  }, [sim, apply, cerceve, sade, nida]);
  const ipucuNo = useRef(0), ses = useRef({ ok: -99, carp: -99, at: -99 });
  useEffect(() => { if (evre === "hazir") cerceve(sim, 0, true); else if (sim.t && !sim.son) cerceve(sim, 0); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const birazdanRef = useRef(birazdan); birazdanRef.current = birazdan;
  const adim = useCallback((s: Sim) => {
    if (!izle.current && !tek && !s.son && !el.current && s.t - dokunT.current > 80) { izle.current = true; sonKam.current = ""; } // harita kaymış unutulmasın: sekiz saniye dokunulmayınca kamera savaşa döner
    if (izle.current && (s.t === 1 || s.t % 14 === 0)) cerceve(s, s.t === 1 ? 2600 : 1700);
    for (const o of s.olay) {
      if (o.k === "carp" && o.g > 0.5 && s.t - ses.current.carp > 12) { ses.current.carp = s.t; playThud(); playClash(); if (o.b === s.ben || o.h === s.ben) hap("heavy"); }
      else if (o.k === "boru" && o.yan === 0 && s.t > 15) { playWarDrum(); nida("hucum", 700); } else if (o.k === "kac") { insanSesi("bozgun", null, { pay: 0.7 }); if (s.b[o.b].oyuncu) hap("warning"); }
    }
    if (s.t - ipBas.current > 90 && ipucuNo.current > 0) setIpucu(3); // okunan ipucu kendiliğinden çekilir
    if (s.t % 40 === 0 && s.b.some(b => NITELIK[b.tur].at && b.hal === "kos")) playHooves();
    if (s.t % 120 === 0) birazdanRef.current();
    if (s.son) bitir();
    if (s.t % 5 === 0 || s.son) tikla(n => n + 1);
  }, [cerceve, bitir, tek, nida]);
  const { akis, sahne, tazele, atla } = useMuharebe(sim, { hiz, duruyor: duruyor || sade || bitiyor || evre === "hazir", sade, mevsim, ben: rol === "manga" ? -1 : sim.ben, adim });
  useEffect(() => { akis.secili.value = rol === "manga" ? [sim.ben] : secili; }, [secili, akis, rol, sim]);
  useEffect(() => { ipBas.current = sim.t; ipucuNo.current = ipucu === 3 ? 0 : ipucu; if (ipucu === 3) ipucuGoruldu = true; }, [ipucu, sim]);

  // "Subaylara bırak": gün hızlanarak akşama varır; hesap aynı, ödül aynı
  useEffect(() => { if (!bitiyor || !onde) return; const iv = setInterval(() => { atla(sade ? 400 : 24); if (sim.son) clearInterval(iv); }, 33); return () => clearInterval(iv); }, [bitiyor, onde, atla, sim, sade]);
  const ver = (k: Omit<Komut, "t">) => { if (!k.b.length && k.e !== "manga" || sim.son || bitiyor || gunluk.current.length >= EN_COK_EMIR) return; const km: Komut = { t: sim.t, ...k }; gunluk.current.push(km); emirVer(sim, km); birazdan(); tazele(); playTap(); hap("selection"); tikla(n => n + 1); if (k.e !== "serbest" && ipucu === 0) setIpucu(1); };
  const canli = (l: number[]) => l.filter(i => sagMi(sim.b[i]));
  const yerE = (b: Birlik) => ekranda(b.x, b.y, yukseklik(yn, b.x, b.y), kam.current.x, kam.current.y, kam.current.z, en, odak);
  /** Parmağın altındaki birlik: gövdesi ya da sancağı. */
  const bul = (px: number, py: number, f: (b: Birlik) => boolean) => { let en_: Birlik | null = null, m = 1e9; for (const b of sim.b) if (f(b)) { const e = yerE(b), dx = Math.abs(px - e[0]) / Math.max(30, NITELIK[b.tur].en * e[2] * 0.9), dy = Math.abs(py - (e[1] - 16)) / Math.max(38, 3 * e[2]), d = dx * dx + dy * dy; if (d < 1 && d < m) { m = d; en_ = b; } } return en_; };
  const emirUcu = (px: number, py: number) => { const h = bul(px, py, b => b.yan === 1 && sagMi(b) && b.gorunur); if (h) return { h: h.i, x: h.x, y: h.y }; const [gx, gy] = toprakta(px, py, kam.current.x, kam.current.y, kam.current.z, en, odak); return { h: -1, x: Math.max(-YARI_EN + 3, Math.min(YARI_EN - 3, gx)), y: Math.max(-YARI_BOY + 3, Math.min(YARI_BOY - 3, gy)) }; };
  const nokta = (e: GestureResponderEvent) => { const l = e.nativeEvent.touches || []; return l.length ? l.map(p => [p.pageX, p.pageY]) : [[e.nativeEvent.pageX, e.nativeEvent.pageY]]; };
  const dokun = (e: GestureResponderEvent) => {
    const p = nokta(e), k = kam.current; if (p.length > 1) { el.current = { px: 0, py: 0, tur: "cimdik", x: (p[0][0] + p[1][0]) / 2, y: (p[0][1] + p[1][1]) / 2, oynadi: true, b: -1, kx: k.x, ky: k.y, kz: k.z, ara: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1 }; akis.taslak.value = [0, 0, 0, 0]; izle.current = false; return; }
    const b = komuta.length ? bul(p[0][0], p[0][1], q => q.oyuncu && sagMi(q)) : null; el.current = { px: p[0][0], py: p[0][1], tur: b ? "emir" : "kay", x: p[0][0], y: p[0][1], oynadi: false, b: b ? b.i : -1, kx: k.x, ky: k.y, kz: k.z, ara: 0 };
  };
  const taslakYaz = (q: El) => { const u = emirUcu(q.px, q.py); akis.taslak.value = [1, u.x, u.y, u.h >= 0 ? 1 : 0]; };
  const kenar = useRef(taslakYaz); kenar.current = taslakYaz;
  useEffect(() => {
    if (!onde) return; const iv = setInterval(() => {
      const q = el.current; if (!q || q.tur !== "emir" || !q.oynadi) return; const ust = pay.top + 118, sx = q.px < 34 ? -1 : q.px > en - 34 ? 1 : 0, sy = q.py < ust ? 1 : q.py > boy - pay.bottom - 90 ? -1 : 0; if (!sx && !sy) return;
      const k = kam.current; izle.current = false; git(k.x + sx * 0.45, k.y + sy * 0.45, k.z, 0); kenar.current(q);
    }, 33); return () => clearInterval(iv);
  }, [en, boy, pay.top, pay.bottom, git, onde]);
  const oynat = (e: GestureResponderEvent) => {
    const p = nokta(e), q = el.current; if (!q) return; if (p.length > 1 && q.tur !== "cimdik") { dokun(e); return; }
    if (q.tur === "cimdik") { if (p.length < 2) return; const ort = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], kz = q.kz * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / q.ara; git(q.kx - (ort[0] - q.x) / kz, q.ky + (ort[1] - q.y) / kz / EGIK, kz, 0); return; }
    const dx = p[0][0] - q.x, dy = p[0][1] - q.y; if (!q.oynadi && dx * dx + dy * dy < 100) return;
    if (!q.oynadi) { q.oynadi = true; if (q.tur === "emir" && !secili.includes(q.b)) { setSecili([q.b]); akis.secili.value = [q.b]; } }
    if (q.tur === "kay") { izle.current = false; git(q.kx - dx / q.kz, q.ky + dy / q.kz / EGIK, q.kz, 0); return; }
    q.px = p[0][0]; q.py = p[0][1]; taslakYaz(q);
  };
  const birak = (e: GestureResponderEvent) => {
    const q = el.current; el.current = null; dokunT.current = sim.t; akis.taslak.value = [0, 0, 0, 0]; if (!q || q.tur === "cimdik") return; const [px, py] = [e.nativeEvent.pageX, e.nativeEvent.pageY];
    if (q.tur === "emir" && q.oynadi) {
      const l = canli(secili.includes(q.b) ? secili : [q.b]), u = emirUcu(px, py); if (u.h >= 0) return ver({ b: l, e: "saldir", h: u.h });
      const ox = l.reduce((a, i) => a + sim.b[i].x, 0) / l.length, oy = l.reduce((a, i) => a + sim.b[i].y, 0) / l.length; for (const i of l) ver({ b: [i], e: "git", x: Math.round((u.x + sim.b[i].x - ox) * 10) / 10, y: Math.round((u.y + sim.b[i].y - oy) * 10) / 10 }); return;
    }
    if (q.oynadi) return;
    if (q.tur === "emir") { playTap(); setSecili(s => s.length === 1 && s[0] === q.b && !tek ? [] : [q.b]); return; }
    const h = bul(px, py, b => b.yan === 1 && sagMi(b) && b.gorunur); if (h && secili.length) ver({ b: canli(secili), e: "saldir", h: h.i }); else if (!tek && secili.length) setSecili([]);
  };
  const sag = canli(secili), okcu = sag.some(i => NITELIK[sim.b[i].tur].menzil > 0 && sim.b[i].ok > 0), kuv = [0, 1].map(q => sim.b.filter(b => b.yan === q && sagMi(b)).reduce((a, b) => a + b.er * sim.olcek[q], 0)), top = kuv[0] + kuv[1] || 1;
  const mesafe = (b: Birlik) => { const e = sim.b[sag[0]]; return e ? Math.hypot(b.x - e.x, b.y - e.y) : 0; }; // düğme listesi her türün en yakınını verir
  const bey = sim.bey[sim.bey.length - 1], mg = sim.manga;
  const dagildi = sim.ben >= 0 && kaciyor(sim.b[ben]) && !sim.son;
  const beyYazi = dagildi ? t("cm.dagildi") : !bey || bey.durum && sim.t - bey.t0 > 35 ? "" : bey.durum ? t(bey.durum === 1 ? "cm.bey.oldu" : "cm.bey.olmadi") : bey.tur === "kanat" ? t(sim.b[ben].sx < 0 ? "cm.bey.sol" : "cm.bey.sag") : tp("cm.bey.vur", [t("cm.t." + sim.b[bey.h].tur)]);
  const ust = rol === "manga" ? mg && mg.yara >= 60 ? t("cm.sedye") : mg && mg.cagri >= 0 ? tp("cm.boru", [t("cm.m." + mg.cagri)]) : t("cm.bekle") : beyYazi;
  const ip = sim.son || liste && rol !== "manga" ? "" : ipucu === 0 ? t(rol === "manga" ? "cm.ip.manga" : rol === "birlik" ? "cm.ip.birlik" : "cm.ip.sec") : ipucu === 1 ? t("cm.ip.dur") : ipucu === 2 && !tek && !dagildi ? t("cm.ip.kethuda") : "";
  const kollar = (Object.keys(NITELIK) as Tur[]).map(q => komuta.filter(i => sim.b[i].tur === q)).filter(l => l.length); // her tür bir kol: tek dokunuşla hepsi seçilir
  const durT = () => { playTap(); setEmin(false); if (sade) { atla(100); tikla(n => n + 1); return; } setDuruyor(d => { if (!d) kaydet(); return !d; }); if (ipucu === 1) setIpucu(2); };
  const basla = () => { playWarDrum(); nida("hucum", 1500); hap("heavy"); setEvre("cenk"); if (sade) atla(100); };
  const birakT = () => { playTap(); setEmin(false); setEvre("cenk"); const b = canli(komuta); if (b.length) ver({ b, e: "serbest" }); setSecili([]); setDuruyor(false); setBitiyor(true); };
  const boruT = () => { if (!emin) { playTap(); setEmin(true); return; } playWarDrum(); boruCal(sim); tazele(); bitir(); };
  const menu = duruyor && evre === "cenk" && !bitiyor && !sim.son, sahnede = evre === "cenk" && !sim.son && !bitiyor, on = sim.b.filter(b => b.yan === 1 && b.gorunur && sagMi(b));
  return <View style={StyleSheet.absoluteFill}>
    <MeydanTuvali sahne={sahne} akis={akis} kamera={kamera} yan={yan} komuta={komuta} en={en} boy={boy} odak={odak} bitti={!!sim.son} />
    {!!sim.son && evre === "cenk" && <Pressable style={StyleSheet.absoluteFill} onPress={() => setEvre("son")} accessible={false} />}
    <View style={StyleSheet.absoluteFill} pointerEvents={sahnede ? "auto" : "none"} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={dokun} onResponderMove={oynat} onResponderRelease={birak} onResponderTerminate={() => { el.current = null; akis.taslak.value = [0, 0, 0, 0]; }} importantForAccessibility="no" />
    {/* Üst: rütbe ve yetki, iki ordunun gücü, dur/hız */}
    <View pointerEvents="box-none" style={{ position: "absolute", top: pay.top + 8, left: 10, right: 10 }}>
      <View pointerEvents="box-none" style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 8 }}>
        <View style={[S.kutu, { flex: 1, paddingHorizontal: 10, paddingVertical: 6, minHeight: 44, justifyContent: "center" }]}>
          <Text numberOfLines={1} style={{ color: C.goldBright, fontFamily: F.display, fontSize: 13, textAlign: rtl ? "right" : "left" }}>{tp("cm.rol." + rol, [String(komuta.length)])}</Text>
          <View style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", marginTop: 5, backgroundColor: C.bg }} accessible accessibilityLabel={tp("cm.guc", [String(Math.round(kuv[0])), String(Math.round(kuv[1]))])}><View style={{ width: `${100 * kuv[0] / top}%`, backgroundColor: "#4FA9BC" }} /><View style={{ width: 2, backgroundColor: C.parchment }} /><View style={{ flex: 1, backgroundColor: "#C2452C" }} /></View>
        </View>
        {sahnede && !sade && <Dugme ad="hiz" etiket={tp("cm.hiz", [String(hiz)])} yazi={hiz + "×"} bas={() => { playTap(); setHiz(h => h === 1 ? 2 : 1); }} acik={hiz === 2} />}
        {sahnede && <Dugme ad={sade || duruyor ? "oynat" : "dur"} etiket={t(sade ? "cm.on" : duruyor ? "cm.surdur" : "cm.dur")} bas={durT} acik={duruyor} />}
      </View>
      {sahnede && !!ust && <View style={[S.kutu, S.bey, { alignSelf: "center" }, bey?.durum === 1 && { borderColor: C.sage }]} accessibilityLiveRegion="polite"><Im ad={rol === "manga" ? "sancak" : "bey"} boy={14} renk={C.goldBright} /><Text style={{ color: C.parchment, fontFamily: F.serif, fontSize: T.body, flexShrink: 1 }}>{ust}</Text></View>}
      {menu && <View style={[S.kutu, { alignSelf: "stretch", alignItems: "center", gap: 10, marginTop: 8, paddingVertical: 11, paddingHorizontal: 8, backgroundColor: "rgba(20,13,7,0.92)" }]}>
        <Text style={S.durdu}>{t(komuta.length ? "cm.durdu" : "cm.durduEr")}</Text>
        <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", justifyContent: "center", gap: 7 }}>
          <Hap yazi={t("cm.menu.bitir")} bas={birakT} />
          {rol === "ordu" && <Hap yazi={t(emin ? "cm.menu.emin" : "cm.menu.boru")} bas={boruT} kizil />}
          <Hap yazi={t("cm.menu.cik")} bas={() => { playTap(); cik(); }} />
        </View>
      </View>}
    </View>
    {/* Alt: ipucu, birlik şeridi, en çok dört emir */}
    <View pointerEvents="box-none" style={{ position: "absolute", left: 10, right: 10, bottom: pay.bottom + 10, gap: 8 }}>
      {sahnede && !izle.current && <Pressable onPress={() => { playTap(); izle.current = true; sonKam.current = ""; cerceve(sim, 700); tikla(n => n + 1); }} accessibilityRole="button" accessibilityLabel={t("cm.don")} style={[S.kutu, { alignSelf: rtl ? "flex-start" : "flex-end", width: 48, height: 48, alignItems: "center", justifyContent: "center" }]}><Im ad="don" boy={22} renk={C.goldBright} /></Pressable>}
      {sahnede && !!ip && <Text style={S.ipucu}>{ip}</Text>}
      {sahnede && liste && sag.length > 0 && <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>{[...on].sort((x, y) => mesafe(x) - mesafe(y)).filter((b, i, l) => l.findIndex(q => q.tur === b.tur) === i).map(b => <Hap key={b.i} yazi={tp("cm.hedef", [t("cm.t." + b.tur)])} bas={() => ver({ b: sag, e: "saldir", h: b.i })} />)}</View>}
      {sahnede && !tek && komuta.length > 0 && <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 5, justifyContent: "center" }}>{kollar.map(l => { const dir = canli(l), tur = sim.b[l[0]].tur, se = dir.length > 0 && dir.every(i => secili.includes(i)), kac = !dir.length, er = l.reduce((a, i) => a + (kaciyor(sim.b[i]) ? 0 : sim.b[i].er), 0), moral = Math.min(100, ...dir.map(i => sim.b[i].moral)); return <Pressable key={tur} disabled={kac} onPress={() => { playTap(); setSecili(s => se ? s.filter(q => !l.includes(q)) : [...new Set([...s, ...dir])]); }} accessibilityRole="button" accessibilityState={{ selected: se, disabled: kac }} accessibilityLabel={tp("cm.kart", [t("cm.t." + tur), String(Math.round(er * sim.olcek[0])), String(Math.round(moral))])} style={[S.kart, se && { borderColor: C.goldBright, backgroundColor: "rgba(92,66,22,0.94)" }, kac && { opacity: 0.4 }]}>
        <View style={{ flexDirection: "row", gap: 2 }}>{l.map(i => <Im key={i} ad={tur} boy={l.length > 1 ? 17 : 20} renk={kaciyor(sim.b[i]) ? C.border : se ? C.goldBright : C.parchment} />)}</View><View style={S.can}><View style={{ width: `${100 * er / l.reduce((a, i) => a + sim.b[i].er0, 0)}%`, height: 3, backgroundColor: moral < 26 ? C.blood : "#4FA9BC" }} /></View>{dir.some(i => !sim.b[i].subay) && <View style={S.benim} />}</Pressable>; })}</View>}
      {sahnede && rol === "manga" && <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8 }}>{HAMLE.map((ad, i) => <Emir key={ad} ad={ad} yazi={t("cm.m." + i)} acik={mg?.cagri === i} kapali={!mg || mg.yara >= 60 || sim.t - mg.son < 30 || !sagMi(sim.b[mg.b])} bas={() => ver({ b: [], e: "manga", h: i })} />)}</View>}
      {sahnede && (rol === "birlik" || !tek && sag.length > 0) && <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 7 }}>{EMIRLER.filter(q => q.e !== "atis" || okcu).map(q => <Emir key={q.e} ad={q.ad} yazi={t("cm.e." + q.ad)} kapali={!sag.length} acik={sag.length > 0 && sag.every(i => !sim.b[i].subay && sim.b[i].emir === q.e)} bas={() => ver({ b: sag, e: q.e })} />)}</View>}
      {evre === "hazir" && <View style={S.pano}>
        <Text accessibilityRole="header" style={S.baslik}>{t("md.title")}</Text>
        <Text style={S.satir}>{t(rol === "yok" ? "cm.rol.yok" : "cm.hazir." + rol)}</Text>
        <Text style={[S.satir, { color: C.parchmentMuted, fontSize: 15 }]}>{t("cm.arazi." + sim.k.yer)}</Text>
        <GameButton icon="crossed-swords" rtl={rtl} onPress={basla}><Text style={S.dugme}>{t("cm.basla")}</Text></GameButton>
        <Pressable onPress={birakT} accessibilityRole="button" accessibilityLabel={`${t("cm.birak")}. ${t("cm.birak.a")}`} style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}><Text style={[S.emirYazi, { fontSize: 15 }]}>{t("cm.birak")}</Text><Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>{t("cm.birak.a")}</Text></Pressable>
      </View>}
      {evre === "son" && sim.son && <Akibet sim={sim} kayit={playerArmyWar(state)?.meydan?.son} rol={rol} t={t} rtl={rtl} />}
    </View>
  </View>;
}
/** Günün sonu: üç sayı, bir cümle, en iyi birlik. Meydan arkada olduğu gibi durur. */
function Akibet({ sim, kayit, rol, t, rtl }: { sim: Sim; kayit?: MeydanSon; rol: string; t: (k: string) => string; rtl: boolean }) {
  const son = sim.son!, g = son.galip, m = kayit?.manga, bey = kayit?.bey, biz = sim.b.filter(b => b.yan === 0), dus = kayit?.dusen || [0, 0], emirli = !!bey && (rol === "birlik" || rol === "kol");
  const cumle = son.sebep === "boru" ? t("cm.s.boru") : m && m[2] ? applyParams(t("cm.s.tasi"), [m[2]]) : emirli && bey![0] === bey![1] ? t("cm.s.uydu") : emirli && kayit?.inisiyatif ? t("cm.s.iyi") : emirli && kayit?.kirik ? t("cm.s.azar") : t("md.son." + g + ".a");
  const uc: [string, string][] = [[String(dus[0]), "cm.n.biz"], [String(dus[1]), "cm.n.dusman"], m ? [String(m[2]), "cm.n.tasi"] : bey ? [`${bey[0]}/${bey[1]}`, "cm.n.bey"] : [`${biz.filter(sagMi).length}/${biz.length}`, "cm.n.dayanan"]];
  return <View style={S.pano} accessibilityLiveRegion="polite">
    <Text accessibilityRole="header" style={[S.baslik, { fontSize: 26, lineHeight: 34, color: g === "biz" ? C.goldBright : g === "dusman" ? C.ember : C.parchment }]}>{t("md.son." + g)}</Text>
    <View style={{ flexDirection: rtl ? "row-reverse" : "row", gap: 8 }}>{uc.map(([n, k]) => <View key={k} accessible accessibilityLabel={`${t(k)} ${n}`} style={{ flex: 1, alignItems: "center" }}><Text style={{ fontFamily: F.display, fontSize: 24, lineHeight: 30, color: C.parchment }}>{n}</Text><Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: C.parchmentMuted, textAlign: "center" }}>{t(k)}</Text></View>)}</View>
    <Text style={S.satir}>{cumle}</Text>
    <Text style={[S.satir, { color: C.gold, fontSize: 15 }]}>{m && m[3] ? applyParams(t("cm.s.yara"), [m[3]]) : sim.b[son.enIyi].vurdu > 1 ? applyParams(t("cm.eniyi"), [t("cm.t." + sim.b[son.enIyi].tur)]) : ""}</Text>
    <GameButton icon="banner" rtl={rtl} onPress={() => { playTap(); cik(); }}><Text style={S.dugme}>{t("cm.don2")}</Text></GameButton>
  </View>;
}
function Hap({ yazi, bas, kizil }: { yazi: string; bas: () => void; kizil?: boolean }) {
  return <Pressable onPress={bas} accessibilityRole="button" accessibilityLabel={yazi} style={({ pressed }) => [S.kutu, { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 22 }, kizil && { borderColor: C.ember }, pressed && { backgroundColor: C.cardHi }]}><Text style={[S.emirYazi, kizil && { color: C.ember }]}>{yazi}</Text></Pressable>;
}
function Dugme({ ad, etiket, yazi, bas, acik }: { ad: string; etiket: string; yazi?: string; bas: () => void; acik: boolean }) {
  return <Pressable onPress={bas} accessibilityRole="button" accessibilityLabel={etiket} style={[S.kutu, { width: 48, height: 48, alignItems: "center", justifyContent: "center" }, acik && { backgroundColor: C.gold, borderColor: C.goldBright }]}>{yazi ? <Text style={{ fontFamily: F.display, fontSize: 16, color: acik ? C.inkOnGold : C.parchment }}>{yazi}</Text> : <Im ad={ad} boy={22} renk={acik ? C.inkOnGold : C.parchment} />}</Pressable>;
}
function Emir({ ad, yazi, bas, acik, kapali }: { ad: string; yazi: string; bas: () => void; acik: boolean; kapali: boolean }) {
  return <Pressable onPress={bas} disabled={kapali} accessibilityRole="button" accessibilityLabel={yazi} accessibilityState={{ disabled: kapali, selected: acik }} style={({ pressed }) => [S.emir, acik && { backgroundColor: C.gold, borderColor: C.goldBright }, kapali && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.95 }] }]}><Im ad={ad} boy={22} renk={acik ? C.inkOnGold : C.goldBright} /><Text numberOfLines={2} style={[S.emirYazi, acik && { color: C.inkOnGold }]}>{yazi}</Text></Pressable>;
}
const S = StyleSheet.create({
  kutu: { backgroundColor: "rgba(20,13,7,0.82)", borderColor: C.borderHi, borderWidth: 1, borderRadius: 10 },
  bey: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 7, marginTop: 8, borderRadius: 18, borderColor: C.gold, maxWidth: "100%" },
  durdu: { color: C.goldBright, fontFamily: F.display, fontSize: 14, textShadowColor: "#000", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  ipucu: { alignSelf: "center", textAlign: "center", color: C.parchment, fontFamily: F.serif, fontSize: 16, lineHeight: 21, backgroundColor: "rgba(20,13,7,0.78)", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, overflow: "hidden" },
  kart: { flex: 1, maxWidth: 74, minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: C.borderHi, backgroundColor: "rgba(20,13,7,0.85)", alignItems: "center", justifyContent: "center", gap: 5 },
  can: { width: "70%", height: 3, backgroundColor: "#000", borderRadius: 2, overflow: "hidden" }, benim: { position: "absolute", top: 4, right: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: C.goldBright },
  emir: { flex: 1, minHeight: 60, borderRadius: 10, borderWidth: 1, borderColor: C.borderHi, backgroundColor: "rgba(20,13,7,0.88)", alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4, paddingVertical: 6 },
  pano: { backgroundColor: "rgba(20,13,7,0.93)", borderColor: C.gold, borderWidth: 1, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 16, gap: 10 },
  baslik: { fontFamily: F.display, fontSize: 20, lineHeight: 27, color: C.goldBright, textAlign: "center" }, satir: { fontFamily: F.serif, fontSize: 17, lineHeight: 23, color: C.parchment, textAlign: "center" }, dugme: { fontFamily: F.display, fontSize: 16, color: C.inkOnGold, textAlign: "center" },
  emirYazi: { color: C.parchment, fontFamily: F.serif, fontSize: 14, lineHeight: 16, textAlign: "center" },
});
