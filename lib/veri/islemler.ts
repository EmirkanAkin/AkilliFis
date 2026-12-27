// Kategori bütçesi, düzenli ödeme ve ürün cevaplarının ekranlardan çağrılan işlemleri.
import { ayir, birlestir, farkliDe, type Urun } from "../fiyat";
import type { Odeme } from "../odeme";
import { kurusla } from "../para";
import { tarihYaz } from "../tarih";
import { fisKaydet } from "./fisler";
import { ayarYaz } from "./oturum";
import { useStore } from "./useStore";

const ayarlar = () => useStore.getState().ayarlar;

/** `null`: kategorinin bütçesi kalkar. */
export const kategoriButcesiYaz = (kategori: string, tutar: number | null) => ayarYaz("kategori_butce", { [kategori]: tutar });

export const ayniUrun = (a: Urun, b: Urun) => ayarYaz("kararlar", birlestir(ayarlar().kararlar, a, b));
export const farkliUrun = (a: Urun, b: Urun) => ayarYaz("kararlar", farkliDe(a, b));
export const adiAyir = (urunId: string, anahtar: string) => ayarYaz("kararlar", ayir(ayarlar().kararlar, urunId, anahtar));

export const odemeYaz = (id: string | null, odeme: Odeme) => ayarYaz("duzenli", { [id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`]: odeme });
export const odemeSil = (id: string) => ayarYaz("duzenli", { [id]: null });

/** Ödemeyi harcamalara ekler. Fişin kimliği ödeme gününden gelir; iki telefonda da basılsa tek harcama olur. */
export function odendi(id: string, gun: Date, tutar: number, tarih: string) {
  const o = ayarlar().duzenli[id];
  if (!o) return;
  const { ad, kategori } = o;
  // Tutarı her seferinde değişen ödemenin fiyatı izlenmez; ürün satırı yazılmaz.
  fisKaydet({ magaza: ad, tarih, kategori, toplam: tutar }, o.tutar ? [{ ad, fiyat: tutar, kategori }] : [], `odeme-${id}-${tarihYaz(gun)}`);
  ayarYaz("duzenli", { [id]: { ...o, tutar: o.tutar && kurusla(tutar), son: tarihYaz(gun) } });
}
/** Bu seferki ödenmeyecek ya da fişi zaten eklendi. */
export function odemeyiGec(id: string, gun: Date) {
  const o = ayarlar().duzenli[id];
  if (o) ayarYaz("duzenli", { [id]: { ...o, son: tarihYaz(gun) } });
}
