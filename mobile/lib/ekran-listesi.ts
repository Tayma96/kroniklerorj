// İki oyunun ekranları (tsc ve betikler). Paketlere ekran-listesi.tek.ts / ekran-listesi.cevrimici.ts girer.
import { EKRAN_TEK } from "./ekran-tek";
import { EKRAN_ONLINE } from "./ekran-online";
export const SCREEN_DESIGNS = [...EKRAN_TEK, ...EKRAN_ONLINE];
