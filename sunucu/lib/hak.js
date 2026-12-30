// Günlük okuma hakkı ve hız sınırı. Hepsi Firestore'da sayılır; sunucunun kaç kopyası çalışırsa çalışsın sayı ortaktır.
import { createHash } from "node:crypto";
import { servisJetonu } from "./servis.js";

const PROJE = process.env.FIREBASE_PROJECT_ID;
const GUN = 86_400_000;
const TURKIYE = 3 * 3_600_000; // UTC+3, yaz saati yok
const PENCERE = 600_000;
// Sayaçları yalnız sunucu yazar, sınırı da burası koyar; firestore.rules kullanıcıların yazmasını engeller.
export const KISI_SINIRI = 40;
export const IADE_SINIRI = 20;
export const TOPLAM_SINIRI = 500;
export const HIZ_SINIRI = 20; // aynı adresten 10 dakikada
export const ADRES_SINIRI = 150; // aynı adresten günde; tek kişi çok hesap açıp herkesin hakkını bitiremesin

export class Hata extends Error {
  constructor(kod, mesaj) { super(mesaj); this.kod = kod; }
}

const belgeler = `projects/${PROJE}/databases/(default)/documents`;
const KOK = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/` : "https://firestore.googleapis.com/v1/";
const sayi = (belge, alan) => Number(belge?.fields?.[alan]?.integerValue ?? 0);
// Araya başka istek girince Firestore 409 ya da 400 döner; 403 yalnız kullanıcının jetonuyla yazılırken.
const CAKISMA = [400, 403, 409];
/** Türkiye'de günün başladığı an (ms). */
export const gunBasi = (an = Date.now()) => Math.floor((an + TURKIYE) / GUN) * GUN - TURKIYE;
/** Adresin kendisi yazılmaz; sunucudaki anahtar bilinmeden özetten geri bulunamaz. */
const adresOzeti = (adres) => createHash("sha256").update(`${process.env.GEMINI_API_KEY}|${adres}`).digest("hex");

/** Servis hesabı daha tanımlanmadıysa kullanıcının kendi jetonuyla yazılır; yeni kurallar buna izin vermez. */
async function firestore(kullaniciJetonu) {
  const servis = await servisJetonu().catch((e) => {
    console.error("servis", e.message);
    throw new Hata(503, "Sunucu şu an yanıt veremiyor. Biraz sonra yeniden dene.");
  });
  const jeton = servis ?? kullaniciJetonu;
  const istek = (yol, ek) => fetch(KOK + yol, { headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(8000), ...ek });
  return {
    yonetici: servis !== null,
    async oku(ad) {
      const yanit = await istek(ad);
      if (!yanit.ok && yanit.status !== 404) throw new Hata(503, "Sunucu şu an yanıt veremiyor. Biraz sonra yeniden dene.");
      return yanit.ok ? yanit.json() : null;
    },
    /** Belgeler okunduğundan beri değiştiyse hiçbiri yazılmaz. */
    yaz: (yazilar) => istek(`${belgeler}:commit`, {
      method: "POST",
      body: JSON.stringify({ writes: yazilar.map(({ ad, eski, alanlar }) => ({
        update: { name: ad, fields: Object.fromEntries(Object.entries(alanlar).map(([k, v]) => [k, { integerValue: String(v) }])) },
        currentDocument: eski ? { updateTime: eski.updateTime } : { exists: false },
      })) }),
    }),
  };
}

/** Günlük hakkı, herkesin toplamını ve adresin hız sayacını birlikte artırır. */
export async function hakKullan({ uid, jeton, adres }) {
  const db = await firestore(jeton);
  const kisiAdi = `${belgeler}/Kullanim/${uid}`;
  const toplamAdi = `${belgeler}/GunlukToplam/okuma`;
  const hizAdi = `${belgeler}/HizSiniri/${adresOzeti(adres)}`;
  for (let deneme = 0; deneme < 8; deneme++) {
    const [kisi, toplam, hiz] = await Promise.all([db.oku(kisiAdi), db.oku(toplamAdi), db.oku(hizAdi)]);
    const gun = gunBasi();
    const pencere = Math.floor(Date.now() / PENCERE) * PENCERE;
    const istek = sayi(hiz, "pencere") === pencere ? sayi(hiz, "adet") + 1 : 1;
    const adresten = sayi(hiz, "gun") === gun ? sayi(hiz, "gunluk") + 1 : 1;
    const adet = sayi(kisi, "gun") === gun ? sayi(kisi, "adet") + 1 : 1;
    const iade = sayi(kisi, "gun") === gun ? sayi(kisi, "iade") : 0;
    const hepsi = sayi(toplam, "gun") === gun ? sayi(toplam, "adet") + 1 : 1;
    if (adet > KISI_SINIRI) throw new Hata(429, `Bugünkü ${KISI_SINIRI} fiş okuma hakkın doldu, gece yarısı yenilenir. Harcamayı elle ekleyebilirsin.`);
    if (istek > HIZ_SINIRI) throw new Hata(429, "Çok hızlı gidiyorsun. Birkaç dakika sonra yeniden dene.");
    if (adresten > ADRES_SINIRI) throw new Hata(429, "Bu internet bağlantısından bugün çok fiş okundu, gece yarısı yeniden açılır. Harcamayı şimdi elle ekleyebilirsin.");
    if (hepsi > TOPLAM_SINIRI) throw new Hata(429, "Fiş okuma bugünlük doldu, gece yarısı yeniden açılır. Harcamayı şimdi elle ekleyebilirsin.");
    const yaz = await db.yaz([
      { ad: kisiAdi, eski: kisi, alanlar: { gun, adet, iade } },
      { ad: toplamAdi, eski: toplam, alanlar: { gun, adet: hepsi } },
      { ad: hizAdi, eski: hiz, alanlar: { pencere, adet: istek, ...(db.yonetici ? { gun, gunluk: adresten } : {}) } },
    ]);
    if (yaz.ok) return;
    if (!CAKISMA.includes(yaz.status)) break;
    await new Promise((c) => setTimeout(c, 50 + Math.random() * 200)); // yeniden oku
  }
  throw new Hata(429, "Okuma hakkı alınamadı. Biraz sonra yeniden dene.");
}

/** Fiş okunamadıysa hak geri verilir. Günde 20 iadeden sonra hak harcanmış sayılır. */
export async function hakIade({ uid, jeton }) {
  const db = await firestore(jeton);
  const ad = `${belgeler}/Kullanim/${uid}`;
  for (let deneme = 0; deneme < 3; deneme++) {
    const eski = await db.oku(ad);
    const gun = gunBasi();
    if (!eski || sayi(eski, "gun") !== gun || sayi(eski, "iade") >= IADE_SINIRI || !sayi(eski, "adet")) return;
    const yaz = await db.yaz([{ ad, eski, alanlar: { gun, adet: sayi(eski, "adet") - 1, iade: sayi(eski, "iade") + 1 } }]);
    if (yaz.ok || !CAKISMA.includes(yaz.status)) return;
  }
}
