// Fişleri telefondaki deftere yazar; buluta gönderme işi esitle.ts'tedir. Bu yüzden internet yokken de anında biter.
import { collection, doc } from "firebase/firestore";

import { fotoSil, saklananFoto } from "../fis/dosya";
import { db } from "./firebase";
import { useStore } from "./useStore";
import { fisKaldir, fisYaz, type Fis, type FisUrunu } from "./kayit";
import { simdiGonder } from "./oturum";
import { kurusla, miktarAl, TUTAR_EN_COK } from "../hesap/para";

export interface YeniFis { magaza: string; tarih: string; kategori: string; toplam: number }

const EN_COK_URUN = 400;

export const fisKimligi = () => doc(collection(db, "Fisler")).id;
const temizUrunler = (liste: FisUrunu[]): FisUrunu[] =>
  liste.slice(0, EN_COK_URUN).map((u) => ({ ad: u.ad.trim().slice(0, 120), fiyat: kurusla(u.fiyat), kategori: u.kategori, ...miktarAl(u) }));

/** Yeni fişin kimliğini döner. */
export function fisKaydet(fis: YeniFis, urunler: FisUrunu[], id = fisKimligi()): string {
  const { defteriYaz } = useStore.getState();
  defteriYaz((d) => fisYaz(d, {
    id,
    magaza_adi: fis.magaza.trim().slice(0, 80),
    tarih: fis.tarih,
    kategori: fis.kategori,
    toplam_tutar: kurusla(fis.toplam),
    eklenme: Date.now(),
    urunler: temizUrunler(urunler.length ? urunler : [{ ad: "Genel Harcama", fiyat: fis.toplam, kategori: fis.kategori }]),
  }));
  simdiGonder();
  return id;
}

function degistir(fisId: string, degisen: Partial<Fis>) {
  const { tumFisler, defteriYaz } = useStore.getState();
  const fis = tumFisler.find((f) => f.id === fisId);
  if (!fis) return;
  defteriYaz((d) => fisYaz(d, { ...fis, ...degisen }));
  simdiGonder();
}
export const urunleriGuncelle = (fisId: string, urunler: FisUrunu[], toplam: number) => degistir(fisId, { urunler: temizUrunler(urunler), toplam_tutar: Math.min(kurusla(toplam), TUTAR_EN_COK) });
export const bilgiGuncelle = (fisId: string, b: { magaza: string; tarih: string; kategori: string }) =>
  degistir(fisId, { magaza_adi: b.magaza.trim().slice(0, 80), tarih: b.tarih, kategori: b.kategori });

export function fisSil(fisId: string) {
  useStore.getState().defteriYaz((d) => fisKaldir(d, fisId));
  const foto = saklananFoto(fisId);
  if (foto) fotoSil(foto);
  simdiGonder();
}
