import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";

import { BOS_DEFTER, eskidenCevir, type Defter, type Fis, type FisUrunu } from "../lib/kayit";

export type { Fis };

/** `okunamadi`: fişte bu ürünün fiyatı seçilemedi, kullanıcı girecek. */
export interface TaslakUrun extends FisUrunu { okunamadi?: boolean }
export interface Taslak { magazaAdi: string; tarih: string; toplamTutar: number; kategori: string; urunler: TaslakUrun[] }
const BOS_TASLAK: Taslak = { magazaAdi: "", tarih: "", toplamTutar: 0, kategori: "Diğer", urunler: [] };

/** `googlesizBilgi`: Google bağlamamanın sonuçları kullanıcıya bir kez gösterildi. */
interface Profil { uid: string | null; isim: string; butce: string; profilBekliyor: boolean; googlesizBilgi: boolean }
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
const BOS: Kalici = { uid: null, isim: "", butce: "0", profilBekliyor: false, googlesizBilgi: false, ...BOS_DEFTER };

// Android'de AsyncStorage'ın bir satırı 2 MB'ı, tamamı 6 MB'ı geçemez; fişleri parça parça saklarız.
const PARCA = 400_000;
const EN_COK = 4_000_000;
const parcaAdi = (ad: string, i: number) => `${ad}:${i}`;

function parcala(d: Defter): { parcalar: string[]; eksik: boolean } {
  const parcalar: string[] = [];
  let satirlar: string[] = [];
  let boy = 0;
  let toplam = 0;
  let eksik = false;
  const kapat = () => { parcalar.push(`[${satirlar.join(",")}]`); satirlar = []; boy = 0; };
  for (const f of d.tumFisler) {
    const satir = JSON.stringify(f);
    // Yer biterse yalnız bulutta da olanlar atılır; onlar açılışta yeniden okunur.
    if (toplam + satir.length > EN_COK && !d.bekleyen[f.id]) { eksik = true; continue; }
    if (boy + satir.length > PARCA && satirlar.length) kapat();
    satirlar.push(satir);
    boy += satir.length;
    toplam += satir.length;
  }
  if (satirlar.length) kapat();
  return { parcalar, eksik };
}

/** Yalnız saklanan alanlar değişince diske yazar; taslak düzenlenirken bütün liste yeniden yazılmaz. */
let sonYazilan: Kalici | null = null;
const depo: PersistStorage<Kalici> = {
  getItem: async (ad) => {
    try {
      const ham = await AsyncStorage.getItem(ad);
      if (!ham) return null;
      const kayit = JSON.parse(ham);
      const { parca, ...durum } = kayit.state;
      if (parca === undefined) return kayit; // 2.1.0 ve öncesi
      try {
        const satirlar = await AsyncStorage.multiGet(Array.from({ length: parca }, (_, i) => parcaAdi(ad, i)));
        return { ...kayit, state: { ...durum, tumFisler: satirlar.flatMap(([, v]) => JSON.parse(v!)) } };
      } catch {
        return { ...kayit, state: { ...durum, ...BOS_DEFTER } }; // liste bozuksa buluttan yeniden alınır
      }
    } catch {
      return null;
    }
  },
  setItem: async (ad, deger) => {
    const y = deger.state;
    const e = sonYazilan;
    if (e && (Object.keys(y) as (keyof Kalici)[]).every((k) => e[k] === y[k])) return;
    sonYazilan = y;
    const { tumFisler, ...durum } = y;
    const { parcalar, eksik } = parcala(y);
    try {
      // Tek işlemde yazılır: ya hepsi ya hiçbiri.
      await AsyncStorage.multiSet([
        ...parcalar.map((p, i) => [parcaAdi(ad, i), p] as [string, string]),
        [ad, JSON.stringify({ ...deger, state: { ...durum, imlec: eksik ? null : durum.imlec, parca: parcalar.length } })],
      ]);
    } catch {
      sonYazilan = null;
      useStore.getState().baglantiYaz("Telefona kaydedilemedi. Depolama alanı dolmuş olabilir.");
    }
  },
  removeItem: (ad) => AsyncStorage.removeItem(ad),
};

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
      partialize: ({ uid, isim, butce, profilBekliyor, googlesizBilgi, tumFisler, bekleyen, imlec }) => ({ uid, isim, butce, profilBekliyor, googlesizBilgi, tumFisler, bekleyen, imlec }),
      merge: (kayitli, simdiki) => {
        const { tumUrunler, ...eski } = (kayitli ?? {}) as Partial<Kalici> & { tumUrunler?: unknown[] };
        const k: Kalici = { ...BOS, ...eski };
        if (tumUrunler) k.tumFisler = eskidenCevir(k.tumFisler as Fis[], tumUrunler);
        return { ...simdiki, ...k, kuruldu: kurulumTamam(k.isim) };
      },
    },
  ),
);
