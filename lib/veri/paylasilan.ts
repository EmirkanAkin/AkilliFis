// "Paylaş" ile gelen dosyaları bulur.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearSharedPayloads, getResolvedSharedPayloadsAsync } from "expo-sharing";

import { paylasimSec, type Paylasim } from "../paylasim";

const SON = "fis-takip-son-paylasim";

/** `tekrar`: aynı dosyalar son seferde de geldi. Android, kapanan uygulamayı açarken eski paylaşımı yeniden yollayabilir. */
export async function paylasilanlar(): Promise<{ gelen: Paylasim[]; tekrar: boolean }> {
  const gelen = paylasimSec(await getResolvedSharedPayloadsAsync());
  const iz = gelen.map((g) => g.kaynak).join("\n");
  const tekrar = iz !== "" && (await AsyncStorage.getItem(SON).catch(() => null)) === iz;
  if (iz) await AsyncStorage.setItem(SON, iz).catch(() => {});
  return { gelen, tekrar };
}

/** Gelen dosyaların geçici kopyalarını siler; fişler sıraya alındıktan sonra çağrılır. */
export const paylasimiBirak = () => { try { clearSharedPayloads(); } catch { /* paylaşım yoktu */ } };
