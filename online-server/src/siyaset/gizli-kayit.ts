// Darbe hazırlığının gizli defteri. Hazırlık, destek, sadakat ve ikmal satırları ilana ya da baskına kadar açık kayda
// hiç girmez: planın içinde tutulur, yalnız taraflara gösterilir. Açık kayıtta ne satır ne de atlanmış numara kalır;
// gizli ikmalin akçesi dışarıya "kasada" görünür (aksi hâlde kasa farkı hazırlığı ele verirdi). İlanda satırlar olduğu
// ayla açık kayda düşer. Vazgeçilen ya da düşen planda yalnız adsız bir gider satırı düşer: defter açıkta da kapanır.

import { kayitEkle, turKoltugu } from "./makam.ts";
import { DARBE } from "./sabitler.ts";
import type { BolgeDurumu, KayitSatiri, Metin, SiyasiKimlik } from "./tipler.ts";

/** Eski kayıtlarda (gizli defterden önce) açık sayfaya yazılmış hazırlık satırları: görünümde süzülür. */
const GIZLI_TURLER: readonly string[] = ["darbeHazirlik", "darbeDestek", "darbeSadakat", "darbeIkmal"];

const hazirlikta = (d: BolgeDurumu): boolean => d.darbe?.durum === "hazirlik";

/** Gizli deftere satır (yalnız hazırlık sürerken). Numara eksidir; açık kayıt numarası atlamaz. */
export function gizliKayitEkle(d: BolgeDurumu, ay: number, tur: string, kim: string, m: Metin, ek: { koltuk?: string; akce?: number } = {}): void {
  const p = d.darbe;
  if (!p) return;
  const liste = (p.gizliKayit ??= []);
  liste.push({ n: -(liste.length + 1), ay, tur, kim, m, ...ek, gizli: true });
}

/** Henüz açığa çıkmamış ikmal gideri (akçe). */
export function gizliGider(d: BolgeDurumu): number {
  if (!hazirlikta(d)) return 0;
  return (d.darbe!.gizliKayit ?? []).reduce((t, s) => t - (s.akce ?? 0), 0);
}

/** Dışarıya görünen kasa: açık kayıttaki satırlar ve plan dışındakilerin görünümü bunu kullanır. */
export const acikKasa = (d: BolgeDurumu): number => d.kasa + gizliGider(d);

/** İlan ya da baskın: gizli satırlar olduğu ayla açık kayda geçer. `durum` değişmeden önce çağrılır. */
export function gizliDefteriAc(d: BolgeDurumu): void {
  const satirlar = d.darbe?.gizliKayit ?? [];
  let kasa = acikKasa(d);
  for (const s of satirlar) {
    if (s.akce !== undefined) kasa += s.akce;
    kayitEkle(d, s.ay, s.tur, s.kim, s.m, {
      ...(s.koltuk ? { koltuk: s.koltuk } : {}),
      ...(s.akce !== undefined ? { akce: s.akce, kasa } : {}),
    });
  }
  if (d.darbe) delete d.darbe.gizliKayit;
}

/** Plan ilan edilmeden bitti (vazgeçme ya da valinin makamdan düşmesi): açıkta yalnız adsız gider görünür. */
export function gizliDefteriKapat(d: BolgeDurumu, ay: number, gider: number): void {
  if (gider > 0) kayitEkle(d, ay, "gizliGider", "kurum", { k: "kayit.gizliGider", p: { tutar: gider } }, { akce: -gider, kasa: d.kasa });
}

/** Planı hazırlayan artık vali değilse (öldü, düştü, azledildi) plan kendiliğinden düşer; yenisinin önünü tıkamaz. */
export function sahipsizPlaniDusur(d: BolgeDurumu, ay: number): boolean {
  const p = d.darbe;
  if (!p || p.durum !== "hazirlik") return false;
  const v = turKoltugu(d, "vali");
  if (v && !v.s.npc && v.s.kisi === p.baslatanKisi && v.s.hesap === p.baslatanHesap) return false;
  const gider = gizliGider(d);
  p.durum = "iptal";
  gizliDefteriKapat(d, ay, gider);
  p.sogumaSonAy = ay + DARBE.sogumaAy;
  gizliKayitEkle(d, ay, "darbeIptal", "kurum", { k: "kayit.darbeIptal" });
  return true;
}

/** Hazırlığın tarafı: başlatan ya da destek veren. */
export function darbeTarafi(d: BolgeDurumu, kimlik: SiyasiKimlik | undefined): boolean {
  const p = d.darbe;
  if (!p || !kimlik) return false;
  return (p.baslatanKisi === kimlik.kisi && p.baslatanHesap === kimlik.hesap) || p.destekler.some((x) => x.hesap === kimlik.hesap && x.kisi === kimlik.kisi);
}

/** Gizli satırı kim görür: planı hazırlayan hepsini, destek veren yalnız kendi satırını. Destek davetsiz verilebildiği için
 *  bir casus öteki destekçilerin adını bu yoldan öğrenemez; toplam destek sayısını görünümde yine görür. */
function gizliyiGorur(d: BolgeDurumu, s: KayitSatiri, kimlik: SiyasiKimlik | undefined): boolean {
  const p = d.darbe;
  if (!p || !kimlik || !darbeTarafi(d, kimlik)) return false;
  return (p.baslatanKisi === kimlik.kisi && p.baslatanHesap === kimlik.hesap) || s.kim === kimlik.kisi;
}

/** Bir kayıt dilimini bakana göre süzer: hazırlık sürerken yetkisi olmayana (eski kayıttan kalan) gizli satır gitmez. */
export function kayitSuz(d: BolgeDurumu, satirlar: readonly KayitSatiri[], kimlik: SiyasiKimlik | undefined): KayitSatiri[] {
  if (!hazirlikta(d)) return [...satirlar];
  const bas = d.darbe!.acilisAy;
  return satirlar.filter((s) => !(GIZLI_TURLER.includes(s.tur) && s.ay >= bas) || gizliyiGorur(d, s, kimlik));
}

/** Görünümdeki son kayıtlar; tarafın görebildiği gizli satırlar ay sırasıyla eklenir (`gizli: true`). */
export function gorunurKayit(d: BolgeDurumu, kimlik: SiyasiKimlik | undefined, enCok: number): KayitSatiri[] {
  const acik = kayitSuz(d, d.kayit, kimlik);
  const gizli = (d.darbe?.gizliKayit ?? []).filter((s) => gizliyiGorur(d, s, kimlik));
  if (gizli.length === 0) return acik.slice(-enCok);
  // Aynı ayda açık satırlar önce, gizliler sonra; sıralama kararlıdır.
  return [...acik, ...gizli].map((s, i) => ({ s, i })).sort((a, b) => a.s.ay - b.s.ay || a.i - b.i).map((x) => x.s).slice(-enCok);
}
