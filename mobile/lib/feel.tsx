import { useEffect, useRef, useState } from "react";
import { View, Text } from "react-native";
import Animated, { FadeInUp, FadeOutUp, Layout } from "react-native-reanimated";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGame } from "./store";
import { esKisi, unKademesi, unSonraki, worldYears, UN_ETKI, UnEksen, type GameState } from "./game";
import { kisiIlkAd } from "./nufus";
import type { Lang } from "./locale-data";
import { useI18n, applyParams } from "./i18n";
import { hap } from "./haptics";
import { olumSesi } from "./ses-insan";
import { playFanfare, playTap, playToll, playVictory, playLullaby } from "./sound";
import { C, F } from "./theme";
import { GameIcon } from "./icons";
import { SiraAni, anSunucusu, type SayfaAn as An } from "./an-sahnesi";
import { useSahnede } from "./sayfa/ana/karar-sirasi";
import { kademeBildir } from "./sayfa/ana/duyuru";
import { TEZGAH_YERI } from "./sayfa/ana/sahne-model";

// Hangi alanları izliyoruz + nasıl gösteriliyor. "feel" katmanı: kimlik/itibar değişimleri anında patlar.
type Watch = { path: string; icon: string; color: string; label: string; min: number; onlyDrop?: boolean; skipFromZero?: boolean };

interface Toast { id: number; text: string; color: string; icon: string; alt?: string } // alt: rakam neye yaklaştırdı (sonraki kademe ve kalan puan)

let _id = 0;

const hayat = (s: { seed?: unknown; player: { generation?: number } }) => `${s.seed}:${s.player.generation || 1}`;
/** Düğün anının iki yüzü; eşin kaydı yoksa an resimle oynar. */
function ciftKisileri(s: GameState, lang: Lang): An["kisiler"] {
  const e = esKisi(s), p = s.player; if (!e) return undefined;
  const ad = p.surname && p.name.endsWith(" " + p.surname) ? p.name.slice(0, -p.surname.length - 1) : p.name;
  return { ben: { ad, yas: p.age, cins: p.gender }, es: { ad: kisiIlkAd(e, lang), yas: Math.max(16, worldYears(s) - e.dy), cins: e.g, seed: e.id } };
}
export function StatDeltaOverlay() {
  const insets = useSafeAreaInsets();
  const { state } = useGame();
  const { t, lang } = useI18n();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [anlar, setAnlar] = useState<An[]>([]); // ömrün büyük anları: sırayla tam ekran (lib/an-sahnesi.tsx)
  const sahnede = useSahnede();
  const anEkle = (a: An) => setAnlar((q) => [...q, a]);
  const zirveAni = useRef(false); // zirve sınavı canlı oynadıysa ustalık resmi ayrıca açılmaz
  useEffect(() => { anSunucusu((a) => { anVar.current = true; zirveAni.current = !!a.usta?.zirve; setAnlar((q) => [...q, a]); }); return () => anSunucusu(null); }, []);
  const anVar = useRef(false), bekleyen = useRef<[Omit<Toast, "id">, number][]>([]); // an oynarken sayılar susar (sonucu önceden söylemesin), bitince gelir
  const kucukHap = (x: Omit<Toast, "id">, ms = 2600) => { if (anVar.current) { bekleyen.current.push([x, ms]); return; } const id = ++_id; setToasts((cur) => [...cur, { ...x, id }].slice(-5)); setTimeout(() => setToasts((cur) => cur.filter((y) => y.id !== id)), ms); };
  useEffect(() => { if (anlar.length) return; anVar.current = false; const b = bekleyen.current.splice(0); b.forEach(([x, ms]) => kucukHap(x, ms)); }, [anlar.length]);
  const yol = usePathname(), ayRef = useRef<number | undefined>(state?.turn), kademeAy = useRef<number | undefined>(state?.turn);
  const prev = useRef<Record<string, number> | null>(null);
  const gen = useRef(""); // hayat kimliği: yeni nesil de, aynı nesilden yakılan yeni ocak da ayrı hayattır
  const unTier = useRef<Record<string, number> | null>(null);
  const wasCrowned = useRef<boolean | null>(null);
  const settleCount = useRef<number>(-1);
  const capstoneCount = useRef<number>(-1);
  const wasMarried = useRef<boolean | null>(null);
  const childCount = useRef<number>(-1);
  const wasDead = useRef<boolean | null>(null);

  // Zindana giriş — demir kapı sessiz kapanmasın: ağır dokunuş.
  const wasJailed = useRef<boolean | null>(null);
  useEffect(() => {
    if (!state) return;
    const j = !!(state.player.jail && (state.player.jail.left || 0) > 0);
    if (wasJailed.current === null || gen.current !== hayat(state)) { wasJailed.current = j; return; }
    if (j && !wasJailed.current) { hap("heavy"); playTap(); }
    wasJailed.current = j;
  }, [state?.player.jail?.left, state?.player.generation]);

  // Kronik hastalık başlangıcı — bedene yerleşen gölge: ağır dokunuş.
  const hadChronic = useRef<boolean | null>(null);
  useEffect(() => {
    if (!state) return;
    const c = !!state.player.chronic;
    if (hadChronic.current === null || gen.current !== hayat(state)) { hadChronic.current = c; return; }
    if (c && !hadChronic.current) hap("heavy");
    hadChronic.current = c;
  }, [state?.player.chronic, state?.player.generation]);

  // Kan Defteri açılışı — soyun kaderi değişiyor: çan + ağır dokunuş.
  const hadBloodline = useRef<boolean | null>(null);
  useEffect(() => {
    if (!state) return;
    const b = !!state.bloodline;
    if (hadBloodline.current === null) { hadBloodline.current = b; return; }
    if (b && !hadBloodline.current) { hap("heavy"); playToll(); }
    hadBloodline.current = b;
  }, [!!state?.bloodline]);

  // Vefat — en ağır an: kutlama değil, kül tonu ve ağır dokunuş (ölüm sessiz geçmesin).
  useEffect(() => {
    if (!state) return;
    const d = !!state.player.dead;
    if (wasDead.current === null || gen.current !== hayat(state)) { wasDead.current = d; return; }
    if (d && !wasDead.current) { hap("heavy"); olumSesi(playToll); } // görüntüsü devir töreninin ilk sahnesi (mersiye)
    wasDead.current = d;
  }, [state?.player.dead, state?.player.generation]);

  // Tahta çıkış — en büyük an.
  useEffect(() => {
    if (!state) return;
    const c = !!state.player.crowned;
    if (wasCrowned.current === null) { wasCrowned.current = c; return; }
    if (c && !wasCrowned.current) { anEkle({ key: "tac", gorsel: "konak_avlu", ikon: "crown", baslik: t("ana.an.tac"), ad: state.player.name, ben: { ad: state.player.name, yas: state.player.age, cins: state.player.gender }, hane: state.player.surname || state.player.name }); } // zafer sesi anın içinde: taht aydınlanınca
    wasCrowned.current = c;
  }, [state?.player.crowned]);

  // Yeni yerleşim kuruldu.
  useEffect(() => {
    if (!state) return;
    const list = state.settlements || [];
    if (settleCount.current < 0 || gen.current !== hayat(state)) { settleCount.current = list.length; return; }
    if (list.length > settleCount.current) { kucukHap({ text: list[list.length - 1]?.name || t("feel.settle"), color: C.sage, icon: "castle" }); hap("success"); playTap(); }
    settleCount.current = list.length;
  }, [state?.settlements?.length]);

  // Ustalık eseri: mesleğin zirvesine İLK varış — ömürde meslek başına bir kez, zafer sesiyle kutlanır.
  useEffect(() => {
    if (!state) return;
    const n = (state.player.capstones || []).length;
    if (capstoneCount.current < 0 || gen.current !== hayat(state)) { capstoneCount.current = n; return; }
    if (n > capstoneCount.current && zirveAni.current) zirveAni.current = false;
    else if (n > capstoneCount.current) { if (n === 1) anEkle({ key: "usta", gorsel: TEZGAH_YERI[state.player.profession] ?? "lonca_avlu", ikon: "anvil", baslik: t("ana.an.usta") }); else kucukHap({ text: t("feel.capstone"), color: C.gold, icon: "anvil" }); hap("success"); playVictory(); }
    capstoneCount.current = n;
  }, [state?.player.capstones?.length]);

  // Evlilik — ömrün duygusal omurgası; yerleşim kadar özel kutlanır.
  useEffect(() => {
    if (!state) return;
    const m = !!state.player.married;
    if (wasMarried.current === null || gen.current !== hayat(state)) { wasMarried.current = m; return; }
    if (m && !wasMarried.current) { anEkle({ key: "dugun", gorsel: "dugun", ikon: "ring", baslik: t("feel.wed"), ad: state.player.spouse_name || undefined, kisiler: ciftKisileri(state, lang) }); }
    wasMarried.current = m;
  }, [state?.player.married, state?.player.generation]);

  // Evlat doğumu.
  useEffect(() => {
    if (!state) return;
    const list = state.player.children || [];
    if (childCount.current < 0 || gen.current !== hayat(state)) { childCount.current = list.length; return; }
    if (list.length > childCount.current) { if (childCount.current === 0) anEkle({ key: "evlat", gorsel: "dogum", ikon: "baby", baslik: t("feel.birth"), ad: list[list.length - 1] || undefined }); else { hap("success"); playLullaby(); } } // sonraki evlatlar ayın özetinde
    childCount.current = list.length;
  }, [state?.player.children?.length]);

  // Ün kademesi değişince an (Hissiyat 2): yalnız somut etkisi olan kademeye çıkışta kutlama; etkili kademeden düşüşte
  // ağır dokunuş. Etkisiz ara kademeler sessiz geçer (gürültü yok). Kutlamada kademenin ne kazandırdığı yazılır.
  useEffect(() => {
    if (!state) return;
    // Ana sayfada (ve ay geçerken) ayın özetine satır olur; başka sayfada tek satırlık hap.
    const kademe = (e: UnEksen, tier: number, dustu: boolean) => { if (yol === "/oyun" || kademeAy.current !== state.turn) kademeBildir(state, e, tier, dustu); else kucukHap({ text: `${t("soc." + e + ".l")}: ${t("soc." + e + ".t" + tier)}`, color: dustu ? C.ember : C.gold, icon: { reputation: "karakter", honor: "medal", fame: "crown", fear: "skull" }[e] }, 3000); };
    const p = state.player; const EKSEN: UnEksen[] = ["reputation", "honor", "fame", "fear"];
    const now: Record<string, number> = {}; for (const e of EKSEN) now[e] = unKademesi(e, p[e]);
    if (!unTier.current || gen.current !== hayat(state)) { unTier.current = now; return; }
    for (const e of EKSEN) {
      const once = unTier.current[e], simdi = now[e];
      if (simdi > once && UN_ETKI[e].includes(simdi) && !(e === "reputation" && simdi === 0)) {
        kademe(e, simdi, false); hap("success"); if (yol !== "/oyun") playFanfare(); break;
      }
      if (simdi < once && (UN_ETKI[e].includes(once) || (e === "reputation" && simdi === 0))) {
        kademe(e, simdi, true); hap("heavy"); break;
      }
    }
    unTier.current = now; kademeAy.current = state.turn;
  }, [state?.turn, state?.player.reputation, state?.player.honor, state?.player.fame, state?.player.fear, state?.player.generation]);

  // İzlenenler — survival decay (açlık) gürültüsünü dışta tutar; sistemlerimizin "kimlik" eksenine odaklanır.
  const WATCH: Watch[] = [
    { path: "money",          icon: "akce",  color: C.gold,  label: "", min: 3 },
    { path: "reputation",     icon: "karakter", color: C.sage,  label: t("soc.reputation.l"), min: 1 },
    { path: "honor",          icon: "medal", color: C.azure, label: t("soc.honor.l"), min: 1 },
    { path: "fear",           icon: "skull", color: C.blood, label: t("soc.fear.l"), min: 1 },
    { path: "fame",           icon: "crown", color: C.ink,   label: t("soc.fame.l"), min: 1 },
    { path: "stat_points",    icon: "star",  color: C.gold,  label: t("char.points"), min: 1 },
    { path: "health",         icon: "saglik", color: C.blood, label: t("char.health"), min: 4, onlyDrop: true },
    { path: "skills.combat",  icon: "crossed-swords", color: C.ember, label: t("skill.combat"), min: 1 },
    { path: "skills.trade",   icon: "coins", color: C.gold,  label: t("skill.trade"), min: 1 },
    { path: "skills.crafting",icon: "anvil", color: C.azure, label: t("skill.crafting"), min: 1 },
    { path: "skills.social",  icon: "speaker", color: C.sage, label: t("skill.social"), min: 1 },
    { path: "nam.comert",     icon: "leaf", color: "#7FA66A", label: t("nam.comert"), min: 3 },
    { path: "nam.zalim",      icon: "skull", color: C.roseDim, label: t("nam.zalim"), min: 3 },
    { path: "nam.capkin",     icon: "lyre", color: "#C77BA6", label: t("nam.capkin"), min: 3 },
    { path: "nam.dindar",     icon: "prayer-beads", color: "#9C7BC4", label: t("nam.dindar"), min: 3 },
    { path: "nam.mert",       icon: "crossed-swords", color: C.emberSoft, label: t("nam.mert"), min: 3 },
    { path: "spouse_bond",    icon: "ring", color: C.gold, label: t("feel.spouseBond"), min: 2, skipFromZero: true },
    { path: "child_bond._dev", icon: "baby", color: "#7FA66A", label: t("feel.childBond"), min: 2, skipFromZero: true },
  ];

  const read = (p: any, path: string): number => {
    if (path === "child_bond._dev") { const cb = p.child_bond || {}; let s = 0; for (const k in cb) s += (cb[k] ?? 50) - 50; return s; } // varsayılan 50'den sapma: ilk dokunuşta dev sıçrama yok
    const parts = path.split(".");
    let v: any = p;
    for (const k of parts) v = v?.[k];
    return typeof v === "number" ? v : 0;
  };

  useEffect(() => {
    if (!state) return;
    const p = state.player;
    const snap: Record<string, number> = {};
    for (const w of WATCH) snap[w.path] = read(p, w.path);

    // İlk yükleme veya nesil değişimi → sessizce eşitle (büyük sıçramaları gösterme).
    if (prev.current === null || gen.current !== hayat(state)) {
      prev.current = snap; gen.current = hayat(state); return;
    }

    const fresh: Toast[] = [];
    for (const w of WATCH) {
      const d = snap[w.path] - (prev.current[w.path] ?? snap[w.path]);
      if (Math.abs(d) < w.min) continue;
      if (w.skipFromZero && (((prev.current[w.path] ?? 0) === 0 && d > 0 && d >= w.min + 3) || (snap[w.path] === 0 && d < 0))) continue; // kurulum sıçraması (+40) ve defter sıfırlanması (dulluk: bağ kaybedilmedi, alan silindi) gürültü yapmasın
      if (w.onlyDrop && d > 0) continue;
      const sign = d > 0 ? "+" : "−";
      const txt = w.label ? `${sign}${Math.abs(Math.round(d))} ${w.label}` : `${sign}${Math.abs(Math.round(d))}`;
      // Ün artışında rakamın neye yaklaştırdığı: "Saygın · 3 puan kaldı" (yalnız artışta; düşüş kademe anında görünür)
      let alt: string | undefined;
      if (d > 0 && (w.path === "reputation" || w.path === "honor" || w.path === "fame" || w.path === "fear")) {
        const nx = unSonraki(w.path, snap[w.path]);
        if (nx) alt = applyParams(t("un.sonraki"), [t("soc." + w.path + ".t" + nx.kademe), nx.kalan]);
      }
      fresh.push({ id: ++_id, text: txt, color: w.color, icon: w.icon, alt });
    }
    prev.current = snap;
    // Ana sayfada değer kendi göstergesine uçar, ayın farkı Ayın Hesabı'nda durur: aynı sayı bir de yukarıdan düşmesin.
    const ayGecti = ayRef.current !== state.turn; ayRef.current = state.turn;
    if (fresh.length === 0 || ayGecti || yol === "/oyun") return;
    if (anVar.current) { fresh.forEach(({ text, color, icon, alt }) => kucukHap({ text, color, icon, alt }, alt ? 2600 : 1750)); return; }
    setToasts((cur) => [...cur, ...fresh].slice(-5));
    const ids = fresh.map((f) => f.id);
    setTimeout(() => setToasts((cur) => cur.filter((tt) => !ids.includes(tt.id))), fresh.some((f) => f.alt) ? 2600 : 1750); // sonraki kademe satırı okunacak kadar kalır
  }, [state?.player]);

  if (toasts.length === 0 && !anlar.length) return null;
  return (<>
    {anlar[0] && !sahnede ? <SiraAni key={anlar[0].key} an={anlar[0]} onBitti={() => setAnlar((q) => q.slice(1))} /> : null}
    <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 0, right: 0, alignItems: "center", zIndex: 999 }}>
      {toasts.map((tt) => (
        <Animated.View key={tt.id} entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(260)} layout={Layout.springify().damping(18)}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(13,10,6,0.94)", borderWidth: 1, borderColor: tt.color + "88", borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12, marginBottom: 6, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 6 }}>
          <GameIcon name={tt.icon} size={12} color={tt.color} />
          <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: 0.3, color: tt.color }}>{tt.text}</Text>
          {!!tt.alt && <Text style={{ fontFamily: F.serif, fontSize: 13, color: C.parchmentMuted }}>· {tt.alt}</Text>}
        </Animated.View>
      ))}
    </View>
  </>);
}
