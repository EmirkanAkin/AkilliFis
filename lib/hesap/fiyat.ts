// Fiyat hafızası: fişlerdeki satırları ürünlere toplar, fiyatın nasıl değiştiğini hesaplar. Saf işlevler.
import { magazaAnahtari } from "./istatistik.ts";
import { kategoriAdi } from "./kategoriler.ts";
import { kurusla, paraOku, paraYaz, type Birim } from "./para.ts";
import { tarihOku } from "./tarih.ts";
import { benzer, urunAdi } from "./urunAdi.ts";
import type { Fis } from "../veri/kayit.ts";

/** Bir ürünün bir fişteki alışı. Aynı fişte iki satırda geçiyorsa birleşir. */
export interface Alis { fis: string; magaza: string; tarih: string; ad: string; birim: Birim; miktar: number; tutar: number; /** Ödediğin: indirim düşülmüş. */ birimFiyat: number }
export interface Urun {
  id: string;
  /** Son alıştaki ad. */
  ad: string;
  kategori: string;
  /** Yeniden eskiye. */
  alislar: Alis[];
  /** Fişlerde hangi adlarla geçti? */
  adlar: { anahtar: string; ad: string }[];
}
/**
 * Kullanıcının "aynı ürün mü?" cevapları. `a: b` → a adı b ürünüdür; `a~b: "farkli"` → ikisi ayrıdır, bir daha sorulmaz.
 */
export type Kararlar = Record<string, string>;
export type Degisen = Record<string, string | null>;
const FARKLI = "farkli";
const cift = (a: string, b: string) => [a, b].sort().join("~");
const ciftMi = (anahtar: string) => anahtar.includes("~");

/** Adın bağlı olduğu ürün. İki telefonda birbirine bağlanmış adlarda da hep aynı sonucu verir. */
export function kok(kararlar: Kararlar, anahtar: string): string {
  const yol = [anahtar];
  for (let k = kararlar[anahtar]; k; k = kararlar[k]) {
    const i = yol.indexOf(k);
    if (i >= 0) return yol.slice(i).sort()[0];
    yol.push(k);
  }
  return yol[yol.length - 1];
}

const YOK = new Set(["Fatura"]); // tutarı kullanıma göre değişir, zam sayılmaz

export function urunleriTopla(fisler: Fis[], kararlar: Kararlar): Map<string, Urun> {
  const urunler = new Map<string, Urun>();
  // Fişler yeniden eskiye sıralı durur; ilk görülen ad en yenisidir.
  for (const f of fisler) {
    for (const u of f.urunler) {
      const kimlik = urunAdi(u.ad);
      const tutar = paraOku(u.fiyat) ?? 0;
      const kategori = kategoriAdi(u.kategori);
      if (!kimlik || tutar <= 0 || YOK.has(kategori)) continue;
      const id = kok(kararlar, kimlik.anahtar);
      let urun = urunler.get(id);
      if (!urun) urunler.set(id, (urun = { id, ad: u.ad, kategori, alislar: [], adlar: [] }));
      if (!urun.adlar.some((a) => a.anahtar === kimlik.anahtar)) urun.adlar.push({ anahtar: kimlik.anahtar, ad: u.ad });
      const [miktar, birim] = [u.miktar ?? 1, u.birim ?? "adet"];
      const ayni = urun.alislar.find((a) => a.fis === f.id && a.birim === birim);
      if (ayni) {
        ayni.miktar = Math.round((ayni.miktar + miktar) * 1000) / 1000;
        ayni.tutar = kurusla(ayni.tutar + tutar);
        ayni.birimFiyat = kurusla(ayni.tutar / ayni.miktar);
      } else {
        urun.alislar.push({ fis: f.id, magaza: f.magaza_adi, tarih: f.tarih, ad: u.ad, birim, miktar, tutar, birimFiyat: kurusla(tutar / miktar) });
      }
    }
  }
  return urunler;
}

interface Degisim { onceki: Alis; fark: number; /** Eksiyse ucuzlamış. */ yuzde: number }
/** `sira` numaralı alışın, aynı birimle bir önceki alışına göre farkı. İlk alışta null. */
export function degisim(urun: Urun, sira = 0): Degisim | null {
  const alis = urun.alislar[sira];
  const onceki = urun.alislar.slice(sira + 1).find((a) => a.birim === alis.birim);
  if (!onceki || !tarihOku(alis.tarih) || !tarihOku(onceki.tarih) || !onceki.birimFiyat) return null;
  const fark = kurusla(alis.birimFiyat - onceki.birimFiyat);
  return { onceki, fark, yuzde: (fark / onceki.birimFiyat) * 100 };
}
/** "+%15", "-%4" ya da küçük farkta "+%0,4". */
export const yuzdeYaz = (y: number) => `${y < 0 ? "-" : "+"}%${paraYaz(Math.abs(y), Math.round(Math.abs(y) * 10) < 10 ? 1 : 0)}`;

const ZAM_AYI = 3;
/** Bundan küçük artış zam sayılmaz. */
export const ZAM_ORANI = 5;
const MAGAZA_AYI = 2;
export interface Zam extends Degisim { urun: Urun }
/** Son üç ayda alınıp AYNI MAĞAZADAKİ bir önceki alışından belirgin pahalıya gelenler; en çok artan başta. */
export function zamGelenler(urunler: Iterable<Urun>, bugun = new Date()): Zam[] {
  const sinir = new Date(bugun.getFullYear(), bugun.getMonth() - ZAM_AYI, bugun.getDate());
  return [...urunler].flatMap((urun) => {
    const [son] = urun.alislar;
    const tarih = tarihOku(son.tarih);
    if (!tarih || tarih < sinir) return [];
    const magaza = magazaAnahtari(son.magaza);
    const onceki = urun.alislar.find((a, i) => i > 0 && a.birim === son.birim && magazaAnahtari(a.magaza) === magaza);
    const d = onceki && degisim({ ...urun, alislar: [son, onceki] });
    return d && d.yuzde >= ZAM_ORANI ? [{ urun, ...d }] : [];
  }).sort((a, b) => b.yuzde - a.yuzde);
}

/** Son alışından belirgin ucuza satan başka mağaza: son iki ayda oradan alınan son fiyat. `onceki` ucuz olandır. */
export function magazaFarklari(urunler: Iterable<Urun>, bugun = new Date()): Zam[] {
  const sinir = new Date(bugun.getFullYear(), bugun.getMonth() - MAGAZA_AYI, bugun.getDate());
  return [...urunler].flatMap((urun) => {
    const [son] = urun.alislar;
    const yeni = (a: Alis) => (tarihOku(a.tarih)?.getTime() ?? 0) >= sinir.getTime();
    if (!yeni(son)) return [];
    // Alışlar yeniden eskiye sıralı: her mağazanın ilk görüleni son fiyatıdır, sınırdan eskisine bakılmaz.
    const gorulen = new Set([magazaAnahtari(son.magaza)]);
    let ucuz: Alis | undefined;
    for (const a of urun.alislar) {
      if (a.birim !== son.birim || gorulen.has(magazaAnahtari(a.magaza))) continue;
      if (!yeni(a)) break;
      gorulen.add(magazaAnahtari(a.magaza));
      if (a.birimFiyat > 0 && (!ucuz || a.birimFiyat < ucuz.birimFiyat)) ucuz = a;
    }
    if (!ucuz) return [];
    const fark = kurusla(son.birimFiyat - ucuz.birimFiyat);
    const yuzde = (fark / ucuz.birimFiyat) * 100;
    return yuzde >= ZAM_ORANI ? [{ urun, onceki: ucuz, fark, yuzde }] : [];
  }).sort((a, b) => b.fark - a.fark);
}

/** Son alışla aynı birimdeki en ucuz alış; eşitse en yenisi. */
export const enUcuz = (urun: Urun): Alis => urun.alislar.filter((a) => a.birim === urun.alislar[0].birim).reduce((e, a) => (a.birimFiyat < e.birimFiyat ? a : e));

/** Paketli ürünün kilosu ya da litresi kaça geliyor? Adında ölçü yazmıyorsa ya da ölçü zaten 1 kg/lt ise null. */
export function olcuFiyati(a: Alis): { fiyat: number; birim: "kg" | "lt" } | null {
  const icerik = a.birim === "adet" ? urunAdi(a.ad)?.icerik : undefined;
  return icerik && icerik.miktar !== 1 ? { fiyat: kurusla(a.birimFiyat / icerik.miktar), birim: icerik.birim } : null;
}

const EN_COK_SORU = 20;
const EN_COK_KAT = 2; // biri öbürünün iki katından pahalıysa aynı ürün değildir
/** Aynı ürün olabilecek, daha sorulmamış çiftler; son alınanlar başta. */
export function sorular(urunler: Map<string, Urun>, kararlar: Kararlar): [Urun, Urun][] {
  const uyeler = new Map<string, string[]>();
  for (const k of Object.keys(kararlar)) if (!ciftMi(k)) uyeler.set(kok(kararlar, k), [...(uyeler.get(kok(kararlar, k)) ?? []), k]);
  const adlari = (u: Urun) => [u.id, ...(uyeler.get(u.id) ?? [])];
  const cevaplandi = (a: Urun, b: Urun) => adlari(a).some((x) => adlari(b).some((y) => kararlar[cift(x, y)] === FARKLI));
  const olabilir = (a: Urun, b: Urun) => {
    const [x, y] = [a.alislar[0], b.alislar[0]];
    if (x.birim !== y.birim || Math.max(x.birimFiyat, y.birimFiyat) > EN_COK_KAT * Math.min(x.birimFiyat, y.birimFiyat)) return false;
    if (!a.adlar.some((p) => b.adlar.some((q) => benzer(urunAdi(p.ad)!, urunAdi(q.ad)!)))) return false;
    // Aynı fişte ayrı ayrı yazılmışsa ayrı üründür.
    const fisleri = new Set(a.alislar.map((p) => p.fis));
    return !b.alislar.some((q) => fisleri.has(q.fis)) && !cevaplandi(a, b);
  };
  // Herkes herkesle değil, yalnız bir sözcüğü aynı başlayanlarla karşılaştırılır.
  const dizin = new Map<string, Urun[]>();
  const sonuc: [Urun, Urun][] = [];
  for (const u of urunler.values()) {
    const baslar = new Set(u.adlar.flatMap((a) => urunAdi(a.ad)!.sozcukler).filter((s) => s.length > 2).map((s) => s.slice(0, 4)));
    const bakilan = new Set<Urun>();
    for (const bas of baslar) {
      const digerleri = dizin.get(bas) ?? [];
      for (const d of digerleri) {
        if (bakilan.has(d)) continue;
        bakilan.add(d);
        if (olabilir(d, u) && sonuc.push([d, u]) === EN_COK_SORU) return sonuc;
      }
      if (digerleri.push(u) === 1) dizin.set(bas, digerleri);
    }
  }
  return sonuc;
}

/** "Aynı ürün": b'nin bütün adları a'ya bağlanır. */
export function birlestir(kararlar: Kararlar, a: Urun, b: Urun): Degisen {
  const adlar = Object.keys(kararlar).filter((k) => !ciftMi(k) && kok(kararlar, k) === b.id);
  return { ...(kararlar[a.id] ? { [a.id]: null } : {}), ...Object.fromEntries([...adlar, b.id].map((k) => [k, a.id])) };
}
export const farkliDe = (a: Urun, b: Urun): Degisen => ({ [cift(a.id, b.id)]: FARKLI });

/** Yanlış birleşen adı kendi başına ürün yapar; yeniden sorulmaz. */
export function ayir(kararlar: Kararlar, urunId: string, anahtar: string): Degisen {
  const digerleri = Object.keys(kararlar).filter((k) => !ciftMi(k) && k !== anahtar && kok(kararlar, k) === urunId);
  if (anahtar !== urunId) {
    // Başkaları bu ada bağlıysa ürünün kendisine bağlanır.
    return { [anahtar]: null, ...Object.fromEntries(digerleri.filter((k) => k !== urunId).map((k) => [k, urunId])), [cift(anahtar, urunId)]: FARKLI };
  }
  const [yeniKok, ...kalan] = digerleri;
  return yeniKok ? { ...(kararlar[urunId] ? { [urunId]: null } : {}), [yeniKok]: null, ...Object.fromEntries(kalan.map((k) => [k, yeniKok])), [cift(anahtar, yeniKok)]: FARKLI } : {};
}

/** Ekranların ortak hesabı; fişler ve cevaplar değişmedikçe yeniden yapılmaz. */
interface FiyatDefteri { urunler: Map<string, Urun>; zamlar: Zam[]; farklar: Zam[]; sorular: [Urun, Urun][] }
let son: { fisler: Fis[]; kararlar: Kararlar; gun: string; defter: FiyatDefteri } | undefined;
export function fiyatDefteri(fisler: Fis[], kararlar: Kararlar, bugun = new Date()): FiyatDefteri {
  const gun = bugun.toDateString();
  if (son?.fisler !== fisler || son.kararlar !== kararlar || son.gun !== gun) {
    const urunler = urunleriTopla(fisler, kararlar);
    son = { fisler, kararlar, gun, defter: { urunler, zamlar: zamGelenler(urunler.values(), bugun), farklar: magazaFarklari(urunler.values(), bugun), sorular: sorular(urunler, kararlar) } };
  }
  return son.defter;
}
