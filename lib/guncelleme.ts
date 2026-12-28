import { createStore } from "zustand/vanilla";

export type GuncellemeDurumu = "bos" | "bakiyor" | "iniyor" | "guncel" | "hazir" | "apk" | "hata";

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

const SURELER = { sor: 12_000, indir: 120_000 };

/** Android'de ağ isteklerinin süresi yoktur; yanıt gelmeyince sonsuza kadar bekler. Süre dolunca istek bırakılır. */
export function sureli<T>(ms: number, is: (sinyal: AbortSignal) => Promise<T>): Promise<T> {
  const kesici = new AbortController();
  return new Promise((tamam, olmadi) => {
    const saat = setTimeout(() => {
      kesici.abort();
      olmadi(new Error("Süre doldu"));
    }, ms);
    is(kesici.signal).then(tamam, olmadi).finally(() => clearTimeout(saat));
  });
}

/** Aynı bilgiyi birkaç adresten birden ister, ilk geleni kullanır. */
export const ilkGelen = (adresler: string[], ms = SURELER.sor) =>
  Promise.any(adresler.map((adres) => sureli(ms, async (signal) => {
    const yanit = await fetch(adres, { cache: "no-store", signal });
    if (!yanit.ok) throw new Error(`${adres} ${yanit.status}`);
    return yanit.json();
  })));

async function denetle({ apkGerekli, yeniVarMi, indir }: GuncellemeKaynagi, sureler: typeof SURELER, inerken: () => void): Promise<GuncellemeDurumu> {
  const yeni = async () => {
    if (!(await sureli(sureler.sor, yeniVarMi))) return false;
    inerken();
    await sureli(sureler.indir, indir);
    return true;
  };
  const [apk, paket] = await Promise.allSettled([sureli(sureler.sor, apkGerekli), yeni()]);
  if (apk.status === "fulfilled" && apk.value) return "apk";
  if (paket.status === "fulfilled" && paket.value) return "hazir";
  // "Güncelsin" demek için iki yere de ulaşılmış olmalı.
  return apk.status === "fulfilled" && paket.status === "fulfilled" ? "guncel" : "hata";
}

const bulundu = (d: GuncellemeDurumu) => d === "hazir" || d === "apk";

export function guncellemeDeposu(kaynak: GuncellemeKaynagi, sureler = SURELER) {
  let suren: Promise<GuncellemeDurumu> | null = null;
  let iniyor = false;
  let bekleyen = 0; // sonucu ekranda bekleyen elle bakışlar
  return createStore<Durum>((set, get) => {
    const basla = () => {
      suren ??= denetle(kaynak, sureler, () => {
        iniyor = true;
        if (get().durum === "bakiyor") set({ durum: "iniyor" });
      }).finally(() => { suren = null; iniyor = false; });
      return suren;
    };
    return {
      durum: "bos",
      ertelendi: false,
      ertele: (ertelendi) => set({ ertelendi }),
      bak: async (kendiliginden = false) => {
        const katildi = suren !== null;
        if (!kendiliginden) {
          bekleyen++;
          if (!bulundu(get().durum)) set({ durum: iniyor ? "iniyor" : "bakiyor" });
        }
        let sonuc = await basla();
        // Kendiliğinden başlayan bakış, telefon ağa bağlanırken takılmış olabilir; elle bakan bir kez daha denetir.
        if (!kendiliginden && katildi && sonuc === "hata") sonuc = await basla();
        if (!kendiliginden) bekleyen--;
        // İnmiş güncelleme, sonraki denetim başarısız olsa da kaybolmaz.
        if (bulundu(get().durum) && !bulundu(sonuc)) return get().durum;
        if (!kendiliginden || sonuc !== "hata") set({ durum: sonuc });
        else if (!bekleyen) set({ durum: "bos" });
        return get().durum;
      },
    };
  });
}
