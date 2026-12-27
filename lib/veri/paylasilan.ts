// Paylaşılan fişi uygulamanın kendi klasörüne alır: Android gelen dosyayı bir gün sonra siler.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { clearSharedPayloads, getResolvedSharedPayloadsAsync } from "expo-sharing";

import { PDF_EN_COK, paylasimSec } from "../paylasim";
import { OkumaHatasi } from "./hata";
import type { Foto } from "./taslak";

const SON = "fis-takip-son-paylasim";

/** `tekrar`: bu dosya son gelenle aynı. Android, kapanan uygulamayı açarken eski paylaşımı yeniden yollayabilir. */
export async function paylasilaniAl(): Promise<{ foto: Foto; tekrar: boolean } | null> {
  const gelen = paylasimSec(await getResolvedSharedPayloadsAsync());
  if (!gelen) return null;
  const tekrar = (await AsyncStorage.getItem(SON).catch(() => null)) === gelen.kaynak;
  let foto: Foto;
  if (gelen.pdf) {
    const dosya = new File(gelen.uri);
    if (!dosya.exists || !dosya.size) throw new OkumaHatasi("PDF açılamadı. Yeniden paylaşmayı dene.");
    if (dosya.size > PDF_EN_COK) throw new OkumaHatasi("Bu PDF çok büyük. Fişin ekran görüntüsünü alıp onu paylaşabilirsin.");
    const kopya = new File(Paths.document, `okunacak-${Date.now()}.pdf`);
    await dosya.copy(kopya);
    foto = { uri: kopya.uri, en: 0, boy: 0, pdf: gelen.ad };
  } else {
    const gorsel = await ImageManipulator.manipulate(gelen.uri).renderAsync();
    const { uri, width, height } = await gorsel.saveAsync({ compress: 0.9, format: SaveFormat.JPEG });
    foto = { uri, en: width, boy: height };
  }
  await AsyncStorage.setItem(SON, gelen.kaynak).catch(() => {});
  return { foto, tekrar };
}

export const paylasimiBirak = () => { try { clearSharedPayloads(); } catch { /* paylaşım yoktu */ } };

export const pdfOku = (uri: string) => new File(uri).base64();
/** Okunan ya da vazgeçilen PDF telefonda kalmasın. */
export const pdfSil = (uri: string) => { try { new File(uri).delete(); } catch { /* zaten yok */ } };
