// MasaDO: masa başına bir örnek (idFromName("masa:<yerlesim>:<han>:<no>")). WebSocket hibernation API'si.
// Yalnız oturum, katılım ve sohbet akışı; para tutmaz, para işlemi yapmaz (GDD §13).
// Kalıcı olanlar: masa ayarı, olaylar (katılım listesiyle), istekNo kaydı, masa başının dönüş yasakları.
// Sohbet iletileri depoya ya da soket ekine yazılmaz; yalnız bağlı istemcilere gönderilir.
// İnce sarmalayıcıdır; kurallar src/han/masa.ts ve src/han/eylem.ts'dedir.
// Faz 16 ses: yetki kapısı src/han/ses.ts, Realtime istemcisi src/han/realtime.ts. Ses depoya yazılmaz, kaydedilmez.

import { doDepo, type Depo } from "./depo.ts";
import { ENGEL_ANAHTARI, engelListesiCoz, engelSorgusuKur, type EngelSorgusu } from "./han/engel-kopru.ts";
import { ATMA, atmaUygula, eylemUygula } from "./han/eylem.ts";
import { BILET_BASLIGI, masaCagir } from "./han/ic.ts";
import { DAVET_EN_COK, KAPANIS, SALON_NO, surer, VARSAYILAN_AYAR } from "./han/kurallar.ts";
import {
  ayril,
  baglan,
  baglanmaEngeli,
  bayatKurulumTemizle,
  hesabiCikar,
  iletiIsle,
  kayitlar,
  masaBirak,
  masaDavetiIlet,
  masaKur,
  masayaCagir,
  gorunum,
  oturanlar,
  ozet,
  yaptirimGuncelle,
  type HizIzi,
  type MasaBaglami,
  type MasaSoketi,
} from "./han/masa.ts";
import type { MasaAyari, MasaBileti, MasaIleti, SoketEki, SunucuIletisi } from "./han/tipler.ts";
import { Realtime, realtimeAyari, type Getir } from "./han/realtime.ts";
import { sesIsle } from "./han/ses.ts";
import { masaAdiCoz } from "./han/doluluk.ts";
import type { HanciIslemi } from "./han/hanci.ts";
import { NPC_HATA_BEKLE_MS, NPC_SALON_EN_COK, npcDilimi, npcEsigi, npcListesiCoz, type NpcMudavim } from "./han/npc-mudavim.ts";
import { masaOyunuCoz, vitrinOzeti, type MasaOyunu } from "./han/oyun/cati.ts";
import { VITRIN_TAZELE_MS, vitrinAnahtari } from "./han/oyun/vitrin.ts";
import { sonrakiPay } from "./han/masa-ucreti.ts";
import { hanMasaAdiSalon, satirListesi, satirUygula, ozelSatir, SATIR_TAZELE_MS, yerIste, type SatirKaydi } from "./han/ozel-masa.ts";
import { hesapCagir, iletiOku, jsonYanit, yerlesimCagir, yonetimCagir } from "./ic.ts";
import { basarili, hata, HATA_DURUMU, type Env, type Sonuc } from "./tipler.ts";
import { HESAP_KIMLIGI, TAKMA_DESENI, takmaKimlik } from "./takma.ts";
import { KANIT_EN_COK } from "./yonetim/sikayet.ts";

/** [PARAMETRE] Masa başına kanıt halkası tutulan en çok hesap (eskisi düşer). */
export const KANIT_HESAP_EN_COK = 64;

/** [PARAMETRE] Bellekte tutulan takma kimlik eşlemesi (dolunca boşalır, gerektiğinde yeniden kurulur). */
const TAKMA_EN_COK = 256;

/** Hibernation API'li DO durumu. */
export interface WebSocketDurumu extends DurableObjectState {
  acceptWebSocket(ws: WebSocket, tags?: string[]): void;
  getWebSockets(tag?: string): WebSocket[];
}

/** WebSocket çifti ve 101 yanıtı (testte sahtesi verilir: Node 101 durumlu Response kurmaz). */
/** [PARAMETRE] Masa doluluk bildirimlerinin birleştirme aralığı (ms; 2–5 sn). Testler 0 yapabilir (anında). */
export const DOLULUK_AYAR = { gecikmeMs: 3000 };

/** Doluluk bildirimi şimdi mi gider, yoksa kaç ms sonra (birleştirme)? Saf. */
export function dolulukZamani(sonAn: number, simdi: number, gecikme = DOLULUK_AYAR.gecikmeMs): "hemen" | number {
  const gecen = simdi - sonAn;
  return gecikme > 0 && gecen >= 0 && gecen < gecikme ? gecikme - gecen : "hemen";
}

export interface MasaAraclari {
  cift(): [istemci: WebSocket, sunucu: WebSocket];
  yukselt(istemci: WebSocket): Response;
  /** Realtime API çağrısı (yoksa global fetch; testte sahte). */
  getir?: Getir;
}

const VARSAYILAN_ARACLAR: MasaAraclari = {
  cift: () => {
    const p = new WebSocketPair();
    return [p[0], p[1]];
  },
  yukselt: (istemci) => new Response(null, { status: 101, webSocket: istemci }),
};

const AYAR = "ayar";
/** Kaldırılan ozan sahnesi/atışmasının eski anahtarları: masa uyanınca bir kez silinir. */
const ESKI_ANAHTARLAR = ["etkinlik", "anma:kuyruk"];
/** 4.9: yerleşime son bildirilen doluluk [oturan, açık 1/0] (yalnız değişince yeniden bildirilir). */
const DOLULUK_SON = "doluluk:son";
/** Masa oyunu (src/han/oyun/; gizli tohum ve zarlar yalnız burada) ve yerleşime son bildirilen vitrin özeti. */
const OYUN = "oyun";
const VITRIN_SON = "vitrin:son";
/** Ücretli özel masa: salona son bildirilen satır [anahtar, z]; salonda bütün satırlar. */
const OZEL_SON = "ozel:son";
const OZEL_SATIRLAR = "ozel:satirlar";
function masaNo(ad: string): number {
  const n = Number(ad.slice(ad.lastIndexOf(":") + 1));
  return Number.isInteger(n) ? n : 0;
}

function biletCoz(ham: string | null): MasaBileti | undefined {
  if (!ham) return undefined;
  try {
    const b = JSON.parse(decodeURIComponent(ham)) as MasaBileti;
    if (typeof b?.masa === "string" && typeof b.no === "number" && typeof b.plaka?.hesap === "string" && typeof b.plaka.ad === "string") {
      const plaka = {
        hesap: b.plaka.hesap,
        ad: b.plaka.ad,
        ...(typeof b.plaka.cerceve === "string" && b.plaka.cerceve.length <= 40 ? { cerceve: b.plaka.cerceve } : {}),
        ...(typeof b.plaka.balon === "string" && b.plaka.balon.length <= 40 ? { balon: b.plaka.balon } : {}),
        ...(typeof b.plaka.masaSusu === "string" && b.plaka.masaSusu.length <= 40 ? { masaSusu: b.plaka.masaSusu } : {}),
        ...(b.plaka.mudavim === true ? { mudavim: true as const } : {}),
        ...(b.plaka.ozan === true ? { ozan: true as const } : {}),
        ...(typeof b.plaka.kisi === "string" && /^o[1-9][0-9]{0,8}$/.test(b.plaka.kisi) ? { kisi: b.plaka.kisi } : {}),
        ...(Number.isInteger(b.plaka.nam) && (b.plaka.nam as number) >= 0 && (b.plaka.nam as number) <= 400 ? { nam: b.plaka.nam as number } : {}),
        ...(b.plaka.hanci === true ? { hanci: true as const } : {}),
      };
      const ho = typeof b.ho === "number" && Number.isFinite(b.ho) ? { ho: b.ho } : {};
      return { masa: b.masa, no: b.no, plaka, yt: b.yt ?? {}, eg: engelListesiCoz(b.eg), ...ho };
    }
  } catch {
    // aşağıda
  }
  return undefined;
}

export class MasaDO {
  readonly #ctx: WebSocketDurumu;
  readonly #depo: Depo;
  readonly #env: Env;
  readonly #araclar: MasaAraclari;
  readonly #sarmal = new WeakMap<WebSocket, MasaSoketi>();
  /** Şikâyet kanıtı: hesap → son iletiler (yalnız bellek; uykuya geçince düşer, saklanmaz). */
  readonly #kanit = new Map<string, { m: string; z: number }[]>();
  /** O3: kapanan bağlantıların hesap başına hız pencereleri (yeniden bağlanınca devralınır). */
  readonly #hizIzi = new Map<string, HizIzi>();
  /** Takma kimlik → hesap (yalnız bellek; istemciye giden her kimlik buradan geçer). */
  readonly #takmalar = new Map<string, string>();
  #ayar: MasaAyari | undefined;
  /** Aynı ileti herkese giderken metni bir kez kurulur (salonda 69 alıcı). */
  #sonGiden: { v: SunucuIletisi; metin: string } | undefined;
  /** 4.9: yerleşime son bildirilen doluluk (null = depodan yüklenmedi). */
  #sonDoluluk: [number, 0 | 1] | undefined | null = null;
  /** Son doluluk bildirimi anı ve bekleyen birleştirme zamanlayıcısı (17 Kasım denetimi S11). */
  #dolulukAni = 0;
  #dolulukZamanlayici: unknown;
  /** Masa oyunu (null = yüklenmedi). */
  #oyun: MasaOyunu | undefined | null = null;
  /** NPC müdavim adayları (dilim başına; yalnız bellek) ve başarısız sorgudan sonra yeniden sorma anı. */
  #npc: { dilim: number; liste: NpcMudavim[] } | undefined;
  #npcHata = 0;
  /** Son bildirilen vitrin özeti [anahtar, z] (null = yüklenmedi). */
  #sonVitrin: [string, number] | undefined | null = null;
  /** Salona son bildirilen özel masa satırı (null = yüklenmedi) ve (salonda) bütün satırlar. */
  #sonOzel: [string, number] | undefined | null = null;
  #satirlar: SatirKaydi | undefined;
  /** İşlem sırasında sıraya alınan SFU iz kapatmaları; işlem sonunda beklenir. */
  readonly #bekleyen: Promise<unknown>[] = [];
  /** Hesap başına iki yönlü engel listesi önbelleği (asıl kayıt depoda `eg:<hesap>`). */
  readonly #engeller = new Map<string, readonly string[] | undefined>();
  readonly #engelliMi: EngelSorgusu = engelSorgusuKur(async (h) => {
    if (!this.#engeller.has(h)) this.#engeller.set(h, await this.#depo.al<string[]>(ENGEL_ANAHTARI + h));
    return this.#engeller.get(h);
  });

  constructor(ctx: WebSocketDurumu, env: Env, araclar: MasaAraclari = VARSAYILAN_ARACLAR) {
    this.#ctx = ctx;
    this.#depo = doDepo(ctx.storage);
    this.#env = env;
    this.#araclar = araclar;
  }

  async fetch(istek: Request): Promise<Response> {
    if ((istek.headers.get("upgrade") ?? "").toLowerCase() === "websocket") return this.#baglan(istek);
    const ileti = await iletiOku<MasaIleti>(istek);
    if (!ileti || typeof ileti.masa !== "string") return jsonYanit(hata("gecersiz_istek"));
    const sonuc = await this.#isle(ileti);
    await this.#bosalt();
    await this.#dolulukBildir(ileti.masa);
    await this.#vitrinBildir(ileti.masa);
    await this.#ozelBildir(ileti.masa);
    return jsonYanit(sonuc);
  }

  async webSocketMessage(ws: WebSocket, mesaj: string | ArrayBuffer): Promise<void> {
    const ek = this.#sar(ws).ek();
    if (!ek) return;
    const b = await this.#baglam(ek.m, undefined, true);
    // Takma kimlikler (src/takma.ts) masanın bildiği hesaplara çevrilir.
    await iletiIsle(b, this.#sar(ws), typeof mesaj === "string" ? mesaj.replace(/"(k[0-9a-z]{28})"/g, (_, t: string) => JSON.stringify(this.#gercek(t, b))) : mesaj);
    await this.#bosalt();
    await this.#dolulukBildir(ek.m);
    await this.#vitrinBildir(ek.m);
    await this.#ozelBildir(ek.m);
  }

  #realtime(): Realtime | undefined {
    const ayar = realtimeAyari(this.#env);
    return ayar ? new Realtime(ayar, this.#araclar.getir ?? ((u, i) => fetch(u, i))) : undefined;
  }

  async #bosalt(): Promise<void> {
    while (this.#bekleyen.length) await Promise.all(this.#bekleyen.splice(0));
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    await this.#kapandi(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.#kapandi(ws);
  }

  async #kapandi(ws: WebSocket): Promise<void> {
    const ek = this.#sar(ws).ek();
    if (ek) ayril(await this.#baglam(ek.m, ws), this.#sar(ws));
    await this.#bosalt();
    if (ek) await this.#dolulukBildir(ek.m, ws);
    if (ek) await this.#vitrinBildir(ek.m, ws);
    if (ek) await this.#ozelBildir(ek.m, ws);
    try {
      ws.close(1000, "ayrildi");
    } catch {
      // zaten kapalı
    }
  }

  /**
   * 4.9: oturan sayısı ya da açık/kapalı durum değiştiyse yerleşime mutlak değeri bildirir (istek başına en çok bir
   * kez; değişmediyse çağrı yok). Başarısızlık masayı bozmaz: son bildirilen güncellenmez, sonraki değişimde ya da
   * seçili hanın canlı okumasında düzelir.
   */
  /**
   * Doluluk bildirimi birleştirilir: son bildirimden DOLULUK_AYAR.gecikmeMs geçmediyse tek bir gecikmeli bildirim
   * kurulur (otur/kalk fırtınası yerleşime her olayda gitmez); süre geçtiyse hemen gider.
   */
  async #dolulukBildir(masa: string, haric?: WebSocket): Promise<void> {
    const z = dolulukZamani(this.#dolulukAni, Date.now());
    if (z !== "hemen") {
      if (this.#dolulukZamanlayici === undefined) {
        const t = setTimeout(() => {
          this.#dolulukZamanlayici = undefined;
          void this.#dolulukGonder(masa);
        }, z);
        (t as { unref?: () => void } | undefined)?.unref?.();
        this.#dolulukZamanlayici = t;
      }
      return;
    }
    await this.#dolulukGonder(masa, haric);
  }

  async #dolulukGonder(masa: string, haric?: WebSocket): Promise<void> {
    const c = masaAdiCoz(masa);
    if (!c) return;
    try {
      const soketler = this.#ctx.getWebSockets().filter((w) => w !== haric).map((w) => this.#sar(w));
      // Salonda içerideki herkes (dinleyen de) sayılır: han kartında "42 kişi" yazar.
      const icerde = kayitlar(soketler);
      const ayar = await this.#ayarAl();
      // Gizli odadaki kişi sayısı han kartının toplamına da girmez.
      const oturan = c.no === SALON_NO ? icerde.length : ayar.oz?.gizli ? 0 : oturanlar(icerde).length;
      const acik: 0 | 1 = ayar.acik === false ? 0 : 1;
      if (this.#sonDoluluk === null) this.#sonDoluluk = (await this.#depo.al<[number, 0 | 1]>(DOLULUK_SON)) ?? [0, 1];
      const son = this.#sonDoluluk;
      if (son && son[0] === oturan && son[1] === acik) return;
      const r = await yerlesimCagir(this.#env, {
        islem: "masaDoluluk", yerlesim: c.yerlesim, hesapId: "",
        govde: { kayitlar: [{ han: c.han, masa: c.no, oturan, acik: acik === 1, z: Date.now() }] },
      });
      this.#dolulukAni = Date.now();
      if (!r.ok) return;
      this.#sonDoluluk = [oturan, acik];
      if (oturan === 0 && acik === 1) await this.#depo.sil([DOLULUK_SON]);
      else await this.#depo.koy({ [DOLULUK_SON]: [oturan, acik] });
    } catch {
      // en iyi çaba: yerleşim yanıt vermezse kayıt sonraki değişimde ya da canlı okumada düzelir
    }
  }

  /**
   * Canlı masalar vitrini: oyun özeti (tür, aşama, oyuncu, boş yer, seyirci) değiştiyse ya da VITRIN_TAZELE_MS geçtiyse
   * yerleşime bildirir (gizli bilgi yok). Oyun yoksa/bittiyse kayıt silinir. En iyi çaba: hata masayı bozmaz.
   */
  async #vitrinBildir(masa: string, haric?: WebSocket): Promise<void> {
    const c = masaAdiCoz(masa);
    if (!c) return;
    try {
      // Ücretli özel masanın oyunu vitrine çıkmaz: davetsiz izlenemez; salondaki sırada (gizli değilse) simgesi görünür.
      const oyun = (await this.#ayarAl()).oz ? undefined : await this.#oyunAl();
      if (this.#sonVitrin === null) this.#sonVitrin = await this.#depo.al<[string, number]>(VITRIN_SON);
      if (!oyun && !this.#sonVitrin) return;
      const bagli = kayitlar(this.#ctx.getWebSockets().filter((w) => w !== haric).map((w) => this.#sar(w))).map((r) => r.ek.h);
      const ozet = vitrinOzeti(oyun, bagli);
      const anahtar = vitrinAnahtari(ozet);
      const simdi = Date.now();
      const son = this.#sonVitrin;
      if (son && son[0] === anahtar && (!ozet || simdi - son[1] < VITRIN_TAZELE_MS)) return;
      const r = await yerlesimCagir(this.#env, {
        islem: "masaOyunu", yerlesim: c.yerlesim, hesapId: "",
        govde: { kayit: { han: c.han, masa: c.no, ...(ozet ? { ozet } : {}), z: simdi } },
      });
      if (!r.ok) return;
      this.#sonVitrin = ozet ? [anahtar, simdi] : undefined;
      if (ozet) await this.#depo.koy({ [VITRIN_SON]: [anahtar, simdi] });
      else await this.#depo.sil([VITRIN_SON]);
    } catch {
      // en iyi çaba: sonraki değişimde düzelir
    }
  }

  /**
   * Ücretli özel masanın salondaki satırı değiştiyse (ya da SATIR_TAZELE_MS geçtiyse) salona bildirir. Gizli odadan
   * yalnız "gizli bir oda var" gider. En iyi çaba: hata masayı bozmaz, sonraki değişimde yeniden denenir.
   */
  async #ozelBildir(masa: string, haric?: WebSocket): Promise<void> {
    const c = masaAdiCoz(masa);
    if (!c || c.no === SALON_NO) return;
    try {
      const ayar = await this.#ayarAl();
      if (this.#sonOzel === null) this.#sonOzel = await this.#depo.al<[string, number]>(OZEL_SON);
      if (!ayar.oz && !this.#sonOzel) return;
      const tum = kayitlar(this.#ctx.getWebSockets().filter((w) => w !== haric).map((w) => this.#sar(w)));
      const oyun = await this.#oyunAl();
      const satir = ozelSatir(c.no, tum, ayar, oyun && oyun.asama !== "bitti" ? oyun.tur : undefined);
      const anahtar = satir ? JSON.stringify(satir) : "-";
      const simdi = Date.now();
      const son = this.#sonOzel;
      if (son ? son[0] === anahtar && (!satir || simdi - son[1] < SATIR_TAZELE_MS) : !satir) return;
      const salon = hanMasaAdiSalon(masa);
      const r = await masaCagir(this.#env, salon, { islem: "ozelMasa", masa: salon, no: c.no, satir, z: simdi });
      if (!r.ok) return;
      this.#sonOzel = satir ? [anahtar, simdi] : undefined;
      if (satir) await this.#depo.koy({ [OZEL_SON]: [anahtar, simdi] });
      else await this.#depo.sil([OZEL_SON]);
    } catch {
      // en iyi çaba: sonraki değişimde düzelir
    }
  }

  async #satirAl(): Promise<SatirKaydi> {
    return (this.#satirlar ??= (await this.#depo.al<SatirKaydi>(OZEL_SATIRLAR)) ?? {});
  }

  async #oyunAl(): Promise<MasaOyunu | undefined> {
    if (this.#oyun === null) this.#oyun = masaOyunuCoz(await this.#depo.al<unknown>(OYUN));
    return this.#oyun;
  }

  #oyunYaz(o: MasaOyunu | undefined): void {
    this.#oyun = o;
    this.#bekleyen.push(o ? this.#depo.koy({ [OYUN]: o }) : this.#depo.sil([OYUN]));
  }

  #sar(ws: WebSocket): MasaSoketi {
    let s = this.#sarmal.get(ws);
    if (!s) {
      s = {
        ek: () => (ws.deserializeAttachment() as SoketEki | null) ?? null,
        ekYaz: (e) => ws.serializeAttachment(e),
        gonder: (v: SunucuIletisi) => {
          try {
            if (this.#sonGiden?.v !== v) this.#sonGiden = { v, metin: JSON.stringify(v).replace(HESAP_KIMLIGI, (h) => this.#takmala(h)) };
            ws.send(this.#sonGiden.metin);
          } catch {
            // kapanmış soket
          }
        },
        kapat: (kod, neden) => {
          try {
            ws.close(kod, neden);
          } catch {
            // zaten kapalı
          }
        },
      };
      this.#sarmal.set(ws, s);
    }
    return s;
  }

  #takmala(hesap: string): string {
    const t = takmaKimlik(hesap);
    if (this.#takmalar.size >= TAKMA_EN_COK && !this.#takmalar.has(t)) this.#takmalar.clear();
    this.#takmalar.set(t, hesap);
    return t;
  }

  /** Takma kimliğin hesabı: bu masada görünenler; uykudan sonra bağlı soket, ayar ve oyun kaydından yeniden kurulur. */
  #gercek(ham: string, b: MasaBaglami): string {
    if (!TAKMA_DESENI.test(ham)) return ham;
    if (!this.#takmalar.has(ham)) {
      const bilinen = JSON.stringify([b.soketler.map((s) => s.ek()?.h), b.ayar, b.oyun, [...this.#kanit.keys()]]);
      for (const h of bilinen.match(HESAP_KIMLIGI) ?? []) this.#takmala(h);
    }
    return this.#takmalar.get(ham) ?? ham;
  }

  async #ayarAl(): Promise<MasaAyari> {
    if (!this.#ayar) {
      const kayit = (await this.#depo.al<Partial<MasaAyari> & { sahneYasak?: boolean }>(AYAR)) ?? {};
      // Kaldırılan ozan sahnesinin izleri (ayar alanı ve kayıtlar) ilk okumada düşer.
      delete kayit.sahneYasak;
      await this.#depo.sil(ESKI_ANAHTARLAR);
      this.#ayar ??= { ...VARSAYILAN_AYAR, ...kayit };
    }
    return this.#ayar;
  }

  /** H2: ayar bellekte hemen değişir; depo yazımı işlem sonunda beklenir. Varsayılana dönen ayar silinir. */
  #ayarYaz(ayar: MasaAyari): void {
    this.#ayar = { ...ayar };
    const varsayilan = !ayar.davet?.length && !ayar.kur && !ayar.oz && !ayar.hk && (Object.keys(VARSAYILAN_AYAR) as (keyof MasaAyari)[]).every((a) => ayar[a] === VARSAYILAN_AYAR[a]);
    this.#bekleyen.push(varsayilan ? this.#depo.sil([AYAR]) : this.#depo.koy({ [AYAR]: { ...ayar } }));
  }

  /** `npcGetir`: yalnız WebSocket yollarında NPC müdavim listesi gerekirse yerleşimden alınır (iç çağrılarda önbellek). */
  async #baglam(masa: string, haric?: WebSocket, npcGetir = false): Promise<MasaBaglami> {
    const env = this.#env;
    const depo = this.#depo;
    const simdi = Date.now();
    const oyun = await this.#oyunAl();
    return {
      masa,
      no: masaNo(masa),
      soketler: this.#ctx
        .getWebSockets()
        .filter((w) => w !== haric)
        .map((w) => this.#sar(w)),
      ayar: await this.#ayarAl(),
      ayarYaz: (a) => this.#ayarYaz(a),
      simdi,
      engelliMi: this.#engelliMi,
      ...(oyun ? { oyun } : {}),
      oyunYaz: (o) => this.#oyunYaz(o),
      sesYapilandi: realtimeAyari(env) !== undefined,
      sesKapat: (oturum, mid) => {
        const rt = this.#realtime();
        if (rt) this.#bekleyen.push(rt.izKapat(oturum, [mid]).catch(() => undefined));
      },
      rapor: (kim, govde, kanit) => hesapCagir(env, kim, { islem: "sikayet", hesapId: kim, govde, masa: { ad: masa, no: masaNo(masa) }, ...(kanit?.length ? { kanit: [...kanit] } : {}) }),
      kanitYaz: (hesap, metin, zaman) => {
        const l = this.#kanit.get(hesap) ?? [];
        l.push({ m: metin, z: zaman });
        this.#kanit.set(hesap, l.slice(-KANIT_EN_COK));
        if (this.#kanit.size > KANIT_HESAP_EN_COK) this.#kanit.delete(this.#kanit.keys().next().value!);
      },
      kanitAl: (hesap) => this.#kanit.get(hesap) ?? [],
      hizYaz: (hesap, d) => {
        this.#hizIzi.delete(hesap);
        this.#hizIzi.set(hesap, d);
        if (this.#hizIzi.size > KANIT_HESAP_EN_COK) this.#hizIzi.delete(this.#hizIzi.keys().next().value!);
      },
      hizAl: (hesap) => this.#hizIzi.get(hesap),
      atma: async (kim, hedef, katilim, hanci) => {
        const olay = await atmaUygula(depo, masa, kim, hedef, katilim, simdi, hanci === true);
        try {
          await yonetimCagir(env, { islem: "masaAtma", masa, kim, hedef, olay: olay.no, zaman: simdi, ...(hanci ? { tur: "at", yetki: "hanci" as const } : {}) });
        } catch {
          // Y1 kaydı en iyi çabadır; olay masada zaten kalıcıdır
        }
        return olay;
      },
      hanci: (kim, hedef, tur) => this.#hanciKapisi(masa, kim, hedef, tur, simdi),
      hanciKaydet: (kim, hedef, tur) => {
        this.#bekleyen.push(yonetimCagir(env, { islem: "masaAtma", masa, kim, hedef, olay: 0, zaman: simdi, tur, yetki: "hanci" }).catch(() => undefined));
      },
      ...(masaNo(masa) === SALON_NO ? { ozelMasalar: satirListesi(await this.#satirAl(), simdi) } : {}),
      payAl: async (kaynak, hesap, tutar) => {
        const c = masaAdiCoz(masa);
        const no = (await this.#ayarAl()).oz?.no;
        if (!c || !no) return hata("gecersiz_istek");
        let r: Sonuc<{ odenen: number; toplanan: number }>;
        try {
          r = await yerlesimCagir<{ odenen: number; toplanan: number }>(env, { islem: "hanMasaPayi", yerlesim: c.yerlesim, hesapId: hesap, govde: { kurNo: no, gorulen: tutar } });
        } catch {
          // Yanıt gelmedi: pay çekilmiş olabilir. Yeniden denenince yerleşimin kaydı ikinci kez çekmez.
          return hata("sunucu_hatasi");
        }
        if (!r.ok) return r;
        const guncel = await this.#ayarAl();
        if (guncel.oz?.no === no && !guncel.oz.od?.includes(hesap)) {
          this.#ayarYaz({ ...guncel, oz: { ...guncel.oz, od: [...(guncel.oz.od ?? []), hesap], tp: Math.max(guncel.oz.tp ?? 0, r.deger.toplanan) } });
        }
        return basarili(await this.#baglam(masa));
      },
      yerKabul: (kim, ad, hedef, pay) => {
        const salon = hanMasaAdiSalon(masa);
        this.#bekleyen.push(masaCagir(env, salon, { islem: "masaDaveti", masa: salon, hesap: kim, no: masaNo(masa), hedefler: [hedef], ad, ...(pay ? { pay } : {}), kabul: true }).catch(() => undefined));
      },
      npc: npcGetir ? await this.#npcAl(masa, simdi) : (this.#npc?.liste ?? []),
    };
  }

  /**
   * Hancı moderasyonu kapısı: yapanın bu handaki masa yetkisi ve hedefin yetkili olmadığı yerleşimden taze okunur;
   * sonra YonetimDO korunan hedefi ve hız sınırını denetler. Biri yanıt vermezse işlem yapılmaz (kapalı kalır).
   */
  async #hanciKapisi(masa: string, kim: string, hedef: string | undefined, tur: HanciIslemi, simdi: number): Promise<Sonuc<unknown>> {
    const c = masaAdiCoz(masa);
    if (!c) return hata("yetki_yok");
    try {
      const y = await yerlesimCagir<{ yetkili: boolean; hedefYetkili: boolean }>(this.#env, { islem: "hanYetkisi", yerlesim: c.yerlesim, hesapId: kim, han: c.han, ...(hedef ? { hedef } : {}) });
      if (!y.ok) return y;
      if (!y.deger.yetkili) return hata("yetki_yok");
      if (y.deger.hedefYetkili) return hata("korunan_hesap");
      return await yonetimCagir(this.#env, { islem: "hanciKontrol", kim, hedef: hedef ?? "", zaman: simdi });
    } catch {
      return hata("sunucu_hatasi");
    }
  }

  /**
   * Boş masaya NPC müdavimler (src/han/npc-mudavim.ts): dilim başına yerleşime en çok bir kez sorulur (başarısızlıkta
   * NPC_HATA_BEKLE_MS beklenir); masada eşik kadar oyuncu oturuyorsa hiç sorulmaz. Liste yalnız bellektedir.
   */
  async #npcAl(masa: string, simdi: number): Promise<readonly NpcMudavim[]> {
    const dilim = npcDilimi(simdi);
    if (this.#npc?.dilim === dilim) return this.#npc.liste;
    if (this.#npcHata > simdi) return this.#npc?.liste ?? [];
    const c = masaAdiCoz(masa);
    if (!c) return [];
    const oturan = oturanlar(kayitlar(this.#ctx.getWebSockets().map((w) => this.#sar(w)))).length;
    if (oturan >= npcEsigi(c.no === SALON_NO)) return this.#npc?.liste ?? [];
    try {
      const r = await yerlesimCagir<{ npc: unknown }>(this.#env, { islem: "hanMudavim", yerlesim: c.yerlesim, hesapId: "", han: c.han, masa: c.no, dilim });
      if (r.ok) {
        this.#npc = { dilim, liste: npcListesiCoz(r.deger.npc, c.no === SALON_NO ? NPC_SALON_EN_COK : undefined) };
        return this.#npc.liste;
      }
    } catch {
      // aşağıda
    }
    this.#npcHata = simdi + NPC_HATA_BEKLE_MS;
    return this.#npc?.liste ?? [];
  }

  async #baglan(istek: Request): Promise<Response> {
    const bilet = biletCoz(istek.headers.get(BILET_BASLIGI));
    if (!bilet) return jsonYanit({ hata: "gecersiz_istek" }, HATA_DURUMU.gecersiz_istek);
    const b = await this.#baglam(bilet.masa, undefined, true);
    bayatKurulumTemizle(b);
    const atma = await this.#depo.al<number>(ATMA + bilet.plaka.hesap);
    const engel = baglanmaEngeli(b, bilet, atma);
    if (engel) {
      return jsonYanit(engel.bitis !== undefined ? { hata: engel.hata, bitis: engel.bitis } : { hata: engel.hata }, HATA_DURUMU[engel.hata]);
    }
    await this.#engelYaz(bilet.plaka.hesap, bilet.eg ?? []);
    const [istemci, sunucu] = this.#araclar.cift();
    this.#ctx.acceptWebSocket(sunucu);
    baglan(b, this.#sar(sunucu), bilet);
    await this.#bosalt();
    await this.#dolulukBildir(bilet.masa);
    await this.#vitrinBildir(bilet.masa);
    await this.#ozelBildir(bilet.masa);
    return this.#araclar.yukselt(istemci);
  }

  /**
   * Silinen hesap: açık soketler 4006 ile kapanır; şikâyet kanıtı, engel önbelleği ve depodaki kendi engel/atma kaydı
   * silinir, öteki hesapların engel listelerinden de düşer. Tekrar güvenli.
   */
  async #hesapSilindi(b: MasaBaglami, hesap: string): Promise<boolean> {
    if (typeof hesap !== "string" || !hesap) return false;
    const cikti = hesabiCikar(b, hesap, KAPANIS.hesapSilindi, "hesap_silindi");
    const oz = b.ayar.oz;
    if (b.ayar.davet?.includes(hesap) || oz) {
      const davet = b.ayar.davet?.filter((h) => h !== hesap);
      this.#ayarYaz({
        ...b.ayar,
        ...(davet ? { davet } : {}),
        ...(oz ? { oz: { ...oz, ...(oz.h === hesap ? { h: "", ad: "" } : {}), ...(oz.od ? { od: oz.od.filter((h) => h !== hesap) } : {}), ...(oz.ist ? { ist: oz.ist.filter((x) => x.hesap !== hesap) } : {}), ...(oz.rd ? { rd: oz.rd.filter((h) => h !== hesap) } : {}) } } : {}),
      });
    }
    this.#kanit.delete(hesap);
    this.#hizIzi.delete(hesap);
    this.#engeller.delete(hesap);
    for (const [h, l] of this.#engeller) if (l?.includes(hesap)) this.#engeller.set(h, l.filter((x) => x !== hesap));
    await this.#depo.sil([ENGEL_ANAHTARI + hesap, ATMA + hesap]);
    const liste = this.#ctx.storage.list?.bind(this.#ctx.storage);
    if (liste) {
      let sonra: string | undefined;
      for (;;) {
        const sayfa = await liste<string[]>({ prefix: ENGEL_ANAHTARI, limit: 128, ...(sonra ? { startAfter: sonra } : {}) });
        const koy: Record<string, string[]> = {};
        const sil: string[] = [];
        for (const [a, l] of sayfa) {
          sonra = a;
          if (!Array.isArray(l) || !l.includes(hesap)) continue;
          const yeni = l.filter((x) => x !== hesap);
          if (yeni.length) koy[a] = yeni;
          else sil.push(a);
        }
        if (Object.keys(koy).length) await this.#depo.koy(koy);
        if (sil.length) await this.#depo.sil(sil);
        if (sayfa.size < 128) break;
      }
    }
    return cikti;
  }

  async #engelYaz(hesap: string, liste: readonly string[]): Promise<void> {
    this.#engeller.set(hesap, liste);
    if (liste.length) await this.#depo.koy({ [ENGEL_ANAHTARI + hesap]: liste });
    else await this.#depo.sil([ENGEL_ANAHTARI + hesap]);
  }

  async #isle(ileti: MasaIleti): Promise<Sonuc<unknown>> {
    const b = await this.#baglam(ileti.masa);
    switch (ileti.islem) {
      case "ozet":
        bayatKurulumTemizle(b);
        return basarili(ozet(ileti.no, kayitlar(b.soketler), b.ayar));
      case "salonKisileri": {
        // İstemci takma kimlik yollar; yalnız şu an içeride olan ve engelli olmayanlar çözülür.
        const icerde = new Set(kayitlar(b.soketler).map((r) => r.ek.h));
        const hesaplar: string[] = [];
        for (const ham of ileti.hedefler.slice(0, DAVET_EN_COK)) {
          const h = this.#gercek(ham, b);
          if (h !== ileti.hesap && icerde.has(h) && !(await b.engelliMi(h, ileti.hesap)) && !(await b.engelliMi(ileti.hesap, h))) hesaplar.push(h);
        }
        return basarili({ hesaplar });
      }
      case "masaKur":
        return masaKur(b, ileti.hesap, ileti.davet, ileti.oz);
      case "masaBirak":
        masaBirak(b, ileti.hesap, ileti.kurNo);
        return basarili({});
      case "yerIste": {
        bayatKurulumTemizle(b);
        const bitis = await this.#depo.al<number>(ATMA + ileti.hesap);
        if (bitis !== undefined && bitis > b.simdi) return { ok: false, hata: "atildi", bitis };
        const tum = kayitlar(b.soketler);
        const sahip = b.ayar.oz?.h;
        const engelli = sahip !== undefined && ((await b.engelliMi(sahip, ileti.hesap)) || (await b.engelliMi(ileti.hesap, sahip)));
        const r = yerIste(b.ayar, oturanlar(tum).length > 0, ileti.hesap, ileti.ad, engelli);
        if (!r.ok) return r;
        if (r.deger.ayar) {
          b.ayar = r.deger.ayar;
          b.ayarYaz(b.ayar);
          for (const k of tum) k.soket.gonder({ t: "durum", masa: gorunum(b.no, tum, b.ayar, b.npc) });
        }
        return basarili({});
      }
      case "ozelMasa": {
        const kayit = await this.#satirAl();
        if (!satirUygula(kayit, ileti.no, ileti.satir, ileti.z)) return basarili({});
        if (Object.keys(kayit).length) await this.#depo.koy({ [OZEL_SATIRLAR]: kayit });
        else await this.#depo.sil([OZEL_SATIRLAR]);
        const son: SunucuIletisi = { t: "ozelMasalar", liste: satirListesi(kayit, b.simdi) };
        for (const r of kayitlar(b.soketler)) r.soket.gonder(son);
        return basarili({});
      }
      case "masayaCagir": {
        const r = masayaCagir(b, ileti.hesap, ileti.davet);
        if (!r.ok) return r;
        const oz = b.ayar.oz;
        const ad = b.soketler.map((s) => s.ek()).find((e) => e?.h === ileti.hesap)?.a;
        return basarili({ ...r.deger, ...(ad ? { ad } : {}), ...(oz?.pay ? { pay: sonrakiPay(oz.u, oz.pay, oz.tp ?? 0) } : {}) });
      }
      case "masaDaveti":
        return basarili({ ulasan: await masaDavetiIlet(b, ileti.hesap, ileti.no, ileti.hedefler, ileti) });
      case "eylem": {
        // Söz, ittifak, meydan okuma kasabaya duyurulur; gizli odadan dışarı bir şey çıkmaz.
        if (b.ayar.oz?.gizli) return hata("gizli_oda");
        const tum = kayitlar(b.soketler);
        const yapan = tum.find((r) => r.ek.h === ileti.hesap);
        const girdi = ileti.girdi.hedef ? { ...ileti.girdi, hedef: this.#gercek(ileti.girdi.hedef, b) } : ileti.girdi;
        const sonuc = await eylemUygula(this.#depo, ileti.hesap, girdi, {
          masa: ileti.masa,
          oturanlar: oturanlar(tum),
          ...(yapan?.ek.yt.susturma ? { susturma: yapan.ek.yt.susturma } : {}),
          ayar: b.ayar,
          simdi: b.simdi,
          engelliMi: b.engelliMi,
        });
        if (!sonuc.ok) return sonuc;
        if (sonuc.deger.yeni) for (const r of kayitlar(b.soketler)) r.soket.gonder({ t: "olay", olay: sonuc.deger.olay });
        return basarili({ olay: sonuc.deger.olay });
      }
      case "cikar":
        return basarili({ cikti: hesabiCikar(b, ileti.hesap, KAPANIS.baskaMasa, "baska_masa") });
      case "hesapSilindi":
        return basarili({ cikti: await this.#hesapSilindi(b, ileti.hesap) });
      case "oturumKapandi":
        return basarili({ cikti: hesabiCikar(b, ileti.hesap, KAPANIS.oturumKapandi, "oturum_kapandi") });
      case "yaptirim":
        yaptirimGuncelle(b, ileti.hesap, ileti.durum ?? {});
        return basarili({});
      case "ikramKontrol": {
        const tum = kayitlar(b.soketler);
        const veren = tum.find((r) => r.ek.h === ileti.hesap);
        // Salonda dinleyen de ikram ve armağan verir; masada yalnız oturan.
        if (!veren || (veren.ek.k === null && b.no !== SALON_NO)) return hata("oturmuyor");
        if (surer(veren.ek.yt.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: veren.ek.yt.susturma.bitis };
        const hedef = this.#gercek(ileti.hedef, b);
        if (!tum.some((r) => r.ek.h === hedef)) return hata("hedef_masada_degil");
        if (await b.engelliMi(hedef, ileti.hesap)) return hata("engelli");
        return basarili(b.ayar.oz?.gizli ? { gizli: true } : {});
      }
      case "ziyafetKontrol": {
        if (b.ayar.oz?.gizli) return hata("gizli_oda");
        const tum = kayitlar(b.soketler);
        const veren = tum.find((r) => r.ek.h === ileti.hesap);
        if (!veren || veren.ek.k === null) return hata("oturmuyor");
        if (surer(veren.ek.yt.susturma, b.simdi)) return { ok: false, hata: "susturuldu", bitis: veren.ek.yt.susturma.bitis };
        return basarili({ oturanlar: oturanlar(tum).map((o) => o.hesap) });
      }
      case "engel":
        await this.#engelYaz(ileti.hesap, engelListesiCoz(ileti.liste));
        return basarili({});
      case "ses":
        return sesIsle(b, this.#realtime(), ileti.hesap, ileti.alt, ileti.govde);
      case "anons":
        // Engelleyen görmez: verenle ya da alanla (iki yönde) engelli olana anons gitmez.
        for (const r of kayitlar(b.soketler)) {
          let engel = false;
          for (const h of [ileti.anons.kim, ileti.anons.hedef]) {
            if (!h || h === r.ek.h) continue;
            if ((await b.engelliMi(r.ek.h, h)) || (await b.engelliMi(h, r.ek.h))) engel = true;
          }
          if (!engel) r.soket.gonder({ t: "anons", anons: ileti.anons });
        }
        return basarili({});
      default:
        return hata("gecersiz_istek");
    }
  }
}
