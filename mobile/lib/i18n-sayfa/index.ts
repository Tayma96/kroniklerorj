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
import { rows as online } from "./online";
import { rows as online2 } from "./online2";
import { rows as online3 } from "./online3";
import { rows as online4 } from "./online4";
import { rows as online5 } from "./online5";
import { rows as onlineToplum } from "./online-toplum";
import { rows as online6 } from "./online6";
import { rows as online7 } from "./online7";
import { rows as online8 } from "./online8";
import { rows as online9 } from "./online9";
import { rows as online10 } from "./online10";
import { rows as online11 } from "./online11";
import { rows as online12 } from "./online12";
import { rows as online13 } from "./online13";
import { rows as online14 } from "./online14";
import { rows as online15 } from "./online15";
import { rows as online16 } from "./online16";
import { rows as online17 } from "./online17";
import { rows as online18 } from "./online18";
import { rows as online19 } from "./online19";
import { rows as online20 } from "./online20";
import { rows as online21 } from "./online21";
import { rows as online22 } from "./online22";
import { rows as online24 } from "./online24";
import { rows as online25 } from "./online25";
import { rows as online26 } from "./online26";
import { rows as online27 } from "./online27";
import { rows as online28 } from "./online28";
import { rows as online29 } from "./online29";
import { rows as online30 } from "./online30";
import { rows as online31 } from "./online31";
import { rows as online32 } from "./online32";
import { rows as online33 } from "./online33";
import { rows as online34 } from "./online34";
import { rows as online35 } from "./online35";
import { rows as onlineSiyasetUi } from "./online-siyaset-ui";
import { rows as onlineTur3 } from "./online-tur3";
import { rows as onlineTur4 } from "./online-tur4";
import { rows as onlineTur5 } from "./online-tur5";
import { rows as onlineSuc } from "./online-suc";
import { rows as yayin } from "./yayin";
import { rows as oynanis } from "./oynanis";
import { rows as oynanis2 } from "./oynanis2";
import { rows as tek3 } from "./tek3";
import { rows as toren } from "./toren";
import { rows as canli } from "./canli";
import { rows as suc } from "./suc";
import { rows as sucAgac } from "./suc-agac";

const all: Record<string, string[]> = { ...ana, ...karakter, ...iliskiler, ...menu, ...sehir, ...pazar, ...atolye, ...meslek, ...mulkler, ...isletme, ...isletme2, ...mahalle, ...sinematik, ...online, ...online2, ...online3, ...online4, ...online5, ...onlineToplum, ...online6, ...online7, ...online8, ...online9, ...online10, ...online11, ...online12, ...online13, ...online14, ...online15, ...online16, ...online17, ...online18, ...online19, ...online20, ...online21, ...online22, ...online24, ...online25, ...online26, ...online27, ...online28, ...online29, ...online30, ...online31, ...online32, ...online33, ...online34, ...online35, ...onlineSiyasetUi, ...onlineTur3, ...onlineTur4, ...onlineTur5, ...onlineSuc, ...zar, ...stat, ...huner, ...mektep, ...insan, ...tehlike, ...tehlike2 };
Object.assign(all, yayin); // yayın öncesi tek oyunculu düzeltmeler
Object.assign(all, oynanis); // yayın öncesi oynanabilirlik turu
Object.assign(all, oynanis2); // meslek ve mülk oyun testi düzeltmeleri
Object.assign(all, tek3); // bağımsız test tur 3 düzeltmeleri
Object.assign(all, canli);
Object.assign(all, toren); // devir töreni ve Hayat Kartı
Object.assign(all, suc, sucAgac); // tek oyunculu suç bölümü
export const SAYFA_METIN = Object.fromEntries((["tr", "en", "es", "pt", "ar", "ru"] as Lang[]).map((lang, i) => [lang, Object.fromEntries(Object.entries(all).filter(([, values]) => values[i] !== undefined).map(([key, values]) => [key, values[i]]))])) as Record<Lang, Record<string, string>>;
