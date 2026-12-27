import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";

import { kategoriAdi } from "../../lib/kategoriler";
import { paraGirdi, paraOku, paraYaz } from "../../lib/para";
import type { FisUrunu } from "../../lib/veri/kayit";
import { AltPencere } from "../ortak/AltPencere";
import { Dugme, Girdi, SecimKutusu, Yazi } from "../ortak/arayuz";
import { KategoriSecici } from "./KategoriSecici";
import { KategoriTasi } from "./Satirlar";

interface Ozellikler {
  /** Verilmezse yeni ürün eklenir. */
  urun?: { ad: string; fiyat: number | string; kategori?: string; okunamadi?: boolean };
  /** Yeni ürünün başlangıç kategorisi. */
  kategori?: string;
  kaydet: (urun: FisUrunu) => void;
  sil?: () => void;
  kapat: () => void;
}

/** Fişteki bir ürünü ekler, düzeltir ya da siler. Açıkken çizilir. */
export function UrunPenceresi({ urun, kategori, kaydet, sil, kapat }: Ozellikler) {
  const [ad, setAd] = useState(urun?.ad ?? "");
  const [fiyat, setFiyat] = useState(urun && !urun.okunamadi ? paraYaz(urun.fiyat) : "");
  const [secilen, setSecilen] = useState(kategoriAdi(urun?.kategori ?? kategori));
  const [kategoriAcik, setKategoriAcik] = useState(false);
  const tutar = paraOku(fiyat);
  return (
    <>
      <AltPencere acik baslik={urun ? "Ürünü düzelt" : "Ürün ekle"} kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Girdi etiket="Ürün" value={ad} onChangeText={setAd} autoFocus={!urun} maxLength={120} placeholder="Örn. Süt 1 L" />
          <Girdi etiket="Fiyat" value={fiyat} onChangeText={(t) => setFiyat((eski) => paraGirdi(t, eski))} autoFocus={urun?.okunamadi} keyboardType="decimal-pad" placeholder="0,00" birim="TL" />
          <SecimKutusu etiket="Kategori" bas={() => { Keyboard.dismiss(); setKategoriAcik(true); }}>
            <KategoriTasi kategori={secilen} boy={32} />
            <Yazi boy={16} kalin="orta">{secilen}</Yazi>
          </SecimKutusu>
          <View style={s.butonlar}>
            {sil && <Dugme metin="Sil" ikon="cop" tur="cizgili" boy="buyuk" bas={() => { sil(); kapat(); }} />}
            <Dugme
              metin={urun ? "Tamam" : "Ekle"}
              tur="vurgu"
              boy="buyuk"
              pasif={!ad.trim() || tutar === null}
              bas={() => { if (tutar !== null) kaydet({ ad: ad.trim(), fiyat: tutar, kategori: secilen }); kapat(); }}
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
});
