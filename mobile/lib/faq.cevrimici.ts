// Nasıl Oynanır (SSS), Kronikler Online. Kurallar lib/faq.ts ile aynı: her cevap en çok iki kısa cümle, koddaki kurala dayanır.
// Bu dosya çevrimiçi pakette lib/faq.ts yerine girer (scripts/oyun/secici.cjs).
export interface FaqItem { q: string; a: string; }
export interface FaqSection { icon: string; title: string; items: FaqItem[]; }

type Satir = readonly [string, string, string, string, string, string];
type Bolum = { icon: string; title: Satir; items: readonly { q: Satir; a: Satir }[] };
const DILLER = ["tr", "en", "es", "pt", "ar", "ru"];

const BOLUMLER: readonly Bolum[] = [
  {
    icon: "hourglass",
    title: ["Zaman & Yaşam", "Time & Life", "Tiempo y vida", "Tempo e vida", "الزمن والحياة", "Время и жизнь"],
    items: [
      {
        q: ["Bu oyun nedir?", "What is this game?", "¿Qué es este juego?", "O que é este jogo?", "ما هذه اللعبة؟", "Что это за игра?"],
        a: [
          "On üçüncü yüzyıl Anadolu'sunda gerçek oyuncularla paylaştığın bir dünya. Oynamak için internet ve bir hesap gerekir.",
          "A world set in 13th-century Anatolia, shared with real players. You need the internet and an account to play.",
          "Un mundo en la Anatolia del siglo XIII, compartido con jugadores reales. Para jugar necesitas internet y una cuenta.",
          "Um mundo na Anatólia do século XIII, partilhado com jogadores reais. Para jogar precisas de internet e de uma conta.",
          "عالم في أناضول القرن الثالث عشر يجمع لاعبين حقيقيين. ويلزم للعب اتصال بالإنترنت وحساب.",
          "Мир Анатолии XIII века, общий с живыми игроками. Для игры нужны интернет и аккаунт.",
        ],
      },
      {
        q: ["Nasıl başlarım?", "How do I start?", "¿Cómo empiezo?", "Como começo?", "كيف تكون البداية؟", "С чего начать?"],
        a: [
          "Google hesabınla girer, karakterini ve yerleşimini seçersin. Hayata 12 yaşında başlarsın.",
          "Sign in with your Google account and choose your character and settlement. You begin life at age 12.",
          "Entra con tu cuenta de Google y elige personaje y asentamiento. Empiezas con 12 años.",
          "Entra com a tua conta Google e escolhe a personagem e a povoação. Começas com 12 anos.",
          "بالدخول بحساب Google ثم اختيار الشخصية والمستوطنة. وتبدأ الحياة في سن 12.",
          "Войди через аккаунт Google, выбери персонажа и поселение. Жизнь начинается в 12 лет.",
        ],
      },
      {
        q: ["Zaman nasıl akar?", "How does time pass?", "¿Cómo pasa el tiempo?", "Como passa o tempo?", "كيف يمضي الزمن؟", "Как идёт время?"],
        a: [
          "Gerçek 12 saat, bir oyun ayıdır; dünya sen yokken de sürer. Bir günden uzun ayrılıktan dönünce olanların özetini görürsün.",
          "Twelve real hours make one game month, and the world goes on without you. Return after more than a day and you see a summary.",
          "Doce horas reales son un mes de juego, y el mundo sigue sin ti. Si vuelves tras más de un día, ves un resumen.",
          "Doze horas reais são um mês de jogo, e o mundo continua sem ti. Se voltares após mais de um dia, vês um resumo.",
          "كل 12 ساعة حقيقية تساوي شهرًا في اللعبة، والعالم يستمر في الغياب. وبعد غياب يزيد على يوم يظهر ملخص لما جرى.",
          "Двенадцать реальных часов — это один игровой месяц, и мир живёт без тебя. После отлучки дольше суток появится сводка событий.",
        ],
      },
      {
        q: ["Uzun süre girmezsem ne olur?", "What if I stay away for long?", "¿Y si tardo en volver?", "E se ficar muito tempo fora?", "ماذا لو طال الغياب؟", "Что будет при долгом отсутствии?"],
        a: [
          "Konaklaman biterse hâlin yavaş yavaş kötüleşir ama bundan ölmezsin. Handa oda tutabilir ya da otomatik konaklamayı açabilirsin.",
          "If your lodging runs out, your condition slowly worsens, but this will not kill you. Rent a room at the inn or turn on automatic lodging.",
          "Si se acaba tu alojamiento, tu estado empeora poco a poco, pero no mueres por ello. Alquila un cuarto en la posada o activa el alojamiento automático.",
          "Se o alojamento acabar, o teu estado piora aos poucos, mas não morres por isso. Aluga um quarto na estalagem ou ativa a hospedagem automática.",
          "إذا انتهى المبيت ساءت الحال ببطء، لكن ذلك لا يسبب الموت. ويمكن استئجار غرفة في الخان أو تفعيل الإيواء التلقائي.",
          "Если жильё закончится, состояние начнёт понемногу ухудшаться, но от этого не умирают. Можно снять комнату на постоялом дворе или включить автоночлег.",
        ],
      },
      {
        q: ["Bağlantım koparsa ne olur?", "What if I lose connection?", "¿Y si pierdo la conexión?", "E se perder a ligação?", "ماذا لو انقطع الاتصال؟", "Что если пропадёт связь?"],
        a: [
          "Yaptıkların sunucuda saklanır; bağlantı gelince kaldığın yerden sürer. İnternetsiz oynanmaz.",
          "What you have done is kept on the server, so you carry on once the connection is back. The game cannot be played offline.",
          "Lo que hiciste queda en el servidor y sigues donde estabas al volver la conexión. Sin internet no se puede jugar.",
          "O que fizeste fica no servidor e continuas de onde estavas quando a ligação voltar. Sem internet não se pode jogar.",
          "ما أُنجز محفوظ على الخادم ويستمر من حيث توقف عند عودة الاتصال. ولا يمكن اللعب دون إنترنت.",
          "Всё сделанное хранится на сервере, и игра продолжится, когда связь вернётся. Без интернета играть нельзя.",
        ],
      },
    ],
  },
  {
    icon: "house",
    title: ["Geçim & Mekânlar", "Living & Places", "Sustento y lugares", "Sustento e lugares", "الرزق والأماكن", "Заработок и места"],
    items: [
      {
        q: ["Neyi nerede bulurum?", "Where do I find things?", "¿Dónde está cada cosa?", "Onde está cada coisa?", "أين يوجد كل شيء؟", "Где что находится?"],
        a: [
          "Yaşam günün işlerini, Sokak mekânları, İşim geçimini, Çevrem insanları gösterir. Ben sekmesinde karakterin ve hesabın var.",
          "Life shows the day's matters, Street the places, Work your living, Circle the people. The Me tab holds your character and account.",
          "Vida muestra lo del día, Calle los lugares, Oficio tu sustento y Círculo a la gente. En Yo están tu personaje y tu cuenta.",
          "Vida mostra o que há no dia, Rua os lugares, Ofício o teu sustento e Círculo as pessoas. Em Eu estão a personagem e a conta.",
          "«الحياة» لشؤون اليوم، و«الشارع» للأماكن، و«عملي» للرزق، و«محيطي» للناس. وفي «أنا» الشخصية والحساب.",
          "«Жизнь» — дела дня, «Улица» — места, «Дело» — заработок, «Круг» — люди. Во вкладке «Я» персонаж и аккаунт.",
        ],
      },
      {
        q: ["Nasıl kazanırım?", "How do I earn?", "¿Cómo gano dinero?", "Como ganho dinheiro?", "كيف يُكسب المال؟", "Как зарабатывать?"],
        a: [
          "Mesleğinde çalışır, siparişleri karşılar, pazarda oyuncularla alıp satarsın. Zamanla mülk ve işletme de edinebilirsin.",
          "Work your profession, fill orders and trade with players at the market. In time you can own property and a business too.",
          "Trabaja en tu oficio, cumple pedidos y comercia con jugadores en el mercado. Con el tiempo puedes tener propiedades y un negocio.",
          "Trabalha no teu ofício, cumpre encomendas e negoceia com jogadores no mercado. Com o tempo podes ter propriedades e um negócio.",
          "بالعمل في المهنة وتلبية الطلبات والتجارة مع اللاعبين في السوق. ومع الوقت يمكن امتلاك عقار ومشروع.",
          "Работай по профессии, выполняй заказы и торгуй с игроками на рынке. Со временем можно завести владение и своё дело.",
        ],
      },
      {
        q: ["Handa ne yapılır?", "What can I do at the inn?", "¿Qué se hace en la posada?", "O que se faz na estalagem?", "ماذا يُفعل في الخان؟", "Чем заняться на постоялом дворе?"],
        a: [
          "Salonda herkesle yazışır, bir yere oturunca sesli konuşursun. Az bir akçeyle özel masa kurar; ister sohbet eder, ister oyun açar, ister perdeyi çekip gizlenirsin.",
          "Write to everyone in the hall, or take a seat to speak. A few akçe set a private table: talk, open a game, or draw the curtain to hide it.",
          "En la sala escribes a todos y, si te sientas, hablas. Por unas pocas akçe montas una mesa privada: charla, juego o cortina cerrada.",
          "No salão escreves a todos e, se te sentares, falas. Por poucas akçe montas uma mesa privada: conversa, jogo ou cortina fechada.",
          "في القاعة الكتابة للجميع، ومن يجلس يتكلم بصوته. وبأقجات قليلة تُجهَّز مائدة خاصة: حديث أو لعبة أو ستارة مسدلة.",
          "В зале можно писать всем, а сев на место — говорить. За несколько акче можно накрыть свой стол: для беседы, игры или за занавесом.",
        ],
      },
      {
        q: ["Siyasete nasıl girerim?", "How do I enter politics?", "¿Cómo entro en política?", "Como entro na política?", "كيف يكون دخول السياسة؟", "Как заняться политикой?"],
        a: [
          "16 yaşından sonra, iki aydır yaşadığın yerleşimin seçiminde oy verirsin. Makamın şartını karşılarsan aday da olursun.",
          "From age 16 you vote in the settlement where you have lived for two game months. Meet an office's terms and you can run for it.",
          "Desde los 16 años votas en el asentamiento donde lleves dos meses de juego. Si cumples los requisitos de un cargo, puedes presentarte.",
          "A partir dos 16 anos votas na povoação onde vivas há dois meses de jogo. Se cumprires os requisitos de um cargo, podes candidatar-te.",
          "من سن 16 يحق التصويت في المستوطنة بعد الإقامة فيها شهرين من أشهر اللعبة. ومع استيفاء شروط المنصب يُفتح الترشّح.",
          "С 16 лет можно голосовать в поселении, прожив там два игровых месяца. Выполнив условия должности, можно и выдвинуться на неё.",
        ],
      },
    ],
  },
  {
    icon: "shield",
    title: ["Hesap & Güvenlik", "Account & Safety", "Cuenta y seguridad", "Conta e segurança", "الحساب والأمان", "Аккаунт и безопасность"],
    items: [
      {
        q: ["Sesim kaydedilir mi?", "Is my voice recorded?", "¿Se graba mi voz?", "A minha voz é gravada?", "هل يُسجَّل الصوت؟", "Записывается ли голос?"],
        a: [
          "Hayır. Mikrofon yalnız sen açınca çalışır ve sesini yalnız o an handa olanlar duyar.",
          "No. The microphone works only when you turn it on, and only those in the inn at that moment hear you.",
          "No. El micrófono solo funciona si lo activas, y solo te oyen quienes están en la posada en ese momento.",
          "Não. O microfone só funciona se o ligares, e só te ouve quem está na estalagem nesse momento.",
          "لا. الميكروفون لا يعمل إلا بعد تشغيله باليد، ولا يسمعه إلا من في الخان في تلك اللحظة.",
          "Нет. Микрофон работает только после включения вручную, и голос слышат лишь те, кто сейчас на дворе.",
        ],
      },
      {
        q: ["Biri beni rahatsız ederse?", "What if someone bothers me?", "¿Y si alguien me molesta?", "E se alguém me incomodar?", "ماذا لو أزعجني أحد؟", "А если кто-то мешает?"],
        a: [
          "Oyuncunun sayfasından ya da handa portresine dokunup onu engelle veya şikâyet et. Şikâyetin oyun yönetimine gider.",
          "Block or report them from their page, or tap their portrait at the inn. Your report goes to the game's moderators.",
          "Bloquéalo o denúncialo desde su página o tocando su retrato en la posada. Tu denuncia llega a la administración del juego.",
          "Bloqueia ou denuncia a pessoa na página dela ou tocando no retrato na estalagem. A denúncia chega à administração do jogo.",
          "الحظر أو الإبلاغ متاح من صفحة اللاعب أو بلمس صورته في الخان. ويصل البلاغ إلى إدارة اللعبة.",
          "Заблокируй игрока или пожалуйся на него с его страницы либо нажав на портрет на дворе. Жалоба попадёт к администрации игры.",
        ],
      },
      {
        q: ["Hangi verilerim işlenir?", "What data of mine is processed?", "¿Qué datos míos se tratan?", "Que dados meus são tratados?", "ما البيانات التي تُعالَج؟", "Какие данные обрабатываются?"],
        a: [
          "Hesabın, oyundaki ilerlemen ve yazdıkların sunucuda durur; sesin kaydedilmez. Ayrıntısı Ayarlar'daki Gizlilik Politikası'nda.",
          "Your account, progress and written messages are kept on the server; your voice is not recorded. Details are in the Privacy Policy in Settings.",
          "Tu cuenta, tu progreso y lo que escribes quedan en el servidor; tu voz no se graba. Los detalles están en la Política de privacidad, en Ajustes.",
          "A tua conta, o progresso e o que escreves ficam no servidor; a voz não é gravada. Os detalhes estão na Política de Privacidade, nas Definições.",
          "الحساب والتقدم والرسائل المكتوبة محفوظة على الخادم، أما الصوت فلا يُسجَّل. والتفاصيل في سياسة الخصوصية ضمن الإعدادات.",
          "Аккаунт, прогресс и написанные сообщения хранятся на сервере, голос не записывается. Подробности — в Политике конфиденциальности в настройках.",
        ],
      },
      {
        q: ["Hesabımı nasıl silerim?", "How do I delete my account?", "¿Cómo elimino mi cuenta?", "Como elimino a minha conta?", "كيف يُحذف الحساب؟", "Как удалить аккаунт?"],
        a: [
          "Ben sekmesindeki Hesap bölümünden silersin. Bu kalıcıdır; paran, mülkün ve eşyaların geri gelmez.",
          "In the Account section of the Me tab. It is permanent: your money, property and items do not come back.",
          "En la sección Cuenta de la pestaña Yo. Es definitivo: tu dinero, propiedades y objetos no vuelven.",
          "Na secção Conta do separador Eu. É definitivo: o teu dinheiro, propriedades e objetos não voltam.",
          "من قسم الحساب في تبويب «أنا». والحذف نهائي، فلا يعود المال ولا الأملاك ولا الأغراض.",
          "В разделе «Аккаунт» на вкладке «Я». Это навсегда: деньги, владения и вещи не вернутся.",
        ],
      },
    ],
  },
  {
    icon: "lyre",
    title: ["Ayarlar", "Settings", "Ajustes", "Definições", "الإعدادات", "Настройки"],
    items: [
      {
        q: ["Müziği ve sesleri nereden açarım?", "Where do I turn on music and sounds?", "¿Dónde activo la música y los sonidos?", "Onde ligo a música e os sons?", "من أين تُشغَّل الموسيقى والأصوات؟", "Где включить музыку и звуки?"],
        a: [
          "Ayarlar'da ayrı ayrı açılır. İkisi de açık başlar.",
          "Each has its own switch in Settings. Both start on.",
          "Cada uno tiene su interruptor en Ajustes. Ambos empiezan activados.",
          "Cada um tem o seu interruptor nas Definições. Ambos começam ligados.",
          "لكل منها مفتاح في الإعدادات. ويبدآن مفعّلين.",
          "У каждого свой переключатель в настройках. Сначала всё включено.",
        ],
      },
      {
        q: ["Sade mod ne yapar?", "What does reduced mode do?", "¿Qué hace el modo sencillo?", "O que faz o modo simples?", "ما وظيفة الوضع المبسّط؟", "Что делает упрощённый режим?"],
        a: [
          "Sürekli animasyonları kapatır, telefonu rahatlatır. Eski telefonlarda açık başlar; Ayarlar'dan değiştirirsin.",
          "It turns off constant animations and eases the load on your phone. It starts on for older phones; change it in Settings.",
          "Apaga las animaciones continuas y alivia el teléfono. En teléfonos antiguos empieza activado; cámbialo en Ajustes.",
          "Desliga as animações contínuas e alivia o telefone. Em telefones antigos começa ligado; muda-o nas Definições.",
          "يوقف الحركات المستمرة ويخفف العبء عن الهاتف. يبدأ مفعّلًا في الهواتف القديمة ويُغيَّر من الإعدادات.",
          "Он отключает постоянные анимации и разгружает телефон. На старых телефонах включён сразу; меняется в настройках.",
        ],
      },
    ],
  },
];

export function faqFor(lang: string): FaqSection[] {
  const i = Math.max(0, DILLER.indexOf(lang));
  return BOLUMLER.map((b) => ({ icon: b.icon, title: b.title[i], items: b.items.map((x) => ({ q: x.q[i], a: x.a[i] })) }));
}
