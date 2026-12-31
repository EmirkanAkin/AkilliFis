// Fotoğrafı fiş okuma sunucusuna yollar. Gemini anahtarı uygulamada değil, sunucudadır.
import { auth } from "../veri/firebase";
import { base64Oku } from "./dosya";
import { OkumaHatasi } from "./hata";
import type { Foto, Taslak } from "./kuyruk";
import { useStore } from "../veri/useStore";
import { kategoriAdi } from "../hesap/kategoriler";
import { miktarAl, paraOku, tutarOlur } from "../hesap/para";
import { fisTarihiOlur, tarihOku, tarihYaz } from "../hesap/tarih";

const ADRES = process.env.EXPO_PUBLIC_API_URL;
const SURE = 45_000; // sunucu en çok 38 saniye okur
/** Yavaş bağlantıda fotoğraf yollanırken süre bitmesin (400 kbit/s). Erken vazgeçilirse sunucu yine okur, hak boşa gider. */
const YOLLAMA_HIZI = 50; // bayt/ms
const OTURUM_YOK = "Google oturumun kapalı. Yeniden girince okunacak.";
const BAGLANTI_YOK = "İnternet yok. Bağlantı gelince kendiliğinden okunacak.";

/** Yanlış okunup sınırı aşan tutar okunmamış sayılır; kullanıcı yazar. */
const tutarAl = (v: unknown) => { const n = paraOku(v) ?? 0; return tutarOlur(n) ? n : 0; };
const basHarfler = (metin: string) =>
  metin.trim().toLocaleLowerCase("tr-TR").replace(/(^|\s)(\S)/g, (_, b, h) => b + h.toLocaleUpperCase("tr-TR"))
    .replace(/(\d)l(?!\p{L})/gu, "$1L") // "1l" rakam gibi okunuyor
    .replace(/(\d\s*)(ml|cl|gr?|kg|cm)(?!\p{L})/giu, (_, sayi, birim) => sayi + birim.toLowerCase());

async function oturumJetonu(): Promise<string> {
  await auth.authStateReady();
  const jeton = await auth.currentUser?.getIdToken().catch(() => null); // süresi dolmuş jeton internet ister
  if (!jeton) throw new OkumaHatasi(useStore.getState().oturumDustu ? OTURUM_YOK : BAGLANTI_YOK, "baglanti");
  return jeton;
}

export async function fisiOku(foto: Foto, iptal: AbortSignal): Promise<Taslak> {
  if (!ADRES) throw new OkumaHatasi("Bu kurulumda fiş okuma sunucusu tanımlı değil. Harcamayı elle ekleyebilirsin.");
  const gorsel = await base64Oku(foto);
  const jeton = await oturumJetonu();
  if (iptal.aborted) throw new OkumaHatasi(BAGLANTI_YOK, "baglanti"); // hazırlanırken silinen fiş yollanmaz

  const denetim = new AbortController();
  const durdur = () => denetim.abort();
  iptal.addEventListener("abort", durdur);
  const sayac = setTimeout(durdur, SURE + gorsel.length / YOLLAMA_HIZI);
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
    throw denetim.signal.aborted ? new OkumaHatasi("Sunucu zamanında yanıt vermedi.", "sunucu") : new OkumaHatasi(BAGLANTI_YOK, "baglanti");
  } finally {
    clearTimeout(sayac);
    iptal.removeEventListener("abort", durdur);
  }
  // 4xx yanıtlarda fişin kendisi okunamıyordur; oturum (401) ve okuma sınırı (429) bunun dışında.
  if (!yanit.ok || !veri) throw new OkumaHatasi(veri?.hata ?? "Sunucu yanıt veremedi.", yanit.status === 429 ? "sinir" : yanit.status >= 400 && yanit.status < 500 && yanit.status !== 401 ? "fis" : "sunucu");

  // Okunamayan, ileri tarihli ya da çok eski çıkan fişte tarihi boş bırakırız; kullanıcı seçer.
  const tarih = tarihOku(veri.tarih);
  return {
    magazaAdi: basHarfler(String(veri.magazaAdi ?? "")),
    tarih: tarih && fisTarihiOlur(tarih) ? tarihYaz(tarih) : "",
    toplamTutar: tutarAl(veri.toplamTutar),
    kategori: kategoriAdi(veri.kategori),
    urunler: (Array.isArray(veri.urunler) ? veri.urunler : []).map((u: any) => ({
      ad: basHarfler(String(u?.ad ?? "")) || "Bilinmeyen Ürün",
      fiyat: tutarAl(u?.fiyat),
      ...(u?.okunamadi ? { okunamadi: true } : {}),
      kategori: kategoriAdi(u?.kategori),
      ...miktarAl(u ?? {}),
    })),
  };
}
