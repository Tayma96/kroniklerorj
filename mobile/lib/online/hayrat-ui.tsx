// Hayrat ve meydan sofrası (O1): geç oyunda biriken akçenin kasabaya ve yaptırana karşılığı. Bütün bedel ve etkiler
// sunucudan gelir; burada yalnız gösterilir. Hayrat satın almada iki dokunuş (bedel geri alınmaz).
import { useState } from "react";
import { View, Text } from "react-native";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { Cerceve, CizgiDugme, Madalyon, hiza, yon } from "./ui";
import { Baslik2 } from "./yasam-ui";
import type { HayratGorunumu, HayratTuru } from "./toplum-veri";

const HAYRAT_IKON: Record<HayratTuru, string> = { cesme: "bucket", imaret: "bread", fener: "flame" };

export function HayratKarti({ h, ay, para, mesgul, onYaptir, onSofra }: {
  h: HayratGorunumu; ay: number | null; para: number | null; mesgul: boolean; onYaptir: (tur: HayratTuru) => void; onSofra: () => void;
}) {
  const { t, rtl } = useI18n();
  const [onay, setOnay] = useState<HayratTuru | null>(null);
  const yeter = (bedel: number) => para === null || para >= bedel;
  const kucuk = { fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) } as const;
  const kalanAy = ay === null ? 0 : Math.max(0, h.sofra.acilisAy - ay);
  return <>
    <Baslik2 metin={t("onl.hayrat.baslik")} rtl={rtl} />
    <Text style={{ fontFamily: F.serif, fontSize: 14, lineHeight: 20, color: C.parchmentDim, textAlign: hiza(rtl) }}>{applyParams(t("onl.hayrat.alt"), [h.kurallar.gonul])}</Text>
    {h.turler.map((x) => <Cerceve key={x.tur} aktif={x.kademe > 0} ic={{ padding: 12, gap: 9 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <Madalyon icon={HAYRAT_IKON[x.tur]} size={40} aktif={x.kademe > 0} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{t("onl.hayrat.ad." + x.tur)}</Text>
          <Text style={kucuk}>{applyParams(t("onl.hayrat.etki"), [t("onl.topluluk.gosterge." + x.gosterge), h.kurallar.denge])}</Text>
          <Text style={{ ...kucuk, color: C.goldBright }}>{applyParams(t("onl.hayrat.kademe"), [x.kademe, x.enCok])}</Text>
        </View>
      </View>
      {x.bedel === null ? <Text style={{ ...kucuk, color: C.sage }}>{t("onl.hayrat.bitti")}</Text>
        : <CizgiDugme etiket={applyParams(t(onay === x.tur ? "onl.hayrat.emin" : x.kademe > 0 ? "onl.hayrat.buyut" : "onl.hayrat.yaptir"), [x.bedel])} icon="coins" rtl={rtl} kucuk kapali={mesgul || !yeter(x.bedel)}
          onPress={() => { if (onay === x.tur) { setOnay(null); onYaptir(x.tur); } else setOnay(x.tur); }} />}
      {x.bedel !== null && !yeter(x.bedel) ? <Text style={{ ...kucuk, color: C.parchmentMuted }}>{applyParams(t("onl.hayrat.eksik"), [x.bedel - (para ?? 0)])}</Text> : null}
    </Cerceve>)}
    {h.kitabeler.length ? <Cerceve ic={{ padding: 12, gap: 5 }}>
      <Text style={{ fontFamily: F.display, fontSize: 13, color: C.goldBright, textAlign: hiza(rtl) }}>{t("onl.hayrat.kitabe")}</Text>
      {h.kitabeler.map((x, i) => <Text key={x.ad + x.tur + i} style={kucuk}>{applyParams(t("onl.hayrat.kitabeSatir"), [x.ad, t("onl.hayrat.ad." + x.tur), x.kademe])}</Text>)}
    </Cerceve> : null}
    <Cerceve ic={{ padding: 12, gap: 9 }}>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 10 }}>
        <Madalyon icon="amphora" size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.display, fontSize: 15, color: C.parchment, textAlign: hiza(rtl) }}>{t("onl.hayrat.sofra")}</Text>
          <Text style={kucuk}>{applyParams(t("onl.hayrat.sofra.alt"), [h.kurallar.sofraMoral, h.kurallar.sofraGonul])}</Text>
          {h.sofra.son ? <Text style={{ ...kucuk, color: C.parchmentMuted }}>{applyParams(t("onl.hayrat.sofra.son"), [h.sofra.son.ad])}</Text> : null}
        </View>
      </View>
      <CizgiDugme etiket={kalanAy > 0 ? applyParams(t("onl.hayrat.sofra.bekle"), [kalanAy]) : applyParams(t("onl.hayrat.sofra.kur"), [h.sofra.bedel])} icon="bread" rtl={rtl} kucuk
        kapali={mesgul || kalanAy > 0 || !yeter(h.sofra.bedel)} onPress={onSofra} />
      {kalanAy <= 0 && !yeter(h.sofra.bedel) ? <Text style={{ ...kucuk, color: C.parchmentMuted }}>{applyParams(t("onl.hayrat.eksik"), [h.sofra.bedel - (para ?? 0)])}</Text> : null}
    </Cerceve>
  </>;
}
