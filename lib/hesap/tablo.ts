// Kayıtları Excel dosyasına (.xlsx) çevirir. Dosya, içinde XML duran sıkıştırılmamış bir ZIP'tir; ek paket gerekmez.
import { kategoriAdi } from "./kategoriler.ts";
import { BIRIM_ADI, paraOku } from "./para.ts";
import { tarihOku } from "./tarih.ts";
import type { Fis } from "../veri/kayit.ts";

type Hucre = string | number | Date | null;
interface Sayfa { ad: string; basliklar: string[]; enler: number[]; satirlar: Hucre[][] }

const kod = new TextEncoder();
const temiz = (m: string) => m.replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const harf = (i: number) => String.fromCharCode(65 + i);
/** Excel günleri 30 Aralık 1899'dan sayar. */
const gunNo = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86_400_000);

const BICIM = { duz: 0, baslik: 1, tarih: 2, para: 3 };
function hucre(deger: Hucre, yer: string, para: boolean): string {
  if (deger === null || deger === "") return "";
  if (deger instanceof Date) return `<c r="${yer}" s="${BICIM.tarih}"><v>${gunNo(deger)}</v></c>`;
  if (typeof deger === "number") return `<c r="${yer}"${para ? ` s="${BICIM.para}"` : ""}><v>${deger}</v></c>`;
  return `<c r="${yer}" t="inlineStr"><is><t xml:space="preserve">${temiz(deger)}</t></is></c>`;
}
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const ANA = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const ILISKI = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PAKET = "http://schemas.openxmlformats.org/package/2006";

function sayfaXml({ basliklar, enler, satirlar }: Sayfa): string {
  const son = `${harf(basliklar.length - 1)}${satirlar.length + 1}`;
  const para = basliklar.map((b) => b.includes("TL"));
  return `${XML}<worksheet xmlns="${ANA}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${enler.map((en, i) => `<col min="${i + 1}" max="${i + 1}" width="${en}" customWidth="1"/>`).join("")}</cols><sheetData>`
    + `<row r="1">${basliklar.map((b, i) => `<c r="${harf(i)}1" s="${BICIM.baslik}" t="inlineStr"><is><t>${temiz(b)}</t></is></c>`).join("")}</row>`
    + satirlar.map((s, n) => `<row r="${n + 2}">${s.map((h, i) => hucre(h, `${harf(i)}${n + 2}`, para[i])).join("")}</row>`).join("")
    + `</sheetData><autoFilter ref="A1:${son}"/></worksheet>`;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc32 = (b: Uint8Array) => {
  let c = -1;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
const ZIP_TARIHI = 0x21; // 1 Ocak 1980

/** Sıkıştırmadan ZIP yazar. */
function zip(dosyalar: [string, string][]): Uint8Array<ArrayBuffer> {
  const kayitlar = dosyalar.map(([ad, metin]) => { const veri = kod.encode(metin); return { ad: kod.encode(ad), veri, crc: crc32(veri), yer: 0 }; });
  const govde = kayitlar.reduce((t, k) => t + 30 + k.ad.length + k.veri.length, 0);
  const dizin = kayitlar.reduce((t, k) => t + 46 + k.ad.length, 0);
  const sonuc = new Uint8Array(govde + dizin + 22);
  const v = new DataView(sonuc.buffer);
  let p = 0;
  const yaz = (boy: 2 | 4, ...sayilar: number[]) => { for (const n of sayilar) { if (boy === 2) v.setUint16(p, n, true); else v.setUint32(p, n, true); p += boy; } };
  const ekle = (b: Uint8Array) => { sonuc.set(b, p); p += b.length; };
  for (const k of kayitlar) {
    k.yer = p;
    yaz(4, 0x04034b50);
    yaz(2, 20, 0x0800, 0, 0, ZIP_TARIHI);
    yaz(4, k.crc, k.veri.length, k.veri.length);
    yaz(2, k.ad.length, 0);
    ekle(k.ad);
    ekle(k.veri);
  }
  for (const k of kayitlar) {
    yaz(4, 0x02014b50);
    yaz(2, 20, 20, 0x0800, 0, 0, ZIP_TARIHI);
    yaz(4, k.crc, k.veri.length, k.veri.length);
    yaz(2, k.ad.length, 0, 0, 0, 0);
    yaz(4, 0, k.yer);
    ekle(k.ad);
  }
  yaz(4, 0x06054b50);
  yaz(2, 0, 0, kayitlar.length, kayitlar.length);
  yaz(4, dizin, govde);
  yaz(2, 0);
  return sonuc;
}

const STIL = `${XML}<styleSheet xmlns="${ANA}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/></numFmts>`
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
  + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + `<cellXfs count="4">${[[0, 0], [0, 1], [164, 0], [4, 0]].map(([bicim, yazi]) => `<xf numFmtId="${bicim}" fontId="${yazi}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`).join("")}</cellXfs></styleSheet>`;

/** İki sayfa: fişler ve ürünler. */
export function excelYap(fisler: Fis[]): Uint8Array<ArrayBuffer> {
  const sayfalar: Sayfa[] = [
    {
      ad: "Fişler",
      basliklar: ["Tarih", "Mağaza", "Kategori", "Ürün sayısı", "Toplam (TL)"],
      enler: [12, 30, 24, 12, 14],
      satirlar: fisler.map((f) => [tarihOku(f.tarih), f.magaza_adi, kategoriAdi(f.kategori), f.urunler.length, paraOku(f.toplam_tutar) ?? 0]),
    },
    {
      ad: "Ürünler",
      basliklar: ["Tarih", "Mağaza", "Ürün", "Kategori", "Miktar", "Birim", "Birim fiyat (TL)", "Tutar (TL)"],
      enler: [12, 30, 34, 24, 10, 8, 16, 14],
      satirlar: fisler.flatMap((f) => f.urunler.map((u) => [tarihOku(f.tarih), f.magaza_adi, u.ad, kategoriAdi(u.kategori), u.miktar ?? 1, BIRIM_ADI[u.birim ?? "adet"], u.birimFiyat ?? null, paraOku(u.fiyat) ?? 0])),
    },
  ];
  const TUR = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    ["[Content_Types].xml", `${XML}<Types xmlns="${PAKET}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TUR}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TUR}.styles+xml"/>${sayfalar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${TUR}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${PAKET}/relationships"><Relationship Id="rId1" Type="${ILISKI}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${ANA}" xmlns:r="${ILISKI}"><sheets>${sayfalar.map((s, i) => `<sheet name="${s.ad}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${PAKET}/relationships">${sayfalar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ILISKI}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId9" Type="${ILISKI}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STIL],
    ...sayfalar.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sayfaXml(s)]),
  ]);
}
