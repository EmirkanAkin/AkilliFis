// Geçmişteki seçimleri yeni harcamaya taşır: ürünün ve mağazanın son kategorisi, mağaza adları. Saf işlevler.
import { kok, type Kararlar } from "./fiyat.ts";
import { aramaMetni } from "./istatistik.ts";
import { kategoriAdi } from "./kategoriler.ts";
import { urunAdi } from "./urunAdi.ts";
import type { Fis } from "./veri/kayit.ts";
import type { Taslak } from "./veri/kuyruk.ts";

/** Ürünün ne olduğunu söylemeyen kategoriler; bunlar okunanın yerine geçmez. */
const GENEL = new Set(["Market", "Alışveriş", "Diğer"]);
const magazaAnahtari = (ad: string) => aramaMetni(ad.trim());

/** Mağazanın son harcamadaki kategorisi. Fişler yeniden eskiye sıralı durur. */
export function magazaKategorisi(fisler: Fis[], magaza: string): string | undefined {
  const anahtar = magazaAnahtari(magaza);
  const fis = anahtar ? fisler.find((f) => magazaAnahtari(f.magaza_adi) === anahtar) : undefined;
  return fis && kategoriAdi(fis.kategori);
}

/** Okunan fişteki kategorilerin yerine kullanıcının aynı üründe ve mağazada en son bıraktığını koyar. */
export function hatirla(taslak: Taslak, fisler: Fis[], kararlar: Kararlar): Taslak {
  const kimlik = (ad: string) => { const k = urunAdi(ad); return k && kok(kararlar, k.anahtar); };
  const aranan = new Set(taslak.urunler.map((u) => kimlik(u.ad)).filter((k) => k !== null));
  const bilinen = new Map<string, string>();
  for (const f of fisler) {
    if (!aranan.size) break;
    for (const u of f.urunler) {
      const k = kimlik(u.ad);
      const kategori = kategoriAdi(u.kategori);
      if (k === null || !aranan.has(k) || GENEL.has(kategori)) continue;
      bilinen.set(k, kategori);
      aranan.delete(k);
    }
  }
  const magazanin = magazaKategorisi(fisler, taslak.magazaAdi);
  return {
    ...taslak,
    kategori: magazanin && magazanin !== "Diğer" ? magazanin : taslak.kategori,
    urunler: taslak.urunler.map((u) => { const k = kimlik(u.ad); return { ...u, kategori: (k !== null && bilinen.get(k)) || u.kategori }; }),
  };
}

/** Yazılanla başlayan eski mağazalar; en çok gidilen başta. Tamamı yazılmış mağaza önerilmez. */
export function magazaOnerileri(fisler: Fis[], yazilan: string, enCok = 3): string[] {
  const aranan = magazaAnahtari(yazilan);
  if (!aranan) return [];
  const magazalar = new Map<string, { ad: string; adet: number }>();
  for (const f of fisler) {
    const anahtar = magazaAnahtari(f.magaza_adi);
    const m = magazalar.get(anahtar);
    if (m) m.adet++;
    else magazalar.set(anahtar, { ad: f.magaza_adi, adet: 1 });
  }
  if (magazalar.has(aranan)) return [];
  return [...magazalar].filter(([anahtar]) => anahtar.startsWith(aranan) || anahtar.includes(` ${aranan}`))
    .sort((a, b) => b[1].adet - a[1].adet).slice(0, enCok).map(([, m]) => m.ad);
}
