// Telefondaki kayıt defteri: saf işlevler. Her değişiklik önce buraya yazılır, sonra buluta gönderilir.
import { fisSirala } from "../hesap/istatistik.ts";
import { kategoriCevir } from "../hesap/kategoriler.ts";
import { paraOku, type Miktar } from "../hesap/para.ts";

export interface FisUrunu extends Miktar { ad: string; fiyat: number; kategori: string }
export interface Fis {
  id: string;
  magaza_adi: string;
  tarih: string;
  toplam_tutar: number | string;
  kategori: string;
  /** Eklendiği an (ms). */
  eklenme: number;
  urunler: FisUrunu[];
}
/** Buluta gitmeyi bekleyen değişiklik. `kopya`: başka hesaptan taşındı, aynısı bulutta olabilir. */
export interface Bekleyen { surum: number; silindi?: true; kopya?: true }
export interface Defter {
  tumFisler: Fis[];
  bekleyen: Record<string, Bekleyen>;
  /** Buluttan bu ana kadarki değişiklikler alındı (ms). null: bütün kayıtlar bir kez okunacak. */
  imlec: number | null;
}
export const BOS_DEFTER: Defter = { tumFisler: [], bekleyen: {}, imlec: null };

const isaretle = (d: Defter, id: string, ek: Partial<Bekleyen> = {}) => ({ ...d.bekleyen, [id]: { surum: (d.bekleyen[id]?.surum ?? 0) + 1, ...ek } });

export const fisYaz = (d: Defter, fis: Fis): Defter => ({
  ...d,
  tumFisler: fisSirala([...d.tumFisler.filter((f) => f.id !== fis.id), fis]),
  bekleyen: isaretle(d, fis.id),
});

export const fisKaldir = (d: Defter, id: string): Defter => ({
  ...d,
  tumFisler: d.tumFisler.filter((f) => f.id !== id),
  bekleyen: isaretle(d, id, { silindi: true }),
});

/** Gönderim bitti; `giden`: kimlik -> gönderilen sürüm. Bu arada yeniden değişen (sürümü ilerleyen) kayıt beklemeye devam eder. */
export const gonderildi = (d: Defter, giden: Map<string, number>): Defter =>
  ({ ...d, bekleyen: Object.fromEntries(Object.entries(d.bekleyen).filter(([id, b]) => giden.get(id) !== b.surum)) });

/** Alanların sırası önemsizdir; buluttan gelen fişte sıra farklı olur. */
const ayni = (a: any, b: any): boolean => a === b || (!!a && !!b && typeof a === "object" && typeof b === "object"
  && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => ayni(a[k], b[k])));

/** Buluttan gelen değişiklikler. Telefonda gönderilmeyi bekleyen kaydın üstüne yazmaz. Kendi gönderdiğimiz fiş geri gelince liste yeniden kurulmaz. */
export function uzaktanAl(d: Defter, gelen: Fis[], silinen: string[], imlec: number): Defter {
  const eldeki = new Map(d.tumFisler.map((f) => [f.id, f]));
  const yeni = new Map(gelen.filter((f) => !d.bekleyen[f.id] && !ayni(eldeki.get(f.id), f)).map((f) => [f.id, f]));
  const giden = new Set(silinen.filter((id) => !d.bekleyen[id]));
  if (!yeni.size && !d.tumFisler.some((f) => giden.has(f.id))) return { ...d, imlec };
  return { ...d, imlec, tumFisler: fisSirala([...d.tumFisler.filter((f) => !yeni.has(f.id) && !giden.has(f.id)), ...yeni.values()]) };
}

const parmakIzi = (f: Fis) => `${f.eklenme}|${f.magaza_adi}|${f.tarih}|${paraOku(f.toplam_tutar)}|${f.urunler.length}`;

/** Buluttaki listenin tamamı geldi. Yalnız henüz gönderilmemiş yerel değişiklikler korunur. */
export function tamListe(d: Defter, buluttaki: Fis[], imlec: number): Defter {
  const izler = new Set(buluttaki.filter((f) => f.eklenme).map(parmakIzi));
  const bekleyen = { ...d.bekleyen };
  // Hesap değişince taşınan fiş yeni hesapta zaten varsa ikinci kez eklenmez.
  for (const f of d.tumFisler) if (bekleyen[f.id]?.kopya && izler.has(parmakIzi(f))) delete bekleyen[f.id];
  return {
    bekleyen,
    imlec,
    tumFisler: fisSirala([...buluttaki.filter((f) => !bekleyen[f.id]), ...d.tumFisler.filter((f) => bekleyen[f.id] && !bekleyen[f.id].silindi)]),
  };
}

/** Hesap değişti: eldeki fişler yeni kimliklerle yeni hesaba gönderilmek üzere sıraya girer. */
export function hesabaTasi(d: Defter, yeniId: () => string): Defter {
  const tumFisler = d.tumFisler.map((f) => ({ ...f, id: yeniId() }));
  return { tumFisler, imlec: null, bekleyen: Object.fromEntries(tumFisler.map((f) => [f.id, { surum: 1, kopya: true }])) };
}

/** Eski kategori adlarını yenisine çevirir; değişmeyen fiş aynı nesne kalır. */
export function kategorileriCevir(fisler: Fis[]): Fis[] {
  const eski = (k: string) => kategoriCevir(k) !== k;
  return fisler.map((f) => (eski(f.kategori) || f.urunler.some((u) => eski(u.kategori))
    ? { ...f, kategori: kategoriCevir(f.kategori), urunler: f.urunler.map((u) => ({ ...u, kategori: kategoriCevir(u.kategori) })) } : f));
}

/** 2.1.0 ve öncesinde ürünler ayrı listedeydi; telefondaki eski kaydı yeni biçime çevirir. */
export function eskidenCevir(fisler: any[], urunler: any[]): Fis[] {
  const fiseGore = new Map<string, FisUrunu[]>();
  for (const u of urunler) fiseGore.set(u.fis_id, [...(fiseGore.get(u.fis_id) ?? []), { ad: String(u.urun_adi ?? ""), fiyat: paraOku(u.fiyat) ?? 0, kategori: String(u.kategori ?? "Diğer") }]);
  return kategorileriCevir(fisler.map((f) => ({
    id: f.id,
    magaza_adi: String(f.magaza_adi ?? ""),
    tarih: String(f.tarih ?? ""),
    toplam_tutar: f.toplam_tutar ?? 0,
    kategori: String(f.kategori ?? "Diğer"),
    eklenme: f.eklenme ?? 0,
    urunler: f.urunler ?? fiseGore.get(f.id) ?? [],
  })));
}
