// Ana ekran rehberi (yayın öncesi oynanabilirlik): tek seferlik bağlamsal ipucu şeridi ve "Sıradaki adım" önerileri.
// Yalnız arayüz; görüldü bilgisi kayıtta (GameState.ipucu bit alanı, vârise geçer). Uyarı/çip ve ay notuyla tekrar etmez.
import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { DesignPressable as Pressable } from "../../design-pressable";
import { GameIcon } from "../../icons";
import { MK, MkPanel } from "../../home-mockup-ui";
import { hap } from "../../haptics";
import { applyParams, renderEvt } from "../../i18n";
import { F } from "../../theme";
import type { Lang } from "../../locale-data";
import { pendingMonthScene } from "../../month-scene-state";
import { IPUCU_BIT, pendingPerkCount, aktifNiyet, niyetBekliyor, sinavDurumu, inJail, hedefAdimi, type GameState } from "../../game";
import { isOgreticiEnabled } from "../../ogretici";

/** `git`: dokununca gidilecek yer (reşit anı); `bit` 0 ise yalnız bu oturumda kapanır. */
export type Ipucu = { bit: number; key: string; icon: string; git?: { k: string; to: string } };
let ilkKapandi = false;
export const ilkIpucunuKapat = () => { ilkKapandi = true; };
// Öncelik: ilk ayda pusula > on üç yaşın kapısı > ilk kararın ardından "hatırlanır" > ilk açlık > 3. ayda uzun basma. Ölüyken ya da öğretici kapalıyken yok.
export function ipucuSec(s: GameState): Ipucu | null {
  const p = s.player, b = s.ipucu || 0;
  if (p.dead || !isOgreticiEnabled()) return null;
  if (s.turn < 2 && (p.generation || 1) === 1 && !ilkKapandi && !pendingMonthScene(s)) return { bit: 0, key: "ana.ipucu.ilk", icon: "compass" };
  if (p.age === 13 && !(b & IPUCU_BIT.resit) && !pendingMonthScene(s)) return { bit: IPUCU_BIT.resit, key: "ana.ipucu.resit", icon: "meslek", git: niyetBekliyor(s) ? { k: "resit.git.niyet", to: "/oyun/karakter" } : { k: "resit.git.meslek", to: "/oyun/meslek" } };
  if (!(b & IPUCU_BIT.karar) && s.monthScene?.turn === s.turn && s.monthScene.secim) return { bit: IPUCU_BIT.karar, key: "ipucu.karar", icon: "hourglass" };
  if (!(b & IPUCU_BIT.aclik) && p.age >= 13 && p.hunger < 40) return { bit: IPUCU_BIT.aclik, key: "ipucu.aclik", icon: "ye" };
  if (!(b & IPUCU_BIT.uzunBas) && s.turn >= 3 && !pendingMonthScene(s)) return { bit: IPUCU_BIT.uzunBas, key: "ipucu.uzunBas", icon: "hourglass" };
  return null;
}

// Tek satır; satırın tamamı dokunulur, dokununca biter.
export function IpucuSerit({ ipucu, rtl, t, onClose }: { ipucu: Ipucu; rtl: boolean; t: (k: string) => string; onClose: () => void }) {
  const row = rtl ? "row-reverse" as const : "row" as const, eylem = t(ipucu.git?.k ?? "ipucu.tamam");
  return <MkPanel style={{ marginBottom: 10 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${t(ipucu.key)} ${eylem}`} onPress={onClose} style={{ minHeight: 44, flexDirection: row, alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 6 }}>
      <GameIcon name={ipucu.icon} size={16} color={MK.gold} />
      <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 14, lineHeight: 19, color: MK.ink, textAlign: rtl ? "right" : "left" }}>{t(ipucu.key)}</Text>
      <Text style={{ maxWidth: "42%", fontFamily: F.display, fontSize: 12.5, letterSpacing: 0.5, color: MK.gold, textAlign: rtl ? "left" : "right" }}>{eylem}</Text>
    </Pressable>
  </MkPanel>;
}

export type Adim = { key: string; text: string; icon: string; to: string };
// En çok 3 öneri; ay kararı beklerken gösterilmez (önce karar). Hesaplar ve açlık uyarı çiplerinde, ay notu Ay Özeti'nde durur.
export function siradakiAdimlar(s: GameState, t: (k: string) => string, notKey?: string): Adim[] {
  const p = s.player; if (p.dead || inJail(p) || pendingMonthScene(s)) return [];
  const out: Adim[] = [];
  if (p.stat_points > 0) out.push({ key: "stat", text: applyParams(t("sira.stat"), [p.stat_points]), icon: "fist", to: "/oyun/karakter" });
  if (pendingPerkCount(p, aktifNiyet(s)) > 0) out.push({ key: "huner", text: t("sira.huner"), icon: "medal", to: "/oyun/beceriler" });
  if (niyetBekliyor(s) && notKey !== "not.niyet") out.push({ key: "niyet", text: t("sira.niyet"), icon: "scroll", to: "/oyun/karakter" });
  if (p.profession !== "işsiz" && sinavDurumu(s)?.hazir) out.push({ key: "sinav", text: t("sira.sinav"), icon: "meslek", to: "/oyun/meslek" });
  if (p.age >= 13 && p.profession === "işsiz" && p.money < 20) out.push({ key: "is", text: t("sira.is"), icon: "akce", to: "/oyun/meslek" });
  const h = out.length < 2 ? hedefAdimi(s) : null; // 30'undan sonra: tek somut hedef
  if (h && h.k.replace("sira.h.", "not.") !== notKey) out.push({ key: h.k, text: renderEvt(h.k, "", h.p, (s.dil || "tr") as Lang, t, p.gender === "kadın"), icon: h.icon, to: h.to });
  return out.slice(0, 3);
}

/** Gündem panelinin başında durur (ana sayfada satır tutmaz). `hepsi`: katlanmadan. */
export function SiradakiAdim({ items, hepsi = false, rtl, t, onGo }: { items: Adim[]; hepsi?: boolean; rtl: boolean; t: (k: string) => string; onGo: (to: string) => void }) {
  const [acikMi, setAcik] = useState(false), ilk = items[0]?.key, acik = hepsi || acikMi;
  useEffect(() => setAcik(false), [ilk]); // iş bitince satır yine tek kalır
  if (!items.length) return null;
  const row = rtl ? "row-reverse" as const : "row" as const, gizli = hepsi ? 0 : items.length - 1;
  return <MkPanel style={hepsi ? { marginBottom: 10, marginHorizontal: 0 } : { marginBottom: 10 }}>
    {(acik ? items : items.slice(0, 1)).map((a, i) => <View key={a.key} style={{ flexDirection: row, alignItems: "stretch" }}>
      <Pressable accessibilityRole="button" accessibilityLabel={i ? a.text : `${t("sira.baslik")}: ${a.text}`} onPress={() => onGo(a.to)} style={{ flex: 1, minWidth: 0, minHeight: 44, flexDirection: row, alignItems: "center", gap: 8, paddingHorizontal: 12 }}>
        <GameIcon name={i ? a.icon : "compass"} size={16} color={MK.gold} />
        <Text numberOfLines={acik ? 2 : 1} style={{ flex: 1, minWidth: 0, fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: MK.ink, textAlign: rtl ? "right" : "left" }}>{a.text}</Text>
        {i || !gizli ? <Text style={{ fontFamily: F.serif, fontSize: 20, lineHeight: 22, color: MK.gold }}>{rtl ? "‹" : "›"}</Text> : null}
      </Pressable>
      {!i && gizli ? <Pressable accessibilityRole="button" accessibilityLabel={applyParams(t("ana.adim.diger"), [gizli])} accessibilityState={{ expanded: acik }} onPress={() => { hap("tap"); setAcik(!acik); }} style={{ minWidth: 48, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: F.serif, fontSize: 14.5, lineHeight: 19, color: MK.gold }}>{acik ? "−" : `+${gizli}`}</Text>
      </Pressable> : null}
    </View>)}
  </MkPanel>;
}
