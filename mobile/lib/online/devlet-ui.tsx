// Bağımsız devlet paneli: herkese açık durum ve yemin; devletin beyine ad, halk vergisi, Moğol tutumu, Sultanla barış,
// divan üyeleri ve tanınma. Kurallar sunucuda (online-server/src/siyaset/devlet.ts); istemci yalnız niyet gönderir.
// Oyuncu kimliği (`kisi`) yalnız istek gövdesinde kullanılır, ekrana ve erişilebilirlik etiketine yazılmaz.
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { applyParams } from "../i18n";
import { C, F } from "../theme";
import { Cerceve, CizgiDugme, ONL, hiza, yon } from "./ui";
import { Secenekler, ayFarki } from "./toplum-ui";
import { Baslik2 } from "./yasam-ui";
import type { DevletGorunumu } from "./siyaset-veri";
import { AltBaslik, IkiAdim, Not, Satir, type SiyasetBaglam } from "./siyaset-ui";

const AD_KALIBI = /^[\p{L}\p{N}][\p{L}\p{N} '\u2019-]*[\p{L}\p{N}]$/u;
const DIVAN_EN_COK = 5;
const isaretli = (n: number) => (n > 0 ? `+${n}` : String(n));

export function DevletPaneli({ s, b, beyMi, haracPayi, beylikler, beylikAdi }: { s: DevletGorunumu; b: SiyasetBaglam; beyMi: boolean; haracPayi: number; beylikler: string[]; beylikAdi: (id: string) => string }) {
  const { t, rtl, durum, mesgul, islem } = b;
  const etkin = s.sultan !== "sultanligaDondu";
  const yemin = s.yemin.benim ?? null;
  const taninmaMetni = applyParams(t("onl.dv.taninma." + s.taninma), [s.taninmaTalep ? beylikAdi(s.taninmaTalep.hedef) : ""]);
  return <>
    <Baslik2 metin={t(etkin ? "onl.dv.baslik" : "onl.dv.eskiBaslik")} rtl={rtl} />
    <Cerceve ic={{ padding: 12, gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 17, color: C.parchment, textAlign: hiza(rtl) }}>{s.ad}</Text>
      <Satir rtl={rtl} sol={t("onl.dv.bey")} sag={s.bey.ad} />
      <Satir rtl={rtl} sol={t("onl.dv.kurulus")} sag={ayFarki(t, s.kurulusAy, durum.ay)} />
      <Satir rtl={rtl} sol={t("onl.dv.vergi")} sag={t("onl.sy.vergi." + s.vergiOrani)} />
      <Satir rtl={rtl} sol={t("onl.dv.mogol")} sag={t("onl.dv.mogol." + s.mogol)} />
      <Satir rtl={rtl} sol={t("onl.dv.sultan")} sag={t("onl.dv.sultan." + s.sultan)} />
      <Satir rtl={rtl} sol={t("onl.dv.taninma")} sag={taninmaMetni} />
      <Satir rtl={rtl} sol={t("onl.dv.divan")} sag={s.divan.length ? s.divan.map((x) => x.ad).join(", ") : t("onl.dv.divanBos")} />
    </Cerceve>
    <Cerceve ic={{ padding: 12, gap: 8 }}>
      <AltBaslik rtl={rtl} metin={t("onl.dv.yemin")} />
      <Not rtl={rtl} metin={t("onl.dv.yeminNot")} />
      <Not rtl={rtl} kucuk renk={C.goldBright} metin={applyParams(t("onl.dv.yeminSayi"), [s.yemin.bagli, s.yemin.tarafsiz])} />
      {yemin ? <Not rtl={rtl} renk={C.sage} metin={applyParams(t("onl.dv.yeminSimdi"), [t("onl.dv.yemin." + yemin)])} /> : null}
      <View style={{ flexDirection: yon(rtl), gap: 8 }}>
        {(["bagli", "tarafsiz"] as const).map((x) => <View key={x} style={{ flex: 1 }}>
          <CizgiDugme etiket={t("onl.dv.yemin." + x)} icon={x === "bagli" ? "banner" : "scales"} rtl={rtl} kucuk kapali={mesgul || yemin === x} onPress={() => islem({ islem: "devletYemin", deger: x }, t("onl.dv.yeminOldu"))} />
        </View>)}
      </View>
    </Cerceve>
    {beyMi ? <BeyKararlari s={s} b={b} etkin={etkin} haracPayi={haracPayi} beylikler={beylikler} beylikAdi={beylikAdi} /> : null}
  </>;
}

function BeyKararlari({ s, b, etkin, haracPayi, beylikler, beylikAdi }: { s: DevletGorunumu; b: SiyasetBaglam; etkin: boolean; haracPayi: number; beylikler: string[]; beylikAdi: (id: string) => string }) {
  const { t, rtl, kurallar: K, mesgul, islem } = b;
  const [ad, setAd] = useState(s.ad);
  const [vergi, setVergi] = useState<string | null>(null);
  const [mogol, setMogol] = useState<"harac" | "diren" | null>(null);
  const [aday, setAday] = useState<string | null>(null);
  const [hedef, setHedef] = useState<string | null>(null);
  const yonet = (govde: Record<string, unknown>, mesaj: string) => islem({ islem: "devletYonet", ...govde }, mesaj);
  const adTemiz = ad.trim().replace(/\s+/g, " ");
  const adUygun = adTemiz.length >= 3 && adTemiz.length <= 32 && AD_KALIBI.test(adTemiz);
  const vSec = vergi ?? String(s.vergiOrani);
  const vi = Number(vSec);
  const mSec = mogol ?? s.mogol;
  const adaylar = s.divanAdaylari ?? [];
  const adaySec = adaylar.find((x) => x.kisi === aday) ?? null;
  const gelen = s.taninmaGelen.filter((x) => !x.yanitlandi);
  const blok = { gap: 8, paddingTop: 10, borderTopWidth: 1, borderColor: C.border } as const;
  return <>
    <Baslik2 metin={t("onl.dv.kararlar")} rtl={rtl} />
    <Cerceve aktif ic={{ padding: 12, gap: 12 }}>
      <View style={{ gap: 8 }}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.adBaslik")} />
        <TextInput value={ad} onChangeText={setAd} maxLength={32} accessibilityLabel={t("onl.dv.adBaslik")} placeholder={t("onl.dv.adBaslik")} placeholderTextColor={C.parchmentMuted}
          style={{ minHeight: 46, borderWidth: 1, borderColor: ONL.frameHi, borderRadius: 8, paddingHorizontal: 11, color: C.parchment, backgroundColor: ONL.cipZemin, fontFamily: F.serif, fontSize: 15, textAlign: hiza(rtl) }} />
        <Not rtl={rtl} kucuk renk={adUygun ? C.parchmentMuted : C.ember} metin={t("onl.dv.adKural")} />
        <CizgiDugme etiket={t("onl.dv.adKaydet")} icon="scroll" rtl={rtl} kucuk kapali={mesgul || !adUygun || adTemiz === s.ad} onPress={() => yonet({ tur: "ad", ad: adTemiz }, t("onl.dv.adOldu"))} />
      </View>

      {etkin ? <View style={blok}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.vergi")} />
        <Not rtl={rtl} kucuk metin={t("onl.dv.vergiAlt")} />
        <Secenekler secenekler={["0", "1", "2", "3", "4"]} secili={vSec} onSec={setVergi} etiket={(x) => t("onl.sy.vergi." + x)} />
        {K ? <Not rtl={rtl} kucuk renk={C.goldDim} metin={applyParams(t("onl.sy.vergiEtki"), [K.vergi.carpan[vi] ?? 1, isaretli(K.vergi.moral[vi] ?? 0), isaretli(K.vergi.mesruiyet[vi] ?? 0)])} /> : null}
        <CizgiDugme etiket={t("onl.dv.kaydet")} icon="coins" rtl={rtl} kucuk kapali={mesgul || vi === s.vergiOrani} onPress={() => yonet({ tur: "vergi", deger: vi }, t("onl.dv.vergiOldu"))} />
      </View> : null}

      {etkin ? <View style={blok}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.mogol")} />
        <Secenekler secenekler={["harac", "diren"] as const} secili={mSec} onSec={setMogol} etiket={(x) => t("onl.dv.mogol." + x)} />
        <Not rtl={rtl} kucuk renk={C.goldDim} metin={applyParams(t(`onl.dv.mogol.${mSec}.alt`), [Math.round(haracPayi * 100)])} />
        <CizgiDugme etiket={t("onl.dv.kaydet")} icon="scroll" rtl={rtl} kucuk kapali={mesgul || mSec === s.mogol} onPress={() => yonet({ tur: "mogol", deger: mSec }, t("onl.dv.karar"))} />
      </View> : null}

      <View style={blok}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.sultan")} />
        <Not rtl={rtl} metin={t("onl.dv.sultan." + s.sultan)} />
        {s.sultan === "bagimsiz" ? <>
          {s.sultanSonuc === "ret" ? <Not rtl={rtl} kucuk renk={C.ember} metin={t("onl.dv.sultanRet")} /> : null}
          <IkiAdim etiket={t("onl.dv.barisIste")} icon="handshake" yikici={false} rtl={rtl} kapali={mesgul} uyari={t("onl.dv.barisUyari")} onayla={t("onl.dv.barisIste")} vazgec={t("onl.sy.vazgec")}
            onPress={() => yonet({ tur: "sultanBaris" }, t("onl.dv.barisGitti"))} />
        </> : null}
      </View>

      <View style={blok}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.divan")} />
        <Not rtl={rtl} kucuk metin={t("onl.dv.divanAlt")} />
        {s.divan.map((x, i) => x.kisi ? <IkiAdim key={x.kisi} etiket={applyParams(t("onl.dv.divanCikar"), [x.ad])} rtl={rtl} kapali={mesgul} uyari={applyParams(t("onl.dv.divanCikarUyari"), [x.ad])} onayla={applyParams(t("onl.dv.divanCikar"), [x.ad])} vazgec={t("onl.sy.vazgec")}
          onPress={() => yonet({ tur: "divanCikar", kisi: x.kisi }, applyParams(t("onl.dv.divanCikti"), [x.ad]))} /> : <Not key={i} rtl={rtl} metin={x.ad} />)}
        {s.divan.length >= DIVAN_EN_COK ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.dv.divanDolu")} />
          : !adaylar.length ? <Not rtl={rtl} kucuk renk={C.parchmentMuted} metin={t("onl.dv.divanAdayYok")} /> : <>
            <Secenekler secenekler={adaylar.map((x) => x.kisi)} secili={adaySec?.kisi ?? null} onSec={setAday} etiket={(x) => adaylar.find((k) => k.kisi === x)?.ad ?? "—"} />
            <CizgiDugme etiket={t("onl.dv.divanEkle")} icon="family" rtl={rtl} kucuk kapali={mesgul || !adaySec} onPress={() => { if (adaySec) yonet({ tur: "divanEkle", kisi: adaySec.kisi }, applyParams(t("onl.dv.divanEklendi"), [adaySec.ad])); }} />
          </>}
      </View>

      <View style={blok}>
        <AltBaslik rtl={rtl} metin={t("onl.dv.taninma")} />
        <Not rtl={rtl} kucuk metin={t("onl.dv.taninmaNot")} />
        {gelen.map((x) => <View key={x.istekId} style={{ gap: 7 }}>
          <Not rtl={rtl} renk={C.parchment} metin={applyParams(t("onl.dv.taninmaGelen"), [x.ad])} />
          <IkiAdim etiket={t("onl.dv.taninmaKabul")} icon="star" yikici={false} rtl={rtl} kapali={mesgul} uyari={applyParams(t("onl.dv.taninmaKabulUyari"), [x.ad])} onayla={t("onl.dv.taninmaKabul")} vazgec={t("onl.sy.vazgec")}
            onPress={() => yonet({ tur: "taninmaYanit", kaynakBolge: x.bolge, istekId: x.istekId, karar: "kabul" }, t("onl.dv.karar"))} />
          <CizgiDugme etiket={t("onl.siyaset.ittifakRet")} rtl={rtl} kucuk kapali={mesgul} onPress={() => yonet({ tur: "taninmaYanit", kaynakBolge: x.bolge, istekId: x.istekId, karar: "ret" }, t("onl.dv.karar"))} />
        </View>)}
        {s.taninma === "taninmadi" ? <>
          {s.taninmaTalep?.sonuc === "ret" ? <Not rtl={rtl} kucuk renk={C.ember} metin={applyParams(t("onl.dv.taninmaRet"), [beylikAdi(s.taninmaTalep.hedef)])} /> : null}
          <Not rtl={rtl} metin={t("onl.dv.taninmaHedef")} />
          <Secenekler secenekler={beylikler} secili={hedef} onSec={setHedef} etiket={beylikAdi} />
          <CizgiDugme etiket={t("onl.dv.taninmaIste")} icon="scroll" rtl={rtl} kucuk kapali={mesgul || !hedef} onPress={() => { if (hedef) yonet({ tur: "taninma", hedefBolge: hedef }, t("onl.dv.taninmaGitti")); }} />
        </> : <Not rtl={rtl} metin={applyParams(t("onl.dv.taninma." + s.taninma), [s.taninmaTalep ? beylikAdi(s.taninmaTalep.hedef) : ""])} />}
      </View>
    </Cerceve>
  </>;
}
