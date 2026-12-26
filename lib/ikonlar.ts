// 24x24 kutuda çizgi simgeler. Yalnız kullanılanlar burada durur.
const daire = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export const IKONLAR = {
  // Kategoriler
  sepet: `M3 4h2l2.4 11h10.2L20 8H6${daire(9, 19, 1.4)}${daire(16.5, 19, 1.4)}`,
  kahve: "M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M9 3v3M12.5 3v3",
  canta: "M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4",
  ekran: "M6.5 5h11A1.5 1.5 0 0 1 19 6.5V15H5V6.5A1.5 1.5 0 0 1 6.5 5zM3 19h18",
  kart: "M5.5 5.5h13A2.5 2.5 0 0 1 21 8v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16V8a2.5 2.5 0 0 1 2.5-2.5zM3 10h18",
  yaprak: "M5 19c0-9 5-14 14-14 0 9-5 14-12 13M5 21c1-5 4-8 8-10",
  damla: "M12 4c4 5 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5 6-10z",
  kurabiye: `${daire(12, 12, 8.5)}M9 9v.01M14.5 10v.01M10 14.5v.01M15 15v.01`,
  tabak: "M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 10v11M17 3c-2 1-3 4-3 8h3v10",
  firca: "M7.5 11h9v10h-9zM10 11V7.5h4V11M12 7.5V4h4.5",
  gomlek: "M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z",
  saglik: "M9 4h6v5h5v6h-5v5H9v-5H4V9h5z",
  oyun: "M7 8h10a5 5 0 0 1 4.6 6.9l-.8 2a2 2 0 0 1-3.4.6L15.5 15h-7l-1.9 2.5a2 2 0 0 1-3.4-.6l-.8-2A5 5 0 0 1 7 8zM8 10.5v2.5M6.75 11.75h2.5M15.5 11.75h.01M17.5 11.75h.01",
  etiket: `M4 4h8l8.5 8.5a1.5 1.5 0 0 1 0 2.1l-5.9 5.9a1.5 1.5 0 0 1-2.1 0L4 12z${daire(8.5, 8.5, 1)}`,
  // Arayüz
  kamera: `M4 8h3.5L9 5.5h6L16.5 8H20v11H4z${daire(12, 13, 3.5)}`,
  kalem: "M4 20h4L19 9l-4-4L4 16z",
  ev: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  liste: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5",
  cubuk: "M5 20v-7M12 20V5M19 20v-11",
  kisi: `${daire(12, 8, 4)}M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6`,
  ara: `${daire(11, 11, 6.5)}M16 16l4.5 4.5`,
  arti: "M12 5v14M5 12h14",
  tik: "M5 12.5l4.5 4.5L19 7.5",
  kapat: "M6 6l12 12M18 6L6 18",
  sol: "M15 5l-7 7 7 7",
  sag: "M9 5l7 7-7 7",
  asagi: "M5 9l7 7 7-7",
  cop: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6",
  takvim: "M5 6h14v14H5zM5 10.5h14M9 3.5V8M15 3.5V8",
  galeri: `M4 5h16v14H4z${daire(9, 10, 1.5)}M4 17l5-4 3 2.5 4-4.5 4 4`,
  isik: "M13 3L5 14h6l-1 7 8-11h-6z",
  mesaj: "M4 5h16v11H11l-5 4v-4H4z",
  telefon: "M7.5 3h9v18h-9zM11 18h2",
  bulut: "M7 18.5a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 18 11a3.75 3.75 0 0 1-.5 7.5z",
  hesap: "M20.5 12.2c0 5-3.4 8.5-8.5 8.5a8.7 8.7 0 1 1 5.9-15.1M20.5 12H12.5",
  uyari: "M12 4l9.5 16h-19zM12 10v4.5M12 17.25v.01",
  bilgi: `${daire(12, 12, 8.5)}M12 11v5M12 8v.01`,
  dur: "M7 7h10v10H7z",
} as const;

export type IkonAdi = keyof typeof IKONLAR;
