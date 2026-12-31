import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Kagit, Kesik } from "@/components/fis/Kagit";
import { KategoriTasi } from "@/components/fis/Satirlar";
import { FiyatCizimi } from "@/components/fiyat/FiyatCizimi";
import { UrunSecici } from "@/components/fiyat/UrunSecici";
import { BosDurum, Dugme, Tutar, UstBar, Yazi, titret } from "@/components/ortak/arayuz";
import { degisim, enUcuz, fiyatDefteri, kok, olcuFiyati, yuzdeYaz } from "@/lib/hesap/fiyat";
import { BIRIM_ADI, miktarYaz, paraYaz } from "@/lib/hesap/para";
import { gunAyYil } from "@/lib/hesap/tarih";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { adiAyir, ayniUrun } from "@/lib/veri/islemler";
import { useStore } from "@/lib/veri/useStore";

const BIRIMI = { adet: "Tanesi", kg: "Kilosu", lt: "Litresi" };

/** Bir ürün: hangi markette, ne zaman, kaça alındı. */
export default function UrunSayfasi() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tumFisler = useStore((d) => d.tumFisler);
  const kararlar = useStore((d) => d.ayarlar.kararlar);
  const [secim, setSecim] = useState(false);
  const { urunler } = useMemo(() => fiyatDefteri(tumFisler, kararlar), [tumFisler, kararlar]);
  // Sayfa açıkken başka ürüne bağlandıysa o ürün görünür.
  const urun = urunler.get(id) ?? urunler.get(kok(kararlar, id));

  if (!urun) {
    return (
      <View style={s.ekran}>
        <UstBar baslik="Ürün" geri={() => router.back()} />
        <BosDurum baslik="Bu ürün artık yok" metin="Fişi silinmiş ya da adı değiştirilmiş olabilir." />
      </View>
    );
  }

  const [son] = urun.alislar;
  const fark = degisim(urun);
  const ucuz = enUcuz(urun);
  const olcu = olcuFiyati(son);
  return (
    <View style={s.ekran}>
      <UstBar baslik="Ürün" geri={() => router.back()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingBottom: bottom + 32 }]}>
        <Kagit>
          <View style={s.ad}>
            <KategoriTasi kategori={urun.kategori} boy={40} kagitta />
            <Yazi boy={22} kalin="baslik" renk={RENK.murekkep} accessibilityRole="header" style={s.esnek}>{urun.ad}</Yazi>
          </View>
          <Kesik style={s.kesik} />
          <Yazi kalin="orta" renk={RENK.murekkepSoluk}>{BIRIMI[son.birim]}, {gunAyYil(son.tarih)}, {son.magaza}</Yazi>
          <Tutar deger={son.birimFiyat} boy={42} kalin="baslik" renk={RENK.murekkep} style={s.buyuk} />
          {fark && (
            <Yazi kalin="kalin" renk={fark.fark > 0 ? RENK.kagitHata : fark.fark < 0 ? RENK.kagitDolu : RENK.murekkepSoluk}>
              {fark.fark === 0 ? "Önceki alışınla aynı fiyat" : `Önceki alışından ${paraYaz(Math.abs(fark.fark))} TL ${fark.fark > 0 ? "pahalı" : "ucuz"} (${yuzdeYaz(fark.yuzde)})`}
            </Yazi>
          )}
          {olcu && <Yazi boy={14} renk={RENK.murekkepSoluk}>{`${BIRIMI[olcu.birim]} ${paraYaz(olcu.fiyat)} TL'ye geliyor`}</Yazi>}
          {urun.alislar.length > 1 && ucuz.birimFiyat < son.birimFiyat && <Yazi boy={14} renk={RENK.murekkepSoluk}>En ucuz {paraYaz(ucuz.birimFiyat)} TL: {ucuz.magaza}, {gunAyYil(ucuz.tarih)}</Yazi>}
        </Kagit>

        <FiyatCizimi key={urun.id} alislar={urun.alislar} />

        <View>
          <Yazi boy={18} kalin="kalin" accessibilityRole="header">{urun.alislar.length === 1 ? "Bir kez aldın" : `${urun.alislar.length} kez aldın`}</Yazi>
          {urun.alislar.map((a, i) => {
            const d = degisim(urun, i);
            return (
              <Pressable key={`${a.fis}${a.birim}`} accessibilityRole="button" accessibilityHint="Fişi açar" onPress={() => { titret(); router.push({ pathname: "/fis", params: { id: a.fis } }); }} style={({ pressed }) => [s.alis, pressed && s.basili]}>
                <View style={s.esnek}>
                  <Yazi boy={16} kalin="kalin" numberOfLines={1}>{a.magaza || "Mağaza adı yok"}</Yazi>
                  <Yazi boy={14} renk={RENK.soluk}>{gunAyYil(a.tarih)}{a.birim === "adet" && a.miktar === 1 ? "" : `, ${miktarYaz(a.miktar)} ${BIRIM_ADI[a.birim]} ${paraYaz(a.tutar)} TL`}</Yazi>
                </View>
                <View style={s.sag}>
                  <Tutar deger={a.birimFiyat} />
                  {!!d?.fark && <Yazi boy={13} kalin="orta" renk={d.fark > 0 ? RENK.hata : RENK.vurgu}>{yuzdeYaz(d.yuzde)}</Yazi>}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.adlar}>
          {urun.adlar.length > 1 && (
            <View style={s.kutu}>
              <Yazi boy={16} kalin="kalin">Fişlerdeki adları</Yazi>
              {urun.adlar.map(({ anahtar, ad }) => (
                <View key={anahtar} style={s.digerAd}>
                  <Yazi style={s.esnek}>{ad}</Yazi>
                  <Dugme metin="Ayır" tur="kalkik" boy="kucuk" etiket={`${ad}: ayrı ürün yap`} bas={() => adiAyir(urun.id, anahtar)} />
                </View>
              ))}
            </View>
          )}
          <Dugme metin="Başka adla da aldım" ikon="arti" bas={() => setSecim(true)} />
        </View>
      </ScrollView>
      {secim && <UrunSecici haric={urun.id} sec={(diger) => ayniUrun(urun, diger)} kapat={() => setSecim(false)} />}
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 22, paddingHorizontal: KENAR, paddingTop: 4 },
  esnek: { flex: 1, minWidth: 0 },
  ad: { flexDirection: "row", alignItems: "center", gap: 12 },
  kesik: { marginTop: 14, marginBottom: 12 },
  buyuk: { letterSpacing: -0.8, marginTop: 2 },
  alis: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  basili: { opacity: 0.6 },
  sag: { alignItems: "flex-end" },
  adlar: { gap: 14 },
  kutu: { gap: 10, padding: 16, borderRadius: 18, backgroundColor: RENK.panel },
  digerAd: { flexDirection: "row", alignItems: "center", gap: 12 },
});
