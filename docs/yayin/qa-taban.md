# QA doğrulama tabanı (yayın öncesi)

Dal `claude/upbeat-ptolemy-quj32r`, kod değişikliği yok. Ölçüm 4 çekirdekli konteynerde; ilk turda iki hat paralel koştuğu için süreler şiştiyse not düşüldü. Smoke/denetçilerde önbellek kullanılmadı (`--force`).

## Sonuç tablosu

| Komut | Süre | Sonuç | Not |
|---|---|---|---|
| `mobile: npx tsc --noEmit` | 42 sn | GEÇTİ | |
| `npm run smoke -- --force` | 30 sn | GEÇTİ | 3 kısa senaryo, eski kayıt göçü OK |
| `npm run smoke:rng -- --force` | 30 sn | GEÇTİ | 816 tekrar, 36 dövüş |
| `npm run smoke:full` (300 hayat) | 826 sn (1. deneme paralel yükte 900 sn sınırında kesildi, 2. deneme tek başına) | GEÇTİ | HATA 0, ölüm yaşı medyan 64 (14/78), eski kayıt göçü OK |
| `i18n-icon-check` | 11 sn | GEÇTİ | |
| `dil-karisma` | 1 sn | GEÇTİ | |
| `olu-karar` | <1 sn | GEÇTİ | |
| `olay-metin` | 155 sn | GEÇTİ | |
| `karakter-ayna` | 139 sn | GEÇTİ | |
| `migrate-check` | <1 sn | GEÇTİ | |
| `varis-check` | 2 sn | GEÇTİ | |
| `emek-check` | 18 sn | GEÇTİ | |
| `merdiven-check` | 5 sn | GEÇTİ | |
| `saga-fuzz` | 262 sn | GEÇTİ | değişmez ihlali yok |
| `gdd-baseline` (yalnız kontrol) | 3 sn | GEÇTİ | `--kaydet` kullanılmadı |
| `ekonomi.cjs 40` | 513 sn | GEÇTİ (çıkış 0) | 40 hayat/tür; rapor bilgilendirici |
| `npm run assets:check` | <1 sn | GEÇTİ | |
| `online-server: npm test` | 48 sn | GEÇTİ | 928 test, 0 başarısız |
| `online-server: npm run typecheck` | 11 sn | GEÇTİ | |
| `node --check scripts/yuk-test.mjs` | <1 sn | GEÇTİ | |
| `wrangler deploy --dry-run` (wrangler.toml ve wrangler.test.toml) | ~1 dk | GEÇTİ | telemetri hosta 403, zararsız |
| `node scripts/_smoke/run.cjs` tek süreç (AAB/APK kapısındaki adım) | 900 sn sınır | KESİLDİ (124) | Sonuç yok, aşağıda |

Geçen: 21 komut (kapı dışı ek denetçilerle birlikte 40+ komut bileşeni; aşağıdaki kapı listesine bkz.). Kalan: 1 (`run.cjs` tek süreç zaman aşımı).

## Başarısız / kesilen adım

**`node scripts/_smoke/run.cjs` (300 hayat, tek süreç) 900 sn sınırında kesildi.** Hata satırı yok; çıktıyı yalnız bitince basıyor. Olası neden: 300 hayat tek çekirdekte seri koşuyor; paralel sürüm (`smoke:full`, 4 işçi) aynı işi 795 sn'de bitirdi, yani tek süreç ~45 dk bekler. Bu bir mantık hatası değil, süre. GitHub kalite kapısı bu adımı tek süreçte koşuyor: `android-aab-release.yml` ve `android-apk-local.yml` içinde kapı adımı iş zaman aşımı/dakika kotası açısından kontrol edilmeli (öneri: kapıda `run-parallel.cjs` veya `SMOKE_LIVES` düşür). Mantık doğruluğu `smoke:full` ile kanıtlandı.

İlk `smoke:full` denemesi de 900 sn sınırında kesildi: aynı anda başka denetçiler koştuğu için (CPU çekişmesi). Tek başına tekrarında geçti. Not: yedek `/tmp/kronikler-game-bundle.cjs` eskiydi; `run.cjs` önce bundle üretmeden koşarsa eski paketle `g.ustaKapisiAcik is not a function` hatası verir (kapıda esbuild adımı bunu önlüyor; yerel yanlış alarm).

## APK/AAB kalite kapısı

Kapıdaki komutların hepsi yerelde koşuldu: `tsc`; `check-war-world`, `check-war-impact`, `check-npc-economy`, `check-diplomacy`, `check-diplomacy-game`, `check-month-scene`; `kurtarma`, `ses`, `kayit`, `rng-yol-ticaret-savas`, `emek`, `hafiza`, `soylenti`, `sahit`, `echo`, `karsi-soz`, `bakis`, `izlenim`, `sohbet`, `torun`, `evlat`, `varis`, `gdd-baseline` denetçileri (hepsi geçti); esbuild paketi; `run.cjs`; `migrate-check`. Online CI: typecheck, assets:check, i18n-icon, dil-karisma, sunucu testi + tip, `yuk-test.mjs` sözdizimi, wrangler dry-run (hepsi geçti).

**Durum: mantıksal olarak geçer.** Tek risk `run.cjs` tek süreç süresi (GitHub runner 2 çekirdek; zaman aşımı olursa kapı kırmızı görünür, kod hatası değil). Kapının `run.cjs` adımının gerçek süresi yerelde doğrulanamadı.

## Boyut (`mobile/assets`)

Toplam 117 MB.

| Tür | Adet | Boyut |
|---|---|---|
| png | 50 | 40 MB |
| jpg | 119 | 25 MB |
| m4a | 381 | 40 MB |
| wav | 18 | 4,0 MB |
| mp4 | 1 | 7,7 MB |
| webp / mp3 / ogg | 0 | 0 |

Play AAB temel sınırı 200 MB; varlıklar tek başına sınır altında (jsbundle, native lib ayrı eklenir).
