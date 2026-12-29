// Kronikler Online'ın kökü: ilk açılışta dil seçimi, sonra çevrimiçi giriş ekranı (app/online/index.tsx).
import { useEffect } from "react";
import { View } from "react-native";
import { Redirect } from "expo-router";
import { acilisHazir, useAcildi } from "./acilis";
import { DilSecimi } from "./dil-secimi";
import { useI18n } from "./i18n";
import { C } from "./theme";

export default function Giris() {
  const { langChosen } = useI18n();
  const yuklendi = langChosen !== null, acildi = useAcildi();
  useEffect(() => { if (yuklendi) acilisHazir(); }, [yuklendi]);
  if (!yuklendi || !acildi) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return langChosen ? <Redirect href="/online" /> : <DilSecimi />;
}
