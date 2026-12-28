// Ses ve görüntü aynı anlamsal bağlama bağlanır; çevrilmiş metinden tema çıkarılmaz.
export type SahneTema = 'taskin' | 'kuyu_basi' | 'camur_kese' | 'zar_masasi' | 'mahzen' | 'zindan' | 'dugun' | 'cenaze' | 'mogol_baskin' | 'kitlik' | 'medrese' | 'ahi_tekke' | 'kadi_divan' | 'gurbet_yol' | 'ev_yoksul' | 'ev_varlikli' | 'atolye_demirci' | 'hasat' | 'nehir' | 'dogum' | 'cami_avlu' | 'pazar_yeri' | 'mahalle_sokak' | 'konak_avlu' | 'tellal_meydan' | 'komsu_sofra' | 'yazi_masasi' | 'lonca_avlu' | 'is_ambar' | 'hayrat_cesme' | 'arazi_tapu' | 'han_ici' | 'haydut_pususu' | 'hilat' | 'yangin' | 'yolcu' | 'sefer' | 'ocak_gece' | 'kasaba' | 'kasaba_kis';
export const SAHNE_GORSEL = {
  taskin: require('../assets/arka/taskin.webp'), kuyu_basi: require('../assets/arka/kuyu_basi.webp'), camur_kese: require('../assets/arka/camur_kese.webp'), zar_masasi: require('../assets/arka/zar_masasi.webp'),
  dugun: require('../assets/arka/dugun.webp'), cenaze: require('../assets/arka/cenaze.webp'),
  mogol_baskin: require('../assets/arka/mogol_baskin.webp'), kitlik: require('../assets/arka/kitlik.webp'),
  medrese: require('../assets/arka/medrese.webp'), ahi_tekke: require('../assets/arka/ahi_tekke.webp'),
  kadi_divan: require('../assets/arka/kadi_divan.webp'), gurbet_yol: require('../assets/arka/gurbet_yol.webp'),
  ev_yoksul: require('../assets/arka/ev_yoksul.webp'), ev_varlikli: require('../assets/arka/ev_varlikli.webp'),
  atolye_demirci: require('../assets/arka/atolye_demirci.webp'), hasat: require('../assets/arka/hasat.webp'),
  mahzen: require('../assets/arka/mahzen.webp'), zindan: require('../assets/arka/zindan.webp'),
  nehir: require('../assets/arka/nehir.webp'), dogum: require('../assets/arka/dogum.webp'), cami_avlu: require('../assets/arka/cami_avlu.webp'),
  pazar_yeri: require('../assets/arka/pazar_yeri.webp'), mahalle_sokak: require('../assets/arka/mahalle_sokak.webp'),
  konak_avlu: require('../assets/arka/konak_avlu.webp'), tellal_meydan: require('../assets/arka/tellal_meydan.webp'),
  komsu_sofra: require('../assets/arka/komsu_sofra.webp'), yazi_masasi: require('../assets/arka/yazi_masasi.webp'),
  lonca_avlu: require('../assets/arka/lonca_avlu.webp'), is_ambar: require('../assets/arka/is_ambar.webp'),
  hayrat_cesme: require('../assets/arka/hayrat_cesme.webp'), arazi_tapu: require('../assets/arka/arazi_tapu.webp'),
  han_ici: require('../assets/arka/han_ici.webp'), haydut_pususu: require('../assets/arka/haydut_pususu.webp'), hilat: require('../assets/arka/hilat.webp'),
  yangin: require('../assets/sinematik/yangin.jpg'), yolcu: require('../assets/sinematik/yolcu.jpg'), sefer: require('../assets/sinematik/giris_sahneler/bolum1.jpg'), ocak_gece: require('../assets/sinematik/giris_sahneler/bolum3.jpg'),
  kasaba: require('../assets/tasarim/v4/venue-mahalle.webp'), kasaba_kis: require('../assets/tasarim/v4/town-kis.webp'),
} as const;
// Tek Sahne: her kartın yeri elle seçilir; söz ile resim ters düşmesin (yangında gülen komşu, ölüm döşeğinde düğün olmaz).
// Yeni kart eklenince buraya da yazılır; eksik ya da ters düşen kartı scripts/_smoke/resim-soz-check.cjs yakalar.
const YERLER: Partial<Record<SahneTema, string>> = {
  zar_masasi: 'kumar yetiskin_kumar',
  camur_kese: 'cocuk_kese kese cocukluk_kese bulunan_kese',
  taskin: 'sel_baskini',
  kuyu_basi: 'kuyu_sirasi kuyudaki_oglak yetiskin_kuyu',
  yangin: 'yetiskin_yangin orta_yangin_iki_kapi carsi_yangin',
  yolcu: 'ata_hile dervis gece_misafiri fest_kis_3 emanet_kese',
  sefer: 'son_sefer yol_asker sinir_devriye',
  ocak_gece: 'yetim',
  kasaba: 'gures_1 gures_2a gures_2b gures_3 tavuk_davasi eski_rakip cocuk_kabadayi cocuk_oyun orta_komsu_duvar orta_hayal comert_yuku yetime_kanat',
  kasaba_kis: 'kurt_avi buz_kesimi fest_kis_5 fest_kis_c',
  mahalle_sokak: 'ata_comert iki_evin_kedisi',
  atolye_demirci: 'cirak_hata cocuk_cirak usta_teklif yetim_cirak orta_kalfa can_dokumu',
  ahi_tekke: 'frak_dedikodu frak_gorev lonca_sadakat',
  lonca_avlu: 'orta_cirak_hata orta_usta usta_siparis kusurlu_sikayet frak_cekisme lonca_oy yetiskin_ortaklik esnaf_arasi',
  mahzen: 'ata_temkin genc_usta_sirri yalanci_sahit lekeli_ad dost_rakip dusen_kese golge_davet orta_sirdas orta_tefeci orta_borc yasli_sandik',
  arazi_tapu: 'cocuk_kus cocukluk_kus genc_at_yarisi sifa_otu bag_cocugu son_kardes tuz_yolu sifa_ot maden_kesfi',
  konak_avlu: 'beylik_sadakat evlat_dugun kaside son_rahat vali_dilek dugun_kahya',
  cami_avlu: 'dilenci vaiz kitabe_yazisi',
  gurbet_yol: 'hac_daveti yasli_hac yol_dervis at_nal hasta haydut haydut_teklif kervan_ortak orta_goc son_dost yetiskin_gurbetci yol_haydut yol_kacak kervan_muhafiz haber_gotur fest_hasat_5',
  komsu_sofra: 'yasli_nasihat son_meclis yasli_ocakbasi yasli_torun yasli_eskidost fest_kis_c2 fest_kis fest_kis_2 fest_kis_4 fest_hasat_4',
  hayrat_cesme: 'yasli_vakif son_vakif gec_cesme yasli_cesme',
  ev_yoksul: 'es_yabanci cocuk_firtina usta_sirri_d493 son_soz evlat_dert evlat_yalan es_dargin cocuk_hayal cocuk_yalan es_hastalik es_kusluk orta_beden yasli_hekim borc orta_ana orta_dost orta_evlat mulk_kiraci_dert son_kumar',
  ev_varlikli: 'son_gelin es_hediye',
  dogum: 'adini_tasiyan',
  yazi_masasi: 'ata_durust son_olmeden orta_miras yasli_miras iki_yetim son_iltizam orta_vergi gec_hesap genc_muhurlu_mektup kefil_imzasi orta_sir son_kahya yasli_vasiyet hesap_tut miras_katibi',
  pazar_yeri: 'ata_hirs genc_ilkask orta_dukkan at_pazari cocuk_kus_kuscu genc_seyyar kayip_cocuk nami_satan orta_terazi spekulasyon tuccar harac alacak_tahsil fest_hasat_2',
  tellal_meydan: 'ata_cesur gec_kutuk genc_meydan kavga yasli_cinar pazar_duzen panayir_tellali fest_nevruz_2 fest_hasat',
  dugun: 'dugun_sazi fest_nevruz_c fest_nevruz_c2 fest_nevruz fest_nevruz_3 fest_nevruz_4 fest_nevruz_5',
  hasat: 'fest_hasat_c fest_hasat_c2 fest_hasat_3 hasat_imece harman_bekcisi',
  is_ambar: 'isci_zammi',
  kadi_divan: 'aracilik genc_suclama son_vasiyet vali_vergi mahkeme_sahit',
  kitlik: 'kriz_kitlik yarim_ekmek',
  medrese: 'cocuk_kavga cocuk_kitap orta_mektep muneccim_ciragi',
  nehir: 'kopru_onarim degirmen_tamiri gece_sali',
};
export const KART_YERI: Record<string, SahneTema> = Object.fromEntries(Object.entries(YERLER).flatMap(([yer, k]) => k.split(' ').map((id) => [id, yer as SahneTema])));
/** Sevinçli yüzler: dert, yas, yangın ve kavga kartında kullanılmaz. */
export const SEVINCLI: readonly SahneTema[] = ['dugun', 'dogum', 'komsu_sofra', 'mahalle_sokak', 'hayrat_cesme', 'ev_varlikli'];
const IKON_YERI: Record<string, SahneTema> = {
  coins: 'pazar_yeri', akce: 'pazar_yeri', gems: 'ev_varlikli', scales: 'kadi_divan', scroll: 'yazi_masasi', 'scroll-open': 'yazi_masasi', book: 'medrese', house: 'kasaba', family: 'ev_yoksul', healing: 'ev_yoksul', herbs: 'arazi_tapu',
  'crossed-swords': 'tellal_meydan', fist: 'kasaba', skull: 'mahzen', hood: 'mahzen', prisoner: 'zindan', crown: 'konak_avlu', star: 'ev_yoksul', leaf: 'arazi_tapu', sheep: 'arazi_tapu', flame: 'ocak_gece', speaker: 'tellal_meydan', lyre: 'konak_avlu', amphora: 'mahzen', compass: 'gurbet_yol', bread: 'ev_yoksul',
};
/** Bilinmeyen kart insansız, yansız bir yerde oynar. */
export function sahneYeri(id: string, icon = ''): SahneTema { return KART_YERI[id] ?? IKON_YERI[icon] ?? 'kasaba'; }
