// POST /api/fis-oku  { gorsel: "<JPEG ya da PDF, base64>" }  Authorization: Bearer <Firebase kimlik jetonu>
// Fişi Gemini'ye okutur. Anahtar, model ve istem burada durur; istemci yalnız fotoğraf ya da PDF yollayabilir.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { duzelt } from "../lib/duzelt.js";
import { fisiOkut, pdfMi } from "../lib/fis.js";
import { sayfaSayisi } from "../lib/pdf.js";
import { hakIade, hakKullan, Hata } from "../lib/hak.js";

const PROJE = process.env.FIREBASE_PROJECT_ID;
// Yoğunlukta biri yanıt vermezse öteki okur; ilk ikisi birkaç saniyede bitirir. Yoğunluk çabuk geçtiği için sonda ilki bir daha denenir.
const ILK = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MODELLER = [ILK, "gemini-3.1-flash-lite", "gemini-3.6-flash", ILK];
const TOPLAM_SURE = 38_000; // telefondaki uygulama 45 saniye bekler
const EN_BUYUK = 4_000_000; // base64 karakter
const EN_COK_SAYFA = 10;
const anahtarlar = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

async function kimlik(req) {
  const jeton = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
  if (!jeton) throw new Hata(401, "Oturum gerekli.");
  try {
    const { payload } = await jwtVerify(jeton, anahtarlar, { algorithms: ["RS256"], audience: PROJE, issuer: `https://securetoken.google.com/${PROJE}` });
    if (!payload.sub) throw new Error("sub yok");
    return payload.sub;
  } catch {
    throw new Hata(401, "Oturumun süresi dolmuş. Uygulamayı yeniden aç.");
  }
}

async function geminiyeSor(model, istek, sure) {
  // Büyük model kendi hâline bırakılınca uzun uzun düşünüp süreyi aşıyor; fişi düşünmeden de doğru okuyor.
  const govde = model.endsWith("-lite") ? istek : { ...istek, generationConfig: { ...istek.generationConfig, thinkingConfig: { thinkingLevel: "minimal" } } };
  const yanit = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify(govde),
    signal: AbortSignal.timeout(sure),
  });
  if (!yanit.ok) throw new Error(`${model} ${yanit.status} ${(await yanit.text()).slice(0, 200)}`);
  return yanit.json();
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") throw new Hata(405, "Yalnız POST.");
    const kisi = { uid: await kimlik(req), adres: String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "bilinmiyor" };
    const gorsel = req.body?.gorsel;
    if (typeof gorsel !== "string" || gorsel.length > EN_BUYUK) throw new Hata(413, "Dosya çok büyük.");
    if (!/^(\/9j\/|JVBERi0)[A-Za-z0-9+/]+={0,2}$/.test(gorsel)) throw new Hata(400, "Yalnız JPEG fotoğraf ya da PDF okunabilir.");
    const pdf = pdfMi(gorsel);
    if (pdf && sayfaSayisi(Buffer.from(gorsel, "base64")) > EN_COK_SAYFA) throw new Hata(422, `Bu PDF çok uzun; en çok ${EN_COK_SAYFA} sayfa okunabilir. Yalnız fişin olduğu sayfayı paylaş.`);
    await hakKullan(kisi);
    let fis = null;
    let ulasildi = false;
    try {
      ({ fis, ulasildi } = await fisiOkut(pdf ? gorsel : await duzelt(gorsel), { modeller: MODELLER, sor: geminiyeSor, sure: TOPLAM_SURE }));
    } finally {
      if (!fis) await hakIade(kisi).catch((e) => console.error("iade", e.message));
    }
    if (!ulasildi) throw new Hata(503, "Fiş okuma servisi şu an yoğun. Biraz sonra yeniden dene ya da harcamayı elle ekle.");
    if (!fis) throw new Hata(422, pdf ? "Bu PDF'te okunabilir bir fiş bulunamadı." : "Görselde okunabilir bir fiş bulunamadı. Daha yakından ve düz çekmeyi dene.");
    res.status(200).json(fis);
  } catch (e) {
    if (!(e instanceof Hata)) console.error(e);
    res.status(e.kod ?? 500).json({ hata: e.kod ? e.message : "Beklenmeyen bir hata oldu." });
  }
}
