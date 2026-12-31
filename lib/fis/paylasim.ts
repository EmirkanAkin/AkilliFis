// Başka uygulamadan "Paylaş" ile gelen dosyalardan hangilerinin okunacağını seçer.
export interface Paylasim { uri: string; pdf?: string; kaynak: string }
interface Gelen { value?: string; contentUri?: string | null; contentMimeType?: string | null; originalName?: string | null }

/** Sunucuya en çok 4 milyon base64 karakter gider. */
export const PDF_EN_COK = 3_000_000;
/** Galeriden ya da paylaşarak bir seferde alınan en çok fiş. */
export const TOPLU_EN_COK = 10;

/** Fotoğraflar ve PDF'ler; ötekiler atlanır. `pdf`: dosyanın adı. */
export const paylasimSec = (gelenler: readonly Gelen[]): Paylasim[] =>
  gelenler.flatMap(({ value, contentUri, contentMimeType, originalName }) => {
    const tur = contentMimeType?.toLowerCase() ?? "";
    const pdf = tur === "application/pdf";
    // Bağlantı paylaşılınca adres internetten gelir; yalnız telefondaki dosya okunur.
    if (!contentUri?.startsWith("file:") || !(pdf || tur.startsWith("image/"))) return [];
    return [{ uri: contentUri, ...(pdf ? { pdf: originalName || "Fiş.pdf" } : {}), kaynak: value || contentUri }];
  }).slice(0, TOPLU_EN_COK);
