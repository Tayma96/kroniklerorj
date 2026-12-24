// Aynı iki kişi arasındaki aylık akçe aktarma sayacı (bağımsız test Y1): pazar, hizmet ilanı, dükkân rafı ve
// ısmarlama aynı sayacı okur. Adil fiyattan her sapma (iki yöne de) toplanır; ayda ilk AKTARIM_SERBEST akçesi
// serbesttir, üstü armağan tavanlarına yazılır (tavan dolunca `pompa_siniri`). Aynı ay alıcısına geri satılan malda
// serbest pay yoktur. Sayaç hesap kimliğiyle tutulur (vâris aynı hesaptır; ölünce tazelenmez) ve iki tarafa da
// yazılır, küçük kaldıysa büyüğü okunur. Dürüst satıcı etkilenmez: sayaç her müşteri için ayrıdır. Saf fonksiyonlar.

import type { MalId } from "../icerik/mallar.ts";
import type { Karakter } from "./tipler.ts";

/** [PARAMETRE] Aynı iki kişi arasında ayda armağan sayılmayan toplam sapma (akçe). */
export const AKTARIM_SERBEST = 60;
/** [PARAMETRE] Bir kişinin bir ayda bütün oyunculardan toplayabileceği armağan sayılmayan sapma (akçe; çok hesapla aktarma). */
export const AKTARIM_TOPLAM = 300;

/** Kişi başı satır: toplam sapma, bu ay ondan alınan (`a`) ve ona satılan (`v`) mallar. */
interface KisiSatiri {
  s: number;
  a?: string[];
  v?: string[];
}
/** Bu ayki sayaç: [ay, karşı hesap → satır]. İki tarafta da tutulur; tek tarafın kaydı okumaya yeter. */
export type AktarimSayaci = [ay: number, kisi: Record<string, KisiSatiri>];

const satir = (k: Pick<Karakter, "sp"> | undefined, h: string, ay: number) => (k?.sp && k.sp[0] === ay && Object.hasOwn(k.sp[1], h) ? k.sp[1][h] : undefined);

/** İki kişi arasında bu ay biriken sapma. */
export function aktarimSapmasi(a: Karakter, b: Karakter, ay: number): number {
  return Math.max(satir(a, b.h, ay)?.s ?? 0, satir(b, a.h, ay)?.s ?? 0);
}

/** Bu kişinin bu ay bütün oyunculardan alabileceği kalan serbest sapma. */
export function toplamSerbestKalan(k: Pick<Karakter, "ss">, ay: number): number {
  return Math.max(0, AKTARIM_TOPLAM - (k.ss && k.ss[0] === ay ? k.ss[1] : 0));
}

/** `mal` bu ay `alici`dan `satici`ya satıldı mı (geri satış: bant kapalı, adil fiyat). */
export function geriSatisMi(satici: Karakter, alici: Karakter, mal: string, ay: number): boolean {
  return (satir(satici, alici.h, ay)?.a?.includes(mal) || satir(alici, satici.h, ay)?.v?.includes(mal)) ?? false;
}

function ac(k: Karakter, h: string, ay: number): KisiSatiri {
  if (!k.sp || k.sp[0] !== ay) k.sp = [ay, {}];
  return (k.sp[1][h] ??= { s: 0 });
}

/** Gerçekleşen satışı iki tarafın kaydına yazar. */
export function aktarimYaz(satici: Karakter, alici: Karakter, sapma: number, mal: MalId | undefined, ay: number): void {
  const toplam = aktarimSapmasi(satici, alici, ay) + Math.max(0, sapma);
  const x = ac(satici, alici.h, ay);
  const y = ac(alici, satici.h, ay);
  x.s = y.s = toplam;
  if (!mal) return;
  if (!x.v?.includes(mal)) (x.v ??= []).push(mal);
  if (!y.a?.includes(mal)) (y.a ??= []).push(mal);
}

/**
 * Karşılıksız geçiş (işletme deposu, aynı küme ücreti ve kasa çekimi, zaviye kasası, uzlaşma farkı): pazarlık payı olmadığı için
 * armağan tavanına taşmaz; aynı sayaçlara yazılır ve sınırda durur. `alan` bilinen tek taraftaysa yalnız kişi başı
 * toplam aranır (`veren` yok: ortak kasa).
 */
export function karsiliksizSigar(veren: Karakter | undefined, alan: Karakter, deger: number, ay: number): boolean {
  return deger <= 0 || ((!veren || aktarimSapmasi(veren, alan, ay) + deger <= AKTARIM_SERBEST) && deger <= toplamSerbestKalan(alan, ay));
}

export function karsiliksizYaz(veren: Karakter | undefined, alan: Karakter, deger: number, ay: number): void {
  if (deger <= 0) return;
  if (veren) aktarimYaz(veren, alan, deger, undefined, ay);
  alan.ss = [ay, AKTARIM_TOPLAM - toplamSerbestKalan(alan, ay) + deger];
}

export interface KisiAktarimi {
  /** Aynı kişiyle ayda serbest sapma ve kalanı (akçe). */
  serbest: number;
  kalan: number;
  /** Bu malı ona bu ay satmıştın / ondan almıştın: geri satışta yalnız adil fiyat geçer. */
  geriSatis: boolean;
}

/**
 * Önizleme: `ben`in kendi kaydından okunur (karşı tarafın yüklenmesi gerekmez). Hesap kümesinden bağımsızdır; ekran
 * iki hesabın aynı kümede sayılıp sayılmadığını sezdirmez. `yon`: malı bana satan ("al") ya da benden alan ("sat").
 */
export function aktarimGorunumu(ben: Karakter, digerHesap: string | undefined, ay: number, mal?: string, yon: "al" | "sat" = "al"): KisiAktarimi {
  const x = digerHesap === undefined ? undefined : satir(ben, digerHesap, ay);
  return {
    serbest: AKTARIM_SERBEST,
    kalan: Math.max(0, AKTARIM_SERBEST - (x?.s ?? 0)),
    geriSatis: mal !== undefined && ((yon === "al" ? x?.v : x?.a)?.includes(mal) ?? false),
  };
}
