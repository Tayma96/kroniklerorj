// Ortak listede (protokol.ts SUNUCU_HATALARI) olmayan sunucu hata kodları ve metinlerinin yeri. İki HTTP taşıyıcısı da
// (istemci.ts, ek-istemci.ts) bu listeyi tanır; hata.ts hataAnahtari buradan çözer, böylece hangi ekran hangi taşıyıcıyı
// kullanırsa kullansın oyuncu "bir aksilik oldu" yerine nedenini okur. Yaprak dosyadır.
import { UCGEN_BARINMA_HATALARI } from "./ucgen-barinma-metin";
import { EKO_MULK_HATALARI } from "./eko-hata";

/** online-server/src/tipler.ts HATA_DURUMU'nda olup ortak listede bulunmayan kodlar. Metin: "onl.hh.<kod>". */
export const EK_HATALAR = [
  "engelli", "kendi_hedef", "korunan_hesap", "kendini_sikayet", "uzaklastirildi", "susturuldu", "yetki_yok", "sikayet_gecersiz", "sikayet_siniri",
  "masa_gecersiz", "masa_kapali", "masa_kalabalik", "koltuk_dolu", "zaten_oturuyor", "oturmuyor", "metin_gecersiz",
  "hedef_masada_degil", "kavga_yasak", "masa_kilitli", "teklif_dustu", "duello_yas", "duello_sure", "duello_hane", "duello_takat",
  "goc_ayni_yer", "goc_yas", "goc_soguma", "goc_aile", "goc_mulk", "goc_makam", "goc_darbe", "goc_borc", "goc_sozlesme", "goc_acik_is", "goc_suruyor", "goc_hedef_kayitli", "emanet_yok", "ziyafet_konuk_az", "davet_gerekli", "tavan_doldu",
  "sandik_yok", "sandik_dolu", "ozel_oda_yok", "gorusme_yok", "gorusme_dolu", "gorusme_siniri", "sart_gecersiz",
  "kervan_ayni_yer", "kervan_yuk_gecersiz", "kervan_yuk_siniri", "kervan_bedel_yok", "kervan_aylik_siniri", "kervan_mal_hedef", "kervan_ulasilamadi", "olay_yok", "atildi", "eylem_siniri", "ikram_gecersiz", "ikram_kapali", "yukseltme_gerekli",
  "ses_kapali", "ses_hatasi", "masa_sessiz", "masada_degil", "ses_oturumu_yok", "sesi_kesildi", "soz_istegi_yok",
  "stok_yok", "ilan_gecersiz", "ilan_kapandi", "ilan_siniri",
  "debdebe_kapali", "armagan_siniri", "urun_gecersiz", "yuva_gecersiz", "yuva_kapali", "sahip_degil", "islem_yok",
  // Siyaset (online-server/src/siyaset): seçim, makam, itiraz, özerklik, darbe, devlet
  "bolge_gecersiz", "makam_yok", "makam_kapali", "secim_kapali", "zaten_aday", "kume_cakisma", "ardisik_donem", "darbe_yasagi", "ust_makam_var", "devlet_vergisi", "sinir_asildi",
  "vekil_gecersiz", "itiraz_yok", "itiraz_kapali", "ozerklik_var", "ozerklik_yok", "darbe_var", "darbe_yok", "darbe_esik_eksik",
  "darbe_soguma", "devlet_yok", "devlet_kapali", "soguma", "gerekce_gecersiz",
  "sahne_acik", "sahne_yok", "sahne_yasak", "soz_verilmedi", "masa_mesgul", "atisma_yok", "atisma_suruyor", "sira_degil",
  "oylama_kapali", "oy_verildi", "oy_hakki_yok", "oy_kidem_yok",
  "han_gecersiz", "han_yok", "han_siniri",
  "etkinlik_yok", "etkinlik_katildin",
  "olu", "evli", "akraba_evlilik", "gorus_yetersiz", "vasiyet_gecersiz", "varis_gecersiz", "devir_yok", "devir_degisti",
  "karsi_yas", "karsi_evli", "bosanma_soguma", "gorucu_bekleme", "dugun_bedeli_yok", "evli_degil", "etki_yok", "ayak_isi_yapildi", "ortak_is_yok", "ortak_is_yapildi", "alici_beceri_yok", "ayak_isi_buyudun", "ismarlama_sinir",
  // Suç ve asayiş (suc-veri.ts)
  "suc_sure", "suc_kota", "suc_tetikte", "suc_bos", "suc_ortak_gerek", "suc_ortaklik_yok", "suc_ortaklik_var", "suc_ortak_erken", "suc_ortak_hazir_degil", "suc_usul_uygun_degil", "suc_usul_erken",
  "suc_dosya_yok", "suc_dosya_kapali", "suc_dosya_kadida", "suc_iz_silindi", "suc_karar_yok", "suc_hamle_bitti", "suc_iz_bitti", "suc_kurgu_tamam", "suc_kurgu_denendi", "suc_sicil",
  ...UCGEN_BARINMA_HATALARI, ...EKO_MULK_HATALARI,
] as const;
const EK: ReadonlySet<string> = new Set(EK_HATALAR);
export const ekHataMi = (v: unknown): v is (typeof EK_HATALAR)[number] => typeof v === "string" && EK.has(v);

/** Metni kendi ekranının tablosunda duran kodlar: kod → tam i18n anahtarı. */
export const OZEL_HATA = {
  // Künye araması
  arama_kisa: "onl.kn.h.kisa", arama_siniri: "onl.kn.h.gunluk", numara_gecersiz: "onl.kn.h.numara",
  // Efsanevi deneme
  efsanevi_pir_degil: "onl.es.h.efsanevi_pir_degil", efsanevi_hak_yok: "onl.es.h.efsanevi_hak_yok",
  // Atölye ve işletme
  zanaat_yok: "onl.atl.h.zanaat_yok", zanaat_disi: "onl.atl.h.zanaat_disi", emir_acik: "onl.atl.h.emir_acik", tezgah_dolu: "onl.atl.h.tezgah_dolu",
  emir_yok: "onl.atl.h.emir_yok", kez_gecersiz: "onl.atl.h.kez_gecersiz", usta_yok: "onl.atl.h.usta_yok", havuz_dolu: "onl.atl.h.havuz_dolu",
  emek_gecersiz: "onl.atl.h.emek_gecersiz", genisletme_yok: "onl.atl.h.genisletme_yok", malzeme_yok: "onl.atl.h.malzeme_yok", ust_uste: "onl.atl.h.ust_uste",
  maas_npc_taban: "onl.atl.h.maas_npc_taban",
  // Masa oyunu
  oyun_yok: "onl.mo.hata.oyun_yok", oyun_var: "onl.mo.hata.oyun_var", oyun_turu_gecersiz: "onl.mo.hata.oyun_turu_gecersiz", oyun_dolu: "onl.mo.hata.oyun_dolu",
  oyun_basladi: "onl.mo.hata.oyun_basladi", oyuncu_degil: "onl.mo.hata.oyuncu_degil", oyuncu_az: "onl.mo.hata.oyuncu_az", hamle_gecersiz: "onl.mo.hata.hamle_gecersiz",
  hamle_no: "onl.mo.hata.hamle_no", pas_yok: "onl.mo.hata.pas_yok",
} as const;
export const ozelHataMi = (v: unknown): v is keyof typeof OZEL_HATA => typeof v === "string" && Object.prototype.hasOwnProperty.call(OZEL_HATA, v);

/** Bu listedeki bir kodun i18n anahtarı; değilse undefined. */
export const ekMetinAnahtari = (kod: string): string | undefined => (ozelHataMi(kod) ? OZEL_HATA[kod] : ekHataMi(kod) ? "onl.hh." + kod : undefined);
