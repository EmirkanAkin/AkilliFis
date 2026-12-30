// Fişlerin telefondaki fotoğraf ve PDF dosyaları. İki klasör var: okunup kaydedilmeyi bekleyenler ve saklanması istenenler.
// Tarayıcıdaki karşılığı dosya.web.ts'tedir. Klasörler Google'ın telefon yedeğine girmez (eklentiler/yedek.js).
import { Directory, File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { shareAsync } from "expo-sharing";

import { PDF_EN_COK } from "../paylasim";
import { OkumaHatasi } from "./hata";
import type { Foto } from "./kuyruk";

const UZUN_KENAR = 2000; // uzun fişte yazı okunaklı kalır, dosya ~1 MB altında olur
const klasor = (ad: string) => {
  const k = new Directory(Paths.document, ad);
  k.create({ intermediates: true, idempotent: true });
  return k;
};
const bekleyenler = () => klasor("bekleyen");
const saklananlar = () => klasor("fotograflar");
const dosyalar = (k: Directory) => k.list().filter((x): x is File => x instanceof File);
const uzantisiz = (f: File) => f.name.replace(/\.[^.]+$/, "");
const sil = (f: File) => { try { f.delete(); } catch { /* zaten yok */ } };

/** Fotoğrafı küçültüp kendi klasörümüze alır; Android geçici dosyaları istediği an siler. */
export async function fotografiAl(id: string, uri: string): Promise<Foto> {
  let gorsel = await ImageManipulator.manipulate(uri).renderAsync();
  const { width, height } = gorsel;
  if (Math.max(width, height) > UZUN_KENAR) gorsel = await ImageManipulator.manipulate(gorsel).resize(width >= height ? { width: UZUN_KENAR } : { height: UZUN_KENAR }).renderAsync();
  const gecici = new File((await gorsel.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })).uri);
  const yeri = new File(bekleyenler(), `${id}.jpg`);
  await gecici.move(yeri);
  return { uri: yeri.uri };
}

export async function pdfAl(id: string, uri: string, ad: string): Promise<Foto> {
  const dosya = new File(uri);
  if (!dosya.exists || !dosya.size) throw new OkumaHatasi("PDF açılamadı. Yeniden paylaşmayı dene.");
  if (dosya.size > PDF_EN_COK) throw new OkumaHatasi("Bu PDF çok büyük. Fişin ekran görüntüsünü alıp onu paylaşabilirsin.");
  const yeri = new File(bekleyenler(), `${id}.pdf`);
  await dosya.copy(yeri);
  return { uri: yeri.uri, pdf: ad };
}

export const base64Oku = (foto: Foto) => new File(foto.uri).base64();
export const fotoVar = (foto: Foto) => new File(foto.uri).exists;
export const fotoSil = (foto: Foto) => sil(new File(foto.uri));
export const bekleyenDosyalar = (): { id: string; foto: Foto }[] => dosyalar(bekleyenler()).map((f) => ({ id: uzantisiz(f), foto: { uri: f.uri, ...(f.extension === ".pdf" ? { pdf: "Fiş.pdf" } : {}) } }));
/** Kuyrukta karşılığı kalmamış dosyaları siler. */
export function bekleyenleriTemizle(idler: Set<string>) {
  for (const f of dosyalar(bekleyenler())) if (!idler.has(uzantisiz(f))) sil(f);
}

/** Kaydedilen fişin fotoğrafını, dosya adı fişin kimliği olacak şekilde saklar. */
export const fotoSakla = (foto: Foto, fisId: string) => new File(foto.uri).moveSync(new File(saklananlar(), `${fisId}${foto.pdf ? ".pdf" : ".jpg"}`), { overwrite: true });
export function saklananFoto(fisId: string): Foto | null {
  const [jpg, pdf] = ["jpg", "pdf"].map((u) => new File(Paths.document, "fotograflar", `${fisId}.${u}`));
  return jpg.exists ? { uri: jpg.uri } : pdf.exists ? { uri: pdf.uri, pdf: "Fiş.pdf" } : null;
}
export const saklananAdet = () => dosyalar(saklananlar()).length;
/** Listede olmayan fişlerin fotoğraflarını siler. */
export function saklananlariTemizle(idler: Set<string>) {
  for (const f of dosyalar(saklananlar())) if (!idler.has(uzantisiz(f))) sil(f);
}
/** Hesap değişince fişler yeni kimlik alır; fotoğraflar da peşinden gider. */
export function saklananlariTasi(yeniId: Map<string, string>) {
  for (const f of dosyalar(saklananlar())) {
    const yeni = yeniId.get(uzantisiz(f));
    if (yeni) f.moveSync(new File(saklananlar(), `${yeni}${f.extension}`));
  }
}

/** Fotoğrafı ya da PDF'i başka uygulamayla paylaşır. */
export const fotoPaylas = (foto: Foto) => shareAsync(foto.uri, { mimeType: foto.pdf ? "application/pdf" : "image/jpeg", dialogTitle: "Fişi paylaş" });
export const pdfAc = (foto: Foto) => new File(foto.uri).preview({ mimeType: "application/pdf" });

export async function tabloPaylas(ad: string, veri: Uint8Array<ArrayBuffer>) {
  const dosya = new File(Paths.cache, ad);
  await dosya.write(veri);
  await shareAsync(dosya.uri, { mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", dialogTitle: "Kayıtlarını paylaş ya da kaydet" });
}
