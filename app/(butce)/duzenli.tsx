import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OdemeFormu } from "@/components/odeme/OdemeFormu";
import { OdemeOnayi } from "@/components/odeme/OdemeOnayi";
import { OdemeSatiri } from "@/components/odeme/OdemeSatiri";
import { BosDurum, Dugme, UstBar, Yazi } from "@/components/ortak/arayuz";
import { ayinKalani, odemeleriSirala, yaklasanlar } from "@/lib/hesap/odeme";
import { paraKisa } from "@/lib/hesap/para";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { odemeSil, odemeYaz } from "@/lib/veri/islemler";
import { useStore } from "@/lib/veri/useStore";

/** Kira, fatura, abonelik ve taksitler: sıradaki günleri ve tutarları. */
export default function DuzenliOdemeler() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const odemeler = useStore((d) => d.ayarlar.duzenli);
  const [form, setForm] = useState<string | null>(null); // "yeni" ya da ödemenin kimliği
  const [odenen, setOdenen] = useState<string | null>(null);
  const liste = odemeleriSirala(odemeler);
  const yakin = new Set(yaklasanlar(odemeler).map((x) => x.id));
  const { toplam, belirsiz } = ayinKalani(odemeler);
  const kalan = toplam ? `Bu ay ${paraKisa(toplam)} TL ödemen kaldı${belirsiz ? `, ${belirsiz} ödemenin tutarı belli değil` : ""}.`
    : belirsiz ? `Bu ay ${belirsiz} ödemen kaldı, tutarı belli değil.` : "Bu ay ödemen kalmadı.";
  const onay = liste.find((x) => x.id === odenen);
  return (
    <View style={s.ekran}>
      <UstBar baslik="Düzenli ödemeler" geri={() => router.back()} />
      {liste.length === 0 ? (
        <BosDurum baslik="Düzenli ödemen yok" metin="Kira, fatura, abonelik ve taksitlerini bir kez yaz. Günü gelince ana sayfada hatırlatırız, “Ödedim” deyince harcamalarına eklenir." />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.icerik}>
          <Yazi boy={16} renk={RENK.soluk}>{kalan}</Yazi>
          <View>
            {liste.map((x) => <OdemeSatiri key={x.id} siradaki={x} bas={() => setForm(x.id)} ode={yakin.has(x.id) ? () => setOdenen(x.id) : undefined} />)}
          </View>
        </ScrollView>
      )}
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Dugme metin="Ödeme ekle" ikon="arti" tur="vurgu" boy="buyuk" bas={() => setForm("yeni")} />
      </View>
      {form === "yeni" && <OdemeFormu kaydet={(o) => odemeYaz(null, o)} kapat={() => setForm(null)} />}
      {form && odemeler[form] && <OdemeFormu key={form} odeme={odemeler[form]} kaydet={(o) => odemeYaz(form, o)} sil={() => odemeSil(form)} kapat={() => setForm(null)} />}
      {onay && <OdemeOnayi siradaki={onay} kapat={() => setOdenen(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 12, paddingHorizontal: KENAR, paddingTop: 4, paddingBottom: 24 },
  alt: { paddingHorizontal: KENAR, paddingTop: 12 },
});
