// Süs defteri: bulunduğun yerleşimdeki oyuncuların görünen süsleri (kuşanılmış görünüş, armağandan kalan süreli süs, cömert el).
// GET /v1/yerlesim ile gelir; portre ve ad çizen her yer buradan okur (sus-ui.tsx). Süre sunucudadır: istemci yalnız bitişi
// geçeni göstermez. Masada duyurulan armağanın süsü anonsla anında eklenir. Hiçbiri oyun mantığını etkilemez.
import { useSyncExternalStore } from "react";
import { applyParams } from "../i18n";
import type { YerlesimDurumu } from "./protokol";

/** Sunucu yerlesim/gosteri.ts `Sus`. */
export interface Sus {
  cerceve?: string; nisan?: string; sancak?: string; tabela?: string;
  /** Debdebe seviyesi; yalnız başkasına Debdebe armağanı verende. */
  comert?: string;
  /** Portrede ışık ve hilat: bitiş (ms). */
  isik?: number; hilat?: number;
  /** Adı sancaklı: bitiş ve sancağı çeken. */
  flama?: { bitis: number; kimden: string };
}
const METINLER = ["cerceve", "nisan", "sancak", "tabela", "comert"] as const;
const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Alan alan okur: tanımadığı ya da bozuk alan düşer, gerisi kalır. */
export function susCoz(v: unknown): Sus | null {
  if (!nesneMi(v)) return null;
  const s: Sus = {};
  for (const k of METINLER) if (typeof v[k] === "string") s[k] = v[k];
  for (const k of ["isik", "hilat"] as const) if (typeof v[k] === "number") s[k] = v[k];
  const f = v.flama;
  if (nesneMi(f) && typeof f.bitis === "number" && typeof f.kimden === "string") s.flama = { bitis: f.bitis, kimden: f.kimden };
  return Object.keys(s).length ? s : null;
}

let defter = new Map<string, Sus>();
let fark = 0; // sunucu saati - telefon saati
const dinleyen = new Set<() => void>();
const duyur = () => { for (const f of dinleyen) f(); };
const abone = (f: () => void) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; };

/** Her yerleşim yanıtında baştan yazılır (kimlikler yalnız o yerleşimde anlamlıdır). */
export function susDefteriYaz(y: YerlesimDurumu): void {
  fark = y.saat.simdi - Date.now();
  const yeni = new Map<string, Sus>();
  for (const [id, v] of Object.entries(y.susler ?? {})) { const s = susCoz(v); if (s) yeni.set(id, s); }
  defter = yeni;
  duyur();
}
/** Masada duyurulan armağan: alanın süsü yerleşim yenilenmeden görünür. */
export function susEkle(id: string, v: unknown): void {
  const s = susCoz(v);
  if (!s) return;
  defter = new Map(defter).set(id, { ...defter.get(id), ...s });
  duyur();
}

/** Süresi geçmiş süreli süsleri ayıklar. */
export function gecerliSus(s: Sus | null | undefined, simdi = Date.now() + fark): Sus | null {
  if (!s) return null;
  const { isik, hilat, flama, ...kalan } = s;
  const r: Sus = { ...kalan, ...(isik && isik > simdi ? { isik } : {}), ...(hilat && hilat > simdi ? { hilat } : {}), ...(flama && flama.bitis > simdi ? { flama } : {}) };
  return Object.keys(r).length ? r : null;
}
export const sus = (id: string | undefined): Sus | null => gecerliSus(id ? defter.get(id) : null);
export function useSus(id: string | undefined): Sus | null {
  useSyncExternalStore(abone, () => defter, () => defter);
  return sus(id);
}
/** Kalan süre: iki günden azsa saat, değilse gün. */
export function susKalan(t: (k: string) => string, bitis: number): string {
  const saat = Math.max(1, Math.ceil((bitis - Date.now() - fark) / 3_600_000));
  return saat < 48 ? applyParams(t("onl.sus.saat"), [saat]) : applyParams(t("onl.sus.gun"), [Math.ceil(saat / 24)]);
}
