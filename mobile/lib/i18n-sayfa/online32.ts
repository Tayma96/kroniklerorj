// Oyun testi (çevrimiçi) düzeltmeleri 3: bağımsız devlet paneli, yemin, divan dileği ve takvimle yazılan aylar.
// Bütün diziler [tr, en, es, pt, ar, ru] sırasındadır. AR/RU cinsiyet nötr.
const v = (tr: string, en: string, es: string, pt: string, ar: string, ru: string): string[] => [tr, en, es, pt, ar, ru];
export const rows: Record<string, string[]> = {
  "onl.dv.baslik": v("Bağımsız devlet", "Independent state", "Estado independiente", "Estado independente", "دولة مستقلة", "Независимое государство"),
  "onl.dv.eskiBaslik": v("Sultanlığa dönen devlet", "State returned to the Sultanate", "Estado que volvió al sultanato", "Estado que voltou ao sultanato", "دولة عادت إلى السلطنة", "Государство, вернувшееся в султанат"),
  "onl.dv.bey": v("Bey", "Bey", "Bey", "Bei", "البيك", "Бей"),
  "onl.dv.kurulus": v("Kuruluş", "Founded", "Fundación", "Fundação", "التأسيس", "Основано"),
  "onl.dv.vergi": v("Halk vergisi", "People's tax", "Impuesto del pueblo", "Imposto do povo", "ضريبة الأهالي", "Налог с народа"),
  "onl.dv.divan": v("Divan", "Divan", "Diván", "Divã", "الديوان", "Диван"),
  "onl.dv.divanBos": v("Henüz üye yok", "No members yet", "Aún sin miembros", "Ainda sem membros", "لا أعضاء بعد", "Пока нет членов"),
  "onl.dv.kararlar": v("Beyin kararları", "The Bey's decisions", "Decisiones del bey", "Decisões do bei", "قرارات البيك", "Решения бея"),
  "onl.dv.kaydet": v("Karar ver", "Decide", "Decidir", "Decidir", "قرِّر", "Решить"),
  "onl.dv.karar": v("Kararın kayda geçti.", "Your decision was recorded.", "Tu decisión quedó registrada.", "A tua decisão foi registada.", "سُجّل قرارك.", "Решение записано."),

  "onl.dv.adBaslik": v("Devletin adı", "Name of the state", "Nombre del estado", "Nome do estado", "اسم الدولة", "Название государства"),
  "onl.dv.adKural": v("3–32 harf. Bölgedeki herkes görür.", "3–32 letters. Everyone in the region sees it.", "De 3 a 32 letras. Lo ve toda la región.", "De 3 a 32 letras. Toda a região o vê.", "من 3 إلى 32 حرفًا، ويراه كل أهل الإقليم.", "3–32 буквы. Видят все в области."),
  "onl.dv.adKaydet": v("Adı değiştir", "Change the name", "Cambiar el nombre", "Mudar o nome", "غيّر الاسم", "Сменить название"),
  "onl.dv.adOldu": v("Devletin adı değişti.", "The state has a new name.", "El estado tiene un nuevo nombre.", "O estado tem um novo nome.", "تغيّر اسم الدولة.", "Название государства изменено."),

  "onl.dv.vergiAlt": v("Halk vergisini artık vali değil, bey koyar. Ay dönümünde işler.", "The Bey, not the governor, now sets the people's tax. It applies at the turn of the month.", "Ahora el bey, no el gobernador, fija el impuesto. Se aplica al cambiar el mes.", "Agora é o bei, não o governador, que fixa o imposto. Aplica-se na virada do mês.", "البيك هو من يحدد الضريبة الآن لا الوالي، وتسري عند مطلع الشهر.", "Налог теперь назначает бей, а не наместник. Действует с началом месяца."),
  "onl.dv.vergiOldu": v("Vergi oranı kaydedildi; ay dönümünde işler.", "The tax rate is recorded; it applies at the turn of the month.", "Tasa registrada; se aplica al cambiar el mes.", "Taxa registada; aplica-se na virada do mês.", "سُجّلت نسبة الضريبة وتسري عند مطلع الشهر.", "Ставка записана; действует с началом месяца."),
  "onl.dv.valiKapali": v("Bağımsız devlet varken halk vergisini devletin beyi koyar. Valinin vergi yetkisi, devlet Sultanlığa dönerse açılır.", "While the state is independent, its Bey sets the people's tax. The governor's tax power returns if the state rejoins the Sultanate.", "Mientras el estado sea independiente, su bey fija el impuesto. La potestad del gobernador vuelve si el estado regresa al sultanato.", "Enquanto o estado for independente, o bei fixa o imposto. O poder do governador volta se o estado regressar ao sultanato.", "ما دامت الدولة مستقلة فالبيك هو من يحدد الضريبة. وتعود صلاحية الوالي إذا عادت الدولة إلى السلطنة.", "Пока государство независимо, налог назначает его бей. Право наместника вернётся, если государство вернётся в султанат."),
  "onl.dv.kapaliYetki": v("Bu yetki şu an kapalı.", "This power is closed for now.", "Esta potestad está cerrada por ahora.", "Este poder está fechado por agora.", "هذه الصلاحية مغلقة الآن.", "Это право сейчас закрыто."),

  "onl.dv.mogol": v("Moğol'a karşı tutum", "Stance towards the Mongols", "Postura ante los mongoles", "Postura perante os mongóis", "الموقف من المغول", "Отношение к монголам"),
  "onl.dv.mogol.harac": v("Haraç öde", "Pay tribute", "Pagar tributo", "Pagar tributo", "دفع الجزية", "Платить дань"),
  "onl.dv.mogol.diren": v("Diren", "Resist", "Resistir", "Resistir", "المقاومة", "Сопротивляться"),
  "onl.dv.mogol.harac.alt": v("Her ay toplanan verginin yüzde %1 kadarı kasadan Moğol'a gider.", "Each month %1% of the tax collected leaves the treasury for the Mongols.", "Cada mes, el %1% del impuesto recaudado sale de la caja para los mongoles.", "Todos os meses, %1% do imposto recolhido sai da caixa para os mongóis.", "يخرج من الخزينة كل شهر %1% من الضريبة إلى المغول.", "Каждый месяц %1% собранного налога уходит из казны монголам."),
  "onl.dv.mogol.diren.alt": v("Kasadan haraç çıkmaz; tutum kayıtlarda açık durur.", "No tribute leaves the treasury; the stance stays on record.", "No sale tributo de la caja; la postura queda registrada.", "Nenhum tributo sai da caixa; a postura fica registada.", "لا تخرج جزية من الخزينة، ويبقى الموقف مسجلًا.", "Дань из казны не уходит; позиция остаётся в записях."),

  "onl.dv.sultan": v("Sultanlık", "Sultanate", "Sultanato", "Sultanato", "السلطنة", "Султанат"),
  "onl.dv.sultan.bagimsiz": v("Sultan'dan bağımsız", "Independent of the Sultan", "Independiente del sultán", "Independente do sultão", "مستقلة عن السلطان", "Независимо от султана"),
  "onl.dv.sultan.barisTalebi": v("Barış talebi yanıt bekliyor", "Peace request awaiting a reply", "Petición de paz en espera", "Pedido de paz à espera", "طلب الصلح ينتظر الرد", "Просьба о мире ждёт ответа"),
  "onl.dv.sultan.sultanligaDondu": v("Sultanlığa döndü", "Returned to the Sultanate", "Volvió al sultanato", "Voltou ao sultanato", "عادت إلى السلطنة", "Вернулось в султанат"),
  "onl.dv.sultanRet": v("Son barış talebin reddedildi. Yeniden isteyebilirsin.", "Your last peace request was refused. You may ask again.", "Tu última petición de paz fue rechazada. Puedes pedirla de nuevo.", "O teu último pedido de paz foi recusado. Podes pedir de novo.", "رُفض طلب الصلح الأخير، ويمكنك الطلب مجددًا.", "Прошлая просьба о мире отклонена. Можно просить снова."),
  "onl.dv.barisIste": v("Sultanla barış iste", "Ask the Sultan for peace", "Pedir la paz al sultán", "Pedir paz ao sultão", "اطلب الصلح من السلطان", "Просить султана о мире"),
  "onl.dv.barisUyari": v("Yanıt iki ay içinde gelir. Bölgenin ve Sultan'ın meşruiyeti en az 55 ise kabul edilir. Kabul edilirse bağımsızlık biter: vergi valiye, haraç Sultan'a döner. Geri alınamaz.", "The reply comes within two months. It is granted if the legitimacy of both region and Sultan is at least 55. If granted, independence ends: tax returns to the governor, tribute to the Sultan. This cannot be undone.", "La respuesta llega en dos meses. Se concede si la legitimidad de la región y del sultán es de al menos 55. Entonces termina la independencia: el impuesto vuelve al gobernador y el tributo al sultán. No se puede deshacer.", "A resposta chega em dois meses. É concedida se a legitimidade da região e do sultão for de pelo menos 55. Nesse caso a independência acaba: o imposto volta ao governador e o tributo ao sultão. Não pode ser desfeito.", "يصل الرد خلال شهرين. ويُقبل إذا كانت شرعية الإقليم والسلطان 55 على الأقل. وعند القبول تنتهي الاستقلالية: تعود الضريبة إلى الوالي والخراج إلى السلطان. لا يمكن التراجع.", "Ответ придёт в течение двух месяцев. Просьбу примут, если легитимность области и султана не ниже 55. Тогда независимость закончится: налог вернётся наместнику, дань — султану. Отменить нельзя."),
  "onl.dv.barisGitti": v("Barış talebin Sultan'a gönderildi.", "Your peace request was sent to the Sultan.", "Tu petición de paz fue enviada al sultán.", "O teu pedido de paz foi enviado ao sultão.", "أُرسل طلب الصلح إلى السلطان.", "Просьба о мире отправлена султану."),

  "onl.dv.divanAlt": v("En çok 5 üye; kuruluşta seni destekleyenler arasından seçilir.", "Up to 5 members, chosen from those who backed the founding.", "Hasta 5 miembros, elegidos entre quienes apoyaron la fundación.", "Até 5 membros, escolhidos entre quem apoiou a fundação.", "حتى 5 أعضاء، يُختارون ممن ساندوا التأسيس.", "До 5 членов — из тех, кто поддержал основание."),
  "onl.dv.divanEkle": v("Divana al", "Add to the divan", "Incorporar al diván", "Juntar ao divã", "أضف إلى الديوان", "Ввести в диван"),
  "onl.dv.divanEklendi": v("%1 divana girdi.", "%1 joined the divan.", "%1 entró en el diván.", "%1 entrou no divã.", "انضم %1 إلى الديوان.", "%1 теперь в диване."),
  "onl.dv.divanCikar": v("Divandan çıkar: %1", "Remove from the divan: %1", "Sacar del diván: %1", "Tirar do divã: %1", "أخرج من الديوان: %1", "Вывести из дивана: %1"),
  "onl.dv.divanCikarUyari": v("%1 divandan çıkarılacak. İstersen sonra yeniden alabilirsin.", "%1 will leave the divan. You can add them back later.", "%1 saldrá del diván. Puedes volver a incorporarle después.", "%1 sairá do divã. Podes voltar a juntar mais tarde.", "سيخرج %1 من الديوان، ويمكنك إعادته لاحقًا.", "%1 покинет диван. Позже можно вернуть."),
  "onl.dv.divanCikti": v("%1 divandan çıktı.", "%1 left the divan.", "%1 salió del diván.", "%1 saiu do divã.", "خرج %1 من الديوان.", "%1 больше не в диване."),
  "onl.dv.divanDolu": v("Divan dolu (5 üye).", "The divan is full (5 members).", "El diván está lleno (5 miembros).", "O divã está cheio (5 membros).", "الديوان مكتمل (5 أعضاء).", "Диван полон (5 членов)."),
  "onl.dv.divanAdayYok": v("Divana alınabilecek başka destekçi yok.", "There is no other backer to add to the divan.", "No hay más partidarios que incorporar al diván.", "Não há mais apoiantes para juntar ao divã.", "لا يوجد مساند آخر يمكن إضافته.", "Других сторонников для дивана нет."),

  "onl.dv.taninma": v("Tanınma", "Recognition", "Reconocimiento", "Reconhecimento", "الاعتراف", "Признание"),
  "onl.dv.taninma.taninmadi": v("Tanınmadı", "Not recognised", "Sin reconocer", "Não reconhecido", "غير معترف بها", "Не признано"),
  "onl.dv.taninma.talepEdildi": v("%1 beyliğinden yanıt bekleniyor", "Awaiting a reply from %1", "A la espera de respuesta de %1", "À espera de resposta de %1", "بانتظار رد %1", "Ожидается ответ: %1"),
  "onl.dv.taninma.tanindi": v("%1 devleti tanıdı", "Recognised by %1", "Reconocido por %1", "Reconhecido por %1", "اعترفت بها %1", "Признано: %1"),
  "onl.dv.taninmaRet": v("%1 tanımayı reddetti.", "%1 refused recognition.", "%1 rechazó el reconocimiento.", "%1 recusou o reconhecimento.", "رفضت %1 الاعتراف.", "%1: в признании отказано."),
  "onl.dv.taninmaNot": v("Yanıtı o bölgenin beyi verir. Şimdilik diplomatik kayıttır; akçe ya da vergi değişmez.", "The Bey of that region replies. For now this is a diplomatic record; no akçe or tax changes.", "Responde el bey de esa región. Por ahora es un registro diplomático; no cambia akçe ni impuesto.", "Responde o bei dessa região. Por agora é um registo diplomático; não muda akçe nem imposto.", "يرد بيك ذلك الإقليم. وهو حاليًا سجل دبلوماسي لا يغيّر الأقجة ولا الضريبة.", "Отвечает бей той области. Пока это дипломатическая запись; акче и налог не меняются."),
  "onl.dv.taninmaHedef": v("Kimden tanınma isteyeceksin?", "Whom will you ask for recognition?", "¿A quién pedirás el reconocimiento?", "A quem pedirás o reconhecimento?", "ممن ستطلب الاعتراف؟", "У кого просить признания?"),
  "onl.dv.taninmaIste": v("Tanınma iste", "Ask for recognition", "Pedir reconocimiento", "Pedir reconhecimento", "اطلب الاعتراف", "Просить признания"),
  "onl.dv.taninmaGitti": v("Tanınma talebin gönderildi.", "Your recognition request was sent.", "Tu petición de reconocimiento fue enviada.", "O teu pedido de reconhecimento foi enviado.", "أُرسل طلب الاعتراف.", "Просьба о признании отправлена."),
  "onl.dv.taninmaGelen": v("%1 kendi devletini tanımanı istiyor.", "%1 asks you to recognise its state.", "%1 te pide que reconozcas su estado.", "%1 pede que reconheças o seu estado.", "تطلب %1 الاعتراف بدولتها.", "%1 просит признать своё государство."),
  "onl.dv.taninmaKabul": v("Tanı", "Recognise", "Reconocer", "Reconhecer", "اعترف", "Признать"),
  "onl.dv.taninmaKabulUyari": v("%1 devletini tanıyacaksın. Yanıt kayda geçer ve geri alınamaz.", "You will recognise the state of %1. The answer goes on record and cannot be undone.", "Reconocerás el estado de %1. La respuesta queda registrada y no se puede deshacer.", "Vais reconhecer o estado de %1. A resposta fica registada e não pode ser desfeita.", "ستعترف بدولة %1. يُسجَّل الرد ولا يمكن التراجع عنه.", "Ты признаёшь государство: %1. Ответ записывается, отменить нельзя."),

  "onl.dv.yemin": v("Devlete yemin", "Oath to the state", "Juramento al estado", "Juramento ao estado", "اليمين للدولة", "Присяга государству"),
  "onl.dv.yeminNot": v("İstersen bağlılığını bildirirsin. Kimse zorlanmaz; seçimi istediğin zaman değiştirebilirsin.", "You may declare your allegiance. Nobody is forced, and you can change your choice at any time.", "Puedes declarar tu lealtad. Nadie está obligado y puedes cambiar tu elección cuando quieras.", "Podes declarar a tua lealdade. Ninguém é obrigado e podes mudar a escolha quando quiseres.", "يمكنك إعلان ولائك. لا إكراه في ذلك، ويمكنك تغيير اختيارك متى شئت.", "Можно объявить о верности. Никто не обязан; выбор можно изменить в любое время."),
  "onl.dv.yeminSayi": v("Bağlı %1 · tarafsız %2", "Loyal %1 · neutral %2", "Leales %1 · neutrales %2", "Leais %1 · neutros %2", "موالون %1 · محايدون %2", "Верных %1 · нейтральных %2"),
  "onl.dv.yemin.bagli": v("Bağlıyım", "Loyal", "Leal", "Leal", "ولاء", "Верность"),
  "onl.dv.yemin.tarafsiz": v("Tarafsızım", "Neutral", "Neutral", "Neutro", "حياد", "Нейтралитет"),
  "onl.dv.yeminOldu": v("Seçimin kaydedildi.", "Your choice was recorded.", "Tu elección quedó registrada.", "A tua escolha foi registada.", "سُجّل اختيارك.", "Выбор записан."),
  "onl.dv.yeminSimdi": v("Bildirdiğin: %1", "You declared: %1", "Tu declaración: %1", "A tua declaração: %1", "ما أعلنته: %1", "Твой выбор: %1"),

  // Personel önerisi, ölen ya da göçen dost
  "onl.isl.oneriler": v("PERSONEL ÖNERİLERİ", "STAFF PROPOSALS", "PROPUESTAS DE PERSONAL", "PROPOSTAS DE PESSOAL", "اقتراحات العاملين", "ПРЕДЛОЖЕНИЯ ПО НАЙМУ"),
  "onl.isl.oneren": v("Öneren: %1", "Proposed by: %1", "Propuesta de: %1", "Proposta de: %1", "الاقتراح من: %1", "Предложение от: %1"),
  "onl.isl.calisan": v("bir çalışan", "a worker", "alguien del personal", "alguém da equipa", "أحد العاملين", "кто-то из работников"),
  "onl.isl.oneriOnay": v("Öneriyi onayla", "Approve the proposal", "Aprobar la propuesta", "Aprovar a proposta", "وافق على الاقتراح", "Одобрить предложение"),
  "onl.isl.oneriNot": v("Onaylarsan oyuncuya teklif gider, kasabalı hemen işe başlar. Yanıtlamadığın öneri iki ay sonra düşer.", "If you approve, a player receives an offer and a townsperson starts at once. Unanswered proposals lapse after two months.", "Si la apruebas, un jugador recibe una oferta y un vecino empieza de inmediato. Sin respuesta, caduca a los dos meses.", "Se aprovares, um jogador recebe uma oferta e um habitante começa de imediato. Sem resposta, caduca ao fim de dois meses.", "عند الموافقة يصل عرض إلى اللاعب، ويبدأ ابن البلدة فورًا. والاقتراح بلا رد يسقط بعد شهرين.", "После одобрения игрок получит предложение, а горожанин сразу начнёт работу. Без ответа предложение сгорает через два месяца."),
  "onl.isl.personelOner": v("PERSONEL ÖNER", "PROPOSE STAFF", "PROPONER PERSONAL", "PROPOR PESSOAL", "اقترح عاملًا", "ПРЕДЛОЖИТЬ РАБОТНИКА"),
  "onl.isl.onerNot": v("Önerin işletmenin yöneticisine gider; işe almayı o onaylar.", "Your proposal goes to the manager, who approves the hiring.", "Tu propuesta llega a la dirección, que aprueba la contratación.", "A tua proposta vai para a gerência, que aprova a contratação.", "يصل اقتراحك إلى الإدارة، وهي من يوافق على التوظيف.", "Предложение получит управление заведением; наём одобряет оно."),
  "onl.isl.onerDugme": v("Öneriyi gönder", "Send the proposal", "Enviar la propuesta", "Enviar a proposta", "أرسل الاقتراح", "Отправить предложение"),
  "onl.tp.gk.dost.oldu": v("Hayatını kaybetti", "Has passed away", "Falleció", "Faleceu", "فارق الحياة", "Уже нет в живых"),
  "onl.tp.gk.dost.gitti": v("Bu yerleşimden ayrıldı", "Left this settlement", "Dejó este asentamiento", "Deixou este povoado", "غادر هذا المكان", "Больше не живёт здесь"),
  "onl.tp.gk.dostSil": v("Listeden çıkar", "Remove from the list", "Quitar de la lista", "Tirar da lista", "أزل من القائمة", "Убрать из списка"),

  "onl.im.seciliUsta": v("Seçtiğin usta", "Your chosen artisan", "Tu artesano elegido", "O artesão que escolheste", "الحِرَفي الذي اخترته", "Выбранный мастер"),

  // Divan temsilcisinin dileği
  "onl.sy.dilekSec": v("Dileği taşı", "Carry this petition", "Llevar esta petición", "Levar este pedido", "ارفع هذا الطلب", "Отнести прошение"),
  "onl.sy.dilekBekler": v("%1 dileği Divan'da; karar ay dönümünde.", "The %1 petition is before the Divan; the ruling comes at the turn of the month.", "La petición de %1 está en el Diván; se decide al cambiar el mes.", "O pedido de %1 está no Divã; decide-se na virada do mês.", "طلب %1 أمام الديوان، والقرار عند مطلع الشهر.", "Прошение (%1) в Диване; решение — с началом месяца."),
  "onl.sy.dilekGecmis": v("%1 · %2 · etki +%3 · %4", "%1 · %2 · effect +%3 · %4", "%1 · %2 · efecto +%3 · %4", "%1 · %2 · efeito +%3 · %4", "%1 · %2 · الأثر +%3 · %4", "%1 · %2 · эффект +%3 · %4"),

  "onl.zv.kasaBos": v("Kasada dağıtılacak akçe yok; önce yatırılmalı.", "The treasury has no akçe to give out; someone must deposit first.", "No hay akçe en la caja para repartir; primero hay que depositar.", "Não há akçe na caixa para distribuir; primeiro é preciso depositar.", "لا أقجة في الخزينة للتوزيع؛ يلزم الإيداع أولًا.", "В казне нет акче для выдачи; сначала нужно внести."),
  "onl.tp.gk.dostSilUyari": v("%1 dost listenden kalıcı olarak silinir.", "%1 will be removed from your friends for good.", "%1 saldrá de tu lista de amistades para siempre.", "%1 sairá da tua lista de amizades para sempre.", "سيُزال الاسم %1 من قائمة أصدقائك نهائيًا.", "Запись «%1» будет удалена из списка друзей навсегда."),
  "onl.hizmet.npcTalepStokYok": v("Elinde hazır hizmet yok; önce yukarıdaki listeden hazırla.", "You have none of this service ready; prepare one from the list above.", "No tienes este servicio listo; prepáralo en la lista de arriba.", "Não tens este serviço pronto; prepara-o na lista acima.", "لا خدمة جاهزة من هذا النوع لديك؛ حضّرها من القائمة أعلاه.", "Готовой услуги нет; сначала подготовь её из списка выше."),
};
