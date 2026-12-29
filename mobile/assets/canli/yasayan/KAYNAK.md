# Yaşayan karar sahneleri: kaynak
Görüntü üretim modeli kullanılmadı; hepsi yerelde Blender 4.2 (Cycles) ile işlendi ya da oyunun kendi resimlerinden türetildi. Doku ve ışık: Poly Haven (CC0).
- `kapi-duvar.webp`, `kapi-kanat.webp`: `scripts/gorsel/sahne3d/kapi.py -- <PolyHaven> <kök> 90 72` (medieval_wood, taş duvar).
- `kese-zemin.webp`, `kese.webp`: `scripts/gorsel/sahne3d/kese.py` (90, 56/40 örnek) BOS=2 zemin, BOS=3 yalnız kese; `arka/camur_kese.webp` ile aynı sahne (brown_mud, fabric_leather_02).
- `el.webp` (+ `lib/canli/yasayan/el-yer.json`): `mobile/scripts/gorsel/el-kese.py` 800 px, 48 örnek; insan gövdesi MPFB/MakeHuman (CC0).
- `kapi-dis.webp`: `arka/mahalle_sokak.webp` kırpılıp bulandırıldı.
- `kisi-maske.webp` (+ `yuz-nokta.json`): `assets/npc` portrelerinden `mobile/scripts/gorsel/kisi-maske.py`; IS-Net general-use (Apache 2.0) ve MediaPipe Face Landmarker (Apache 2.0). Portreler değişirse yeniden çalıştırılır.
Paketleme: `mobile/scripts/gorsel/yasayan-paket.py`.
