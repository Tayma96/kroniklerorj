// Sayfa başına çeviri dosyaları (paralel geliştirmede çakışma olmasın diye ayrı).
import type { Lang } from "../locale-data";
import { rows as ana } from "./ana";
import { rows as karakter } from "./karakter";
import { rows as zar } from "./zar";
import { rows as stat } from "./stat";
import { rows as huner } from "./huner";
import { rows as mektep } from "./mektep";
import { rows as insan } from "./insan";
import { rows as tehlike } from "./tehlike";
import { rows as tehlike2 } from "./tehlike2";
import { rows as iliskiler } from "./iliskiler";
import { rows as menu } from "./menu";
import { rows as sehir } from "./sehir";
import { rows as pazar } from "./pazar";
import { rows as atolye } from "./atolye";
import { rows as meslek } from "./meslek";
import { rows as mulkler } from "./mulkler";
import { rows as isletme } from "./isletme";
import { rows as isletme2 } from "./isletme2";
import { rows as mahalle } from "./mahalle";
import { rows as sinematik } from "./sinematik";
import { ONLINE_METIN } from "../i18n-sayfa-online"; // çevrimiçi dosyalar yalnız orada alınır; tek oyunculunun paketinde yoktur
import { rows as kabuk } from "./kabuk";
import { rows as yayin } from "./yayin";
import { rows as oynanis } from "./oynanis";
import { rows as oynanis2 } from "./oynanis2";
import { rows as tek3 } from "./tek3";
import { rows as toren } from "./toren";
import { rows as canli } from "./canli";
import { rows as suc } from "./suc";
import { rows as sucAgac } from "./suc-agac";

const all: Record<string, string[]> = { ...ana, ...karakter, ...iliskiler, ...menu, ...sehir, ...pazar, ...atolye, ...meslek, ...mulkler, ...isletme, ...isletme2, ...mahalle, ...sinematik, ...ONLINE_METIN, ...zar, ...stat, ...huner, ...mektep, ...insan, ...tehlike, ...tehlike2 };
Object.assign(all, kabuk);
Object.assign(all, yayin); // yayın öncesi tek oyunculu düzeltmeler
Object.assign(all, oynanis); // yayın öncesi oynanabilirlik turu
Object.assign(all, oynanis2); // meslek ve mülk oyun testi düzeltmeleri
Object.assign(all, tek3); // bağımsız test tur 3 düzeltmeleri
Object.assign(all, canli);
Object.assign(all, toren); // devir töreni ve Hayat Kartı
Object.assign(all, suc, sucAgac); // tek oyunculu suç bölümü
export const SAYFA_METIN = Object.fromEntries((["tr", "en", "es", "pt", "ar", "ru"] as Lang[]).map((lang, i) => [lang, Object.fromEntries(Object.entries(all).filter(([, values]) => values[i] !== undefined).map(([key, values]) => [key, values[i]]))])) as Record<Lang, Record<string, string>>;
