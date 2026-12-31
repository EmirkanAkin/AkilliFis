// Profil belgesinde duran eşlemeler: kategori bütçeleri, düzenli ödemeler ve "aynı ürün mü?" cevapları.
// Her satır ayrı gönderilir; iki telefonda değişen iki ayrı satır birbirini ezmez.
import { deleteField, FieldPath, setDoc, type DocumentReference } from "firebase/firestore";

import type { Kararlar } from "../hesap/fiyat.ts";
import type { Odemeler } from "../hesap/odeme.ts";

export interface Ayarlar { kategori_butce: Record<string, number>; duzenli: Odemeler; kararlar: Kararlar }
export type Alan = keyof Ayarlar;
export interface AyarDefteri {
  ayarlar: Ayarlar;
  /** Buluta gitmeyi bekleyen satırlar: "duzenli/k3f9". */
  ayarBekleyen: string[];
}
export const BOS_AYARLAR: AyarDefteri = { ayarlar: { kategori_butce: {}, duzenli: {}, kararlar: {} }, ayarBekleyen: [] };
const ALANLAR = Object.keys(BOS_AYARLAR.ayarlar) as Alan[];

/** Kategori adında da "/" olabilir; yalnız ilki ayırır. */
const ayikla = (yol: string): [Alan, string] => [yol.slice(0, yol.indexOf("/")) as Alan, yol.slice(yol.indexOf("/") + 1)];
const satir = (a: Ayarlar, alan: Alan, anahtar: string): unknown => (a[alan] as Record<string, unknown>)[anahtar];

/** Satırları yazar; `null` olan silinir. */
export function ayarYaz<A extends Alan>(d: AyarDefteri, alan: A, degisen: { [k: string]: Ayarlar[A][string] | null }): AyarDefteri {
  const yeni: Record<string, unknown> = { ...d.ayarlar[alan] };
  for (const [k, v] of Object.entries(degisen)) if (v === null) delete yeni[k]; else yeni[k] = v;
  return { ayarlar: { ...d.ayarlar, [alan]: yeni }, ayarBekleyen: [...new Set([...d.ayarBekleyen, ...Object.keys(degisen).map((k) => `${alan}/${k}`)])] };
}

/** Yalnız bekleyen satırları profil belgesine yazar; telefonda silinmiş olan bulutta da silinir. */
export function ayarGonder(belge: DocumentReference, d: AyarDefteri): Promise<void> {
  const veri: Record<string, Record<string, unknown>> = {};
  const yollar = d.ayarBekleyen.map(ayikla);
  for (const [alan, k] of yollar) (veri[alan] ??= {})[k] = satir(d.ayarlar, alan, k) ?? deleteField();
  // `merge: true` satırın eski alanlarını bırakırdı; burada satır bütünüyle değişir.
  return setDoc(belge, { id: belge.id, ...veri }, { mergeFields: ["id", ...yollar.map(([alan, k]) => new FieldPath(alan, k))] });
}

/** Gönderim bitti. Bu arada yeniden değişen satır beklemeye devam eder. */
export const ayarGonderildi = (d: AyarDefteri, giden: AyarDefteri): AyarDefteri => ({
  ...d,
  ayarBekleyen: d.ayarBekleyen.filter((yol) => { const [alan, k] = ayikla(yol); return !giden.ayarBekleyen.includes(yol) || satir(d.ayarlar, alan, k) !== satir(giden.ayarlar, alan, k); }),
});

/** Buluttaki belgenin tamamı geldi. Gönderilmeyi bekleyen satırlarda telefondaki geçerlidir. */
export function uzaktanAyar(d: AyarDefteri, belge: Record<string, any>): AyarDefteri {
  const ayarlar = { ...d.ayarlar } as Record<Alan, Record<string, unknown>>;
  let degisti = false;
  for (const alan of ALANLAR) {
    const [eski, yeni] = [ayarlar[alan], { ...belge[alan] } as Record<string, unknown>];
    for (const yol of d.ayarBekleyen) {
      const [a, k] = ayikla(yol);
      if (a !== alan) continue;
      if (k in eski) yeni[k] = eski[k]; else delete yeni[k];
    }
    // İçeriği aynı kalan satır aynı nesne kalır; hesaplar boşuna yenilenmez.
    for (const k of Object.keys(yeni)) if (k in eski && ayni(eski[k], yeni[k])) yeni[k] = eski[k];
    if (Object.keys(eski).length === Object.keys(yeni).length && Object.keys(yeni).every((k) => eski[k] === yeni[k])) continue;
    ayarlar[alan] = yeni;
    degisti = true;
  }
  return degisti ? { ...d, ayarlar: ayarlar as Ayarlar } : d;
}
/** Satırlar düz değer ya da tek katlı nesnedir. */
function ayni(a: any, b: any): boolean {
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return a === b;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]);
}

/** Hesap değişti: bütün satırlar yeni hesaba gönderilir. */
export const hepsiniGonder = (d: AyarDefteri): AyarDefteri => ({ ...d, ayarBekleyen: ALANLAR.flatMap((alan) => Object.keys(d.ayarlar[alan]).map((k) => `${alan}/${k}`)) });
