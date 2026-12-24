// Yayın öncesi oynanabilirlik turu (ilk 10 dakika, ipuçları, sıradaki adım, yıl karnesi, reşit anı): "anahtar": [tr, en, es, pt, ar, ru].
export const rows: Record<string, string[]> = {
  // Çocukluğun ay notu (mektep takviminden)
  "not.c.yol": ["Yolun ayrılmak üzere: mektep mi, çıraklık mı?", "Your road is about to fork: school or apprenticeship?", "Tu camino está por bifurcarse: ¿escuela o aprendizaje?", "O teu caminho vai bifurcar-se: escola ou aprendizagem?", "طريقك على وشك أن يتفرّع: المكتب أم الصنعة؟", "Скоро развилка: школа или ученичество?"],
  "not.c.usta": ["On üçünde bir usta kapını çalacak.", "At thirteen, a master will come knocking.", "A los trece, un maestro llamará a tu puerta.", "Aos treze, um mestre virá bater à tua porta.", "في الثالثة عشرة سيطرق بابك معلّم صنعة.", "В тринадцать лет в дверь постучит мастер."],
  "not.c.sinav": ["Yıl sonu sınavına %1 ay kaldı.", "%1 months until the year-end exam.", "Faltan %1 meses para el examen de fin de año.", "Faltam %1 meses para o exame de fim de ano.", "بقي %1 شهر على امتحان آخر السنة.", "До годового экзамена месяцев: %1."],
  "not.c.kart": ["Mektepte yakında bir sınama seni bekliyor.", "A test awaits you at school soon.", "Pronto te espera una prueba en la escuela.", "Em breve espera-te uma prova na escola.", "اختبار ينتظرك قريبًا في المكتب.", "Скоро в школе ждёт испытание."],
  // Bağlamsal ipucu şeritleri (tek seferlik)
  "ipucu.karar": ["Seçimlerin hatırlanır.", "Your choices are remembered.", "Tus decisiones se recuerdan.", "As tuas escolhas são lembradas.", "اختياراتك لا تُنسى.", "Выборы запоминаются."],
  "ipucu.uzunBas": ["Pusulaya uzun bas: altı ay geçer.", "Hold the compass: six months pass.", "Mantén pulsada la brújula: pasan seis meses.", "Mantém premida a bússola: passam seis meses.", "اضغط البوصلة مطوّلًا: تمرّ ستة أشهر.", "Удерживайте компас: пройдёт полгода."],
  "ipucu.aclik": ["Karnın acıktı: Sofra'dan ye.", "You are hungry: eat from the Table.", "Tienes hambre: come en la Mesa.", "Tens fome: come na Mesa.", "أنت جائع: كُل من المائدة.", "Голод: поешьте за Столом."],
  "ipucu.tamam": ["Anladım", "Got it", "Entendido", "Entendido", "فهمت", "Понятно"],
  "iz.hatirla": ["Bu seçim hatırlanacak", "This choice will be remembered", "Esta decisión será recordada", "Esta escolha será lembrada", "هذا الاختيار لن يُنسى", "Этот выбор запомнится"],
  // Ana ekran: sıradaki adım
  "sira.baslik": ["Sıradaki adım", "Next step", "Siguiente paso", "Próximo passo", "الخطوة التالية", "Следующий шаг"],
  "sira.stat": ["%1 özellik puanını dağıt", "Spend %1 attribute points", "Reparte %1 puntos de atributo", "Distribui %1 pontos de atributo", "وزّع %1 من نقاط الصفات", "Распределите очки качеств: %1"],
  "sira.huner": ["Yeni bir hüner seçebilirsin", "You can choose a new talent", "Puedes elegir un nuevo talento", "Podes escolher um novo talento", "يمكنك اختيار موهبة جديدة", "Можно выбрать новый талант"],
  "sira.niyet": ["Bu yılın niyetini seç", "Choose this year's intent", "Elige el propósito de este año", "Escolhe o propósito deste ano", "اختر نيّة هذا العام", "Выберите намерение на этот год"],
  "sira.sinav": ["Ustalık sınavına hazırsın", "You are ready for the mastery exam", "Estás listo para el examen de maestría", "Estás pronto para o exame de mestria", "أنت مستعد لامتحان الإتقان", "Можно сдавать экзамен на мастерство"],
  "sira.is": ["Kesen inceliyor: bir iş tut", "Your purse is thin: find work", "Tu bolsa adelgaza: busca trabajo", "A tua bolsa está a esvaziar: arranja trabalho", "كيسك يخفّ: ابحث عن عمل", "Кошелёк тощает: найдите работу"],
  // Yıl karnesi
  "yr.fark": ["Geçen yıla göre", "Compared to last year", "Respecto al año pasado", "Em relação ao ano passado", "مقارنة بالعام الماضي", "По сравнению с прошлым годом"],
  "yr.gelecek": ["Gelecek yıl", "The year ahead", "El año que viene", "O ano que vem", "العام المقبل", "Впереди"],
  "yr.st": ["Özellik", "Attributes", "Atributos", "Atributos", "الصفات", "Качества"],
  "yr.sk": ["Beceri", "Skills", "Habilidades", "Perícias", "المهارات", "Навыки"],
  // Reşit anı (13 yaş)
  "resit.git.niyet": ["Niyetini seç", "Choose your intent", "Elige tu propósito", "Escolhe o teu propósito", "اختر نيّتك", "Выбрать намерение"],
  "resit.git.meslek": ["Bir iş tut", "Find work", "Busca trabajo", "Arranja trabalho", "ابحث عن عمل", "Найти работу"],
  "menu.yeni": ["YENİ", "NEW", "NUEVO", "NOVO", "جديد", "НОВОЕ"],
};
