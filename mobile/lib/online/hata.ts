// Hata kodu → oyuncuya gösterilecek i18n anahtarı (metinler i18n-sayfa/online.ts'te, 6 dil).
import type { OnlineHata } from "./protokol";
import { TOPLUM_HATA_ANAHTARI } from "./toplum-metin";
import { ekMetinAnahtari } from "./hata-kodlari";

const ANAHTAR: Partial<Record<OnlineHata, string>> = {
  ...TOPLUM_HATA_ANAHTARI,
  sunucu_yok: "onl.h.sunucuYok",
  ag_yok: "onl.h.ag",
  zaman_asimi: "onl.h.ag",
  google_erisilemiyor: "onl.h.ag",
  oturum_yok: "onl.h.oturum",
  oturum_gecersiz: "onl.h.oturum",
  oturum_suresi_doldu: "onl.h.oturum",
  google_gecersiz: "onl.h.google",
  hiz_siniri: "onl.h.hiz",
  ad_uzunluk: "onl.h.adUzunluk",
  ad_karakter: "onl.h.adKarakter",
  ad_yasak: "onl.h.adYasak",
  ad_alinmis: "onl.h.adAlinmis",
  yerlesim_dolu: "onl.h.dolu",
  yerlesim_gecersiz: "onl.h.yerlesim",
  davet_gecersiz: "onl.h.davetGecersiz",
  davet_yok: "onl.h.davetYok",
  profil_yok: "onl.h.profilYok",
  sakin_yok: "onl.h.sakinYok",
  kisi_yok: "onl.h.kisiYok",
  yas_kapisi: "onl.h.yasKapisi",
  ogrenme_kapali: "onl.h.ogrenmeKapali",
  hedef_uygun_degil: "onl.h.hedefUygunDegil",
  takat_yok: "onl.h.takatYok",
  para_yok: "onl.h.paraYok",
  zaten_cirak: "onl.h.zatenCirak",
  karar_verildi: "onl.h.kararVerildi",
  puan_yok: "onl.h.puanYok",
  muhur_yok: "onl.h.muhurYok",
  muhur_alindi: "onl.h.muhurAlindi",
  isaret_gecersiz: "onl.h.isaretGecersiz",
  meslek_gecersiz: "onl.h.meslekGecersiz",
  meslek_yok: "onl.h.meslekYok",
  kademe_kapali: "onl.h.kademeKapali",
  dal_kapali: "onl.h.dalKapali",
  dugum_kapali: "onl.h.dugumKapali",
  geri_alma_dolu: "onl.h.geriAlmaDolu",
  mal_gecersiz: "onl.h.malGecersiz",
  kota_doldu: "onl.h.kotaDoldu",
  verim_yok: "onl.h.verimYok",
  tarif_gecersiz: "onl.h.tarifGecersiz",
  girdi_yok: "onl.h.girdiYok",
  mal_yok: "onl.h.malYok",
  esya_kilitli: "onl.es.h.esya_kilitli",
  siparis_yok: "onl.h.siparisYok",
  siparis_kapandi: "onl.h.siparisKapandi",
  stok_yok: "onl.h.stokYok",
  darbe_kapali: "onl.h.darbeKapali",
  devlet_talep_var: "onl.h.devletTalepVar",
  taraf_degil: "onl.h.tarafDegil",
  istek_tekrar: "onl.h.istekTekrar",
  meslek_degisim_dolu: "onl.h.meslekDegisimDolu",
  arac_yok: "onl.h.aracYok",
  deger_sinir_disi: "onl.h.degerSinirDisi",
  // Beceri ağacı v2 (ağaç ekranı kendi tablosuyla daha ayrıntılı anlatır; öbür ekranlar buradan).
  ogrenme_suruyor: "onl.ba.neden.suren", on_kosul_eksik: "onl.ba.neden.onKosul", seviye_tavan: "onl.ba.neden.tam", dugum_gizli: "onl.ba.neden.gizli",
  hizlandirma_yok: "onl.ba.h.hizlandirmaYok", hizlandirma_kapali: "onl.ba.kisaltDebdebe", debdebe_kapali: "onl.ba.kisaltDebdebe", ogrenme_yok: "onl.ba.h.ogrenmeYok", yeniden_bos: "onl.ba.h.yenidenBos",
  dugum_gecersiz: "onl.h.dugumGecersiz", kaynak_gecersiz: "onl.h.kaynakGecersiz",
  eylem_gecersiz: "onl.h.eylemGecersiz",
  imlec_gecersiz: "onl.h.genel",
  // Koda özgü metin: "bir aksilik oldu" yerine ne olduğunu söyler (varış ve giriş akışı).
  sunucu_hatasi: "onl.h.sunucuHatasi",
  yapilandirma_eksik: "onl.h.yapilandirma",
  gecersiz_yanit: "onl.h.gecersizYanit",
  gecersiz_istek: "onl.h.gecersizIstek",
  istekno_gecersiz: "onl.h.gecersizIstek",
  govde_buyuk: "onl.h.gecersizIstek",
  yontem_yok: "onl.h.gecersizIstek",
  bulunamadi: "onl.h.bulunamadi",
  profil_var: "onl.h.profilVar",
  cinsiyet_gecersiz: "onl.h.cinsiyet",
  guncelleme_gerekli: "onl.h.guncelleme",
  onay_gerekli: "onl.h.onayGerekli",
  silme_onay: "onl.h.silmeOnay",
};

export function hataAnahtari(kod: OnlineHata): string {
  return ANAHTAR[kod] ?? ekMetinAnahtari(kod) ?? "onl.h.genel";
}

export const oturumHatasiMi = (kod: OnlineHata | null | undefined) =>
  kod === "oturum_yok" || kod === "oturum_gecersiz" || kod === "oturum_suresi_doldu";
/** istek_tekrar (HTTP 409): bu istekNo zaten işlendi; hata değil, "işlem yapılmış" demektir. */
export const istekTekrarMi = (kod: OnlineHata | string | null | undefined) => kod === "istek_tekrar";
export const adHatasiMi = (kod: OnlineHata | null | undefined) =>
  kod === "ad_uzunluk" || kod === "ad_karakter" || kod === "ad_yasak" || kod === "ad_alinmis";
/** Giriş ekranında gösterilecek genel hatalar (ağ, sunucu, oturum); form hataları kendi ekranında kalır. */
export const genelHataMi = (kod: OnlineHata | null | undefined): kod is OnlineHata =>
  !!kod && !adHatasiMi(kod) && !kod.startsWith("davet") && !kod.startsWith("yerlesim") && kod !== "cinsiyet_gecersiz" && kod !== "profil_yok";
/** Oturum var ama profil okunamadı (bağlantı ya da sunucu): "profil yok" sayılmaz, yeniden okunur. */
export const profilBelirsizMi = (oturum: string | undefined, profilVar: boolean, kod: OnlineHata | null | undefined): boolean =>
  oturum === "sunucu" && !profilVar && genelHataMi(kod);
