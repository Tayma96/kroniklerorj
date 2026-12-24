// Ses ve görüntü aynı anlamsal bağlama bağlanır; çevrilmiş metinden tema çıkarılmaz.
export type SahneTema = 'mahzen' | 'zindan' | 'dugun' | 'cenaze' | 'mogol_baskin' | 'kitlik' | 'medrese' | 'ahi_tekke' | 'kadi_divan' | 'gurbet_yol' | 'ev_yoksul' | 'ev_varlikli' | 'atolye_demirci' | 'hasat' | 'nehir' | 'dogum' | 'cami_avlu' | 'pazar_yeri' | 'mahalle_sokak' | 'konak_avlu' | 'tellal_meydan' | 'komsu_sofra' | 'yazi_masasi' | 'lonca_avlu' | 'is_ambar' | 'hayrat_cesme' | 'arazi_tapu' | 'han_ici' | 'haydut_pususu' | 'hilat';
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
  han_ici: require('../assets/arka/han_ici.webp'), haydut_pususu: require('../assets/arka/haydut_pususu.webp'), hilat: require('../assets/arka/hilat.webp'),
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
