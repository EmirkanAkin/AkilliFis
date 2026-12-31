// Ekranların kullandığı bütün hesaplar burada: saf işlevler, test edilebilir.
import { kurusla, paraOku, paraYaz } from "./para.ts";
import { haftaBasi, tarihOku } from "./tarih.ts";

export type Donem = "BU HAFTA" | "BU AY" | "BU YIL";
export interface FisOzeti { id: string; tarih: string; toplam_tutar: number | string; kategori?: string; urunler?: { fiyat: number | string; kategori?: string }[] }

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

const GUN_MS = 86_400_000;
/** İki tarih arasındaki gün sayısı; yaz saati geçişi sonucu bozmaz. */
const gunFarki = (d: Date, bas: Date) => Math.round((d.getTime() - bas.getTime()) / GUN_MS);

/** Bugün en sonda olmak üzere son yedi günün toplamları. */
export function sonYediGun(fisler: FisOzeti[], bugun = new Date()) {
  const bas = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - 6);
  const gunler = Array.from({ length: 7 }, (_, i) => ({ gun: new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() + i), tutar: 0 }));
  for (const f of fisler) {
    const d = tarihOku(f.tarih);
    const gun = d && gunler[gunFarki(d, bas)];
    if (gun) gun.tutar = kurusla(gun.tutar + tutar(f));
  }
  return gunler;
}

/** `geri` dönem öncesinin son günü; 0 ise bugün. Bütün dönem hesapları bu günle yapılır. */
export function donemGunu(donem: Donem, geri: number, bugun = new Date()): Date {
  if (geri === 0) return bugun;
  const [yil, ay] = [bugun.getFullYear(), bugun.getMonth()];
  if (donem === "BU YIL") return new Date(yil - geri, 11, 31);
  if (donem === "BU AY") return new Date(yil, ay - geri + 1, 0);
  const bas = haftaBasi(bugun);
  return new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() - 7 * geri + 6);
}

/** En eski fişe ulaşmak için kaç dönem geri gidilir? */
export function enCokGeri(fisler: FisOzeti[], donem: Donem, bugun = new Date()): number {
  const ilk = fisler.reduce<Date | null>((e, f) => { const d = tarihOku(f.tarih); return d && (!e || d < e) ? d : e; }, null);
  if (!ilk) return 0;
  const yil = bugun.getFullYear() - ilk.getFullYear();
  if (donem === "BU YIL") return Math.max(0, yil);
  if (donem === "BU AY") return Math.max(0, yil * 12 + bugun.getMonth() - ilk.getMonth());
  return Math.max(0, gunFarki(haftaBasi(bugun), haftaBasi(ilk)) / 7);
}

/** Dönemin gün gün büyüyen harcaması ve bir önceki dönem. Süren dönem, bugünün denk geldiği güne kadar karşılaştırılır; biten dönem (`bitti`) öncekinin tamamıyla. */
export function birikim(fisler: FisOzeti[], donem: Donem, bugun = new Date(), bitti = false) {
  const [yil, ay] = [bugun.getFullYear(), bugun.getMonth()];
  const hafta = haftaBasi(bugun);
  const [bas, son, onceki] = donem === "BU HAFTA"
    ? [hafta, new Date(hafta.getFullYear(), hafta.getMonth(), hafta.getDate() + 7), new Date(hafta.getFullYear(), hafta.getMonth(), hafta.getDate() - 7)]
    : donem === "BU AY" ? [new Date(yil, ay, 1), new Date(yil, ay + 1, 1), new Date(yil, ay - 1, 1)]
    : [new Date(yil, 0, 1), new Date(yil + 1, 0, 1), new Date(yil - 1, 0, 1)];
  const simdi = gunFarki(new Date(yil, ay, bugun.getDate()), bas);

  const cizgi = (ilk: Date, bitis: Date) => {
    const gunler = new Map<number, number>();
    for (const f of fisler) {
      const d = tarihOku(f.tarih);
      if (d && d >= ilk && d < bitis) gunler.set(gunFarki(d, ilk), (gunler.get(gunFarki(d, ilk)) ?? 0) + tutar(f));
    }
    let toplam = 0;
    return [...gunler].sort((a, b) => a[0] - b[0]).map(([gun, t]) => ({ gun, toplam: (toplam = kurusla(toplam + t)) }));
  };
  const buDonem = cizgi(bas, son);
  const oncekiDonem = cizgi(onceki, bas);
  const toplam = buDonem.at(-1)?.toplam ?? 0;
  const oncekiToplam = oncekiDonem.filter((n) => bitti || n.gun <= simdi).at(-1)?.toplam ?? 0;
  return {
    buDonem, oncekiDonem, simdi, toplam, oncekiToplam, bas, oncekiBas: onceki,
    /** Çizimin yatay uzunluğu: iki dönemden uzun olanı. */
    uzunluk: Math.max(gunFarki(son, bas), gunFarki(bas, onceki)),
    yuzde: oncekiToplam ? Math.round(((toplam - oncekiToplam) / oncekiToplam) * 100) : null,
  };
}

/**
 * Ürünlerin toplamı fişin toplamını tutmuyorsa yanlış okunan fiyatı bulur: tek bir rakamı değişince toplam tutan
 * tek ürün varsa odur (175,75 yerine 115,75). Fiyatı okunamayan tek ürün varsa kalan tutar ona yazılır.
 */
export function fiyatOnerisi(urunler: { fiyat: number; okunamadi?: boolean }[], toplam: number): { sira: number; fiyat: number } | null {
  if (toplam <= 0) return null;
  const fark = kurusla(toplam - urunler.reduce((t, u) => t + (u.okunamadi ? 0 : u.fiyat), 0));
  if (fark === 0) return null;
  const bos = urunler.flatMap((u, i) => (u.okunamadi ? [i] : []));
  if (bos.length) return bos.length === 1 && fark > 0 ? { sira: bos[0], fiyat: fark } : null;
  const kurus = (n: number) => String(Math.round(n * 100));
  const uyanlar = urunler.flatMap((u, sira) => {
    const fiyat = kurusla(u.fiyat + fark);
    const [eski, yeni] = [kurus(u.fiyat), kurus(fiyat)];
    return fiyat > 0 && eski.length === yeni.length && [...eski].filter((h, i) => h !== yeni[i]).length === 1 ? [{ sira, fiyat }] : [];
  });
  return uyanlar.length === 1 ? uyanlar[0] : null;
}

/**
 * Kategori dağılımı. Toplamı her zaman fişlerin toplamına eşittir:
 * indirimli fişte ürünler oranla küçültülür, okunmamış ürün farkı fişin kategorisine yazılır.
 */
export function kategoriDagilimi(fisler: FisOzeti[]) {
  const toplamlar = new Map<string, number>();
  const ekle = (kategori: string | undefined, t: number) => {
    if (t) toplamlar.set(kategori || "Diğer", (toplamlar.get(kategori || "Diğer") ?? 0) + t);
  };
  for (const f of fisler) {
    const liste = f.urunler ?? [];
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

/** Bu kategoriler fişindir: içindeki ürünler kendi kategorilerine dağılır, bütçesinde fişin tamamı sayılır. */
export const FIS_BUTCESI = ["Market", "Alışveriş"];
/** Her ay aşağı yukarı aynı gelenler; günlük harcamayı görünmez yapmasınlar diye Analiz'de ayrı durur. */
export const SABIT_GIDERLER = ["Kira/Ev", "Fatura", "Abonelik"];
export const sabitMi = (f: FisOzeti) => SABIT_GIDERLER.includes(f.kategori ?? "");
/**
 * İki katlı dağılım: Market ve Alışveriş fişinin tamamı üst satırda, içindeki ürün türleri `alt`ta.
 * Üst satırların toplamı fişlerin toplamına eşittir; hiçbir para iki kez sayılmaz.
 */
export function gruplaDagilim(fisler: FisOzeti[]) {
  const ustler = FIS_BUTCESI.flatMap((ad) => {
    const icinde = fisler.filter((f) => f.kategori === ad);
    return icinde.length ? [{ ad, tutar: topla(icinde), alt: kategoriDagilimi(icinde).filter((k) => k.ad !== ad).map((k) => ({ ad: k.ad, tutar: k.tutar })) }] : [];
  });
  const digerleri = kategoriDagilimi(fisler.filter((f) => !FIS_BUTCESI.includes(f.kategori ?? ""))).map((k) => ({ ad: k.ad, tutar: k.tutar, alt: [] as { ad: string; tutar: number }[] }));
  return [...ustler, ...digerleri].sort((a, b) => b.tutar - a.tutar);
}
/** Bütçenin onda dokuzu harcandıysa uyarılır. */
export const butceAzaldi = (harcanan: number, butce: number) => butce > 0 && harcanan <= butce && harcanan >= butce * 0.9;
/** Yalnız ürünlerde bulunanlar; Market fişinin içindedir. */
const URUN_BUTCESI = ["Sebze/Meyve", "Temel Gıda", "Atıştırmalık/İçecek"];
/** Kategori bütçelerinin toplamı. Market bütçesi varsa içindeki gıda bütçeleri ikinci kez sayılmaz. */
export const butceToplami = (butceler: Record<string, number>) =>
  kurusla(Object.entries(butceler).reduce((t, [ad, n]) => t + (butceler.Market && URUN_BUTCESI.includes(ad) ? 0 : n), 0));

/** Bu ay kategori kategori ne harcandı, bütçesinden ne kaldı? `adlar` verilmezse yalnız bütçesi olanlar; bütçeliler başta. */
export function butceDurumu(fisler: FisOzeti[], butceler: Record<string, number>, adlar = Object.keys(butceler), bugun = new Date()) {
  const buAy = donemFisleri(fisler, "BU AY", bugun);
  const harcanan = new Map(kategoriDagilimi(buAy).map((k) => [k.ad, k.tutar]));
  for (const ad of FIS_BUTCESI) harcanan.set(ad, topla(buAy.filter((f) => f.kategori === ad)));
  return adlar
    .map((ad) => { const [h, butce] = [harcanan.get(ad) ?? 0, butceler[ad] ?? 0]; return { ad, harcanan: h, butce, kalan: butce ? kurusla(butce - h) : 0 }; })
    .sort((a, b) => Number(b.butce > 0) - Number(a.butce > 0) || (a.butce ? b.harcanan / b.butce - a.harcanan / a.butce : b.harcanan - a.harcanan));
}

export const butceNotu = (kalan: number) => (kalan < 0 ? `${paraYaz(-kalan)} TL aştın` : kalan === 0 ? "Bütçesi doldu" : `${paraYaz(kalan)} TL kaldı`);

/** Aynı mağaza + tarih + tutar daha önce kaydedildiyse o fişi döner. */
export function mukerrerBul<T extends FisOzeti & { magaza_adi: string }>(
  fisler: T[], yeni: { magaza: string; tarih: string; toplam: number },
): T | undefined {
  const sade = (m: string) => m.trim().toLocaleLowerCase("tr-TR");
  return fisler.find((f) =>
    f.tarih === yeni.tarih && tutar(f) === kurusla(yeni.toplam) && sade(f.magaza_adi || "") === sade(yeni.magaza));
}

/** Aramada büyük küçük harf ve Türkçe harf farkı gözetilmez: "sut" yazınca "Süt" bulunur. */
const HARFLER: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
export const aramaMetni = (m: string) => m.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (h) => HARFLER[h]);

/** Fişin ya da ürünün adları aramaya bir kez hazırlanır; her harfte baştan çevrilmez. Kayıtlar değişince yeni nesne olur, eskisi kendiliğinden unutulur. */
const hazirlanan = new WeakMap<object, string[]>();
function aranacaklar(kayit: object, adlar: () => string[]): string[] {
  let hazir = hazirlanan.get(kayit);
  if (!hazir) hazirlanan.set(kayit, (hazir = adlar().map(aramaMetni)));
  return hazir;
}

/** Fiş aranana uyuyor mu? Uymuyorsa null; ürün adıyla uyduysa o ürünün adı `urun`dedir. `aranan` aramaMetni'nden geçmiş olmalı. */
export function fisteAra(f: { magaza_adi: string; urunler: { ad: string }[] }, kategori: string, aranan: string): { urun?: string } | null {
  if (!aranan) return {};
  const [ust, ...urunler] = aranacaklar(f, () => [`${f.magaza_adi} ${kategori}`, ...f.urunler.map((u) => u.ad)]);
  if (ust.includes(aranan)) return {};
  const sira = urunler.findIndex((ad) => ad.includes(aranan));
  return sira < 0 ? null : { urun: f.urunler[sira].ad };
}

/** Ürünün fişlerde geçen adlarından biri aranana uyuyor mu? */
export const urundeAra = (u: { adlar: { ad: string }[] }, aranan: string) => aranacaklar(u, () => u.adlar.map((a) => a.ad)).some((ad) => ad.includes(aranan));

/** Yeniden eskiye; tarihsizler en sonda. */
export function fisSirala<T extends FisOzeti & { eklenme?: number }>(fisler: T[]): T[] {
  const an = (f: T) => tarihOku(f.tarih)?.getTime() ?? -Infinity;
  return [...fisler].sort((a, b) => {
    const [x, y] = [an(a), an(b)];
    return x === y ? (b.eklenme ?? 0) - (a.eklenme ?? 0) : y > x ? 1 : -1;
  });
}

/** Kayıtlı fişin ürünleri değişince yeni toplamı. Fişteki indirim farkı korunur; ürünler artık fişi tutuyorsa toplam aynı kalır. */
export function duzenlenmisToplam(eskiToplam: number, eskiUrunler: number, yeniUrunler: number): number {
  return yeniUrunler === eskiToplam ? eskiToplam : Math.max(0, kurusla(yeniUrunler + eskiToplam - eskiUrunler));
}
