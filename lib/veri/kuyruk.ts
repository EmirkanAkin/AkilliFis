// Kaydedilmeyi bekleyen fişler: çekilmiş ama okunmamış ya da okunmuş ama kontrol edilmemiş. Uygulama kapansa da
// telefonda durur. Fiş listesinden ayrı yazılır; fiş her düzeltildiğinde bütün liste yeniden yazılmasın.
import type { FisUrunu } from "./kayit.ts";

/** `okunamadi`: fişte bu ürünün fiyatı seçilemedi, kullanıcı girecek. */
export interface TaslakUrun extends FisUrunu { okunamadi?: boolean }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
/** Fotoğrafın ya da PDF'in telefondaki yeri. `pdf`: dosyanın adı. */
export interface Foto { uri: string; pdf?: string }
/** `fis` yoksa daha okunmamıştır. `hata`: okunamadı, kullanıcı yeniden denemeden bir daha yollanmaz. */
export interface Cekim { id: string; an: number; foto: Foto | null; fis?: Taslak; hata?: string }

/** Okunmayı bekleyen en eski çekim. */
export const siradaki = (kuyruk: Cekim[]) => kuyruk.find((c) => !c.fis && !c.hata && c.foto);
export const taslakToplami = (t: Taslak) => t.toplamTutar || t.urunler.reduce((n, u) => n + u.fiyat, 0);

const AD = "fis-takip-kuyruk";
const gecerli = (c: any): c is Cekim => typeof c?.id === "string" && (typeof c.foto?.uri === "string" || Array.isArray(c.fis?.urunler));
interface Depo { getItem(ad: string): Promise<string | null>; setItem(ad: string, deger: string): Promise<void>; removeItem(ad: string): Promise<void> }

export function kuyrukDeposu(depo: Depo, hata: () => void) {
  let sira: Promise<void> = Promise.resolve();
  return {
    async oku(): Promise<Cekim[]> {
      try {
        const v = JSON.parse((await depo.getItem(AD)) ?? "[]");
        return Array.isArray(v) ? v.filter(gecerli) : [];
      } catch {
        return [];
      }
    },
    /** Yazımlar sıraya girer; en son verilen kalır. */
    yaz(kuyruk: Cekim[]): Promise<void> {
      return (sira = sira.then(() => (kuyruk.length ? depo.setItem(AD, JSON.stringify(kuyruk)) : depo.removeItem(AD))).catch(hata));
    },
  };
}
