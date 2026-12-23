// Arka Sokak önizleme verisi (yalnız geliştirici oturumu): ekranın bütün hâlleri gerçek hesap istemeden dolu açılsın.
// Sayılar temsilîdir; gerçek oran, delil ve ceza sunucuda hesaplanır.
import type { Dil, Dokum } from "./protokol";
import { ekBasarili } from "./ek-istemci";
import { parametre } from "./onizleme";
import type { SucGovdesi, SucIsGorunumu, SucIstemci, SucPlanGorunumu, YeraltiGorunumu, YeraltiYaniti } from "./suc-veri";

const dokum = (...l: [string, number][]): Dokum => ({ toplam: l.reduce((t, [, d]) => t + d, 0), kalemler: l.map(([k, d]) => ({ k, d })) });
const AD: Record<Dil, [string, string]> = { tr: ["Yakup", "Meryem"], en: ["Yakup", "Meryem"], es: ["Yakup", "Meryem"], pt: ["Yakup", "Meryem"], ar: ["يعقوب", "مريم"], ru: ["Якуп", "Мерьем"] };

function planlar(taban: number, takat: number, ganimet: SucPlanGorunumu["ganimet"], iz = 0): SucPlanGorunumu[] {
  return ([["temkinli", 6, "gizlilik", 24], ["hileli", 0, "soz", 32], ["zor", -4, "dovus", 44]] as const).map(([id, d, b, k]) => ({
    id, takat, ganimet, izKademe: k + iz >= 40 ? "ilik" : "soguk",
    sans: dokum(["sans.suc.taban", taban], [`sans.suc.${b}`, 9], ...(d === 6 ? [["sans.suc.temkin", 6] as [string, number]] : []), ["sans.suc.asayis", -8]),
    iz: dokum(["sans.sucIz.taban", 30], ["sans.sucIz.gizlilik", -6], ["sans.sucIz.plan", k - 24 + iz]),
  }));
}
const is = (id: string, kisi: number, taban: number, takat: number, g: SucPlanGorunumu["ganimet"], usuller: string[], mallar: string[] = []): SucIsGorunumu => ({
  id, kisi, engel: null, planlar: planlar(taban, takat, g), mallar,
  usuller: usuller.map((u) => ({ id: u, engel: u === "adsiz" ? "suc_usul_erken" : null, planlar: planlar(taban - 4, takat, { ...g, enAz: Math.floor(g.enAz * 0.7), enCok: Math.floor(g.enCok * 0.7) }, -10) })),
});

let puan = 1;
let dugumler = ["hafifAdim"];
const DALLAR: [string, string[]][] = [
  ["inceEl", ["hafifAdim", "temizIs", "yerineKoyan", "adsiz"]],
  ["kurucuAkil", ["gozKulak", "agizBirligi", "sahteIz", "perdeArkasi"]],
  ["gozuKara", ["gozdagi", "disDis", "yolBilen", "namiYurur"]],
];
const DORUK = DALLAR.map(([, d]) => d[3]!);
function dugumHali(d: string[], i: number): string {
  const var_ = (x: string) => dugumler.includes(x);
  if (var_(d[i]!)) return "alindi";
  if ((i === 1 && var_(d[2]!)) || (i === 2 && var_(d[1]!)) || (i === 3 && DORUK.some(var_))) return "kapali";
  if ((i > 0 && !var_(d[0]!)) || (i === 3 && !var_(d[1]!) && !var_(d[2]!))) return "once";
  return puan > 0 ? "acik" : "puan";
}

const sahteSuc = {
  oku(dil: Dil): YeraltiGorunumu {
    const [ortak, davetci] = AD[dil] ?? AD.tr;
    // Önizleme hâlleri: hal=celp (kadı çağırdı) · hal=sicil (hüküm giymiş, işsiz) · hal=yeni (ilk gelen oyuncu).
    const hal = parametre("hal"), celp = hal === "celp", temiz = hal === "sicil" || hal === "yeni";
    return {
      kasaba: { asayis: 48, tetikte: false, devriye: true, nobet: false, arama: 20, degisim: { is: -2 } },
      sicil: hal === "sicil" ? { bitis: 46, kalanAy: 5, hukum: 1, emekKalan: 1 } : null,
      gece: {
        engel: hal === "yeni" ? "suc_sure" : null, kalan: 2, aylik: 2,
        isler: [
          is("kese", 1, 62, 2, { tur: "akce", enAz: 5, enCok: 9 }, ["cekil", "adsiz"]),
          is("ambar", 1, 52, 3, { tur: "mal", enAz: 0, enCok: 14 }, ["cekil", "adsiz"], ["bugday", "yun", "kereste"]),
          is("kervansaray", 2, 44, 4, { tur: "mal", enAz: 0, enCok: 22 }, ["cekil"]),
        ],
        dosyalar: temiz ? [] : [{
          id: "suc-7", is: "ambar", plan: "hileli", usul: null, ay: 40, durum: celp ? "celp" : "acik", basarili: true, ganimet: { mal: { bugday: 4 } }, kademe: celp ? "kor" : "sicak", gidis: "isiniyor", kademeFarki: 1,
          kovalayan: true, hukumAy: celp ? 44 : null, ortak: { id: "o1", ad: ortak }, kararim: null, soz: false, sezi: null, izler: ["saat", "tanik", "mal"],
          kararlar: [
            ...(celp ? [{ id: "siyril", engel: null, bedel: { takat: 2 }, sans: dokum(["sans.suc.siyrilma", 35], ["sans.suc.ceviklik", 8], ["sans.suc.gizlilik", 6]) }]
              : [{ id: "izSil", engel: null, bedel: { takat: 1, akce: 2 } }]),
            { id: "yerineKoy", engel: null, bedel: { akce: 3, mal: { bugday: 3 } } },
            { id: "sus", engel: null, bedel: {} }, { id: "itiraf", engel: null, bedel: {} }, { id: "teslim", engel: null, bedel: {}, derece: 1 },
          ],
        }],
        ortaklik: temiz ? [] : [{ id: "ort-3", durum: "davet", benden: false, kisi: { id: "o2", ad: davetci }, plan: "temkinli", soz: false, bitis: 43, sans: null }],
        agac: {
          puan, kazanilan: puan + dugumler.length, tavan: 6,
          noktalar: ["ilkKese", "ilkAmbar", "ilkKervansaray", "ucPlan", "soguyanIz", "yerineKonan", "ortakIs", "dirilis"].map((id, i) => ({ id, gecti: i < 2 })),
          dallar: DALLAR.map(([id, d]) => ({ id, dugumler: d.map((x, i) => ({ id: x, hal: dugumHali(d, i) })) })),
        },
      },
      asayis: {
        engel: hal === "sicil" ? "suc_sicil" : null, hamle: { takat: 1, aylik: 2, kurguTakat: 1 },
        dosyalar: [
          {
            id: "suc-9", is: "kervansaray", ay: 41, durum: "acik", basarili: true, kayip: { mal: { yun: 3, bugday: 2 } }, kademe: "ilik", hukumAy: null,
            izler: [
              { id: "saat", cevaplar: [{ id: "aksam", elendi: true }, { id: "geceYarisi", elendi: false }, { id: "seher", elendi: false }], cozuldu: false, bitti: false, bulanik: false, susturuldu: false, ehil: true, delil: 8 },
              { id: "tanik", cevaplar: [{ id: "kapi", elendi: false }, { id: "cati", elendi: false }, { id: "avlu", elendi: false }], cozuldu: false, bitti: false, bulanik: false, susturuldu: false, ehil: false, delil: 5 },
              { id: "alet", cevaplar: [{ id: "maymuncuk", elendi: true }, { id: "levye", elendi: false }, { id: "ip", elendi: true }], cozuldu: true, bitti: true, bulanik: false, susturuldu: false, ehil: false, delil: 5 },
              { id: "mal", cevaplar: [{ id: "han", elendi: false }, { id: "pazar", elendi: false }, { id: "kir", elendi: false }], cozuldu: false, bitti: false, bulanik: true, susturuldu: false, ehil: false, delil: 3 },
            ],
            kurgu: { izler: ["saat", "tanik", "alet", "mal"], tamam: false, denendi: false }, kalanHamle: 2, katkim: 5,
          },
          { id: "suc-6", is: "kese", ay: 40, durum: "acik", basarili: true, kayip: { akce: 7 }, kademe: "soguk", hukumAy: null,
            izler: [{ id: "saat", cevaplar: [{ id: "aksam", elendi: false }, { id: "geceYarisi", elendi: false }, { id: "seher", elendi: false }], cozuldu: false, bitti: false, bulanik: false, susturuldu: false, ehil: false, delil: 5 }],
            kurgu: { izler: ["saat"], tamam: false, denendi: false }, kalanHamle: 2, katkim: 0 },
        ],
        kapanan: [{ id: "suc-4", is: "ambar", ay: 38, durum: "mechul", hukum: [], aydinlatan: null }, { id: "suc-2", is: "kese", ay: 35, durum: "hukum", hukum: [{ kisi: ortak, derece: 1 }], aydinlatan: davetci }],
      },
    };
  },
  yap(g: SucGovdesi): YeraltiYaniti {
    switch (g.islem) {
      case "isle": return { sonuc: { tur: "oldu", is: "is" in g ? g.is : "kervansaray", dosya: "suc-10", kademe: "soguk", ganimet: "is" in g && g.is === "kese" ? { akce: 7 } : { mal: { yun: 2 } } } };
      case "davet": case "kabul": return { ortaklik: "ort-4" };
      case "ret": case "vazgec": return { ortaklik: null };
      case "izSil": return { sonuc: { tur: "izSil", iz: g.iz, dosya: g.dosya, kademe: "sicak" } };
      case "yerineKoy": return { sonuc: { tur: "yerineKoy", bedel: { akce: 3, mal: { bugday: 3 } }, dosya: g.dosya } };
      case "gozdagi": return { sonuc: { tur: "gozdagi", dosya: g.dosya } };
      case "siyril": return { sonuc: { tur: "siyrildi", can: -12, dosya: g.dosya } };
      case "sus": case "itiraf": return { sonuc: { tur: g.islem, dosya: g.dosya } };
      case "teslim": return { sonuc: { tur: "teslim", ceza: { derece: 1, akce: 6, nam: -3, sicil: 3 } } };
      case "izSur": return { sonuc: { tur: "iz", iz: g.iz, elenen: ["avlu"], cevap: null, kademe: "ilik", kalanHamle: 1 } };
      case "kurgu": return { sonuc: { tur: "kurgu", tutan: 3, toplam: 4, kademe: "ilik" } };
      case "dugum": puan = Math.max(0, puan - 1); dugumler = [...dugumler, g.dugum]; return { sonuc: { tur: "dugum", dugum: g.dugum } };
    }
  },
};

/** Geliştirici oturumunun istemcisi (design-preview.cjs bunu hata/boş hâller için sarar). */
export function sahteSucIstemci(): SucIstemci {
  return { oku: async (dil) => ekBasarili(sahteSuc.oku(dil)), yap: async (g) => ekBasarili(sahteSuc.yap(g)) };
}
