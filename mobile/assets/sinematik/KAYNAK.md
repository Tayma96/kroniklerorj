# Açılış sinematiği — kaynak

## giris.mp4 (oyunda oynatılan, Aralık 2026 sürümü)

- 720×1280, 25 fps, 1409 kare = **56,36 sn**, H.264 High (yuv420p, BT.709), **ses izi yok**, faststart, ~1,25 Mbps, ~8,8 MB.
- 12 hareketli çekim. Bölüm sınırları `mobile/assets/ses/giris/zaman.json` ile aynıdır; ses ve altyazı değişmedi. 52,2 sn'den
  sonra üst bölüm kararır, başlık oraya biner; aydınlık kalan yer küldeki mühürdür (oyun simgesi ve açılış mührüyle aynı).
- Kurgu: `scripts/gorsel/sinematik-kurgu.sh` (çekimler kısa çözülmeyle bağlanır, atlılara sert kesme). `giris_kapak.jpg` ilk kare,
  `giris_sahneler/bolum1..5.jpg` aynı çekimlerden durağan kareler (sade mod ve video açılamazsa).
- Üretim: ElevenLabs hesabı üzerinden başlangıç kareleri **GPT Image** ailesi, hareket **Kling 2.5 Turbo** (5 sn, 1080×1920, 24 fps).
  Kullanım hakkı ücretli ElevenLabs planının ticari kullanım koşullarına bağlıdır; yayın öncesi plan koşulları denetlenmelidir.
  Ham çekimler depoda yok, ElevenLabs hesabındaki akıştadır.

| Çekim | Aralık (sn) | Sahne |
|---|---|---|
| 01_ordular | 0–5,3 | Kösedağ: atlı sancaktar, vadide iki ordu |
| 02_sancak | 5,3–10,5 | Yırtık sancak, çamurda kalkan ve mızraklar |
| 03_asker | 10,5–15,8 | Kılıcına dayanıp diz çöken asker |
| 04_atlilar | 15,8–20,1 | Kameraya gelen Moğol atlıları |
| 05_sehir | 20,1–24,4 | Yanan şehir, yola düşenler |
| 06_koy | 24,4–28,0 | Boşalmış köy |
| 07_vergi | 28,0–32,4 | Vergi buğdayı |
| 08_ana | 32,4–36,6 | Ocak başında ana ve çocuk |
| 09_kervan | 36,6–40,8 | Kervansaraya giden kervan |
| 10_cocuklar | 40,8–44,4 | Tepede iki çocuk |
| 11_yasli | 44,4–47,9 | Külü aralayan ihtiyar |
| 12_muhur | 47,9–56,4 | Küldeki mühür tutuşur |

## Eski durağan görseller (FLUX schnell)

Model: **FLUX.1 [schnell]** (Black Forest Labs, Apache 2.0), GGUF Q4_K_S nicemleme (city96), metin kodlayıcılar
CLIP-L ve T5-XXL Q4_K_M, VAE ae.safetensors. Çalıştırıcı: **stable-diffusion.cpp** (leejet, MIT), bu projede
GPU'suz yerel makinede. 4 adım, euler, cfg 1.0, 720×1280; uygulama için JPEG'e çevrildi. Çıktılar üzerinde kısıt yoktur.

Ortak üslup eki: `cinematic film still, photorealistic, 13th century Seljuk Anatolia, natural dramatic lighting, muted earthy palette, rich textures, shallow depth of field, 35mm anamorphic, highly detailed, no text, no watermark`

| Dosya | Tohum | İstem |
|---|---|---|
| kosedag.jpg | 11 | aftermath of the battle of Kose Dag at dusk, broken Seljuk banners and shattered round shields on a muddy hillside, smoke drifting over the valley, a lone wounded Seljuk soldier in lamellar armor kneeling beside a fallen horse, distant Mongol horsemen silhouetted on a ridge |
| yangin.jpg | 23 | night, a walled medieval Anatolian town burning on the horizon, orange flames and black smoke under a dark sky, refugees with bundles and an ox cart fleeing along a road in the foreground, embers in the air, Mongol horse archers silhouetted against the fire |
| yolcu.jpg | 37 | snowy winter night, a wounded traveler in a torn fur-lined cloak leaning against the wooden door of a mud-brick village house, his bloodied hand clutching an ash-grey stone seal, warm lantern light spilling from the half-open door onto the snow, falling snow |
| muhur.jpg | 41 | close-up, an old village elder with a long white beard wearing a white wrapped turban and a dark wool robe, sitting by a hearth fire at night, holding an ash-grey carved stone seal with an engraved ember motif in his weathered open palm, firelight on his face, solemn expression, dark mud-brick interior |
| cocukluk_e.jpg | 53 | a child of about ten in simple medieval Anatolian clothes standing on a grassy hill at golden hour, seen from behind, looking toward a vast valley with a distant caravan and mountains on the horizon, wind in the grass |
| cocukluk_k.jpg | 59 | (kız çocuk sürümü) a girl of about ten in a simple medieval Anatolian dress with a light headscarf, standing on a grassy hill at golden hour, seen from behind |

Bu kareler yeni giris.mp4'te kullanılmaz.
