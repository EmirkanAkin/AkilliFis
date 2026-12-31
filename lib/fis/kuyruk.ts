// Kaydedilmeyi bekleyen fişler: çekilmiş ama okunmamış ya da okunmuş ama kontrol edilmemiş. Uygulama kapansa da
// telefonda durur. Fiş listesinden ayrı yazılır; fiş her düzeltildiğinde bütün liste yeniden yazılmasın.
import type { FisUrunu } from "../veri/kayit.ts";

/** `okunamadi`: fişte bu ürünün fiyatı seçilemedi, kullanıcı girecek. */
export interface TaslakUrun extends FisUrunu { okunamadi?: boolean }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
/** Fotoğrafın ya da PDF'in telefondaki yeri. `pdf`: dosyanın adı. */
export interface Foto { uri: string; pdf?: string }
/**
 * `fis` yoksa daha okunmamıştır. `hata`: okunamadı, kullanıcı yeniden denemeden bir daha yollanmaz.
 * `elle`: kullanıcı okunan fişi düzeltmeye başladı, artık kendiliğinden değişmez.
 * `onceki`: fiş baştan okutulurken eldeki okuma; yenisi daha kötüyse ya da olmazsa ona dönülür.
 */
export interface Cekim { id: string; an: number; foto: Foto | null; fis?: Taslak; elle?: true; hata?: string; onceki?: Taslak }

/** Okunmayı bekleyen en eski çekim. */
export const siradaki = (kuyruk: Cekim[]) => kuyruk.find((c) => !c.fis && !c.hata && c.foto);
export const taslakToplami = (t: Taslak) => t.toplamTutar || t.urunler.reduce((n, u) => n + u.fiyat, 0);

const fiyatsiz = (t: Taslak) => t.urunler.filter((u) => u.okunamadi).length;
/** Okuma bitince çekimin yeni hâli. Baştan okutulan fişte fiyatı daha çok okunan kalır. */
export function okumaBitti({ onceki, ...c }: Cekim, sonuc: { fis: Taslak } | { hata: string }): Cekim {
  if (!onceki) return { ...c, ...sonuc };
  if ("hata" in sonuc) return { ...c, ...sonuc, onceki };
  if (!sonuc.fis.urunler.length || fiyatsiz(sonuc.fis) > fiyatsiz(onceki)) return { ...c, fis: onceki };
  const { elle: _elle, ...yeni } = c;
  return { ...yeni, fis: sonuc.fis };
}
export const bastanOkunacak = ({ fis, hata: _hata, ...c }: Cekim): Cekim => (fis && c.foto ? { ...c, onceki: fis } : fis ? { ...c, fis } : c);
export const oncekineDonen = ({ onceki, hata, ...c }: Cekim): Cekim => (onceki ? { ...c, fis: onceki } : hata ? { ...c, hata } : c);

const AD = "fis-takip-kuyruk";
const gecerli = (c: any): c is Cekim => typeof c?.id === "string" && (typeof c.foto?.uri === "string" || Array.isArray(c.fis?.urunler));
interface Depo { getItem(ad: string): Promise<string | null>; setItem(ad: string, deger: string): Promise<void>; removeItem(ad: string): Promise<void> }

/** Kuyruk kaydı okunamadığında klasörde duran fotoğraflardan yeniden kurulur; hepsi baştan okunur. */
export const dosyalardanKur = (dosyalar: { id: string; foto: Foto }[]): Cekim[] =>
  dosyalar.map(({ id, foto }) => ({ id, an: Number.parseInt(id, 10) || Date.now(), foto })).sort((a, b) => a.an - b.an);

export function kuyrukDeposu(depo: Depo, hata: () => void) {
  let sira: Promise<void> = Promise.resolve();
  return {
    /** `bozuk`: kayıt okunamadı ya da bir kısmı anlaşılmadı. Boş kuyruk değildir, karşılığı olmayan fotoğraf silinmemeli. */
    async oku(): Promise<{ kuyruk: Cekim[]; bozuk: boolean }> {
      try {
        const ham = await depo.getItem(AD).catch(() => depo.getItem(AD)); // geçici hataysa ikincide okunur
        const v = JSON.parse(ham ?? "[]");
        const kuyruk = Array.isArray(v) ? v.filter(gecerli) : [];
        return { kuyruk, bozuk: !Array.isArray(v) || kuyruk.length < v.length };
      } catch {
        return { kuyruk: [], bozuk: true };
      }
    },
    /** Yazımlar sıraya girer; en son verilen kalır. */
    yaz(kuyruk: Cekim[]): Promise<void> {
      return (sira = sira.then(() => (kuyruk.length ? depo.setItem(AD, JSON.stringify(kuyruk)) : depo.removeItem(AD))).catch(hata));
    },
  };
}
