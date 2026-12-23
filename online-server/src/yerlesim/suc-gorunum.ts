// GET /v1/yeralti görünümü (çevrimiçi suç ve asayiş). İki parça: `gece` (yalnız kişinin kendi işleri, kararları, ortaklığı
// ve ağacı) ve `asayis` (kasabaya açık dosyalar ve kendi katkısı). `asayis` failin kimliğinden, gerçek delilden ve
// fark edilmemiş işten hiçbir şey taşımaz; kapı kapalıysa nedeni `engel` olarak gider.

import { paramYaz } from "./ortak.ts";
import type { Dil } from "../icerik/adlar.ts";
import { agacGorunumu, dugumVar } from "./suc-agac.ts";
import { ambarMallari, ganimetAraligi, isEngeli, isTakati, sucGirisEngeli, sucIzi, sucSansi, sucSayisi, usulEngeli, IS_KURALLARI, ORTAKLIK_SURE_AY, type IsKurulumu } from "./suc.ts";
import {
  CELP_SURE_AY, IZLER, IZ_CEVAPLARI, SUC_AYLIK, SUC_ISLERI, SUC_PLANLARI, TAHTA, USULLER, dosyaAcik, dosyaKimlik, gecedekiGozler, kademeBul,
  kasabaTetikte, ortaklikKimlik, yasayanFailler, type Kademe, type SucDosyasi, type SucIsi, type SucPlani, type Usul,
} from "./suc-dosya.ts";
import { asayisEngeli, ehilMi, hamleDelili, hamleSayisi, izBitti, izCozuldu, kurguIzleri, HAMLE, KURGU } from "./suc-iz.ts";
import { GOZDAGI, IZ_SIL, KARARLAR, SIYRILMA, iadeBedeli, kararEngeli, siyrilmaSansi } from "./suc-karar.ts";
import { aramaSezisi, dereceler, subasiOlasiligi } from "./suc-hukum.ts";
import { sicilGorunumu } from "./suc-sicil.ts";
import { gostergeOku } from "./topluluk-kayit.ts";
import type { Karakter, Kasaba } from "./tipler.ts";

/** Kapanmış dosyadan gösterilen. */
export const KAPANAN_GOSTER = 5;

const kademeSira = (d: number): number => (["soguk", "ilik", "sicak", "kor"] as Kademe[]).indexOf(kademeBul(d));

function planGorunumu(k: Kasaba, kar: Karakter, is: SucIsi, plan: SucPlani, usul: Usul | undefined, ay: number) {
  const x: IsKurulumu = { is, plan, usul, ...(IS_KURALLARI[is].kisi === 2 && usul !== "tek" && usul !== "vekil" ? { ortak: "npc" as const } : {}) };
  return { id: plan, takat: isTakati(is, usul), sans: sucSansi(k, kar, x, ay), iz: sucIzi(k, kar, x, ay), izKademe: kademeBul(sucIzi(k, kar, x, ay).toplam), ganimet: ganimetAraligi(k, x) };
}

/** Bir iş: üç planı (usulsüz) ve açık usullerin her planla dökümü. */
function isGorunumu(k: Kasaba, kar: Karakter, is: SucIsi, ay: number) {
  const engel = isEngeli(k, kar, is, ay) ?? null;
  const iki = IS_KURALLARI[is].kisi === 2;
  const usuller = USULLER.flatMap((u) => {
    const e = usulEngeli(kar, { is, plan: "temkinli", usul: u, ...(iki && u !== "tek" && u !== "vekil" ? { ortak: "npc" as const } : {}) }, ay);
    if (e === "dugum_kapali" || e === "suc_usul_uygun_degil") return [];
    return [{ id: u, engel: e ?? null, planlar: SUC_PLANLARI.map((p) => planGorunumu(k, kar, is, p, u, ay)) }];
  });
  return {
    id: is, engel, kisi: IS_KURALLARI[is].kisi, planlar: SUC_PLANLARI.map((p) => planGorunumu(k, kar, is, p, undefined, ay)), usuller,
    mallar: IS_KURALLARI[is].deger && dugumVar(kar, "yolBilen") ? ambarMallari(k, IS_KURALLARI[is].deger!) : [],
  };
}

function kendiDosyam(k: Kasaba, kar: Karakter, d: SucDosyasi, ay: number) {
  const diger = yasayanFailler(k, d).find((c) => c.o !== kar.o);
  const pay = d.py[kar.o];
  const gidis = kademeSira(d.dl) - kademeSira(d.on);
  return {
    id: dosyaKimlik(d.i), is: d.t, plan: d.pl, usul: d.us ?? null, ay: d.a, durum: d.d, basarili: !!d.b, ganimet: pay ?? null,
    kademe: kademeBul(d.dl), gidis: d.dl > d.on ? "isiniyor" : d.dl < d.on ? "soguyor" : "ayni", kademeFarki: gidis,
    // Kovalayan var mı: sayı ya da ad değil, yalnız "bu ay biri iz sürdü".
    kovalayan: d.sd === ay,
    hukumAy: d.ce !== undefined ? d.ce + CELP_SURE_AY : null,
    ortak: diger ? { id: diger.o, ad: diger.ad } : null,
    // Ortağın kararı hükme dek gizlidir; yalnız kendi kararı döner.
    kararim: d.kr?.[kar.o] ?? null, soz: !!d.sz,
    /** Göz Kulak: subaşının adamları gelecek ay bu işin peşine düşecek mi (düğüm yoksa null). */
    sezi: dugumVar(kar, "gozKulak") && d.d === "acik" ? aramaSezisi(k, d, ay) : null,
    izler: IZLER.filter((_, i) => d.z[i]),
    kararlar: KARARLAR.flatMap((id) => {
      const e = kararEngeli(k, kar, d, id, ay);
      if (e === "yok") return [];
      const bedel = id === "izSil" ? { takat: IZ_SIL.takat, akce: IZ_SIL.akce } : id === "yerineKoy" ? iadeBedeli(kar, pay) : id === "gozdagi" ? { takat: GOZDAGI.takat } : id === "siyril" ? { takat: SIYRILMA.takat } : {};
      return [{ id, engel: e ?? null, bedel, ...(id === "siyril" ? { sans: siyrilmaSansi(kar) } : {}), ...(id === "teslim" ? { derece: dereceler({ ...d, kr: { [kar.o]: "itiraf" } }, [kar.o]).get(kar.o)! } : {}) }];
    }),
  };
}

function acikDosya(d: SucDosyasi, kar: Karakter, ay: number) {
  return {
    id: dosyaKimlik(d.i), is: d.t, ay: d.ka ?? 0, durum: d.d, basarili: !!d.b, kayip: d.g, kademe: kademeBul(d.gd), hukumAy: d.ce !== undefined ? d.ce + CELP_SURE_AY : null,
    izler: d.z.flatMap((z, i) => {
      if (!z) return [];
      const iz = TAHTA[i]!;
      const cevaplar: readonly string[] = iz === "nam" ? [] : IZ_CEVAPLARI[iz];
      return [{
        id: iz, cevaplar: cevaplar.map((id, n) => ({ id, elendi: !!(z[2] & (1 << n)) })), cozuldu: iz !== "nam" && izCozuldu(z), bitti: izBitti(z, i),
        bulanik: iz !== "nam" && !!d.si?.includes(iz), susturuldu: iz === "tanik" && d.gz === 2, ehil: ehilMi(kar, iz), delil: hamleDelili(kar, iz),
      }];
    }),
    kurgu: { izler: kurguIzleri(d), tamam: d.kc !== undefined, denendi: d.ku?.[kar.o] === ay },
    kalanHamle: Math.max(0, HAMLE.aylik - hamleSayisi(d, kar.o, ay)), katkim: d.kt?.[kar.o] ?? 0,
  };
}

export function yeraltiGorunumu(k: Kasaba, kar: Karakter, ay: number, dil: Dil) {
  const su = k.su;
  const benim = (su?.d ?? []).filter((d) => dosyaAcik(d) && d.f.includes(kar.o));
  const goz = gecedekiGozler(k, ay);
  const kisi = (o: string) => ({ id: o, ad: k.kar.get(o)?.ad ?? k.sakin.find((s) => s.o === o)?.ad ?? "" });
  return {
    kasaba: { asayis: gostergeOku(k, "asayis"), tetikte: kasabaTetikte(k, ay), devriye: goz.devriye, nobet: goz.nobet, arama: subasiOlasiligi(k, ay), degisim: su?.as && su.as[0] === ay ? su.as[1] : {} },
    sicil: sicilGorunumu(kar, ay),
    gece: {
      engel: sucGirisEngeli(k, kar, ay) ?? null,
      kalan: Math.max(0, SUC_AYLIK - sucSayisi(kar, ay)),
      aylik: SUC_AYLIK,
      isler: SUC_ISLERI.map((is) => isGorunumu(k, kar, is, ay)),
      dosyalar: benim.map((d) => kendiDosyam(k, kar, d, ay)),
      ortaklik: (su?.or ?? []).filter((o) => o.a === kar.o || o.b === kar.o).map((o) => ({ id: ortaklikKimlik(o.i), durum: o.d, benden: o.a === kar.o, kisi: kisi(o.a === kar.o ? o.b : o.a), plan: o.pl, soz: !!o.sz, bitis: o.ay + ORTAKLIK_SURE_AY,
        // Kurulan ortaklıkta oran işten önce görünür (iki kişinin ortalaması).
        sans: o.d === "kabul" && o.a === kar.o && k.kar.has(o.b) ? sucSansi(k, kar, { is: o.t, plan: o.pl, ortak: k.kar.get(o.b)!, sozlu: !!o.sz }, ay) : null,
      })),
      agac: agacGorunumu(kar),
    },
    asayis: {
      engel: asayisEngeli(kar, ay) ?? null,
      hamle: { takat: HAMLE.takat, aylik: HAMLE.aylik, kurguTakat: KURGU.takat },
      dosyalar: (su?.d ?? []).filter((d) => d.d === "acik" || d.d === "celp").sort((a, b) => b.gd - a.gd || a.i - b.i).map((d) => acikDosya(d, kar, ay)),
      kapanan: (su?.d ?? []).filter((d) => !dosyaAcik(d)).slice(-KAPANAN_GOSTER).reverse().map((d) => ({
        id: dosyaKimlik(d.i), is: d.t, ay: d.kp ?? 0, durum: d.d, hukum: (d.hk ?? []).map((x) => ({ kisi: paramYaz({ kisi: x.kisi }, dil).kisi, derece: x.sev })), aydinlatan: d.as ? paramYaz({ kisi: d.as }, dil).kisi : null,
      })),
    },
  };
}
export type YeraltiGorunumu = ReturnType<typeof yeraltiGorunumu>;
