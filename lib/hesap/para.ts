// Para metni okuma/yazma. Türkçe biçim: 1.250,50

/** Firestore kuralı bundan büyük tutarı almaz (firestore.rules, `tutar`). */
export const TUTAR_EN_COK = 100_000_000;
/** Kaydedilebilir tutar: sıfırdan büyük, sınırı aşmıyor. */
export const tutarOlur = (n: number) => n > 0 && n <= TUTAR_EN_COK;

/** İki haneye yuvarlar; toplamlardaki kayan nokta artıklarını temizler. */
export const kurusla = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** "1.250,50", "45,90", "45.90", "1.250" ya da sayı → sayı. Okunamıyorsa null. */
export function paraOku(deger: unknown): number | null {
  if (typeof deger === "number") return Number.isFinite(deger) ? kurusla(deger) : null;
  if (typeof deger !== "string") return null;
  let m = deger.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(m)) return null;
  const virgul = m.lastIndexOf(",");
  const nokta = m.lastIndexOf(".");
  if (virgul >= 0 && nokta >= 0) {
    // İkisi de varsa sonda olan ondalık ayracıdır.
    m = virgul > nokta ? m.replace(/\./g, "").replace(",", ".") : m.replace(/,/g, "");
  } else if (virgul >= 0) {
    m = m.replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(m)) {
    m = m.replace(/\./g, "");
  }
  const n = Number(m);
  return Number.isFinite(n) ? kurusla(n) : null;
}

const grupla = (tam: string) => tam.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Sayıyı Türkçe biçimde yazar. Intl'e bağlı değildir, her cihazda aynı sonucu verir. */
export function paraYaz(deger: unknown, hane = 2): string {
  const n = paraOku(deger) ?? 0;
  const [tam, kesir] = Math.abs(n).toFixed(hane).split(".");
  const eksi = n < 0 && Number(Math.abs(n).toFixed(hane)) !== 0 ? "-" : "";
  return eksi + grupla(tam) + (kesir ? "," + kesir : "");
}

/** Bütçe gibi yerlerde: kuruş varsa gösterir, yoksa göstermez. */
export const paraKisa = (deger: unknown) =>
  paraYaz(deger, Number.isInteger(paraOku(deger) ?? 0) ? 0 : 2);

/**
 * Büyük yazılan tutarın `yer` genişliğine tek satırda sığacağı yazı boyu; sığıyorsa `enCok`.
 * Oranlar Figtree Bold'un ölçüsüdür: rakam 0,64, nokta ve virgül 0,26, sondaki küçük " TL" 0,63.
 */
export function sigacakBoy(tutar: string, enCok: number, yer: number): number {
  const rakam = tutar.replace(/\D/g, "").length;
  return Math.min(enCok, Math.floor(yer / (rakam * 0.64 + (tutar.length - rakam) * 0.26 + 0.63)));
}

export type Birim = "adet" | "kg" | "lt";
/** `fiyat` satırın tamamıdır. Tek adet üründe miktar yazılmaz; `birimFiyat` fişte yazan, indirimden önceki fiyattır. */
export interface Miktar { miktar?: number; birim?: Birim; birimFiyat?: number }
const BIRIMLER: Birim[] = ["adet", "kg", "lt"];
export const BIRIM_ADI: Record<Birim, string> = { adet: "adet", kg: "kg", lt: "litre" };

/** "2", "0,755" ya da sayı → en çok üç haneli sayı. Okunamıyorsa null. */
export function miktarOku(deger: unknown): number | null {
  const n = typeof deger === "number" ? deger : typeof deger === "string" && deger.trim() ? Number(deger.trim().replace(",", ".")) : NaN;
  const yuvarlak = Math.round(n * 1000) / 1000;
  return yuvarlak > 0 && yuvarlak < 100_000 ? yuvarlak : null;
}
export const miktarYaz = (n: number) => String(miktarOku(n) ?? "").replace(".", ",");

/** Miktar bilgisini denetler. Yoksa, bozuksa ya da "1 adet" ise boş nesne döner; Firestore undefined kabul etmez. */
export function miktarAl(u: { miktar?: unknown; birim?: unknown; birimFiyat?: unknown; fiyat?: unknown }): Miktar {
  const miktar = miktarOku(u.miktar);
  const birim = BIRIMLER.find((b) => b === u.birim) ?? "adet";
  if (miktar === null || (miktar === 1 && birim === "adet")) return {};
  const birimFiyat = paraOku(u.birimFiyat) || kurusla((paraOku(u.fiyat) ?? 0) / miktar);
  return { miktar, birim, ...(birimFiyat > 0 ? { birimFiyat } : {}) };
}

/** Fişteki gibi: "2 x 109,00" ya da "0,755 kg x 40,00". Tek adet üründe boş. */
export const miktarMetni = ({ miktar, birim = "adet", birimFiyat }: Miktar) =>
  miktar ? `${miktarYaz(miktar)}${birim === "adet" ? (birimFiyat ? "" : " adet") : ` ${BIRIM_ADI[birim]}`}${birimFiyat ? ` x ${paraYaz(birimFiyat)}` : ""}` : "";

/** Yazarken biçimlendirir: "1250,5" → "1.250,5". Yapıştırılan "45.90" da doğru okunur. Sınırı aşan rakam yazılmaz. */
export function paraGirdi(yeni: string, onceki = ""): string {
  if (yeni.length - onceki.length > 1) {
    const n = paraOku(yeni);
    return n === null ? "" : Math.abs(n) > TUTAR_EN_COK ? onceki : paraKisa(Math.abs(n));
  }
  // Bazı klavyelerde ondalık tuşu noktadır.
  let m = yeni.length > onceki.length && yeni.endsWith(".") ? yeni.slice(0, -1) + "," : yeni;
  m = m.replace(/[^\d,]/g, "");
  const virgul = m.indexOf(",");
  const tam = (virgul < 0 ? m : m.slice(0, virgul)).replace(/^0+(?=\d)/, "").slice(0, 8);
  if (virgul < 0) return grupla(tam);
  return grupla(tam || "0") + "," + m.slice(virgul + 1).replace(/,/g, "").slice(0, 2);
}
