// Yaşam ekranı: oyuncudan yanıt bekleyen işler (zaviye daveti, hamilik, ısmarlama, iş teklifi). Teklif ve dostluk istekleri
// GelenKutusuKarti'nda. Defterde böyle bir olay varsa gerçek liste sunucudan okunur; yanıtlanmış ya da süresi
// geçmiş davet gösterilmez. Dokununca yanıtın verileceği ekran açılır.
import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { Cerceve, Madalyon, hiza, yon } from "./ui";
import { Rozet, SatirOku } from "./yasam-ui";
import { malAdi } from "./toplum-ui";
import { useOnline } from "./durum";
import { useEkonomiIstemci } from "./ekonomi-veri";
import { isletmeYolu, useMulkIstemci } from "./mulk-veri";
import type { Olay } from "./protokol";

export interface Bekleyen { id: string; icon: string; metin: string; yol: "/online/topluluk" | "/online/ismarlama" | `/online/isletme/${string}` }
const varMi = (l: Olay[], on: string[]) => l.some((o) => on.some((x) => o.ozet.k.startsWith(x)));

/** Ana sayfadaki "Gelen" düğmesi sayıyı, çekmecesi listeyi buradan alır. */
export function useBekleyenler(olaylar: Olay[]): Bekleyen[] {
  const { t } = useI18n();
  const o = useOnline();
  const eko = useEkonomiIstemci();
  const mulk = useMulkIstemci();
  const [liste, setListe] = useState<Bekleyen[]>([]);
  const topluluk = varMi(olaylar, ["olay.zaviye.davet", "olay.hami.teklif", "olay.hami.iste"]);
  const ismarlama = varMi(olaylar, ["olay.ismarlama.geldi"]);
  const isTeklifi = varMi(olaylar, ["olay.is.teklif", "olay.is.devirTeklif"]);
  const alindi = o.yerlesimAlindi;
  useEffect(() => {
    let canli = true;
    void (async () => {
      const [tp, im, mk] = await Promise.all([topluluk ? o.toplumIstemci().toplulukOku() : null, ismarlama ? eko.ismarlamalar() : null, isTeklifi ? mulk.liste() : null]);
      if (!canli) return;
      const l: Bekleyen[] = [];
      if (tp?.ok) {
        for (const d of tp.deger.zaviye.davetler) l.push({ id: "z" + d.id, icon: "banner", metin: applyParams(t("onl.yb.zaviye"), [d.ad]), yol: "/online/topluluk" });
        for (const h of tp.deger.hami.gelen) l.push({ id: "h" + h.gonderen, icon: "ring", metin: h.rolum === "hami" ? applyParams(t("onl.yb.hamiIste"), [h.cirak.ad]) : applyParams(t("onl.yb.hamiTeklif"), [h.hami.ad]), yol: "/online/topluluk" });
      }
      if (im?.ok) for (const x of im.deger.gelen) if (x.durum === "acik") l.push({ id: "i" + x.id, icon: "scroll-open", metin: applyParams(t("onl.yb.ismarlama"), [x.musteri.ad, `${x.adet} × ${malAdi(t, x.mal)}`]), yol: "/online/ismarlama" });
      if (mk?.ok) for (const id of mk.deger.teklifler) {
        const x = mk.deger.yuvalar.find((q) => q.isletme === id);
        l.push({ id: "m" + id, icon: "saw", metin: applyParams(t("onl.yb.isTeklifi"), [x?.ad || applyParams(t("onl.mk.yuvaAd"), [t("onl.mk.tur." + (x?.tur ?? "dukkan")), x?.no ?? 1])]), yol: `${isletmeYolu(id)}?teklif=1` as Bekleyen["yol"] });
      }
      if (mk?.ok) for (const x of mk.deger.yuvalar) if (x.devirTeklifi) l.push({ id: "m-d" + x.isletme, icon: "crown", metin: applyParams(t("onl.yb.devirTeklifi"), [x.ad || applyParams(t("onl.mk.yuvaAd"), [t("onl.mk.tur." + x.tur), x.no])]), yol: `${isletmeYolu(x.isletme)}?devir=1` as Bekleyen["yol"] });
      // Okunamayan kaynağın eski satırları durur: geçici ağ hatası bekleyen daveti ekrandan silmez.
      setListe((eski) => [...eski.filter((x) => (x.id[0] === "m" ? isTeklifi && !mk?.ok : x.id[0] === "i" ? ismarlama && !im?.ok : topluluk && !tp?.ok)), ...l]);
    })();
    return () => { canli = false; };
  }, [topluluk, ismarlama, isTeklifi, alindi, t]); // eslint-disable-line react-hooks/exhaustive-deps
  return liste;
}

export function BekleyenlerKarti({ liste, ust = 14, onGit }: { liste: Bekleyen[]; ust?: number; /** Çekmece kapanır. */ onGit?: () => void }) {
  const { t, rtl } = useI18n();
  const router = useRouter();
  if (!liste.length) return null;
  return <Cerceve aktif style={{ marginTop: ust }} ic={{ paddingHorizontal: 12, paddingVertical: 6 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8, paddingVertical: 6 }}>
      <Text accessibilityRole="header" style={{ flex: 1, fontFamily: F.display, fontSize: 14, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.yb.baslik")}</Text>
      <Rozet metin={String(liste.length)} renk={C.goldBright} dolu />
    </View>
    {liste.map((x) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={x.metin} accessibilityHint={t("onl.yb.git")} onPress={() => { hap("tap"); onGit?.(); router.push(x.yol); }}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingVertical: 7, borderTopWidth: 1, borderColor: C.border, opacity: pressed ? 0.75 : 1 })}>
      <Madalyon icon={x.icon} size={34} aktif />
      <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: C.parchment, textAlign: hiza(rtl) }}>{x.metin}</Text>
      <SatirOku rtl={rtl} />
    </Pressable>)}
  </Cerceve>;
}
