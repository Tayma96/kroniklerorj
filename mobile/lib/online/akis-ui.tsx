// Çevrimiçi ana sayfanın "Son Gelişmeler" penceresi. Pencere, başlık, satır, çip ve düğmeler tek oyunculuyla ortaktır
// (lib/sayfa/ana/akis-parca.tsx); burada yalnız çevrimiçi akışın davranışı durur: en yenisi altta, yokluğunda olanlar
// ayraçla ayrılır, iş yapıp dönünce satırı sen bakarken düşer.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useIsFocused, useRouter } from "expo-router";
import { applyParams, useI18n } from "../i18n";
import { C, F } from "../theme";
import { MK } from "../mk-sus";
import { useSadeMod } from "../use-sade-mod";
import { useSimdi } from "../use-simdi";
import { AkisAyBasligi, AkisBagi, AkisDugmeleri, AkisPenceresi, AkisSatir, type AkisDugmesi } from "../sayfa/ana/akis-parca";
import { onlineAkis, type OnlineAy, type OnlineSatir } from "./akis-veri";
import { useAkisIzi } from "./akis-izi";
import { useOnline } from "./durum";
import { DuelloSahne } from "./duello-sahne";
import { yerlesimDonus } from "./barinma-veri";
import { sureYaz } from "./barinma-ui";
import { KisiYuzu, yuzBilgisi } from "./yasam-ui";
import type { YerlesimDurumu } from "./protokol";

const GUN_MS = 86_400_000, AY_MS = GUN_MS / 2; // bir oyun ayı 12 saattir (sunucu saat.ts)
/** Dönünce okunacak bu kadar satır varsa akış sondan değil, "Sen yokken" ayracından açılır. */
const YOKKEN_KAYDIR = 5;
/** Başka ekranda yapılan iş, sayfa geri gelince (geçiş bittikten sonra) düşer. */
const DUSME_MS = 420;
/** Ayların üstündeki "Daha eskisi" satırı (AkisBagi dokunma yüksekliği). */
const BAG_H = 44;
const OTURMA_MS = 900;

/** Sayfa arkadayken yeni satır eklenmez; öne gelince birlikte düşer (oyuncu sonucu görür). */
function useOndeki<T>(deger: T): T {
  const odak = useIsFocused(), [gorunen, setGorunen] = useState(deger), ilk = useRef(true);
  useEffect(() => {
    if (!odak) { ilk.current = false; return; }
    if (ilk.current) { setGorunen(deger); return; }
    const z = setTimeout(() => { ilk.current = true; setGorunen(deger); }, DUSME_MS);
    return () => clearTimeout(z);
  }, [odak, deger]);
  return gorunen;
}

export function OnlineAkisi<Id extends string>({ y, dugmeler, onDugme, ust, alt }: { y: YerlesimDurumu; dugmeler: AkisDugmesi<Id>[]; onDugme: (x: AkisDugmesi<Id>) => void; /** Akışın başındaki ince satır (duyuru, etkinlik, makam haberi). */ ust?: ReactNode; alt?: ReactNode }) {
  const { t, rtl, lang } = useI18n(), router = useRouter(), o = useOnline(), sade = useSadeMod(), simdi = useSimdi(60_000);
  const kaydir = useRef<ScrollView>(null), ayracY = useRef<{ ay: number; y: number } | null>(null), ayY = useRef<Record<number, number>>({});
  const iz = useOndeki(useAkisIzi());
  const [acik, setAcik] = useState<ReadonlySet<number>>(() => new Set());
  const isaretler = useMemo(() => new Map(y.ben.tanidiklar.map((k) => [k.id, k.isaret] as const)), [y.ben.tanidiklar]);
  const aylar = useMemo(() => onlineAkis({ y, defter: o.defter, iz, isaretler, acik, t, lang }), [y, o.defter, iz, isaretler, acik, t, lang]);

  // "Sen yokken": geçen açılışta okunan son sıra ile bu açılışın ilk sırası arası.
  const ilkImlec = useRef({ yer: y.yerlesim.id, son: y.imlec });
  if (ilkImlec.current.yer !== y.yerlesim.id) ilkImlec.current = { yer: y.yerlesim.id, son: y.imlec };
  const okunan = o.defterOkunan, yokkenMi = (r: OnlineSatir) => r.key[0] === "o" && !r.benim && okunan >= 0 && r.sira > okunan && r.sira <= ilkImlec.current.son;
  const donus = yerlesimDonus(y);
  const yokken = aylar.reduce((n, a) => n + a.satir.filter((r) => yokkenMi(r)).length, 0);
  const ayrac = yokken || donus ? aylar.flatMap((a) => a.satir).find((r) => yokkenMi(r))?.key ?? null : null;

  // Yeni satır (yaptığın iş) belirir ve akış ona iner; yukarıda okuyan oyuncu yalnız kendi işiyle aşağı alınır.
  const gorulen = useRef<Set<string> | null>(null);
  const anahtarlar = aylar.flatMap((a) => a.satir.map((r) => r.key));
  const hazir = o.defter.length > 0 || y.donusKarti.length > 0 || iz.length > 0;
  if (!gorulen.current && hazir) gorulen.current = new Set(anahtarlar);
  const yeniMi = (key: string) => !sade && key[0] === "i" && !!gorulen.current && !gorulen.current.has(key);
  const sonIz = iz[iz.length - 1]?.no, oncekiIz = useRef(sonIz);
  const dibe = useRef(true); // oyuncu yukarı kaydırdıysa sessiz yenileme onu yerinden etmez
  const sona = (anim: boolean) => kaydir.current?.scrollToEnd({ animated: anim });
  // İlk açılış: okunacak çok şey biriktiyse "Sen yokken" ayracından, yoksa en son satırdan başlar.
  // Yerine oturana kadar satırlar görünmez: baştan sona sıçrama görünmesin (defter gecikirse en çok OTURMA_MS).
  const defterVar = o.defter.length > 0, [oturdu, setOturdu] = useState(false);
  useEffect(() => { const z = setTimeout(() => setOturdu(true), OTURMA_MS); return () => clearTimeout(z); }, []);
  useEffect(() => {
    if (!defterVar) return;
    const z = setTimeout(() => {
      const a = ayracY.current;
      if (a && yokken >= YOKKEN_KAYDIR) { dibe.current = false; kaydir.current?.scrollTo({ y: Math.max(0, (ayY.current[a.ay] ?? 0) + a.y + BAG_H - 8), animated: false }); }
      else sona(false);
      setOturdu(true);
    }, 120);
    return () => clearTimeout(z);
  }, [defterVar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (oncekiIz.current === sonIz) return;
    oncekiIz.current = sonIz; dibe.current = true;
    const z = setTimeout(() => sona(!sade), 80), g = setTimeout(() => { gorulen.current = new Set(anahtarlar); }, 600); // belirme bitmeden görülmüş sayılmaz
    return () => { clearTimeout(z); clearTimeout(g); };
  }, [sonIz]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Oyun ayının gerçek günü: bugün, dün, n gün önce. */
  const gunu = (ay: number): string => {
    const suan = y.saat.simdi + (simdi - o.yerlesimAlindi), bas = y.saat.sonrakiDonum - AY_MS * (y.saat.oyunAyi - ay + 1);
    const gun = (ms: number) => { const d = new Date(ms); return Math.floor((ms - d.getTimezoneOffset() * 60_000) / GUN_MS); };
    const n = gun(suan) - gun(Math.max(bas, bas + AY_MS / 2));
    return n <= 0 ? t("onl.akis.bugun") : n === 1 ? t("onl.akis.dun") : applyParams(t("onl.akis.gunOnce"), [n], lang);
  };
  const git = (yol: string) => router.push(yol as Parameters<typeof router.push>[0]);
  const ta = rtl ? "right" as const : "left" as const;

  const ayCiz = (a: OnlineAy, i: number) => {
    const canli = a.ay === y.saat.oyunAyi, gun = gunu(a.ay), onceki = i ? gunu(aylar[i - 1].ay) : null;
    return <View key={a.ay} onLayout={(e) => { ayY.current[a.ay] = e.nativeEvent.layout.y; }}>
      <AkisAyBasligi yas={a.yas === null ? null : applyParams(t("ana.akis.yas"), [a.yas], lang)} ay={a.ad} canli={canli} rtl={rtl}
        sag={gun !== onceki ? <Text style={{ fontFamily: F.serifItalic, fontSize: 12.5, lineHeight: 17, color: MK.muted }}>{gun}</Text> : undefined} />
      {a.gizli ? <AkisBagi metin={applyParams(t("onl.akis.haber"), [a.gizli], lang)} onPress={() => { dibe.current = false; setAcik((s) => new Set(s).add(a.ay)); }} /> : null}
      {a.satir.map((r) => <Fragment key={r.key}>
        {r.key === ayrac ? <View onLayout={(e) => { ayracY.current = { ay: a.ay, y: e.nativeEvent.layout.y }; }} style={{ flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 9, marginTop: 4, minHeight: donus ? 44 : 26 }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: C.goldBright }}>{donus ? (donus.yokluk.ms >= GUN_MS ? applyParams(t("onl.akis.yoklukGun"), [Math.floor(donus.yokluk.ms / GUN_MS)], lang) : applyParams(t("onl.dn.yokluk"), [sureYaz(donus.yokluk.ms, t)])) : t("onl.akis.yokken")}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: "rgba(243,210,122,0.4)" }} />
          {donus ? <AkisBagi metin={`${t("onl.akis.donus")}  ${rtl ? "‹" : "›"}`} onPress={() => git("/online/donus")} /> : null}
        </View> : null}
        <AkisSatir r={r} canli={canli || yokkenMi(r)} yeni={yeniMi(r.key)} rtl={rtl} lang={lang} soluk={r.soluk} ikili
          git={r.yol ? () => git(r.yol!) : undefined} ipucu={r.yol ? t(r.kisiye ? "onl.ya.kisiyeGit" : "onl.yb.git") : undefined}
          resim={r.yuz ? <KisiYuzu id={r.yuz.id} ad={r.yuz.ad} boyut={26} isaret={r.yuz.isaret} oyuncu={r.yuz.id[0] === "o"} {...yuzBilgisi(o.kisiler, r.yuz.id)} /> : undefined} />
        {r.duello ? <DuelloSahne ozet={r.duello} /> : null}
      </Fragment>)}
      {canli && !a.satir.length && !a.gizli ? <Text style={{ fontFamily: F.serifItalic, fontSize: 14.5, lineHeight: 20, color: MK.muted, textAlign: ta, paddingVertical: 4 }}>{t(o.islem === "olaylar" ? "onl.yukleniyor" : "onl.akis.bos")}</Text> : null}
    </View>;
  };

  return <AkisPenceresi ust={6} baslikSatir={2} baslik={t("flow.recent")} kaydir={kaydir} rtl={rtl} onBoyut={() => { if (dibe.current) sona(false); }}
    onKaydir={(e) => { const n = e.nativeEvent; dibe.current = n.contentOffset.y + n.layoutMeasurement.height > n.contentSize.height - 40; }}
    dugmeler={<AkisDugmeleri items={dugmeler} onSec={onDugme} rtl={rtl} />} ustSatir={ust} alt={alt}>
    <AkisBagi metin={`${t("ana.akis.eski")}  ${rtl ? "‹" : "›"}`} onPress={() => git("/online/kronik")} />
    <View style={{ opacity: oturdu ? 1 : 0 }}>{aylar.map(ayCiz)}</View>
    {o.defterDahaVar ? <AkisBagi metin={t("onl.ya.devami")} kapali={o.islem === "olaylar"} onPress={() => { dibe.current = false; void o.olaylarYukle(true); }} /> : null}
  </AkisPenceresi>;
}
