// Ekranların kullandığı bütün hesaplar burada: saf işlevler, test edilebilir.
import { kurusla, paraOku } from "./para.ts";
import { haftaBasi, tarihOku } from "./tarih.ts";

export type Donem = "BU HAFTA" | "BU AY" | "BU YIL";
export interface FisOzeti { id: string; tarih: string; toplam_tutar: number | string; kategori?: string }
export interface UrunOzeti { fis_id: string; fiyat: number | string; kategori?: string }

const tutar = (f: FisOzeti) => paraOku(f.toplam_tutar) ?? 0;
const topla = (liste: FisOzeti[]) => kurusla(liste.reduce((t, f) => t + tutar(f), 0));
const ayda = (d: Date | null, yil: number, ay: number) => !!d && d.getFullYear() === yil && d.getMonth() === ay;

/** Bu ayı, geçen ayın AYNI GÜNÜNE KADAR olan kısmıyla karşılaştırır; yarım ay tam ayla kıyaslanmaz. */
export function ayOzeti(fisler: FisOzeti[], bugun = new Date()) {
  const gecen = new Date(bugun.getFullYear(), bugun.getMonth() - 1, 1);
  const buAyFisleri = fisler.filter((f) => ayda(tarihOku(f.tarih), bugun.getFullYear(), bugun.getMonth()));
  const gecenAyFisleri = fisler.filter((f) => {
    const d = tarihOku(f.tarih);
    return ayda(d, gecen.getFullYear(), gecen.getMonth()) && d!.getDate() <= bugun.getDate();
  });
  const buAy = topla(buAyFisleri);
  const gecenAy = topla(gecenAyFisleri);
  const fark = kurusla(buAy - gecenAy);
  return {
    buAy,
    gecenAy,
    fark,
    fisSayisi: buAyFisleri.length,
    durum: gecenAy === 0 ? "yok" : fark > 0 ? "fazla" : fark < 0 ? "az" : "esit",
    yuzde: gecenAy === 0 ? 0 : Math.round(Math.abs(fark / gecenAy) * 100),
  } as const;
}

export function donemFisleri<T extends FisOzeti>(fisler: T[], donem: Donem, bugun = new Date()): T[] {
  const bas = haftaBasi(bugun);
  const son = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() + 7);
  return fisler.filter((f) => {
    const d = tarihOku(f.tarih);
    if (!d) return false;
    if (donem === "BU HAFTA") return d >= bas && d < son;
    if (donem === "BU AY") return ayda(d, bugun.getFullYear(), bugun.getMonth());
    return d.getFullYear() === bugun.getFullYear();
  });
}

/** Pazartesi–Pazar günlük toplamlar. Harcama olmayan günün oranı 0'dır. */
export function haftalikGunler(fisler: FisOzeti[], bugun = new Date()) {
  const gunler = [0, 0, 0, 0, 0, 0, 0];
  for (const f of donemFisleri(fisler, "BU HAFTA", bugun)) gunler[(tarihOku(f.tarih)!.getDay() + 6) % 7] += tutar(f);
  const enYuksek = Math.max(...gunler);
  return gunler.map((t) => ({ tutar: kurusla(t), oran: enYuksek > 0 ? t / enYuksek : 0 }));
}

/**
 * Kategori dağılımı. Toplamı her zaman fişlerin toplamına eşittir:
 * indirimli fişte ürünler oranla küçültülür, okunmamış ürün farkı fişin kategorisine yazılır.
 */
export function kategoriDagilimi(fisler: FisOzeti[], urunler: UrunOzeti[]) {
  const fiseGore = new Map<string, UrunOzeti[]>(fisler.map((f) => [f.id, []]));
  for (const u of urunler) fiseGore.get(u.fis_id)?.push(u);
  const toplamlar = new Map<string, number>();
  const ekle = (kategori: string | undefined, t: number) => {
    if (t) toplamlar.set(kategori || "Diğer", (toplamlar.get(kategori || "Diğer") ?? 0) + t);
  };
  for (const f of fisler) {
    const liste = fiseGore.get(f.id)!;
    const urunToplami = liste.reduce((t, u) => t + (paraOku(u.fiyat) ?? 0), 0);
    const oran = urunToplami > tutar(f) ? tutar(f) / urunToplami : 1;
    for (const u of liste) ekle(u.kategori, (paraOku(u.fiyat) ?? 0) * oran);
    ekle(f.kategori, kurusla(tutar(f) - urunToplami * oran));
  }
  const genel = [...toplamlar.values()].reduce((t, n) => t + n, 0);
  return [...toplamlar]
    .map(([ad, t]) => ({ ad, tutar: kurusla(t), oran: genel > 0 ? t / genel : 0 }))
    .sort((a, b) => b.oran - a.oran);
}

/** Aynı mağaza + tarih + tutar daha önce kaydedildiyse o fişi döner. */
export function mukerrerBul<T extends FisOzeti & { magaza_adi: string }>(
  fisler: T[], yeni: { magaza: string; tarih: string; toplam: number },
): T | undefined {
  const sade = (m: string) => m.trim().toLocaleLowerCase("tr-TR");
  return fisler.find((f) =>
    f.tarih === yeni.tarih && tutar(f) === kurusla(yeni.toplam) && sade(f.magaza_adi || "") === sade(yeni.magaza));
}

/** Yeniden eskiye; tarihsizler en sonda. */
export function fisSirala<T extends FisOzeti & { eklenme?: number }>(fisler: T[]): T[] {
  const an = (f: T) => tarihOku(f.tarih)?.getTime() ?? -Infinity;
  return [...fisler].sort((a, b) => {
    const [x, y] = [an(a), an(b)];
    return x === y ? (b.eklenme ?? 0) - (a.eklenme ?? 0) : y > x ? 1 : -1;
  });
}
