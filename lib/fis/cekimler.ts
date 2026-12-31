// Bekleyen fişlerin yaşam döngüsü: çekilir, sırası gelince okunur, kontrol edilip kaydedilir ya da silinir.
import AsyncStorage from "@react-native-async-storage/async-storage";

import { hatirla } from "../hesap/hatirla";
import { bekleyenDosyalar, bekleyenleriTemizle, fotografiAl, fotoSakla, fotoSil, fotoVar, pdfAl } from "./dosya";
import { fisKaydet, type YeniFis } from "../veri/fisler";
import { fisiOku } from "./fisOku";
import { OkumaHatasi } from "./hata";
import type { FisUrunu } from "../veri/kayit";
import { bastanOkunacak, dosyalardanKur, kuyrukDeposu, okumaBitti, oncekineDonen, type Cekim, type Foto, type Taslak } from "./kuyruk";
import { okuyucu } from "./okuyucu";
import { useStore } from "../veri/useStore";

const s = useStore.getState;
const depo = kuyrukDeposu(AsyncStorage, () => s().baglantiYaz("Telefona kaydedilemedi. Depolama alanı dolmuş olabilir."));
const degistir = (id: string, yeni: (c: Cekim) => Cekim) => s().kuyruguYaz((k) => k.map((c) => (c.id === id ? yeni(c) : c)));

const hatirlat = (fis: Taslak) => hatirla(fis, s().tumFisler, s().ayarlar.kararlar);

const okur = okuyucu({
  kuyruk: () => s().kuyruk,
  izin: () => s().fotoBilgisi,
  oku: fisiOku,
  bitti: (id, sonuc) => degistir(id, (c) => okumaBitti(c, "fis" in sonuc ? { fis: hatirlat(sonuc.fis) } : sonuc)),
  durum: (okuma) => s().okumaYaz(okuma),
});
/** Bekleyen fiş varsa hemen okumayı dener. */
export const simdiOku = okur.simdi;

/** Kapanmadan önce bekleyen fişleri geri getirir, sonra her değişikliği telefona yazar. Açılışta bir kez çağrılır. */
export async function kuyruguGetir() {
  const { kuyruk: kayitli, bozuk } = await depo.oku();
  // Kayıt bozuksa çekilen fişler kaybolmasın: listede olmayan fotoğraflar klasörden geri alınır.
  if (bozuk) try { kayitli.push(...dosyalardanKur(bekleyenDosyalar().filter((f) => !kayitli.some((c) => c.id === f.id)))); } catch { /* klasöre ulaşılamadı, dosyalara dokunulmaz */ }
  // Dosyası kaybolmuş ve okunmamış çekimin kurtarılacak bir şeyi yoktur.
  const kuyruk = kayitli.map((c) => (c.foto && !fotoVar(c.foto) ? { ...c, foto: null } : c)).filter((c) => c.foto || c.fis);
  s().kuyruguYaz(() => kuyruk);
  if (bozuk && kuyruk.length) depo.yaz(kuyruk);
  useStore.subscribe((yeni, eski) => {
    if (yeni.kuyruk === eski.kuyruk) return;
    depo.yaz(yeni.kuyruk);
    for (const { id } of eski.kuyruk) if (!yeni.kuyruk.some((c) => c.id === id)) okur.birak(id);
  });
  if (!bozuk) try { bekleyenleriTemizle(new Set(kuyruk.map((c) => c.id))); } catch { /* artık dosyalar sonraki açılışta silinir */ }
}

/** `gerekli`: dosya hazırlanana kadar kullanıcı vazgeçtiyse false döner ve fiş sıraya girmez. */
export async function cekimEkle(gelen: { uri: string; pdf?: string }, gerekli = () => true): Promise<string | null> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const foto: Foto = await (gelen.pdf ? pdfAl(id, gelen.uri, gelen.pdf) : fotografiAl(id, gelen.uri));
  if (!gerekli()) {
    fotoSil(foto);
    return null;
  }
  s().kuyruguYaz((k) => [...k, { id, an: Date.now(), foto }]);
  simdiOku();
  return id;
}

/** Birden çok dosyayı sıraya alır. Alınamayan ötekileri durdurmaz; `hata` kullanıcıya gösterilir. */
export async function cekimleriEkle(gelenler: { uri: string; pdf?: string }[], gerekli?: () => boolean): Promise<{ idler: string[]; hata: string }> {
  const idler: string[] = [];
  const hatalar: string[] = [];
  for (const gelen of gelenler) {
    try {
      const id = await cekimEkle(gelen, gerekli);
      if (id) idler.push(id);
    } catch (e) {
      hatalar.push(e instanceof OkumaHatasi ? e.message : gelen.pdf ? "PDF açılamadı." : "Fotoğraf açılamadı. Başka bir fotoğraf dene.");
    }
  }
  return { idler, hata: hatalar.length > 1 ? `${hatalar.length} dosya açılamadı.` : hatalar[0] ?? "" };
}

export function yenidenOku(id: string) {
  okur.birak(id);
  degistir(id, ({ hata: _hata, ...c }) => c);
  simdiOku();
}
/** Okunmuş fişi fotoğrafından bir kez daha okutur. */
export function bastanOku(id: string) {
  degistir(id, bastanOkunacak);
  simdiOku();
}
/** Baştan okutmaktan vazgeçer; eldeki okuma geri gelir. */
export function oncekineDon(id: string) {
  okur.birak(id);
  degistir(id, oncekineDonen);
}
export const taslagiYaz = (id: string, veri: Partial<Taslak>) => degistir(id, (c) => (c.fis ? { ...c, elle: true, fis: { ...c.fis, ...veri } } : c));

const cikar = (id: string) => s().kuyruguYaz((k) => k.filter((c) => c.id !== id));
export function cekimSil(id: string) {
  const foto = s().kuyruk.find((c) => c.id === id)?.foto;
  cikar(id);
  if (foto) fotoSil(foto);
}

/** Fişi deftere yazar ve kuyruktan çıkarır. Fotoğrafı, kullanıcı istediyse saklanır; yoksa silinir. */
export function cekimiKaydet(id: string | undefined, fis: YeniFis, urunler: FisUrunu[]) {
  const fisId = fisKaydet(fis, urunler);
  const foto = s().kuyruk.find((c) => c.id === id)?.foto;
  if (id) cikar(id);
  // Art arda çekilenler bu fişten önce okunmuş olabilir; buradaki düzeltmeler onlara da geçer.
  s().kuyruguYaz((k) => k.map((c) => (c.fis && !c.elle ? { ...c, fis: hatirlat(c.fis) } : c)));
  if (!foto) return;
  try {
    if (s().fotoSakla) return fotoSakla(foto, fisId);
  } catch { /* taşınamadıysa bekleyenler klasöründe kalmasın */ }
  fotoSil(foto);
}
