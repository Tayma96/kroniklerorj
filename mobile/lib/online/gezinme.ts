// Çevrimiçi geri yolu. Ekranlar tek yığında durur; sekme değişimi ve akış bitişleri (varış, göç, dönüş) yığını sıfırlar:
// geri tuşu profil kurmaya, eski yerleşime ya da art arda açılmış aynı sekmeye dönmez.
// Kök sekmede geri önce Yaşam'a, Yaşam'dan ana menüye gider. Denetim: scripts/_smoke/yayin-check.cjs.
import { useCallback } from "react";
import { BackHandler, Platform } from "react-native";
import { useFocusEffect, useNavigation } from "expo-router";

export type KokEkran = "yasam" | "sokak" | "isim" | "cevrem" | "karakter" | "varis";
type Durum = { routes: { name: string }[] };

export const kokEylemi = (ad: KokEkran, params?: Record<string, string>) => ({ type: "RESET" as const, payload: { index: 0, routes: [params ? { name: ad, params } : { name: ad }] } });
/** Yığında geri gidilecek ekran yok ve Yaşam'da değilsek geri tuşu Yaşam'ı açar. */
export const geriYasamaMi = (d: Durum | undefined) => !!d && d.routes.length === 1 && d.routes[0]!.name !== "yasam";

/** Yalnız çevrimiçi ekranların içinde kullanılır (kendi yığınını sıfırlar). */
export function useKokeGit(): (ad: KokEkran, params?: Record<string, string>) => void {
  const n = useNavigation();
  return useCallback((ad: KokEkran, params?: Record<string, string>) => { n.dispatch(kokEylemi(ad, params)); }, [n]);
}

export function useSekmeGerisi() {
  const n = useNavigation();
  useFocusEffect(useCallback(() => {
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!geriYasamaMi(n.getState() as Durum | undefined)) return false;
      n.dispatch(kokEylemi("yasam"));
      return true;
    });
    return () => sub.remove();
  }, [n]));
}
