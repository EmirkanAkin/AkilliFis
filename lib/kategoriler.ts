import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";

type Ikon = ComponentProps<typeof Ionicons>["name"];

export const KATEGORILER: Record<string, { renk: string; ikon: Ikon }> = {
  Market: { renk: "#1DB954", ikon: "cart" },
  Kafe: { renk: "#00704A", ikon: "cafe" },
  Alışveriş: { renk: "#FF6000", ikon: "bag-handle" },
  Teknoloji: { renk: "#D62828", ikon: "laptop" },
  Abonelik: { renk: "#5D00D2", ikon: "card" },
  "Sebze/Meyve": { renk: "#7CB342", ikon: "leaf" },
  Temizlik: { renk: "#3B82F6", ikon: "water" },
  "Atıştırmalık/İçecek": { renk: "#F59E0B", ikon: "fast-food" },
  "Temel Gıda": { renk: "#26A69A", ikon: "restaurant" },
  "Kafe/Restoran": { renk: "#EF4444", ikon: "cafe" },
  "Kozmetik/Kişisel": { renk: "#EC4899", ikon: "color-wand" },
  Giyim: { renk: "#E91E63", ikon: "shirt" },
  Sağlık: { renk: "#2196F3", ikon: "medkit" },
  Eğlence: { renk: "#FF9800", ikon: "game-controller" },
  Diğer: { renk: "#8B5CF6", ikon: "bag-handle" },
};

/** Bilinmeyen kategori de "Diğer" görünümüyle çizilir. */
export const kategoriStili = (ad?: string) => KATEGORILER[ad ?? "Diğer"] ?? KATEGORILER.Diğer;
export const kategoriAdi = (ad?: string) => (ad && KATEGORILER[ad] ? ad : "Diğer");
