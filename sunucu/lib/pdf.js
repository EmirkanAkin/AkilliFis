// PDF'in kaç sayfa olduğunu Gemini'ye yollamadan sayar; yüzlerce sayfalık bir belge tek okumada günlük kotayı yemesin.
import { inflateSync } from "node:zlib";

const EN_BUYUK_ACIK = 20_000_000; // sıkıştırılmış küçük bir parça belleği doldurmasın
const SAYFA = /\/Type\s*\/Page(?![A-Za-z])/g;
const say = (metin) => metin.match(SAYFA)?.length ?? 0;

/** Sayfa bilgisi okunamıyorsa (örneğin şifreli PDF) 0 döner. */
export function sayfaSayisi(pdf) {
  const metin = pdf.toString("latin1");
  let toplam = say(metin);
  // Yeni PDF'lerde sayfa kayıtları sıkıştırılmış nesne paketlerinin içindedir.
  for (const { index, 0: bas } of metin.matchAll(/\/ObjStm[^]{0,300}?stream\r?\n/g)) {
    try {
      toplam += say(inflateSync(pdf.subarray(index + bas.length), { maxOutputLength: EN_BUYUK_ACIK }).toString("latin1"));
    } catch { /* bozuk ya da başka türlü sıkıştırılmış */ }
  }
  return toplam;
}
