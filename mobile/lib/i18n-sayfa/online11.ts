// Faz 16 handa sesli sohbet (WePlay tarzı): mikrofon, konuşan plakası, söz isteme, masa başının ses kesmesi,
// yerel sessize alma, sesin neden kapalı olduğu ve yeni hata kodları. [tr, en, es, pt, ar, ru]
// AR/RU nötr anlatım (oyuncuya cinsiyetli fiil yok). Ses kaydedilmez; metinler bunu açıkça söyler.
export const rows: Record<string, string[]> = {
  // ---------------------------------------------------------------- mikrofon
  "onl.ses.mikAc": ["Mikrofonu aç", "Turn microphone on", "Activar micrófono", "Ligar microfone", "تشغيل الميكروفون", "Включить микрофон"],
  "onl.ses.mikKapat": ["Mikrofonu kapat", "Turn microphone off", "Desactivar micrófono", "Desligar microfone", "إيقاف الميكروفون", "Выключить микрофон"],
  "onl.ses.mikAcErisim": ["Mikrofonu aç: odadakiler seni duyar", "Turn microphone on: everyone here hears you", "Activar micrófono: todos aquí te oirán", "Ligar microfone: todos aqui vão ouvir", "تشغيل الميكروفون: يسمع الحاضرون الصوت", "Включить микрофон: вас услышат все здесь"],
  "onl.ses.mikKapatErisim": ["Mikrofonu kapat: artık duyulmazsın", "Turn microphone off: you will no longer be heard", "Desactivar micrófono: dejarán de oírte", "Desligar microfone: não vão mais ouvir você", "إيقاف الميكروفون: لن يُسمع صوتك بعد الآن", "Выключить микрофон: голос больше не будет слышен"],
  "onl.ses.izinYok": ["Mikrofon izni verilmedi. Telefon ayarlarından Kronikler'e mikrofon izni verebilirsin.", "Microphone permission was not given. You can allow it for Kronikler in your phone settings.", "No se concedió el permiso de micrófono. Puedes darlo a Kronikler en los ajustes del teléfono.", "A permissão do microfone não foi dada. Você pode permitir para o Kronikler nas configurações do celular.", "لم يُمنح إذن الميكروفون. يمكن منحه لتطبيق Kronikler من إعدادات الهاتف.", "Доступ к микрофону не дан. Его можно разрешить для Kronikler в настройках телефона."],
  "onl.ses.kesildin": ["Sesin kesildi; burada mikrofon açamazsın. Yazmaya devam edebilirsin.", "Your voice was cut; you cannot use the microphone here. You can keep writing.", "Te han quitado la voz; aquí no puedes usar el micrófono. Puedes seguir escribiendo.", "A tua voz foi cortada; aqui não podes usar o microfone. Podes continuar a escrever.", "قُطع الصوت؛ لا يمكن تشغيل الميكروفون هنا. الكتابة ما زالت متاحة.", "Голос отключён; микрофон здесь недоступен. Писать по-прежнему можно."],

  // ---------------------------------------------------------------- ayakta dinleme ve söz isteme
  "onl.ses.sozIste": ["Söz iste", "Ask for the floor", "Pedir la palabra", "Pedir a palavra", "طلب الكلمة", "Попросить слова"],
  "onl.ses.sozGeri": ["Söz isteğini geri al", "Withdraw your request", "Retirar la petición", "Retirar o pedido", "سحب طلب الكلمة", "Отозвать просьбу"],
  "onl.ses.sozVer": ["Söz ver", "Give the floor", "Dar la palabra", "Dar a palavra", "منح الكلمة", "Дать слово"],
  "onl.ses.reddet": ["Reddet", "Decline", "Rechazar", "Recusar", "رفض", "Отклонить"],

  // ---------------------------------------------------------------- kişi paneli
  "onl.ses.sesiniAc": ["Sesini geri aç", "Give their voice back", "Devolver la voz", "Devolver a voz", "إعادة الصوت", "Вернуть голос"],

  // ---------------------------------------------------------------- plaka erişim metinleri
  "onl.ses.plaka.konusuyor": ["konuşuyor", "speaking", "hablando", "falando", "يتحدث الآن", "говорит"],
  "onl.ses.plaka.acik": ["mikrofonu açık", "microphone on", "micrófono activo", "microfone ligado", "الميكروفون يعمل", "микрофон включён"],
  "onl.ses.plaka.kesik": ["sesi kesildi", "voice cut", "sin voz", "voz cortada", "الصوت مقطوع", "голос отключён"],

  // ---------------------------------------------------------------- ses neden yok
  "onl.ses.neden.sunucu": ["Sesli sohbet bu sunucuda henüz açılmadı; yazarak konuşabilirsin.", "Voice chat is not enabled on this server yet; you can write instead.", "El chat de voz aún no está activo en este servidor; puedes escribir.", "O chat de voz ainda não está ativo neste servidor; podes escrever.", "الدردشة الصوتية غير مفعّلة على هذا الخادم بعد؛ الكتابة متاحة.", "Голосовой чат на этом сервере пока не включён; можно писать."],
  "onl.ses.neden.masa": ["Bu masa sessiz masa; yalnız yazarak konuşulur.", "This is a quiet table; talk happens in text only.", "Esta es una mesa silenciosa; solo se habla por escrito.", "Esta é uma mesa silenciosa; só se conversa por escrito.", "هذه طاولة صامتة؛ الحديث فيها كتابةً فقط.", "Это тихий стол: здесь общаются только текстом."],
  "onl.ses.neden.surum": ["Sesli sohbet için uygulamanın yeni sürümü gerekiyor (Expo Go'da çalışmaz).", "Voice chat needs the new version of the app (it does not work in Expo Go).", "El chat de voz necesita la nueva versión de la app (no funciona en Expo Go).", "O chat de voz precisa da nova versão do app (não funciona no Expo Go).", "تحتاج الدردشة الصوتية إلى الإصدار الجديد من التطبيق (لا تعمل في Expo Go).", "Для голосового чата нужна новая версия приложения (в Expo Go он не работает)."],

  // ---------------------------------------------------------------- hata kodları (onl.hh.<kod>)
  "onl.hh.ses_kapali": ["Sesli sohbet şu an kapalı.", "Voice chat is off right now.", "El chat de voz está desactivado ahora.", "O chat de voz está desligado agora.", "الدردشة الصوتية متوقفة الآن.", "Голосовой чат сейчас выключен."],
  "onl.hh.ses_hatasi": ["Ses bağlantısı kurulamadı; biraz sonra yeniden dene.", "The voice connection could not be made; try again shortly.", "No se pudo conectar el audio; inténtalo de nuevo en un momento.", "Não foi possível conectar o áudio; tente de novo daqui a pouco.", "تعذّر إنشاء اتصال الصوت؛ حاول مجددًا بعد قليل.", "Не удалось подключить звук; попробуй чуть позже."],
  "onl.hh.masa_sessiz": ["Bu masa sessiz masa; ses açılamaz.", "This is a quiet table; voice cannot be used.", "Esta es una mesa silenciosa; no se puede usar la voz.", "Esta é uma mesa silenciosa; a voz não pode ser usada.", "هذه طاولة صامتة؛ لا يمكن استخدام الصوت.", "Это тихий стол: голос здесь недоступен."],
  "onl.hh.masada_degil": ["Bağlantı henüz kurulmadı; birazdan yine dene.", "Not connected yet; try again in a moment.", "Aún no hay conexión; prueba en un momento.", "Ainda sem ligação; tenta daqui a pouco.", "لم يكتمل الاتصال بعد؛ جرّب بعد لحظات.", "Связь ещё не установлена; попробуйте чуть позже."],
  "onl.hh.ses_oturumu_yok": ["Ses bağlantısı kapanmış; mikrofonu yeniden aç.", "The voice connection has closed; turn the microphone on again.", "La conexión de voz se cerró; vuelve a activar el micrófono.", "A conexão de voz foi fechada; ligue o microfone de novo.", "أُغلق اتصال الصوت؛ شغّل الميكروفون من جديد.", "Голосовое соединение закрыто; включи микрофон снова."],
  "onl.hh.sesi_kesildi": ["Sesin kesildi; burada mikrofon açamazsın.", "Your voice was cut; you cannot use the microphone here.", "Te han quitado la voz; aquí no puedes usar el micrófono.", "A tua voz foi cortada; aqui não podes usar o microfone.", "قُطع الصوت؛ لا يمكن تشغيل الميكروفون هنا.", "Голос отключён; микрофон здесь недоступен."],
  "onl.hh.soz_istegi_yok": ["Bu söz isteği artık yok.", "This request for the floor no longer exists.", "Esta petición de palabra ya no existe.", "Este pedido de palavra não existe mais.", "طلب الكلمة هذا لم يعد قائمًا.", "Этой просьбы слова больше нет."],
};
