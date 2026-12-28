// HesapDO: Google `sub` başına bir örnek. Hesap, profil, yerleşim işaretçisi, istekNo defteri (tekrar güvenliği)
// ve hız sınırı. Yerleşim uçları buradan oyuncunun YerlesimDO'suna iletilir (hız sınırı burada uygulanır).
// Yaptırım: YonetimDO'nun yazdığı etkin özet burada her iletiden önce uygulanır (giriş hariç).
// İnce sarmalayıcıdır; kurallar mantik.ts ve yonetim/yaptirim.ts'dedir.

import { TAKMA_DESENI } from "./takma.ts";
import { doDepo, type Depo } from "./depo.ts";
import { dunyaCagir, hesapCagir, iletiOku, jsonYanit, yerlesimCagir, yonetimCagir } from "./ic.ts";
import { girisKaydet, hesapKaydi, hizKontrol, istekNoCoz, profilGetir, profilOlustur, sakinKaydi, yerlesimeIlet, HIZ_SINIRI, SES_HIZ_SINIRI, type HizDurumu, type YerlesimIstegi } from "./mantik.ts";
import { basarili, hata, type Env, type HesapIleti, type HesapYaptirimi, type Profil, type Sonuc, type YerlesimIleti } from "./tipler.ts";
import type { MasaIleti } from "./han/tipler.ts";
import { uzaklastirmaBilgisi, yaptirimEngeli } from "./yonetim/yaptirim.ts";
import { SON_MASA, engeliMasayaBildir, hanEylemi, hanIkrami, hanMasasiKur, hanPanoYaz, hanYerIste, hanZiyafeti, hanListesi, hanSesi, masaBileti, yaptirimiMasayaBildir, type HanHesapBaglami } from "./han/hesap-kopru.ts";
import { masaCagir } from "./han/ic.ts";
import { ikramOdeyici } from "./han/yerlesim-kopru.ts";
import * as debdebe from "./debdebe/hesap.ts";
import { yapilandirilmamisDogrulayici, type MakbuzDogrulayici } from "./debdebe/makbuz.ts";
import { SEZON_KAYNAK_PUANI } from "./debdebe/sezon.ts";
import { siyasetHaberleri, siyasetOku, siyasetYaz, siyasetYoklama } from "./siyaset/hesap-kopru.ts";
import { adiTazele, ARAMA_DAKIKA_SINIRI, benimNumaram, oyuncuAra, oyuncuSayfasi, type KunyeBaglami } from "./kunye/hesap.ts";
import { KUME_IZI, kumeIziEsitle, kumeIziKaydet, type KumeIziKaydi } from "./kume-izi.ts";
import { anonKimlik, silinmisMi, silmeGovdesiCoz, silmeSurecineKat, VERI_DOKUM_ARALIK_MS, type SilmeIzi, type SilmeSonucu, type SilmeSureci } from "./hesap/silme.ts";
import { onayAlaniVar, onayCoz, onayDurumu, type OnayKaydi } from "./hesap/onay.ts";
import { isletmeCagir } from "./ic.ts";
import { emanetCek, emanetOnizle, GOC_IS, gocBaslat, gocOnizle, gocSiyasetKapilari, gocSurdur, type GocBaglami } from "./goc-hesap.ts";

/** Göç işi beklerken de çalışan uçlar (yerleşime gitmeyen ya da işi kendisi sürdürenler). */
const GOC_SIRASINDA_SERBEST: ReadonlySet<string> = new Set(["giris", "profil", "profilOlustur", "duyurular", "davetOlustur", "davetCoz", "goc", "gocOnizle", "onay", "hesapVeri"]);

const YAPTIRIM = "yaptirim";
const OTURUM_SURUMU = "oturumSurumu";
/** Koşul onayı (src/hesap/onay.ts). */
const ONAY = "onay";
/** Hesap silindikten sonra kalan tek iz (kişisel veri yok; src/hesap/silme.ts). */
const SILINDI = "silindi";
/** Yarıda kalan silmenin süreç kaydı (src/hesap/silme.ts SilmeSureci). */
const SILME_SURUYOR = "silmeSuruyor";
/** [PARAMETRE] Yönetim parametrelerinin (hız sınırı) HesapDO belleğinde tutulduğu süre. */
export const PARAMETRE_ONBELLEK_MS = 60_000;

export class HesapDO {
  readonly #depo: Depo;
  readonly #depolama: DurableObjectStorage;
  readonly #env: Env;
  /** Veri dökümünün son anı (bellekte; dar hız sınırı). */
  #sonDokum = 0;
  /** Bellekte tutulur: örnek uykuya geçince sıfırlanması zararsızdır, depolamaya yazım harcamaz. */
  #hiz: HizDurumu | undefined;
  #sesHiz: HizDurumu | undefined;
  /** Künye arama/sayfa uçlarının ayrı, dar dakikalık kovası (bellekte; günlük tavanlar depoda). */
  #aramaHiz: HizDurumu | undefined;
  /** Yaptırım özeti önbelleği: bu örnek tek yazandır, bu yüzden tutarlıdır. null = yok. */
  #yaptirim: HesapYaptirimi | null | undefined;
  /** Etkin hız sınırı önbelleği (YonetimDO'dan; erişilemezse varsayılan). Bellekte, kısa süreli. */
  #parametre: { sinir: number; son: number } | undefined;
  /** Oturum sürümü önbelleği: bu örnek tek yazandır. */
  #oturumSurumu: number | undefined;

  readonly #dogrulayici: MakbuzDogrulayici;
  /**
   * İstek sırası (17 Kasım denetimi S3; bolge-do.ts kalıbı): göç ve öteki yazmalar await noktalarında iç içe geçmez.
   * Hız sınırı ve iç iletiler (yaptırım, Debdebe rozeti/iadesi, masadan gelen şikâyet) sıraya girmez: başka DO kendi
   * sırasında bu hesabı beklerken karşılıklı kilitlenme olmasın.
   */
  #sira: Promise<unknown> = Promise.resolve();

  #sirayla<T>(is: () => Promise<T>): Promise<T> {
    const p = this.#sira.then(is, is);
    this.#sira = p.catch(() => undefined);
    return p;
  }

  /** `secenek.dogrulayici`: yalnız testte sahte mağaza doğrulayıcısı; üretimde mağaza bağlantısı (yapılandırılmamış). */
  constructor(ctx: DurableObjectState, env: Env, secenek: { dogrulayici?: MakbuzDogrulayici } = {}) {
    this.#depo = doDepo(ctx.storage);
    this.#depolama = ctx.storage;
    this.#env = env;
    this.#dogrulayici = secenek.dogrulayici ?? yapilandirilmamisDogrulayici;
  }

  /** Yalnız bekleyen mağaza onayları için kurulur (Google 3 günde onaylanmayan satın almayı iade eder). */
  async alarm(): Promise<void> {
    await this.#sirayla(() => debdebe.onaylariIsle(this.#debdebe("", Date.now())));
  }

  async fetch(istek: Request): Promise<Response> {
    const ileti = await iletiOku<HesapIleti>(istek);
    if (!ileti) return jsonYanit(hata("gecersiz_istek"));
    const simdi = Date.now();
    // Yönetimin iç yazımı oyuncunun hız sınırına takılmaz.
    if (ileti.islem === "yaptirimYaz") return jsonYanit(await this.#yaptirimYaz(ileti.durum, ileti.hesapId));
    // Yönetimden hesap silme (iç ileti; YonetimDO yetkiyi denetlemiştir): sıraya girer, hız sınırına takılmaz.
    if (ileti.islem === "hesapSilYonetim") return jsonYanit(await this.#sirayla(() => this.#silmeYurut(ileti.hesapId, Date.now())));
    // Yönetim oyuncu ayrıntısı (salt okuma): hesap kaydı, oturum sürümü ve etkin yaptırım özeti.
    if (ileti.islem === "yonetimOzet") {
      const k = await hesapKaydi(this.#depo);
      if (!k) return jsonYanit(hata("hesap_yok"));
      return jsonYanit(basarili({ olusturma: k.olusturma, sonGiris: k.sonGiris ?? null, oturumSurumu: await this.#oturumSurumuOku(), yaptirim: (await this.#yaptirimDurumu()) ?? {} }));
    }
    // Debdebe iç iletileri (başka HesapDO ya da YonetimDO): hız sınırı ve yaptırım uygulanmaz.
    if (ileti.islem === "debdebeRozet") return jsonYanit(await debdebe.rozetAl(this.#depo, ileti.rozet));
    if (ileti.islem === "debdebeRozetSil") return jsonYanit(await debdebe.rozetKaldir(this.#depo, ileti.id));
    if (ileti.islem === "debdebeArmaganGeri") return jsonYanit(await debdebe.armaganGeriYerel(this.#debdebe(ileti.hesapId, simdi), ileti.govde));
    if (ileti.islem === "debdebeGorunum") return jsonYanit(await debdebe.gorunumVer(this.#depo, simdi));
    if (ileti.islem === "debdebeIade") return jsonYanit(await debdebe.iadeIsle(this.#debdebe(ileti.hesapId, simdi), ileti.islemKimligi));
    // Hız sınırı, YonetimDO'ya gitmeden önce bellekteki son bilinen sınırla uygulanır (reddedilen istek
    // tek YonetimDO'ya yük bindirmez). Önbellek eskiyse yalnız geçen istek parametreyi tazeler.
    if (ileti.islem === "hanSes") {
      const ses = hizKontrol(this.#sesHiz, simdi, SES_HIZ_SINIRI);
      this.#sesHiz = ses.durum;
      if (!ses.izin) return jsonYanit(hata("hiz_siniri"));
    } else {
      const hiz = hizKontrol(this.#hiz, simdi, this.#parametre?.sinir ?? HIZ_SINIRI);
      this.#hiz = hiz.durum;
      if (!hiz.izin) return jsonYanit(hata("hiz_siniri"));
    }
    if (ileti.islem === "sikayet") return this.#istekIsle(ileti, simdi);
    return this.#sirayla(() => this.#istekIsle(ileti, simdi));
  }

  async #istekIsle(ileti: HesapIleti, simdi: number): Promise<Response> {
    if (!this.#parametre || this.#parametre.son <= simdi) await this.#parametreTazele(simdi);
    // Silinmiş hesap: aynı istekNo'yla gelen tekrar (yanıtı kaybolmuş istemci) aynı sonucu alır; eski belirteç düşmüştür.
    if (ileti.islem === "hesapSil") {
      const iz = await this.#depo.al<SilmeIzi>(SILINDI);
      const g = silmeGovdesiCoz(ileti.govde);
      if (iz && g.ok && iz.n === g.deger.istekNo && !(await hesapKaydi(this.#depo))) return jsonYanit(basarili<SilmeSonucu>({ silindi: true, zaman: iz.z }));
    }
    if (typeof ileti.oturumSurumu === "number" && ileti.oturumSurumu !== (await this.#oturumSurumuOku())) {
      return jsonYanit(hata("oturum_gecersiz"));
    }
    if (ileti.islem === "oturumlariKapat") return jsonYanit(await this.#oturumlariKapat(ileti.hesapId));
    const yaptirim = await this.#yaptirimDurumu();
    const engel = yaptirimEngeli(yaptirim, ileti.islem, simdi);
    if (engel) return jsonYanit(engel);
    if (ileti.islem === "giris") {
      if (ileti.yeniYasak && !(await hesapKaydi(this.#depo))) return jsonYanit(hata("hesap_yok"));
      const g = await girisKaydet(this.#depo, ileti.hesapId, ileti.sub, simdi);
      await this.#kumeIzi(ileti.hesapId, ileti.iz);
      await this.#numaraHazirla(ileti.hesapId, simdi);
      const uzak = uzaklastirmaBilgisi(yaptirim, simdi);
      const surum = await this.#oturumSurumuOku();
      const onay = onayDurumu(await this.#depo.al<OnayKaydi>(ONAY));
      return jsonYanit(basarili({ ...g, ...(uzak ? { uzaklastirma: uzak } : {}), ...(surum > 0 ? { oturumSurumu: surum } : {}), ...(g.profilVar && !onay.gecerli ? { onayGerekli: true } : {}) }));
    }
    const sonuc = await this.#isle(ileti, simdi);
    // Sezon Defteri: başarılı oyun yazması oynayarak ilerletir (günlük tavan, istekNo izi; yalnız kozmetik ödül).
    if (sonuc.ok && "govde" in ileti && Object.hasOwn(SEZON_KAYNAK_PUANI, ileti.islem)) {
      try {
        await debdebe.sezonaYaz(this.#depo, simdi, ileti.islem, ileti.govde);
      } catch {
        // en iyi çaba
      }
    }
    return jsonYanit(sonuc);
  }

  /** Oyuncu numarası tembel üretilir (ilk giriş, profil kurulumu); en iyi çaba: hata girişi bozmaz. */
  /** B3: girişin küme izini (tuzlu özetler) kaydeder ve karaktere yazdırır; en iyi çaba (giriş bundan düşmez). */
  async #kumeIzi(hesapId: string, iz?: unknown): Promise<void> {
    try {
      await kumeIziKaydet(this.#depo, iz);
      await kumeIziEsitle(this.#depo, hesapId, (i) => yerlesimCagir(this.#env, i));
    } catch {
      // en iyi çaba
    }
    await debdebe.gorunusEsitle(this.#debdebe(hesapId, Date.now()));
  }

  async #numaraHazirla(hesapId: string, simdi: number, tazele = false): Promise<void> {
    try {
      const b = this.#kunye(hesapId, simdi);
      // Profil numaradan sonra kurulduysa dünya kaydı adı dizine de sokar (numaraAl tekrar güvenlidir).
      if (tazele) await b.dunya({ islem: "numaraAl", hesapId });
      await benimNumaram(b);
    } catch {
      // en iyi çaba: numara ilk `GET /v1/numara`da yine üretilir
    }
  }

  #kunye(hesapId: string, simdi: number): KunyeBaglami {
    const env = this.#env;
    return { depo: this.#depo, hesapId, simdi, dunya: (i) => dunyaCagir(env, i), yerlesim: (i) => yerlesimCagir(env, i) };
  }

  /** Künye arama kovası: genel hız sınırına ek olarak dakikada ARAMA_DAKIKA_SINIRI. */
  #aramaIzni(simdi: number): boolean {
    const r = hizKontrol(this.#aramaHiz, simdi, ARAMA_DAKIKA_SINIRI);
    this.#aramaHiz = r.durum;
    return r.izin;
  }

  #debdebe(hesapId: string, simdi: number): debdebe.DebdebeBaglami {
    const env = this.#env;
    return {
      depo: this.#depo,
      hesapId,
      simdi,
      acik: env.DEBDEBE_ACIK === "1",
      testMakbuz: env.DEBDEBE_TEST_MAKBUZ === "1",
      dogrulayici: this.#dogrulayici,
      defter: (kayit) => yonetimCagir(env, { islem: "debdebeKayit", kayit }),
      yerlesime: (i) => this.#yerlesime(i),
      yerlesimeDogrudan: (yerlesim, i) => yerlesimCagir(env, { ...i, yerlesim } as YerlesimIleti),
      hesaba: (hedef, i) => hesapCagir(env, hedef, i),
      levhaya: (yazim) => dunyaCagir(env, { islem: "levhaYaz", yazim }),
      levhaGetir: (beylik) => dunyaCagir(env, { islem: "levhaOku", beylik }),
      onayZamanla: async (an) => {
        const mevcut = await this.#depolama.getAlarm();
        if (mevcut === null || mevcut > an) await this.#depolama.setAlarm(an);
      },
      ...(env.MASA ? { masaCagir: (ad: string, i: MasaIleti) => masaCagir(env, ad, i) } : {}),
    };
  }

  async #parametreTazele(simdi: number): Promise<void> {
    let sinir = HIZ_SINIRI;
    try {
      const calisma = await yonetimCagir(this.#env, { islem: "parametrelerCalisma" });
      if (calisma.ok && typeof calisma.deger === "object" && calisma.deger !== null) {
        const etkinSinir = (calisma.deger as Record<string, unknown>).HIZ_SINIRI;
        if (typeof etkinSinir === "number") sinir = etkinSinir;
      }
    } catch {
      // Yönetim DO erişilemezse hesap varsayılan hız sınırını kullanır (aynı süre önbelleklenir).
    }
    this.#parametre = { sinir, son: simdi + PARAMETRE_ONBELLEK_MS };
  }

  async #oturumSurumuOku(): Promise<number> {
    if (this.#oturumSurumu === undefined) {
      const d = await this.#depo.al<number>(OTURUM_SURUMU);
      this.#oturumSurumu = typeof d === "number" && Number.isSafeInteger(d) && d >= 0 ? d : 0;
    }
    return this.#oturumSurumu;
  }

  /** Bütün oturumları kapatır: sürüm artar, eski sürümü taşıyan her belirteç reddedilir (çağıranınki dahil). */
  async #oturumlariKapat(hesapId: string): Promise<Sonuc<{ kapatildi: true }>> {
    if (!(await hesapKaydi(this.#depo))) return hata("hesap_yok");
    const yeni = (await this.#oturumSurumuOku()) + 1;
    await this.#depo.koy({ [OTURUM_SURUMU]: yeni });
    this.#oturumSurumu = yeni;
    // Güvenlik D1: açık masa soketi de düşer (çalınmış belirteçle bağlanan kişi kopana dek konuşamasın). En iyi çaba:
    // masa yanıt vermese de yeni bağlantı eski belirteçle bilet alamaz.
    const masa = await this.#depo.al<string>(SON_MASA);
    if (masa && this.#env.MASA) await masaCagir(this.#env, masa, { islem: "oturumKapandi", masa, hesap: hesapId }).catch(() => null);
    return basarili({ kapatildi: true });
  }

  #onayZorunlu(): boolean {
    return this.#env.ONAY_ZORUNLU === "1";
  }

  /** POST /v1/onay {onay, istekNo}: güncel koşulları kabul. Tekrar güvenli. */
  async #onayYaz(govde: unknown, simdi: number): Promise<Sonuc<unknown>> {
    const no = istekNoCoz(govde);
    if (!no.ok) return no;
    if (!(await hesapKaydi(this.#depo))) return hata("hesap_yok");
    const onceki = await this.#depo.al<OnayKaydi>(ONAY);
    const o = onayCoz(govde, simdi);
    if (!o.ok) return o;
    if (onceki?.s !== o.deger.s) await this.#depo.koy({ [ONAY]: o.deger });
    return basarili({ onay: onayDurumu(onceki?.s === o.deger.s ? onceki : o.deger) });
  }

  /** GET /v1/hesap/veri: oyuncunun kendi verisinin dökümü (KVKK/GDPR erişim hakkı). Dakikada bir. */
  async #veriDokumu(hesapId: string, simdi: number): Promise<Sonuc<unknown>> {
    if (simdi - this.#sonDokum < VERI_DOKUM_ARALIK_MS) return hata("hiz_siniri");
    const k = await hesapKaydi(this.#depo);
    if (!k) return hata("hesap_yok");
    this.#sonDokum = simdi;
    const profil = await this.#depo.al<Profil>("profil");
    const onay = await this.#depo.al<OnayKaydi>(ONAY);
    let numara: number | null = null;
    try {
      const n = await benimNumaram(this.#kunye(hesapId, simdi));
      if (n.ok) numara = (n.deger as { numara: number }).numara;
    } catch {
      // en iyi çaba
    }
    let karakter: unknown = null;
    if (profil) {
      const d = await this.#yerlesime({ islem: "durum", hesapId, dil: "tr" }).catch(() => null);
      if (d?.ok) karakter = d.deger;
    }
    return basarili({
      surum: 1,
      zaman: simdi,
      hesap: { olusturma: k.olusturma, sonGiris: k.sonGiris ?? null, girisYontemi: k.sub.startsWith("test:") ? "test" : "google" },
      profil: profil ?? null,
      numara,
      // Eski kayıtta kalmış doğum yılı oyunda kullanılmaz; döküm saklananı eksiksiz gösterir.
      onay: onay ? { kosulSurumu: onay.s, zaman: onay.z, ...(typeof onay.y === "number" ? { dogumYili: onay.y } : {}) } : null,
      yaptirim: (await this.#yaptirimDurumu()) ?? {},
      karakter,
    });
  }

  /**
   * Hesap silme (src/hesap/silme.ts). Sıra: süreç kaydı → yerleşim(ler) → işletmeler → dünya kaydı → yönetim kayıtları →
   * açık masa soketi → yerel silme. Her uzak adım tekrar güvenlidir; biri düşerse yerel veri silinmez, aynı istek yeniden
   * denenebilir. Süreç kaydı (`silmeSuruyor`) ilk denemenin başında yazılır: yeniden denemeler aynı `anon`u ve ilk
   * denemede toplanan adları/işletmeleri kullanır, böylece DO'lar arasında iki ayrı anon ya da adı silinmemiş kalıntı
   * oluşmaz. Sonunda yalnız kişisel veri taşımayan iz ve artırılmış oturum sürümü kalır (bütün belirteçler düşer).
   */
  async #silmeYurut(hesapId: string, simdi: number, istekNo?: string): Promise<Sonuc<SilmeSonucu>> {
    if (!(await hesapKaydi(this.#depo))) return hata("hesap_yok");
    const env = this.#env;
    const profil = await this.#depo.al<Profil>("profil");
    const kayitli = await this.#depo.al<SilmeSureci>(SILME_SURUYOR);
    let surec: SilmeSureci = kayitli && silinmisMi(kayitli.anon) ? kayitli : { anon: anonKimlik(), adlar: {}, gecmis: [], isletmeler: {} };
    if (!kayitli) await this.#depo.koy({ [SILME_SURUYOR]: surec });
    const anon = surec.anon;
    if (profil) {
      type YerSilme = { gecmis: string[]; isletmeler: string[]; adlar: Record<string, string> };
      const yerlesimSil = async (y: string): Promise<boolean> => {
        const r = await yerlesimCagir<YerSilme>(env, { islem: "hesapSil", yerlesim: y, hesapId, anon }).catch(() => null);
        if (!r?.ok) return false;
        surec = silmeSurecineKat(surec, y, r.deger);
        await this.#depo.koy({ [SILME_SURUYOR]: surec });
        return true;
      };
      if (!(await yerlesimSil(profil.yerlesim))) return hata("sunucu_hatasi");
      for (const y of surec.gecmis) {
        if (y === profil.yerlesim) continue;
        if (!(await yerlesimSil(y))) return hata("sunucu_hatasi");
      }
      if (env.ISLETME) {
        for (const [y, liste] of Object.entries(surec.isletmeler)) {
          for (const isletme of liste) {
            const i = await isletmeCagir(env, { islem: "kimliksizlestir", isletme, hesapId, anon, adlar: surec.adlar[y] ?? {} }).catch(() => null);
            if (!i?.ok) return hata("sunucu_hatasi");
          }
        }
      }
    }
    const d = await dunyaCagir(env, { islem: "hesapSil", hesapId, anon }).catch(() => null);
    if (!d?.ok) return hata("sunucu_hatasi");
    const y = await yonetimCagir(env, { islem: "hesapSilindi", hesapId, anon }).catch(() => null);
    if (!y?.ok) return hata("sunucu_hatasi");
    // Açık masa soketi: "çıkar" iletisi, masa önbelleklerinden (kanıt, engel) temizlik. Masa yanıt vermezse yeniden denenir.
    const masa = await this.#depo.al<string>(SON_MASA);
    if (masa && env.MASA) {
      const m = await masaCagir(env, masa, { islem: "hesapSilindi", masa, hesap: hesapId }).catch(() => null);
      if (!m?.ok) return hata("sunucu_hatasi");
    }
    // Yerel silme: bütün anahtarlar (süreç kaydı dahil); ardından yalnız iz ve oturum sürümü.
    const surum = (await this.#oturumSurumuOku()) + 1;
    await this.#hepsiniSil();
    const iz: SilmeIzi = { z: simdi, ...(istekNo ? { n: istekNo } : {}) };
    await this.#depo.koy({ [SILINDI]: iz, [OTURUM_SURUMU]: surum });
    this.#oturumSurumu = surum;
    this.#yaptirim = null;
    return basarili({ silindi: true, zaman: simdi });
  }

  async #hepsiniSil(): Promise<void> {
    const s = this.#depolama as DurableObjectStorage & { deleteAll?: () => Promise<void> };
    if (typeof s.deleteAll === "function") {
      await s.deleteAll();
      return;
    }
    if (!s.list) return;
    for (;;) {
      const sayfa = await s.list({ limit: 128 });
      if (sayfa.size === 0) break;
      await s.delete([...sayfa.keys()]);
    }
  }

  async #yaptirimDurumu(): Promise<HesapYaptirimi | undefined> {
    if (this.#yaptirim === undefined) this.#yaptirim = (await this.#depo.al<HesapYaptirimi>(YAPTIRIM)) ?? null;
    return this.#yaptirim ?? undefined;
  }

  async #yaptirimYaz(durum: unknown, hesapId: string): Promise<Sonuc<unknown>> {
    if (typeof durum !== "object" || durum === null) return hata("gecersiz_istek");
    if (!(await hesapKaydi(this.#depo))) return hata("hesap_yok");
    const d = durum as HesapYaptirimi;
    const temiz: HesapYaptirimi = {
      ...(d.uzaklastirma ? { uzaklastirma: { bitis: d.uzaklastirma.bitis ?? null } } : {}),
      ...(d.susturma ? { susturma: { bitis: d.susturma.bitis ?? null } } : {}),
    };
    await this.#depo.koy({ [YAPTIRIM]: temiz });
    this.#yaptirim = temiz;
    if (this.#env.MASA) await yaptirimiMasayaBildir({ depo: this.#depo, hesapId, masaCagir: (ad, i) => masaCagir(this.#env, ad, i) }, temiz);
    return basarili(temiz);
  }

  async #isle(ileti: HesapIleti, simdi: number): Promise<Sonuc<unknown>> {
    // Göç (D1): yarım kalmış iş önce sürdürülür; hâlâ bekliyorsa yerleşime giden uçlar `goc_suruyor` döner.
    if (!GOC_SIRASINDA_SERBEST.has(ileti.islem) && (await this.#depo.al(GOC_IS))) {
      const r = await gocSurdur(this.#goc(ileti.hesapId, simdi));
      if (r.durum === "bekliyor") return hata("goc_suruyor");
    }
    switch (ileti.islem) {
      case "goc":
        return gocBaslat(this.#goc(ileti.hesapId, simdi), ileti.govde);
      case "gocOnizle":
        return gocOnizle(this.#goc(ileti.hesapId, simdi), ileti.hedef);
      case "gocEmanetOnizle":
        return emanetOnizle(this.#goc(ileti.hesapId, simdi));
      case "gocEmanet":
        return emanetCek(this.#goc(ileti.hesapId, simdi), ileti.govde);
      case "giris": {
        const g = await girisKaydet(this.#depo, ileti.hesapId, ileti.sub, simdi);
        await this.#kumeIzi(ileti.hesapId, ileti.iz);
        return basarili(g);
      }
      case "sikayet":
        // Şikayet eden kayıtlı oyuncu olmalıdır; kurallar YonetimDO'da.
        {
          const profil = await profilGetir(this.#depo);
          if (!profil.ok) return profil;
        }
        // D6: şikâyetçinin küme izi (tuzlu IP özetleri) YonetimDO'nun küme başına günlük sınırı için gider.
        const kume = (await this.#depo.al<KumeIziKaydi>(KUME_IZI))?.iz ?? [];
        {
          // Profil yerel oyuncu kimliği (`o12`), han masası takma kimlik verir: şikayet edenin yerleşiminde hesap kimliğine çözülür.
          // Hesap kimliği biçimi (eski) olduğu gibi geçer.
          const g = ileti.govde;
          // H10: ilan şikâyeti {ilan: "p12", neden, aciklama?, istekNo}: hedef ilanın sahibidir, ilan metni kayda girer.
          if (typeof g === "object" && g !== null && !Array.isArray(g) && typeof (g as { ilan?: unknown }).ilan === "string") {
            const r = await this.#yerlesime({ islem: "hanPanoIlan", hesapId: ileti.hesapId, ilan: (g as { ilan: string }).ilan });
            if (!r.ok) return r;
            const ilan = r.deger as { hesap: string; id: string; metin: string };
            return yonetimCagir(this.#env, { islem: "sikayetEkle", sikayetci: ileti.hesapId, kume, govde: { ...g, hedef: ilan.hesap }, ilan: { id: ilan.id, metin: ilan.metin } });
          }
          if (typeof g === "object" && g !== null && !Array.isArray(g) && typeof (g as { hedef?: unknown }).hedef === "string" && (/^o[1-9][0-9]{0,8}$/.test((g as { hedef: string }).hedef) || TAKMA_DESENI.test((g as { hedef: string }).hedef))) {
            const r = await this.#yerlesime({ islem: "sakinHesabi", hesapId: ileti.hesapId, hedef: (g as { hedef: string }).hedef });
            if (!r.ok) return r;
            return yonetimCagir(this.#env, { islem: "sikayetEkle", sikayetci: ileti.hesapId, kume, govde: { ...g, hedef: (r.deger as { hesap: string }).hesap }, ...(ileti.masa ? { masa: ileti.masa, ...(ileti.kanit ? { kanit: ileti.kanit } : {}) } : {}) });
          }
        }
        // H4: masadan gelen şikâyette masa kimliği (yalnız MasaDO koyar; istemci yolu bu alanı taşımaz).
        return yonetimCagir(this.#env, { islem: "sikayetEkle", sikayetci: ileti.hesapId, kume, govde: ileti.govde, ...(ileti.masa ? { masa: ileti.masa, ...(ileti.kanit ? { kanit: ileti.kanit } : {}) } : {}) });
      case "duyurular":
        return yonetimCagir(this.#env, { islem: "duyurular" });
      case "profil": {
        const p = await profilGetir(this.#depo);
        if (!p.ok) return p;
        return basarili({ ...p.deger, onay: onayDurumu(await this.#depo.al<OnayKaydi>(ONAY)) });
      }
      case "onay":
        return this.#onayYaz(ileti.govde, simdi);
      case "hesapSil": {
        const g = silmeGovdesiCoz(ileti.govde);
        if (!g.ok) return g;
        return this.#silmeYurut(ileti.hesapId, simdi, g.deger.istekNo);
      }
      case "hesapVeri":
        return this.#veriDokumu(ileti.hesapId, simdi);
      case "profilOlustur": {
        // Koşul onayı (ENGEL 4): zorunluysa ya da istemci gönderdiyse doğrulanır. Yaş sorulmaz.
        let onay: OnayKaydi | undefined;
        if (this.#onayZorunlu() || onayAlaniVar(ileti.govde)) {
          const o = onayCoz(ileti.govde, simdi);
          if (!o.ok) return o;
          onay = o.deger;
        }
        const r = await profilOlustur(
          this.#depo,
          ileti.hesapId,
          ileti.govde,
          (k) => dunyaCagir<Profil>(this.#env, { islem: "kayit", istek: k }),
          (p) => yerlesimCagir(this.#env, { islem: "sakinEkle", yerlesim: p.yerlesim, sakin: sakinKaydi(p) }),
        );
        if (r.ok) {
          if (onay && !(await this.#depo.al<OnayKaydi>(ONAY))) await this.#depo.koy({ [ONAY]: onay });
          await this.#numaraHazirla(ileti.hesapId, simdi, true);
          await this.#kumeIzi(ileti.hesapId);
        }
        return r.ok ? basarili({ ...r.deger, onay: onayDurumu(await this.#depo.al<OnayKaydi>(ONAY)) }) : r;
      }
      // Künye (src/kunye/hesap.ts): kendi numaran, arama, oyuncu sayfası
      case "numara":
        return benimNumaram(this.#kunye(ileti.hesapId, simdi));
      case "oyuncuAra":
        if (!this.#aramaIzni(simdi)) return hata("hiz_siniri");
        return oyuncuAra(this.#kunye(ileti.hesapId, simdi), { no: ileti.no ?? null, ad: ileti.ad ?? null, imlec: ileti.imlec ?? null });
      case "kunye":
        if (!this.#aramaIzni(simdi)) return hata("hiz_siniri");
        return oyuncuSayfasi(this.#kunye(ileti.hesapId, simdi), ileti.numara, ileti.dil);
      case "devir": {
        const r = await this.#yerlesime(ileti);
        // Vâris geçti: numara aynı kalır, ad dizini yeni karakterin adıyla tazelenir (en iyi çaba). Ölünün makamı
        // hemen düşer (zorlanmış yoklama; makam kişiye bağlıdır, vârise geçmez, seçim açılır).
        if (r.ok) {
          await adiTazele(this.#kunye(ileti.hesapId, simdi)).catch(() => undefined);
          await siyasetYoklama(this.#depo, this.#env, ileti.hesapId, simdi, (i) => yerlesimCagir(this.#env, i), true);
        }
        return r;
      }
      case "davetOlustur":
        return dunyaCagir(this.#env, { islem: "davetOlustur", hesapId: ileti.hesapId });
      case "davetCoz":
        return dunyaCagir(this.#env, { islem: "davetCoz", kod: ileti.kod });
      case "yerlesim":
        await siyasetYoklama(this.#depo, this.#env, ileti.hesapId, simdi, (i) => yerlesimCagir(this.#env, i));
        const r = await this.#yerlesime({ islem: "durum", hesapId: ileti.hesapId, dil: ileti.dil });
        if (!r.ok || typeof r.deger !== "object" || r.deger === null) return r;
        // Okunmamış makam haberleri (seçildin, makamın düştü) ana ekranda gösterilir; Divan açılınca silinir.
        const haber = await siyasetHaberleri(this.#depo);
        return haber.length > 0 ? basarili({ ...(r.deger as Record<string, unknown>), siyasetHaber: haber }) : r;
      // Siyaset (Faz 7 + Ek B P1-P4): kimlik yerleşimden doğrulanır, iş BolgeDO'dadır.
      case "siyaset":
        return siyasetOku(this.#depo, this.#env, ileti.hesapId, ileti.bolge, ileti.kayitSayfa, simdi, (i) => yerlesimCagir(this.#env, i));
      case "siyasetYaz":
        return siyasetYaz(this.#depo, this.#env, ileti.hesapId, ileti.govde, simdi, (i) => yerlesimCagir(this.#env, i));
      case "olaylar":
        return this.#yerlesime({ islem: "olaylar", hesapId: ileti.hesapId, imlec: ileti.imlec, dil: ileti.dil });
      case "kisi":
        return this.#yerlesime({ islem: "kisi", hesapId: ileti.hesapId, kisi: ileti.kisi, dil: ileti.dil });
      case "beceriHizlandir":
        // Debdebe kısaltması stoktan harcanır; miktar katalogdan gelir (istemcinin `kisaltma` alanı hiç geçmez).
        if (typeof ileti.govde === "object" && ileti.govde !== null && (ileti.govde as { kaynak?: unknown }).kaynak === "debdebe") {
          return debdebe.hizlandir(this.#debdebe(ileti.hesapId, simdi), ileti.govde);
        }
        return this.#yerlesime({ islem: "beceriHizlandir", hesapId: ileti.hesapId, govde: { ...(ileti.govde as object), kisaltma: undefined } });
      case "eylem":
      case "tanidik":
      case "meslek":
      case "ayakIsi":
      case "temelIs":
      case "tabanAl":
      case "tarif":
      case "sat":
      case "siparisTeslim":
      case "beceriOgren":
      case "beceriIptal":
      case "beceriYeniden":
      case "dostluk":
      case "teklif":
      case "teklifCevap":
      case "oyuncuArabuluculuk":
      case "husumet":
      case "duzen":
      case "yalanla":
      case "vitrin":
      case "ucgen":
        return this.#yerlesime({ islem: ileti.islem, hesapId: ileti.hesapId, govde: ileti.govde });
      case "engelle": {
        const r = await this.#yerlesime({ islem: "engelle", hesapId: ileti.hesapId, govde: ileti.govde });
        if (r.ok && this.#env.MASA) {
          const eg = await this.#yerlesime({ islem: "engeller", hesapId: ileti.hesapId });
          if (eg.ok) {
            const liste = (eg.deger as { engeller: string[] }).engeller;
            await engeliMasayaBildir({ depo: this.#depo, hesapId: ileti.hesapId, masaCagir: (ad, i) => masaCagir(this.#env, ad, i) }, liste);
          }
        }
        // Hesap düzeyinde engel (künye/arama yerleşimden bağımsız süzer); en iyi çaba, yerleşim engeli asıl kayıttır.
        if (r.ok) {
          const g = (typeof ileti.govde === "object" && ileti.govde !== null ? ileti.govde : {}) as { hedef?: unknown; islem?: unknown };
          try {
            const sh = typeof g.hedef === "string" ? await this.#yerlesime({ islem: "sakinHesabi", hesapId: ileti.hesapId, hedef: g.hedef }) : hata("kisi_yok");
            if (sh.ok) await dunyaCagir(this.#env, { islem: "hesapEngel", hesapId: ileti.hesapId, hedef: (sh.deger as { hesap: string }).hesap, kaldir: g.islem === "kaldir" });
          } catch {
            // dünya erişilemezse yerleşim engeli yine geçerlidir
          }
        }
        return r;
      }
      case "oyuncu": {
        const r = await this.#yerlesime({ islem: "oyuncu", hesapId: ileti.hesapId, oyuncu: ileti.oyuncu, dil: ileti.dil });
        // İsteğe bağlı `numara` (istemci künyeye doğrudan geçer); bulunamazsa alan eklenmez.
        if (!r.ok || typeof r.deger !== "object" || r.deger === null) return r;
        try {
          const sh = await this.#yerlesime({ islem: "sakinHesabi", hesapId: ileti.hesapId, hedef: ileti.oyuncu });
          if (!sh.ok) return r;
          const n = await dunyaCagir(this.#env, { islem: "numaraAl", hesapId: (sh.deger as { hesap: string }).hesap });
          return n.ok ? basarili({ ...(r.deger as Record<string, unknown>), numara: (n.deger as { numara: number }).numara }) : r;
        } catch {
          return r;
        }
      }
      case "sakinler":
        return this.#yerlesime({ islem: "sakinler", hesapId: ileti.hesapId, imlec: ileti.imlec });
      case "gelen":
        return this.#yerlesime({ islem: "gelen", hesapId: ileti.hesapId, dil: ileti.dil });
      case "duzenOku":
        return this.#yerlesime({ islem: "duzenOku", hesapId: ileti.hesapId });
      case "ucgenOku":
        return this.#yerlesime({ islem: "ucgenOku", hesapId: ileti.hesapId, npc: ileti.npc, hedef: ileti.hedef, dil: ileti.dil });
      case "lonca":
        return this.#yerlesime({ islem: "lonca", hesapId: ileti.hesapId, dil: ileti.dil });
      case "beceri":
        return this.#yerlesime({ islem: "beceri", hesapId: ileti.hesapId, meslek: ileti.meslek });
      case "han":
        return hanListesi(await this.#han(ileti.hesapId, simdi), ileti.dil, ileti.han);
      case "masaBilet": {
        const bilet = await masaBileti(await this.#han(ileti.hesapId, simdi), ileti.masa, ileti.han);
        // E7 müdavim: sunucuda kesilen bilet han ziyaretidir (gün başına bir kez sayılır; hata bileti etkilemez).
        // 4.9: müdavimlik han başınadır (bilet geçerliyse han numarası da geçerlidir).
        if (bilet.ok) await this.#yerlesime({ islem: "mudavimZiyaret", hesapId: ileti.hesapId, ...(ileti.han ? { han: ileti.han } : {}) }).catch(() => undefined);
        return bilet;
      }
      case "hanEylem":
        return hanEylemi(await this.#han(ileti.hesapId, simdi), ileti.govde);
      case "hanMasaKur":
      case "hanMasaDavet":
        return hanMasasiKur(await this.#han(ileti.hesapId, simdi), ileti.govde, ileti.islem === "hanMasaDavet");
      case "hanMasaYer":
        return hanYerIste(await this.#han(ileti.hesapId, simdi), ileti.govde);
      case "hanMasalar":
        return this.#yerlesime({ islem: "masaVitrin", hesapId: ileti.hesapId });
      case "hanPano":
        return this.#yerlesime({ islem: "hanPano", hesapId: ileti.hesapId, alt: "oku", ...(ileti.han ? { han: ileti.han } : {}) });
      case "hanPanoYaz":
        return hanPanoYaz({ depo: this.#depo, simdi }, ileti.govde, (govde) => this.#yerlesime({ islem: "hanPano", hesapId: ileti.hesapId, alt: "yaz", govde }));
      case "hanPanoSil":
        return this.#yerlesime({ islem: "hanPano", hesapId: ileti.hesapId, alt: "sil", govde: ileti.govde });
      case "hanZiyafet":
        return hanZiyafeti(await this.#han(ileti.hesapId, simdi), ileti.govde);
      case "hanSes":
        return hanSesi(await this.#han(ileti.hesapId, simdi), ileti.masa, ileti.alt, ileti.govde, ileti.han);
      case "hanIkram": {
        const r = await hanIkrami(await this.#han(ileti.hesapId, simdi), ileti.govde);
        // Oyun içi cömertlik de Cömertler Levhası'nda anılır (yalnız görünürlüğü açık olan; oyun etkisi yok).
        if (r.ok) {
          try {
            await debdebe.ikramLevhaya(this.#debdebe(ileti.hesapId, simdi), r.deger.fiyat);
          } catch {
            // en iyi çaba
          }
        }
        return r;
      }
      case "siparisler":
        return this.#yerlesime({ islem: "siparisler", hesapId: ileti.hesapId, dil: ileti.dil });
      // Debdebe (Faz 11 + 15): src/debdebe/hesap.ts
      case "debdebe":
        return debdebe.debdebeOku(this.#debdebe(ileti.hesapId, simdi));
      case "debdebeDene":
        return debdebe.deneOku(this.#debdebe(ileti.hesapId, simdi), ileti.urun, ileti.dil);
      case "debdebeLevha":
        return debdebe.levhaGoster(this.#debdebe(ileti.hesapId, simdi));
      case "debdebeSezon":
        return debdebe.sezonOku(this.#debdebe(ileti.hesapId, simdi));
      case "debdebeKisi":
        return debdebe.kisiGorunumu(this.#debdebe(ileti.hesapId, simdi), ileti.kisi);
      case "debdebeSatinAl":
        return debdebe.satinAl(this.#debdebe(ileti.hesapId, simdi), ileti.govde);
      case "debdebeKusan":
        return debdebe.kusanUc(this.#debdebe(ileti.hesapId, simdi), ileti.govde);
      case "debdebeArmagan":
        return debdebe.armaganVer({ ...this.#debdebe(ileti.hesapId, simdi), susturma: (await this.#yaptirimDurumu())?.susturma }, ileti.govde);
      case "debdebeLevhaGorunur":
        return debdebe.levhaGorunurUc(this.#debdebe(ileti.hesapId, simdi), ileti.govde);
      // Hanedan (Faz 7): ileti aynen yerleşime gider.
      case "vasiyet":
      case "evlilik":
      case "ayril":
      case "kronikYaz":
      case "hanedan":
      case "devirOnizle":
      case "kronik":
      // Topluluk (E5–E7): ileti aynen yerleşime gider.
      case "topluluk":
      case "mesrep":
      case "hami":
      case "ortakDert":
      case "senlik":
      case "zaviye":
      case "etkinlik":
      case "hayrat":
      case "yeralti":
      case "yeraltiOku":
      case "koru":
      // Ekonomi (Faz 6): ileti aynen yerleşime gider.
      case "pazarIlan":
      case "pazarIslem":
      case "pazarGeri":
      case "hizmetHazirla":
      case "hizmetIlan":
      case "hizmetIslem":
      case "hizmetGeri":
      case "hizmetTalepTeslim":
      case "hizmet":
      case "ismarla":
      case "ismarlamaCevap":
      case "pazar":
      case "ismarlamalar":
      case "levha":
      case "defter":
      // Barınma (Faz 14): ileti aynen yerleşime gider.
      case "barinma":
      case "donus":
      case "barinmaKira":
      case "barinmaTesis":
      case "barinmaOtomatik":
      case "barinmaSandik":
      case "barinmaEmanet":
      case "barinmaGorusme":
      // Mülk ve işletme (Faz 12–13): ileti aynen yerleşime gider (bağlam ve işletme çağrısı orada).
      case "mulk":
      // Kervan (D2): ileti aynen yerleşime gider (hedef DO çağrısı kaynak yerleşimde).
      case "kervan":
      case "kervanGonder":
      case "kervanHaber":
        return this.#yerlesime(ileti);
      default:
        return hata("gecersiz_istek");
    }
  }

  #goc(hesapId: string, simdi: number): GocBaglami {
    const env = this.#env;
    return {
      depo: this.#depo,
      hesapId,
      simdi,
      yerlesim: (i) => yerlesimCagir(env, i),
      dunya: (i) => dunyaCagir(env, i),
      // Siyaset bağlı değilse (BolgeDO yok) makam ve darbe kapıları geçti sayılır.
      ...(env.BOLGE
        ? {
            siyaset: async () => {
              const r = await siyasetOku(this.#depo, env, hesapId, null, null, simdi, (i) => yerlesimCagir(env, i));
              return r.ok ? basarili(gocSiyasetKapilari(r.deger)) : r;
            },
          }
        : {}),
    };
  }

  async #han(hesapId: string, simdi: number): Promise<HanHesapBaglami> {
    const env = this.#env;
    return {
      depo: this.#depo,
      hesapId,
      simdi,
      yaptirim: await this.#yaptirimDurumu(),
      masaCagir: (ad, i) => masaCagir(env, ad, i),
      ikramOde: ikramOdeyici(env),
      engelSor: (yerlesim, han) => yerlesimCagir(env, { islem: "engeller", yerlesim, hesapId, ...(han && han !== 1 ? { han } : {}) }),
      hanlarSor: (yerlesim) => yerlesimCagir(env, { islem: "hanlar", yerlesim, hesapId }),
      dolulukYaz: (yerlesim, kayitlar) => yerlesimCagir(env, { islem: "masaDoluluk", yerlesim, hesapId, govde: { kayitlar } }),
      duelloSor: (yerlesim, hedef) => yerlesimCagir(env, { islem: "duelloKapisi", yerlesim, hesapId, hedef }),
      tanidikSor: (yerlesim) => yerlesimCagir(env, { islem: "hanTanidiklar", yerlesim, hesapId }),
      hesapOlusturma: async () => (await hesapKaydi(this.#depo))?.olusturma,
      ziyafetOde: (yerlesim, govde) => yerlesimCagir(env, { islem: "hanZiyafet", yerlesim, hesapId, govde }),
      masaUcretiOde: (yerlesim, govde) => yerlesimCagir(env, { islem: "hanMasaUcreti", yerlesim, hesapId, govde }),
      hanOlayiGonder: (yerlesim, govde) => yerlesimCagir(env, { islem: "hanOlayi", yerlesim, hesapId, govde }),
      plakaCerçevesi: () => debdebe.plakaCerçevesi(this.#depo, simdi),
      plakaSusleri: () => debdebe.plakaSusleri(this.#depo, simdi),
    };
  }

  #yerlesime(istek: YerlesimIstegi): Promise<Sonuc<unknown>> {
    return yerlesimeIlet(this.#depo, istek, (i) => yerlesimCagir(this.#env, i));
  }
}
