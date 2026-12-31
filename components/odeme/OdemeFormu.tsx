import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";

import { kalanTaksit, siradakiGun, siradakiSira, type Odeme } from "@/lib/hesap/odeme";
import { paraGirdi, paraKisa, paraOku } from "@/lib/hesap/para";
import { gunAyYil, tarihYaz } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { KategoriSecici } from "@/components/fis/KategoriSecici";
import { KategoriTasi } from "@/components/fis/Satirlar";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Dugme, Girdi, Secenekler, SecimKutusu, Yazi } from "@/components/ortak/arayuz";
import { TakvimModal } from "@/components/ortak/TakvimModal";

const TURLER = [["ay", "Her ay"], ["yil", "Her yıl"], ["taksit", "Taksit"]] as const;
interface Ozellikler { odeme?: Odeme; kaydet: (o: Odeme) => void; sil?: () => void; kapat: () => void }

/** Düzenli ödeme ekler ya da düzeltir. Açıkken çizilir. */
export function OdemeFormu({ odeme, kaydet, sil, kapat }: Ozellikler) {
  const [ilkGun] = useState(() => { const g = odeme && siradakiGun(odeme); return g ? tarihYaz(g) : ""; });
  const [ad, setAd] = useState(odeme?.ad ?? "");
  const [tutar, setTutar] = useState(odeme?.tutar ? paraKisa(odeme.tutar) : "");
  const [tur, setTur] = useState<Odeme["siklik"] | "taksit">(odeme?.kez ? "taksit" : odeme?.siklik ?? "ay");
  const [kalan, setKalan] = useState(odeme?.kez ? String(kalanTaksit(odeme)) : "");
  const [secilen, setSecilen] = useState(odeme?.kategori);
  const taksit = tur === "taksit";
  const kategori = secilen ?? (taksit ? "Alışveriş" : "Kira/Ev");
  const [gun, setGun] = useState(ilkGun);
  const eksik = !ad.trim() || !gun || (taksit && (!Number(kalan) || !paraOku(tutar)));
  const [secim, setSecim] = useState<"gun" | "kategori" | null>(null);
  const ac = (hangi: "gun" | "kategori") => { Keyboard.dismiss(); setSecim(hangi); };
  const bitir = () => {
    // Gün ve sıklık değişmediyse sayım eskisi gibi sürer; ayın 31'i 30'a dönmez.
    const siklik = taksit ? "ay" : tur;
    const ayni = odeme && gun === ilkGun && siklik === odeme.siklik;
    const odenen = ayni ? siradakiSira(odeme) ?? 0 : 0;
    kaydet({ ad: ad.trim(), tutar: paraOku(tutar) ?? 0, kategori, siklik, ilk: ayni ? odeme.ilk : gun, ...(ayni && odeme.son ? { son: odeme.son } : {}), ...(taksit ? { kez: odenen + Number(kalan) } : {}) });
    kapat();
  };
  return (
    <>
      <AltPencere acik baslik={odeme ? "Ödemeyi düzelt" : "Düzenli ödeme ekle"} kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Girdi etiket="Adı" value={ad} onChangeText={setAd} autoFocus={!odeme} autoCapitalize="words" maxLength={60} placeholder="Örn. Kira" />
          <Secenekler secenekler={TURLER} secili={tur} sec={setTur} />
          <View style={s.tutar}>
            <Girdi etiket={taksit ? "Bir taksit" : "Tutar"} value={tutar} onChangeText={(t) => setTutar((eski) => paraGirdi(t, eski))} keyboardType="decimal-pad" maxLength={14} placeholder={taksit ? "0,00" : "Değişiyorsa boş bırak"} birim="TL" />
            {tutar === "" && !taksit && <Yazi boy={13} renk={RENK.soluk}>Elektrik gibi tutarı değişen ödemede boş bırak; öderken sorarız.</Yazi>}
          </View>
          {taksit && (
            <View style={s.tutar}>
              <Girdi etiket="Kaç taksit kaldı?" value={kalan} onChangeText={(t) => setKalan(t.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={2} placeholder="Örn. 6" />
              <Yazi boy={13} renk={RENK.soluk}>Alışverişin fişini eklediysen taksitlerini yazma; iki kez sayılır.</Yazi>
            </View>
          )}
          <SecimKutusu etiket="Sıradaki ödeme günü" bas={() => ac("gun")}>
            <Yazi boy={16} kalin="orta" renk={gun ? RENK.yazi : RENK.soluk}>{gun ? gunAyYil(gun) : "Gün seç"}</Yazi>
          </SecimKutusu>
          <SecimKutusu etiket="Kategori" bas={() => ac("kategori")}>
            <KategoriTasi kategori={kategori} boy={32} />
            <Yazi boy={16} kalin="orta">{kategori}</Yazi>
          </SecimKutusu>
          <View style={s.butonlar}>
            {sil && <Dugme metin="Sil" ikon="cop" tur="kalkik" boy="buyuk" bas={() => { sil(); kapat(); }} />}
            <Dugme metin="Kaydet" tur="vurgu" boy="buyuk" pasif={eksik} bas={bitir} style={s.esnek} />
          </View>
        </ScrollView>
      </AltPencere>
      <TakvimModal acik={secim === "gun"} tarih={gun} sec={setGun} kapat={() => setSecim(null)} ileri />
      <KategoriSecici acik={secim === "kategori"} baslik="Ödemenin kategorisi" secili={kategori} sec={setSecilen} kapat={() => setSecim(null)} />
    </>
  );
}

const s = StyleSheet.create({
  ic: { gap: 16, paddingBottom: 4 },
  tutar: { gap: 6 },
  butonlar: { flexDirection: "row", gap: 12 },
  esnek: { flex: 1 },
});
