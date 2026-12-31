import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BosDurum, Dugme, IkonDugme, Tutar, UstBar, Yazi } from "@/components/ortak/arayuz";
import { FisBasligi } from "@/components/fis/FisBasligi";
import { FisBilgisi } from "@/components/fis/FisBilgisi";
import { FisFotosu } from "@/components/fis/FisFotosu";
import { FisSilModal } from "@/components/fis/FisSilModal";
import { Kagit, Kesik } from "@/components/fis/Kagit";
import { UrunSatiri } from "@/components/fis/Satirlar";
import { UrunPenceresi } from "@/components/fis/UrunPenceresi";
import { fiyatDefteri, kok } from "@/lib/hesap/fiyat";
import { urunAdi } from "@/lib/hesap/urunAdi";
import { saklananFoto } from "@/lib/fis/dosya";
import { bilgiGuncelle, urunleriGuncelle } from "@/lib/veri/fisler";
import { duzenlenmisToplam } from "@/lib/hesap/istatistik";
import { kategoriAdi } from "@/lib/hesap/kategoriler";
import type { FisUrunu } from "@/lib/veri/kayit";
import { kurusla, paraKisa, paraOku } from "@/lib/hesap/para";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { useStore } from "@/lib/veri/useStore";

const topla = (liste: { fiyat: unknown }[]) => kurusla(liste.reduce((t, u) => t + (paraOku(u.fiyat) ?? 0), 0));

/** Kayıtlı fiş. Her düzeltme anında kaydedilir. */
export default function UrunDetay() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const fis = useStore((d) => d.tumFisler.find((f) => f.id === id));
  const foto = useMemo(() => saklananFoto(id), [id]);
  const [bilgiAcik, setBilgiAcik] = useState(false);
  const [acikUrun, setAcikUrun] = useState<number | "yeni" | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  if (!fis) {
    return (
      <View style={s.ekran}>
        <BosDurum baslik="Bu fiş artık yok" metin="Silinmiş ya da başka telefonda kaldırılmış olabilir.">
          <Dugme metin="Ana sayfaya dön" bas={() => router.dismissTo("/(tabs)")} />
        </BosDurum>
      </View>
    );
  }

  const urunler: FisUrunu[] = fis.urunler ?? [];
  const toplam = paraOku(fis.toplam_tutar) ?? 0;
  const urunToplami = topla(urunler);
  const fark = kurusla(toplam - urunToplami);
  const bilgi = { magaza: fis.magaza_adi, tarih: fis.tarih, kategori: kategoriAdi(fis.kategori) };
  /** Fiyatı izlenen üründe fiyat geçmişinin kapısı. */
  const gecmis = (ad: string) => {
    const { tumFisler, ayarlar: { kararlar } } = useStore.getState();
    const anahtar = urunAdi(ad)?.anahtar;
    const urun = anahtar && fiyatDefteri(tumFisler, kararlar).urunler.get(kok(kararlar, anahtar));
    return urun ? { adet: urun.alislar.length, ac: () => router.push({ pathname: "/urun", params: { id: urun.id } }) } : undefined;
  };
  const urunleriYaz = (yeni: FisUrunu[]) => urunleriGuncelle(fis.id, yeni, duzenlenmisToplam(toplam, urunToplami, topla(yeni)));
  return (
    <View style={s.ekran}>
      <UstBar baslik="Fiş" geri={() => router.back()} sag={<IkonDugme ad="cop" etiket="Fişi sil" bas={() => setSilinecek(fis.id)} renk={RENK.hata} />} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.icerik}>
        <Kagit>
          <FisBasligi bilgi={bilgi} duzelt={() => setBilgiAcik(true)} />
          {urunler.map((u, i) => <UrunSatiri key={i} {...u} bas={() => setAcikUrun(i)} />)}
          <Kesik style={s.kesik} />
          {fark !== 0 && urunler.length > 0 && (
            <View style={s.toplam}>
              <Yazi renk={RENK.murekkepSoluk}>{fark < 0 ? "İndirim" : "Listede olmayan"}</Yazi>
              <Yazi kalin="orta" renk={RENK.murekkepSoluk}>{fark < 0 ? "-" : ""}{paraKisa(Math.abs(fark))} TL</Yazi>
            </View>
          )}
          <View style={s.toplam}>
            <Yazi boy={16} kalin="orta" renk={RENK.murekkep}>Toplam</Yazi>
            <Tutar deger={toplam} boy={29} kalin="baslik" renk={RENK.murekkep} />
          </View>
        </Kagit>
        {foto && <FisFotosu foto={foto} nerede={{ fis: fis.id }} />}
      </ScrollView>
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Dugme metin="Ürün ekle" ikon="arti" boy="buyuk" bas={() => setAcikUrun("yeni")} />
      </View>

      {bilgiAcik && <FisBilgisi bilgi={bilgi} kaydet={(b) => bilgiGuncelle(fis.id, b)} kapat={() => setBilgiAcik(false)} />}
      {acikUrun === "yeni" && <UrunPenceresi kategori={bilgi.kategori} kaydet={(u) => urunleriYaz([...urunler, u])} kapat={() => setAcikUrun(null)} />}
      {typeof acikUrun === "number" && urunler[acikUrun] && (
        <UrunPenceresi
          urun={urunler[acikUrun]}
          gecmis={gecmis(urunler[acikUrun].ad)}
          kaydet={(u) => urunleriYaz(urunler.map((eski, i) => (i === acikUrun ? u : eski)))}
          // Ürünsüz fiş kalmaz; son ürün yerine fişin kendisi silinir.
          sil={urunler.length > 1 ? () => urunleriYaz(urunler.filter((_, i) => i !== acikUrun)) : undefined}
          kapat={() => setAcikUrun(null)}
        />
      )}
      <FisSilModal fisId={silinecek} kapat={() => setSilinecek(null)} silindi={() => router.dismissTo("/(tabs)")} />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 14, paddingHorizontal: KENAR, paddingBottom: 24 },
  kesik: { marginTop: 8, marginBottom: 12 },
  toplam: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12, marginBottom: 4 },
  alt: { paddingHorizontal: KENAR, paddingTop: 12 },
});
