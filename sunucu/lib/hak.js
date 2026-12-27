// Günlük okuma hakkı: kişi başı ve herkesin toplamı Firestore'da sayılır.
const PROJE = process.env.FIREBASE_PROJECT_ID;
const GUN = 86_400_000;
// Bu üç sınır firestore.rules ile aynı olmalı; asıl engeli orası koyar.
export const KISI_SINIRI = 40;
export const IADE_SINIRI = 20;
export const TOPLAM_SINIRI = 500;

export class Hata extends Error {
  constructor(kod, mesaj) { super(mesaj); this.kod = kod; }
}

const belgeler = `projects/${PROJE}/databases/(default)/documents`;
const KOK = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/` : "https://firestore.googleapis.com/v1/";
const sayi = (belge, alan) => Number(belge?.fields?.[alan]?.integerValue ?? 0);
// Araya başka istek girince Firestore 409 ya da 400, sayı kurala uymadığı için bazen de 403 döner.
const CAKISMA = [400, 403, 409];
const bugun = () => Math.floor(Date.now() / GUN) * GUN;

function firestore(jeton) {
  const istek = (yol, ek) => fetch(KOK + yol, { headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(8000), ...ek });
  return {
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

/** Günlük hakkı ve herkesin toplamını birlikte artırır. Yazımı kullanıcının kendi jetonuyla yaparız; sınırı Firestore kuralı koyar. */
export async function hakKullan({ uid, jeton }) {
  const db = firestore(jeton);
  const kisiAdi = `${belgeler}/Kullanim/${uid}`;
  const toplamAdi = `${belgeler}/GunlukToplam/okuma`;
  for (let deneme = 0; deneme < 8; deneme++) {
    const [kisi, toplam] = await Promise.all([db.oku(kisiAdi), db.oku(toplamAdi)]);
    const gun = bugun();
    const adet = sayi(kisi, "gun") === gun ? sayi(kisi, "adet") + 1 : 1;
    const iade = sayi(kisi, "gun") === gun ? sayi(kisi, "iade") : 0;
    const hepsi = sayi(toplam, "gun") === gun ? sayi(toplam, "adet") + 1 : 1;
    if (adet > KISI_SINIRI) throw new Hata(429, `Bugünkü ${KISI_SINIRI} fiş okuma hakkın doldu. Harcamayı elle ekleyebilirsin.`);
    if (hepsi > TOPLAM_SINIRI) throw new Hata(429, "Fiş okuma bugünlük doldu. Yarın yeniden açılır; harcamayı şimdi elle ekleyebilirsin.");
    const yaz = await db.yaz([
      { ad: kisiAdi, eski: kisi, alanlar: { gun, adet, iade } },
      { ad: toplamAdi, eski: toplam, alanlar: { gun, adet: hepsi } },
    ]);
    if (yaz.ok) return;
    if (!CAKISMA.includes(yaz.status)) break;
    await new Promise((c) => setTimeout(c, 50 + Math.random() * 200)); // yeniden oku
  }
  throw new Hata(429, "Okuma hakkı alınamadı. Biraz sonra yeniden dene.");
}

/** Fiş okunamadıysa hak geri verilir. Günde 20 iadeden sonra kural izin vermez; o zaman hak harcanmış sayılır. */
export async function hakIade({ uid, jeton }) {
  const db = firestore(jeton);
  const ad = `${belgeler}/Kullanim/${uid}`;
  for (let deneme = 0; deneme < 3; deneme++) {
    const eski = await db.oku(ad);
    const gun = bugun();
    if (!eski || sayi(eski, "gun") !== gun || sayi(eski, "iade") >= IADE_SINIRI || !sayi(eski, "adet")) return;
    const yaz = await db.yaz([{ ad, eski, alanlar: { gun, adet: sayi(eski, "adet") - 1, iade: sayi(eski, "iade") + 1 } }]);
    if (yaz.ok || !CAKISMA.includes(yaz.status)) return;
  }
}
