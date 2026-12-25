// Han salonu: bütün hanın göründüğü sohbet odası, özel masa ve ozanın sazı.
const v = (tr: string, en: string, es: string, pt: string, ar: string, ru: string) => [tr, en, es, pt, ar, ru];
export const rows: Record<string, string[]> = {
  "onl.hh.bos_masa_yok": v("Boş masa kalmadı; birazdan yine dene.", "No free table left; try again shortly.", "No quedan mesas libres; prueba en un rato.", "Não há mesa livre; tente daqui a pouco.", "لا مائدة شاغرة؛ حاول بعد قليل.", "Свободных столов нет; попробуйте чуть позже."),
};
