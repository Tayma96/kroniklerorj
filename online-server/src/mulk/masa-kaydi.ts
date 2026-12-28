// Özel masa ücretinin yerleşimdeki yazımı (saf): ücret handaki ikramla aynı yoldan han kasasına (sahipsizde dünyadan
// çıkar), bölüşümde çağrılanın payı cüzdandan cüzdana kurana gider. Hepsi YerlesimDO'nun tek yazımındadır.
// Kayıt (`md.om`) kuruluş numarasıyla tutulur: aynı kuruluş ikinci kez ücret almaz, aynı kişi ikinci kez pay ödemez.

import { basarili, hata, type Sonuc } from "../tipler.ts";
import { masaPayi, masaUcreti, sonrakiPay, NPC_KADEME, VARSAYILAN_KADEME } from "../han/masa-ucreti.ts";
import { olduMu } from "../yerlesim/hanedan.ts";
import type { Karakter, Kasaba } from "../yerlesim/tipler.ts";
import { NPC_HAN_NO } from "./kurallar.ts";
import { mulkDefteri, mulkluHanOdemesi, oyuncuHani } from "./tapu.ts";

/** Kuruluş: kuran (yerel kimlik), ücret, kişi payı, toplanan, ödeyenler, ay. */
export interface MasaKaydi {
  k: string;
  u: number;
  p: number;
  t: number;
  od: string[];
  a: number;
}

/** [PARAMETRE] Kaydın saklandığı süre (oyun ayı; 4 = iki gün) ve en çok kayıt. */
export const MASA_KAYDI_AY = 4;
export const MASA_KAYDI_EN_COK = 200;

const KUR_NO = /^[A-Za-z0-9_-]{8,80}$/;
export const kurNoCoz = (ham: unknown): string | undefined => (typeof ham === "string" && KUR_NO.test(ham) ? ham : undefined);

/** `o` bu handa özel masa kursa ne öder: kendi hanında 0, sahipsiz handa NPC kademesi. */
export function hanMasaUcreti(k: Kasaba, han: number, o: string): number {
  const oh = oyuncuHani(k, han);
  if (!oh) return masaUcreti(NPC_KADEME);
  if (oh.sahip === o) return 0;
  return masaUcreti(k.mk?.t[oh.isletme]?.y?.mu ?? VARSAYILAN_KADEME);
}

function budar(om: Record<string, MasaKaydi>, ay: number): void {
  for (const [no, x] of Object.entries(om)) if (ay - x.a >= MASA_KAYDI_AY) delete om[no];
  const fazla = Object.keys(om).length - MASA_KAYDI_EN_COK;
  if (fazla > 0) for (const no of Object.keys(om).sort((x, y) => om[x]!.a - om[y]!.a).slice(0, fazla)) delete om[no];
}

export interface UcretSonucu {
  fiyat: number;
  pay: number;
  batak: number;
  kasaya: number;
  islem?: string;
}

/**
 * Kuran ücreti öder. `gorulen` istemcinin gösterdiği tutardır: sunucunun tutarı farklıysa para çekilmez. Yanıtı yolda
 * kaybolmuş kuruluş (aynı `kurNo`) yeniden gelirse para çekilmez; henüz kimse pay ödemediyse pay yeniden hesaplanır.
 */
export function masaUcretiOde(k: Kasaba, kar: Karakter, g: { kurNo: string; han: number; gorulen: number; cagrilan: number }, an: number, vergiOrani = 0): Sonuc<UcretSonucu> {
  const om = k.mk?.om?.[g.kurNo];
  if (om) {
    if (om.k !== kar.o) return hata("gecersiz_istek");
    if (om.od.length === 0) om.p = masaPayi(om.u, g.cagrilan);
    return basarili({ fiyat: om.u, pay: om.p, batak: 0, kasaya: 0 });
  }
  const fiyat = hanMasaUcreti(k, g.han, kar.o);
  if (fiyat !== g.gorulen) return hata("ucret_degisti");
  if (fiyat === 0) return basarili({ fiyat: 0, pay: 0, batak: 0, kasaya: 0 });
  const odeme = mulkluHanOdemesi(k, kar, fiyat, an, `y:${k.y}:${kar.o}:masa:${g.kurNo}`, vergiOrani, false, g.han || NPC_HAN_NO, "masa");
  if (!odeme.ok) return odeme;
  const pay = masaPayi(fiyat, g.cagrilan);
  const kayitlar = (mulkDefteri(k).om ??= {});
  kayitlar[g.kurNo] = { k: kar.o, u: fiyat, p: pay, t: 0, od: [], a: k.ay };
  budar(kayitlar, k.ay);
  return basarili({ fiyat, pay, batak: odeme.deger.batak, kasaya: odeme.deger.kasaya, ...(odeme.deger.islem ? { islem: odeme.deger.islem } : {}) });
}

/**
 * Çağrılan otururken payını kurana öder. `gorulen` düğmede yazan paydır; daha fazlası çekilmez. Kuruluş kaydı yoksa ya
 * da kuran artık yaşamıyorsa pay istenmez. `kuran` çağırandan önce yüklenir.
 */
export function masaPayiOde(k: Kasaba, kar: Karakter, kurNo: string, gorulen: number): Sonuc<{ odenen: number; toplanan: number; kuran?: string }> {
  const om = k.mk?.om?.[kurNo];
  if (!om) return basarili({ odenen: 0, toplanan: 0 });
  if (om.k === kar.o || om.od.includes(kar.o)) return basarili({ odenen: 0, toplanan: om.t });
  const kuran = k.kar.get(om.k);
  const pay = sonrakiPay(om.u, om.p, om.t);
  if (pay === 0 || !kuran || olduMu(kuran)) return basarili({ odenen: 0, toplanan: om.t });
  if (pay > gorulen) return hata("ucret_degisti");
  if (kar.pa < pay) return hata("para_yok");
  kar.pa -= pay;
  kuran.pa += pay;
  om.t += pay;
  om.od.push(kar.o);
  return basarili({ odenen: pay, toplanan: om.t, kuran: kuran.o });
}
