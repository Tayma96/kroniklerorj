// Tur-tabanlı taktik savaş motoru (saf). Sonuç savas ekranında GameState'e uygulanır.
import { Player, Encounter, duelPower, armorDefense, weaponClass, shieldBlockChance, statEtki, YUZLESME_TURU } from "./game";
import { WClass } from "./world";
import { nextRandom } from "./random";

export type Move = "hamle" | "savustur" | "ozel" | "toparlan";
export const MOVES: { id: Move; label: string; icon: string; hint: string }[] = [
  { id: "hamle",    label: "Hamle",    icon: "crossed-swords", hint: "Saldırır. Özel'i bozar, savuşturmaya yenilir." },
  { id: "savustur", label: "Savuştur", icon: "shield",         hint: "Savunur. Hamle'yi karşılar, özele yenilir." },
  { id: "toparlan", label: "Toparlan", icon: "hourglass", hint: "Nefes toplar; rakip saldırabilir." },
  { id: "ozel",     label: "Özel",     icon: "fist",           hint: "Güçlü vuruş. Savuşturmayı kırar, hamleye yenilir." },
];
// Taş-kağıt-makas: hamle>ozel, savustur>hamle, ozel>savustur
function beats(a: Move, b: Move): boolean {
  return (a === "hamle" && b === "ozel") || (a === "savustur" && b === "hamle") || (a === "ozel" && b === "savustur");
}

// Duruşlar: çarpanlar her turda aynıdır; asıl bedel nefestedir (saldırgan yakar, savunmacı biriktirir). Doğru duruş
// niyetin okunuşundan değil dövüşün gidişinden çıkar: kalan nefes, iki tarafın canı, biriken üstünlük ve rakibin huyu.
//  · Saldırgan sert vurur, çok yer, her hamlede fazladan nefes yakar; biriken üstünlüğü en iyi o kullanır.
//  · Savunmacı az yer, az vurur, nefes biriktirir; üstünlüğü bir basamaktan öteye taşıyamaz.
//  · Dengeli ortadadır; denk anda biriken üstünlüğü elde tutan tek duruştur.
export type Stance = "saldirgan" | "dengeli" | "savunmaci";
export type IntentRead = "net" | "belirsiz"; // net = tek hamle görünür (çoğu zaman doğru, bazen fent); belirsiz = iki olası hamle (biri doğru)
export interface StanceVal { atk: number; def: number; nefes: number; ustunluk: number; ustVur: number } // nefes: hamle bedeline eklenen; ustunluk: birikebilen üst sınır; ustVur: her üstünlük basamağının vuruşa kattığı pay
export const STANCES: ({ id: Stance; label: string; icon: string } & StanceVal)[] = [
  { id: "saldirgan", label: "Saldırgan", icon: "crossed-swords", atk: 1.4,  def: 0.85, nefes: 8,  ustunluk: 3, ustVur: 0.16 },
  { id: "dengeli",   label: "Dengeli",   icon: "fist",           atk: 1,    def: 1,    nefes: 0,  ustunluk: 3, ustVur: 0.05 },
  { id: "savunmaci", label: "Savunmacı", icon: "shield",         atk: 0.65, def: 1.4,  nefes: -6, ustunluk: 1, ustVur: 0.05 },
];
// Rakibin huyu duruşu da tartar: ağır "özel" darbede duruşun savunması fazlasıyla, savuşturup bekleyenin karşı dokunuşunda
// çok az sayılır. Ağır vurana karşı kapanmak, sabırlı rakibe yüklenmek bu yüzden anlamlıdır (dengeli duruşta hepsi 1).
export const DARBE_AGIRLIK: Record<Exclude<Move, "toparlan">, number> = { hamle: 1, savustur: 0.3, ozel: 1.6 };
const stanceOf = (s: Stance) => STANCES.find((x) => x.id === s) || STANCES[1];

// Düşman arketipleri (her biri farklı hamle dağılımı + okunabilirlik): dövüşler birbirine benzemesin.
export type EArch = "kaba" | "vahsi" | "usta" | "asker";
// w = [hamle, savustur, ozel] olasılık ağırlıkları · feint = okuma isabetine eklenen (artı = dürüst/okunur, eksi = kurnaz/fent)
const ARCH: Record<EArch, { w: [number, number, number]; feint: number }> = {
  kaba:  { w: [0.30, 0.10, 0.60], feint: +0.08 }, // ağır 'özel', savunmasız, dürüst → okunur ama sert vurur
  vahsi: { w: [0.55, 0.05, 0.40], feint: +0.04 }, // amansız saldırı, neredeyse hiç savunmaz
  usta:  { w: [0.30, 0.45, 0.25], feint: -0.10 }, // savunmacı düellocu, çok fent → kurnaz, zor okunur
  asker: { w: [0.40, 0.35, 0.25], feint: -0.03 }, // disiplinli denge
};
// Karşılaşma → arketip eşlemesi (id'den; bilinmeyen 'asker').
const ENCOUNTER_ARCH: Record<string, EArch> = {
  haydut: "vahsi", ayi: "kaba", duello: "usta", turnuva: "usta", korsan: "vahsi",
  sinir: "asker", reis: "kaba", akin: "vahsi", kusatma: "kaba", nemesis: "usta",
  canavar: "vahsi", kara_alp: "asker", bozkir_kurdu: "vahsi", golge_okcusu: "usta", cansiz_bey: "kaba", yanik_yuzlu: "asker", kirk_yamali: "usta", kayip_sancaktar: "asker",
};
export function encounterArch(id: string): EArch { return ENCOUNTER_ARCH[id] || "asker"; }
// Rakibin elindeki (arena çizimi): kimliğine göre — ayı pençe, okçu yay, derviş asa, sancaktar sancak, ciritçi cirit.
export type RakipSilah = WClass | "pence" | "asa" | "sancak";
const RAKIP_SILAH: Record<string, RakipSilah> = {
  ayi: "pence", turnuva: "delici", sinir: "delici", reis: "ezici", kusatma: "delici",
  canavar: "pence", golge_okcusu: "menzilli", cansiz_bey: "ezici", kirk_yamali: "asa", kayip_sancaktar: "sancak",
};
export function encounterWeapon(id: string): RakipSilah { return RAKIP_SILAH[id] || "kesici"; }

// Savaş log'u dile bağımsız tutulur: combat.ts saf kalır, savas.tsx render anında çevirir.
// Param: düz string/sayı, { mv } = hamle adı (cb.<id>), { lk } = çevrilecek alt-anahtar (fent/blok eki).
export type CbLogParam = string | number | { mv: Move } | { lk: string };
export interface CbLogEntry { k: string; p?: CbLogParam[]; }

// Son turun özeti: metin satırı (cb.son.<sonuc>) ve arena canlandırması (dovus-koreografi.ts) aynı kaydı okur; ikisi ayrı şey söyleyemez.
//  isabet: hamle özeli yarıda keser · savusturma: hamleyi karşılayıp boşluğa vurur · kirma: özel savunmayı kırar · bitiris: üstünlük harcanır
//  karsilikli: aynı anda vururlar · siyirma: ikisi de kollar · iska: özel boşa gider · savusturuldu: hamle karşılanır · kirildi: savunma kırılır · nefes: toparlanma
export type VurusSonuc = "isabet" | "savusturma" | "kirma" | "bitiris" | "karsilikli" | "siyirma" | "iska" | "savusturuldu" | "kirildi" | "nefes";
export interface SonVurus {
  mv: Move; em: Move; sonuc: VurusSonuc; verilen: number; alinan: number;
  fent?: boolean; blok?: boolean; nefessiz?: boolean; ustun?: boolean; pay?: boolean; kez?: number; // kez: bu sonuç dövüşte daha önce kaç kez çıktı (cümle ve hareket ona göre değişir) · ustun: üstünlük kazanıldı · pay: silahın kimliği bu vuruşa katıldı
}

export interface BattleState {
  rng_state?: number; // dövüşe girişte kayıttan ayrılan zar; hamleler bu alt akışı ilerletir
  pp?: number; // bu dövüşteki savaş gücü (teke tek karşılaşmada maiyet sayılmaz)
  lethal?: boolean; // ölümcül hesaplaşma: yenilgi ölümdür (kartta ve ekranda uyarılır)
  intentShown?: Move; intentAlt?: Move; // oyuncunun gördüğü niyet (belirsizde iki aday)
  intentFeint?: boolean; // gizli: net görünen niyet bir fent (oyuncuya gösterilmez; tur günlüğünde açığa çıkar)
  readP?: number; // bu turun okuma ihtimali (sözlü şans etiketiyle gösterilir)
  breath?: number; breathMax?: number; momentum?: number; lastMove?: Move; repetition?: number;
  enemyName: string; enemyPower: number;
  playerHp: number; playerMax: number; enemyHp: number; enemyMax: number;
  round: number; log: CbLogEntry[]; over: boolean; won: boolean;
  enemyIntent: Move; // düşmanın bir sonraki gerçek hamlesi (gizli; oyuncu intentShown/intentAlt görür)
  arch: EArch; // düşman arketipi (hamle eğilimi + okunabilirlik)
  tempo?: number; // dövüşün ritmi: iki tarafın vuruşu aynı oranda ölçeklenir (kazanma şansı değişmez, tur sayısı 4–8'e yaklaşır)
  iz?: Move[]; // rakibin oynadığı hamleler (son 4; ekranda simge dizisi)
  son?: SonVurus; // son turun özeti (metin ve canlandırma buradan)
  desperate?: boolean; // düşman köşeye sıkıştı (HP < %30): çılgınca saldırır, okuması zorlaşır, sert vurur
}

const THREE: Move[] = ["hamle", "savustur", "ozel"];
// Düşmanın hamle eğilimi: arketip ağırlıkları + güçlü düşman 'özel'e kayar + çaresizse saldırganlaşır.
function moveWeights(arch: EArch, power: number, desperate: boolean): [number, number, number] {
  let [wh, ws, wo] = ARCH[arch].w;
  if (power >= 13) { const shift = Math.min(ws, 0.1); ws -= shift; wo += shift; } // güçlü düşman savunmayı bırakır
  if (desperate) { const d = ws * 0.7; ws -= d; wo += d * 0.6; wh += d * 0.4; } // köşeye sıkışınca savunmayı bırakıp saldırır
  return [wh, ws, wo];
}
function pickEnemyMove(arch: EArch, power: number, random: () => number, desperate = false): Move {
  const [wh, ws, wo] = moveWeights(arch, power, desperate);
  const r = random() * (wh + ws + wo);
  if (r < wh) return "hamle";
  if (r < wh + ws) return "savustur";
  return "ozel";
}
// Rakibin huyu: her arketipin sabit bir vuruş ritmi vardır; hamlelerinin KALIP_PAY kadarı bu ritimden gelir, kalanı ağırlıklardan (ağırlığı zaten baskın olanda pay küçüktür).
// Usta ritim tutmaz: senin son hamlenin karşılığını verir. Çaresiz kalan rakip huyunu bırakır. Ritim HUY_TUR tur izlenince ekranda açılır:
// görünen niyet ile huy aynı şeyi söylüyorsa güvenle, ayrışıyorsa hangisine inanacağını seçerek oynanır.
export const KALIP: Partial<Record<EArch, Move[]>> = { kaba: ["ozel", "hamle"], vahsi: ["hamle", "hamle", "ozel"], asker: ["hamle", "savustur", "ozel"] };
export const KALIP_PAY: Record<EArch, number> = { kaba: 0.22, vahsi: 0.35, asker: 0.45, usta: 0.4 };
export const HUY_TUR = 2;
const caresizMi = (bs: BattleState) => bs.enemyHp > 0 && bs.enemyHp <= bs.enemyMax * 0.3;
export function kalipHamlesi(bs: BattleState): Move | null {
  if (caresizMi(bs)) return null;
  const k = KALIP[bs.arch];
  if (k) return k[(bs.round - 1) % k.length];
  return bs.lastMove && bs.lastMove !== "toparlan" ? BEATER[bs.lastMove] : null;
}
// Ekrandaki huy rozeti: açık mı, ritim dizisi ve sıradaki yeri, bu tur beklenen hamle.
export function foeRhythm(bs: BattleState): { acik: boolean; dizi: Move[] | null; yer: number; beklenen: Move | null; caresiz: boolean } {
  const dizi = KALIP[bs.arch] || null;
  return { acik: bs.round > HUY_TUR, dizi, yer: dizi ? (bs.round - 1) % dizi.length : -1, beklenen: kalipHamlesi(bs), caresiz: caresizMi(bs) };
}
// Niyet okuma isabeti: dövüş becerisi + zekâ artırır, düşman gücü + arketip kurnazlığı azaltır.
// Okuma başarılıysa niyet net ve doğru görünür; başarısızsa çoğu zaman iki aday arasında kalırsın (belirsiz),
// kalan payda rakip fent atar ve yanlış hamle net görünür (yanıltıcı). Bu yüzden okuma bir karar: emin değilken
// karşı hamleye yaslanmak ya da iki adayı birden karşılayan hamleyi seçmek ayrışır.
export const OKUMA_BELIRSIZ_PAY = 0.6; // okunamayan turların çoğu belirsiz (iki aday), kalanı fent (yanlış hamle net görünür)
const OKUMA_TABAN = 0.24;
// Rakip gücünün ölçeği: darbe 6 + güç×DARBE_K, can 30 + güç×CAN_K.
const DARBE_K = 1.1, CAN_K = 5;
const ELIT_DARBE_K = 1.2; // efsane ayarının üstünde darbe daha dik büyür: en ağır sınav tam zırhlı ustaya da sınav kalsın
export function readAccuracy(p: Player, enemyPower: number, arch: EArch = "asker", desperate = false): number {
  const skill = statEtki(p.skills?.combat || 0); // K3: beceri 10 üstü azalan getiri
  const intel = statEtki(p.stats?.intelligence || 0); // K2: 10 üstü azalan getiri
  let a = OKUMA_TABAN + skill * 0.024 + intel * 0.009 - Math.max(0, enemyPower - 6) * 0.009 + ARCH[arch].feint;
  if (weaponClass(p) === "hizli") a += 0.05; // çevik refleks düşmanı daha iyi okur
  if (p.perks?.includes("cevik")) a += 0.08; // K3 Çevik hüneri: niyet okuma +%8 (tavan aynı)
  if (desperate) a -= 0.12; // çaresiz düşman erratik → niyeti okuması zor
  // Elit düşman (güç 14+) asla tam kitap gibi okunmaz — geç oyunda dövüş otomatiğe bağlanmasın.
  return Math.max(0.2, Math.min(enemyPower >= 14 ? 0.72 : 0.82, a));
}
// Düşmanın bir sonraki hamlesini seçer ve oyuncunun onu nasıl okuduğunu belirler (aynı alt akıştan, tohumlu).
function planEnemy(bs: BattleState, p: Player, forced?: Move): void {
  const desperate = bs.enemyHp > 0 && bs.enemyHp <= bs.enemyMax * 0.3;
  const kalip = forced ? null : kalipHamlesi(bs);
  const em = forced ?? (kalip && nextRandom(bs) < KALIP_PAY[bs.arch] ? kalip : null) ?? pickEnemyMove(bs.arch, bs.enemyPower, () => nextRandom(bs), desperate);
  const acc = readAccuracy(p, bs.enemyPower, bs.arch, desperate);
  const others = THREE.filter((m) => m !== em);
  bs.enemyIntent = em; bs.readP = acc; delete bs.intentAlt; bs.intentFeint = false; // kayda yazılıp okunan durum aynı kalsın (undefined alan bırakma)
  const r = nextRandom(bs);
  if (r < acc) { bs.intentShown = em; return; }
  const o = others[Math.floor(nextRandom(bs) * others.length)];
  if (r < acc + (1 - acc) * OKUMA_BELIRSIZ_PAY) {
    const ilk = nextRandom(bs) < 0.5; // sıra ipucu vermesin
    bs.intentShown = ilk ? em : o; bs.intentAlt = ilk ? o : em;
  } else { bs.intentShown = o; bs.intentFeint = true; }
}
export function intentRead(bs: BattleState): IntentRead { return bs.intentAlt ? "belirsiz" : "net"; }
// Zırh düz çıkarılmaz, oransal azaltır: d/(d+30), tavan %60 — tam zırh güçlü darbeyi yarıya indirir, sıfırlamaz.
// Efsane ayarındaki rakip (güç 20+) zırhın ek yerini bilir: zırh yine değerlidir ama sınavı tek başına kazandırmaz.
export const ELIT_GUC = 20, ELIT_ZIRH = 0.5;
export function armorReduction(p: Player, enemyPower = 0): number { const d = armorDefense(p); return Math.min(0.6, d / (d + 30)) * (enemyPower >= ELIT_GUC ? ELIT_ZIRH : 1); }
// Elinde ne silah ne bıçak olan: darbeyi çelikle karşılayamaz (daha çok yer) ve yumruğu daha az can götürür.
export function eliBos(p: Player): boolean { return !weaponClass(p) && !((p.inventory?.bicak || 0) > 0); }
const BOS_EL_YER = 1.15, BOS_EL_VURUR = 0.9;
// Ölümcül hesaplaşma: yalnız hasım (kan davası / adı konmuş hasım) — oyuncu "Hesaplaş"ı açıkça seçer.
export function isLethalEncounter(id: string): boolean { return id === "nemesis"; }

// Ritim: rakibi devirmek kaç isabet ister? RITIM_ISABET'ten uzaksa iki tarafın vuruşu birlikte ölçeklenir. Zayıf el on beş tur sürünmez,
// usta iki vuruşta bitirmez; iki taraf aynı oranla ölçeklendiği için kimin kazanacağı değişmez.
const RITIM_ISABET = 4.5, RITIM_US = 0.7, RITIM_EN_AZ = 0.5, RITIM_EN_COK = 2;
export function ritimOrani(guc: number, rakipCan: number): number {
  return Math.round(Math.max(RITIM_EN_AZ, Math.min(RITIM_EN_COK, Math.pow(rakipCan / (6 + guc * 0.6) / RITIM_ISABET, RITIM_US))) * 100) / 100;
}
const HAYVAN_CAN = 1.3; // post ve ağırlık: hayvan aynı güçteki insandan daha zor devrilir
export function enemyMaxHp(e: { id: string; power: number }): number { return Math.round((30 + Math.round(e.power * CAN_K)) * (YUZLESME_TURU[e.id] === "hayvan" ? HAYVAN_CAN : 1)); }
export function startBattle(p: Player, e: Encounter, rngState: number): BattleState {
  const rng = { rng_state: (rngState ^ 0xa341316c) >>> 0 }; // ana akışın zarlarını dövüşte yeniden kullanma
  const pw = duelPower(p, e.id);
  const enemyMax = enemyMaxHp(e), tempo = ritimOrani(pw, enemyMax);
  let enemyHp = enemyMax;
  const log: CbLogEntry[] = [{ k: "cb.log.start", p: [e.title, pw, Math.round(e.power)] }];
  // Menzilli silah (yay): melee öncesi açılış oku.
  if (weaponClass(p) === "menzilli") {
    const volley = Math.round((6 + Math.round(statEtki(p.skills?.combat || 0)) + Math.round(pw * 0.18)) * tempo);
    enemyHp = Math.max(1, enemyHp - volley);
    log.push({ k: "cb.log.volley", p: [volley] });
  }
  // Açılışta sayıları değiştiren iki kural oyuncuya söylenir: eli boş olmak ve zırhın ek yerini bilen elit rakip.
  if (eliBos(p)) log.push({ k: "cb.log.bos" });
  if (e.power >= ELIT_GUC && armorDefense(p) > 0) log.push({ k: "cb.log.elit" });
  const bm = 60 + Math.min(40, (p.stats.stamina || 1) * 4);
  const bs: BattleState = {
    enemyName: e.title, enemyPower: e.power, pp: pw, ...(isLethalEncounter(e.id) ? { lethal: true } : {}),
    playerHp: Math.max(1, Math.round(p.health)), playerMax: Math.max(1, Math.round(p.health)),
    breath: bm, breathMax: bm, momentum: 0,
    enemyHp, enemyMax,
    round: 1, log, over: false, won: false,
    arch: encounterArch(e.id), enemyIntent: "hamle", rng_state: rng.rng_state, tempo,
  };
  planEnemy(bs, p);
  return bs;
}

// Silah arketipinin saldırı çarpanı (tur ve sonuca göre).
function classAtkMult(wc: WClass | null, round: number, outcome: "tie" | "win", mv: Move): number {
  switch (wc) {
    case "ezici":    return 1.2;                                    // ezici: her vuruşta +%20 (zırh ezer)
    case "kesici":   return outcome === "win" ? 1.12 : 1.0;         // kesici: net üstünlükte güvenilir +%12
    case "delici":   return round <= 2 ? 1.25 : 1.0;                // delici: erişim — ilk turlarda +%25
    case "hizli":    return outcome === "tie" ? 1.5 : 1.05;         // hızlı: denk anında inisiyatif
    case "menzilli": return 0.9;                                    // menzilli: yakın dövüşte zayıf
    default:         return 1.0;
  }
}

// Silahın kimliği ekranda: cb.wp.<tur> satırı ve içindeki yüzde (çarpan classAtkMult ile aynı).
export function silahKimligi(p: Player): { tur: WClass | "bicak" | "bos"; yuzde: number } {
  const wc = weaponClass(p);
  if (!wc) return eliBos(p) ? { tur: "bos", yuzde: Math.round((1 - BOS_EL_VURUR) * 100) } : { tur: "bicak", yuzde: 0 };
  return { tur: wc, yuzde: Math.round(Math.abs(classAtkMult(wc, 1, wc === "hizli" ? "tie" : "win", "hamle") - 1) * 100) };
}

// Bitiriş: BITIR_ESIK üstünlük ve yeterli nefesle vurulan Özel ne hamleyle bozulur ne savuşturulur; yalnız rakibin Özel'i denk gelir.
// Üstünlüğün tamamını harcar: ya şimdi topla ya da saldırgan duruşta büyütmeye devam et.
export const BITIR_ESIK = 2, BITIR_VURUS = 1.6;
export function bitirHazir(bs: BattleState, stance: Stance = "dengeli"): boolean {
  return (bs.momentum || 0) >= BITIR_ESIK && (bs.breath ?? 100) >= battleMoveCost("ozel", stance);
}
// Düğmede yazan sayı: hamle tutarsa rakibin yaklaşık kaybı (stepBattle ile aynı çarpanlar; üstün gelinen durum).
export function tahminiVurus(bs: BattleState, p: Player, mv: Exclude<Move, "toparlan">, stance: Stance = "dengeli"): number {
  const st = stanceOf(stance), pw = bs.pp ?? duelPower(p, ""), k = mv === "ozel" ? (bitirHazir(bs, stance) ? BITIR_VURUS : 1.4) : 1;
  return Math.max(1, Math.round(Math.round((6 + Math.round(pw * 0.6)) * k) * st.atk * classAtkMult(weaponClass(p), bs.round, "win", mv) * ((bs.breath ?? 100) < battleMoveCost(mv, stance) ? 0.55 : 1) * (eliBos(p) ? BOS_EL_VURUR : 1) * (1 + (bs.momentum || 0) * st.ustVur) * (bs.tempo ?? 1)));
}
const NEFES_EN_AZ = 2;
export function battleMoveCost(mv: Move, stance: Stance = "dengeli"): number {
  return mv === "toparlan" ? 0 : Math.max(NEFES_EN_AZ, ({ hamle: 12, savustur: 7, ozel: 24 }[mv]) + stanceOf(stance).nefes);
}
// Toparlan'ın geri verdiği nefes (düğmede gösterilen sayı motorla aynı formülden gelir).
export function recoverAmount(bs: BattleState, p: Player): number {
  const maxBreath = bs.breathMax ?? (60 + Math.min(40, (p.stats.stamina || 1) * 4));
  return Math.max(0, Math.min(maxBreath - (bs.breath ?? maxBreath), 26 + Math.round(statEtki(p.skills?.combat || 0))));
}

// Aynı hamle üst üste: ikincide rakip çoğu zaman, üçüncüden sonra neredeyse hep karşılığını hazırlar.
const TEKRAR_KARSI = (n: number) => (n >= 3 ? 0.9 : 0.6);
// Tek satır: cb.son.<sonuc>[.kalkan]. Karşılıklı ve toparlanma satırı iki sayı taşır (rakip, sen).
export function sonSatiri(v: SonVurus): CbLogEntry {
  const iki = v.sonuc === "karsilikli" || v.sonuc === "siyirma" || v.sonuc === "nefes";
  return { k: (v.blok ? (iki ? "cb.son.kalkanIki" : "cb.son.kalkan") : "cb.son." + v.sonuc) + (v.kez && v.kez % 3 ? "." + ((v.kez % 3) + 1) : ""), p: [...(iki ? [v.verilen, v.alinan] : [v.verilen || v.alinan]), v.fent ? { lk: "cb.log.feint" } : ""] };
}

export function stepBattle(prev: BattleState, p: Player, mv: Move, stance: Stance = "dengeli"): BattleState {
  if (prev.over) return prev;
  const bs: BattleState = { ...prev, log: [...prev.log] };
  const maxBreath = bs.breathMax ?? (60 + Math.min(40, (p.stats.stamina || 1) * 4));
  const breath = bs.breath ?? maxBreath, cost = battleMoveCost(mv, stance);
  if (mv === "toparlan" && breath >= maxBreath) return prev;
  const exhausted = breath < cost;
  bs.breathMax = maxBreath; bs.breath = Math.max(0, breath - cost);
  if (exhausted) bs.log.push({ k: "war.log.exhausted" });
  // Çaresizlik (enrage): düşman HP'si %30 altındaysa köşeye sıkışmıştır.
  const desperate = bs.enemyHp > 0 && bs.enemyHp <= bs.enemyMax * 0.3;
  if (desperate && !bs.desperate) { bs.desperate = true; bs.log.push({ k: "cb.log.desperate" }); }
  // Düşman tur başında planladığı hamleyi yapar; net görünen niyet fent idiyse günlükte açığa çıkar.
  const em: Move = bs.enemyIntent; const feint = !!bs.intentFeint;
  const pw = bs.pp ?? duelPower(p, "");
  const wc = weaponClass(p);
  const st = stanceOf(stance);                              // duruş: vuruş ve savunma çarpanı (nefes bedeli battleMoveCost'ta)
  const bos = eliBos(p), tempo = bs.tempo ?? 1;
  const baseP = 6 + Math.round(pw * 0.6);
  const baseE = 6 + Math.round(bs.enemyPower * DARBE_K + Math.max(0, bs.enemyPower - ELIT_GUC) * ELIT_DARBE_K);
  const dealt = (d: number, outcome: "tie" | "win") => Math.max(1, Math.round(d * st.atk * classAtkMult(wc, bs.round, outcome, mv) * (exhausted ? 0.55 : 1) * (bos ? BOS_EL_VURUR : 1) * (1 + (bs.momentum || 0) * st.ustVur) * tempo));
  // Hızlı silah: hafif kaçış (alınan hasarı biraz azaltır).
  const evade = wc === "hizli" ? 0.85 : 1.0;
  const kalkanli = p.perks?.includes("kalkanli") ? 0.75 : 1.0; // kalkanlı hüneri: alınan hasar %25 azalır (vaat edilen etki artık gerçek)
  const zirh = (1 - armorReduction(p, bs.enemyPower)) * (bos ? BOS_EL_YER : 1); // zırh oransal azaltır (tavanlı)
  const taken = (d: number) => Math.max(1, Math.round((d / Math.pow(st.def, em === "toparlan" ? 1 : DARBE_AGIRLIK[em])) * evade * kalkanli * zirh * (exhausted ? 1.2 : 1) * tempo));

  const bitir = mv === "ozel" && bitirHazir({ ...bs, breath }, stance), once = bs.momentum || 0;
  let sonuc: VurusSonuc, verilen = 0, alinan = 0, blok = false;
  if (mv === "toparlan") {
    const recovered = recoverAmount({ ...bs, breath }, p);
    bs.breath = breath + recovered;
    const damage = taken(Math.round(baseE * 0.55));
    bs.playerHp -= damage; bs.momentum = 0;
    sonuc = "nefes"; verilen = recovered; alinan = damage;
  } else if (mv === em) {
    const pd = dealt(Math.round(baseP * 0.4), "tie"), edRaw = taken(Math.round(baseE * 0.4)); // zırh denk anında da hasarı azaltır (kayıp dalıyla tutarlı)
    let ed = desperate ? Math.round(edRaw * 1.15) : edRaw; // enrage: çaresiz düşman daha sert vurur
    // Kalkan bloğu (denk anında da geçerli)
    if (shieldBlockChance(p, stance === "savunmaci") > 0 && nextRandom(bs) < shieldBlockChance(p, stance === "savunmaci")) { ed = Math.round(ed * 0.4); blok = true; }
    bs.enemyHp -= pd; bs.playerHp -= ed; if (stance !== "dengeli" || bitir) bs.momentum = 0; // dengeli duruş denk anda üstünlüğü korur
    sonuc = mv === "savustur" ? "siyirma" : "karsilikli"; verilen = pd; alinan = ed;
  } else if (bitir || beats(mv, em)) {
    const dmg = dealt(Math.round(baseP * (bitir ? BITIR_VURUS : mv === "ozel" ? 1.4 : 1)), "win");
    bs.enemyHp -= dmg; bs.momentum = bitir ? 0 : Math.min(st.ustunluk, once + 1);
    if (mv === "savustur") bs.breath = Math.min(maxBreath, bs.breath! + 10);
    sonuc = bitir ? "bitiris" : mv === "savustur" ? "savusturma" : mv === "ozel" ? "kirma" : "isabet"; verilen = dmg;
  } else {
    let dmg = em === "ozel" ? Math.round(baseE * 1.4) : baseE;
    if (mv === "savustur") dmg = Math.round(dmg * 0.5); // savuşturma kısmi korur
    dmg = taken(dmg); // duruş + kaçış + zırh hasarı azaltır
    if (desperate) dmg = Math.max(1, Math.round(dmg * 1.15)); // enrage: çaresiz düşman daha sert vurur
    // Kalkan bloğu: belli ihtimalle darbeyi yarıdan fazla emer.
    const bc = shieldBlockChance(p, stance === "savunmaci");
    if (bc > 0 && nextRandom(bs) < bc) { dmg = Math.max(1, Math.round(dmg * 0.4)); blok = true; }
    bs.playerHp -= dmg; bs.momentum = 0;
    sonuc = mv === "savustur" ? "kirildi" : mv === "ozel" ? "iska" : "savusturuldu"; alinan = dmg;
  }
  const pay = verilen > 0 && sonuc !== "nefes" && classAtkMult(wc, bs.round, mv === em ? "tie" : "win", mv) > 1.05;
  bs.son = { mv, em, sonuc, verilen, alinan, ...(feint ? { fent: true } : {}), ...(blok ? { blok: true } : {}), ...(exhausted ? { nefessiz: true } : {}), ...((bs.momentum || 0) > once ? { ustun: true } : {}), ...(pay ? { pay: true } : {}) };
  const satir = sonSatiri(bs.son).k, kez = bs.log.filter((l) => l.k === satir || l.k.startsWith(satir + ".")).length;
  if (kez) bs.son.kez = kez;
  bs.log.push(sonSatiri(bs.son));
  bs.iz = [...(bs.iz || []), em].slice(-4);
  bs.repetition = mv !== "toparlan" && bs.lastMove === mv ? (bs.repetition || 1) + 1 : 1;
  bs.lastMove = mv;
  bs.round += 1;
  // Tek hamleye yaslanırsan rakip karşı hamleye ağırlık verir; niyeti yine okunur (ya da okunamaz).
  let forced: Move | undefined;
  if (mv !== "toparlan" && bs.repetition >= 2 && nextRandom(bs) < TEKRAR_KARSI(bs.repetition)) forced = mv === "hamle" ? "savustur" : mv === "savustur" ? "ozel" : "hamle";
  planEnemy(bs, p, forced); // bir sonraki turun niyeti ve okuması (kalan cana göre çaresizlik)

  if (bs.enemyHp <= 0) { bs.enemyHp = 0; bs.over = true; bs.won = true; bs.log.push({ k: "cb.log.victory" }); }
  else if (bs.playerHp <= 0) { bs.playerHp = 0; bs.over = true; bs.won = false; bs.log.push({ k: bs.lethal ? "cb.log.defeatLethal" : "cb.log.defeat" }); }
  return bs;
}

// ── Karşılaşma kartı tahmini: aynı motorla, kayda dokunmadan, tohumlu kısa simülasyon ──
// Oyuncunun gördüğü bilgiyle oynayan makul bir eli taklit eder: net niyete karşı hamle, belirsizde iki adayı
// birden karşılayan hamle, nefes bitince toparlan; duruş hep dengeli (doğru duruş bunun üstüne beceri payıdır). Sonuç sözlü şans etiketiyle gösterilir (yüzde değil).
const BEATER: Record<Move, Move> = { ozel: "hamle", hamle: "savustur", savustur: "ozel", toparlan: "hamle" };
export function sensibleMove(bs: BattleState): Move {
  const a = bs.intentShown ?? bs.enemyIntent, b = bs.intentAlt;
  if (!b) return BEATER[a];
  return beats(a, b) ? a : b; // iki adaydan birini yener, öbürüne denk gelir
}
export const ODDS_ORNEK = 24, ODDS_AZAMI = 240; // örnek adımı; sonuç açıksa 24 dövüş yeter, oran bir etiket sınırına yakınsa en çok 240'a uzar
const ODDS_SINIR = [0.3, 0.45, 0.62]; // yzOran'ın etiket sınırları
// Örnek yetti mi: oran en yakın etiket sınırından 2,2 standart sapma uzaktaysa ya da üst sınıra varıldıysa durulur.
export function oddsYeter(won: number, n: number): boolean {
  if (n < ODDS_ORNEK) return false;
  if (n >= ODDS_AZAMI) return true;
  const q = won / n, se = Math.sqrt(Math.max(0.01, q * (1 - q)) / n);
  return ODDS_SINIR.every((x) => Math.abs(q - x) > 2.2 * se);
}
// Örneğin tohumu oyuncu ve rakipten türer: aynı durumda etiket hep aynı, ama hiçbir rakip kalıcı olarak kayırılmaz.
function oddsTohum(p: Player, e: Encounter): number {
  const ham = [e.id, e.power, Math.round(p.health), duelPower(p, e.id), armorDefense(p), p.stats?.strength, p.stats?.stamina, p.stats?.intelligence, p.skills?.combat, weaponClass(p), (p.perks || []).join()].join("|");
  let h = 2166136261;
  for (let i = 0; i < ham.length; i++) h = Math.imul(h ^ ham.charCodeAt(i), 16777619);
  return h >>> 0;
}
// from/to: ekran örneği karelere böler; parçaların toplamı bölünmemiş hesapla aynıdır.
export function battleWins(p: Player, e: Encounter, from: number, to: number): number {
  if (!(p.health > 0)) return 0;
  let won = 0; const taban = oddsTohum(p, e);
  for (let i = from; i < to; i++) {
    let bs = startBattle(p, e, (taban + i * 2654435761) >>> 0);
    while (!bs.over && bs.round < 60) {
      let mv = sensibleMove(bs);
      if ((bs.breath ?? 100) < battleMoveCost(mv) && (bs.breath ?? 100) < (bs.breathMax ?? 100)) mv = "toparlan";
      bs = stepBattle(bs, p, mv);
    }
    if (bs.won) won++;
  }
  return won;
}
export function battleOdds(p: Player, e: Encounter): number {
  let won = 0, n = 0;
  while (!oddsYeter(won, n)) { won += battleWins(p, e, n, n + ODDS_ORNEK); n += ODDS_ORNEK; }
  return won / n;
}
