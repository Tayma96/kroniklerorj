// Oyuncu seçici: kimlik (o123) hiçbir yerde gösterilmez ya da yazdırılmaz; kişi listeden adıyla seçilir.
import { useEffect, useMemo, useState } from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { CizgiDugme, hiza, yon } from "./ui";
import { KisiYuzu } from "./yasam-ui";
import { ucgenOyunculari } from "./ucgen-veri";
import { useToplum } from "./toplum-durum";
import type { YerlesimDurumu } from "./protokol";
import { oyuncuKimligiMi, type GelenYaniti } from "./toplum-veri";

export interface SecilirKisi { id: string; ad: string; dost: boolean }

/** Seçilebilecek oyuncular: önce dostlar (gelen kutusundan), sonra tanıdık ve bu ay kasabada görülen oyuncular. */
export function secilirKisiler(y: YerlesimDurumu | null, g: GelenYaniti | null): SecilirKisi[] {
  if (!y) return [];
  const m = new Map<string, SecilirKisi>();
  for (const k of g?.dostluk.dostlar ?? []) if (oyuncuKimligiMi(k.id) && k.id !== y.ben.id && !k.durum) m.set(k.id, { id: k.id, ad: k.ad, dost: true });
  for (const k of ucgenOyunculari(y)) if (!m.has(k.id)) m.set(k.id, { id: k.id, ad: k.ad, dost: k.dost });
  const engelli = new Set((g?.engellenenler ?? []).map((k) => k.id));
  return [...m.values()].filter((k) => !engelli.has(k.id)).sort((a, b) => Number(b.dost) - Number(a.dost) || a.ad.localeCompare(b.ad));
}
/** `secilirKisiler`in ekran hâli: gelen kutusu yüklü değilse yükler (dost listesi oradadır). */
export function useSecilirKisiler(y: YerlesimDurumu | null): SecilirKisi[] {
  const toplum = useToplum();
  useEffect(() => { if (y && !toplum.gelen) void toplum.gelenYukle(); }, [!!y, toplum.hesap]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => secilirKisiler(y, toplum.gelen), [y, toplum.gelen]);
}

const ILK = 8;
/** Kişi listesi (radyo grubu): yüz, ad, dostluk; kapalı kişi nedeniyle. Boşsa Çevrem'e yol gösterir. */
export function KisiSecici({ kisiler, secili, onSec, kilit, ipucu = true }: { kisiler: readonly SecilirKisi[]; secili: string; onSec: (id: string) => void; kilit?: (id: string) => string | null; ipucu?: boolean }) {
  const { t, rtl } = useI18n();
  const router = useRouter();
  const [hepsi, setHepsi] = useState(false);
  const not = { fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) } as const;
  const ara = <CizgiDugme etiket={t("onl.ks.ara")} icon="family" rtl={rtl} kucuk onPress={() => router.push("/online/cevrem")} />;
  if (!kisiler.length) return <View style={{ gap: 8 }}><Text style={not}>{t("onl.ks.bos")}</Text>{ara}</View>;
  const gorunen = hepsi ? kisiler : kisiler.slice(0, ILK);
  return <View style={{ gap: 6 }}>
    <View accessibilityRole="radiogroup" style={{ gap: 6 }}>
      {gorunen.map((k) => {
        const sec = k.id === secili;
        const neden = kilit?.(k.id) ?? null;
        return <Pressable key={k.id} accessibilityRole="radio" accessibilityState={{ selected: sec, disabled: !!neden }} accessibilityLabel={k.dost ? applyParams(t("onl.ks.dost"), [k.ad]) : k.ad} accessibilityHint={neden ?? undefined} disabled={!!neden}
          onPress={() => { hap("selection"); onSec(k.id); }}
          style={({ pressed }) => ({ minHeight: 48, flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: sec ? 2 : 1, borderColor: sec ? C.goldBright : C.border, backgroundColor: pressed || sec ? "rgba(201,162,78,0.12)" : "rgba(14,10,6,0.55)", opacity: neden ? 0.6 : 1 })}>
          <KisiYuzu id={k.id} ad={k.ad} boyut={34} oyuncu />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{k.dost ? applyParams(t("onl.ks.dost"), [k.ad]) : k.ad}</Text>
            {neden ? <Text style={{ ...not, fontSize: 12.5 }}>{neden}</Text> : null}
          </View>
        </Pressable>;
      })}
    </View>
    {kisiler.length > ILK ? <CizgiDugme etiket={hepsi ? t("onl.ks.az") : applyParams(t("onl.ks.daha"), [kisiler.length])} rtl={rtl} kucuk onPress={() => setHepsi((v) => !v)} /> : null}
    {ipucu ? <><Text style={not}>{t("onl.ks.ipucu")}</Text>{ara}</> : null}
  </View>;
}
