// Ses ve görüntü aynı anlamsal bağlama bağlanır; çevrilmiş metinden tema çıkarılmaz.
export type SahneTema = 'mahzen' | 'zindan' | 'dugun' | 'cenaze' | 'mogol_baskin' | 'kitlik' | 'medrese' | 'ahi_tekke' | 'kadi_divan' | 'gurbet_yol' | 'ev_yoksul' | 'ev_varlikli' | 'atolye_demirci' | 'hasat' | 'nehir' | 'dogum' | 'cami_avlu' | 'pazar_yeri' | 'mahalle_sokak' | 'konak_avlu' | 'tellal_meydan' | 'komsu_sofra' | 'yazi_masasi' | 'lonca_avlu' | 'is_ambar' | 'hayrat_cesme' | 'arazi_tapu';
export const SAHNE_GORSEL = {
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
} as const;
export function ikilemTema(id: string, icon: string): SahneTema | null {
  if (/kitlik|aclik|scarcity/.test(id)) return 'kitlik';
  if (/mogol|baskin|savas|sefer/.test(id)) return 'mogol_baskin';
  if (/dogum|bebek|besik/.test(id) || icon === 'baby') return 'dogum';
  if (/dugun|evlilik|fest_/.test(id) || icon === 'ring') return 'dugun';
  if (/cenaze|son_soz|olmeden|olum/.test(id) || icon === 'tombstone') return 'cenaze';
  if (/kadi|mahkeme|dava|hukum/.test(id)) return 'kadi_divan';
  if (/medrese|ilim|mektep/.test(id) || icon === 'graduate-cap') return 'medrese';
  if (/ahi|cirak|usta|pestamal/.test(id)) return 'ahi_tekke';
  if (/demir|tezgah|atolye/.test(id) || icon === 'anvil') return 'atolye_demirci';
  if (/hasat|tarla|bag_|ekin/.test(id) || icon === 'wheat') return 'hasat';
  if (/nehir|kuyu|su_|balik/.test(id) || icon === 'fishing') return 'nehir';
  if (/ibadet|tekke|cami|sadaka/.test(id) || icon === 'prayer-beads') return 'cami_avlu';
  if (/yol|gurbet|kervan|goc/.test(id) || icon === 'walk' || icon === 'camel') return 'gurbet_yol';
  if (/miras|servet|konak/.test(id)) return 'ev_varlikli';
  if (/pazar|carsi|fiyat|tuccar/.test(id)) return 'pazar_yeri';
  if (/komsu|sofra|misafir/.test(id)) return 'komsu_sofra';
  return null;
}

// Tek Sahne: her kararın bir yeri vardır. Önce karta özel yer, sonra genel eşleme, sonra ikonun çağrıştırdığı yer.
const KART_YERI: Record<string, SahneTema> = {
  kayip_cocuk: 'pazar_yeri', gec_cesme: 'hayrat_cesme', yasli_cesme: 'hayrat_cesme', dervis: 'cami_avlu', orta_vergi: 'tellal_meydan', vali_vergi: 'kadi_divan', vali_dilek: 'konak_avlu',
  kumar: 'mahzen', yetiskin_kumar: 'mahzen', orta_tefeci: 'mahzen', golge_davet: 'mahzen', orta_sirdas: 'mahzen', haydut: 'gurbet_yol', haydut_teklif: 'gurbet_yol', hasta: 'gurbet_yol',
  frak_gorev: 'ahi_tekke', frak_cekisme: 'lonca_avlu', frak_dedikodu: 'ahi_tekke', lonca_oy: 'lonca_avlu', isci_zammi: 'is_ambar', yetiskin_ortaklik: 'lonca_avlu', eski_rakip: 'lonca_avlu',
  iki_yetim: 'mahalle_sokak', yarim_ekmek: 'kitlik', emanet_kese: 'mahalle_sokak', dusen_kese: 'mahalle_sokak', kese: 'mahalle_sokak', cocuk_kese: 'mahalle_sokak', cocukluk_kese: 'mahalle_sokak', bulunan_kese: 'cami_avlu',
  cocuk_kavga: 'medrese', cocuk_kitap: 'medrese', cocuk_oyun: 'mahalle_sokak', cocuk_kabadayi: 'mahalle_sokak', cocuk_yalan: 'ev_yoksul', kavga: 'tellal_meydan', genc_meydan: 'tellal_meydan', harac: 'tellal_meydan',
  cocuk_kus: 'arazi_tapu', cocukluk_kus: 'arazi_tapu', cocuk_kus_kuscu: 'pazar_yeri', cocuk_firtina: 'ev_yoksul', yasli_cinar: 'tellal_meydan', genc_at_yarisi: 'arazi_tapu',
  yetiskin_yangin: 'mahalle_sokak', orta_yangin_iki_kapi: 'mahalle_sokak', genc_suclama: 'kadi_divan', aracilik: 'kadi_divan', orta_terazi: 'pazar_yeri', nami_satan: 'pazar_yeri', genc_seyyar: 'pazar_yeri', spekulasyon: 'pazar_yeri',
  gures_1: 'tellal_meydan', gures_2a: 'tellal_meydan', gures_2b: 'tellal_meydan', gures_3: 'tellal_meydan', es_yabanci: 'ev_yoksul', es_dargin: 'ev_yoksul', ata_comert: 'mahalle_sokak', ata_hirs: 'pazar_yeri', ata_durust: 'yazi_masasi', ata_hile: 'mahalle_sokak', ata_cesur: 'tellal_meydan', ata_temkin: 'ev_yoksul', es_hastalik: 'ev_yoksul', es_kusluk: 'ev_yoksul', es_hediye: 'ev_varlikli', cocuk_hayal: 'ev_yoksul', yasli_ocakbasi: 'komsu_sofra', yasli_torun: 'komsu_sofra', yasli_hekim: 'ev_yoksul', dost_rakip: 'komsu_sofra', adini_tasiyan: 'dogum',
  borc: 'komsu_sofra', comert_yuku: 'komsu_sofra', kaside: 'konak_avlu', kefil_imzasi: 'yazi_masasi', iki_evin_kedisi: 'mahalle_sokak', mulk_kiraci_dert: 'mahalle_sokak', sifa_otu: 'arazi_tapu',
  // ay fırsatları (anahtar)
  pazar_duzen: 'pazar_yeri', kervan_muhafiz: 'gurbet_yol', sifa_ot: 'arazi_tapu', hesap_tut: 'yazi_masasi', kurt_avi: 'kitlik', alacak_tahsil: 'pazar_yeri', haber_gotur: 'gurbet_yol', kopru_onarim: 'nehir', sinir_devriye: 'gurbet_yol',
  dugun_kahya: 'konak_avlu', mahkeme_sahit: 'kadi_divan', maden_kesfi: 'arazi_tapu', miras_katibi: 'yazi_masasi', dugun_sazi: 'dugun', yetime_kanat: 'mahalle_sokak', hasat_imece: 'hasat', esnaf_arasi: 'lonca_avlu', degirmen_tamiri: 'nehir',
  muneccim_ciragi: 'medrese', can_dokumu: 'atolye_demirci', gece_sali: 'nehir', harman_bekcisi: 'hasat', kitabe_yazisi: 'cami_avlu', buz_kesimi: 'kitlik', panayir_tellali: 'tellal_meydan',
};
const IKON_YERI: Record<string, SahneTema> = {
  coins: 'pazar_yeri', akce: 'pazar_yeri', gems: 'ev_varlikli', scales: 'kadi_divan', scroll: 'yazi_masasi', 'scroll-open': 'yazi_masasi', book: 'medrese', house: 'mahalle_sokak', family: 'komsu_sofra', healing: 'ev_yoksul', herbs: 'arazi_tapu',
  'crossed-swords': 'tellal_meydan', fist: 'mahalle_sokak', skull: 'mahzen', hood: 'mahzen', prisoner: 'zindan', crown: 'konak_avlu', star: 'ev_yoksul', leaf: 'arazi_tapu', sheep: 'arazi_tapu', flame: 'atolye_demirci', speaker: 'tellal_meydan', lyre: 'dugun', amphora: 'mahzen', compass: 'gurbet_yol', bread: 'komsu_sofra',
};
export function sahneYeri(id: string, icon = ''): SahneTema {
  return KART_YERI[id] ?? ikilemTema(id, icon) ?? IKON_YERI[icon] ?? 'mahalle_sokak';
}
