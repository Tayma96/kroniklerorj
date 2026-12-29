# Yaşayan karar sahneleri: kaynak
Görüntü üretim modeli kullanılmadı; hepsi yerelde Blender 4.2 (Cycles) ile işlendi ya da oyunun kendi resimlerinden türetildi. Doku ve ışık: Poly Haven (CC0).
- `kapi-duvar.webp`, `kapi-kanat.webp`: `scripts/gorsel/sahne3d/kapi.py -- <PolyHaven> <kök> 90 72` (medieval_wood, taş duvar).
- `kese-zemin.webp`: `scripts/gorsel/sahne3d/kese.py` (90, 56 örnek) BOS=2; `arka/camur_kese.webp` ile aynı sahne (brown_mud).
- `el-cocuk.webp`, `el-yetiskin.webp`, `el-yasli.webp`, `el-karsi.webp` (+ `lib/canli/yasayan/el-yer.json`): `mobile/scripts/gorsel/el-insan.py` (üç yaştan beden) ve `el-kese.py` 900 px, 40 örnek; deri ve dokuma `el_deri.py`. Beden ve ten resmi MPFB/MakeHuman (CC0: middleage_caucasian_male, old_caucasian_male, young_caucasian_male2), kese derisi fabric_leather_02. Yerdeki kese de `el-karsi.webp` içindedir.
- `kapi-dis.webp`: `arka/mahalle_sokak.webp` kırpılıp bulandırıldı.
- `kisi-maske.webp` (+ `yuz-nokta.json`): `assets/npc` portrelerinden `mobile/scripts/gorsel/kisi-maske.py`; IS-Net general-use (Apache 2.0) ve MediaPipe Face Landmarker (Apache 2.0). Portreler değişirse yeniden çalıştırılır.
Paketleme: `mobile/scripts/gorsel/yasayan-paket.py`.
