// Üretildi: scripts/ses/insan_katalog.py; elle düzenleme. Sözsüz insan sesleri ve temas efektleri.
export const INSAN: Record<string, { kaynak: number; ms: number }> = {
  gulus_F_genc_1: { kaynak: require('../assets/ses/insan/gulus_F_genc_1.m4a'), ms: 877 },
  gulus_F_orta_1: { kaynak: require('../assets/ses/insan/gulus_F_orta_1.m4a'), ms: 1111 },
  gulus_F_yasli_1: { kaynak: require('../assets/ses/insan/gulus_F_yasli_1.m4a'), ms: 914 },
  gulus_M_genc_1: { kaynak: require('../assets/ses/insan/gulus_M_genc_1.m4a'), ms: 530 },
  gulus_M_genc_kd_1: { kaynak: require('../assets/ses/insan/gulus_M_genc_kd_1.m4a'), ms: 886 },
  gulus_M_orta_oa_1: { kaynak: require('../assets/ses/insan/gulus_M_orta_oa_1.m4a'), ms: 851 },
  gulus_M_yasli_kd_1: { kaynak: require('../assets/ses/insan/gulus_M_yasli_kd_1.m4a'), ms: 918 },
};
/** Aynı anın çeşitleri: an ya da an_ses → dosyalar. */
export const INSAN_HAVUZ: Record<string, readonly string[]> = {
  gulus_F_genc: ['gulus_F_genc_1'],
  gulus_F_orta: ['gulus_F_orta_1'],
  gulus_F_yasli: ['gulus_F_yasli_1'],
  gulus_M_genc: ['gulus_M_genc_1'],
  gulus_M_genc_kd: ['gulus_M_genc_kd_1'],
  gulus_M_orta_oa: ['gulus_M_orta_oa_1'],
  gulus_M_yasli_kd: ['gulus_M_yasli_kd_1'],
};
