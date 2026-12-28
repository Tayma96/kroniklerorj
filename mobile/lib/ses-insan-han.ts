// Hancının tanışıklığı: gelişler yalnız bu cihazda sayılır; sunucuya ve oyun kaydına yazılmaz.
import AsyncStorage from '@react-native-async-storage/async-storage';
const ANAHTAR = 'kronikler_han_gelis_v1', ARA = 10 * 60_000, OZLEM = 3 * 86_400_000;
/** null: ilk geliş ya da az önce buradaydı (masadan salona dönmek geliş sayılmaz). */
export async function hanGelisi(simdi = Date.now()): Promise<'tanidik' | 'ozledi' | null> {
  try {
    const son = Number(await AsyncStorage.getItem(ANAHTAR)) || 0;
    void AsyncStorage.setItem(ANAHTAR, String(simdi)).catch(() => {});
    return !son || simdi - son < ARA ? null : simdi - son > OZLEM ? 'ozledi' : 'tanidik';
  } catch { return null; }
}
