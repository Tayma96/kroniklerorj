// Yerleşim kroniği (Faz 7, GET /v1/kronik?imlec=): ölüm, devir, oyuncu evliliği ve oyuncu hanesindeki doğum kalıcı
// satırlardır; sayfa sayfa (imleçle) okunur, budanmaz. Satır metni sunucunun {k, p} özetinden çevrilir.
import { useCallback, useEffect, useState } from "react";
import { View, Text } from "react-native";
import { useRouter } from "expo-router";
import Animated from "react-native-reanimated";
import { useI18n, applyParams } from "../../lib/i18n";
import { C, F } from "../../lib/theme";
import { GameIcon } from "../../lib/icons";
import { OnlineYakinda } from "../../lib/online-yakinda";
import { OnlineKapisi } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { Bant, Cerceve, CizgiDugme, GeriDugme, geriGit, giris, hiza, yon } from "../../lib/online/ui";
import { BosKart, OnlineSayfa, SayfaBasi, YerlesimBekle, Yukleniyor, useYerlesimEkrani } from "../../lib/online/yasam-ui";
import { ayTakvimi, ekHataAnahtari, type EkHata } from "../../lib/online/ek-istemci";
import { ozetYaz } from "../../lib/online/metin";
import { KronikKalemPaneli } from "../../lib/online/k4-ui";
import { useHanedanIstemci, type KronikSatiri } from "../../lib/online/hanedan-veri";
import type { Dil } from "../../lib/online/protokol";
import type { Lang } from "../../lib/locale-data";

const GORSEL = require("../../assets/arka/medrese.webp");
const TUR_IKON: Record<string, string> = { olum: "tombstone", devir: "banner", evlilik: "ring", dogum: "baby", esya: "crown", kalem: "lyre", suc: "scales", armagan: "gems" };
/** Kanca partisi 2: ozanın kroniğe yazdığı olay satırı (`p.kalem` yazan, `p.olayAyi` olayın ayı). */
function kalemNotu(s: KronikSatiri, t: (k: string) => string, saat: { oyunAyi: number; yil: number; ay: number }): string | null {
  if (s.tur !== "kalem") return null;
  const yazan = (s.ozet.p.kalem as { ad?: unknown } | undefined)?.ad;
  const oa = typeof s.ozet.p.olayAyi === "number" ? ayTakvimi(s.ozet.p.olayAyi, saat) : null;
  return applyParams(t(oa ? "onl.k4.kk.satir" : "onl.k4.kk.satirKisa"), [typeof yazan === "string" ? yazan : t("onl.k4.kk.ozan"), oa?.yil ?? 0, oa?.ay ?? 0]);
}

function KronikEkran() {
  const router = useRouter();
  const { t, rtl, lang } = useI18n();
  const o = useYerlesimEkrani();
  const y = o.yerlesim;
  const istemci = useHanedanIstemci();
  const [satirlar, setSatirlar] = useState<KronikSatiri[] | null>(null);
  const [imlec, setImlec] = useState(0);
  const [dahaVar, setDahaVar] = useState(false);
  const [hata, setHata] = useState<EkHata | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);

  const yukle = useCallback(async (devam: boolean) => {
    setYukleniyor(true);
    const s = await istemci.kronik(devam ? imlec : 0, lang as Dil);
    setYukleniyor(false);
    if (!s.ok) { setHata(s.hata); return; }
    setHata(null);
    setSatirlar((x) => (devam && x ? [...x, ...s.deger.kronik.filter((r) => !x.some((q) => q.sira === r.sira))] : s.deger.kronik));
    setImlec(s.deger.imlec);
    setDahaVar(s.deger.dahaVar);
  }, [istemci, imlec, lang]);
  useEffect(() => { if (y) void yukle(false); }, [!!y, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!y) return <YerlesimBekle rtl={rtl} t={t} onGiris={() => router.replace("/online")} />;
  return <OnlineSayfa gorsel={GORSEL} oran={0.3} rtl={rtl} t={t}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center" }}>
      <GeriDugme rtl={rtl} etiket={t("onl.geri")} onPress={() => geriGit(router, "/online/karakter")} />
    </View>
    <View style={{ marginTop: 8 }}>
      <SayfaBasi ust={y.yerlesim.ad} baslik={t("onl.kr.baslik")} alt={t("onl.kr.alt")} rtl={rtl} />
    </View>
    <View style={{ marginTop: 14 }}>
      <View style={{ marginBottom: 12 }}><KronikKalemPaneli onYazildi={() => { void yukle(false); }} /></View>
      {hata && !satirlar ? <Bant metin={t(ekHataAnahtari(hata))} rtl={rtl} eylem={t("onl.yenidenDene")} onEylem={() => { void yukle(false); }} />
        : !satirlar ? <Yukleniyor metin={t("onl.kr.yukleniyor")} />
        : !satirlar.length ? <BosKart icon="book" metin={t("onl.kr.bos")} rtl={rtl} />
        : <Cerceve ic={{ paddingVertical: 4 }}>
          {satirlar.map((s, i) => {
            const tk = ayTakvimi(s.ay, y.saat);
            const metin = ozetYaz(s.ozet, t, lang as Lang);
            const kn = kalemNotu(s, t, y.saat);
            const yaldiz = s.tur === "esya" || s.tur === "armagan";
            return <Animated.View key={s.sira} entering={giris(Math.min(i, 10) * 25)} accessible accessibilityLabel={`${applyParams(t("onl.kr.tarih"), [tk.yil, tk.ay])}. ${metin}${kn ? ". " + kn : ""}`}
              style={{ flexDirection: yon(rtl), gap: 10, alignItems: "flex-start", paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: "rgba(201,162,78,0.14)", backgroundColor: yaldiz ? "rgba(243,210,122,0.08)" : undefined }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: yaldiz ? 1.5 : 1, borderColor: yaldiz ? C.goldBright : "rgba(201,162,78,0.5)", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.3)" }}>
                <GameIcon name={TUR_IKON[s.tur] ?? "scroll"} size={15} color={s.tur === "olum" ? C.parchmentMuted : C.goldBright} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: F.display, fontSize: 12, letterSpacing: rtl ? 0 : 1, color: C.gold, textAlign: hiza(rtl) }}>{applyParams(t("onl.kr.tarih"), [tk.yil, tk.ay])}</Text>
                <Text style={{ fontFamily: yaldiz ? F.serifItalic : F.serif, fontSize: 15, lineHeight: 21, color: yaldiz ? C.goldBright : C.parchment, textAlign: hiza(rtl) }}>{metin}</Text>
                {kn ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, lineHeight: 17, color: C.gold, textAlign: hiza(rtl) }}>{kn}</Text> : null}
              </View>
            </Animated.View>;
          })}
        </Cerceve>}
      {hata && satirlar ? <View style={{ marginTop: 10 }}><Bant metin={t(ekHataAnahtari(hata))} rtl={rtl} /></View> : null}
      {dahaVar ? <View style={{ marginTop: 12 }}><CizgiDugme etiket={t("onl.kr.devami")} icon="scroll-open" rtl={rtl} kucuk kapali={yukleniyor} onPress={() => { void yukle(true); }} /></View> : null}
      {satirlar?.length ? <Text style={{ marginTop: 10, fontFamily: F.serifItalic, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{t("onl.kr.not")}</Text> : null}
    </View>
  </OnlineSayfa>;
}

export default function OnlineKronik() {
  return onlineEkranAcik() ? <OnlineKapisi><KronikEkran /></OnlineKapisi> : <OnlineYakinda />;
}
