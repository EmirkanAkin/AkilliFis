import { createStore } from "zustand/vanilla";

export type GuncellemeDurumu = "bos" | "bakiyor" | "guncel" | "hazir" | "apk" | "hata";

export interface GuncellemeKaynagi {
  /** Telefondaki kurulum artık yetmiyor, yeni APK gerekiyor. */
  apkGerekli: () => Promise<boolean>;
  yeniVarMi: () => Promise<boolean>;
  indir: () => Promise<unknown>;
}

interface Durum {
  durum: GuncellemeDurumu;
  /** "Sonra" denince pencere yeniden istenene kadar açılmaz. */
  ertelendi: boolean;
  /** Yeni sürüme bakar, varsa indirir. Kendiliğinden bakarken bağlantı hatası gösterilmez. */
  bak: (kendiliginden?: boolean) => Promise<GuncellemeDurumu>;
  ertele: (ertelendi: boolean) => void;
}

async function denetle({ apkGerekli, yeniVarMi, indir }: GuncellemeKaynagi): Promise<GuncellemeDurumu> {
  const yeni = async () => {
    if (!(await yeniVarMi())) return false;
    await indir();
    return true;
  };
  const [apk, paket] = await Promise.allSettled([apkGerekli(), yeni()]);
  if (apk.status === "fulfilled" && apk.value) return "apk";
  if (paket.status === "fulfilled" && paket.value) return "hazir";
  // "Güncelsin" demek için iki yere de ulaşılmış olmalı.
  return apk.status === "fulfilled" && paket.status === "fulfilled" ? "guncel" : "hata";
}

export function guncellemeDeposu(kaynak: GuncellemeKaynagi) {
  let suren: Promise<GuncellemeDurumu> | null = null;
  return createStore<Durum>((set, get) => ({
    durum: "bos",
    ertelendi: false,
    ertele: (ertelendi) => set({ ertelendi }),
    bak: async (kendiliginden = false) => {
      const once = get().durum;
      const bulundu = once === "hazir" || once === "apk";
      if (!kendiliginden && !bulundu) set({ durum: "bakiyor" });
      suren ??= denetle(kaynak).finally(() => { suren = null; });
      const sonuc = await suren;
      // İnmiş güncelleme, sonraki denetim başarısız olsa da kaybolmaz.
      if (sonuc === "hazir" || sonuc === "apk" || !bulundu) set({ durum: sonuc === "hata" && kendiliginden && get().durum !== "bakiyor" ? "bos" : sonuc });
      return get().durum;
    },
  }));
}
