// Düzenli ödemeler: kira, fatura, abonelik. Günü gelen ödeme kendiliğinden yazılmaz; kullanıcı "Ödedim" deyince harcama olur.
import { kurusla } from "./para.ts";
import { AYLAR, tarihOku, tarihYaz } from "./tarih.ts";

export interface Odeme {
  ad: string;
  /** 0: her seferinde değişir, ödenirken sorulur. */
  tutar: number;
  kategori: string;
  siklik: "ay" | "yil";
  /** İlk ödeme günü, "GG.AA.YYYY". Sonrakiler buradan sayılır; 31'i olmayan ayda ayın son günüdür. */
  ilk: string;
  /** En son ödenen ya da geçilen ödeme günü. */
  son?: string;
}
export type Odemeler = Record<string, Odeme>;
export interface Siradaki { id: string; odeme: Odeme; gun: Date; /** Eksiyse gecikmiş. */ kalanGun: number }

const GUN = 86_400_000;
const gunSay = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / GUN);

function odemeGunu(ilk: Date, siklik: Odeme["siklik"], n: number): Date {
  const ay = ilk.getMonth() + n * (siklik === "yil" ? 12 : 1);
  return new Date(ilk.getFullYear(), ay, Math.min(ilk.getDate(), new Date(ilk.getFullYear(), ay + 1, 0).getDate()));
}

/** Ödenmemiş ilk gün. */
export function siradakiGun(o: Odeme): Date | null {
  const ilk = tarihOku(o.ilk);
  if (!ilk) return null;
  const son = tarihOku(o.son);
  if (!son || son < ilk) return ilk;
  const ay = (son.getFullYear() - ilk.getFullYear()) * 12 + son.getMonth() - ilk.getMonth();
  const n = Math.floor(ay / (o.siklik === "yil" ? 12 : 1));
  const gun = odemeGunu(ilk, o.siklik, n);
  return gun > son ? gun : odemeGunu(ilk, o.siklik, n + 1);
}

/** Bütün ödemeler, günü en yakın olan başta. */
export function odemeleriSirala(odemeler: Odemeler, bugun = new Date()): Siradaki[] {
  return Object.entries(odemeler).flatMap(([id, odeme]) => {
    const gun = siradakiGun(odeme);
    return gun ? [{ id, odeme, gun, kalanGun: gunSay(gun) - gunSay(bugun) }] : [];
  }).sort((a, b) => a.kalanGun - b.kalanGun || a.odeme.ad.localeCompare(b.odeme.ad, "tr"));
}

const HATIRLATMA = 3;
/** Günü geçmiş, bugün ya da üç gün içinde olanlar; ana sayfada hatırlatılır. */
export const yaklasanlar = (odemeler: Odemeler, bugun = new Date()) => odemeleriSirala(odemeler, bugun).filter((s) => s.kalanGun <= HATIRLATMA);

/** Bu ayın sonuna kadar ödenecekler. Tutarı değişenler toplama girmez, sayısı ayrıca döner. */
export function ayinKalani(odemeler: Odemeler, bugun = new Date()): { toplam: number; belirsiz: number } {
  const ayBasi = new Date(bugun.getFullYear(), bugun.getMonth() + 1, 1);
  let toplam = 0;
  let belirsiz = 0;
  for (const odeme of Object.values(odemeler)) {
    let o = odeme;
    for (let gun = siradakiGun(o); gun && gun < ayBasi; gun = siradakiGun(o)) {
      if (o.tutar) toplam += o.tutar;
      else belirsiz++;
      o = { ...o, son: tarihYaz(gun) };
    }
  }
  return { toplam: kurusla(toplam), belirsiz };
}

/** "Bugün", "Yarın", "3 gün sonra", "2 gün gecikti" ya da "15 Ocak". */
export function gunMetni({ gun, kalanGun }: Siradaki, bugun = new Date()): string {
  if (kalanGun === 0) return "Bugün";
  if (kalanGun === 1) return "Yarın";
  if (kalanGun < 0) return `${-kalanGun} gün gecikti`;
  if (kalanGun <= HATIRLATMA) return `${kalanGun} gün sonra`;
  return `${gun.getDate()} ${AYLAR[gun.getMonth()]}${gun.getFullYear() === bugun.getFullYear() ? "" : ` ${gun.getFullYear()}`}`;
}
