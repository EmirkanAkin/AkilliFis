import type { IkonAdi } from "../arayuz/ikonlar.ts";

/** Fişlerin ve ürünlerin ortak listesi. sunucu/lib/fis.js aynı adları kullanır; tests/kategori.test.ts karşılaştırır. */
export const KATEGORILER: Record<string, { renk: string; ikon: IkonAdi }> = {
  Market: { renk: "#68d69c", ikon: "sepet" },
  "Sebze/Meyve": { renk: "#7caa4b", ikon: "yaprak" },
  "Temel Gıda": { renk: "#d5d667", ikon: "tabak" },
  "Atıştırmalık/İçecek": { renk: "#df7379", ikon: "kurabiye" },
  "Kafe/Restoran": { renk: "#fa966a", ikon: "kahve" },
  Temizlik: { renk: "#2cd6f5", ikon: "damla" },
  "Kozmetik/Kişisel": { renk: "#feadee", ikon: "firca" },
  "Kira/Ev": { renk: "#cc8a25", ikon: "ev" },
  Fatura: { renk: "#e2eac2", ikon: "isik" },
  "Ulaşım/Yakıt": { renk: "#03b3aa", ikon: "araba" },
  Sağlık: { renk: "#62fee9", ikon: "saglik" },
  Eğitim: { renk: "#a7b7fe", ikon: "kitap" },
  Eğlence: { renk: "#e388c5", ikon: "oyun" },
  Abonelik: { renk: "#e6daff", ikon: "kart" },
  Giyim: { renk: "#9c87e2", ikon: "gomlek" },
  Teknoloji: { renk: "#4ba1e9", ikon: "ekran" },
  Alışveriş: { renk: "#e0c0a3", ikon: "canta" },
  Diğer: { renk: "#a7aba6", ikon: "etiket" },
};

/** 2.4.0 ve öncesinde fişlerle ürünlerin listesi ayrıydı; aynı şeyin iki adı vardı. */
const ESKI_ADLAR: Record<string, string> = { Kafe: "Kafe/Restoran" };
/** Eski adı yenisine çevirir. Tanımadığı adı bozmaz; daha yeni bir sürümden gelmiş olabilir. */
export const kategoriCevir = (ad: string) => ESKI_ADLAR[ad] ?? ad;

/** Ekranda yazan ad. Bilinmeyen kategori "Diğer" görünür. */
export const kategoriAdi = (ad?: string) => (ad && KATEGORILER[kategoriCevir(ad)] ? kategoriCevir(ad) : "Diğer");
export const kategoriStili = (ad?: string) => KATEGORILER[kategoriAdi(ad)];
