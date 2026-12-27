import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { defterDeposu } from "./depo";
import { BOS_DEFTER, eskidenCevir, kategorileriCevir, type Defter, type Fis } from "./kayit";
import { pdfSil } from "./paylasilan";
import { BOS_TASLAK, taslakDeposu, type Foto, type Taslak, type TaslakUrun } from "./taslak";

export type { Fis, Taslak, TaslakUrun };

/** `googlesizBilgi`: Google bağlamamanın sonuçları kullanıcıya bir kez gösterildi. `fotoBilgisi`: fotoğrafın Google'a gittiği söylendi. `eskiHesap`: başka hesaba geçildi, öncekinin buluttaki kopyası silinecek. */
interface Profil { uid: string | null; isim: string; butce: string; profilBekliyor: boolean; googlesizBilgi: boolean; fotoBilgisi: boolean; eskiHesap: boolean }
type Kalici = Profil & Defter;
interface Durum extends Kalici {
  /** İlk kurulum tamamlandı mı (isim + bütçe girildi). */
  kuruldu: boolean;
  googleBagli: boolean;
  isFislerLoaded: boolean;
  baglantiNotu: string | null;
  /** Okunmuş ama kaydedilmemiş fiş. */
  tempFis: Taslak;
  /** Çekilmiş ama okunamamış fotoğraf. */
  foto: Foto | null;
  profilYaz: (p: Partial<Profil & { googleBagli: boolean }>) => void;
  defteriYaz: (degistir: (d: Defter) => Defter) => void;
  yuklendi: () => void;
  baglantiYaz: (not: string | null) => void;
  setTempFis: (veri: Partial<Taslak>) => void;
  taslagiTemizle: () => void;
  setFoto: (foto: Foto | null) => void;
  sifirla: () => void;
}
const BOS: Kalici = { uid: null, isim: "", butce: "0", profilBekliyor: false, googlesizBilgi: false, fotoBilgisi: false, eskiHesap: false, ...BOS_DEFTER };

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
      foto: null,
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
      setFoto: (foto) => set({ foto }),
      sifirla: () => set({ ...BOS, kuruldu: false, googleBagli: false, tempFis: BOS_TASLAK, foto: null, baglantiNotu: null }),
    }),
    {
      name: "fis-takip-deposu",
      storage: depo,
      partialize: ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, eskiHesap, tumFisler, bekleyen, imlec }) => ({ uid, isim, butce, profilBekliyor, googlesizBilgi, fotoBilgisi, eskiHesap, tumFisler, bekleyen, imlec }),
      merge: (kayitli, simdiki) => {
        const { tumUrunler, ...eski } = (kayitli ?? {}) as Partial<Kalici> & { tumUrunler?: unknown[] };
        const k: Kalici = { ...BOS, ...eski };
        k.tumFisler = tumUrunler ? eskidenCevir(k.tumFisler, tumUrunler) : kategorileriCevir(k.tumFisler);
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);

const yarimDeposu = taslakDeposu(AsyncStorage);
/** Yarım kalan fişi geri getirir, sonra her değişikliği telefona yazar. Açılışta bir kez çağrılır. */
export async function yarimiGetir() {
  const y = await yarimDeposu.oku();
  if (y) useStore.setState(y);
  useStore.subscribe((s, eski) => { 
    if (s.tempFis !== eski.tempFis || s.foto !== eski.foto) yarimDeposu.yaz(s);
    if (eski.foto?.pdf && eski.foto.uri !== s.foto?.uri) pdfSil(eski.foto.uri);
  });
}
