// Kategori bütçesi, düzenli ödeme ve ürün cevaplarının ekranlardan çağrılan işlemleri.
import { ayir, birlestir, farkliDe, type Urun } from "../hesap/fiyat";
import { siradakiGun, type Odeme } from "../hesap/odeme";
import { kurusla } from "../hesap/para";
import { tarihYaz } from "../hesap/tarih";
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

/** Ödeme günü geçti; son taksitse ödeme listeden kalkar. */
function ilerlet(id: string, o: Odeme, gun: Date) {
  const yeni = { ...o, son: tarihYaz(gun) };
  ayarYaz("duzenli", { [id]: siradakiGun(yeni) ? yeni : null });
}

/** Ödemeyi harcamalara ekler. Fişin kimliği ödeme gününden gelir; iki telefonda da basılsa tek harcama olur. */
export function odendi(id: string, gun: Date, tutar: number, tarih: string) {
  const o = ayarlar().duzenli[id];
  if (!o) return;
  const { ad, kategori } = o;
  // Tutarı her seferinde değişen ödemenin ve taksidin fiyatı izlenmez; ürün satırı yazılmaz.
  fisKaydet({ magaza: ad, tarih, kategori, toplam: tutar }, o.tutar && !o.kez ? [{ ad, fiyat: tutar, kategori }] : [], `odeme-${id}-${tarihYaz(gun)}`);
  ilerlet(id, { ...o, tutar: o.tutar && kurusla(tutar) }, gun);
}
/** Bu seferki ödenmeyecek ya da fişi zaten eklendi. */
export function odemeyiGec(id: string, gun: Date) {
  const o = ayarlar().duzenli[id];
  if (o) ilerlet(id, o, gun);
}
