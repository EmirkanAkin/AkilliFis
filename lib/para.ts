// Para metni okuma/yazma. Türkçe biçim: 1.250,50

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

/** Yazarken biçimlendirir: "1250,5" → "1.250,5". Yapıştırılan "45.90" da doğru okunur. */
export function paraGirdi(yeni: string, onceki = ""): string {
  if (yeni.length - onceki.length > 1) {
    const n = paraOku(yeni);
    return n === null ? "" : paraKisa(Math.abs(n));
  }
  // Bazı klavyelerde ondalık tuşu noktadır.
  let m = yeni.length > onceki.length && yeni.endsWith(".") ? yeni.slice(0, -1) + "," : yeni;
  m = m.replace(/[^\d,]/g, "");
  const virgul = m.indexOf(",");
  const tam = (virgul < 0 ? m : m.slice(0, virgul)).replace(/^0+(?=\d)/, "").slice(0, 9);
  if (virgul < 0) return grupla(tam);
  return grupla(tam || "0") + "," + m.slice(virgul + 1).replace(/,/g, "").slice(0, 2);
}
