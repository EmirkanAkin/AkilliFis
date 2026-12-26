// Uygulamanın renkleri ve yazı tipleri. Ekranlarda başka renk kodu yazılmaz.
export const RENK = {
  zemin: "#0e1626", panel: "#18233a", cizgi: "#2a3858", yazi: "#eff3fb", soluk: "#a6b3cd",
  vurgu: "#ffc65c", vurguUstu: "#211603", cubuk: "#4a5f8f", gecen: "#7f8fb3", hata: "#ff9d94",
  // Fiş kâğıdının üstündekiler
  kagit: "#f7f8fb", murekkep: "#14203a", murekkepSoluk: "#55617c", kagitCizgi: "#c6cddd", kagitDugme: "#e4e8f1", kagitDolu: "#2f62c9",
  uyari: "#ffe3a6", uyariCizgi: "#8a6516", kagitHata: "#b3261e",
};
/** `app/_layout.tsx` içinde yüklenir. */
export const YAZI = { duz: "Figtree", orta: "Figtree-Medium", kalin: "Figtree-SemiBold", baslik: "Figtree-Bold" };
/** Ekranın iki yanındaki boşluk. */
export const KENAR = 20;
/** Alttaki menünün kapladığı yer; kaydırılan ekranların sonuna eklenir. */
export const MENU_YERI = 104;

/** `ust` rengini `alt` rengin üstüne verilen oranda karıştırır. */
export function karistir(ust: string, alt: string, oran: number): string {
  const [a, b] = [ust, alt].map((r) => [1, 3, 5].map((i) => parseInt(r.slice(i, i + 2), 16)));
  return `#${a.map((n, i) => Math.round(n * oran + b[i] * (1 - oran)).toString(16).padStart(2, "0")).join("")}`;
}
