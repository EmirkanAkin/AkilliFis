// Tarihler veritabanında "GG.AA.YYYY" metni olarak durur.
export const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const GUNLER_KISA = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
export const AYLAR_KISA = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

const iki = (n: number) => String(n).padStart(2, "0");

/** Geçersiz ya da boş tarih için null döner; "bugün" sayılmaz. */
export function tarihOku(metin: unknown): Date | null {
  const e = typeof metin === "string" ? /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(metin.trim()) : null;
  if (!e) return null;
  const [g, a, y] = [Number(e[1]), Number(e[2]), Number(e[3])];
  const d = new Date(y, a - 1, g);
  return d.getDate() === g && d.getMonth() === a - 1 && d.getFullYear() === y ? d : null;
}

/** Fişten okunan tarih inandırıcı mı? İleri tarihli ya da üç yıldan eski fiş çoğu zaman yanlış okunmuştur. */
export const fisTarihiOlur = (d: Date, bugun = new Date()) => d <= bugun && d >= new Date(bugun.getFullYear() - 3, bugun.getMonth(), bugun.getDate());

export const tarihYaz = (d: Date) => `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()}`;

/** Takvim bileşeninin kullandığı YYYY-AA-GG biçimi. */
export const isoYaz = (d: Date) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
export const isodanTarih = (iso: string) => iso.split("-").reverse().join(".");

export const gunAy = (metin: unknown) => {
  const d = tarihOku(metin);
  return d ? `${d.getDate()} ${AYLAR[d.getMonth()]}` : "Tarih yok";
};
export const gunAyYil = (metin: unknown) => {
  const d = tarihOku(metin);
  return d ? `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}` : "Tarih yok";
};
export const ayBasligi = (metin: unknown) => {
  const d = tarihOku(metin);
  return d ? `${AYLAR[d.getMonth()]} ${d.getFullYear()}` : "Tarihsiz";
};

export const haftaBasi = (bugun: Date) =>
  new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - ((bugun.getDay() + 6) % 7));
