// Eğik çekilen fişi düzeltir. Satırlar yatay değilse model, fiyatı bir üst ya da alt ürüne yazıyor.
import sharp from "sharp";

const EN = 700; // ölçüm için küçük kopya yeter
const EN_COK = 15;
/** Uygulama en çok 2000x2000 yollar. Dosyası küçük ama pikseli çok olan görsel açılırken belleği doldurmasın. */
const SINIR = { limitInputPixels: 24_000_000 };

/** Yazı satırlarının eğimi (derece). Satırlar hizalandığında koyu ve açık şeritler en belirgin olur. */
export async function egimBul(jpeg) {
  const { data, info } = await sharp(jpeg, SINIR).greyscale().resize({ width: EN, height: EN * 3, fit: "inside", withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const noktalar = [];
  for (let y = 1; y < h; y++) {
    for (let x = 0; x < w; x += 2) {
      const fark = Math.abs(data[y * w + x] - data[(y - 1) * w + x]);
      if (fark > 18) noktalar.push(x, y);
    }
  }
  if (noktalar.length < 1000) return 0;
  const puan = (aci) => {
    const e = Math.tan((aci * Math.PI) / 180);
    const seritler = new Float64Array(h + 2 * w);
    for (let i = 0; i < noktalar.length; i += 2) seritler[Math.round(noktalar[i + 1] - noktalar[i] * e) + w]++;
    return seritler.reduce((t, n) => t + n * n, 0);
  };
  let enIyi = 0;
  let enPuan = puan(0) * 1.05; // belirgin fark yoksa fotoğrafa dokunma
  for (const [adim, genis] of [[1, EN_COK], [0.25, 1]]) {
    const orta = enIyi;
    for (let a = orta - genis; a <= orta + genis; a += adim) {
      const p = puan(a);
      if (p > enPuan) [enIyi, enPuan] = [a, p];
    }
  }
  return enIyi;
}

/** base64 JPEG alır; satırları yatay olan base64 JPEG döner. Bir aksilikte fotoğrafı olduğu gibi bırakır. */
export async function duzelt(gorsel) {
  try {
    const jpeg = Buffer.from(gorsel, "base64");
    const aci = await egimBul(jpeg);
    if (Math.abs(aci) < 0.75) return gorsel;
    return (await sharp(jpeg, SINIR).rotate(-aci, { background: "#808080" }).jpeg({ quality: 80 }).toBuffer()).toString("base64");
  } catch (e) {
    console.error("duzelt", e.message);
    return gorsel;
  }
}
