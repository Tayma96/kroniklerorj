import Svg, { Path } from "react-native-svg";
import { ICON_PATHS } from "./icon-paths";
import { C } from "./theme";

// Oyun kavramı → game-icons adı. Eksikse emoji'ye düşmez; boş döner.
export const ICON: Record<string, string> = {
  // Sekmeler / ana
  ana: "flame", karakter: "shield", iliskiler: "family", menu: "scroll-open",
  // Geçim
  meslek: "anvil", pazar: "scales", mulkler: "castle", firsatlar: "compass", mektep: "graduate-cap",
  // Güç & mevki
  orgutler: "crown", sosyal: "prayer-beads", savas: "crossed-swords", suc: "hood",
  // Diyar & soy
  sehir: "house", haberler: "scroll", hanedan: "banner",
  // Kayıt & anı
  tarih: "book", roman: "scroll-open", ayarlar: "cog",
  // Aksiyonlar
  ye: "bread", calis: "anvil", ilerle: "hourglass",
  // Özellikler
  guc: "fist", zeka: "book", karizma: "lyre", dayaniklilik: "boot",
  saglik: "healing", tokluk: "wheat", akce: "coins",
  // Diğer
  evlilik: "ring", dogum: "baby", olum: "tombstone", zafer: "trophy", silah: "crossed-swords",
  // Çevrimiçi ekranların kullandığı kavram adları (tabloda karşılığı yoktu, ikon sessizce boş kalıyordu)
  kasaba: "castle", gizli: "eye", award: "medal", gift: "gems", sparkles: "star", shirt: "hood", hammer: "anvil", package: "backpack",
  store: "house", send: "scroll", unlink: "x", handshake: "ring", flag: "banner", vote: "scroll-open", users: "family",
  "check-circle": "check", "package-check": "check", "book-open": "scroll-open", "refresh-cw": "hourglass", "hands-helping": "family",
  "key-round": "shield", "shield-alert": "shield", "hand-heart": "bread", "calendar-heart": "sun", "arrow-down-to-line": "coins",
  "hand-coins": "coins", "user-plus": "family", "user-minus": "walk", "log-out": "walk",
};

export function GameIcon({ name, size = 22, color = C.gold }: { name: string; size?: number; color?: string }) {
  const key = ICON[name] || name;
  const paths = ICON_PATHS[key];
  if (!paths) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      {paths.map((d, i) => <Path key={i} d={d} fill={color} />)}
    </Svg>
  );
}
