// Çevrimiçi ana sayfa akışı: "yaptıkların" satırları, sana seslenen defter satırları, düğmeler ve ince satırlar.
const v = (tr: string, en: string, es: string, pt: string, ar: string, ru: string) => [tr, en, es, pt, ar, ru];
export const rows: Record<string, string[]> = {
  // Yaptığın iş ve sonucu (%1 mal/iş/ad, %2 adet)
  "onl.akis.iz.is": v("Çalıştın: %1.", "You worked: %1.", "Trabajaste: %1.", "Trabalhaste: %1.", "عمل منجز: %1.", "Работа сделана: %1."),
  "onl.akis.iz.isMal": v("Çalıştın: %1. %3 × %2 çıktı.", "You worked: %1. It brought %3 × %2.", "Trabajaste: %1. Salió %3 × %2.", "Trabalhaste: %1. Rendeu %3 × %2.", "عمل منجز: %1. الناتج %3 × %2.", "Работа сделана: %1. Вышло %3 × %2."),
  "onl.akis.iz.onarim": v("Aletini onardın: %1.", "You mended your tool: %1.", "Reparaste tu herramienta: %1.", "Consertaste a ferramenta: %1.", "أُصلحت الأداة: %1.", "Инструмент починен: %1."),
  "onl.akis.iz.ortak": v("%1 ile ortak işte payını yaptın. Sıra onda.", "You did your share with %1. Their turn now.", "Hiciste tu parte con %1. Ahora le toca.", "Fizeste a tua parte com %1. Agora é a outra parte.", "تمّ نصيبك من العمل مع %1. بقي نصيب الطرف الآخر.", "Ваша доля общего дела с %1 сделана. Очередь за другой стороной."),
  "onl.akis.iz.ortakBitti": v("%1 ile ortak işiniz bitti.", "You and %1 finished your shared work.", "Tú y %1 terminasteis el trabajo común.", "Tu e %1 terminaram o trabalho comum.", "انتهى العمل المشترك مع %1.", "Общее дело с %1 завершено."),
  "onl.akis.iz.yap": v("Yaptın: %2 × %1.", "You made %2 × %1.", "Hiciste %2 × %1.", "Fizeste %2 × %1.", "صُنع %2 × %1.", "Изготовлено: %2 × %1."),
  "onl.akis.iz.al": v("Aldın: %2 × %1.", "You bought %2 × %1.", "Compraste %2 × %1.", "Compraste %2 × %1.", "شراء: %2 × %1.", "Куплено: %2 × %1."),
  "onl.akis.iz.sat": v("Sattın: %2 × %1.", "You sold %2 × %1.", "Vendiste %2 × %1.", "Vendeste %2 × %1.", "بيع: %2 × %1.", "Продано: %2 × %1."),
  "onl.akis.iz.teslim": v("Siparişi teslim ettin: %2 × %1. Kasaba teşekkür ediyor.", "You delivered the order: %2 × %1. The town thanks you.", "Entregaste el pedido: %2 × %1. El pueblo te lo agradece.", "Entregaste a encomenda: %2 × %1. A vila agradece.", "سُلّم الطلب: %2 × %1. البلدة تشكرك.", "Заказ сдан: %2 × %1. Город благодарит."),
  "onl.akis.iz.meslek": v("Yeni bir yola girdin: %1.", "You took up a new trade: %1.", "Empezaste un oficio: %1.", "Começaste um ofício: %1.", "حرفة جديدة: %1.", "Новое ремесло: %1."),
  "onl.akis.iz.ilanSat": v("Pazara mal çıkardın: %2 × %1.", "You put %2 × %1 on the market.", "Pusiste a la venta %2 × %1.", "Puseste à venda %2 × %1.", "عُرض في السوق: %2 × %1.", "Выставлено на рынок: %2 × %1."),
  "onl.akis.iz.ilanAl": v("Pazarda mal arıyorsun: %2 × %1.", "You are seeking %2 × %1 at the market.", "Buscas %2 × %1 en el mercado.", "Procuras %2 × %1 no mercado.", "طلب في السوق: %2 × %1.", "Ищете на рынке: %2 × %1."),
  "onl.akis.iz.ismarla": v("İş ısmarladın: %2 × %1.", "You ordered %2 × %1.", "Encargaste %2 × %1.", "Encomendaste %2 × %1.", "طلبية جديدة: %2 × %1.", "Заказано: %2 × %1."),
  "onl.akis.iz.hizmet": v("Hizmet aldın: %1.", "You paid for a service: %1.", "Contrataste un servicio: %1.", "Contrataste um serviço: %1.", "خدمة: %1.", "Получена услуга: %1."),
  "onl.akis.iz.gorev": v("Kasaba görevini tamamladın.", "You finished a town duty.", "Cumpliste una tarea del pueblo.", "Cumpriste uma tarefa da vila.", "أُنجزت مهمة البلدة.", "Городское поручение выполнено."),
  "onl.akis.iz.oda": v("Kalacak yer tuttun: %1.", "You took lodging: %1.", "Tomaste alojamiento: %1.", "Arranjaste hospedagem: %1.", "سكن جديد: %1.", "Снято жильё: %1."),
  "onl.akis.iz.tesis": v("%1 sana kapısını açtı.", "%1 opened its door to you.", "%1 te abrió la puerta.", "%1 abriu-te a porta.", "%1: فُتح لك الباب.", "%1: дверь для вас открыта."),
  "onl.akis.iz.ikram": v("Handa ikram ettin: %1.", "You treated someone at the inn: %1.", "Invitaste en la posada: %1.", "Ofereceste na estalagem: %1.", "ضيافة في الخان: %1.", "Угощение в хане: %1."),
  "onl.akis.iz.ziyafet": v("Handa ziyafet verdin.", "You held a feast at the inn.", "Diste un banquete en la posada.", "Deste um banquete na estalagem.", "أُقيمت وليمة في الخان.", "В хане накрыт ваш пир."),
  "onl.akis.iz.masa": v("Handa masa kurdun.", "You set a table at the inn.", "Pusiste una mesa en la posada.", "Puseste uma mesa na estalagem.", "أُعدّت مائدة في الخان.", "В хане накрыт ваш стол."),
  "onl.akis.iz.mulk": v("Artık senin: %1.", "Now yours: %1.", "Ahora es tuyo: %1.", "Agora é teu: %1.", "صار ملكًا لك: %1.", "Теперь ваше: %1."),
  "onl.akis.iz.kervan": v("Kervanın yola çıktı.", "Your caravan set out.", "Tu caravana partió.", "A tua caravana partiu.", "انطلقت قافلتك.", "Ваш караван вышел в путь."),
  "onl.akis.iz.goc": v("Yükünü topladın, yola çıktın.", "You packed up and took the road.", "Recogiste tus cosas y te fuiste.", "Juntaste as tuas coisas e partiste.", "حُزمت الأمتعة وبدأ الطريق.", "Вещи собраны, дорога началась."),
  "onl.akis.iz.etkinlik": v("Etkinliğe katıldın.", "You joined the event.", "Participaste en el evento.", "Participaste no evento.", "تمّت المشاركة في الفعالية.", "Участие в событии принято."),
  "onl.akis.iz.ayril": v("Evliliğini bitirdin.", "You ended your marriage.", "Pusiste fin a tu matrimonio.", "Terminaste o teu casamento.", "انتهى الزواج.", "Брак расторгнут."),
  "onl.akis.iz.dostIste": v("Dostluk istedin: %1.", "You asked for friendship: %1.", "Pediste amistad: %1.", "Pediste amizade: %1.", "طلب صداقة: %1.", "Предложена дружба: %1."),
  "onl.akis.iz.dostKabul": v("Artık dostsunuz: %1.", "You are friends now: %1.", "Ahora hay amistad: %1.", "Agora há amizade: %1.", "صداقة جديدة: %1.", "Теперь дружите: %1."),
  "onl.akis.iz.teklif": v("Teklifin gitti: %1 (%2).", "Your offer is sent: %1 (%2).", "Enviaste tu oferta: %1 (%2).", "Enviaste a tua proposta: %1 (%2).", "أُرسل عرضك: %1 (%2).", "Предложение отправлено: %1 (%2)."),
  "onl.akis.iz.teklifKabul": v("Teklifi kabul ettin: %1 (%2).", "You accepted the offer: %1 (%2).", "Aceptaste la oferta: %1 (%2).", "Aceitaste a proposta: %1 (%2).", "قبول العرض: %1 (%2).", "Предложение принято: %1 (%2)."),
  "onl.akis.iz.teklifRet": v("Teklifi geri çevirdin: %1 (%2).", "You declined the offer: %1 (%2).", "Rechazaste la oferta: %1 (%2).", "Recusaste a proposta: %1 (%2).", "رفض العرض: %1 (%2).", "Предложение отклонено: %1 (%2)."),

  // Kendi eylemin, defterden okunurken (izi bu cihazda yoksa)
  "onl.akis.ben.sohbet": v("%1 ile sohbet ettin.", "You chatted with %1.", "Charlaste con %1.", "Conversaste com %1.", "حديث مع %1.", "Беседа: %1."),
  "onl.akis.ben.yardim": v("%1 için yardıma koştun.", "You helped %1.", "Ayudaste a %1.", "Ajudaste %1.", "مساعدة قُدّمت: %1.", "Оказана помощь: %1."),
  "onl.akis.ben.hediye": v("%1 için hediye götürdün.", "You gave %1 a gift.", "Le hiciste un regalo a %1.", "Deste um presente a %1.", "هدية وصلت: %1.", "Подарок вручён: %1."),
  "onl.akis.ben.ayakIsi": v("%1 için ayak işi gördün.", "You ran an errand for %1.", "Hiciste un recado para %1.", "Fizeste um recado para %1.", "مشوار أُنجز: %1.", "Поручение выполнено: %1."),
  "onl.akis.ben.mektep": v("Mektepte ders dinledin.", "You sat through a lesson at school.", "Fuiste a clase en la escuela.", "Foste à aula na escola.", "درس في الكتّاب.", "Урок в школе пройден."),
  "onl.akis.ben.cirak": v("%1 seni yanına çırak aldı.", "%1 took you as an apprentice.", "%1 te aceptó de aprendiz.", "%1 aceitou-te como aprendiz.", "تلمذة جديدة عند %1.", "Вы в ученичестве: %1."),
  "onl.akis.ben.kalfa": v("%1 yanında kalfa oldun.", "You became a journeyman with %1.", "Ascendiste a oficial con %1.", "Subiste a oficial com %1.", "ترقية في الحرفة عند %1.", "Новая ступень ремесла: %1."),
  "onl.akis.ben.cirakRed": v("%1 bu kez çırak almadı.", "%1 took no apprentice this time.", "%1 no tomó aprendiz esta vez.", "%1 não aceitou aprendiz desta vez.", "%1: لا تلمذة هذه المرة.", "%1: в ученичестве пока отказано."),
  "onl.akis.ben.yeni": v("Buraya yerleştin. Hikâyen burada başlıyor.", "You settled here. Your story begins.", "Te instalaste aquí. Empieza tu historia.", "Instalaste-te aqui. Começa a tua história.", "استقرار في هذا المكان. هنا تبدأ حكايتك.", "Вы поселились здесь. История начинается."),

  // Akış
  "onl.akis.haber": v("%1 küçük haber daha", "%1 more small news", "%1 noticias menores más", "Mais %1 notícias menores", "أخبار صغيرة أخرى: %1", "Ещё мелкие новости: %1"),
  "onl.akis.yokken": v("Sen yokken", "While you were away", "En tu ausencia", "Na tua ausência", "في غيابك", "Без вас"),
  "onl.akis.bugun": v("Bugün", "Today", "Hoy", "Hoje", "اليوم", "Сегодня"),
  "onl.akis.dun": v("Dün", "Yesterday", "Ayer", "Ontem", "أمس", "Вчера"),
  "onl.akis.gunOnce": v("%1 gün önce", "%1 days ago", "Hace %1 días", "Há %1 dias", "قبل %1 أيام", "Дней назад: %1"),
  "onl.akis.bos": v("Bu ay henüz sessiz. Ne yaparsan buraya yazılır.", "Quiet month so far. What you do is written here.", "Mes tranquilo. Lo que hagas se escribe aquí.", "Mês calmo. O que fizeres fica escrito aqui.", "شهر هادئ. كل ما تفعله يُكتب هنا.", "Пока тихо. Всё, что вы сделаете, появится здесь."),
  "onl.akis.donus": v("Dönüş özeti", "Return summary", "Resumen de tu vuelta", "Resumo do regresso", "ملخّص العودة", "Сводка возвращения"),

  // Başlıktaki düğmeler ve çekmeceler
  "onl.akis.gelen": v("Gelen", "Inbox", "Recibidos", "Recebidos", "الوارد", "Входящие"),
  "onl.akis.gelenAlt": v("%1 yanıt bekliyor", "%1 awaiting your answer", "%1 esperan respuesta", "%1 à espera de resposta", "بانتظار ردّك: %1", "Ждут ответа: %1"),
  "onl.akis.gelenBos": v("Yanıt bekleyen bir şey yok.", "Nothing awaits your answer.", "Nada espera tu respuesta.", "Nada espera a tua resposta.", "لا شيء بانتظار ردّك.", "Ничто не ждёт ответа."),
  "onl.akis.acil": v("Acil", "Urgent", "Urgente", "Urgente", "عاجل", "Срочно"),
  "onl.akis.acil.teklif": v("Teklif", "Offer", "Oferta", "Proposta", "عرض", "Сделка"),
  "onl.akis.acil.teklifAlt": v("%1 teklifin süresi bu ay doluyor.", "%1 offers expire this month.", "%1 ofertas vencen este mes.", "%1 propostas expiram este mês.", "عروض تنتهي هذا الشهر: %1.", "Истекают в этом месяце: %1."),
  "onl.akis.acil.takatAlt": v("Takatin bitti; yeni ayda dolar.", "Out of stamina; it refills next month.", "Sin energía; vuelve el mes que viene.", "Sem energia; volta no próximo mês.", "نفدت الطاقة؛ تعود مع الشهر الجديد.", "Силы кончились; вернутся в новом месяце."),

  // Öğrenme dönemi: akışın altındaki tek satır
  "onl.akis.hedef": v("%1. gün hedefi", "Day %1 goal", "Meta del día %1", "Meta do dia %1", "هدف اليوم %1", "Цель дня %1"),
  "onl.akis.hedefTamam": v("Bugünün hedefi tamam.", "Today's goal is done.", "La meta de hoy está cumplida.", "A meta de hoje está cumprida.", "تمّ هدف اليوم.", "Цель дня выполнена."),
  "onl.akis.hedefAc": v("Altı günün tamamını göster", "Show all six days", "Ver los seis días", "Ver os seis dias", "عرض الأيام الستة", "Показать все шесть дней"),
};
