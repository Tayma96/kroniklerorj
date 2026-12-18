# Mağaza makbuz doğrulayıcısı — uygulama notu (güvenlik taraması Y2)

Bugün mağaza kapalıdır: `HesapDO` varsayılan olarak `yapilandirilmamisDogrulayici` kullanır, her satın alma
`magaza_yapilandirilmamis` (503) döner; `DEBDEBE_ACIK=1` ve `DEBDEBE_TEST_MAKBUZ=1` açık olsa bile hiçbir varlık
verilmez (`test/debdebe.test.ts` "Güvenlik Y2"). Gerçek doğrulayıcı `src/debdebe/makbuz.ts` `MakbuzDogrulayici`
arayüzünü uygular; yazılırken aşağıdaki sıra bozulmamalıdır.

## Google Play denetim listesi

1. **Doğrula:** Play Developer API (hizmet hesabı) `purchases.products.get(packageName, productId, purchaseToken)`.
   `packageName` uygulamanınki, `productId` beklenen ürünün `magazaUrunKimligi`, `purchaseState === 0` (ödendi).
   `acknowledgementState` ve `consumptionState` okunur; onaylanmış/tüketilmiş token yeniden varlık vermez.
2. **Defter anahtarı `orderId`:** `islemKimligi` = `orderId` (`GPA.xxxx-…`), `purchaseToken` DEĞİL. Aynı token tekrarı ve
   aynı siparişin başka hesapta kullanımı YonetimDO defterinde (`yonetim/y3.ts`, `debdebeKayit`) bir kez geçer.
   `orderId` yoksa (bazı test satın almaları) makbuz reddedilir.
3. **Hesap bağı:** istemci satın almayı `obfuscatedExternalAccountId` = hesap kimliğinin karması ile başlatır; sunucu
   API yanıtındaki değeri bu hesabın karmasıyla karşılaştırır. Uymazsa `makbuz_gecersiz` (başka hesabın makbuzu).
4. **Onay:** varlık verildikten SONRA tüketilebilir ürün `consume`, kalıcı ürün `acknowledge` (`onayla`). 3 gün içinde
   onaylanmayan satın alma Google tarafından iade edilir; onay başarısızsa yeniden denenir, varlık geri alınmaz.
5. **İade / geri alma:** Real-time Developer Notifications (Pub/Sub, `ONE_TIME_PRODUCT_CANCELED`/voided) ve günlük
   Voided Purchases API taraması `orderId` ile `debdebeIade` yoluna gider (yönetici iadesiyle aynı). Uç, Pub/Sub
   imzasını (OIDC belirteci, `aud`) doğrulamadan iletiyi işlemez.
6. **Test makbuzu:** `DEBDEBE_TEST_MAKBUZ` üretimde tanımlanmaz; lisans testçisi satın alması (`purchaseType === 0`)
   yalnız test Worker'ında kabul edilir (`makbuzDenetle` `testKabul`).

## App Store (sonra)

StoreKit 2 JWS: x5c zinciri Apple köküne kadar doğrulanır; `transactionId` defter anahtarı, `appAccountToken` hesap
bağı, `revocationDate`/Server Notifications V2 `REFUND` iade yolu.

## Açmadan önce

Doğrulayıcı birim testleri (sahte API yanıtlarıyla: başka paket, başka ürün, `purchaseState≠0`, token tekrarı, başka
hesap karması, iade bildirimi) yazılmadan `DEBDEBE_ACIK=1` yapılmaz.
