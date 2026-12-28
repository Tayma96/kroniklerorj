// Han salonunun ince çizgili simgeleri (ikon setinde karşılığı yok): mikrofon, kalem, bohça, kadeh, sofra, davet.
import Svg, { Circle, Ellipse, Path } from "react-native-svg";

export type HanSimgesi = "mik" | "mikKapali" | "yaz" | "armagan" | "ikram" | "masa" | "arti" | "gonder" | "kisiler" | "daha" | "saz" | "zar" | "perde";
export function Simge({ ad, boyut = 22, renk }: { ad: HanSimgesi; boyut?: number; renk: string }) {
  const c = { stroke: renk, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return <Svg width={boyut} height={boyut} viewBox="0 0 24 24">
    {ad === "mik" || ad === "mikKapali" ? <>
      <Path {...c} d="M12 3.200a2.900 2.900 0 0 1 2.900 2.900v5.300a2.900 2.900 0 0 1-5.800 0V6.100A2.900 2.900 0 0 1 12 3.200Z" fill={ad === "mik" ? renk : "none"} fillOpacity={0.28} />
      <Path {...c} d="M5.900 11.200a6.100 6.100 0 0 0 12.200 0M12 17.300v3.300M8.800 20.600h6.400" />
      {ad === "mikKapali" ? <Path {...c} strokeWidth={2} d="M4.200 3.800 19.800 20.200" /> : null}
    </> : null}
    {ad === "yaz" ? <Path {...c} d="M4 5.500h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8.500L7 20.300v-3.800H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM7.500 9.700h9M7.500 12.900h5.500" /> : null}
    {ad === "zar" ? <><Path {...c} d="M4.500 8.200 12 4l7.500 4.200v7.600L12 20l-7.500-4.200ZM4.500 8.200 12 12.400l7.500-4.200M12 12.400V20" fill={renk} fillOpacity={0.14} /><Circle cx="12" cy="8.200" r="1.100" fill={renk} /><Circle cx="7" cy="12" r="1" fill={renk} /><Circle cx="9.500" cy="15.800" r="1" fill={renk} /><Circle cx="15.800" cy="13.900" r="1.100" fill={renk} /></> : null}
    {ad === "armagan" ? <>
      <Path {...c} d="M4.400 11.200h15.200l-1.100 8.300a1.200 1.200 0 0 1-1.200 1H6.700a1.200 1.200 0 0 1-1.200-1ZM3.400 7.900h17.200v3.300H3.400Z" fill={renk} fillOpacity={0.22} />
      <Path {...c} d="M12 7.900v12.600M12 7.700C9.800 7.700 7 7 7 5.100 7 3.900 7.900 3.200 8.900 3.200c1.900 0 3.100 2.500 3.100 4.500ZM12 7.700c2.200 0 5-.7 5-2.600 0-1.200-.9-1.900-1.900-1.900-1.900 0-3.100 2.500-3.100 4.500Z" />
    </> : null}
    {ad === "ikram" ? <Path {...c} d="M4.500 9.500h12.700l-1.300 7.300a2.200 2.200 0 0 1-2.200 1.800H8a2.200 2.200 0 0 1-2.200-1.800ZM17 11h1.500a2 2 0 0 1 0 4.400h-2.200M3.800 21h14.200M8.600 6.700c-.9-1.200.9-1.900 0-3.300M12.600 6.700c-.9-1.200.9-1.900 0-3.300" /> : null}
    {ad === "masa" ? <><Ellipse cx="12" cy="10.200" rx="7.300" ry="3" {...c} fill={renk} fillOpacity={0.22} /><Path {...c} d="M9 13.100 8 19M15 13.100 16 19" /><Circle cx="3.900" cy="15.800" r="1.500" {...c} /><Circle cx="20.100" cy="15.800" r="1.500" {...c} /><Circle cx="12" cy="4" r="1.500" {...c} /></> : null}
    {ad === "perde" ? <><Path {...c} d="M3 4h18M4.500 4v16c2.800-.6 4.500-3.200 4.500-6.500C9 10 10.800 7 11.700 4M19.500 4v16c-2.800-.6-4.500-3.200-4.500-6.500C15 10 13.200 7 12.300 4" fill={renk} fillOpacity={0.18} /></> : null}
    {ad === "arti" ? <Path {...c} strokeWidth={2} d="M12 5v14M5 12h14" /> : null}
    {ad === "gonder" ? <Path {...c} d="M4 12 20 4.500l-4.600 15L11.600 13ZM11.600 13 20 4.500" fill={renk} fillOpacity={0.22} /> : null}
    {ad === "kisiler" ? <><Circle cx="9" cy="8" r="3.200" {...c} /><Path {...c} d="M3 19.500c.4-3.600 2.900-5.500 6-5.500s5.600 1.900 6 5.500M15.500 5.200a3 3 0 0 1 0 5.700M17.300 14.300c2.100.6 3.400 2.400 3.700 5.200" /></> : null}
    {ad === "daha" ? <><Circle cx="5.500" cy="12" r="1.700" fill={renk} /><Circle cx="12" cy="12" r="1.700" fill={renk} /><Circle cx="18.500" cy="12" r="1.700" fill={renk} /></> : null}
    {ad === "saz" ? <Path {...c} d="M20.500 3.500 11.300 12.700M18.600 3.400l2 2M11.900 10.300c-2.200-.9-4.800-.2-6.600 1.600-2.500 2.500-2.800 6-.8 8s5.500 1.700 8-.8c1.800-1.800 2.500-4.400 1.600-6.600ZM8.600 15.400h.1" /> : null}
  </Svg>;
}
