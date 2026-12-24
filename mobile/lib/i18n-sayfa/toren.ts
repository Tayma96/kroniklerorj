// Devir töreni ve Hayat Kartı: sahne başına tek kısa cümle, seçenekte ad + en çok altı kelime.
// Dizi: [tr, en, es, pt, ar, ru]. AR/RU cinsiyet nötr.
export const rows: Record<string, string[]> = {
  "toren.s.varis": ["Ocağı kim devralsın?", "Who takes the hearth?", "¿Quién recibe el hogar?", "Quem recebe o lar?", "من يتسلّم الموقد؟", "Кому передать очаг?"],
  "toren.s.vasiyet": ["Malın nasıl bölünsün?", "How is the wealth shared?", "¿Cómo se reparten los bienes?", "Como se partilham os bens?", "كيف تُقسَم التركة؟", "Как разделить добро?"],
  "toren.s.soz": ["Son sözün ne olsun?", "What are your last words?", "¿Cuáles son tus últimas palabras?", "Quais são as tuas últimas palavras?", "ما الكلمة الأخيرة؟", "Каким будет последнее слово?"],
  "toren.s.soy": ["Soydan ne kalsın?", "What should the line keep?", "¿Qué conserva el linaje?", "O que guarda a linhagem?", "ماذا يبقى من النسب؟", "Что сохранит род?"],
  "toren.basla": ["Vârisini seç", "Choose your heir", "Elige a tu heredero", "Escolhe o teu herdeiro", "اختيار الوريث", "Выбрать наследника"],
  "toren.ileri": ["Devam", "Continue", "Continuar", "Continuar", "متابعة", "Дальше"],
  "toren.devret": ["Mumu devret", "Pass the flame", "Pasa la llama", "Passa a chama", "تسليم الشعلة", "Передать пламя"],
  "toren.kalan": ["Vârise kalan", "Left to the heir", "Queda al heredero", "Fica ao herdeiro", "نصيب الوريث", "Наследнику"],
  "toren.puan": ["puan", "points", "puntos", "pontos", "نقاط", "очки"],
  "toren.akce": ["akçe", "akçe", "akçe", "akçe", "أقجة", "акче"],
  "toren.saygin": ["saygınlık", "repute", "reputación", "reputação", "السمعة", "репутация"],
  "toren.tapu": ["tapu", "deeds", "escrituras", "escrituras", "الصكوك", "купчие"],
  "toren.ayrinti": ["Ayrıntı", "Details", "Detalles", "Detalhes", "التفاصيل", "Подробнее"],
  "toren.kapat": ["Kapat", "Close", "Cerrar", "Fechar", "إغلاق", "Закрыть"],
  "toren.onceki": ["Önceki aday", "Previous candidate", "Candidato anterior", "Candidato anterior", "المرشّح السابق", "Предыдущий кандидат"],
  "toren.sonraki": ["Sonraki aday", "Next candidate", "Candidato siguiente", "Candidato seguinte", "المرشّح التالي", "Следующий кандидат"],
  "toren.yas": ["%1 yaşında", "Age %1", "%1 años", "%1 anos", "العمر %1", "Возраст %1"],
  "toren.adim": ["Sahne %1/%2", "Scene %1 of %2", "Escena %1 de %2", "Cena %1 de %2", "المشهد %1 من %2", "Сцена %1 из %2"],
  "toren.gec": ["Geçmek için dokun", "Tap to skip", "Toca para saltar", "Toca para saltar", "المس للتخطّي", "Коснись, чтобы пропустить"],
  // Vasiyet
  "toren.w.esit": ["Yarısı vârise, geçiş huzurlu", "Half to the heir, in peace", "La mitad al heredero, en paz", "Metade ao herdeiro, em paz", "النصف للوريث، بسلام", "Половина наследнику, без ссор"],
  "toren.w.tek": ["Çoğu vârise, dedikodu artar", "Most to the heir, gossip rises", "Casi todo al heredero, crecen los rumores", "Quase tudo ao herdeiro, crescem os rumores", "معظمها للوريث، وتكثر الأقاويل", "Почти всё наследнику, растут пересуды"],
  "toren.w.hayir": ["Bir kısmı yoksula, saygınlık artar", "Some to the poor, repute rises", "Parte a los pobres, sube la reputación", "Parte aos pobres, sobe a reputação", "بعضها للفقراء، وتعلو السمعة", "Часть бедным, растёт репутация"],
  // Son söz
  "toren.lw.adimizi_yasat": ["Vâris şöhretle başlar", "The heir begins with renown", "El heredero empieza con renombre", "O herdeiro começa com renome", "يبدأ الوريث بالصيت", "Наследник начнёт с известностью"],
  "toren.lw.helalles": ["Vâris itibarla başlar", "The heir begins with standing", "El heredero empieza con estima", "O herdeiro começa com estima", "يبدأ الوريث بالمكانة", "Наследник начнёт с уважением"],
  "toren.lw.sirrini_ver": ["Vâris ticarete yatkın başlar", "The heir has a knack for trade", "El heredero tiene maña de mercader", "O herdeiro tem jeito para o comércio", "يبدأ الوريث بميلٍ إلى التجارة", "Наследник начнёт со склонностью к торговле"],
  // Vârisin ağzından (törenin son satırı)
  "toren.soz.adimizi_yasat": ["Adımız bende yaşayacak.", "Our name will live on in me.", "Nuestro nombre vivirá en mí.", "O nosso nome viverá em mim.", "سيحيا اسمنا بي.", "Наше имя будет жить во мне."],
  "toren.soz.helalles": ["Kapımız herkese açık kalacak.", "Our door will stay open to all.", "Nuestra puerta seguirá abierta a todos.", "A nossa porta ficará aberta a todos.", "سيبقى بابنا مفتوحًا للجميع.", "Наша дверь останется открытой для всех."],
  "toren.soz.sirrini_ver": ["Sırrın bende, sözün kulağımda.", "Your secret is safe with me.", "Tu secreto queda conmigo.", "O teu segredo fica comigo.", "سرّك في أمان معي.", "Твоя тайна останется со мной."],
  "toren.soz.kul": ["Bu ocak yeniden yanacak.", "This hearth will burn again.", "Este hogar volverá a arder.", "Este lar voltará a arder.", "سيشتعل هذا الموقد من جديد.", "Этот очаг загорится снова."],
  // Mersiye (törenin ilk sahnesi)
  "toren.kart": ["Hayat Kartı", "Life Card", "Carta de Vida", "Carta de Vida", "بطاقة الحياة", "Карта жизни"],
  "toren.anlar": ["Bu ömürden kalanlar", "What this life leaves", "Lo que deja esta vida", "O que esta vida deixa", "ما يبقى من هذا العمر", "Что осталось от этой жизни"],
  "toren.serit": ["Hayat şeridi", "Life reel", "La vida en imágenes", "A vida em imagens", "شريط الحياة", "Лента жизни"],
  // Küllerden yeni ocak
  "toren.s.ocak": ["Ocağı kim yeniden yaksın?", "Who relights the hearth?", "¿Quién reaviva el hogar?", "Quem reacende o lar?", "من يوقد الموقد من جديد؟", "Кто вновь зажжёт очаг?"],
  "toren.kadin": ["Bir kız", "A girl", "Una niña", "Uma menina", "فتاة", "Девочка"],
  "toren.erkek": ["Bir oğlan", "A boy", "Un niño", "Um menino", "فتى", "Мальчик"],
  // Hayat Kartı
  "kart.anlar": ["Büyük kararlar", "Great choices", "Grandes decisiones", "Grandes decisões", "القرارات الكبرى", "Главные решения"],
  "kart.suruyor": ["bugün", "today", "hoy", "hoje", "اليوم", "сегодня"],
  "kart.bos": ["Hikâyenin ilk sayfası yazılıyor", "The first page is being written", "Se escribe la primera página", "Escreve-se a primeira página", "تُكتب الصفحة الأولى", "Пишется первая страница"],
  "kart.nesil": ["%1. nesil", "Generation %1", "Generación %1", "Geração %1", "الجيل %1", "Поколение %1"],
  "rom.bolum.ac": ["Bölümü aç", "Open chapter", "Abrir capítulo", "Abrir capítulo", "فتح الفصل", "Открыть главу"],
  "rom.gunluk": ["Günlükten %1 satır daha", "%1 more journal lines", "%1 líneas más del diario", "Mais %1 linhas do diário", "أسطر أخرى من اليوميات: %1", "Ещё строк из дневника: %1"],
};
