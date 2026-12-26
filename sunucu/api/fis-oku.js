// POST /api/fis-oku  { gorsel: "<JPEG base64>" }  Authorization: Bearer <Firebase kimlik jetonu>
// Fişi Gemini'ye okutur. Anahtar, model ve istem burada durur; istemci yalnız fotoğraf yollayabilir.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { duzelt } from "../lib/duzelt.js";
import { fisiOkut } from "../lib/fis.js";

const PROJE = process.env.FIREBASE_PROJECT_ID;
const MODELLER = [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"];
const TOPLAM_SURE = 38_000; // telefondaki uygulama 45 saniye bekler
const EN_BUYUK = 4_000_000; // base64 karakter
const GUN = 86_400_000;
const anahtarlar = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

class Hata extends Error {
  constructor(kod, mesaj) { super(mesaj); this.kod = kod; }
}

async function kimlik(req) {
  const jeton = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
  if (!jeton) throw new Hata(401, "Oturum gerekli.");
  try {
    const { payload } = await jwtVerify(jeton, anahtarlar, { algorithms: ["RS256"], audience: PROJE, issuer: `https://securetoken.google.com/${PROJE}` });
    if (!payload.sub) throw new Error("sub yok");
    return { uid: payload.sub, jeton };
  } catch {
    throw new Hata(401, "Oturumun süresi dolmuş. Uygulamayı yeniden aç.");
  }
}

// Aynı adresten art arda istek freni (örnek başına bellekte; kesin sınır Firestore sayacıdır).
const adresler = new Map();
function adresFreni(req) {
  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "bilinmiyor";
  const simdi = Date.now();
  if (adresler.size > 5000) adresler.clear();
  const son = (adresler.get(ip) ?? []).filter((t) => simdi - t < 600_000);
  if (son.length >= 20) throw new Hata(429, "Çok hızlı gidiyorsun. Birkaç dakika sonra yeniden dene.");
  son.push(simdi);
  adresler.set(ip, son);
}

/** Günlük hakkı bir artırır. Yazımı kullanıcının kendi jetonuyla yaparız; sınırı Firestore kuralı koyar. */
async function hakKullan({ uid, jeton }) {
  const ad = `projects/${PROJE}/databases/(default)/documents/Kullanim/${uid}`;
  const kok = "https://firestore.googleapis.com/v1/";
  const basliklar = { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" };
  const gun = Math.floor(Date.now() / GUN) * GUN;
  for (let deneme = 0; deneme < 3; deneme++) {
    const oku = await fetch(kok + ad, { headers: basliklar, signal: AbortSignal.timeout(8000) });
    if (!oku.ok && oku.status !== 404) throw new Hata(503, "Sunucu şu an yanıt veremiyor. Biraz sonra yeniden dene.");
    const eski = oku.ok ? await oku.json() : null;
    const adet = Number(eski?.fields?.gun?.integerValue) === gun ? Number(eski.fields.adet.integerValue) + 1 : 1;
    if (adet > 40) throw new Hata(429, "Bugünkü 40 fiş okuma hakkın doldu. Harcamayı elle ekleyebilirsin.");
    const yaz = await fetch(`${kok}projects/${PROJE}/databases/(default)/documents:commit`, {
      method: "POST",
      headers: basliklar,
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ writes: [{
        update: { name: ad, fields: { gun: { integerValue: String(gun) }, adet: { integerValue: String(adet) } } },
        currentDocument: eski ? { updateTime: eski.updateTime } : { exists: false },
      }] }),
    });
    if (yaz.ok) return;
    if (![400, 409].includes(yaz.status)) break; // 400/409: araya başka istek girdi, yeniden oku
  }
  throw new Hata(429, "Okuma hakkı alınamadı. Biraz sonra yeniden dene.");
}

async function geminiyeSor(model, govde, sure) {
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
    adresFreni(req);
    const kisi = await kimlik(req);
    const gorsel = req.body?.gorsel;
    if (typeof gorsel !== "string" || gorsel.length > EN_BUYUK) throw new Hata(413, "Fotoğraf çok büyük.");
    if (!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(gorsel)) throw new Hata(400, "Fotoğraf JPEG olmalı.");
    await hakKullan(kisi);
    const { fis, ulasildi } = await fisiOkut(await duzelt(gorsel), { modeller: MODELLER, sor: geminiyeSor, sure: TOPLAM_SURE });
    if (!ulasildi) throw new Hata(503, "Fiş okuma servisi şu an yoğun. Biraz sonra yeniden dene ya da harcamayı elle ekle.");
    if (!fis) throw new Hata(422, "Görselde okunabilir bir fiş bulunamadı. Daha yakından ve düz çekmeyi dene.");
    res.status(200).json(fis);
  } catch (e) {
    if (!(e instanceof Hata)) console.error(e);
    res.status(e.kod ?? 500).json({ hata: e.kod ? e.message : "Beklenmeyen bir hata oldu." });
  }
}
