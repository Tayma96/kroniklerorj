// Han odasının üst satırı ve sahnenin altındaki tek bilgi şeridi (salon ve özel masa ortak).
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { hap } from "../haptics";
import { DesignPressable as Pressable } from "../design-pressable";
import { Ok, yon } from "./ui";
import { TabelaAdi } from "./sus-ui";
import { KAPANIS } from "./han-veri";
import { kapanisAnahtari } from "./han-soket";
import { hanHataAnahtari } from "./han-ui";
import { Simge } from "./han-simge";
import { Serit, susturmaMetni } from "./han-sohbet";
import type { HanOda } from "./han-oda";

const GOLGE = { textShadowColor: "rgba(0,0,0,0.95)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } };
function Yuvarlak({ etiket, onPress, children }: { etiket: string; onPress: () => void; children: ReactNode }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={etiket} onPress={() => { hap("tap"); onPress(); }} style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}>
    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,12,6,0.72)", borderWidth: 1, borderColor: "rgba(226,182,90,0.45)" }}>{children}</View>
  </Pressable>;
}

/** Geri · han adı (tabela süsüyle) ve han noktaları · daha fazlası. */
export function OdaBasi({ ust, baslik, alt, sahip, vurgu, rtl, geriEtiket, dahaEtiket, onGeri, onDaha, onBaslik, noktalar }: {
  ust: number; baslik: string; alt: string; sahip?: string; vurgu: string; rtl: boolean; geriEtiket: string; dahaEtiket: string; onGeri: () => void; onDaha: () => void; onBaslik?: () => void;
  noktalar?: { sayi: number; secili: number };
}) {
  return <View style={{ position: "absolute", top: ust, left: 6, right: 6, flexDirection: yon(rtl), alignItems: "flex-start", gap: 4 }}>
    <Yuvarlak etiket={geriEtiket} onPress={onGeri}><Ok ileri={false} rtl={rtl} size={15} color={C.goldBright} /></Yuvarlak>
    <Pressable accessibilityRole={onBaslik ? "button" : "header"} accessibilityLabel={`${baslik}. ${alt}`} disabled={!onBaslik} onPress={() => { hap("tap"); onBaslik?.(); }} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
      <TabelaAdi sahip={sahip} rtl={rtl} esne={false}><Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 18, lineHeight: 23, color: "#FBEBC4", textAlign: "center", ...GOLGE }}>{baslik}</Text></TabelaAdi>
      <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 8 }}>
        <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.serif, fontSize: 13, lineHeight: 17, color: "#E2CD9A", ...GOLGE }}>{alt}</Text>
        {noktalar && noktalar.sayi > 1 ? <View style={{ flexDirection: yon(rtl), gap: 5 }}>{Array.from({ length: noktalar.sayi }, (_, i) => <View key={i} style={{ width: i === noktalar.secili ? 14 : 6, height: 6, borderRadius: 3, backgroundColor: i === noktalar.secili ? vurgu : "rgba(251,235,196,0.45)" }} />)}</View> : null}
      </View>
    </Pressable>
    <Yuvarlak etiket={dahaEtiket} onPress={onDaha}><Simge ad="daha" boyut={20} renk={C.goldBright} /></Yuvarlak>
  </View>;
}

/** Tek şerit: en önemlisi görünür (bağlantı → hata → bilgi → söz isteyen → kilit). Hiçbiri yoksa `kalan`. */
export function DurumSatiri({ oda, onCik, kalan = null }: { oda: HanOda; onCik: () => void; kalan?: ReactNode }) {
  const { d, t, rtl, o, m } = oda, router = useRouter();
  if (!o.profil && o.hazir) return <Serit metin={t("onl.v.profilYok")} rtl={rtl} eylem={t("onl.p.giriseDon")} onEylem={() => router.replace("/online" as never)} />;
  if (d.bag === "kapandi") {
    const atildi = d.kapanis === KAPANIS.atildi;
    return <Serit rtl={rtl} renk="#F3B49A" metin={t(atildi && oda.salon ? "onl.sl.atildi" : d.kapanis === null && d.hata ? hanHataAnahtari(d.hata.kod) : kapanisAnahtari(d.kapanis))} eylem={t(atildi ? "onl.geri" : "onl.han.yenidenBaglan")} onEylem={atildi ? onCik : m.yenidenBaglan} />;
  }
  if (d.bag === "yeniden") return <Serit metin={applyParams(t("onl.han.yenidenBaglaniyor"), [d.deneme])} rtl={rtl} />;
  if (d.hata && !oda.panel) return <Serit rtl={rtl} renk="#F3B49A" metin={d.hata.kod === "susturuldu" ? susturmaMetni(oda) : d.hata.kod === "hiz_siniri" && oda.d.ben?.ozan && oda.sazIstendi() ? t("onl.sl.sazBekle") : oda.hata(d.hata.kod)} eylem={t("onl.kapat")} onEylem={m.hataTemizle} />;
  if (oda.ses.hata) return <Serit rtl={rtl} renk="#F3B49A" metin={t(oda.ses.hata === "izin" ? "onl.ses.izinYok" : hanHataAnahtari(oda.ses.hata))} eylem={t("onl.kapat")} onEylem={oda.ses.hataTemizle} />;
  if (oda.bilgi) return <Serit metin={oda.bilgi} rtl={rtl} />;
  const soz = oda.basBen || oda.hanciBen ? d.ses?.soz.find((p) => p.hesap !== oda.ben) : undefined;
  if (soz) return <Serit ikon="star" rtl={rtl} metin={applyParams(t("onl.sl.sozIstiyor"), [soz.ad])} eylem={oda.bosVar ? t("onl.ses.sozVer") : undefined} onEylem={() => m.sozVer(soz.hesap)} eylem2={t("onl.ses.reddet")} onEylem2={() => m.sozVer(soz.hesap, false)} />;
  const isteyen = oda.basBen ? oda.ozel?.istek[0] : undefined;
  if (isteyen) return <Serit simge="masa" rtl={rtl} metin={applyParams(t("onl.sl.yerIstiyor"), [isteyen.ad])} eylem={oda.bosVar ? t("onl.sl.buyur") : undefined} onEylem={() => m.yerYanit(isteyen.hesap, true)} eylem2={t("onl.sl.simdiDegil")} onEylem2={() => m.yerYanit(isteyen.hesap, false)} />;
  if (oda.susturuldu) return <Serit metin={susturmaMetni(oda)} rtl={rtl} />;
  if (oda.oturuyor && oda.benKesik) return <Serit simge="mikKapali" metin={t(oda.salon ? "onl.sl.kesildin" : "onl.ses.kesildin")} rtl={rtl} />;
  if (oda.masa?.ayar.kilitli && !oda.oturuyor && !oda.hanciBen) return <Serit ikon="shield" metin={t(oda.salon ? "onl.sl.kilitli" : oda.masa.ayar.hk ? "onl.han.hanci.kilitliNot" : "onl.han.kilitliNot")} rtl={rtl} />;
  return <>{kalan}</>;
}
