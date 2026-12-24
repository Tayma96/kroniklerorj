// Ayak işleri (online-server yerlesim/ayak-isi.ts): 13 yaş altına ilk günden açık dört küçük iş. Liste ve açıklık
// sunucunun ben.ayakIsleri önizlemesindendir; 13'ten sonra yalnız mesleksiz karaktere açıktır (yoksa alan null).
import { useState } from "react";
import { Text, View } from "react-native";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { GameIcon } from "../icons";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { hataAnahtari } from "./hata";
import { isaretli } from "./metin";
import { AYAK_ISI_IDLERI, ayakIsleriOku, ortakIsleriOku, type AyakIsiId } from "./ayak-isi-veri";
import type { useOnline } from "./durum";
import { Bant, Cerceve, CizgiDugme, Madalyon, ONL, hiza, yon } from "./ui";
import { Baslik2, Rozet } from "./yasam-ui";

const IKON: Record<AyakIsiId, string> = { su: "bucket", supur: "house", haber: "scroll", suru: "sheep" };

/** Davetli ile davet edenin tek ortak işi: herkes kendi yarısını yapar; kendi yarısı bitince düğme kilitlenir. */
export function OrtakIsler({ o, rtl, t }: { o: ReturnType<typeof useOnline>; rtl: boolean; t: (k: string) => string }) {
  const [son, setSon] = useState<{ metin: string; hata: boolean } | null>(null);
  const isler = ortakIsleriOku(o.yerlesim?.ben.ortakIsler);
  if (!isler.length && !son) return null;
  const takat = o.yerlesim?.ben.takat.kalan ?? 0;
  const yap = async (kisi: string) => {
    setSon(null);
    const s = await o.ortakIsYap(kisi);
    hap(s.ok ? "success" : "error");
    if (!s.ok) { setSon({ metin: t(hataAnahtari(s.hata)), hata: true }); return; }
    const m = applyParams(t(s.deger.bitti ? "onl.oi.bitti" : "onl.oi.sira"), [s.deger.kisi.ad]);
    setSon({ hata: false, metin: s.deger.akce > 0 ? `${m} ${applyParams(t("onl.is.akce"), [isaretli(s.deger.akce)])}` : m });
  };
  return <View style={{ marginBottom: 14, gap: 10 }}>
    <Baslik2 metin={t("onl.oi.baslik")} rtl={rtl} />
    {isler.map((x) => <Cerceve key={x.kisi.id} aktif={!x.benim} ic={{ padding: 12, gap: 10 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <Madalyon icon="family" size={44} aktif={!x.benim} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: F.display, fontSize: 15.5, lineHeight: 21, color: C.parchment, textAlign: hiza(rtl) }}>{t(x.davetli ? "onl.oi.davetli" : "onl.oi.davetEden")}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t(x.benim ? "onl.oi.bekle" : x.onun ? "onl.oi.sende" : "onl.oi.birlikte"), [x.kisi.ad])}</Text>
        </View>
      </View>
      <Rozet icon="coins" metin={applyParams(t("onl.is.akce"), [isaretli(x.akce)])} renk={C.goldBright} />
      {x.benim ? null : <CizgiDugme etiket={`${t("onl.is.yap")} · ${applyParams(t("onl.is.takatBedel"), [x.takat])}`} icon="walk" rtl={rtl} kucuk kapali={takat < x.takat || o.islem === "ayakIsi"} onPress={() => { void yap(x.kisi.id); }} />}
      {!x.benim && takat < x.takat ? <Bant tur="bilgi" metin={t("onl.is.h.takat")} rtl={rtl} /> : null}
    </Cerceve>)}
    {son ? <Bant tur={son.hata ? undefined : "bilgi"} metin={son.metin} rtl={rtl} /> : null}
  </View>;
}

/** Dört kart: ücret, kazanç, yapıldıysa nedeni. */
export function AyakIsleri({ o, rtl, t }: { o: ReturnType<typeof useOnline>; rtl: boolean; t: (k: string) => string }) {
  const [son, setSon] = useState<{ is: AyakIsiId; metin: string; hata: boolean } | null>(null);
  const isler = ayakIsleriOku(o.yerlesim?.ben.ayakIsleri);
  if (!isler) return null;
  const takat = o.yerlesim?.ben.takat.kalan ?? 0;
  const yap = async (is: AyakIsiId) => {
    setSon(null);
    const s = await o.ayakIsiYap(is);
    if (!s.ok) { hap("error"); setSon({ is, metin: t(hataAnahtari(s.hata)), hata: true }); return; }
    hap("success");
    const k = s.deger.komsu;
    setSon({ is, hata: false, metin: [applyParams(t("onl.is.akce"), [isaretli(s.deger.akce)]), k ? applyParams(t("onl.ai.komsu"), [k.ad]) : null].filter(Boolean).join(" · ") });
  };
  return <View>
    <Baslik2 metin={t("onl.ai.baslik")} rtl={rtl} />
    <Text style={{ marginBottom: 10, fontFamily: F.serif, fontSize: 14.5, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t("onl.ai.alt")}</Text>
    <View style={{ gap: 10 }}>
      {AYAK_ISI_IDLERI.map((id) => {
        const x = isler.find((y) => y.is === id);
        if (!x) return null;
        const neden = x.yapildi ? t("onl.hh.ayak_isi_yapildi") : takat < x.takat ? t("onl.is.h.takat") : null;
        const mesgul = o.islem === "ayakIsi";
        const kazanc = x.tanisik ? t("onl.ai.tanisik") : x.beceri ? t("onl.beceri." + x.beceri) : x.nam ? t("onl.nam." + x.nam) : null;
        return <Cerceve key={id} ic={{ padding: 12, gap: 10 }}>
          <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
            <Madalyon icon={IKON[id]} size={44} aktif={!neden} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.display, fontSize: 15.5, lineHeight: 21, color: neden ? C.parchmentMuted : C.parchment, textAlign: hiza(rtl) }}>{t("onl.ai." + id)}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) }}>{t(`onl.ai.${id}.d`)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${t("onl.ai." + id)}. ${applyParams(t("onl.is.takatBedel"), [x.takat])}${neden ? ". " + neden : ""}`}
              accessibilityState={{ disabled: !!neden, busy: mesgul }} disabled={!!neden || mesgul} onPress={() => { hap("tap"); void yap(id); }}
              style={({ pressed }) => ({ minWidth: 84, minHeight: 48, borderRadius: 8, borderWidth: 1.5, borderColor: neden ? ONL.frame : C.goldBright, backgroundColor: pressed ? "rgba(201,162,78,0.3)" : "rgba(201,162,78,0.14)", alignItems: "center", justifyContent: "center", paddingHorizontal: 6, opacity: neden ? 0.55 : 1 })}>
              <Text style={{ fontFamily: F.display, fontSize: 13.5, color: C.goldBright }}>{t("onl.is.yap")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <GameIcon name="flame" size={11} color={C.emberSoft} />
                <Text style={{ fontFamily: F.display, fontSize: 12, color: C.parchmentDim }}>{x.takat}</Text>
              </View>
            </Pressable>
          </View>
          <View style={{ flexDirection: yon(rtl), flexWrap: "wrap", gap: 6 }}>
            <Rozet icon="coins" metin={applyParams(t("onl.is.akce"), [isaretli(x.akce)])} renk={C.goldBright} />
            {kazanc ? <Rozet icon={x.tanisik ? "family" : "star"} metin={kazanc} /> : null}
          </View>
          {son?.is === id ? <Bant tur={son.hata ? undefined : "bilgi"} metin={son.metin} rtl={rtl} /> : neden ? <Bant tur="bilgi" metin={neden} rtl={rtl} /> : null}
        </Cerceve>;
      })}
    </View>
  </View>;
}
