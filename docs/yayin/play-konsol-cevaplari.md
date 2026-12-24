# Play Console form cevapları (23 Aralık 2026)

Uygulama: `com.kronikler.app`, oyun, ücretsiz. Kaynaklar: `docs/yayin/play-hazirlik.md` §1.8-1.12, `mobile/store/GIZLILIK.md`, `docs/yayin/denetim-online.md`. `<worker>` = herkese açık Worker alanı adı (Berkay verir). Mağaza metinleri: çevrimdışı ilk yükleme için `mobile/store/listing/cevrimdisi/`, çevrimiçi sürüm için `mobile/store/listing/` (ikisi de 6 dil).

## 0. Hangi sürüm için doldurulur
Aşağıdaki bölümler çevrimiçi açık sürüm (Yol B) içindir. **Yalnız çevrimdışı AAB yüklenecekse (Yol A) farklar:**
- Veri Güvenliği: "Veri toplanmıyor, paylaşılmıyor" (çevrimiçi kapalıyken istemci hiçbir istek atmaz; Android'in oyuncunun kendi Google yedeğine aldığı kayıt bize ulaşmaz, beyan gerektirmez).
- IARC: kullanıcı etkileşimi, kullanıcı içeriği ve kişisel bilgi paylaşımı **Hayır**. Uygulama erişimi: "Tüm işlevler kısıtlama olmadan kullanılabilir". Hesap silme adresi istenmez (hesap yok).
- Mağaza metni: `mobile/store/listing/cevrimdisi/`. Mikrofon izni bu derlemede yoktur.
Çevrimiçi açılınca Veri Güvenliği, IARC, uygulama erişimi ve mağaza metni birlikte güncellenir.

## 1. Veri Güvenliği
Genel: Veri topluyor musunuz: **Evet**. Veriyi üçüncü taraflarla paylaşıyor musunuz: **Hayır** (Cloudflare barındırma/ses aktarımı ve Google girişi hizmet sağlayıcı sayılır, "paylaşım" değil). Aktarımda şifreleme: **Evet** (HTTPS/WSS, ses SRTP). Silme isteği yolu: **Evet** (uygulama içi "Hesabı sil" + `<worker>/hesap-sil`). Çevrimdışı mod veri toplamaz; sunucuya hiçbir şey göndermez.

| Veri türü (Play kategorisi) | Toplanıyor | Paylaşılıyor | Zorunlu/isteğe bağlı | Amaç | Gerekçe |
|---|---|---|---|---|---|
| Kullanıcı kimlikleri (Google hesap kimliği "sub", oyuncu numarası) | Evet | Hayır | Zorunlu (yalnız çevrimiçi) | Uygulama işlevi, hesap yönetimi, dolandırıcılık önleme | Giriş ve hesaba bağlı ilerleme |
| Ad (oyun içi takma ad) | Evet | Hayır | Zorunlu (çevrimiçi) | Uygulama işlevi | Öteki oyunculara görünür |
| E-posta adresi | **Hayır** (oyuncular için) | - | - | - | Yalnız yönetici girişinde doğrulama için kullanılır, oyuncu hesaplarında saklanmaz. Politikada anılır |
| Diğer uygulama içi mesajlar (han sohbeti, ilan, şikâyet) | Evet | Hayır | İsteğe bağlı | Uygulama işlevi, güvenlik | Sohbet saklanmaz; ilan 7 gün saklanır; şikâyete son en çok 5 ileti kanıt eklenir |
| Ses veya ses kayıtları | Evet (geçici işleme) | Hayır | İsteğe bağlı | Uygulama işlevi | Han masasında canlı aktarılır, kaydedilmez/saklanmaz. Formda "geçici işlenir" işaretlenir. Mikrofon izni yalnız sesli sohbet açılınca istenir |
| Uygulama etkinliği (oyun durumu: karakter, mülk, akçe, siyaset) | Evet | Hayır | Zorunlu (çevrimiçi) | Uygulama işlevi | Sunucu yetkili oyun |
| Cihaz veya diğer kimlikler (IP) | Evet (kısa süreli) | Hayır | Zorunlu | Güvenlik, dolandırıcılık önleme, hız sınırı | Ham IP saklanmaz; tuzlanmış, geri çevrilemez kısa özet (son 3) tutulur |
| Cihaz veya diğer kimlikler (kurulum kimliği) | Evet | Hayır | Zorunlu (çevrimiçi) | Güvenlik, dolandırıcılık önleme | İlk çevrimiçi girişte uygulamanın ürettiği rastgele kimlik; donanımdan ya da reklam kimliğinden türetilmez. Ham hâli saklanmaz, tuzlanmış kısa özeti IP özetiyle birlikte tutulur |
| Satın alma geçmişi | Şimdilik hayır | - | - | - | Debdebe mağazası kapalı; açılınca eklenir ve form güncellenir |
| Konum, rehber, kamera, fotoğraf, finansal bilgi, sağlık, analitik, reklam kimliği | **Hayır** | - | - | - | Toplanmaz |

Silme: uygulama içi Çevrimiçi → Karakter → "Hesabı sil"; web `<worker>/hesap-sil`. Yasal/güvenlik gerekçesiyle şikâyet ve yönetim kayıtları, hesap kimliği rastgele kimlikle değiştirilerek tutulur.

## 2. İçerik derecelendirme (IARC) anketi
Kategori: **Oyun**. Beklenen sonuç: PEGI 16 / ESRB Teen-Mature civarı.
- Şiddet: **Evet, düşük-orta**. Metin tabanlı savaş, düello ve ölüm anlatımı; kan/gore görseli yok, gerçekçi grafik şiddet yok.
- Cinsellik/çıplaklık: **Hayır** (yasak ilişki temaları yalnız metinde ima düzeyinde; açık içerik yok).
- Küfür: **Hayır** (oyun metni; kullanıcı sohbeti küfür süzgecinden geçer).
- Uyuşturucu/alkol/tütün: **Alkole değinme var (Evet, hafif)**. Şarap ve meyhane dönem anlatısında geçer; görsel ve özendirme yok. Uyuşturucu ve tütün: **Hayır**.
- Kumar: **Kumar benzeri (simüle)**. Oyun içi zar/kumar olayları ve han masa oyunları var; **gerçek para yok, gerçek ödül yok**, oyun parası paraya çevrilemez.
- Kullanıcı etkileşimi: **Evet** (sohbet, sesli sohbet, ilan panosu; şikâyet/engelleme/denetim araçları var).
- Kullanıcı üretimi içerik paylaşımı: **Evet** (metin ve ses, oyuncular arası).
- Konum paylaşımı: **Hayır**.
- Kişisel bilgi paylaşımı: **Hayır** (oyuncu adı ve numarası dışında).
- Dijital satın alma: **Şimdilik yok**. Debdebe (kozmetik/süre) mağazası kapalı. Açıldığında cevap "Evet" yapılır, anket yeniden gönderilir, Play Billing eklenir.
- Reklam: **Hayır**.

## 3. Hedef kitle ve içerik
- Önerilen yaş grupları: **13-15, 16-17, 18+** (koşullar ve gizlilik metni çevrimiçi modun 13 yaş ve üstü için olduğunu söyler). Daha sade seçenek: yalnız **18+**. Karar Berkay'ın.
- Çocuklara yönelik mi: **Hayır**. Families politikası dışında kalınır; 13 yaş altı seçilmez.
- Gerekçe: ağır temalar (savaş, ölüm, kumar benzetimi), yabancılarla metin/ses etkileşimi, çocuk çekici arayüz yok. Uygulama yaş ya da doğum yılı **sormaz**; sesli sohbet bütün çevrimiçi oyunculara açıktır (şikâyet, engelleme ve ses kesme araçları vardır). Formlarda yaş doğrulaması ya da yaşa bağlı ses kısıtı varmış gibi yazılmaz.
- Mağaza görsel ve metinlerinde çocuk figürü/çizgi film üslubu kullanılmaz.

## 4. Diğer beyanlar
- **Reklam**: uygulama reklam içermiyor (**Hayır**). Reklam SDK'sı, reklam kimliği yok.
- **Uygulama erişimi**: çevrimiçi kısım girişle kısıtlı. İncelemeciler için "Tüm işlevler giriş olmadan kullanılamıyor" seçilir ve talimat girilir: "Tek oyunculu mod girişsiz açılır. Çevrimiçi mod için test girişi/davet kodu: **<<BERKAY test hesabını/davet kodunu verecek>>**; uygulamada Çevrimiçi → Test girişi." Sır bu belgeye yazılmaz, yalnız konsola girilir.
- **Hesap silme URL'si**: `<worker>/hesap-sil`
- **Gizlilik politikası URL'si**: `<worker>/gizlilik`
- **Haber uygulaması**: Hayır.
- **Hükümet uygulaması**: Hayır (devlet adına/ilişkili değil).
- **Finansal özellikler**: Hayır (gerçek para, kredi, kripto, bankacılık yok; oyun parası gerçek değil).
- **Sağlık uygulaması**: Hayır (sağlık özelliği/tıbbi iddia yok).
- **COVID-19, SMS/çağrı kaydı izinleri, VPN, erişilebilirlik API'si**: Hayır / kullanılmıyor.
- **Kısıtlı izinler**: yok. `RECORD_AUDIO` kısıtlı liste dışıdır; çalışma anında ve yalnız sesli sohbette istenir.

## 5. Berkay'a kalanlar
1. `<worker>` alan adını ve `/gizlilik`, `/hesap-sil` sayfalarının canlıya çıktığını doğrulamak.
2. Test hesabı/davet kodunu konsola girmek.
3. Hedef kitle kararı (13+ ya da yalnız 18+).
4. Debdebe açılınca: Veri Güvenliği (satın alma geçmişi), IARC (dijital satın alma), Play Billing.
5. Ekran görüntüleri (cihazdan).
