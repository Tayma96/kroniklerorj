// Çevrimiçi Faz 1 akışı: giriş → profil → yerleşim (ya da davet) → varış. Ortak durum sağlayıcısı burada;
// sunucu adresi olmayan derlemede sağlayıcı kurulmaz, ekranlar "Dünyaya ulaşılamıyor" gösterir.
import { Stack } from "expo-router";
import { OnlineDurumSaglayici } from "../../lib/online/durum";
import { onlineEkranAcik } from "../../lib/online/kapi";
import { C } from "../../lib/theme";
import { GuncellemeKapisi, OnayYenile } from "../../lib/online/play-ui";

/** Alt menünün beş sekmesi: sekme değişimi anında olur (kayma animasyonu yok). */
const SEKME_EKRANLARI = ["yasam", "sokak", "isim", "cevrem", "karakter"] as const;

export default function OnlineDuzen() {
  const yigin = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: "slide_from_right" }}>
    {SEKME_EKRANLARI.map((ad) => <Stack.Screen key={ad} name={ad} options={{ animation: "none" }} />)}
  </Stack>;
  // Play uyumu: sunucu sürümü reddederse tam ekran güncelleme; koşullar değiştiyse yeniden onay.
  return onlineEkranAcik() ? <OnlineDurumSaglayici>{yigin}<OnayYenile /><GuncellemeKapisi /></OnlineDurumSaglayici> : yigin;
}
