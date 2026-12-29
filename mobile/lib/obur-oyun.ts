// Mağazadaki öbür oyun. Tek oyunculunun menüsünde Kronikler Online'a giden tek satır; adres derlemede verilmezse satır yoktur.
// Çevrimiçi pakete obur-oyun.cevrimici.ts girer. Başka hiçbir yerde tanıtım yapılmaz.
export const OBUR_OYUN = { url: process.env.EXPO_PUBLIC_ONLINE_MAGAZA_URL ?? "", icon: "banner", ad: "kabuk.obur", alt: "kabuk.oburAlt", acilmadi: "kabuk.oburAcilmadi" };
