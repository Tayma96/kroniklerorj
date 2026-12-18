// Çevrimiçi dünya düzeltmeleri (17 Aralık): siyaset ekranı (aday, oy, onay, yetki, itiraz, darbe, özerklik), makam haberi,
// yerleşim önerisi. Bütün diziler [tr, en, es, pt, ar, ru] sırasındadır; AR/RU cinsiyet nötr anlatılır.
const v = (tr: string, en: string, es: string, pt: string, ar: string, ru: string) => [tr, en, es, pt, ar, ru];
export const rows: Record<string, string[]> = {
  "onl.hh.oy_kidem_yok": v("Bu yerleşime yeni geldin; oy vermek için burada en az 2 oyun ayı geçirmelisin.", "You are new here; you must spend at least 2 game months in this settlement before voting.", "Acabas de llegar; debes pasar al menos 2 meses de juego aquí antes de votar.", "Você acabou de chegar; precisa passar pelo menos 2 meses de jogo aqui antes de votar.", "وصلتَ حديثًا؛ يلزم قضاء شهرين من أشهر اللعب هنا على الأقل قبل التصويت.", "Вы недавно здесь; голосовать можно после 2 игровых месяцев в этом поселении."),
};
