// Uygulamanın renkleri ve yazı tipleri. Ekranlarda başka renk kodu yazılmaz.
export const RENK = {
  zemin: "#101110", panel: "#1b1d1b", kalkik: "#363b37", cizgi: "#2d302d", yazi: "#f3f4f1", soluk: "#a7aba6",
  vurgu: "#5fcf86", vurguUstu: "#06180d", cubuk: "#4a514b", gecen: "#858d86", hata: "#ff9d94",
  // Fiş kâğıdının üstündekiler
  kagit: "#f7f7f5", murekkep: "#161616", murekkepSoluk: "#5f5f5c", kagitCizgi: "#cfcfca", kagitDugme: "#e9e9e5", kagitDolu: "#1f7a45",
  uyari: "#ffe3a6", uyariCizgi: "#8a6516", kagitHata: "#b3261e",
};
/** Arkadaki görüntünün üstüne çekilen yarı saydam karartmalar. */
export const PERDE = {
  pencere: "rgba(6,7,6,0.78)", altPencere: "rgba(6,7,6,0.72)", kucukFoto: "rgba(16,17,16,0.6)",
  kamera: "rgba(16,17,16,0.7)", kameraUst: ["rgba(10,11,10,0.85)", "rgba(10,11,10,0)"], kameraAlt: ["rgba(10,11,10,0)", "rgba(10,11,10,0.92)"],
} as const;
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
