import type { IkonAdi } from "./ikonlar.ts";

export const KATEGORILER: Record<string, { renk: string; ikon: IkonAdi }> = {
  Market: { renk: "#7fd1a8", ikon: "sepet" },
  Kafe: { renk: "#ffb27a", ikon: "kahve" },
  Alışveriş: { renk: "#d9c48a", ikon: "canta" },
  Teknoloji: { renk: "#82b8ff", ikon: "ekran" },
  Abonelik: { renk: "#b7a6f5", ikon: "kart" },
  "Sebze/Meyve": { renk: "#7fd1a8", ikon: "yaprak" },
  Temizlik: { renk: "#82b8ff", ikon: "damla" },
  "Atıştırmalık/İçecek": { renk: "#ff938a", ikon: "kurabiye" },
  "Temel Gıda": { renk: "#ffb27a", ikon: "tabak" },
  "Kafe/Restoran": { renk: "#ffb27a", ikon: "kahve" },
  "Kozmetik/Kişisel": { renk: "#f59ac0", ikon: "firca" },
  Giyim: { renk: "#ff938a", ikon: "gomlek" },
  Sağlık: { renk: "#6fd3d6", ikon: "saglik" },
  Eğlence: { renk: "#d59cf0", ikon: "oyun" },
  Diğer: { renk: "#a7aba6", ikon: "etiket" },
};

/** Bilinmeyen kategori de "Diğer" görünümüyle çizilir. */
export const kategoriStili = (ad?: string) => KATEGORILER[ad ?? "Diğer"] ?? KATEGORILER.Diğer;
export const kategoriAdi = (ad?: string) => (ad && KATEGORILER[ad] ? ad : "Diğer");
