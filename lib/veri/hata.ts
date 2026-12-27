/**
 * Fiş neden okunamadı?
 * `baglanti`: sunucuya ulaşılamadı. `sinir`: okuma hakkı doldu. `sunucu`: sunucu yanıt veremedi. Bunlar kendiliğinden yeniden denenir.
 * `fis`: fişin kendisi okunamıyor, yeniden yollamanın yararı yok.
 */
export type HataTuru = "baglanti" | "sinir" | "sunucu" | "fis";

/** Kullanıcıya olduğu gibi gösterilecek okuma hatası. */
export class OkumaHatasi extends Error {
  tur: HataTuru;
  constructor(mesaj: string, tur: HataTuru = "fis") {
    super(mesaj);
    this.tur = tur;
  }
}
