// Fotoğrafı küçültür ve fiş okuma sunucusuna yollar. Gemini anahtarı uygulamada değil, sunucudadır.
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { auth } from "./firebase";
import { OkumaHatasi } from "./hata";
import { pdfOku } from "./paylasilan";
import type { Foto, Taslak } from "./taslak";
import { kategoriAdi } from "../kategoriler";
import { miktarAl, paraOku } from "../para";
import { fisTarihiOlur, tarihOku, tarihYaz } from "../tarih";

const ADRES = process.env.EXPO_PUBLIC_API_URL;
const UZUN_KENAR = 2000; // uzun fişte yazı okunaklı kalır, gönderim ~1 MB altında olur
const SURE = 45_000;

/** Sunucuya gidecek base64: küçültülmüş JPEG ya da PDF'in kendisi. */
export async function fotoyuHazirla({ uri, en, boy, pdf }: Foto): Promise<string> {
  if (pdf) return pdfOku(uri);
  const islem = ImageManipulator.manipulate(uri);
  if (Math.max(en, boy) > UZUN_KENAR) islem.resize(en >= boy ? { width: UZUN_KENAR } : { height: UZUN_KENAR });
  const gorsel = await islem.renderAsync();
  const { base64 } = await gorsel.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  if (!base64) throw new OkumaHatasi("Fotoğraf işlenemedi. Yeniden dene.");
  return base64;
}

const basHarfler = (metin: string) =>
  metin.trim().toLocaleLowerCase("tr-TR").replace(/(^|\s)(\S)/g, (_, b, h) => b + h.toLocaleUpperCase("tr-TR"))
    .replace(/(\d)l(?!\p{L})/gu, "$1L") // "1l" rakam gibi okunuyor
    .replace(/(\d\s*)(ml|cl|gr?|kg|cm)(?!\p{L})/giu, (_, sayi, birim) => sayi + birim.toLowerCase());

export async function fisiOku(gorsel: string, iptal: AbortSignal): Promise<Taslak> {
  if (!ADRES) throw new OkumaHatasi("Bu kurulumda fiş okuma sunucusu tanımlı değil. Harcamayı elle ekleyebilirsin.");
  const jeton = await auth.currentUser?.getIdToken();
  if (!jeton) throw new OkumaHatasi("Oturum açılamadı. İnternet bağlantını kontrol edip yeniden dene.");

  const denetim = new AbortController();
  const durdur = () => denetim.abort();
  iptal.addEventListener("abort", durdur);
  const sayac = setTimeout(durdur, SURE);
  let yanit: Response;
  let veri: any;
  try {
    yanit = await fetch(`${ADRES}/api/fis-oku`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton}` },
      body: JSON.stringify({ gorsel }),
      signal: denetim.signal,
    });
    veri = await yanit.json().catch(() => null);
  } catch {
    throw new OkumaHatasi(denetim.signal.aborted ? "Sunucu zamanında yanıt vermedi. Yeniden dene." : "Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.");
  } finally {
    clearTimeout(sayac);
    iptal.removeEventListener("abort", durdur);
  }
  if (!yanit.ok || !veri) throw new OkumaHatasi(veri?.hata ?? "Fiş okunamadı. Biraz sonra yeniden dene.");

  // Okunamayan, ileri tarihli ya da çok eski çıkan fişte tarihi boş bırakırız; kullanıcı seçer.
  const tarih = tarihOku(veri.tarih);
  return {
    magazaAdi: basHarfler(String(veri.magazaAdi ?? "")),
    tarih: tarih && fisTarihiOlur(tarih) ? tarihYaz(tarih) : "",
    toplamTutar: paraOku(veri.toplamTutar) ?? 0,
    kategori: kategoriAdi(veri.kategori),
    urunler: (Array.isArray(veri.urunler) ? veri.urunler : []).map((u: any) => ({
      ad: basHarfler(String(u?.ad ?? "")) || "Bilinmeyen Ürün",
      fiyat: paraOku(u?.fiyat) ?? 0,
      ...(u?.okunamadi ? { okunamadi: true } : {}),
      kategori: kategoriAdi(u?.kategori),
      ...miktarAl(u ?? {}),
    })),
  };
}
