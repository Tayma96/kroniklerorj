// İz sürme (çevrimiçi asayiş). Bir dosyanın dört izi vardır (saat, tanık, alet, mal), her izin üç olası cevabı. Yetişkin
// ve sicilsiz herkes sürebilir; hamle sınırlıdır, hangi izi kovalayacağını kendi seçer. Bir hamle yanlış cevaplardan
// birini eler ve izde kalan delilden pay alır; işin ehli (mesleğin beceri ağacındaki hak) cevabı doğrudan bulur.
// Cevaplar aydınlandıkça KURGU anlatılır: izlerin cevapları birlikte söylenir, kaçının tuttuğu bildirilir. Kurgu bir KİŞİ
// göstermez; kimin yaptığını yalnız kadı, hükümde açıklar. Yanlış kurgunun masuma zararı yoktur, yalnız o ayın hakkı
// gider.
//
// Fail aynı ay hangi izi bulandırdığını, asayişçi hangi izi kovalayacağını birbirinden habersiz seçer; bulanan iz ay
// dönümünde yarıya iner. Yanıtlarda failin kimliğine bağlı hiçbir fark yoktur (bkz. suc-dosya.ts GİZLİLİK).

import { basarili, hata, type HataKodu } from "../tipler.ts";
import { hakAcik } from "./beceri-etki.ts";
import { BECERILER, karakterYasi, takatHarca, type Beceri } from "./karakter.ts";
import { hizmetEkle } from "./meslek.ts";
import type { MeslekId } from "../icerik/meslekler.ts";
import { IZLER, IZ_CEVAPLARI, SUC_YASI, TAHTA, delilEkle, dosyaKimlik, kademeBul, katkiYaz, sucKimlikCoz, type Iz, type IzKaydi, type SucDosyasi, type TahtaIzi } from "./suc-dosya.ts";
import { sicilVar } from "./suc-sicil.ts";
import { USUL_KURALI, type SucSonucu } from "./suc.ts";
import type { Karakter, Kasaba } from "./tipler.ts";

/** [PARAMETRE] Hamle: takat, dosya başına kişi başına aylık sayı, tek hamlenin delili, ehil eki, beceri böleni. */
export const HAMLE = { takat: 1, aylik: 2, delil: 4, ehil: 3, beceriBolen: 25 } as const;
/** [PARAMETRE] Kurgu: takat; hepsi tutan ve bir eksiği olan anlatının delili; asayiş amirinin eki. */
export const KURGU = { takat: 1, tam: 15, eksik: 8, amir: 6 } as const;
/** [PARAMETRE] Ehil iz sürenin mesleğine hizmet puanı (kamu görevinde olduğu gibi takat × 2). */
export const HAMLE_HIZMET = 2;

interface IzKurali {
  /** Delili besleyen beceri; cevabı doğrudan bulan hak ve mesleği. */
  beceri: Beceri;
  hak: string;
  meslek: MeslekId;
}
/** Hangi izi kim iyi okur. */
export const IZ_KURALLARI: Readonly<Record<Iz, IzKurali>> = {
  // Kapı defteri: kapıların açılıp kapandığı saatler.
  saat: { beceri: "ilim", hak: "kapiDefteri", meslek: "asker" },
  // Bilinen gerçek: şahidin sözü zapta geçer, dosya onun altına soğumaz.
  tanik: { beceri: "soz", hak: "bilinenGercek", meslek: "arabulucu" },
  // Kasaba sicili: eski dosyalardaki alet izleriyle karşılaştırma.
  alet: { beceri: "zanaat", hak: "kasabaSicili", meslek: "katip" },
  // Söylenti taşıma: handa kulaktan kulağa, mal nerede el değiştirdi.
  mal: { beceri: "ticaret", hak: "soylentiTasima", meslek: "hanci" },
};

export const ehilMi = (kar: Karakter, iz: TahtaIzi): boolean => iz !== "nam" && hakAcik(kar, IZ_KURALLARI[iz].hak);
export const izCozuldu = (z: IzKaydi): boolean => z[2] === (7 ^ (1 << z[0]));
/** Bu izde yapılacak iş kaldı mı: elenecek cevap ya da alınacak delil. */
export const izBitti = (z: IzKaydi, i: number): boolean => z[1] <= 0 && (i >= IZLER.length || izCozuldu(z));

/** Asayiş işine neden giremez (herkese aynı iki neden; faille ilgisi yoktur). */
export function asayisEngeli(kar: Karakter, ay: number): HataKodu | undefined {
  if (karakterYasi(kar, ay) < SUC_YASI) return "yas_kapisi";
  if (sicilVar(kar, ay)) return "suc_sicil";
  return undefined;
}

export const hamleSayisi = (d: SucDosyasi, o: string, ay: number): number => (d.hm?.[o] && d.hm[o][0] === ay ? d.hm[o][1] : 0);

/** Bu kişinin bir hamlede bulacağı en çok delil (izde kalanla sınırlanır). */
export function hamleDelili(kar: Karakter, iz: TahtaIzi): number {
  const beceri = iz === "nam" ? "soz" : IZ_KURALLARI[iz].beceri;
  return HAMLE.delil + Math.floor((kar.be[BECERILER.indexOf(beceri)] ?? 0) / HAMLE.beceriBolen) + (ehilMi(kar, iz) ? HAMLE.ehil : 0);
}

/** Bir yanlış cevabı eler (ehil: ikisini de). Hangisinin önce eleneceği dosya açılırken belirlenmiştir. */
function ele(z: IzKaydi, hepsi: boolean): void {
  for (const y of [(z[0] + z[3]) % 3, (z[0] + 3 - z[3]) % 3]) {
    if (z[2] & (1 << y)) continue;
    z[2] |= 1 << y;
    if (!hepsi) return;
  }
}

function izSur(kar: Karakter, d: SucDosyasi, iz: TahtaIzi, ay: number): SucSonucu {
  const i = TAHTA.indexOf(iz);
  const z = d.z[i];
  if (!z) return hata("gecersiz_istek");
  if (hamleSayisi(d, kar.o, ay) >= HAMLE.aylik) return hata("suc_hamle_bitti");
  if (izBitti(z, i)) return hata("suc_iz_bitti");
  if (!takatHarca(kar, ay, HAMLE.takat)) return hata("takat_yok");
  const ehil = ehilMi(kar, iz);
  // Sahte belgeyi ayırt eden kâtip yanıltıcı izi hamle yitirmeden, bulandırılmış izi eski gücüyle okur.
  const ayirtEder = hakAcik(kar, "sahteBelge");
  const yaniltici = d.sh === i;
  if (yaniltici) delete d.sh;
  const bulanik = iz !== "nam" && !!d.si?.includes(iz);
  const once = z[2];
  let delil: number;
  if (yaniltici && !ayirtEder) delil = USUL_KURALI.sahte.ayiklama; // yolcuya çıktı; ama birinin iz uydurduğu artık belli
  else {
    const okunan = bulanik && ayirtEder ? z[1] * 2 : z[1];
    const bulunan = Math.min(okunan, hamleDelili(kar, iz));
    z[1] = Math.max(0, z[1] - bulunan);
    if (iz !== "nam") ele(z, ehil);
    delil = bulunan + (yaniltici ? USUL_KURALI.sahte.ayiklama : 0);
  }
  delilEkle(d, delil, ay);
  katkiYaz(d, kar.o, Math.max(1, delil));
  // Şahidin sözü zapta geçti: delil bugünkü yerinin altına soğumaz, silinmez.
  const zapt = iz === "tanik" && ehil && z[2] !== once;
  if (zapt) d.tb = Math.max(d.tb ?? 0, d.gd);
  (d.hm ??= {})[kar.o] = [ay, hamleSayisi(d, kar.o, ay) + 1];
  const cevap: readonly string[] = iz === "nam" ? [] : IZ_CEVAPLARI[iz];
  return basarili({
    yanit: {
      sonuc: {
        tur: "iz", is: d.t, dosya: dosyaKimlik(d.i), iz, delil, yaniltici, ayikladi: ayirtEder && (yaniltici || bulanik), zapt, ehil,
        elenen: cevap.filter((_, n) => z[2] & (1 << n) && !(once & (1 << n))), cevap: iz !== "nam" && izCozuldu(z) ? cevap[z[0]]! : null,
        hizmetPuani: ehil && iz !== "nam" ? hizmetEkle(kar, IZ_KURALLARI[iz].meslek, HAMLE_HIZMET) : 0,
        kademe: kademeBul(d.gd), kalanHamle: HAMLE.aylik - hamleSayisi(d, kar.o, ay),
      },
    },
    olaylar: [],
  });
}

/** Kurgu anlatılacak izler: bu dosyada bırakılmış olanlar. */
export const kurguIzleri = (d: SucDosyasi): Iz[] => IZLER.filter((_, i) => d.z[i]);

function kurguAnlat(kar: Karakter, d: SucDosyasi, ham: unknown, ay: number): SucSonucu {
  if (typeof ham !== "object" || ham === null) return hata("gecersiz_istek");
  const izler = kurguIzleri(d);
  const secim = izler.map((iz) => (IZ_CEVAPLARI[iz] as readonly unknown[]).indexOf((ham as Record<string, unknown>)[iz]));
  if (secim.some((x) => x < 0)) return hata("gecersiz_istek");
  if (d.kc !== undefined) return hata("suc_kurgu_tamam");
  if (d.ku?.[kar.o] === ay) return hata("suc_kurgu_denendi");
  if (!takatHarca(kar, ay, KURGU.takat)) return hata("takat_yok");
  (d.ku ??= {})[kar.o] = ay;
  const tutan = izler.filter((iz, n) => d.z[IZLER.indexOf(iz)]![0] === secim[n]).length;
  const tam = tutan === izler.length;
  // Bir eksik anlatı ancak üç ve daha çok izde yol gösterir.
  const taban = tam ? KURGU.tam : tutan === izler.length - 1 && izler.length > 2 ? KURGU.eksik : 0;
  const amir = taban > 0 && hakAcik(kar, "asayisAmirligi");
  const delil = taban + (amir ? KURGU.amir : 0);
  if (delil) {
    delilEkle(d, delil, ay);
    katkiYaz(d, kar.o, delil);
  }
  if (tam) {
    d.kc = ay;
    for (const iz of izler) {
      const z = d.z[IZLER.indexOf(iz)]!;
      z[2] = 7 ^ (1 << z[0]);
    }
  }
  const hizmetPuani = amir ? hizmetEkle(kar, "divan", HAMLE_HIZMET) : 0;
  return basarili({ yanit: { sonuc: { tur: "kurgu", is: d.t, dosya: dosyaKimlik(d.i), tutan, toplam: izler.length, delil, amir, hizmetPuani, kademe: kademeBul(d.gd) } }, olaylar: [] });
}

/** POST {islem: izSur {dosya, iz} | kurgu {dosya, kurgu}}. */
export function asayisIslem(k: Kasaba, kar: Karakter, g: Record<string, unknown>, ay: number): SucSonucu {
  const engel = asayisEngeli(kar, ay);
  if (engel) return hata(engel);
  const no = sucKimlikCoz(g.dosya, "sd");
  // Fark edilmemiş iş ile olmayan dosya aynı yanıtı verir.
  const d = k.su?.d.find((x) => x.i === no && x.d !== "yeni");
  if (!d) return hata("suc_dosya_yok");
  if (d.d === "celp") return hata("suc_dosya_kadida");
  if (d.d !== "acik") return hata("suc_dosya_kapali");
  if (g.islem === "kurgu") return kurguAnlat(kar, d, g.kurgu, ay);
  const iz = TAHTA.find((x) => x === g.iz);
  return iz && g.islem === "izSur" ? izSur(kar, d, iz, ay) : hata("gecersiz_istek");
}
