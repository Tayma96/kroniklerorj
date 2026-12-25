// Han düellosunun sahnesi: defter satırının altında, isteyene açılır. Sonucu sunucu verir (duello-temsil.ts yalnız canlandırır).
import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { DuelArena } from "../duel-arena";
import { dovusMekani, OYUNCU_KIYAFET } from "../dovus-mekan";
import { useI18n } from "../i18n";
import { duelloTemsili } from "./duello-temsil";
import type { Ozet } from "./protokol";
import { CizgiDugme } from "./ui";

const kisi = (v: unknown) => (v && typeof v === "object" ? (v as { id?: string; ad?: string }) : {});
const HAN = dovusMekani("han"), ARA_MS = 260;

export function DuelloSahne({ ozet }: { ozet: Ozet }) {
  const { t, rtl } = useI18n(); const [acik, setAcik] = useState(false); const [en, setEn] = useState(0);
  const [adim, setAdim] = useState(-1), [biten, setBiten] = useState(-1), [atla, setAtla] = useState(0);
  const p = ozet.p, a = kisi(p.kisi), b = kisi(p.hedef), k = kisi(p.kazanan), gecerli = ozet.k === "olay.han.duello" && !!a.id && !!b.id && (k.id === a.id || k.id === b.id);
  const dizi = useMemo(() => duelloTemsili(k.id === a.id, Number(p.kisiToplam) || 0, Number(p.hedefToplam) || 0), [k.id, a.id, p.kisiToplam, p.hedefToplam]);
  // Bir değişim bitince kısa bir nefes, sonra sıradaki; kapanınca sayaç da durur.
  useEffect(() => { if (!acik || !en || biten !== adim || adim >= dizi.length - 1) return; const z = setTimeout(() => setAdim((x) => x + 1), ARA_MS); return () => clearTimeout(z); }, [acik, en, biten, adim, dizi.length]);
  if (!gecerli) return null;
  const s = dizi[adim], son = adim === dizi.length - 1 && biten === adim;
  const ac = () => { setAdim(-1); setBiten(-1); setAcik(true); };
  return <View style={{ paddingHorizontal: 10, paddingBottom: 8, gap: 8 }} onLayout={(e) => setEn(Math.round(e.nativeEvent.layout.width - 20))}>
    {acik && en > 0 ? <Pressable accessible={false} onPress={() => setAtla((x) => x + 1)} style={{ alignItems: "center" }}>
      <DuelArena genislik={Math.min(en, 420)} yukseklik={232} sayisiz mekan={HAN} no={adim + 1} vurus={s?.v ?? null} bitti={s?.bitti ?? null} atla={atla}
        sol={{ ad: a.ad ?? "?", can: s?.sol ?? 100, azami: 100, silah: "kesici", kiyafet: OYUNCU_KIYAFET }} sag={{ ad: b.ad ?? "?", can: s?.sag ?? 100, azami: 100, silah: "kesici" }}
        onBitti={() => setBiten(adim)} />
    </Pressable> : null}
    <CizgiDugme kucuk rtl={rtl} icon={acik && !son ? "x" : "crossed-swords"} etiket={t(!acik ? "onl.han.duelloIzle" : son ? "onl.han.duelloYine" : "onl.han.duelloKapat")} onPress={() => (!acik || son ? ac() : setAcik(false))} />
  </View>;
}
