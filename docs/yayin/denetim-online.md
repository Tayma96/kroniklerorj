# Yayın denetimi: çevrimiçi mod (16 Aralık 2026)

Kapsam: `online-server/` (Worker + 8 DO), `mobile/lib/online/`, `mobile/app/online/`. Salt okuma; test koşturulmadı. `eposta-giris-taslak` dalı incelenemedi.

## Özet
- Sunucu yetkili, istekNo'lu, hız sınırlı, yaptırımlı; güvenlik çekirdeği sağlam. İstemcinin çağırıp sunucuda olmayan uç yok.
- Play için 4 engel: hesap/veri silme yok; üretimde gerçek giriş yolu yok; zorunlu güncelleme kapısı yok; UGC için kural/gizlilik onayı ve yaş kapısı yok.
- Play derlemesi çevrimiçiyi kapalı gönderirse (prod kanalı; `.github/workflows/android-apk-local.yml:101`) 1, 2, 4 "SONRA"ya iner; 3 ilk açılıştan önce şart.
- Kanca: `KANCA_BAGLARI`nda 242 açık bağ (+ `beceri.ts kancaMi` yapısal); boşta 104 (`BOSTA_TAVAN=104`).

## 1. DO ve uç haritası

```mermaid
graph LR
  subgraph Istemci[mobile/app/online]
    G[index/profil/davet] -->|/v1/giris, test-giris, profil, davet| W
    Y[yerlesim/yasam/sokak/kisi] -->|/v1/yerlesim, olaylar, eylem, kisi, tanidik| W
    M[meslek/beceri-agaci/isler] -->|/v1/meslek, beceri/*, temel-is, tarif, sat, siparis| W
    E[pazar/ismarlama/hizmet/defter/levha] -->|/v1/pazar/*, ismarlama/*, hizmet/*| W
    T[mulk/carsi/isletme/id] -->|/v1/mulk, dukkanlar, atolyeler, isletme/:id/*| W
    H[han/han/masa] -->|/v1/han/*, WS baglan, ses/*| W
    S[gelen/topluluk/oyuncu/kunye/lonca] -->|/v1/teklif, dostluk, engelle, sikayet, topluluk, zaviye, kunye| W
    D[hanedan/kronik/goc/kervan/siyaset/debdebe] -->|/v1/hanedan, devir, goc, kervan, siyaset, debdebe| W
  end
  W[Worker index.ts] --> HES[HesapDO]
  W -->|/v1/dunya önbellek 45sn| DUN[DunyaDO]
  W -->|/yonetim/*| YON[YonetimDO]
  W -->|WS yükseltme| MAS[MasaDO]
  HES --> DUN & YER[YerlesimDO] & YON & MAS & BOL[BolgeDO]
  YER --> ISL[IsletmeDO] & BOL & YON & YER
  ISL --> YER
  MAS --> YER & HES & YON
  BOL --> SUL[SultanlikDO] & YER & BOL
  YON --> DUN & YER & HES
```

Modül → DO: `yerlesim/*`, `han/*` (YerlesimDO, MasaDO), `mulk/*` (IsletmeDO + `mulk/yerlesim-mulk.ts`), `siyaset/*` (BolgeDO/SultanlikDO, `siyaset/hesap-kopru.ts`), `debdebe/*` (HesapDO), `etkinlik/*` (YonetimDO → YerlesimDO), `kunye/*` (HesapDO/DunyaDO), `yonetim/*` (YonetimDO), `icerik/*` saf veri.

Kanca kaydı `src/icerik/kanca-kayit.ts:74` (12 kanal), boşta liste `src/icerik/bosta-kancalar.ts:17-126`. Boşta 104: 76 `hak:` (makam: subaşı/kadı/defterdar/serdar/şeyh/elçi; meclis/oylama/dilekçe; kervan rota/haydut/yol akçesi; köprü/kitabe/hamam; kan davası/yemin; icazet), 4 `hizmet:` (elçilik ×3, diyet), 6 `kalite:` + 13 `tarif:` (yeni mal ister; istemci MAL_IDLERI kapalı küme), 2 `sinerji:`, 2 `verim:`, 2 `arac:`.

## 2. İstemci–sunucu uyumu
- İstemcide olup sunucuda olmayan uç: yok.
- Sunucuda olup istemcide kullanılmayan: `GET /v1/duyurular` (`index.ts:749` — panel duyurusu oyuncuya ulaşmıyor); `debdebe/levha`, `debdebe/satin-al`, `debdebe/kisi/:id` (mağaza kapalı); `istemci.ts:21` `giris(idToken)` hiçbir ekrandan çağrılmıyor.
- `test/istemci-uyum.test.ts` kapsamı: gerçek doğrulayıcılar gerçek DO'lara karşı 300+ çağrı (`:46`); hata kodlarının 6 dil metni (`:151`). Kaçırdıkları: WebSocket masa ve ses protokolü; sessizce yok sayılan gövde alanı; sahte istemcilerin gerçek yanıtla karşılaştırılması; eski APK + yeni sunucu (yeni mal/kod).

## 3. Güvenlik ve yetki
- Kimlik: Google doğrulama sunucuda hazır (`index.ts:391`, JWKS). Test girişi `TEST_GIRIS_ACIK="1"` + paylaşılan sır, sabit süreli karşılaştırma, cihaz 10/dk, IP 5/saat (`index.ts:351-389`); kova isolate içi (`:329`). Davet kodu 6 karakter.
- Oturum: HMAC, 30 gün (`oturum.ts:8`), sürümlü; istemci SecureStore, yoksa AsyncStorage'a düz (`lib/online/depo.ts:24-27,74`).
- Sunucu yetkili; istekNo izi 24 sa/1000; gövde 16 KB; 500 kayıtlarında kişisel veri yok (`index.ts:940`). Hız sınırı HesapDO'da (`hesap-do.ts:87-93,158`).
- Yönetim: ayrı belirteç, Google + `YONETICI_EPOSTALAR`, kurucu anahtarı; işlem kaydı silinmez.
- Sır adları: `OTURUM_ANAHTARI`, `TEST_GIRIS_KODU`, `YONETIM_KURUCU_ANAHTARI`, `YONETICI_EPOSTALAR`, `ZAR_SIRRI`, `REALTIME_APP_TOKEN`, `REALTIME_TURN_TOKEN`.
- UGC: maske filtresi 6 dilde kısa liste (`han/filtre.ts:1-6`); şikâyet 7 neden (`yonetim/sikayet.ts:7`), iki yönlü engelleme, uzaklaştırma/susturma.
- Ses: yalnız oturan ve susturulmamış yayın yapar, kaydedilmez, arka planda mikrofon kapanır, izin çalışma anında (`lib/online/ses.ts:87`).

## 4. Play zorunlulukları
- Hesap silme: yok (uygulama içi, web isteği, yönetici ucu) (`tipler.ts:606-632`). Veri dışa aktarma: yok.
- Yaş/çocuk: yaş beyanı yok; UGC metin + yabancılarla ses var; gizlilik politikası/kural onayı yok. Şikâyet nedenlerinde "çocuk güvenliği" yok.
- Kesinti: GET ve istekNo'lu POST 3 deneme (`istemci.ts:123-135`); masa soketi sınırlı yeniden bağlanır.
- Sürüm uyuşmazlığı: istemci sürüm başlığı, sunucu asgari sürümü, "güncelle" metni yok.

## 5. Yarım işler
- E-posta girişi `eposta-giris-taslak` (incelenmedi). Google girişi: sunucu hazır, düğme "Yakında" (`app/online/index.tsx:101`).
- Ozan sahnesi: sunucu + istemci var, cihazda görülmedi. Mağaza: sunucuda makbuz var, istemci ekranı yok.
- Realtime: `REALTIME_APP_ID` üretimde dolu (`wrangler.toml:88`); token ve uygulama Berkay'da.
- Eski belge: `ONLINE_DURUM.md:170` atölye ekranı var; `OTURUM_HAFIZASI.md` boşta 232 → 104.

## Bulgular

### ENGEL
1. **Hesap/veri silme yok** (`online-server/src/index.ts:566-838`, `src/tipler.ts:606`): `POST /v1/hesap/sil` (profil/karakter/küme izlerini sil ya da anonimleştir, DunyaDO kaydını düş, oturumları kapat), profilde onaylı "Hesabı sil", Play için web silme isteği sayfası (`GET /hesap-sil`).
2. **Üretimde giriş yolu yok** (`mobile/app/online/index.tsx:101`, `wrangler.toml:77,80`): Google Sign-In'i bağla ve `TEST_GIRIS_ACIK="0"`; ya da Play derlemesinde çevrimiçiyi kapalı tut.
3. **Zorunlu güncelleme kapısı yok** (`mobile/lib/online/istemci.ts:87-121`, `src/icerik/bosta-kancalar.ts:111`): istemci `x-istemci-surum` başlığı; sunucu `ISTEMCI_EN_AZ` altında 426 `guncelleme_gerekli`; istemcide tam ekran "Güncelle".
4. **UGC/yaş** (`docs/online/ONLINE_DURUM.md:231`, `app/online/profil.tsx`): profil oluştururken kural + gizlilik onayı ve yaş beyanı; yaş altına ses kapalı; şikâyete `cocukGuvenligi`.

### ÖNEMLİ
- `/v1/duyurular` istemcide bant olarak gösterilsin (`src/index.ts:749`).
- WebSocket/ses protokolü uyum testi; eski APK senaryosu testi ya da bilinmeyen malı atlayan doğrulayıcı.
- `lib/online/depo.ts:74`: üretimde AsyncStorage düşmesini kaldır.
- `src/index.ts:329`: test girişi kalacaksa kovayı DO'ya taşı.
- `GET /v1/hesap/veri` (KVKK/GDPR erişim).
- Filtre listesinin ad/işletme adını da kapsadığını doğrula; şikâyete son N masa iletisi kanıt olarak.
- `ZAR_SIRRI` iki Worker'da tanımlı olmalı. Yayın öncesi `DUNYA_SURUMU` artırılmalı (`wrangler.toml:92`).

### SONRA
- Debdebe mağazası istemcisi + Play Billing makbuz doğrulaması.
- 104 boşta kanca (makam, meclis, kervan riski sistemleri; tarif/mal ekleri sürüm kapısından sonra).
- Google yönetici girişi sonrası kurucu anahtarı yolunu kapat. Belgeleri güncelle.

## Berkay'ın yapması gerekenler
1. Google Cloud: Android OAuth istemcisi (Play uygulama imzalama SHA-1) + Web istemcisi; `GOOGLE_CLIENT_ID`, `YONETIM_GOOGLE_CLIENT_ID`.
2. Cloudflare sırları (üretim+test): `OTURUM_ANAHTARI`, `ZAR_SIRRI`, `REALTIME_APP_TOKEN` (+ isteğe bağlı TURN), `YONETICI_EPOSTALAR`. Yayında `TEST_GIRIS_ACIK="0"`; `ZAR_YEDEK_IZINLI`, `DEBDEBE_TEST_MAKBUZ` üretimde tanımsız.
3. Realtime uygulaması ve `REALTIME_APP_ID` eşleşmesi.
4. Yayın öncesi `DUNYA_SURUMU` artır ve dağıt.
5. Play Console: gizlilik politikası URL'si, hesap silme web URL'si, veri güvenliği formu, IARC anketi, hedef kitle yaşı.
6. Prod APK/AAB kanalına `EXPO_PUBLIC_ONLINE_SUNUCU_URL` ve kapı (çevrimiçi açık yayın kararıyla).
7. Mağaza açılacaksa Play Developer API servis hesabı ve ürün kimlikleri.
