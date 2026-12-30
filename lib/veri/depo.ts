// Defterin telefondaki kaydı. Hangi depoya yazacağı dışarıdan verilir; testte bellek kullanılır.
import type { PersistStorage } from "zustand/middleware";

import { BOS_DEFTER, type Defter } from "./kayit.ts";

export interface Depo {
  getItem: (ad: string) => Promise<string | null>;
  getAllKeys: () => Promise<readonly string[]>;
  multiGet: (adlar: string[]) => Promise<readonly (readonly [string, string | null])[]>;
  multiSet: (kayitlar: [string, string][]) => Promise<void>;
  multiRemove: (adlar: string[]) => Promise<void>;
  removeItem: (ad: string) => Promise<void>;
}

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

/** Yalnız saklanan alanlar değişince yazar; taslak düzenlenirken bütün liste yeniden yazılmaz. */
export function defterDeposu<K extends Defter>(depo: Depo, hata: () => void): PersistStorage<K> {
  let sonYazilan: K | null = null;
  /** Telefonda duran fiş listesi. Yalnız bir ayar değiştiyse fişler yeniden yazılmaz. */
  let duran: { fisler: Defter["tumFisler"]; adet: number } | null = null;
  let sira: Promise<void> = Promise.resolve();

  /** Liste kısalınca ya da silinince artan parçalar telefonda kalmaz. */
  async function artanlariSil(ad: string, adet: number) {
    const artan = (await depo.getAllKeys()).filter((k) => k.startsWith(`${ad}:`) && Number(k.slice(ad.length + 1)) >= adet);
    if (artan.length) await depo.multiRemove(artan);
  }

  /** Okunabilen parçalardaki fişler. `eksik`: en az biri okunamadı. */
  async function parcalariOku(adlar: string[]): Promise<{ fisler: Defter["tumFisler"]; eksik: boolean }> {
    let eksik = false;
    const satirlar = await depo.multiGet(adlar).catch(() => Promise.all(adlar.map(async (k) => [k, await depo.getItem(k).catch(() => null)] as const)));
    const fisler = satirlar.flatMap(([, v]) => {
      try {
        const liste = JSON.parse(v ?? "");
        if (Array.isArray(liste)) return liste;
      } catch { /* bozuk parça */ }
      eksik = true;
      return [];
    });
    return { fisler, eksik };
  }
  /** Ana kayıt okunamadı. Fişler ayrı parçalarda durur: bulunanlar buluta gönderilmek üzere geri gelir, kullanıcı yalnız adını yeniden yazar. */
  async function kurtar(ad: string) {
    const adlar = (await depo.getAllKeys().catch(() => [])).filter((k) => k.startsWith(`${ad}:`));
    const { fisler } = await parcalariOku(adlar);
    if (!fisler.length) return null;
    return { state: { ...BOS_DEFTER, tumFisler: fisler, bekleyen: Object.fromEntries(fisler.map((f) => [f.id, { surum: 1, kopya: true }])) } as unknown as K, version: 0 };
  }

  return {
    getItem: async (ad) => {
      let kayit;
      try {
        const ham = await depo.getItem(ad).catch(() => depo.getItem(ad)); // geçici hataysa ikincide okunur
        if (!ham) return null;
        kayit = JSON.parse(ham);
        if (!kayit?.state) throw new Error("kayıt bozuk");
      } catch {
        return kurtar(ad);
      }
      const { parca, ...durum } = kayit.state;
      if (parca === undefined) return kayit; // 2.1.0 ve öncesi
      const { fisler, eksik } = await parcalariOku(Array.from({ length: parca }, (_, i) => parcaAdi(ad, i)));
      if (!eksik) return { ...kayit, state: { ...durum, tumFisler: fisler } };
      // Kalanı buluttan yeniden alınır. Gönderilmemişlerden okunabilenler bekler; okunamayanın işareti buluttakini gizlemesin.
      const okunan = new Set(fisler.map((f) => f.id));
      const bekleyen = Object.fromEntries(Object.entries((durum.bekleyen ?? {}) as Defter["bekleyen"]).filter(([id, b]) => b.silindi || okunan.has(id)));
      return { ...kayit, state: { ...durum, tumFisler: fisler, bekleyen, imlec: null } };
    },
    setItem: (ad, deger) => {
      const y = deger.state;
      const e = sonYazilan;
      if (e && (Object.keys(y) as (keyof K)[]).every((k) => e[k] === y[k])) return;
      sonYazilan = y;
      // Yazımlar sıraya girer; öncekinin temizliği sonrakinin parçasını silemez. Bekleyenlerden yalnız sonuncusu yazılır.
      return (sira = sira.then(async () => {
        if (sonYazilan !== y) return;
        const { tumFisler, ...durum } = y;
        const ayni = duran?.fisler === tumFisler ? duran : null;
        const { parcalar, eksik } = ayni ? { parcalar: [], eksik: false } : parcala(y);
        const adet = ayni?.adet ?? parcalar.length;
        duran = null;
        try {
          // Tek işlemde yazılır: ya hepsi ya hiçbiri.
          await depo.multiSet([
            ...parcalar.map((p, i) => [parcaAdi(ad, i), p] as [string, string]),
            [ad, JSON.stringify({ ...deger, state: { ...durum, imlec: eksik ? null : durum.imlec, parca: adet } })],
          ]);
        } catch {
          if (sonYazilan === y) sonYazilan = null;
          hata();
          return;
        }
        if (ayni) { duran = ayni; return; }
        // Yer darlığından atılan fiş varsa hangilerinin atılacağı değişebilir; o liste hep yeniden yazılır.
        // Artan parça silinemediyse de öyle: sonraki yazım temizler.
        await artanlariSil(ad, adet).then(() => { if (!eksik) duran = { fisler: tumFisler, adet }; }).catch(() => {});
      }));
    },
    removeItem: (ad) => { duran = null; return depo.removeItem(ad); },
  };
}
