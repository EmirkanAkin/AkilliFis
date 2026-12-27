// Başka uygulamadan "Paylaş" ile gelen dosyalardan hangisinin okunacağını seçer.
export interface Paylasim { pdf: boolean; uri: string; ad: string; kaynak: string }
interface Gelen { value?: string; contentUri?: string | null; contentMimeType?: string | null; originalName?: string | null }

/** Sunucuya en çok 4 milyon base64 karakter gider. */
export const PDF_EN_COK = 3_000_000;

/** İlk fotoğraf ya da PDF; ikisi de yoksa `null`. */
export function paylasimSec(gelenler: readonly Gelen[]): Paylasim | null {
  for (const { value, contentUri, contentMimeType, originalName } of gelenler) {
    const tur = contentMimeType?.toLowerCase() ?? "";
    const pdf = tur === "application/pdf";
    // Bağlantı paylaşılınca adres internetten gelir; yalnız telefondaki dosya okunur.
    if (!contentUri?.startsWith("file:") || !(pdf || tur.startsWith("image/"))) continue;
    return { pdf, uri: contentUri, ad: originalName || (pdf ? "Fiş.pdf" : "Fotoğraf"), kaynak: value || contentUri };
  }
  return null;
}
