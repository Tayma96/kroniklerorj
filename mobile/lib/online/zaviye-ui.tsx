// Topluluk ekranının kişi seçimli bölümleri: zaviye (kuruluş, davet, üyeler, kasa, arma, ahi başı oyu) ve kişi seçici.
// Oyuncu kimliği (o123) hiçbir yerde gösterilmez ya da yazdırılmaz; kişi listeden adıyla seçilir. Kural sayıları
// sunucudan (`zaviye.kurallar`); sonucu sunucu belirler.
import { useEffect, useMemo, useState } from "react";
import { View, Text, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { useI18n, applyParams } from "../i18n";
import { C, F } from "../theme";
import { DesignPressable as Pressable } from "../design-pressable";
import { hap } from "../haptics";
import { Cerceve, CizgiDugme, Madalyon, hiza, yon } from "./ui";
import { Baslik2, KisiYuzu, Rozet } from "./yasam-ui";
import { Secenekler } from "./toplum-ui";
import { AdetSecici } from "./tezgah-ui";
import { hataAnahtari } from "./hata";
import { IkiAdim } from "./siyaset-ui";
import { meslekYaz } from "./metin";
import { ayTakvimi } from "./ek-istemci";
import { ucgenOyunculari } from "./ucgen-veri";
import { useToplum } from "./toplum-durum";
import type { SaatOzeti, YerlesimDurumu } from "./protokol";
import { oyuncuKimligiMi, type GelenYaniti, type ToplulukDurumu, type ZaviyeGorunumu, type ZaviyeIstegi } from "./toplum-veri";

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

const SEKILLER = ["kalkan", "hilal", "yildiz", "lale", "ok", "cark"] as const;
const RENKLER = ["al", "lacivert", "yesil", "altin", "siyah", "beyaz"] as const;
/** Sunucu lonca-grup.ts ZAVIYE_KURALLARI; yanıt göndermezse aynı değerler. */
const KURAL = { uye: { enAz: 3, enCok: 30 }, yas: 16, kurulusBedeli: 20, davetSure: 4, yatirEnCok: 200, verAylik: 50, verKidem: 2 };
export const zaviyeKurallari = (z: ToplulukDurumu["zaviye"]) => ({ ...KURAL, ...(z.kurallar ?? {}) });

export function ZaviyeBolumu({ z, y, mesgul, eylem }: {
  z: ToplulukDurumu["zaviye"]; y: YerlesimDurumu | null; mesgul: boolean; eylem: (islem: ZaviyeIstegi["islem"], ek?: Partial<ZaviyeIstegi>, mesaj?: string) => void;
}) {
  const { t, rtl } = useI18n();
  const kisiler = useSecilirKisiler(y);
  const k = zaviyeKurallari(z);
  const satir = { fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) } as const;
  return <>
    <Baslik2 metin={t("onl.topluluk.zaviye.baslik")} rtl={rtl} />
    {z.davetler.map((d) => <Cerceve key={d.id} aktif ic={{ padding: 11, gap: 8 }}>
      <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment, textAlign: hiza(rtl) }}>{applyParams(t("onl.topluluk.zaviye.davet"), [d.ad, d.uyeSayisi])}</Text>
      <View style={{ flexDirection: yon(rtl), gap: 7 }}>
        <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.topluluk.zaviye.katil")} icon="check" rtl={rtl} kucuk kapali={mesgul} onPress={() => eylem("katil", { zaviye: d.id })} /></View>
        <View style={{ flex: 1 }}><CizgiDugme etiket={t("onl.topluluk.zaviye.reddet")} icon="x" rtl={rtl} kucuk kapali={mesgul} onPress={() => eylem("reddet", { zaviye: d.id })} /></View>
      </View>
    </Cerceve>)}
    {z.benim ? <Benim b={z.benim} z={z} kisiler={kisiler} saat={y?.saat ?? null} para={y?.ben.para ?? null} benId={y?.ben.id ?? ""} mesgul={mesgul} eylem={eylem} />
      : <Kurulus kurallar={k} yas={y?.ben.yas ?? null} para={y?.ben.para ?? null} mesgul={mesgul} eylem={eylem} />}
    <Baslik2 metin={t("onl.topluluk.zaviye.kasabalar")} rtl={rtl} />
    {z.kasabada.length ? <Cerceve ic={{ paddingVertical: 2, paddingHorizontal: 12 }}>
      {z.kasabada.map((x, i) => <View key={x.id} style={{ minHeight: 44, justifyContent: "center", gap: 2, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderColor: C.border }}>
        <Text style={{ fontFamily: F.display, fontSize: 14, color: C.parchment, textAlign: hiza(rtl) }}>{x.ad}</Text>
        <Text style={satir}>{applyParams(t("onl.zv.kasabaSatir"), [x.uyeSayisi, t("onl.topluluk.zaviye.durum." + x.durum)])}{x.ahiBasi ? ` · ${applyParams(t("onl.topluluk.zaviye.ahi"), [x.ahiBasi])}` : ""}</Text>
      </View>)}
    </Cerceve> : <Text style={{ ...satir, color: C.parchmentMuted }}>{t("onl.zv.kasabaYok")}</Text>}
  </>;
}

function Arma({ sekil, renk, onSekil, onRenk }: { sekil: string; renk: string; onSekil: (s: string) => void; onRenk: (s: string) => void }) {
  const { t, rtl } = useI18n();
  const b = { fontFamily: F.display, fontSize: 13, color: C.goldBright, textAlign: hiza(rtl) } as const;
  return <>
    <Text style={b}>{t("onl.topluluk.zaviye.sekil")}</Text>
    <Secenekler secenekler={SEKILLER} secili={sekil as (typeof SEKILLER)[number]} onSec={onSekil} etiket={(v) => t("onl.topluluk.zaviye.sekil." + v)} />
    <Text style={b}>{t("onl.topluluk.zaviye.renk")}</Text>
    <Secenekler secenekler={RENKLER} secili={renk as (typeof RENKLER)[number]} onSec={onRenk} etiket={(v) => t("onl.topluluk.zaviye.renk." + v)} />
  </>;
}

function Kurulus({ kurallar, yas, para, mesgul, eylem }: { kurallar: typeof KURAL; yas: number | null; para: number | null; mesgul: boolean; eylem: (islem: ZaviyeIstegi["islem"], ek?: Partial<ZaviyeIstegi>) => void }) {
  const { t, rtl } = useI18n();
  const [ad, setAd] = useState("");
  const [sekil, setSekil] = useState("kalkan");
  const [renk, setRenk] = useState("al");
  const neden = yas !== null && yas < kurallar.yas ? applyParams(t("onl.zv.kurKapali.yas"), [kurallar.yas])
    : para !== null && para < kurallar.kurulusBedeli ? applyParams(t("onl.zv.kurKapali.akce"), [kurallar.kurulusBedeli, para]) : null;
  const adEksik = ad.trim().length < 3;
  return <Cerceve ic={{ padding: 12, gap: 8 }}>
    <Text style={{ fontFamily: F.serif, color: C.parchmentDim, fontSize: 13.5, lineHeight: 19, textAlign: hiza(rtl) }}>{t("onl.topluluk.zaviye.kurAciklama")}</Text>
    {neden ? null : <>
      <TextInput value={ad} onChangeText={setAd} maxLength={28} placeholder={t("onl.topluluk.zaviye.ad")} accessibilityLabel={t("onl.topluluk.zaviye.ad")} placeholderTextColor={C.parchmentMuted}
        style={{ minHeight: 48, borderWidth: 1, borderColor: C.goldDim, borderRadius: 8, color: C.parchment, paddingHorizontal: 10, textAlign: hiza(rtl), fontFamily: F.display, fontSize: 15 }} />
      <Arma sekil={sekil} renk={renk} onSekil={setSekil} onRenk={setRenk} />
    </>}
    <CizgiDugme etiket={t("onl.topluluk.zaviye.kur")} icon="flag" rtl={rtl} kapali={mesgul || !!neden || adEksik} onPress={() => eylem("kur", { ad: ad.trim(), sekil, renk })} />
    {neden || adEksik ? <Text style={{ fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentMuted, textAlign: hiza(rtl) }}>{neden ?? t("onl.zv.kurKapali.ad")}</Text> : null}
  </Cerceve>;
}

function Benim({ b, z, kisiler, saat, para, benId, mesgul, eylem }: {
  b: ZaviyeGorunumu; z: ToplulukDurumu["zaviye"]; kisiler: SecilirKisi[]; saat: SaatOzeti | null; para: number | null; benId: string; mesgul: boolean;
  eylem: (islem: ZaviyeIstegi["islem"], ek?: Partial<ZaviyeIstegi>, mesaj?: string) => void;
}) {
  const { t, rtl, lang } = useI18n();
  const k = zaviyeKurallari(z);
  const yonetici = b.rolum === "yonetici";
  const kuruluyor = b.durum === "kuruluyor";
  const kasa = b.kasa ?? 0;
  const [yatir, setYatir] = useState(10);
  const [ver, setVer] = useState(10);
  const [alan, setAlan] = useState("");
  const [davetli, setDavetli] = useState("");
  const [cikan, setCikan] = useState("");
  const [aday, setAday] = useState(b.oyum ?? "");
  const [sekil, setSekil] = useState(b.arma.sekil);
  const [renk, setRenk] = useState(b.arma.renk);
  const digerleri: SecilirKisi[] = b.uyeler.filter((u) => u.id !== benId).map((u) => ({ id: u.id, ad: u.ad, dost: false }));
  const uyeler = new Set(b.uyeler.map((u) => u.id));
  const davetliler = new Set((b.davetler ?? []).map((d) => d.id));
  const cagrilabilir = kisiler.filter((x) => !uyeler.has(x.id) && !davetliler.has(x.id));
  const dolu = b.uyeSayisi + davetliler.size >= b.sinir.enCok;
  const adi = (id: string | null) => (id === null ? t("onl.zv.kasa") : id === benId ? t("onl.zv.sen") : b.uyeler.find((u) => u.id === id)?.ad ?? kisiler.find((x) => x.id === id)?.ad ?? t("onl.zv.eskiUye"));
  const tarih = (ay: number) => { if (!saat) return ""; const x = ayTakvimi(ay, saat); return applyParams(t("onl.kr.tarih"), [x.yil, x.ay]); };
  const kidemli = (id: string) => { const u = b.uyeler.find((x) => x.id === id); return !u || !saat || saat.oyunAyi - u.katilis >= k.verKidem; };
  const satir = { fontFamily: F.serif, fontSize: 13, lineHeight: 18, color: C.parchmentDim, textAlign: hiza(rtl) } as const;
  const alt = { fontFamily: F.display, fontSize: 13.5, color: C.goldBright, textAlign: hiza(rtl), marginTop: 4 } as const;
  const yatirCok = Math.min(k.yatirEnCok, para ?? k.yatirEnCok);
  const verCok = Math.min(k.verAylik, kasa);
  return <Cerceve ic={{ padding: 12, gap: 9 }}>
    <View style={{ flexDirection: yon(rtl), alignItems: "center", gap: 9 }}>
      <Madalyon icon="flag" size={40} aktif />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.display, color: C.goldBright, fontSize: 15.5, textAlign: hiza(rtl) }}>{b.ad}</Text>
        <Text style={satir}>{applyParams(t("onl.topluluk.zaviye.uyeSayisi"), [b.uyeSayisi, b.sinir.enCok])} · {t("onl.topluluk.zaviye.durum." + b.durum)}</Text>
      </View>
    </View>
    <Text style={satir}>{applyParams(t("onl.topluluk.zaviye.ahi"), [b.ahiBasi?.ad ?? t("onl.topluluk.zaviye.bos")])}</Text>

    <Text accessibilityRole="header" style={alt}>{t("onl.topluluk.zaviye.uyeler")}</Text>
    {b.uyeler.map((u, i) => <View key={u.id} style={{ minHeight: 44, flexDirection: yon(rtl), alignItems: "center", gap: 10, paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderColor: C.border }}>
      <KisiYuzu id={u.id} ad={u.ad} boyut={34} oyuncu ben={u.id === benId} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 15, lineHeight: 20, color: C.parchment, textAlign: hiza(rtl) }}>{u.ad}</Text>
        <Text style={satir}>{[t("onl.topluluk.zaviye.rol." + u.rol), u.meslek ? meslekYaz(u.meslek, lang) : t("onl.tp.meslekYok")].join(" · ")}</Text>
      </View>
      {u.oy ? <Rozet icon="scroll" metin={applyParams(t("onl.zv.uyeOy"), [u.oy])} /> : null}
    </View>)}
    {b.davetler?.length ? <Text style={satir}>{applyParams(t("onl.topluluk.zaviye.bekleyenDavet"), [b.davetler.map((x) => x.ad).join(" · ")])}</Text> : null}
    {b.ustaCirak?.map((x, i) => <Text key={i} style={satir}>{applyParams(t("onl.zv.ustaCirak"), [adi(x.usta), adi(x.cirak)])}{x.meslek ? ` · ${meslekYaz(x.meslek, lang)}` : ""}</Text>)}

    {yonetici ? <>
      <Text accessibilityRole="header" style={alt}>{t("onl.zv.davetBaslik")}</Text>
      {dolu ? <Text style={satir}>{t("onl.zv.profilDolu")}</Text> : <>
        <Text style={satir}>{applyParams(t("onl.zv.davetNot"), [k.davetSure])}</Text>
        <KisiSecici kisiler={cagrilabilir} secili={davetli} onSec={setDavetli} />
        {cagrilabilir.length ? <CizgiDugme etiket={t("onl.topluluk.zaviye.davetEt")} icon="user-plus" rtl={rtl} kapali={mesgul || !cagrilabilir.some((x) => x.id === davetli)}
          onPress={() => { eylem("davet", { hedef: davetli }, "onl.zv.davetEdildi"); setDavetli(""); }} /> : null}
      </>}
    </> : null}

    <Text accessibilityRole="header" style={alt}>{applyParams(t("onl.topluluk.zaviye.kasa"), [kasa])}</Text>
    {kuruluyor ? <Text style={satir}>{applyParams(t("onl.zv.kuruluyorKapali"), [b.sinir.enAz, b.uyeSayisi])}</Text> : <>
      {yatirCok >= 1 ? <>
        <AdetSecici etiket={t("onl.kt.akce")} deger={Math.min(yatir, yatirCok)} cok={yatirCok} onDegis={setYatir} rtl={rtl} t={t} />
        <CizgiDugme etiket={t("onl.topluluk.zaviye.yatir")} icon="arrow-down-to-line" rtl={rtl} kucuk kapali={mesgul} onPress={() => eylem("yatir", { tutar: Math.min(yatir, yatirCok) }, "onl.zv.yatirildi")} />
      </> : <Text style={satir}>{t("onl.kt.akceYok")}</Text>}
      {yonetici && digerleri.length && verCok >= 1 ? <>
        <Text accessibilityRole="header" style={alt}>{t("onl.zv.verBaslik")}</Text>
        <Text style={satir}>{applyParams(t("onl.zv.verNot"), [k.verAylik, k.verKidem])}</Text>
        <KisiSecici kisiler={digerleri} secili={alan} onSec={setAlan} ipucu={false} kilit={(id) => (kidemli(id) ? null : t(hataAnahtari("kidem_yetersiz")))} />
        <AdetSecici etiket={t("onl.kt.akce")} deger={Math.min(ver, verCok)} cok={verCok} onDegis={setVer} rtl={rtl} t={t} />
        <CizgiDugme etiket={t("onl.topluluk.zaviye.ver")} icon="hand-coins" rtl={rtl} kucuk kapali={mesgul || !digerleri.some((x) => x.id === alan)} onPress={() => eylem("ver", { hedef: alan, tutar: Math.min(ver, verCok) }, "onl.zv.verildi")} />
      </> : null}
      {b.kasaDefteri?.length ? <>
        <Text accessibilityRole="header" style={alt}>{t("onl.zv.kasaDefteri")}</Text>
        {b.kasaDefteri.slice(-5).reverse().map((h, i) => <Text key={h.ay + h.kim + i} style={satir}>{applyParams(t("onl.topluluk.zaviye.defter"), [tarih(h.ay), adi(h.alan === null ? h.kim : null), adi(h.alan), h.tutar])}</Text>)}
      </> : null}
      {yonetici ? <>
        <Text accessibilityRole="header" style={alt}>{t("onl.topluluk.zaviye.arma")}</Text>
        <Arma sekil={sekil} renk={renk} onSekil={setSekil} onRenk={setRenk} />
        <CizgiDugme etiket={t("onl.topluluk.zaviye.armaKaydet")} icon="shield" rtl={rtl} kucuk kapali={mesgul || (sekil === b.arma.sekil && renk === b.arma.renk)} onPress={() => eylem("arma", { sekil, renk })} />
      </> : null}
      <Text accessibilityRole="header" style={alt}>{t("onl.topluluk.zaviye.ahiOyu")}</Text>
      {b.oyEsigi !== undefined ? <Text style={satir}>{applyParams(t("onl.zv.oyDurum"), [b.oyEsigi, b.oyum ? adi(b.oyum) : t("onl.topluluk.zaviye.bos")])}</Text> : null}
      <Secenekler secenekler={b.uyeler.map((u) => u.id)} secili={aday} onSec={setAday} etiket={(id) => b.uyeler.find((u) => u.id === id)?.ad ?? t("onl.zv.eskiUye")} />
      <CizgiDugme etiket={t("onl.topluluk.zaviye.oyVer")} icon="vote" rtl={rtl} kucuk kapali={mesgul || !uyeler.has(aday) || aday === b.oyum} onPress={() => eylem("oy", { hedef: aday }, "onl.zv.oyVerildi")} />
      <Text style={satir}>{t(z.ahiSarti.adayim ? "onl.topluluk.zaviye.oyUygun" : "onl.topluluk.zaviye.oyKapali")}</Text>
    </>}

    {yonetici && digerleri.length ? <>
      <Text accessibilityRole="header" style={alt}>{t("onl.zv.cikarBaslik")}</Text>
      <KisiSecici kisiler={digerleri} secili={cikan} onSec={setCikan} ipucu={false} />
      {digerleri.some((x) => x.id === cikan) ? <IkiAdim etiket={t("onl.topluluk.zaviye.cikar")} uyari={applyParams(t("onl.zv.cikarUyari"), [adi(cikan)])} onayla={t("onl.topluluk.zaviye.cikar")} vazgec={t("onl.zv.vazgec")} rtl={rtl} kapali={mesgul} icon="user-minus"
        onPress={() => { eylem("cikar", { hedef: cikan }, "onl.zv.cikarildi"); setCikan(""); }} /> : null}
    </> : null}
    <IkiAdim etiket={t("onl.topluluk.zaviye.ayril")} uyari={t("onl.zv.ayrilUyari")} onayla={t("onl.topluluk.zaviye.ayril")} vazgec={t("onl.zv.vazgec")} rtl={rtl} kapali={mesgul} icon="log-out" onPress={() => eylem("ayril")} />
  </Cerceve>;
}
