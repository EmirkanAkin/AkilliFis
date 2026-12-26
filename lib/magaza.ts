// Mağaza rozetinin rengi: bilinen markalar kendi rengini, diğerleri adına göre sabit bir renk alır.
const MARKALAR: [string, string[]][] = [
  ["#0091C8", ["a101"]],
  ["#0055A4", ["mavi", "lc waikiki", "lcw"]],
  ["#0033A0", ["vatan", "teknosa"]],
  ["#0092C7", ["opet", "blutv", "disney"]],
  ["#0055A5", ["domino's", "dominos", "domino"]],
  ["#E65600", ["migros", "macrocenter"]],
  ["#D9650B", ["trendyol", "flo"]],
  ["#C77700", ["hepsiburada", "amazon"]],
  ["#D9501C", ["popeyes"]],
  ["#E53935", ["bim"]],
  ["#E50914", ["netflix", "youtube"]],
  ["#DF0000", ["mediamarkt", "rossmann", "h&m"]],
  ["#EA004B", ["yemeksepeti"]],
  ["#D52B1E", ["kfc", "burger king"]],
  ["#ED0000", ["petrol ofisi", "shell", "total"]],
  ["#C10015", ["n11"]],
  ["#B38F00", ["şok", "sok", "mcdonald's", "mcdonalds", "exxen"]],
  ["#00704A", ["starbucks", "kahve dünyası"]],
  ["#17994A", ["spotify"]],
  ["#2E7D32", ["tarım kredi"]],
  ["#008A00", ["bp"]],
  ["#5C8F24", ["çiçeksepeti"]],
  ["#5D00D2", ["getir"]],
  ["#6A1B9A", ["gratis", "watsons"]],
  ["#3A3A3F", ["zara", "boyner", "koton", "sephora", "apple", "steam"]],
];
// Hepsi beyaz harfle okunacak koyulukta.
const YEDEK = ["#B45309", "#0F766E", "#1D4ED8", "#7C3AED", "#BE185D", "#4D7C0F", "#B91C1C", "#0369A1", "#A21CAF", "#57534E"];

export function magazaRengi(ad?: string): string {
  const m = (ad ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!m) return "#17994A";
  // Kelime bazında ararız: "Sokak Lezzetleri" ŞOK sayılmasın.
  const kelimeli = ` ${m.replace(/[^\p{L}\p{N}&']+/gu, " ")} `;
  for (const [renk, adlar] of MARKALAR) if (adlar.some((a) => kelimeli.includes(` ${a} `))) return renk;
  let ozet = 0;
  for (const h of m) ozet = (ozet * 31 + h.codePointAt(0)!) >>> 0;
  return YEDEK[ozet % YEDEK.length];
}

export const magazaHarfi = (ad?: string) => [...(ad ?? "").trim()][0]?.toLocaleUpperCase("tr-TR") ?? "?";
