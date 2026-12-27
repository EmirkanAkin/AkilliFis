// Kuyruktaki fişleri sırayla okur. Bağlantı yoksa bekler, gelince kaldığı yerden sürer.
import { OkumaHatasi } from "./hata.ts";
import { siradaki, type Cekim, type Foto, type Taslak } from "./kuyruk.ts";

/** `okunan`: şu an okunan çekim. `not`: okuma neden bekliyor? */
export interface Okuma { okunan: string | null; not: string | null }
interface Ayar {
  kuyruk: () => Cekim[];
  /** Kullanıcı fotoğrafın nereye gittiğini öğrenmeden okuma başlamaz. */
  izin: () => boolean;
  oku: (foto: Foto, iptal: AbortSignal) => Promise<Taslak>;
  bitti: (id: string, sonuc: { fis: Taslak } | { hata: string }) => void;
  durum: (o: Okuma) => void;
  /** İlk yeniden deneme arası (ms). Her başarısızlıkta iki katına, en çok altı katına çıkar. */
  ara?: number;
}

const EN_COK_DENEME = 4;
const SINIR_ARASI = 60; // okuma hakkı dolduysa daha seyrek bakılır

export function okuyucu({ kuyruk, izin, oku, bitti, durum, ara = 10_000 }: Ayar) {
  let suren: { id: string; denetim: AbortController } | null = null;
  let sayac: ReturnType<typeof setTimeout> | undefined;
  let kat = 1;
  const denemeler = new Map<string, number>();

  const dongu = async () => {
    if (suren) return;
    clearTimeout(sayac);
    let not: string | null = null;
    for (let c = siradaki(kuyruk()); c?.foto && izin(); c = siradaki(kuyruk())) {
      const { id, foto } = c;
      const denetim = new AbortController();
      suren = { id, denetim };
      durum({ okunan: id, not: null });
      try {
        const fis = await oku(foto, denetim.signal);
        kat = 1;
        if (!denetim.signal.aborted) bitti(id, { fis });
      } catch (e) {
        if (denetim.signal.aborted) continue;
        const { tur, message } = e instanceof OkumaHatasi ? e : new OkumaHatasi(`${foto.pdf ? "PDF" : "Fotoğraf"} açılamadı. Fişi yeniden çek ya da elle ekle.`);
        const deneme = (denemeler.get(id) ?? 0) + (tur === "sunucu" ? 1 : 0);
        denemeler.set(id, deneme);
        if (tur === "fis" || deneme >= EN_COK_DENEME) {
          denemeler.delete(id);
          bitti(id, { hata: message });
          continue;
        }
        not = message;
        sayac = setTimeout(dongu, ara * (tur === "sinir" ? SINIR_ARASI : kat));
        kat = Math.min(kat * 2, 6);
        break;
      } finally {
        suren = null;
      }
    }
    durum({ okunan: null, not });
  };

  return {
    /** Yeni fiş geldi, uygulama öne geldi ya da kullanıcı istedi: beklemeden dener. */
    simdi() {
      kat = 1;
      dongu();
    },
    /** Fiş silindi ya da elle girildi; süren okuması bırakılır. */
    birak(id: string) {
      denemeler.delete(id);
      if (suren?.id === id) suren.denetim.abort();
    },
  };
}
