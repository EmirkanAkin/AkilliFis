import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";

import { kategoriAdi } from "@/lib/hesap/kategoriler";
import { BIRIM_ADI, miktarAl, miktarOku, miktarYaz, paraGirdi, paraOku, paraYaz, type Birim, type Miktar } from "@/lib/hesap/para";
import type { FisUrunu } from "@/lib/veri/kayit";
import { AltPencere } from "@/components/ortak/AltPencere";
import { RENK } from "@/lib/arayuz/tema";
import { Dugme, Girdi, Secenekler, SecimKutusu, Yazi } from "@/components/ortak/arayuz";
import { KategoriSecici } from "./KategoriSecici";
import { KategoriTasi } from "./Satirlar";

const BIRIMLER = Object.entries(BIRIM_ADI) as [Birim, string][];
interface Ozellikler {
  /** Verilmezse yeni ürün eklenir. */
  urun?: Miktar & { ad: string; fiyat: number | string; kategori?: string; okunamadi?: boolean };
  /** Yeni ürünün başlangıç kategorisi. */
  kategori?: string;
  kaydet: (urun: FisUrunu) => void;
  sil?: () => void;
  /** Kayıtlı ürünün fiyat geçmişini açar. */
  gecmis?: { adet: number; ac: () => void };
  kapat: () => void;
}

/** Fişteki bir ürünü ekler, düzeltir ya da siler. Açıkken çizilir. */
export function UrunPenceresi({ urun, kategori, kaydet, sil, gecmis, kapat }: Ozellikler) {
  const [ad, setAd] = useState(urun?.ad ?? "");
  const [fiyat, setFiyat] = useState(urun && !urun.okunamadi ? paraYaz(urun.fiyat) : "");
  const [secilen, setSecilen] = useState(kategoriAdi(urun?.kategori ?? kategori));
  const [kategoriAcik, setKategoriAcik] = useState(false);
  const [miktar, setMiktar] = useState(urun?.miktar ? miktarYaz(urun.miktar) : "");
  const [birim, setBirim] = useState<Birim>(urun?.birim ?? "adet");
  const tutar = paraOku(fiyat);
  const miktarHatali = miktar !== "" && miktarOku(miktar) === null;
  // Miktara ve fiyata dokunulmadıysa fişte yazan birim fiyat kalır.
  const ayni = miktarOku(miktar) === (urun?.miktar ?? null) && birim === (urun?.birim ?? "adet") && tutar === paraOku(urun?.fiyat);
  const olcu = miktarAl({ miktar, birim, fiyat: tutar, birimFiyat: ayni ? urun?.birimFiyat : undefined });
  return (
    <>
      <AltPencere acik baslik={urun ? "Ürünü düzelt" : "Ürün ekle"} kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Girdi etiket="Ürün" value={ad} onChangeText={setAd} autoFocus={!urun} maxLength={120} placeholder="Örn. Süt 1 L" />
          <Girdi etiket="Fiyat" value={fiyat} onChangeText={(t) => setFiyat((eski) => paraGirdi(t, eski))} autoFocus={urun?.okunamadi} keyboardType="decimal-pad" placeholder="0,00" birim="TL" />
          <View style={s.olcu}>
            <Girdi etiket="Miktar" value={miktar} onChangeText={(t) => setMiktar(t.replace(/[^\d.,]/g, "").replace(".", ","))} hatali={miktarHatali} keyboardType="decimal-pad" maxLength={9} placeholder="1" kutu={s.esnek} />
            <Secenekler secenekler={BIRIMLER} secili={birim} sec={setBirim} dar />
          </View>
          {olcu.birimFiyat !== undefined && <Yazi boy={14} renk={RENK.soluk} style={s.birimFiyat}>1 {BIRIM_ADI[birim]} {paraYaz(olcu.birimFiyat)} TL</Yazi>}
          <SecimKutusu etiket="Kategori" bas={() => { Keyboard.dismiss(); setKategoriAcik(true); }}>
            <KategoriTasi kategori={secilen} boy={32} />
            <Yazi boy={16} kalin="orta">{secilen}</Yazi>
          </SecimKutusu>
          {gecmis && <Dugme metin={gecmis.adet > 1 ? `Fiyat geçmişi, ${gecmis.adet} alış` : "Fiyat geçmişi"} ikon="etiket" bas={() => { kapat(); gecmis.ac(); }} />}
          <View style={s.butonlar}>
            {sil && <Dugme metin="Sil" ikon="cop" tur="cizgili" boy="buyuk" bas={() => { sil(); kapat(); }} />}
            <Dugme
              metin={urun ? "Tamam" : "Ekle"}
              tur="vurgu"
              boy="buyuk"
              pasif={!ad.trim() || tutar === null || miktarHatali}
              bas={() => { if (tutar !== null) kaydet({ ad: ad.trim(), fiyat: tutar, kategori: secilen, ...olcu }); kapat(); }}
              style={s.esnek}
            />
          </View>
        </ScrollView>
      </AltPencere>
      <KategoriSecici acik={kategoriAcik} baslik="Ürünün kategorisi" secili={secilen} sec={setSecilen} kapat={() => setKategoriAcik(false)} />
    </>
  );
}

const s = StyleSheet.create({
  ic: { gap: 16, paddingBottom: 4 },
  butonlar: { flexDirection: "row", gap: 12 },
  esnek: { flex: 1 },
  olcu: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  birimFiyat: { marginTop: -8 },
});
