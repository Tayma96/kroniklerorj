// Nasıl Oynanır (SSS): oyuncunun sorduğu sorulara kısa cevaplar. Her cevap en çok iki kısa cümledir ve koddaki
// kurala dayanır; oyunda olmayan şey, sayı listesi ve satış sözü yazılmaz. Kalıcı denetim: scripts/_smoke/yayin-check.cjs
// Satır düzeni: [TR, EN, ES, PT, AR, RU]. AR ve RU cinsiyet belirtmez. Bilinmeyen dil TR'ye düşer.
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
        q: ["Zaman nasıl ilerler?", "How does time pass?", "¿Cómo avanza el tiempo?", "Como avança o tempo?", "كيف يمضي الزمن؟", "Как идёт время?"],
        a: [
          "Ana ekrandaki büyük düğme bir ay ilerletir. Basılı tutarsan bir olaya kadar, en çok altı ay geçer.",
          "The big button on the main screen moves you one month. Hold it to skip to the next event, six months at most.",
          "El botón grande de la pantalla principal avanza un mes. Si lo mantienes pulsado, avanza hasta el próximo suceso, seis meses como mucho.",
          "O botão grande do ecrã principal avança um mês. Se o mantiveres premido, avança até ao próximo evento, seis meses no máximo.",
          "الزر الكبير في الشاشة الرئيسية يقدّم الزمن شهرًا. ومع الضغط المطوّل يمضي حتى الحدث التالي، ستة أشهر على الأكثر.",
          "Большая кнопка на главном экране сдвигает время на месяц. Если её удерживать, время идёт до ближайшего события, но не дольше полугода.",
        ],
      },
      {
        q: ["Tokluk ve sağlık ne yapar?", "What do satiety and health do?", "¿Qué hacen la saciedad y la salud?", "O que fazem a saciedade e a saúde?", "ما أثر الشبع والصحة؟", "На что влияют сытость и здоровье?"],
        a: [
          "Aç kalırsan sağlığın her ay azalır, sağlık biterse karakterin ölür. Düzen açıksa karakterin acıkınca kendiliğinden yer.",
          "If you go hungry, you lose health every month, and at zero your character dies. With Routine on, your character eats when hungry.",
          "Con hambre pierdes salud cada mes, y si se agota tu personaje muere. Con la Rutina activa, tu personaje come solo cuando hace falta.",
          "Com fome perdes saúde todos os meses e, se ela acabar, a tua personagem morre. Com a Rotina ligada, a personagem come quando tem fome.",
          "الجوع يُنقص الصحة كل شهر، وإذا نفدت الصحة ماتت الشخصية. وعند تفعيل الروتين تأكل الشخصية تلقائيًا عند الجوع.",
          "От голода здоровье убывает каждый месяц, а на нуле персонаж умирает. Если включён распорядок, персонаж ест без напоминаний.",
        ],
      },
      {
        q: ["Hastalanınca ne yapmalıyım?", "What do I do when I fall ill?", "¿Qué hago si enfermo?", "O que faço se adoecer?", "ما العمل عند المرض؟", "Что делать при болезни?"],
        a: [
          "Karakter ekranından ayda bir hekime görün; sağlığın toparlanır. Süregelen hastalık ilk seferde geçmeyebilir.",
          "See the healer once a month from the Character screen to recover health. A lasting illness may not clear on the first visit.",
          "Visita al médico una vez al mes desde la pantalla de Personaje y recuperarás salud. Un mal crónico puede no curarse a la primera.",
          "Consulta o médico uma vez por mês no ecrã da Personagem e recuperas saúde. Uma doença crónica pode não passar à primeira.",
          "زيارة الحكيم مرة في الشهر من شاشة الشخصية تعيد الصحة. وقد لا يزول المرض المزمن من الزيارة الأولى.",
          "Раз в месяц обращайся к лекарю на экране персонажа: здоровье восстановится. Затяжная болезнь может не пройти с первого раза.",
        ],
      },
      {
        q: ["Ölünce ne olur?", "What happens when I die?", "¿Qué pasa cuando muero?", "O que acontece quando morro?", "ماذا يحدث عند الموت؟", "Что происходит после смерти?"],
        a: [
          "Vârisin varsa hayata onunla devam edersin. Şöhretinin üçte biri ona geçer.",
          "If you have an heir, you live on as them. A third of your fame passes to them.",
          "Si tienes heredero, sigues la vida con él. Un tercio de tu fama pasa a sus manos.",
          "Se tiveres herdeiro, continuas a vida com ele. Um terço da tua fama passa para ele.",
          "إن وُجد وريث استمرت الحكاية معه. وينتقل إليه ثلث الشهرة.",
          "Если есть наследник, жизнь продолжается за него. К нему переходит треть славы.",
        ],
      },
      {
        q: ["Vârisime neler kalır?", "What does my heir receive?", "¿Qué recibe mi heredero?", "O que recebe o meu herdeiro?", "ماذا يرث الوريث؟", "Что получает наследник?"],
        a: [
          "Kuşandığın silah, konağın, atın ve evcil hayvanların olduğu gibi kalır. Paranın (yoldaki kervan sermayesi dahil) ve mülklerinin ne kadarının geçeceğini vasiyetin belirler.",
          "Your equipped weapon, manor, horse and pets pass whole. Your will decides how much of your money (caravan capital included) and property passes on.",
          "El arma que llevas, la mansión, el caballo y las mascotas pasan enteros. Tu testamento decide cuánto pasa del dinero (incluido el capital en caravana) y de las propiedades.",
          "A arma que usas, a mansão, o cavalo e os animais passam inteiros. O teu testamento decide quanto passa do dinheiro (incluindo o capital em caravana) e das propriedades.",
          "ينتقل السلاح المحمول والقصر والحصان والحيوانات كما هي. والوصية تحدد حصة الوريث من المال (ومعه رأس مال القافلة) ومن الأملاك.",
          "Оружие при тебе, усадьба, конь и питомцы переходят целиком. Долю денег (вместе с вложенными в караван) и владений определяет завещание.",
        ],
      },
    ],
  },
  {
    icon: "shield",
    title: ["Özellikler & Beceriler", "Attributes & Skills", "Atributos y habilidades", "Atributos e perícias", "الصفات والمهارات", "Свойства и навыки"],
    items: [
      {
        q: ["Dört özellik ne işe yarar?", "What are the four attributes for?", "¿Para qué sirven los cuatro atributos?", "Para que servem os quatro atributos?", "ما فائدة الصفات الأربع؟", "Зачем нужны четыре свойства?"],
        a: [
          "Güç dövüşte, Zekâ öğrenmede ve planda, Karizma insanlarla, Dayanıklılık işte öne çıkar. Yara özelliği düşürür, iyi kuşam yükseltir.",
          "Strength shows in fights, Intellect in study and planning, Charisma with people, Stamina at work. Wounds lower them, good gear raises them.",
          "La Fuerza cuenta en la lucha, la Inteligencia al estudiar y planear, el Carisma con la gente y la Resistencia en el trabajo. Las heridas los bajan y el buen equipo los sube.",
          "A Força conta na luta, a Inteligência no estudo e nos planos, o Carisma com as pessoas e a Resistência no trabalho. As feridas baixam-nos e o bom equipamento sobe-os.",
          "القوة للقتال، والذكاء للتعلّم والتخطيط، والجاذبية مع الناس، والتحمّل للعمل. الجروح تخفضها والعتاد الجيد يرفعها.",
          "Сила важна в бою, Ум — в учёбе и замыслах, Харизма — с людьми, Выносливость — в работе. Раны их снижают, хорошее снаряжение повышает.",
        ],
      },
      {
        q: ["Özellikler nasıl gelişir?", "How do attributes grow?", "¿Cómo crecen los atributos?", "Como crescem os atributos?", "كيف تنمو الصفات؟", "Как растут свойства?"],
        a: [
          "Kullandıkça gelişirler. Mektepte ve bazı olaylarda kazandığın puanları da Karakter ekranından dağıtırsın.",
          "They grow with use. You also earn points at school and in some events, and spend them on the Character screen.",
          "Crecen con el uso. Además ganas puntos en la escuela y en algunos sucesos, y los repartes en la pantalla de Personaje.",
          "Crescem com o uso. Também ganhas pontos na escola e em alguns eventos, e distribui-los no ecrã da Personagem.",
          "تنمو بالاستعمال. كما تُكسب نقاط في المدرسة وفي بعض الأحداث، وتُوزَّع من شاشة الشخصية.",
          "Они растут от применения. Ещё очки дают школа и некоторые события, а распределяются они на экране персонажа.",
        ],
      },
      {
        q: ["Beceri ve hüner nedir?", "What are skills and perks?", "¿Qué son las habilidades y los dones?", "O que são as perícias e os dotes?", "ما المهارات والمواهب؟", "Что такое навыки и умения?"],
        a: [
          "Savaş, Ticaret, Zanaat ve Sosyal becerilerin yaptıkça artar. 4, 8, 12 ve 16. seviyede Beceri Ağacı'ndan bir hüner seçersin.",
          "Combat, Trade, Crafting and Social rise as you practise them. At levels 4, 8, 12 and 16 you pick a perk on the Skill Tree.",
          "Combate, Comercio, Artesanía y Social suben con la práctica. En los niveles 4, 8, 12 y 16 eliges un don en el árbol de habilidades.",
          "Combate, Comércio, Ofício e Social sobem com a prática. Nos níveis 4, 8, 12 e 16 escolhes um dote na árvore de perícias.",
          "القتال والتجارة والحِرفة والاجتماعية ترتفع بالممارسة. وعند المستويات 4 و8 و12 و16 تُختار موهبة من شجرة المهارات.",
          "Бой, Торговля, Ремесло и Общение растут от практики. На уровнях 4, 8, 12 и 16 в древе навыков выбирается умение.",
        ],
      },
    ],
  },
  {
    icon: "star",
    title: ["Ün & Nam", "Fame & Name", "Fama y renombre", "Fama e renome", "الشهرة والصيت", "Слава и молва"],
    items: [
      {
        q: ["Şöhret ne sağlar?", "What does Fame do?", "¿Qué aporta la Fama?", "O que traz a Fama?", "ما فائدة الشهرة؟", "Что даёт слава?"],
        a: [
          "Adının ne kadar uzağa yayıldığını gösterir. Memleketinde seni zaten tanırlar, gurbette şöhretin konuşur.",
          "It shows how far your name has spread. People know you at home; elsewhere your fame speaks for you.",
          "Muestra hasta dónde ha llegado tu nombre. En tu tierra ya te conocen; fuera, habla tu fama.",
          "Mostra até onde chegou o teu nome. Na tua terra já te conhecem; fora dela, fala a tua fama.",
          "تُظهر إلى أي مدى انتشر الاسم. في مسقط الرأس يعرفك الناس أصلًا، وفي الغربة تتكلم الشهرة.",
          "Она показывает, как далеко разошлось твоё имя. В родном городе тебя и так знают, а на чужбине говорит слава.",
        ],
      },
      {
        q: ["Şeref mi, korku mu?", "Honor or fear?", "¿Honor o temor?", "Honra ou medo?", "الشرف أم الخوف؟", "Честь или страх?"],
        a: [
          "Şeref, saygı gören kapıları açar ama suçta yakalanınca kaybın büyür. Korku suçta ve pazarlıkta işe yarar ama insanları uzaklaştırır.",
          "Honor opens respected doors, but getting caught in a crime costs you more. Fear helps in crime and haggling, but drives people away.",
          "El honor abre puertas respetadas, pero si te atrapan en un crimen pierdes más. El temor ayuda en el crimen y el regateo, pero aleja a la gente.",
          "A honra abre portas respeitadas, mas se te apanharem num crime perdes mais. O medo ajuda no crime e no regateio, mas afasta as pessoas.",
          "الشرف يفتح الأبواب الموقّرة، لكن الخسارة أكبر عند الضبط في جريمة. والخوف ينفع في الجريمة والمساومة، لكنه يُبعد الناس.",
          "Честь открывает уважаемые двери, но пойманному на преступлении она обходится дороже. Страх помогает в преступлениях и торге, но отталкивает людей.",
        ],
      },
      {
        q: ["İtibarım nasıl artar?", "How do I raise my reputation?", "¿Cómo sube mi reputación?", "Como sobe a minha reputação?", "كيف ترتفع السمعة؟", "Как растёт репутация?"],
        a: [
          "Lonca görevleri, hayır işleri ve onurlu seçimler artırır, suç düşürür. Valilik, saray ve taht itibar ister.",
          "Guild tasks, charity and honorable choices raise it; crime lowers it. Governorship, court and throne all require it.",
          "Las tareas del gremio, la caridad y las decisiones honradas la suben; el crimen la baja. El gobierno, la corte y el trono la exigen.",
          "As tarefas da guilda, a caridade e as escolhas honradas sobem-na; o crime baixa-a. O governo, a corte e o trono exigem-na.",
          "ترفعها مهام النقابة وأعمال الخير والقرارات الشريفة، وتخفضها الجريمة. والولاية والبلاط والعرش تشترطها.",
          "Её повышают дела гильдии, благотворительность и честные решения, а преступления снижают. Без неё не стать наместником и не попасть ко двору и на трон.",
        ],
      },
      {
        q: ["Nam nedir?", "What is renown?", "¿Qué es el renombre?", "O que é o renome?", "ما الصيت؟", "Что такое молва?"],
        a: [
          "Davranışlarının adına kattığı renktir: Cömert, Zalim, Çapkın, Dindar ya da Mert. İnsanlar sana buna göre yaklaşır.",
          "It is the color your deeds give your name: Generous, Cruel, Rakish, Pious or Valiant. People treat you accordingly.",
          "Es el color que tus actos dan a tu nombre: Generoso, Cruel, Mujeriego, Devoto o Valiente. La gente te trata según él.",
          "É a cor que os teus atos dão ao teu nome: Generoso, Cruel, Mulherengo, Devoto ou Valente. As pessoas tratam-te de acordo com ele.",
          "هو اللون الذي تمنحه الأفعال للاسم: كرم أو قسوة أو مجون أو تقوى أو شجاعة. والناس يتعاملون معك بحسبه.",
          "Это оттенок, который поступки придают имени: щедрость, жестокость, ветреность, набожность или доблесть. По нему люди и судят о тебе.",
        ],
      },
    ],
  },
  {
    icon: "coins",
    title: ["Para & Mülk", "Money & Property", "Dinero y propiedades", "Dinheiro e propriedades", "المال والأملاك", "Деньги и владения"],
    items: [
      {
        q: ["Nasıl para kazanırım?", "How do I earn money?", "¿Cómo gano dinero?", "Como ganho dinheiro?", "كيف يُكسب المال؟", "Как заработать?"],
        a: [
          "Mesleğinde çalış, pazarda alıp sat, atölyede üret. Mülk, lonca görevi ve kervan da kazandırır.",
          "Work your profession, trade at the market, craft in the workshop. Property, guild tasks and caravans pay too.",
          "Trabaja en tu profesión, comercia en el mercado y produce en el taller. Las propiedades, las tareas del gremio y las caravanas también dan dinero.",
          "Trabalha na tua profissão, negoceia no mercado e produz na oficina. Propriedades, tarefas da guilda e caravanas também rendem.",
          "بالعمل في المهنة والتجارة في السوق والإنتاج في الورشة. والأملاك ومهام النقابة والقوافل تدرّ المال أيضًا.",
          "Работай по профессии, торгуй на рынке, делай вещи в мастерской. Доход приносят и владения, и дела гильдии, и караваны.",
        ],
      },
      {
        q: ["Pazarlık şansım neye bağlı?", "What affects my haggling?", "¿De qué depende el regateo?", "De que depende o regateio?", "على ماذا تعتمد المساومة؟", "От чего зависит торг?"],
        a: [
          "Karizmana ve Ticaret becerine. Satıcının huyu ve senin adın da sonucu değiştirir.",
          "On your Charisma and Trade skill. The seller's temper and your name also matter.",
          "De tu Carisma y tu Comercio. También influyen el carácter del vendedor y tu nombre.",
          "Do teu Carisma e do teu Comércio. Também contam o feitio do vendedor e o teu nome.",
          "على الجاذبية ومهارة التجارة. ويؤثر أيضًا طبع البائع وصيت الاسم.",
          "От Харизмы и навыка Торговли. Важны и нрав продавца, и твоё имя.",
        ],
      },
      {
        q: ["Atölyede üretim için ne gerekir?", "What do I need to craft?", "¿Qué necesito para fabricar?", "O que preciso para produzir?", "ماذا يلزم للإنتاج في الورشة؟", "Что нужно для ремесла?"],
        a: [
          "Malzeme ve yeterli Zanaat becerisi; bazı tarifler meslek ya da hüner de ister. Becerin arttıkça silah ve zırh gibi mallar daha kaliteli çıkar.",
          "Materials and enough Crafting skill; some recipes also need a profession or perk. The better your skill, the better your weapons and armor turn out.",
          "Materiales y suficiente Artesanía; algunas recetas piden también una profesión o un don. Cuanto mejor sea tu habilidad, mejores salen armas y armaduras.",
          "Materiais e Ofício suficiente; algumas receitas pedem também uma profissão ou um dote. Quanto maior a perícia, melhores saem armas e armaduras.",
          "المواد ومهارة حِرفة كافية، وبعض الوصفات يشترط مهنة أو موهبة. وكلما ارتفعت المهارة تحسّنت جودة الأسلحة والدروع.",
          "Материалы и достаточный навык Ремесла; для некоторых рецептов нужны ещё профессия или умение. Чем выше навык, тем лучше выходят оружие и доспехи.",
        ],
      },
      {
        q: ["Kervan nasıl çalışır?", "How do caravans work?", "¿Cómo funcionan las caravanas?", "Como funcionam as caravanas?", "كيف تعمل القوافل؟", "Как работают караваны?"],
        a: [
          "Pazardan para yatırıp kervan gönderirsin; her ay bir konak ilerler ve yolda soyulabilir. Kefalet alırsan kaybının bir bölümü geri döner.",
          "You fund one from the market; it moves one stop a month and may be raided. With surety, part of a loss comes back.",
          "La pagas desde el mercado; avanza una parada al mes y pueden asaltarla. Con fianza recuperas parte de la pérdida.",
          "Pagas-la no mercado; avança uma paragem por mês e pode ser assaltada. Com fiança recuperas parte da perda.",
          "تُموَّل القافلة من السوق وتتقدم محطة كل شهر، وقد تتعرض للنهب. ومع الكفالة يعود جزء من الخسارة.",
          "Караван снаряжается на рынке, проходит по стоянке в месяц и может попасть под налёт. С поручительством часть потерь вернётся.",
        ],
      },
      {
        q: ["Mülk ne kazandırır?", "What does property bring?", "¿Qué aportan las propiedades?", "O que rendem as propriedades?", "ماذا تدرّ الأملاك؟", "Что дают владения?"],
        a: [
          "Her ay gelir getirir; kademe yükselttikçe geliri artar. İşçi üretimi artırır ama ücret ister.",
          "Income every month, and more as you upgrade. Workers raise output but expect wages.",
          "Ingresos cada mes, y más al mejorarlas. Los trabajadores aumentan la producción, pero cobran un salario.",
          "Rendimento todos os meses, e mais quando as melhoras. Os trabalhadores aumentam a produção, mas recebem salário.",
          "دخلًا كل شهر يزداد مع الترقية. والعمّال يرفعون الإنتاج لكن لهم أجرًا.",
          "Ежемесячный доход, который растёт с улучшениями. Работники повышают выработку, но получают жалованье.",
        ],
      },
      {
        q: ["Bekçi, kâhya ve nadas ne işe yarar?", "What do a guard, steward and fallow do?", "¿Para qué sirven el vigilante, el mayordomo y el barbecho?", "Para que servem o vigia, o feitor e o pousio?", "ما فائدة الحارس والوكيل والبور؟", "Зачем нужны сторож, приказчик и пар?"],
        a: [
          "Bekçi yağma ve yangın riskini azaltır, kâhya yıpranan mülkü onartır. Nadastaki tarla bir yıl gelir getirmez, sonra daha bol ürün verir.",
          "A guard lowers raid and fire risk; a steward repairs worn property. A fallow field earns nothing for a year, then yields more.",
          "El vigilante reduce el riesgo de saqueo e incendio y el mayordomo repara lo desgastado. Un campo en barbecho no rinde un año y luego da más.",
          "O vigia reduz o risco de saque e incêndio e o feitor repara o que está gasto. Um campo em pousio não rende um ano e depois dá mais.",
          "الحارس يقلل خطر النهب والحريق، والوكيل يرمّم ما تهالك. والحقل البور لا يدرّ سنة ثم يزيد محصوله.",
          "Сторож снижает риск набега и пожара, приказчик чинит обветшалое. Поле под паром год не даёт дохода, зато потом родит щедрее.",
        ],
      },
      {
        q: ["Tezgâh, iltizam ve kiler nedir?", "What are the stall, tax farm and larder?", "¿Qué son el puesto, el arriendo de impuestos y la despensa?", "O que são a banca, o arrendamento de impostos e a despensa?", "ما البسطة والالتزام والمؤونة؟", "Что такое прилавок, откуп и запасы?"],
        a: [
          "Tezgâh üç ay satışını güçlendirir; iltizam, ünlülere açık bir yıllık vergi toplama hakkıdır. Sonbaharda doldurulan kiler kışın açlığı hafifletir.",
          "A stall boosts your sales for three months; a tax farm is a one-year right open to the famous. A larder filled in autumn eases winter hunger.",
          "El puesto mejora tus ventas tres meses; el arriendo es un derecho de un año reservado a gente famosa. La despensa llena en otoño alivia el hambre del invierno.",
          "A banca melhora as tuas vendas três meses; o arrendamento é um direito de um ano reservado a gente famosa. A despensa cheia no outono alivia a fome do inverno.",
          "البسطة تقوّي المبيعات ثلاثة أشهر، والالتزام حق جباية لسنة يُتاح لأصحاب الشهرة. والمؤونة المخزّنة في الخريف تخفف جوع الشتاء.",
          "Прилавок на три месяца улучшает продажи, а откуп — это право на сбор налогов на год для знаменитых. Запасы, сделанные осенью, смягчают зимний голод.",
        ],
      },
      {
        q: ["Vakıf ne kazandırır?", "What does a foundation give?", "¿Qué da una fundación?", "O que dá uma fundação?", "ماذا يمنح الوقف؟", "Что даёт вакф?"],
        a: [
          "Hanedan ekranından kurar, ayda bir bağış yaparsın. Fon büyüdükçe şöhretin ve cömert namın artar.",
          "You found it on the Dynasty screen and donate once a month. As the fund grows, so do your fame and generous name.",
          "La fundas en la pantalla de Dinastía y donas una vez al mes. Al crecer el fondo, crecen tu fama y tu renombre de generosidad.",
          "Crias a fundação no ecrã da Dinastia e doas uma vez por mês. Quando o fundo cresce, crescem a tua fama e o teu renome generoso.",
          "يُنشأ من شاشة السلالة ويُتبرّع له مرة في الشهر. وكلما كبر الصندوق زادت الشهرة وصيت الكرم.",
          "Он основывается на экране династии и раз в месяц принимает пожертвование. Чем больше фонд, тем выше слава и молва о щедрости.",
        ],
      },
    ],
  },
  {
    icon: "family",
    title: ["İnsanlar & Aile", "People & Family", "Gente y familia", "Pessoas e família", "الناس والعائلة", "Люди и семья"],
    items: [
      {
        q: ["Biriyle nasıl yakınlaşırım?", "How do I grow closer to someone?", "¿Cómo me acerco a alguien?", "Como me aproximo de alguém?", "كيف يتقرّب المرء من الناس؟", "Как сблизиться с человеком?"],
        a: [
          "Kişinin sayfasından sohbet et, hediye ver ya da hayaline yardım et. Herkesin huyu ayrıdır; aynı söz herkeste işe yaramaz.",
          "Chat, give gifts or help with their dream from their page. Everyone has their own temper; the same words won't work on all.",
          "Conversa, haz regalos o ayuda con su sueño desde su página. Cada cual tiene su carácter; las mismas palabras no sirven con todos.",
          "Conversa, oferece presentes ou ajuda no seu sonho a partir da página dela. Cada um tem o seu feitio; as mesmas palavras não servem para todos.",
          "بالحديث أو الهدية أو المساعدة في تحقيق الحلم من صفحة الشخص. ولكل إنسان طبعه، فالكلام نفسه لا ينفع مع الجميع.",
          "На странице человека можно побеседовать, вручить подарок или помочь с мечтой. Нрав у каждого свой: одни и те же слова подойдут не всем.",
        ],
      },
      {
        q: ["Nasıl evlenirim?", "How do I marry?", "¿Cómo me caso?", "Como me caso?", "كيف يتم الزواج؟", "Как вступить в брак?"],
        a: [
          "İkiniz de 18 yaşını doldurup yakınlığınız 50'ye ulaşınca teklif edersin. Hanedan ekranından bir haneye dünür de gönderebilirsin.",
          "Once you are both 18 and your closeness reaches 50, you can propose. You can also send a matchmaker to a house from the Dynasty screen.",
          "Cuando ambos tengáis 18 años y la cercanía llegue a 50, puedes proponerlo. También puedes pedir la mano a una casa desde la pantalla de Dinastía.",
          "Quando ambos tiverem 18 anos e a proximidade chegar a 50, podes fazer o pedido. Também podes enviar casamenteiros a uma casa no ecrã da Dinastia.",
          "عند بلوغ الطرفين 18 عامًا ووصول القرب إلى 50 يمكن طلب الزواج. ويمكن أيضًا إرسال خاطبة إلى أحد البيوت من شاشة السلالة.",
          "Предложение доступно, когда обоим есть 18 лет и близость достигла 50. Ещё можно послать сватов к знатному дому с экрана династии.",
        ],
      },
      {
        q: ["Eşime ve çocuğuma vakit ayırmak ne sağlar?", "Why spend time with my spouse and children?", "¿Para qué dedicar tiempo a mi pareja y mis hijos?", "Para quê dedicar tempo à família?", "ما فائدة قضاء الوقت مع العائلة؟", "Зачем уделять время семье?"],
        a: [
          "Karakter ekranından ayda bir vakit geçirirsin, bağınız güçlenir. Bağı güçlü evlat vâris olursa daha saygın başlar.",
          "Once a month on the Character screen, and your bond grows. A child with a strong bond starts with more standing as heir.",
          "Una vez al mes, desde la pantalla de Personaje, el lazo se fortalece. Quien hereda con un lazo fuerte empieza con más reputación.",
          "Uma vez por mês, no ecrã da Personagem, o laço fortalece-se. Quem herda com um laço forte começa com mais reputação.",
          "مرة في الشهر من شاشة الشخصية فتقوى الرابطة. والولد قويّ الرابطة يبدأ بسمعة أعلى إذا صار الوريث.",
          "Раз в месяц на экране персонажа, и связь крепнет. Ребёнок с крепкой связью, став наследником, начинает с большей репутацией.",
        ],
      },
      {
        q: ["Evladımı geleceğe nasıl hazırlarım?", "How do I prepare my child?", "¿Cómo preparo a mis hijos?", "Como preparo os meus filhos?", "كيف يُهيَّأ الأولاد للمستقبل؟", "Как подготовить детей к будущему?"],
        a: [
          "Nesil ekranından bir eğitim yolu seç; aylık ücret ister, vâris olunca karşılığını verir. Çeyiz sandığı ise evlat yetişkin olunca açılır.",
          "Pick an education path on the Heirs screen; it costs a monthly fee and pays off as heir. The dowry chest opens when a child comes of age.",
          "Elige una senda de estudio en la pantalla de Herederos; cuesta una cuota mensual y rinde al heredar. El arca de ajuar se abre cuando llegan a adultos.",
          "Escolhe um caminho de estudo no ecrã de Herdeiros; custa uma quota mensal e compensa ao herdar. A arca do enxoval abre-se quando chegam a adultos.",
          "باختيار مسار تعليم من شاشة الورثة، له كلفة شهرية ويظهر نفعه عند الوراثة. أما صندوق الجهاز فيُفتح عند بلوغ الولد.",
          "На экране наследников выбирается путь учения: он требует ежемесячной платы и окупается при наследовании. Сундук с приданым открывается, когда дитя вырастает.",
        ],
      },
      {
        q: ["Gözde evlat ne demek?", "What is a favored child?", "¿Qué es el hijo predilecto?", "O que é o filho predileto?", "ما الولد المفضّل؟", "Что значит любимое дитя?"],
        a: [
          "35 yaşından sonra evlatlarından birini öne çıkarabilirsin; vâris olursa daha saygın başlar. Kardeşleri kırılır, ocakta gerilim büyür.",
          "After 35 you can favor one of your children, who then starts with more standing as heir. The siblings resent it and tension grows.",
          "Desde los 35 años puedes favorecer a uno de tus hijos, que heredará con más reputación. Sus hermanos se resienten y crece la tensión.",
          "A partir dos 35 anos podes favorecer um dos filhos, que herdará com mais reputação. Os irmãos ressentem-se e a tensão cresce.",
          "بعد سن 35 يمكن تفضيل أحد الأولاد، فيبدأ بسمعة أعلى إذا ورث. لكن إخوته يستاؤون ويزداد التوتر في البيت.",
          "После 35 лет можно выделить одного из детей: став наследником, он начнёт с большей репутацией. Но братья и сёстры обидятся, и в доме вырастет напряжение.",
        ],
      },
      {
        q: ["Çırak alabilir miyim?", "Can I take an apprentice?", "¿Puedo tomar un aprendiz?", "Posso ter um aprendiz?", "هل يمكن اتخاذ متدرّب؟", "Можно ли взять ученика?"],
        a: [
          "Evet, yeterince ustalaşınca. Her ay ders verirsin; yetiştiğinde adın onunla da anılır.",
          "Yes, once you have mastered enough. You teach every month, and your name lives on in their work.",
          "Sí, cuando tengas suficiente maestría. Le enseñas cada mes y, al formarse, tu nombre va con el suyo.",
          "Sim, quando tiveres mestria suficiente. Ensinas todos os meses e, no fim, o teu nome acompanha o dele.",
          "نعم، بعد بلوغ قدر كافٍ من الإتقان. يُعطى الدرس كل شهر، وعند اكتمال التدريب يقترن اسمك باسمه.",
          "Да, когда мастерства станет достаточно. Уроки идут каждый месяц, а выученный мастер прославит и твоё имя.",
        ],
      },
      {
        q: ["Kedi ve köpek nasıl gelir?", "How do I get a cat or dog?", "¿Cómo consigo un gato o un perro?", "Como consigo um gato ou um cão?", "كيف يأتي القط والكلب؟", "Как появляются кот и собака?"],
        a: [
          "Satın alınmazlar; kedi 10, köpek 12 yaşından sonra kısmetle kapına gelir. Ayda bir severek bağınızı güçlendirirsin.",
          "They cannot be bought: by luck, a cat may turn up after age 10 and a dog after 12. Care for them once a month to deepen the bond.",
          "No se compran: con suerte, el gato llega después de los 10 años y el perro después de los 12. Mímalos una vez al mes y el lazo crecerá.",
          "Não se compram: com sorte, o gato chega depois dos 10 anos e o cão depois dos 12. Mima-os uma vez por mês e o laço cresce.",
          "لا يُشترَيان، بل يأتيان بالنصيب: القط بعد سن 10 والكلب بعد سن 12. والعناية بهما مرة في الشهر تقوّي الرابطة.",
          "Их не купить: по воле случая кот приходит после 10 лет, а собака — после 12. Ласка раз в месяц укрепляет связь.",
        ],
      },
    ],
  },
  {
    icon: "crossed-swords",
    title: ["Lonca, Savaş & Suç", "Guild, War & Crime", "Gremio, guerra y crimen", "Guilda, guerra e crime", "النقابة والحرب والجريمة", "Гильдия, война и преступление"],
    items: [
      {
        q: ["Loncaya nasıl katılırım?", "How do I join a guild?", "¿Cómo entro en un gremio?", "Como entro numa guilda?", "كيف يكون الانضمام إلى نقابة؟", "Как вступить в гильдию?"],
        a: [
          "Örgütler ekranından görev yaparak güven kazanır, eşiği geçince katılırsın. Kendi mesleğinin loncası seni daha kolay kabul eder.",
          "Do tasks on the Guilds screen to earn trust, then join once you pass the threshold. Your own profession's guild accepts you more easily.",
          "Haz tareas en la pantalla de Gremios para ganar confianza y entra al superar el umbral. El gremio de tu profesión te acepta con más facilidad.",
          "Faz tarefas no ecrã das Guildas para ganhar confiança e entra ao passar o limiar. A guilda da tua profissão aceita-te com mais facilidade.",
          "تُكسب الثقة بأداء المهام من شاشة النقابات، ثم يُفتح الانضمام عند بلوغ الحد. ونقابة المهنة نفسها أسهل قبولًا.",
          "Выполняй дела на экране гильдий: доверие растёт, и за порогом открывается вступление. Гильдия твоей профессии принимает охотнее.",
        ],
      },
      {
        q: ["Cepheye nasıl giderim?", "How do I go to the front?", "¿Cómo voy al frente?", "Como vou para a frente?", "كيف يكون الذهاب إلى الجبهة؟", "Как попасть на фронт?"],
        a: [
          "Loncan savaştaysa ve 16 yaşını doldurduysan Örgütler ekranından gidersin. Savaşın sonunda sancak el değiştirebilir.",
          "If your guild is at war and you are 16 or older, go from the Guilds screen. The sanjak may change hands when the war ends.",
          "Si tu gremio está en guerra y tienes 16 años o más, ve desde la pantalla de Gremios. Al acabar la guerra, el sanjak puede cambiar de manos.",
          "Se a tua guilda estiver em guerra e tiveres 16 anos ou mais, vai pelo ecrã das Guildas. No fim da guerra, o sanjak pode mudar de mãos.",
          "إذا كانت النقابة في حرب والعمر 16 فأكثر، فالطريق من شاشة النقابات. وقد ينتقل السنجق إلى يد أخرى في نهاية الحرب.",
          "Если гильдия воюет и тебе есть 16 лет, путь открыт с экрана гильдий. После войны санджак может сменить хозяина.",
        ],
      },
      {
        q: ["Dövüşte nasıl güçlenirim?", "How do I get stronger in combat?", "¿Cómo mejoro en combate?", "Como melhoro no combate?", "كيف تزداد القوة في القتال؟", "Как стать сильнее в бою?"],
        a: [
          "Ayda bir talim yap, iyi silah ve zırh kuşan. En çok üç muhafız tutabilirsin; pusuyu azaltır ama her ay ücret isterler.",
          "Train once a month and equip good weapons and armor. You can hire up to three guards; they cut ambushes but want monthly pay.",
          "Entrena una vez al mes y lleva buenas armas y armadura. Puedes contratar hasta tres guardias; reducen las emboscadas, pero cobran cada mes.",
          "Treina uma vez por mês e usa boas armas e armadura. Podes contratar até três guardas; reduzem as emboscadas, mas recebem todos os meses.",
          "بالتدريب مرة في الشهر وحمل سلاح ودرع جيدين. ويمكن استئجار ثلاثة حرّاس على الأكثر؛ يقللون الكمائن ولهم أجر شهري.",
          "Тренируйся раз в месяц и носи хорошее оружие и доспехи. Можно нанять до трёх стражей: засад станет меньше, но им нужна месячная плата.",
        ],
      },
      {
        q: ["Hasmımla barışabilir miyim?", "Can I make peace with my nemesis?", "¿Puedo hacer las paces con mi enemigo?", "Posso fazer as pazes com o meu inimigo?", "هل يمكن الصلح مع الغريم؟", "Можно ли помириться с недругом?"],
        a: [
          "Evet, Çatışma ekranından hediyeyle barış teklif edersin. Karizman ve şerefin şansını artırır; araya kan girdiyse bu yol kapanır.",
          "Yes, offer peace with a gift on the Combat screen. Charisma and honor improve your odds; once blood is spilled, this way closes.",
          "Sí, ofrece la paz con un regalo en la pantalla de Combate. El carisma y el honor ayudan; si ya hubo sangre, esta vía se cierra.",
          "Sim, oferece a paz com um presente no ecrã de Combate. O carisma e a honra ajudam; se já houve sangue, esta via fecha-se.",
          "نعم، بعرض الصلح مع هدية من شاشة القتال. الجاذبية والشرف يزيدان الفرصة، وإذا سال الدم أُغلق هذا الباب.",
          "Да, мир предлагают с подарком на экране боя. Харизма и честь повышают шанс, но если пролилась кровь, этот путь закрыт.",
        ],
      },
      {
        q: ["Suçta yakalanırsam ne olur?", "What if I am caught in a crime?", "¿Y si me atrapan en un crimen?", "E se me apanharem num crime?", "ماذا لو انكشفت الجريمة؟", "Что будет, если поймают на преступлении?"],
        a: [
          "İtibarın düşer, ağır suçta kadı huzuruna çıkarsın. Orada savunma yapar, tanık çağırır, uzlaşır ya da cezayı kabul edersin.",
          "Your reputation drops, and a serious crime brings you before the kadi. There you defend yourself, call a witness, settle or accept the sentence.",
          "Baja tu reputación y, si el crimen es grave, compareces ante el cadí. Allí te defiendes, llamas a un testigo, pactas o aceptas la pena.",
          "A tua reputação desce e, se o crime for grave, compareces perante o cádi. Lá defendes-te, chamas uma testemunha, fazes um acordo ou aceitas a pena.",
          "تنخفض السمعة، وفي الجرم الثقيل يكون المثول أمام القاضي. وهناك الدفاع أو استدعاء شاهد أو التسوية أو قبول الحكم.",
          "Репутация упадёт, а за тяжкое преступление предстоит суд кадия. Там можно защищаться, позвать свидетеля, договориться или принять приговор.",
        ],
      },
      {
        q: ["Zindandan nasıl çıkarım?", "How do I get out of the dungeon?", "¿Cómo salgo de la mazmorra?", "Como saio da masmorra?", "كيف يكون الخروج من الزنزانة؟", "Как выйти из темницы?"],
        a: [
          "Cezan her ay azalır, iyi hâl bunu hızlandırabilir. Rüşvet seni hemen çıkarır; kaçış tutmazsa ceza uzar.",
          "Your sentence shrinks each month, faster with good conduct. A bribe frees you at once; a failed escape adds time.",
          "La condena baja cada mes, y más deprisa con buena conducta. Un soborno te libera al momento; una fuga fallida la alarga.",
          "A pena desce todos os meses, e mais depressa com bom comportamento. Um suborno liberta-te logo; uma fuga falhada aumenta-a.",
          "تنقص المدة كل شهر، وحسن السلوك قد يسرّع ذلك. الرشوة تُخرج فورًا، والهروب الفاشل يطيل المدة.",
          "Срок убывает каждый месяц, а хорошее поведение может его ускорить. Взятка освобождает сразу, неудачный побег добавляет срок.",
        ],
      },
      {
        q: ["Zar oynamak kazandırır mı?", "Does gambling pay?", "¿Compensa jugar a los dados?", "Compensa jogar aos dados?", "هل يربح لعب النرد؟", "Выгодно ли играть в кости?"],
        a: [
          "Uzun vadede hayır; kasa hep avantajlıdır. Ayda bir el oynarsın, dindar namın da azalır.",
          "Not in the long run; the house has the edge. You get one round a month, and your pious name suffers.",
          "A la larga no; la casa tiene ventaja. Juegas una ronda al mes y tu renombre devoto baja.",
          "A longo prazo não; a casa tem vantagem. Jogas uma ronda por mês e o teu renome devoto desce.",
          "لا على المدى الطويل، فالأفضلية لصاحب الطاولة. جولة واحدة في الشهر، ومعها ينقص صيت التقوى.",
          "В долгую — нет: преимущество у заведения. Партия одна в месяц, и молва о набожности от неё страдает.",
        ],
      },
    ],
  },
  {
    icon: "castle",
    title: ["Devlet & Haneler", "State & Houses", "Estado y casas", "Estado e casas", "الدولة والبيوت", "Государство и дома"],
    items: [
      {
        q: ["Mesleğimin özel işi nedir?", "What is my profession's special job?", "¿Qué es el trabajo especial de mi profesión?", "O que é o trabalho especial da minha profissão?", "ما العمل الخاص بالمهنة؟", "Что такое особое дело профессии?"],
        a: [
          "Her mesleğin Meslek ekranında duran, kendine özgü büyük bir işi vardır. Yaptıktan sonra birkaç ay beklersin.",
          "Each profession has its own big job on the Profession screen. After doing it, you wait a few months.",
          "Cada profesión tiene un gran trabajo propio en la pantalla de Profesión. Después de hacerlo, esperas unos meses.",
          "Cada profissão tem um grande trabalho próprio no ecrã da Profissão. Depois de o fazeres, esperas alguns meses.",
          "لكل مهنة عمل كبير خاص بها في شاشة المهنة. وبعد إنجازه يلزم انتظار بضعة أشهر.",
          "У каждой профессии есть своё большое дело на экране профессии. После него нужно подождать несколько месяцев.",
        ],
      },
      {
        q: ["Nasıl vali olurum?", "How do I become governor?", "¿Cómo llego a gobernador?", "Como chego a governador?", "كيف تُنال الولاية؟", "Как стать наместником?"],
        a: [
          "18 yaşından sonra, yeterli itibarla şehrin sayfasından aday olursun. Vergiyi belirler, hazineyi halk için harcar, ferman çıkarırsın.",
          "From age 18, with enough reputation, run from the town's page. You set taxes, spend the treasury on the people and issue edicts.",
          "Desde los 18 años y con reputación suficiente, preséntate en la página de la ciudad. Fijas impuestos, gastas el tesoro en la gente y dictas edictos.",
          "A partir dos 18 anos e com reputação suficiente, candidata-te na página da cidade. Defines impostos, gastas o tesouro com o povo e publicas éditos.",
          "بعد سن 18 ومع سمعة كافية يكون الترشّح من صفحة المدينة. وللوالي تحديد الضريبة والإنفاق من الخزينة على الناس وإصدار الفرمانات.",
          "С 18 лет и при достаточной репутации пост открыт на странице города. Наместник назначает налог, тратит казну на людей и издаёт указы.",
        ],
      },
      {
        q: ["Saraya nasıl girerim?", "How do I enter the court?", "¿Cómo entro en la corte?", "Como entro na corte?", "كيف يكون دخول البلاط؟", "Как попасть ко двору?"],
        a: [
          "18 yaş, itibar ve iyi bir eğitim ya da kâtiplik tecrübesi gerekir. Örgütler ekranından kâtip olarak girer, hizmet ettikçe yükselirsin.",
          "You need to be 18, with reputation and either good schooling or experience as a scribe. You enter as a scribe on the Guilds screen and rise by serving.",
          "Necesitas 18 años, reputación y buenos estudios o experiencia de escriba. Entras como escriba desde la pantalla de Gremios y asciendes sirviendo.",
          "Precisas de 18 anos, reputação e bons estudos ou experiência de escrivão. Entras como escrivão no ecrã das Guildas e sobes servindo.",
          "يلزم بلوغ 18 عامًا وسمعة وتعليم جيد أو خبرة في الكتابة. يبدأ الدخول برتبة كاتب من شاشة النقابات، والخدمة ترفع الرتبة.",
          "Нужны 18 лет, репутация и хорошее образование или опыт писаря. Служба начинается с чина писаря на экране гильдий и ведёт выше.",
        ],
      },
      {
        q: ["Tahta nasıl çıkarım?", "How do I take the throne?", "¿Cómo llego al trono?", "Como chego ao trono?", "كيف يُعتلى العرش؟", "Как взойти на трон?"],
        a: [
          "35 yaş, güçlü bir hane, itibar, şöhret, para ve bir loncanın ya da sarayın desteği gerekir. Hükümdar olunca ferman çıkarır, sefer açarsın.",
          "You need to be 35, with a strong house, reputation, fame, money and the backing of a guild or the court. As ruler you issue decrees and launch campaigns.",
          "Necesitas 35 años, una casa fuerte, reputación, fama, dinero y el apoyo de un gremio o de la corte. En el trono dictas decretos y lanzas campañas.",
          "Precisas de 35 anos, uma casa forte, reputação, fama, dinheiro e o apoio de uma guilda ou da corte. No trono publicas decretos e lanças campanhas.",
          "يلزم بلوغ 35 عامًا وبيت قوي وسمعة وشهرة ومال وسند من نقابة أو من البلاط. ومن العرش تصدر الفرمانات وتنطلق الحملات.",
          "Нужны 35 лет, сильный дом, репутация, слава, деньги и поддержка гильдии или двора. С трона издают указы и ведут походы.",
        ],
      },
      {
        q: ["Hanelerle nasıl ittifak kurarım?", "How do I ally with houses?", "¿Cómo me alío con las casas?", "Como faço alianças com as casas?", "كيف يُعقد التحالف مع البيوت؟", "Как заключить союз с домом?"],
        a: [
          "Hanedan ekranından ayda bir haneye teklif götürürsün. Sana bakışları ve saygınlığın cevabı belirler, ret arayı soğutabilir.",
          "Make an offer to one house a month on the Dynasty screen. Their view of you and your standing decide; a refusal can cool relations.",
          "Haz una oferta a una casa al mes en la pantalla de Dinastía. Deciden su opinión de ti y tu reputación; un rechazo puede enfriar el trato.",
          "Faz uma proposta a uma casa por mês no ecrã da Dinastia. Contam a opinião que têm de ti e a tua reputação; uma recusa pode esfriar a relação.",
          "بعرض على بيت واحد في الشهر من شاشة السلالة. ويحدد الجوابَ موقفُهم منك ومكانتُك، والرفض قد يبرّد العلاقة.",
          "Раз в месяц можно сделать предложение одному дому на экране династии. Решают отношение к тебе и уважение, а отказ может охладить отношения.",
        ],
      },
      {
        q: ["Kan davası nasıl biter?", "How does a blood feud end?", "¿Cómo acaba una venganza de sangre?", "Como acaba uma vingança de sangue?", "كيف ينتهي الثأر؟", "Как кончается кровная месть?"],
        a: [
          "Hanedan ekranından sulh parası önerir ya da karşılık verirsin. Dava kana bulanırsa Kan Defteri açılır ve hesap vârise geçer.",
          "On the Dynasty screen you offer money for peace or strike back. If it turns bloody, the Blood Ledger opens and the score passes to your heir.",
          "En la pantalla de Dinastía ofreces dinero por la paz o respondes. Si corre la sangre, se abre el Libro de Sangre y la cuenta pasa a tu heredero.",
          "No ecrã da Dinastia ofereces dinheiro pela paz ou respondes. Se correr sangue, abre-se o Livro de Sangue e a conta passa ao teu herdeiro.",
          "من شاشة السلالة بعرض مال الصلح أو بالرد. وإذا سال الدم فُتح دفتر الدم وانتقل الحساب إلى الوريث.",
          "На экране династии можно предложить деньги за мир или ответить ударом. Если прольётся кровь, откроется Кровавая книга, и счёт перейдёт к наследнику.",
        ],
      },
      {
        q: ["Gölge Oyunları nedir?", "What are Shadow Games?", "¿Qué son los Juegos de sombras?", "O que são os Jogos de sombras?", "ما ألاعيب الظل؟", "Что такое Теневые игры?"],
        a: [
          "Hanedan ekranından rakip haneye kurduğun, aylar süren gizli planlardır. Fısıltı büyürse açığa çıkar, itibar ve şeref kaybedersin.",
          "Secret plots against a rival house, set on the Dynasty screen and taking months. If whispers grow you are exposed and lose reputation and honor.",
          "Planes secretos contra una casa rival que se traman durante meses en la pantalla de Dinastía. Si crecen los rumores, te descubren y pierdes reputación y honor.",
          "Planos secretos contra uma casa rival, tramados durante meses no ecrã da Dinastia. Se os sussurros crescerem, descobrem-te e perdes reputação e honra.",
          "خطط سرية ضد بيت منافس تُحاك من شاشة السلالة وتستغرق أشهرًا. وإذا كبر الهمس انكشفت الخطة وضاعت سمعة وشرف.",
          "Тайные замыслы против враждебного дома, которые плетутся месяцами на экране династии. Если шёпот разрастётся, всё раскроется ценой репутации и чести.",
        ],
      },
    ],
  },
  {
    icon: "scroll",
    title: ["Hikâye & Olaylar", "Story & Events", "Historia y sucesos", "História e eventos", "الحكاية والأحداث", "История и события"],
    items: [
      {
        q: ["Kül Yemini nedir?", "What is the Ash Oath?", "¿Qué es el Juramento de Ceniza?", "O que é o Juramento de Cinza?", "ما قسم الرماد؟", "Что такое Клятва пепла?"],
        a: [
          "Oyunun nesiller süren ana hikâyesidir. 13 yaşından sonra köyün en yaşlısı sana kül rengi bir mühür emanet eder.",
          "The main story of the game, spanning generations. After age 13 the oldest villager entrusts you with an ash-grey seal.",
          "Es la historia principal, que dura generaciones. Después de los 13 años, la persona más anciana de la aldea te confía un sello color ceniza.",
          "É a história principal, que dura gerações. Depois dos 13 anos, a pessoa mais velha da aldeia confia-te um selo cor de cinza.",
          "الحكاية الرئيسية الممتدة عبر الأجيال. بعد سن 13 يأتمنك أكبر أهل القرية على ختم بلون الرماد.",
          "Главная история игры, которая длится поколениями. После 13 лет старейшина деревни доверит тебе пепельную печать.",
        ],
      },
      {
        q: ["Hikâye sahnesini kaçırır mıyım?", "Can I miss a story scene?", "¿Puedo perderme una escena?", "Posso perder uma cena?", "هل يمكن أن يفوتني مشهد؟", "Можно ли пропустить сцену?"],
        a: [
          "Hayır, sahneler ana ekranda seni bekler. İlerlemeni Karakter ekranında görürsün.",
          "No, scenes wait for you on the main screen. Your progress is on the Character screen.",
          "No, las escenas te esperan en la pantalla principal. Ves tu progreso en la pantalla de Personaje.",
          "Não, as cenas esperam por ti no ecrã principal. Vês o teu progresso no ecrã da Personagem.",
          "لا، المشاهد تنتظر في الشاشة الرئيسية. والتقدم ظاهر في شاشة الشخصية.",
          "Нет, сцены ждут на главном экране. Ход истории виден на экране персонажа.",
        ],
      },
      {
        q: ["Ölürsem ya da mührü satarsam?", "What if I die or sell the seal?", "¿Y si muero o vendo el sello?", "E se morrer ou vender o selo?", "ماذا لو متّ أو بيع الختم؟", "А если умереть или продать печать?"],
        a: [
          "Ölürsen hikâye vârisinle sürer. Mührü satarsan, onu geri almadan yeni kapı açılmaz.",
          "If you die, the story goes on with your heir. If you sell the seal, no new gate opens until you win it back.",
          "Si mueres, la historia sigue con tu heredero. Si vendes el sello, no se abre otra puerta hasta recuperarlo.",
          "Se morreres, a história continua com o teu herdeiro. Se venderes o selo, nenhuma porta se abre até o recuperares.",
          "بعد الموت تستمر الحكاية مع الوريث. وإذا بيع الختم فلا يُفتح باب جديد قبل استرداده.",
          "После смерти историю продолжит наследник. Если продать печать, новые врата не откроются, пока её не вернуть.",
        ],
      },
      {
        q: ["Fırsat ve ikilem nedir?", "What are opportunities and dilemmas?", "¿Qué son las oportunidades y los dilemas?", "O que são oportunidades e dilemas?", "ما الفرص والمعضلات؟", "Что такое возможности и дилеммы?"],
        a: [
          "Fırsat risk karşılığı ödül sunar, ikilem bir seçim yaptırır. İlgili özelliğin yüksekse fırsatta şansın artar.",
          "An opportunity offers reward for risk; a dilemma asks for a choice. A high matching attribute improves your odds.",
          "Una oportunidad ofrece premio a cambio de riesgo; un dilema pide una decisión. Si el atributo indicado es alto, tienes más opciones.",
          "Uma oportunidade oferece prémio em troca de risco; um dilema pede uma escolha. Se o atributo indicado for alto, tens mais hipóteses.",
          "الفرصة مكافأة مقابل مخاطرة، والمعضلة اختيار بين طرق. وارتفاع الصفة المطلوبة يزيد حظ النجاح في الفرصة.",
          "Возможность сулит награду за риск, дилемма требует выбора. Чем выше нужное свойство, тем больше шанс на успех.",
        ],
      },
      {
        q: ["Ana ekrandaki küçük kart ne?", "What is the small card on the main screen?", "¿Qué es la tarjeta pequeña de la pantalla principal?", "O que é o cartão pequeno do ecrã principal?", "ما البطاقة الصغيرة في الشاشة الرئيسية؟", "Что за карточка на главном экране?"],
        a: [
          "Günlük hayattan küçük bir andır; iki seçenekten birini seçersin. İstemezsen dokunma, ay ilerleyince kaybolur.",
          "A small moment from daily life with two choices. Ignore it if you like; it fades when the month passes.",
          "Un pequeño momento cotidiano con dos opciones. Si no te interesa, ignóralo; desaparece al pasar el mes.",
          "Um pequeno momento do dia a dia com duas opções. Se não quiseres, ignora-o; desaparece quando o mês avança.",
          "لحظة صغيرة من الحياة اليومية فيها خياران. ويمكن تركها، فهي تختفي مع مرور الشهر.",
          "Маленький эпизод из жизни с двумя вариантами. Его можно не трогать: со сменой месяца он исчезнет.",
        ],
      },
      {
        q: ["Ne yapacağımı nereden görürüm?", "Where do I see what to do next?", "¿Dónde veo qué hacer?", "Onde vejo o que fazer?", "أين تظهر الأعمال المنتظرة؟", "Где посмотреть, что делать дальше?"],
        a: [
          "Açık İşler ekranı bekleyen her şeyi tek listede toplar. Bir satıra dokununca ilgili yere gidersin.",
          "The Open Tasks screen lists everything that is waiting. Tap a line to go straight there.",
          "La pantalla de Tareas reúne todo lo pendiente. Toca una línea para ir directamente.",
          "O ecrã de Tarefas reúne tudo o que está pendente. Toca numa linha para ires direto.",
          "شاشة المهام تجمع كل ما ينتظر في قائمة واحدة. ولمسة على السطر تنقل إلى مكانه.",
          "Экран задач собирает всё, что ждёт решения. Нажатие на строку ведёт в нужное место.",
        ],
      },
      {
        q: ["Hayat Şeridi nedir?", "What is the Reel of a Life?", "¿Qué es la Cinta de una Vida?", "O que é a Fita de uma Vida?", "ما شريط العمر؟", "Что такое Лента жизни?"],
        a: [
          "Ömrünün büyük anlarını sırayla gösterir. Üç dönüm noktası birikince Kronik ekranında açılır.",
          "It plays the great moments of your life in order. It opens on the Chronicle screen once you have three milestones.",
          "Muestra en orden los grandes momentos de tu vida. Se abre en la Crónica cuando reúnes tres hitos.",
          "Mostra por ordem os grandes momentos da tua vida. Abre-se na Crónica quando juntas três marcos.",
          "يعرض اللحظات الكبرى من العمر بالترتيب. ويُفتح في شاشة السجلّ بعد ثلاث محطات بارزة.",
          "Она по порядку показывает главные мгновения жизни. Открывается в Хронике, когда наберётся три вехи.",
        ],
      },
    ],
  },
  {
    icon: "banner",
    title: ["Çevrimiçi Dünya", "Online World", "Mundo en línea", "Mundo online", "العالم الإلكتروني", "Онлайн-мир"],
    items: [
      {
        q: ["Çevrimiçi dünya nedir?", "What is the online world?", "¿Qué es el mundo en línea?", "O que é o mundo online?", "ما العالم الإلكتروني؟", "Что такое онлайн-мир?"],
        a: [
          "Gerçek oyuncularla paylaştığın ayrı bir dünyadır; tek oyunculu kaydını etkilemez. Girişte “Yakında” yazıyorsa bu sürümde kapalıdır.",
          "A separate world shared with real players; it does not affect your single-player save. If the title screen says “Coming soon”, it is closed in this version.",
          "Un mundo aparte, compartido con jugadores reales; no afecta a tu partida de un jugador. Si en el inicio pone «Próximamente», está cerrado en esta versión.",
          "Um mundo à parte, partilhado com jogadores reais; não afeta a tua partida a solo. Se no início disser «Em breve», está fechado nesta versão.",
          "عالم منفصل يجمع لاعبين حقيقيين ولا يمسّ حفظ اللعب الفردي. وإذا ظهرت كلمة «قريبًا» في شاشة البداية فهو مغلق في هذا الإصدار.",
          "Отдельный мир с живыми игроками; на одиночное сохранение он не влияет. Если на главном экране написано «Скоро», в этой версии он закрыт.",
        ],
      },
      {
        q: ["Nasıl başlarım?", "How do I start?", "¿Cómo empiezo?", "Como começo?", "كيف تكون البداية؟", "С чего начать?"],
        a: [
          "Google hesabınla girer, karakterini ve yerleşimini seçersin. Hayata 12 yaşında başlarsın.",
          "Sign in with your Google account and choose your character and settlement. You begin life there at age 12.",
          "Entra con tu cuenta de Google y elige personaje y asentamiento. Empiezas allí con 12 años.",
          "Entra com a tua conta Google e escolhe a personagem e a povoação. Começas lá com 12 anos.",
          "بالدخول بحساب Google ثم اختيار الشخصية والمستوطنة. وتبدأ الحياة هناك في سن 12.",
          "Войди через аккаунт Google, выбери персонажа и поселение. Жизнь там начинается в 12 лет.",
        ],
      },
      {
        q: ["Orada zaman nasıl akar?", "How does time pass there?", "¿Cómo pasa el tiempo allí?", "Como passa o tempo lá?", "كيف يمضي الزمن هناك؟", "Как там идёт время?"],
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
        q: ["Orada nasıl kazanırım?", "How do I earn there?", "¿Cómo gano dinero allí?", "Como ganho dinheiro lá?", "كيف يُكسب المال هناك؟", "Как там зарабатывать?"],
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
          "Salonda herkesle yazışır, bir yere oturunca sesli konuşursun. Az bir akçeyle özel masa kurar, istersen perdeyi çekip gizli oda yaparsın. Masada sohbet edilir; isteyen Çanak Zarı ya da Dokuz Taş açar, bahis yoktur.",
          "Write to everyone in the hall, or take a seat to speak. For a few akçe you can set a private table, and draw the curtain to hide it. Tables are for talk; anyone may open Bowl Dice or Nine Men's Morris, with no betting.",
          "En la sala escribes a todos y, si te sientas, hablas. Por unas pocas akçe montas una mesa privada y, si quieres, corres la cortina para ocultarla. En la mesa se charla; quien quiera abre los Dados al cuenco o el Molino, sin apuestas.",
          "No salão escreves a todos e, se te sentares, falas. Por poucas akçe montas uma mesa privada e, se quiseres, fechas a cortina para a esconder. À mesa conversa-se; quem quiser abre Dados na tigela ou Moinho, sem apostas.",
          "في القاعة الكتابة للجميع، ومن يجلس يتكلم بصوته. وبأقجات قليلة تُجهَّز مائدة خاصة، ويمكن إسدال الستارة لتصير غرفة مستورة. المائدة للحديث، ولمن شاء نرد الصحن أو القرق بلا رهان.",
          "В зале можно писать всем, а сев на место — говорить. За несколько акче можно накрыть свой стол и задёрнуть занавес, чтобы его скрыть. За столом беседуют; желающие открывают Кости в чаше или Мельницу, без ставок.",
        ],
      },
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
    title: ["Ayarlar & Gizlilik", "Settings & Privacy", "Ajustes y privacidad", "Definições e privacidade", "الإعدادات والخصوصية", "Настройки и приватность"],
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
      {
        q: ["Oyun veri topluyor mu?", "Does the game collect data?", "¿El juego recopila datos?", "O jogo recolhe dados?", "هل تجمع اللعبة بيانات؟", "Собирает ли игра данные?"],
        a: [
          "Çevrimdışı oyun veri toplamaz; kayıt telefonunda durur, açıksa telefonunun yedeğine de girebilir. Çevrimiçi dünyanın işlediği veriler Ayarlar'daki Gizlilik Politikası'nda yazar.",
          "Offline play collects nothing; saves stay on your phone and may enter its backup if that is on. What the online world processes is in the Privacy Policy in Settings.",
          "El juego sin conexión no recopila nada; la partida queda en tu teléfono y puede entrar en su copia de seguridad. Lo que trata el mundo en línea está en la Política de privacidad, en Ajustes.",
          "O jogo offline não recolhe nada; a partida fica no telefone e pode entrar na cópia de segurança. O que o mundo online trata está na Política de Privacidade, nas Definições.",
          "اللعب دون اتصال لا يجمع شيئًا؛ يبقى الحفظ على الهاتف وقد يدخل في نسخته الاحتياطية إن كانت مفعّلة. وما يعالجه العالم الإلكتروني مذكور في سياسة الخصوصية ضمن الإعدادات.",
          "Игра без сети ничего не собирает: сохранение лежит на телефоне и может попасть в его резервную копию. Что обрабатывает онлайн-мир, сказано в Политике конфиденциальности в настройках.",
        ],
      },
    ],
  },
];

export function faqFor(lang: string): FaqSection[] {
  const i = Math.max(0, DILLER.indexOf(lang));
  return BOLUMLER.map((b) => ({ icon: b.icon, title: b.title[i], items: b.items.map((x) => ({ q: x.q[i], a: x.a[i] })) }));
}
