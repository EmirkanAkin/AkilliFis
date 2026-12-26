import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { defterDeposu } from "../lib/depo";
import { BOS_DEFTER, eskidenCevir, type Defter, type Fis, type FisUrunu } from "../lib/kayit";

export type { Fis };

/** `okunamadi`: fişte bu ürünün fiyatı seçilemedi, kullanıcı girecek. */
export interface TaslakUrun extends FisUrunu { okunamadi?: boolean }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
const BOS_TASLAK: Taslak = { magazaAdi: "", tarih: "", toplamTutar: 0, kategori: "Diğer", urunler: [] };

/** `googlesizBilgi`: Google bağlamamanın sonuçları kullanıcıya bir kez gösterildi. `eskiHesap`: başka hesaba geçildi, öncekinin buluttaki kopyası silinecek. */
interface Profil { uid: string | null; isim: string; butce: string; profilBekliyor: boolean; googlesizBilgi: boolean; eskiHesap: boolean }
type Kalici = Profil & Defter;
interface Durum extends Kalici {
  /** İlk kurulum tamamlandı mı (isim + bütçe girildi). */
  kuruldu: boolean;
  googleBagli: boolean;
  isFislerLoaded: boolean;
  baglantiNotu: string | null;
  tempFis: Taslak;
  profilYaz: (p: Partial<Profil & { googleBagli: boolean }>) => void;
  defteriYaz: (degistir: (d: Defter) => Defter) => void;
  yuklendi: () => void;
  baglantiYaz: (not: string | null) => void;
  setTempFis: (veri: Partial<Taslak>) => void;
  taslagiTemizle: () => void;
  sifirla: () => void;
}
const BOS: Kalici = { uid: null, isim: "", butce: "0", profilBekliyor: false, googlesizBilgi: false, eskiHesap: false, ...BOS_DEFTER };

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
      tempFis: BOS_TASLAK,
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
      setTempFis: (veri) => set((s) => ({ tempFis: { ...s.tempFis, ...veri } })),
      taslagiTemizle: () => set({ tempFis: BOS_TASLAK }),
      sifirla: () => set({ ...BOS, kuruldu: false, googleBagli: false, tempFis: BOS_TASLAK, baglantiNotu: null }),
    }),
    {
      name: "fis-takip-deposu",
      storage: depo,
      partialize: ({ uid, isim, butce, profilBekliyor, googlesizBilgi, eskiHesap, tumFisler, bekleyen, imlec }) => ({ uid, isim, butce, profilBekliyor, googlesizBilgi, eskiHesap, tumFisler, bekleyen, imlec }),
      merge: (kayitli, simdiki) => {
        const { tumUrunler, ...eski } = (kayitli ?? {}) as Partial<Kalici> & { tumUrunler?: unknown[] };
        const k: Kalici = { ...BOS, ...eski };
        if (tumUrunler) k.tumFisler = eskidenCevir(k.tumFisler as Fis[], tumUrunler);
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);
