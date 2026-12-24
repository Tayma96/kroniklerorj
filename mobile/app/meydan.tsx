// Canlı meydan sayfası: iki ordu aralıksız dövüşür; kamera çarpışmaya yaklaşır.
import { useCallback, useMemo, useRef, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { meydanKesif, meydanTarafi, playerArmyWar } from "../lib/game";
import { meydanArazi } from "../lib/meydan";
import { sagMi, simKur, type Sim } from "../lib/meydan-sim";
import { MeydanTuvali, useMuharebe, type Kamera } from "../lib/meydan-tuval";
import { useGame } from "../lib/store";
import { currentCalendar } from "../lib/calendar";
import { useSadeMod } from "../lib/use-sade-mod";
import { C } from "../lib/theme";

export default function MeydanSayfasi() {
  const { state } = useGame(), sade = useSadeMod(), [olcu, setOlcu] = useState({ en: 0, boy: 0 });
  const w = state ? playerArmyWar(state) : null;
  const sim = useMemo(() => {
    if (!state || !w) return null; const t = meydanTarafi(state, w), o = t === "a" ? "b" : "a";
    return simKur({ tohum: state.rng_state || 7, yer: meydanArazi(w), er: [w[t].troops, w[o].troops], moral: [w[t].morale, w[o].morale], ikmal: [w[t].supplies, w[o].supplies], huy: ["kurnaz", "atak"], kesif: meydanKesif(state), saldiran: t === "a" ? 0 : 1, oyuncu: "yok" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const olc = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - olcu.en) > 1 || Math.abs(height - olcu.boy) > 1) setOlcu({ en: width, boy: height }); };
  const mevsim = state ? currentCalendar(state.turn).season : "Yaz";
  return <View onLayout={olc} style={{ flex: 1, backgroundColor: C.bg }}>{sim && olcu.en > 0 && <Meydan sim={sim} en={olcu.en} boy={olcu.boy} sade={sade} mevsim={mevsim === "Kış" ? "kis" : mevsim === "İlkbahar" ? "bahar" : "yaz"} />}</View>;
}

function Meydan({ sim, en, boy, sade, mevsim }: { sim: Sim; en: number; boy: number; sade: boolean; mevsim: "bahar" | "yaz" | "kis" }) {
  const x = useSharedValue(0), y = useSharedValue(-6), z = useSharedValue(en / 74), kamera = useMemo<Kamera>(() => ({ x, y, z }), [x, y, z]), son = useRef("");
  // Kamera: önce meydanın bütünü, sonra bizim hat; çarpışma başlayınca oraya yaklaşır, dağılınca geri açılır
  const izle = useCallback((s: Sim) => {
    if (s.t !== 1 && s.t % 12) return; const g = s.b.filter(b => b.temas > 0 && sagMi(b)), ben = s.b.filter(b => b.yan === 0 && sagMi(b));
    const merkez = g.length ? g.reduce((a, b) => a + b.x, 0) / g.length : 0, l = g.length ? [...g].sort((a, b) => Math.abs(a.x - merkez) - Math.abs(b.x - merkez)).slice(0, 6) : ben; if (!l.length || s.son) return; const xs = l.map(b => b.x), ys = l.map(b => b.y), hx = (Math.min(...xs) + Math.max(...xs)) / 2, hy = (Math.min(...ys) + Math.max(...ys)) / 2, gen = Math.max(...xs) - Math.min(...xs) + 16;
    const hz = Math.max(en / 74, g.length ? Math.max(10.2, Math.min(13, en / gen)) : Math.min(8.4, en / gen)), an = [hx * 0.8, g.length ? hy : hy + 13, hz].map(v => v.toFixed(1)).join(); if (an === son.current) return; son.current = an;
    const o = { duration: s.t === 1 ? 2600 : 1700, easing: Easing.inOut(Easing.quad) }; x.value = withTiming(hx * 0.8, o); y.value = withTiming(g.length ? hy : hy + 13, o); z.value = withTiming(hz, o);
  }, [en, x, y, z]);
  const { akis, sahne } = useMuharebe(sim, { hiz: 1, duruyor: sade, sade, adim: izle });
  const yan = useMemo(() => sim.b.map(b => b.yan === 1 ? 1 : b.tur === "sancak" ? 2 : 0), [sim]);
  return <MeydanTuvali sahne={sahne} akis={akis} kamera={kamera} mevsim={mevsim} yan={yan} en={en} boy={boy} />;
}
