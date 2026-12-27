import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { defterDeposu } from "./depo";
import { BOS_DEFTER, eskidenCevir, kategorileriCevir, type Defter, type Fis } from "./kayit";
import type { Cekim, Taslak, TaslakUrun } from "./kuyruk";
import type { Okuma } from "./okuyucu";

export type { Fis, Taslak, TaslakUrun };

/** `googlesizBilgi`: Google bağlamamanın sonuçları kullanıcıya bir kez gösterildi. `fotoBilgisi`: fotoğrafın Google'a gittiği söylendi. `fotoSakla`: kaydedilen fişin fotoğrafı telefonda dursun. `eskiHesap`: başka hesaba geçildi, öncekinin buluttaki kopyası silinecek. */
interface Profil { uid: string | null; isim: string; butce: string; profilBekliyor: boolean; googlesizBilgi: boolean; fotoBilgisi: boolean; fotoSakla: boolean; eskiHesap: boolean }
type Kalici = Profil & Defter;
interface Durum extends Kalici {
  /** İlk kurulum tamamlandı mı (isim + bütçe girildi). */
  kuruldu: boolean;
  googleBagli: boolean;
  isFislerLoaded: boolean;
  baglantiNotu: string | null;
  /** Çekilip daha kaydedilmemiş fişler; işlemleri cekimler.ts'tedir. */
  kuyruk: Cekim[];
  okuma: Okuma;
  profilYaz: (p: Partial<Profil & { googleBagli: boolean }>) => void;
  defteriYaz: (degistir: (d: Defter) => Defter) => void;
  yuklendi: () => void;
  baglantiYaz: (not: string | null) => void;
  kuyruguYaz: (degistir: (k: Cekim[]) => Cekim[]) => void;
  okumaYaz: (o: Okuma) => void;
  sifirla: () => void;
}
const BOS: Kalici = { uid: null, isim: "", butce: "0", profilBekliyor: false, googlesizBilgi: false, fotoBilgisi: false, fotoSakla: false, eskiHesap: false, ...BOS_DEFTER };

const OKUMA_YOK: Okuma = { okunan: null, not: null };
const depo = defterDeposu<Kalici>(AsyncStorage, () => useStore.getState().baglantiYaz("Telefona kaydedilemedi. Depolama alanı dolmuş olabilir."));

const kurulumTamam = (isim: string) => isim.trim() !== "" && isim !== "Misafir";

export const useStore = create<Durum>()(
  persist(
    (set) => ({
      ...BOS,
      kuruldu: false,
      googleBagli: false,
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
      yuklendi: () => set((s) => (s.isFislerLoaded ? s : { isFislerLoaded: true })),
      baglantiYaz: (baglantiNotu) => set((s) => (s.baglantiNotu === baglantiNotu ? s : { baglantiNotu })),
      kuyruguYaz: (degistir) => set((s) => ({ kuyruk: degistir(s.kuyruk) })),
      okumaYaz: (okuma) => set({ okuma }),
      sifirla: () => set({ ...BOS, kuruldu: false, googleBagli: false, kuyruk: [], okuma: OKUMA_YOK, baglantiNotu: null }),
    }),
    {
      name: "fis-takip-deposu",
      storage: depo,
      partialize: ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, fotoSakla, eskiHesap, tumFisler, bekleyen, imlec }) => ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, fotoSakla, eskiHesap, tumFisler, bekleyen, imlec }),
      merge: (kayitli, simdiki) => {
        const { tumUrunler, ...eski } = (kayitli ?? {}) as Partial<Kalici> & { tumUrunler?: unknown[] };
        const k: Kalici = { ...BOS, ...eski };
        k.tumFisler = tumUrunler ? eskidenCevir(k.tumFisler, tumUrunler) : kategorileriCevir(k.tumFisler);
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);
