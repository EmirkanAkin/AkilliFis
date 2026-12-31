import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { BOS_AYARLAR, type AyarDefteri } from "./ayarlar";
import { defterDeposu } from "./depo";
import { BOS_DEFTER, eskidenCevir, kategorileriCevir, type Defter, type Fis } from "./kayit";
import type { Cekim, Taslak, TaslakUrun } from "../fis/kuyruk";
import type { Okuma } from "../fis/okuyucu";

export type { Fis, Taslak, TaslakUrun };

/** `googlesizBilgi`: Google bağlamamanın sonuçları kullanıcıya bir kez gösterildi. `fotoBilgisi`: fotoğrafın Google'a gittiği söylendi. `fotoSakla`: kaydedilen fişin fotoğrafı telefonda dursun. `eskiHesap`: başka hesaba geçildi, öncekinin buluttaki kopyası silinecek. `oturumDustu`: Google'a bağlı hesabın oturumu kapandı (öbür telefonda silinmiş olabilir); ne yapılacağı kullanıcıya sorulur. */
interface Profil { uid: string | null; isim: string; butce: string; profilBekliyor: boolean; googlesizBilgi: boolean; fotoBilgisi: boolean; fotoSakla: boolean; eskiHesap: boolean; googleBagli: boolean; oturumDustu: boolean }
type Kalici = Profil & Defter & AyarDefteri;
interface Durum extends Kalici {
  /** İlk kurulum tamamlandı mı (isim + bütçe girildi). */
  kuruldu: boolean;
  isFislerLoaded: boolean;
  baglantiNotu: string | null;
  /** Çekilip daha kaydedilmemiş fişler; işlemleri cekimler.ts'tedir. */
  kuyruk: Cekim[];
  okuma: Okuma;
  profilYaz: (p: Partial<Profil>) => void;
  defteriYaz: (degistir: (d: Defter) => Defter) => void;
  ayarlariYaz: (degistir: (d: AyarDefteri) => AyarDefteri) => void;
  yuklendi: () => void;
  baglantiYaz: (not: string | null) => void;
  kuyruguYaz: (degistir: (k: Cekim[]) => Cekim[]) => void;
  okumaYaz: (o: Okuma) => void;
  sifirla: () => void;
}
const BOS: Kalici = { uid: null, isim: "", butce: "0", profilBekliyor: false, googlesizBilgi: false, fotoBilgisi: false, fotoSakla: false, eskiHesap: false, googleBagli: false, oturumDustu: false, ...BOS_DEFTER, ...BOS_AYARLAR };

const OKUMA_YOK: Okuma = { okunan: null, not: null };
const depo = defterDeposu<Kalici>(AsyncStorage, () => useStore.getState().baglantiYaz("Telefona kaydedilemedi. Depolama alanı dolmuş olabilir."));

const kurulumTamam = (isim: string) => isim.trim() !== "" && isim !== "Misafir";

export const useStore = create<Durum>()(
  persist(
    (set) => ({
      ...BOS,
      kuruldu: false,
      isFislerLoaded: false,
      baglantiNotu: null,
      kuyruk: [],
      okuma: OKUMA_YOK,
      profilYaz: (p) => set((s) => {
        const degisen = (Object.keys(p) as (keyof typeof p)[]).some((k) => s[k] !== p[k]);
        return degisen ? { ...p, kuruldu: kurulumTamam(p.isim ?? s.isim) } : s;
      }),
      defteriYaz: (degistir) => set((s) => {
        const { tumFisler, bekleyen, imlec } = degistir(s);
        return { tumFisler, bekleyen, imlec };
      }),
      ayarlariYaz: (degistir) => set((s) => {
        const { ayarlar, ayarBekleyen } = degistir(s);
        return ayarlar === s.ayarlar && ayarBekleyen === s.ayarBekleyen ? s : { ayarlar, ayarBekleyen };
      }),
      yuklendi: () => set((s) => (s.isFislerLoaded ? s : { isFislerLoaded: true })),
      baglantiYaz: (baglantiNotu) => set((s) => (s.baglantiNotu === baglantiNotu ? s : { baglantiNotu })),
      kuyruguYaz: (degistir) => set((s) => ({ kuyruk: degistir(s.kuyruk) })),
      okumaYaz: (okuma) => set({ okuma }),
      sifirla: () => set({ ...BOS, kuruldu: false, kuyruk: [], okuma: OKUMA_YOK, baglantiNotu: null }),
    }),
    {
      name: "fis-takip-deposu",
      storage: depo,
      partialize: ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, fotoSakla, eskiHesap, googleBagli, oturumDustu, tumFisler, bekleyen, imlec, ayarlar, ayarBekleyen }) => ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, fotoSakla, eskiHesap, googleBagli, oturumDustu, tumFisler, bekleyen, imlec, ayarlar, ayarBekleyen }),
      merge: (kayitli, simdiki) => {
        const { tumUrunler, ...eski } = (kayitli ?? {}) as Partial<Kalici> & { tumUrunler?: unknown[] };
        const k: Kalici = { ...BOS, ...eski };
        k.tumFisler = tumUrunler ? eskidenCevir(k.tumFisler, tumUrunler) : kategorileriCevir(k.tumFisler);
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);
