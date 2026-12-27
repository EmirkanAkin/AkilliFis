// Yarım kalan iş: okunup kaydedilmemiş fiş ve okunamamış fotoğraf. Uygulama kapansa da telefonda durur.
// Fiş listesinden ayrı yazılır; taslak her değiştiğinde bütün liste yeniden yazılmasın.
import type { FisUrunu } from "./kayit.ts";

/** `okunamadi`: fişte bu ürünün fiyatı seçilemedi, kullanıcı girecek. */
export interface TaslakUrun extends FisUrunu { okunamadi?: boolean }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
/** Okunmamış fotoğrafın telefondaki yeri. Paylaşılan PDF'te `pdf` dosyanın adıdır, ölçüler 0'dır. */
export interface Foto { uri: string; en: number; boy: number; pdf?: string }
export interface Yarim { tempFis: Taslak; foto: Foto | null }

export const BOS_TASLAK: Taslak = { magazaAdi: "", tarih: "", toplamTutar: 0, kategori: "Diğer", urunler: [] };
export const taslakVar = (t: Taslak) => t.magazaAdi !== "" || t.toplamTutar > 0 || t.urunler.length > 0;

const AD = "fis-takip-taslak";
interface Depo { getItem(ad: string): Promise<string | null>; setItem(ad: string, deger: string): Promise<void>; removeItem(ad: string): Promise<void> }

export function taslakDeposu(depo: Depo) {
  let sira: Promise<void> = Promise.resolve();
  return {
    async oku(): Promise<Yarim | null> {
      try {
        const v = JSON.parse((await depo.getItem(AD)) ?? "null");
        if (!v) return null;
        return {
          tempFis: Array.isArray(v.tempFis?.urunler) ? { ...BOS_TASLAK, ...v.tempFis } : BOS_TASLAK,
          foto: typeof v.foto?.uri === "string" ? v.foto : null,
        };
      } catch {
        return null;
      }
    },
    /** Yazımlar sıraya girer; en son verilen kalır. Yazılamazsa taslak bu oturumda yine kullanılır. */
    yaz({ tempFis, foto }: Yarim): Promise<void> {
      const bos = !foto && !taslakVar(tempFis);
      return (sira = sira.then(() => (bos ? depo.removeItem(AD) : depo.setItem(AD, JSON.stringify({ tempFis, foto })))).catch(() => {}));
    },
  };
}
