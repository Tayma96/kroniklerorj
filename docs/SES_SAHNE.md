# Ses ve sahne dalgası — 12 Ekim 2026

## Yapılan

63 yerel kayıt tek katalogda: 21 ezgi, 15 ortam, 27 efekt. Müzik yaş evresi, ekran, mevsim ve gerçek büyük anlarla değişir. Çarşı, atölye, mektep, divan, yol ve miras ekranları ayrı bağlam taşır. Değirmen ortamı yalnız gerçekten değirmen varsa kullanılır. Atölyede örs/dokuma mesleğe bağlıdır. Metinlerden veya çevrilmiş cümlelerden tema tahmini yapılmaz; mevcut olay kimlikleri kullanılır.

Mevcut efekt çağrıları ve müzik/efekt ayar anahtarları korunur. Ortam ayrı, kalıcı ayardır; ilk varsayılan önceki müzik tercihi ve sade moda saygı gösterir. Düşük kaynak varsayılanında müzik/ortam kapalıdır, kullanıcı açabilir. Gecikmiş ayar okuması yeni dokunuşu ezmez; yazımlar sıraya alınır. Mikrofon ve arka plan oynatma eklenti ayarları kapalıdır.

Sahne açılınca kendi ses katmanı üstte yer alır; kapanınca alttaki güncel bağlama döner. Gizli modal ses katmanı açmaz. Ölüm, doğum, düğün, zafer gibi mevcut çağrılar sınırlı süreli ezgi taşır. Yeni kronik olayları uzunluktan değil `q/hseq` sırasından izlenir; ilk açılışta eski olaylar yeniden çalınmaz. Ayarlar ekranında kayıt geri yüklemesi eski hayatın seslerini tetiklemez.

15 kurtarılmış arka plan tabloya bağlandı. Anlamsal eşleşmesi olmayan kararda koyu nötr zemin korunur; her olaya yoksul ev, cenaze veya savaş resmi zorlanmaz. Seçim ve ustalık kartları perspektifini korur; arka planda kısa kamera yakınlaşması, metnin altında koyu geçiş, küçük ekranda kaydırma var. Sade mod yüklenirken/değişirken kartlar güncellenir; sürekli hareket ve dönüşler kapanır, kapanan kartın animasyonları temizlenir. Oyuncu/NPC portreleri ve yaş sınırları değişmedi.

## Önce / sonra

| Ölçüt | Önce | Sonra |
|---|---|---|
| Efekt kanalı izole, ilk dokunuşta açılan oynatıcı | 17 | 1 |
| Arka plan müziği | Tek ana tema | Yaş / ekran / mevsim / sahne bağlamı |
| Ortam denetimi | Yok | Müzikten bağımsız, 6 dilde ayar |
| Açık kaynak tavanı | Efektler bırakılmadan saklanıyor | Normal 2 döngü, geçişte en çok 4; en çok 4 efekt |
| Arka plan / kapatma | Kalıcı dinleyici; yalnız müziği durduruyor | Dinleyici, efekt, döngü ve zamanlayıcı temizleniyor |
| Karar sahnesi | Koyu zemin | Eşleşen özgün resim + okunur kart; kısa ekranda kaydırma |

Oynatıcı sayısı kontrollü testte ve eski `ensure` çağrı yapısından ölçülür; gerçek cihaz RAM/pil kazancı diye sunulmaz. Geçişte toplam tepe sınırı 4 döngü + 4 efekttir.

## Etkilenen dosyalar

- `mobile/lib/sound.ts`, `ses-mikser.ts`, `ses-katalog.ts`, `ses-plan.ts`, `ses-yonetmen.tsx`: ayar, katman, sınırlı oynatıcı ve bağlam.
- `mobile/lib/kart3d.tsx`, `sahne-tema.ts`, `perf.ts`: arka plan, sade mod, küçük ekran, animasyon temizleme.
- `mobile/app/_layout.tsx`, `app/oyun/ayarlar.tsx`, `lib/i18n-sahne.ts`, `lib/i18n.tsx`, `app.json`: yaşam döngüsü ve altı dilde ayar; gerekli yerel gradyan bağımlılığı SDK 56 ile eşleşir.
- `ses-check.cjs`, `kurtarma-check.cjs`, `gdd-baseline.cjs` ve APK/AAB kalite kapıları: yaşam döngüsü ve oyun davranışı bekçileri.

Oyun motoru, oyun kayıt şeması ve MP mesaj protokolü değişmedi; API uç nokta eklenmedi. Yeni yerel bağımlılık için sonraki APK tam derleme ister; mevcut telefona kod güncellemesi yapıldı diye sunulmaz.

## Test sonuçları ve sınırlar

- tsc; i18n/ikon; dil karışması; varlık kurtarma denetimi: temiz.
- 200 hızlı ses geçişi: sınırlar korunuyor. Geç seek, susturma, arka plan, hatalı oynatıcı, hatalı ses modu, geç ayar yükü, sade mod varsayılanı, katman önceliği ve yeniden açılma: temiz; kalan dinleyici/zamanlayıcı yok.
- 10 oyun akışının hashleri ve üç sentetik 30 aylık tekrar, önceki davranış tabanıyla aynı. Motor dokunulmadığı için 300 hayat tekrar koşulmadı; önceki varlık dalgasındaki 300 hayat HATA 0, bu denetimde 30 hayat eşikleri temiz.
- Android/Hermes paketleme başarılı: 215 varlık, yaklaşık 12 MB JS/Hermes paketi. Bu bir APK kurulum testi değildir.
- 390×844 tarayıcı, 4× CPU: TR/AR ayar görüntüleri; iş → karar → sonuç → günlük → ay ilerletme. Kart ve seçenekler sığıyor. Görsel denetim sırasında Skia'nın tarayıcı WASM altyapısı yalnız yerel test sunucusunda başlatıldı; bu destek dosyaları üretim kaynağına eklenmedi.
- Tarayıcıda sesin çok hızlı açılıp kapatılmasında `expo-audio` web uygulamasının iptal edilen `play()` sözünü yakalamadığı görüldü. Son görsel akış sessiz çalıştırıldı ve hata vermedi. Tarayıcı ses desteği sorunsuz diye raporlanmaz. Android/iOS'da fiziksel dinleme, Bluetooth/kesinti ve 30 dakikalık bellek/pil ölçümü yapılmadı.
- Belge tüm oyunun bittiğini veya bütün PDF kabul maddelerinin sağlandığını iddia etmez. Gerçek oyuncu altın kayıtları ve kayıtlı üretim RNG hâlâ açık işlerdir.

## Sıradaki

Ortak sonuç nedenlerinin kısa dökümü ve kayıtlı RNG için ayrı motor dalgası; karakterizasyon, göç, vâris ve oynanış kapılarıyla. Tarayıcı ses iptalinin desteklenen bir web oynatıcı üzerinden çözülmesi ayrı uyumluluk işi. Çocuk NPC'lerin kimliğe özgü yaş serileri için arşivde olmayan görseller ayrıca üretilebilir; mevcut portreler sessizce değiştirilmeyecek.

Uygulama, gradyan ve ses yaşam döngüsü için sürüme uygun resmi [Expo Audio](https://docs.expo.dev/versions/v56.0.0/sdk/audio/) ve [LinearGradient](https://docs.expo.dev/versions/v56.0.0/sdk/linear-gradient/) belgeleri kontrol edildi.

## Aralık 2026 ses dalgası (kısa, yumuşak, küçük)

- **Ay kartları (F3–F6):** `SesYonetmen` `monthScene`i okur; tek durum değişiminde tek efekt: büyük an (`ses-plan.ts` `AN_EFEKT`: şehit, gazi, icazet, peştamal/sınav geçti, vakfetme, unvan, divan hükmü, usta kapısı seçimi, husumette barış, sınav/işletme zarı başarı/başarısızlık, mevsim kararı, tehlike "ah") > kart seçiminin gerçekleşen etkisi (`basari`/`basarisiz`, usta kapısında `muhur`) > kart açılışı (tehlike kartı `tehlike`, usta kapısı `kapi`, danışan sesler `fisilti`). Motor ve kart ekranları değişmedi.
- **Çevrimiçi:** eskiden her ekranda ana tema + ocak çalıyordu; `cevrimiciSes` mekâna göre seçer (han: şenlik + yeni `han` ortamı; pazar/çarşı; meslek/işletme/lonca: ustalık + örs; kervan/göç; kronik/hanedan: miras; siyaset: divan; mahalle/yaşam: gündelik). Masa oyunları `lib/ses-masa.ts` (hamlede zar/taş, kazanana yumuşak başarı), pazar alımında akçe, atölye üretiminde `zanaat`.
- **Ölçüt:** efektler 0,15–1,2 sn (büyük törensel anlar en çok 1,8 sn), 7 kHz üstü kırpık, tepe ≤ -6 dBFS; zar/taş müziği kısmaz ve 2 varyantla döner. Efekt varsayılanı kapalı, sade mod ve düşük kaynak kuralları aynı.
- **Boyut:** ses klasörü 41,3 → 29,7 MB (müzik/ortam/giriş 96k stereo, konuşma 64k mono). Ayrıntı ve lisans `mobile/assets/ses/LISANS.md`, üretim kaydı `uretim.json`.
- **Açık:** cihazda dinlenmedi; Berkay'ın kulağıyla onay gerekir (özellikle `fisilti`, `tehlike`, `han` ortamı, yeniden kodlanan müzik döngü dikişleri).

## Suç bölümü sesleri (23 Aralık 2026)

| An | İşlev | Efekt | Süre | LUFS / tepe |
|---|---|---|---|---|
| İşe başlama | `playSneak` | `gizli_adim` (2 varyant) | 0,73 / 0,71 sn | -29,6 / -10,1 · -28,5 / -10,7 |
| İş başarıldı | `playLock` | `kilit` | 0,49 sn | -31,1 / -7,6 |
| Fark edildin | `playStaff` | `asa` | 0,69 sn | -33,3 / -7,7 |
| Zindana giriş | `playDungeon` | `zindan_kapi` | 0,79 sn | -30,4 / -7,0 |
| Yetenek açıldı | `playSkill` | `zil` (mevcut) | 0,76 sn | -23,0 / -8,8 |

- Tek durum değişiminde tek ses: yakalanıp zindana düşünce yalnız `playDungeon`, zindansız fark edilmede yalnız `playStaff`. Akçe sesi `playLock` ile üst üste çalınmaz.
- Mevcut `kapi` zindanda kullanılmadı: iki vuruşlu, gıcırtılı köy evi kapısı; usta kapısının anlamını taşıyor.
- Mevcut efektlerin ortancası 0,80 sn, -24,2 LUFS, -6,1 dBTP; yeni dosyaların hepsi bunun altında.
- **Açık:** kulakla dinlenmedi; seçim dalga biçimi, tayf, yükseklik ve kuyruk ölçümüyle yapıldı.

## İnsan sesi (28 Aralık 2026)

- **Tek kapı:** `lib/ses-insan.ts` `insanSesi(an, kisi)`. Sözsüz nefes, nida, iç çekme, gülüş; altı dilde aynı dosya. Kişinin yaşına ve cinsiyetine uyan kayıt yoksa susar. Ayda en çok iki kişi sesi, aynı kişi 20 sn'de bir, söz sürerken nida yok, kişiye özgü sabit perde (`kisiPerdesi`).
- **Kancalar:** `lib/ses-insan-kanca.tsx` (karar kartı, kişi sayfası), `olumSesi`/`tacSesi`/`dovusSesi`; han selamı ve salgın, kıtlık sesi `SesYonetmen`'de.
- **Mikser:** müzik 150 sn çalar, 50 sn çekilir (ortam açıksa); `ortamiSus(ms)` büyük an öncesi sessizlik; dolu mikserde anlatıcı ve kişi sözü kesilmez.
- **Dosya hattı:** ham → `scripts/ses/insan_isle.py` → `assets/ses/insan/` → `scripts/ses/insan_katalog.py`; denetim `scripts/ses/insan_check.cjs`. İnsan sesi en çok 60 dosya, klasör 1,5 MB.
- **Aynı klasörde:** temas efektleri (`kilic_vur`, `savur`, `et_darbe`, `kalkan_vur`; `playClash/playThud/playShield/playWhoosh` çeşitlerini döndürür) ve hanenin ezgisi (`haneEzgisi(tohum, nesil)`; soy sayfalarında bir kez).
- **Yeni ortamlar** (`SAHNE_ORTAM`): `cenk_alani` (/meydan), `yagmur` (güzün soy sayfaları), `han_duvar` (`useOzelMasaSesi`). Döngü aracı `scripts/ses/ortam_dongu.py`.
- **Telefon ölçüsü:** 400 Hz altı atılınca kalan yükseklik ölçülür. `bozkir`, `kis_ruzgar`, `bahar_kus`, `suru`, `dokuma`, `yaz_gece` ikinci siparişle yenilendi (hepsi yaklaşık -28 LUFS); ortam düzeyi 0,12 → 0,20, söz ve büyük efekt sürerken 0,055.
- **Mühür ve ata:** `muhur` üç ağırlıkta döner (`VARYANT`). `yanki.ata.*` olayında atanın son nefesi uzaktan iki kez döner (`ataYankisi`).
- **Açık:** kulakla dinlenmedi; dövüş, tören, han ve karar kartı çağrıları ana oturumda bağlanacak.
