import { useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { siradakiGun, type Odeme } from "../../lib/odeme";
import { paraGirdi, paraKisa, paraOku } from "../../lib/para";
import { gunAyYil, tarihYaz } from "../../lib/tarih";
import { RENK } from "../../lib/tema";
import { KategoriSecici } from "../fis/KategoriSecici";
import { KategoriTasi } from "../fis/Satirlar";
import { AltPencere } from "../ortak/AltPencere";
import { Dugme, Girdi, SecimKutusu, Yazi, titret } from "../ortak/arayuz";
import { TakvimModal } from "../ortak/TakvimModal";

const SIKLIK = [["ay", "Her ay"], ["yil", "Her yıl"]] as const;
interface Ozellikler { odeme?: Odeme; kaydet: (o: Odeme) => void; sil?: () => void; kapat: () => void }

/** Düzenli ödeme ekler ya da düzeltir. Açıkken çizilir. */
export function OdemeFormu({ odeme, kaydet, sil, kapat }: Ozellikler) {
  const [ilkGun] = useState(() => { const g = odeme && siradakiGun(odeme); return g ? tarihYaz(g) : ""; });
  const [ad, setAd] = useState(odeme?.ad ?? "");
  const [tutar, setTutar] = useState(odeme?.tutar ? paraKisa(odeme.tutar) : "");
  const [siklik, setSiklik] = useState<Odeme["siklik"]>(odeme?.siklik ?? "ay");
  const [kategori, setKategori] = useState(odeme?.kategori ?? "Kira/Ev");
  const [gun, setGun] = useState(ilkGun);
  const [secim, setSecim] = useState<"gun" | "kategori" | null>(null);
  const ac = (hangi: "gun" | "kategori") => { Keyboard.dismiss(); setSecim(hangi); };
  const bitir = () => {
    // Gün ve sıklık değişmediyse sayım eskisi gibi sürer; ayın 31'i 30'a dönmez.
    const ayni = odeme && gun === ilkGun && siklik === odeme.siklik;
    kaydet({ ad: ad.trim(), tutar: paraOku(tutar) ?? 0, kategori, siklik, ilk: ayni ? odeme.ilk : gun, ...(ayni && odeme.son ? { son: odeme.son } : {}) });
    kapat();
  };
  return (
    <>
      <AltPencere acik baslik={odeme ? "Ödemeyi düzelt" : "Düzenli ödeme ekle"} kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Girdi etiket="Adı" value={ad} onChangeText={setAd} autoFocus={!odeme} autoCapitalize="words" maxLength={60} placeholder="Örn. Kira" />
          <View style={s.tutar}>
            <Girdi etiket="Tutar" value={tutar} onChangeText={(t) => setTutar((eski) => paraGirdi(t, eski))} keyboardType="decimal-pad" maxLength={14} placeholder="Değişiyorsa boş bırak" birim="TL" />
            {tutar === "" && <Yazi boy={13} renk={RENK.soluk}>Elektrik gibi tutarı değişen ödemede boş bırak; öderken sorarız.</Yazi>}
          </View>
          <View style={s.siklik}>
            {SIKLIK.map(([id, metin]) => (
              <Pressable key={id} accessibilityRole="radio" aria-checked={id === siklik} onPress={() => { titret(); setSiklik(id); }} style={[s.secenek, id === siklik && s.secili]}>
                <Yazi kalin="kalin" renk={id === siklik ? RENK.vurguUstu : RENK.soluk}>{metin}</Yazi>
              </Pressable>
            ))}
          </View>
          <SecimKutusu etiket="Sıradaki ödeme günü" bas={() => ac("gun")}>
            <Yazi boy={16} kalin="orta" renk={gun ? RENK.yazi : RENK.soluk}>{gun ? gunAyYil(gun) : "Gün seç"}</Yazi>
          </SecimKutusu>
          <SecimKutusu etiket="Kategori" bas={() => ac("kategori")}>
            <KategoriTasi kategori={kategori} boy={32} />
            <Yazi boy={16} kalin="orta">{kategori}</Yazi>
          </SecimKutusu>
          <View style={s.butonlar}>
            {sil && <Dugme metin="Sil" ikon="cop" tur="kalkik" boy="buyuk" bas={() => { sil(); kapat(); }} />}
            <Dugme metin="Kaydet" tur="vurgu" boy="buyuk" pasif={!ad.trim() || !gun} bas={bitir} style={s.esnek} />
          </View>
        </ScrollView>
      </AltPencere>
      <TakvimModal acik={secim === "gun"} tarih={gun} sec={setGun} kapat={() => setSecim(null)} ileri />
      <KategoriSecici acik={secim === "kategori"} baslik="Ödemenin kategorisi" secili={kategori} sec={setKategori} kapat={() => setSecim(null)} />
    </>
  );
}

const s = StyleSheet.create({
  ic: { gap: 16, paddingBottom: 4 },
  tutar: { gap: 6 },
  siklik: { flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: RENK.panel },
  secenek: { flex: 1, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  secili: { backgroundColor: RENK.yazi },
  butonlar: { flexDirection: "row", gap: 12 },
  esnek: { flex: 1 },
});
