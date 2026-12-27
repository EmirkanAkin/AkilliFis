// Fişteki ürün adından ürünün kimliğini çıkarır. Marketler aynı ürünü başka başka kısaltır; emin olunamayan adlar kullanıcıya sorulur.
import { aramaMetni } from "./istatistik.ts";

export interface UrunAdi {
  /** Aynı ürünün adları burada birleşir: "PINAR SÜT 1LT" ve "Pınar Süt 1 L" için "pinarsut|1000ml". */
  anahtar: string;
  sozcukler: string[];
  /** "1000ml", "6x200ml", "30li" ya da boş. */
  olcu: string;
  /** Paketin içindeki toplam; kilosunun ya da litresinin fiyatı buradan hesaplanır. */
  icerik?: { miktar: number; birim: "kg" | "lt" };
}

const CARPAN: Record<string, [number, "kg" | "lt"]> = { ml: [1, "lt"], cl: [10, "lt"], l: [1000, "lt"], lt: [1000, "lt"], litre: [1000, "lt"], g: [1, "kg"], gr: [1, "kg"], gram: [1, "kg"], kg: [1000, "kg"], kilo: [1000, "kg"] };
const OLCU = /(?:(\d+)\s*[x*]\s*)?(\d+(?:[.,]\d+)?)\s*(ml|cl|litre|lt|l|gram|gr|g|kilo|kg)(?![a-z0-9])/g;
const PAKET = /(\d+)\s*'?\s*(?:li|lu)(?![a-z0-9])/g;
/** Ürünü ayırt etmeyen sözcükler. */
const BOS = new Set(["adet", "ad", "kg", "gr", "g", "lt", "l", "ml", "tl"]);
/** Uygulamanın ürün adı bilinmeyince yazdıkları; bir ürün sayılmaz. */
const ADSIZ = new Set(["genelharcama", "bilinmeyenurun"]);

const bellek = new Map<string, UrunAdi | null>();
/** Ürün sayılmayan ad için null. */
export function urunAdi(ad: string): UrunAdi | null {
  let sonuc = bellek.get(ad);
  if (sonuc === undefined) {
    if (bellek.size > 20_000) bellek.clear();
    bellek.set(ad, (sonuc = coz(ad)));
  }
  return sonuc;
}

function coz(ad: string): UrunAdi | null {
  const olculer: string[] = [];
  const icerikler: NonNullable<UrunAdi["icerik"]>[] = [];
  const kalan = aramaMetni(ad).replace(/[’`´]/g, "'")
    .replace(OLCU, (_, kac, sayi, birim) => {
      const [carpan, tur] = CARPAN[birim];
      const adet = Number(kac ?? 1);
      const miktar = Math.round(Number(sayi.replace(",", ".")) * carpan * 10) / 10;
      olculer.push(`${adet > 1 ? `${adet}x` : ""}${miktar}${tur === "lt" ? "ml" : "g"}`);
      if (miktar * adet > 0) icerikler.push({ miktar: (miktar * adet) / 1000, birim: tur });
      return " ";
    })
    .replace(PAKET, (_, kac) => { olculer.push(`${Number(kac)}li`); return " "; });
  const sozcukler = kalan.replace(/(\d)[.,](?=\d)/g, "$1_").split(/[^a-z0-9_]+/).filter((s) => s && !BOS.has(s));
  const govde = sozcukler.join("").slice(0, 80);
  if (!/[a-z]{2}/.test(govde) || ADSIZ.has(govde)) return null;
  const olcu = olculer.sort().join("+");
  return { anahtar: olcu ? `${govde}|${olcu}` : govde, sozcukler, olcu, ...(icerikler.length === 1 && olculer.length === 1 ? { icerik: icerikler[0] } : {}) };
}

/** Bir harf eklemek, silmek ya da değiştirmek bir adımdır; `enCok` adımı geçince aramayı bırakır. */
function uzaklik(a: string, b: string, enCok: number): number {
  if (Math.abs(a.length - b.length) > enCok) return enCok + 1;
  let satir = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const yeni = [i];
    for (let k = 1; k <= b.length; k++) yeni[k] = Math.min(satir[k] + 1, yeni[k - 1] + 1, satir[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
    satir = yeni;
  }
  return satir[b.length];
}
function altDizi(kisa: string, uzun: string): boolean {
  let i = 0;
  for (const h of uzun) if (h === kisa[i]) i++;
  return i === kisa.length;
}

/** "yag" ile "yagli", "yrm" ile "yarim", "domates" ile "domats" aynı sözcük olabilir. */
function yakin(a: string, b: string): boolean {
  if (a === b) return true;
  if (/\d/.test(a + b)) return false;
  const [kisa, uzun] = a.length <= b.length ? [a, b] : [b, a];
  if (uzun.startsWith(kisa) || (kisa.length > 2 && kisa[0] === uzun[0] && altDizi(kisa, uzun))) return true;
  return kisa.length > 3 && uzaklik(kisa, uzun, kisa.length > 7 ? 2 : 1) <= (kisa.length > 7 ? 2 : 1);
}
/** Benzerliğin dayanağı: en az bir uzun sözcük tutmalı. */
const saglam = (a: string, b: string) => (a === b ? a.length > 2 : Math.min(a.length, b.length) > 5 && uzaklik(a, b, 1) === 1);

/**
 * İki ad aynı ürün olabilir mi? Birinin bütün sözcükleri öbüründe de varsa olabilir ("Süt" ve "Pınar Süt").
 * İkisinde de öbüründe olmayan bir sözcük varsa ("Pınar Süt" ve "Sek Süt") ya da paket boyları farklıysa olamaz.
 */
export function benzer(a: UrunAdi, b: UrunAdi): boolean {
  if (a.olcu && b.olcu && a.olcu !== b.olcu) return false;
  const [az, cok] = a.sozcukler.length <= b.sozcukler.length ? [a.sozcukler, [...b.sozcukler]] : [b.sozcukler, [...a.sozcukler]];
  let dayanak = false;
  // Önce tıpatıp aynılar eşleşir; kısaltmalar kalanlardan seçilir.
  const kalan = az.filter((s) => {
    const i = cok.indexOf(s);
    if (i < 0) return true;
    cok.splice(i, 1);
    dayanak ||= s.length > 2;
    return false;
  });
  for (const s of kalan) {
    const i = cok.findIndex((x) => yakin(s, x));
    if (i < 0) return false;
    dayanak ||= saglam(s, cok[i]);
    cok.splice(i, 1);
  }
  return dayanak && cok.length <= (az.length > 1 ? 2 : 1);
}
