// Yayın öncesi oynanabilirlik turu (ilk 10 dakika, ipuçları, sıradaki adım, yıl karnesi, reşit anı): "anahtar": [tr, en, es, pt, ar, ru].
export const rows: Record<string, string[]> = {
  // Çocukluğun ay notu (mektep takviminden)
  "not.c.yol": ["Yolun ayrılmak üzere: mektep mi, çıraklık mı?", "Your road is about to fork: school or apprenticeship?", "Tu camino está por bifurcarse: ¿escuela o aprendizaje?", "O teu caminho vai bifurcar-se: escola ou aprendizagem?", "طريقك على وشك أن يتفرّع: المكتب أم الصنعة؟", "Скоро развилка: школа или ученичество?"],
  "not.c.usta": ["On üçünde bir usta kapını çalacak.", "At thirteen, a master will come knocking.", "A los trece, un maestro llamará a tu puerta.", "Aos treze, um mestre virá bater à tua porta.", "في الثالثة عشرة سيطرق بابك معلّم صنعة.", "В тринадцать лет в дверь постучит мастер."],
  "not.c.sinav": ["Yıl sonu sınavına %1 ay kaldı.", "%1 months until the year-end exam.", "Faltan %1 meses para el examen de fin de año.", "Faltam %1 meses para o exame de fim de ano.", "بقي %1 شهر على امتحان آخر السنة.", "До годового экзамена месяцев: %1."],
  "not.c.kart": ["Mektepte yakında bir sınama seni bekliyor.", "A test awaits you at school soon.", "Pronto te espera una prueba en la escuela.", "Em breve espera-te uma prova na escola.", "اختبار ينتظرك قريبًا في المكتب.", "Скоро в школе ждёт испытание."],
  // Bağlamsal ipucu şeritleri (tek seferlik)
  "ipucu.karar": ["Seçimlerin hatırlanır: bazıları yıllar sonra karşına çıkar.", "Your choices are remembered: some return years later.", "Tus decisiones se recuerdan: algunas vuelven años después.", "As tuas escolhas são lembradas: algumas voltam anos depois.", "اختياراتك لا تُنسى: بعضها يعود بعد سنوات.", "Выборы запоминаются: некоторые вернутся через годы."],
  "ipucu.uzunBas": ["İlerle düğmesine uzun basarsan altı ay birden geçer; önemli bir şey olursa durur.", "Hold the advance button to pass six months at once; it stops if something important happens.", "Mantén pulsado el botón de avanzar para pasar seis meses; se detiene si ocurre algo importante.", "Mantém premido o botão de avançar para passar seis meses; para se algo importante acontecer.", "اضغط مطوّلًا على زر التقدّم لتمضي ستة أشهر دفعة واحدة؛ يتوقف إن حدث أمر مهم.", "Удерживайте кнопку хода, чтобы пройти полгода сразу; ход остановится, если случится важное."],
  "ipucu.aclik": ["Karnın acıktı. Sofra'dan ye; aç kalmak sağlığını eritir.", "You are hungry. Eat from the Table; hunger wears down your health.", "Tienes hambre. Come en la Mesa; el hambre desgasta tu salud.", "Tens fome. Come na Mesa; a fome desgasta a tua saúde.", "أنت جائع. كُل من المائدة؛ فالجوع يُنهك الصحة.", "Голод. Поешьте за Столом: голод подтачивает здоровье."],
  "ipucu.tamam": ["Anladım", "Got it", "Entendido", "Entendido", "فهمت", "Понятно"],
  "iz.hatirla": ["Bu seçim hatırlanacak", "This choice will be remembered", "Esta decisión será recordada", "Esta escolha será lembrada", "هذا الاختيار لن يُنسى", "Этот выбор запомнится"],
  // Ana ekran: sıradaki adım
  "sira.baslik": ["Sıradaki adım", "Next step", "Siguiente paso", "Próximo passo", "الخطوة التالية", "Следующий шаг"],
  "sira.stat": ["%1 özellik puanını dağıt", "Spend %1 attribute points", "Reparte %1 puntos de atributo", "Distribui %1 pontos de atributo", "وزّع %1 من نقاط الصفات", "Распределите очки качеств: %1"],
  "sira.huner": ["Yeni bir hüner seçebilirsin", "You can choose a new talent", "Puedes elegir un nuevo talento", "Podes escolher um novo talento", "يمكنك اختيار موهبة جديدة", "Можно выбрать новый талант"],
  "sira.niyet": ["Bu yılın niyetini seç", "Choose this year's intent", "Elige el propósito de este año", "Escolhe o propósito deste ano", "اختر نيّة هذا العام", "Выберите намерение на этот год"],
  "sira.sinav": ["Ustalık sınavına hazırsın", "You are ready for the mastery exam", "Estás listo para el examen de maestría", "Estás pronto para o exame de mestria", "أنت مستعد لامتحان الإتقان", "Можно сдавать экзамен на мастерство"],
  "sira.is": ["Kesen inceliyor: bir iş tut", "Your purse is thin: find work", "Tu bolsa adelgaza: busca trabajo", "A tua bolsa está a esvaziar: arranja trabalho", "كيسك يخفّ: ابحث عن عمل", "Кошелёк тощает: найдите работу"],
  "sira.mektep": ["Mektebe uğra, derse otur", "Visit the school and attend a lesson", "Pasa por la escuela y asiste a clase", "Passa pela escola e assiste a uma aula", "زُر المكتب واحضر درسًا", "Зайдите в школу на урок"],
  // Yıl karnesi
  "yr.fark": ["Geçen yıla göre", "Compared to last year", "Respecto al año pasado", "Em relação ao ano passado", "مقارنة بالعام الماضي", "По сравнению с прошлым годом"],
  "yr.gelecek": ["Gelecek yıl", "The year ahead", "El año que viene", "O ano que vem", "العام المقبل", "Впереди"],
  "yr.st": ["Özellik", "Attributes", "Atributos", "Atributos", "الصفات", "Качества"],
  "yr.sk": ["Beceri", "Skills", "Habilidades", "Perícias", "المهارات", "Навыки"],
  // Reşit anı (13 yaş)
  "resit.title": ["Reşit Oldun", "Coming of Age", "Mayoría de edad", "Maioridade", "بلوغ الرشد", "Совершеннолетие"],
  "resit.x": ["On üç yaşına bastın. Artık kendi yolunu seçebilirsin.", "You have turned thirteen. Now you can choose your own road.", "Has cumplido trece años. Ahora puedes elegir tu propio camino.", "Fizeste treze anos. Agora podes escolher o teu próprio caminho.", "بلغت الثالثة عشرة. صار بوسعك أن تختار طريقك.", "Исполнилось тринадцать. Теперь можно выбрать свой путь."],
  "resit.yeni": ["Yeni açılanlar", "Newly opened", "Recién abierto", "Agora disponível", "ما فُتح حديثًا", "Теперь доступно"],
  "resit.git.usta": ["Usta kapısına bak", "See the master's offer", "Ver la oferta del maestro", "Ver a oferta do mestre", "اطّلع على عرض المعلّم", "Посмотреть предложение мастера"],
  "resit.git.niyet": ["Niyetini seç", "Choose your intent", "Elige tu propósito", "Escolhe o teu propósito", "اختر نيّتك", "Выбрать намерение"],
  "resit.git.meslek": ["Bir iş tut", "Find work", "Busca trabajo", "Arranja trabalho", "ابحث عن عمل", "Найти работу"],
  "resit.sonra": ["Sonra bakarım", "Later", "Más tarde", "Mais tarde", "لاحقًا", "Позже"],
  "menu.yeni": ["YENİ", "NEW", "NUEVO", "NOVO", "جديد", "НОВОЕ"],
};
