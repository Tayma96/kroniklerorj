// Oyuncuya hiç gösterilmeyen ya da istemcide ekranı olmayan sunucu hata kodları (neden zorunlu).
const e = (neden, ...l) => Object.fromEntries(l.map((k) => [k, neden]));
module.exports = {
  ...e("yönetim paneli", "telafi_gunluk_siniri", "parametre_capraz", "parametre_gecersiz", "gun_gecersiz", "yaptirim_gecersiz", "yaptirim_yok",
    "sikayet_yok", "geri_yok", "kurucu_degismez", "duyuru_gecersiz", "etkinlik_gecersiz", "etkinlik_siniri", "etkinlik_suruyor", "hesap_yok"),
  ...e("mağaza ekranı henüz yok", "urun_satilmaz", "zaten_sahip", "magaza_gecersiz", "magaza_yapilandirilmamis", "makbuz_gecersiz", "makbuz_kullanilmis", "makbuz_iade", "odeme_beklemede"),
  ...e("e-posta girişi taslak dalda", "eposta_dogrulanmamis", "eposta_gecersiz"),
  ...e("girişsiz web formu", "silme_istegi_gecersiz"),
  ...e("iç kod: sayfalama imleci", "imlec_gecersiz"),
};
