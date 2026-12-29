# Mağaza — iki ayrı uygulama, iki ayrı sayfa

Aynı depodan iki oyun çıkar (`KRONIKLER_OYUN=tek|cevrimici`, bkz. `YAYIN.md`). Play'de iki ayrı uygulama kaydı açılır.
Tam açıklamaların tek kaynağı `store/listing/tek/` ve `store/listing/cevrimici/` (6 dil, karakter sayılı; `yayin-check` denetler).

| | Kronikler (tek oyunculu) | Kronikler Online |
|---|---|---|
| Paket adı | `com.kronikler.app` | `com.kronikler.online` |
| Fiyat | **Ücretli:** Türkiye 30 TL, öteki ülkeler 1 ABD doları karşılığı | **Ücretsiz** (oyun içi satış ileride; Debdebe şimdi kapalı) |
| Kategori / yaş | Rol Yapma · PEGI 16 / Teen civarı | Rol Yapma · PEGI 16 / Teen civarı, 13+ |
| İnternet, hesap | Gerekmez; internet izni bile yok | Gerekir (Google ile giriş) |
| İzinler | Titreşim, ses ayarı | + internet, ağ durumu, mikrofon (yalnız sesli sohbette), bildirim |
| Reklam | Yok | Yok |
| Simge | `store/icon-512.png` (köz) | `store/icon-online-512.png` (turkuaz) |
| Öne çıkan görsel | `store/feature-graphic.png` | Yok, hazırlanacak (1024×500) |

> **Uyarı:** Play'de ücretsiz yayımlanan bir uygulama sonradan ücretliye **çevrilemez**. Tek oyunculuyu ilk yayından önce
> ücretli işaretle; kapalı/açık test açmadan önce fiyatı gir. Ücretliyi sonradan ücretsiz yapmak olur ama geri dönüşü yoktur.
> Ücretli uygulama için Play'de ödeme profili (satıcı hesabı) gerekir.

Fiyat uygulamanın içinde ve mağaza açıklamalarında yazılmaz; Play kendisi gösterir.

## 1. Kronikler (tek oyunculu)

| Dil | Ad | Kısa açıklama | Tam açıklama |
|---|---|---|---|
| tr | Kronikler: Küllerin Mirası | Ortaçağ Anadolu'sunda bir hayat yaşa, hanedanını kuşaklar boyu büyüt. | [`tek/tr.md`](store/listing/tek/tr.md) |
| en | Kronikler: Legacy of Ashes | Live a medieval Anatolian life and grow your dynasty across generations. | [`tek/en.md`](store/listing/tek/en.md) |
| es | Kronikler: Legado de Cenizas | Vive una vida en la Anatolia medieval y haz crecer tu dinastía por generaciones. | [`tek/es.md`](store/listing/tek/es.md) |
| pt | Kronikler: Legado das Cinzas | Viva uma vida na Anatólia medieval e faça sua dinastia crescer por gerações. | [`tek/pt.md`](store/listing/tek/pt.md) |
| ar | كرونيكلر: ميراث الرماد | عِش حياة في الأناضول في العصور الوسطى ونمِّ سلالتك عبر الأجيال. | [`tek/ar.md`](store/listing/tek/ar.md) |
| ru | Kronikler: Наследие пепла | Проживи жизнь в средневековой Анатолии и взрасти династию на века. | [`tek/ru.md`](store/listing/tek/ru.md) |

Sürüm notu (ilk yayın) — TR: "İlk sürüm: 1247 Anadolu'sunda hayat, hanedan ve taht. İnternetsiz oynanır." · EN: "First release: life, dynasty and throne in 1247 Anatolia. Playable offline."

Ekran görüntüsü planı (telefonda TR + EN): ana sayfa · bir karar anı · karakter ekranı · divan arzuhali · kronik/nesil · savaş karşılaşması · hanedan · başarımlar · hayat şeridi karesi.

### Uzun tanıtım — TR (itch.io, basın, paylaşım)

**Kronikler: Küllerin Mirası** — 1247 Anadolu'sunda doğar, yaşar, ölür ve vârisinle devam edersin.

Bir çocukluk yaşa: mektepte ders, sokakta oyun, ömürlük bir can yoldaşı — ya da bir düşman. Bir meslek tut: demirci ol şaheser dök, tüccar ol kervan yürüt, şifacı ol salgında adını duyur. Bir ocak kur: mizacı olan bir eş, bağ kurdukça büyüyen evlatlar, sofrasında dinlediğin torunlar. Kapına yağmurlu bir gece sığınan yavru kediyi ocağına al, komşu çobanın avucuna tutuşturduğu köpekle patikada pusuyu boz — huyu, ömrü ve vedası kendine özgü iki yoldaş; ikisi de vârisin dizinde nöbeti sürdürür.

Sonra daha fazlasını iste: loncanda rütbe söktür, hanelerle ittifak kur, kan davanı büyüt ya da bitir — kana bulanan dava Kan Defteri'ne yazılır, üç kuşak sürer; hüküm gecesi kıyım mı olur, dünürlük mü, torunun karar verir. Tahta çık — divanında arzuhaller dinle, fermanınla iki köyü barıştır ya da hazineyi doldur. Beylikleri tek tâcın altında birleştir; adın "Cihangir" kalsın.

Ve bir yemin taşı: ölüm döşeğindeki bir ihtiyarın avucundan kül rengi bir mühür geçer eline — Kösedağ'da düşenlerin yemini. Üç perdelik Kül Yemini destanı bir ömre sığmayabilir; yarım kalan yemini vârisin tamamlar, ihanetin bedelini belki torunun öder.

Öldüğünde hikâye bitmez: yadigâr silahın, vakfın, ittifakların ve düşmanlıkların vârisine geçer. Her nesil, atalarının gölgesinde kendi kroniğini yazar.

- Tamamen çevrimdışı ve hesapsız; reklam ve uygulama içi satın alma yok
- 6 dil: Türkçe, English, Español, Português, العربية, Русский
- 100+ ikilem, 24 arzuhal, 30 hikâye yayı, 39 mikro an, 17 efsane karşılaşması, 100 başarım, 15 meslek (her biri 5 iş günlü), 5 lonca
- Kül Yemini: nesiller aşan üç perdelik ana destan — seçimlerin vârise geçer
- Nesilden nesile kalıcı dünya: NPC'ler yaşlanır, evlenir, ölür

## 2. Kronikler Online

| Dil | Ad | Kısa açıklama | Tam açıklama |
|---|---|---|---|
| tr | Kronikler Online | Ortaçağ Anadolu'sunda gerçek oyuncularla ortak bir dünyada yaşa. | [`cevrimici/tr.md`](store/listing/cevrimici/tr.md) |
| en | Kronikler Online | Live in a medieval Anatolian world shared with real players. | [`cevrimici/en.md`](store/listing/cevrimici/en.md) |
| es | Kronikler Online | Vive en una Anatolia medieval compartida con jugadores reales. | [`cevrimici/es.md`](store/listing/cevrimici/es.md) |
| pt | Kronikler Online | Viva numa Anatólia medieval partilhada com jogadores reais. | [`cevrimici/pt.md`](store/listing/cevrimici/pt.md) |
| ar | كرونيكلر أونلاين | حياة في أناضول العصور الوسطى داخل عالم مشترك مع لاعبين حقيقيين. | [`cevrimici/ar.md`](store/listing/cevrimici/ar.md) |
| ru | Kronikler Онлайн | Живи в средневековой Анатолии в одном мире с живыми игроками. | [`cevrimici/ru.md`](store/listing/cevrimici/ru.md) |

Sürüm notu (ilk yayın) — TR: "İlk sürüm: yedi beylik, gerçek oyuncular, tek dünya." · EN: "First release: seven beyliks, real players, one world."

Ekran görüntüsü planı (telefonda TR + EN): giriş · han masası · çarşı · yerleşim/sokak · lonca · siyaset ve seçim · oyuncu künyesi. Görüntülerde gerçek oyuncu adı görünmesin.

## Veri Güvenliği formu: iki uygulamada farklı

| Soru | Kronikler (tek oyunculu) | Kronikler Online |
|---|---|---|
| Veri toplanıyor mu | **Hayır.** Kodda ağ çağrısı yok, pakette internet izni yok | **Evet** |
| Hesap | Yok | Google hesap kimliği, oyun içi ad |
| Sohbet | Yok | Han sohbeti (saklanmaz), ilan (7 gün), şikâyet kanıtı |
| Ses | Yok | Han masasında canlı aktarılır, kaydedilmez ("geçici işlenir") |
| Cihaz/IP | Yok | Tuzlanmış kısa özet, güvenlik için |
| Hesap silme adresi | İstenmez | `<worker>/hesap-sil` |

Android'in oyuncunun kendi Google yedeğine aldığı kayıt bize ulaşmaz, beyan gerektirmez. Tam cevaplar: `docs/yayin/play-konsol-cevaplari.md`.

Çekim notu: koyu tema doğal; durum çubuğunu gizle; TR ve EN ayrı set.
