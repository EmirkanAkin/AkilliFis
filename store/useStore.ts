import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";

export interface Fis {
  id: string;
  magaza_adi: string;
  tarih: string;
  toplam_tutar: number | string;
  kategori: string;
  kullanici_id?: string;
  eklenme?: number;
}

export interface Urun {
  id: string;
  fis_id: string;
  urun_adi: string;
  fiyat: number | string;
  kategori: string;
}

export interface TaslakUrun { ad: string; fiyat: number; kategori: string }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
const BOS_TASLAK: Taslak = { magazaAdi: "", tarih: "", toplamTutar: 0, kategori: "Diğer", urunler: [] };

interface Kalici { uid: string | null; isim: string; butce: string; tumFisler: Fis[]; tumUrunler: Urun[] }
interface Durum extends Kalici {
  /** İlk kurulum tamamlandı mı (isim + bütçe girildi). */
  kuruldu: boolean;
  isFislerLoaded: boolean;
  baglantiNotu: string | null;
  tempFis: Taslak;
  profilYaz: (p: Partial<Pick<Kalici, "uid" | "isim" | "butce">>) => void;
  listeleriYaz: (l: Partial<Pick<Kalici, "tumFisler" | "tumUrunler">>) => void;
  yuklendi: () => void;
  baglantiYaz: (not: string | null) => void;
  setTempFis: (veri: Partial<Taslak>) => void;
  taslagiTemizle: () => void;
  sifirla: () => void;
}
const BOS: Kalici = { uid: null, isim: "", butce: "0", tumFisler: [], tumUrunler: [] };

// Android'de AsyncStorage satırı ~2 MB'ı geçemez; çevrimdışı önbelleği son kayıtlarla sınırlarız.
const SAKLANAN_FIS = 400;
const SAKLANAN_URUN = 4000;

/** Yalnız saklanan alanlar değişince diske yazar; taslak düzenlenirken bütün liste yeniden yazılmaz. */
let sonYazilan: Kalici | null = null;
const depo: PersistStorage<Kalici> = {
  getItem: async (ad) => {
    try {
      const ham = await AsyncStorage.getItem(ad);
      return ham ? JSON.parse(ham) : null;
    } catch {
      return null; // bozuk önbellek uygulamayı kilitlemesin; veri zaten bulutta
    }
  },
  setItem: async (ad, deger) => {
    const y = deger.state;
    const e = sonYazilan;
    if (e && e.uid === y.uid && e.isim === y.isim && e.butce === y.butce && e.tumFisler === y.tumFisler && e.tumUrunler === y.tumUrunler) return;
    sonYazilan = y;
    await AsyncStorage.setItem(ad, JSON.stringify({
      ...deger,
      state: { ...y, tumFisler: y.tumFisler.slice(0, SAKLANAN_FIS), tumUrunler: y.tumUrunler.slice(0, SAKLANAN_URUN) },
    })).catch(() => {});
  },
  removeItem: (ad) => AsyncStorage.removeItem(ad),
};

const kurulumTamam = (isim: string) => isim.trim() !== "" && isim !== "Misafir";

export const useStore = create<Durum>()(
  persist(
    (set) => ({
      ...BOS,
      kuruldu: false,
      isFislerLoaded: false,
      baglantiNotu: null,
      tempFis: BOS_TASLAK,
      profilYaz: (p) => set((s) => {
        const degisen = (Object.keys(p) as (keyof typeof p)[]).some((k) => s[k] !== p[k]);
        return degisen ? { ...p, kuruldu: kurulumTamam(p.isim ?? s.isim) } : s;
      }),
      listeleriYaz: (l) => set(l),
      yuklendi: () => set((s) => (s.isFislerLoaded ? s : { isFislerLoaded: true })),
      baglantiYaz: (baglantiNotu) => set((s) => (s.baglantiNotu === baglantiNotu ? s : { baglantiNotu })),
      setTempFis: (veri) => set((s) => ({ tempFis: { ...s.tempFis, ...veri } })),
      taslagiTemizle: () => set({ tempFis: BOS_TASLAK }),
      sifirla: () => set({ ...BOS, kuruldu: false, tempFis: BOS_TASLAK, baglantiNotu: null }),
    }),
    {
      name: "fis-takip-deposu",
      storage: depo,
      partialize: ({ uid, isim, butce, tumFisler, tumUrunler }) => ({ uid, isim, butce, tumFisler, tumUrunler }),
      merge: (kayitli, simdiki) => {
        const k = { ...BOS, ...(kayitli as Partial<Kalici> | undefined) };
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);
