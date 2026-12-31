import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, View } from "react-native";

import type { Siradaki } from "@/lib/hesap/odeme";
import { paraGirdi, paraOku, paraYaz } from "@/lib/hesap/para";
import { gunAyYil, tarihYaz } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { odemeyiGec, odendi } from "@/lib/veri/islemler";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Dugme, Girdi, SecimKutusu, Yazi } from "@/components/ortak/arayuz";
import { TakvimModal } from "@/components/ortak/TakvimModal";

/** Erken ödenen bugünün, geç işaretlenen kendi gününün harcamasıdır. */
export const odemeTarihi = ({ gun, kalanGun }: Siradaki) => tarihYaz(kalanGun > 0 ? new Date() : gun);

/** Ödemenin tutarını ve gününü sorar, harcamalara ekler. Açıkken çizilir. */
export function OdemeOnayi({ siradaki, kapat }: { siradaki: Siradaki; kapat: () => void }) {
  const { id, odeme, gun } = siradaki;
  const [tutar, setTutar] = useState(odeme.tutar ? paraYaz(odeme.tutar) : "");
  const [tarih, setTarih] = useState(() => odemeTarihi(siradaki));
  const [takvim, setTakvim] = useState(false);
  const n = paraOku(tutar) ?? 0;
  const ekle = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    odendi(id, gun, n, tarih);
    kapat();
  };
  return (
    <>
      <AltPencere acik baslik={odeme.ad} kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Yazi renk={RENK.soluk}>{gunAyYil(tarihYaz(gun))} ödemesi</Yazi>
          <View style={s.tutar}>
            <Girdi etiket="Ödediğin tutar" value={tutar} onChangeText={(t) => setTutar((eski) => paraGirdi(t, eski))} autoFocus={!odeme.tutar} keyboardType="decimal-pad" maxLength={14} placeholder="0,00" birim="TL" />
            {odeme.tutar > 0 && n > 0 && n !== odeme.tutar && <Yazi boy={13} renk={RENK.soluk}>Yeni tutar sonraki ödemelerde de kullanılır.</Yazi>}
          </View>
          <SecimKutusu etiket="Ödediğin gün" bas={() => { Keyboard.dismiss(); setTakvim(true); }}>
            <Yazi boy={16} kalin="orta">{gunAyYil(tarih)}</Yazi>
          </SecimKutusu>
          <Dugme metin="Harcamalara ekle" tur="vurgu" boy="buyuk" pasif={n <= 0} bas={ekle} />
          <Dugme metin="Bu seferkini geç" tur="kalkik" bas={() => { odemeyiGec(id, gun); kapat(); }} />
          <Yazi boy={13} renk={RENK.soluk} style={s.not}>Fişini zaten eklediysen geç; iki kez yazılmasın.</Yazi>
        </ScrollView>
      </AltPencere>
      <TakvimModal acik={takvim} tarih={tarih} sec={setTarih} kapat={() => setTakvim(false)} />
    </>
  );
}

const s = StyleSheet.create({
  ic: { gap: 14, paddingBottom: 4 },
  tutar: { gap: 6 },
  not: { textAlign: "center" },
});
