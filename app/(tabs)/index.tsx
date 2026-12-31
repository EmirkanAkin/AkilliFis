import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dugme, EN_COK_YAZI, Tutar, Yazi, Yukleniyor } from "../../components/ortak/arayuz";
import { BaglantiNotu } from "../../components/ortak/BaglantiNotu";
import { Hatirlatmalar } from "../../components/ortak/Hatirlatmalar";
import { FisSilModal } from "../../components/fis/FisSilModal";
import { GooglesizModal } from "../../components/giris/GooglesizModal";
import { OturumDustu } from "../../components/giris/OturumDustu";
import { Kagit, KAGIT_BOSLUK, Kesik } from "../../components/fis/Kagit";
import { FisSatiri } from "../../components/fis/Satirlar";
import { YarimKalan } from "../../components/fis/YarimKalan";
import { UyariModal } from "../../components/ortak/UyariModal";
import { GOOGLE_VAR, googleIleGir } from "../../lib/veri/google";
import { ayOzeti, butceAzaldi } from "../../lib/istatistik";
import { ayinKalani } from "../../lib/odeme";
import { kurusla, paraKisa, paraOku, paraYaz, sigacakBoy } from "../../lib/para";
import { karistir, KENAR, MENU_YERI, RENK } from "../../lib/tema";
import { useStore, type Fis } from "../../lib/veri/useStore";

const SON_FIS = 5;
const AYDA = ["Ocakta", "Şubatta", "Martta", "Nisanda", "Mayısta", "Haziranda", "Temmuzda", "Ağustosta", "Eylülde", "Ekimde", "Kasımda", "Aralıkta"];

export default function AnaSayfa() {
  const router = useRouter();
  const kaydirma = useRef<ScrollViewInstance>(null);
  const { top, bottom } = useSafeAreaInsets();
  const isim = useStore((d) => d.isim);
  const butce = useStore((d) => d.butce);
  const tumFisler = useStore((d) => d.tumFisler);
  const isFislerLoaded = useStore((d) => d.isFislerLoaded);
  const [silinecekFisId, setSilinecekFisId] = useState<string | null>(null);

  // 2.2.0'dan önce kurulum yapanlar, Google bağlamamanın sonucunu bir kez burada görür.
  const googleSor = useStore((d) => GOOGLE_VAR && d.uid !== null && !d.googleBagli && !d.oturumDustu && !d.googlesizBilgi);
  const [baglaniyor, setBaglaniyor] = useState(false);
  const [googleHata, setGoogleHata] = useState(false);
  const googleGec = () => useStore.getState().profilYaz({ googlesizBilgi: true });
  const googleBagla = async () => {
    setBaglaniyor(true);
    try {
      if (await googleIleGir()) googleGec();
    } catch {
      googleGec();
      setGoogleHata(true);
    } finally {
      setBaglaniyor(false);
    }
  };

  useFocusEffect(useCallback(() => kaydirma.current?.scrollTo({ y: 0, animated: false }), []));
  const fisAc = useCallback((id: string) => router.push({ pathname: "/urundetay", params: { id } }), [router]);

  if (!isFislerLoaded && tumFisler.length === 0) return <Yukleniyor />;
  return (
    <View style={s.ekran}>
      <ScrollView ref={kaydirma} showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingTop: top + 20, paddingBottom: bottom + MENU_YERI }]}>
        <Yazi boy={24} kalin="kalin" accessibilityRole="header">Merhaba {isim}</Yazi>
        <BaglantiNotu />
        <OturumDustu />
        <YarimKalan />
        <AyFisi fisler={tumFisler} butce={paraOku(butce) ?? 0} />
        <Hatirlatmalar />

        {tumFisler.length === 0 ? (
          <View style={s.bos}>
            <Yazi boy={22} kalin="baslik">İlk fişini tara</Yazi>
            <Yazi boy={16} renk={RENK.soluk}>Fişin fotoğrafını çek; mağazayı, ürünleri ve fiyatları AkıllıFiş yazsın.</Yazi>
            <Dugme metin="Fiş tara" ikon="kamera" tur="vurgu" boy="buyuk" bas={() => router.push("/kamera")} />
            <Dugme metin="Elle ekle" ikon="arti" boy="buyuk" bas={() => router.push("/manuelfis")} />
          </View>
        ) : (
          <>
            <View>
              <View style={s.baslikSatiri}>
                <Yazi boy={18} kalin="kalin" accessibilityRole="header">Son harcamalar</Yazi>
                <Dugme metin="Elle ekle" ikon="arti" boy="kucuk" bas={() => router.push("/manuelfis")} />
              </View>
              {tumFisler.slice(0, SON_FIS).map((fis) => <FisSatiri key={fis.id} fis={fis} ac={fisAc} sil={setSilinecekFisId} />)}
            </View>
          </>
        )}
      </ScrollView>

      <FisSilModal fisId={silinecekFisId} kapat={() => setSilinecekFisId(null)} />
      <GooglesizModal acik={googleSor} mesgul={baglaniyor} bagla={googleBagla} gec={googleGec} />
      <UyariModal
        acik={googleHata}
        baslik="Google'a bağlanılamadı"
        mesaj="Profil sayfasından yeniden deneyebilirsin."
        kapat={() => setGoogleHata(false)}
        butonlar={[{ metin: "Tamam", bas: () => setGoogleHata(false) }]}
      />
    </View>
  );
}

/** Bu ayın harcaması ve bütçesi, fiş kâğıdında. Kalan paradan bu ay ödenecekler düşülür. */
function AyFisi({ fisler, butce }: { fisler: Fis[]; butce: number }) {
  const { width, fontScale } = useWindowDimensions();
  const ozet = ayOzeti(fisler);
  const { toplam: odenecek, belirsiz } = ayinKalani(useStore((d) => d.ayarlar.duzenli), undefined, false);
  // Toplam kesilmesin: büyük yazı ayarında ve uzun tutarda küçülür.
  const boy = sigacakBoy(paraYaz(ozet.buAy), 46, (width - 2 * (KENAR + KAGIT_BOSLUK)) / Math.min(fontScale, EN_COK_YAZI));
  const kalan = kurusla(butce - ozet.buAy - odenecek);
  const asildi = butce > 0 && ozet.buAy > butce;
  const azaldi = (butce > 0 && kalan < 0) || butceAzaldi(ozet.buAy + odenecek, butce);
  const oran = (tutar: number) => (butce > 0 ? Math.min(100, (tutar / butce) * 100) : 0);
  const kalanMetni = asildi ? `Bütçeyi ${paraYaz(ozet.buAy - butce)} TL aştın` : kalan < 0 ? `Ödemelerinle ${paraYaz(-kalan, 0)} TL aşacaksın` : `${paraYaz(kalan)} TL kaldı`;
  const odemeNotu = [odenecek > 0 && (asildi ? `${paraKisa(odenecek)} TL ödemen daha var` : `Ödenecek ${paraKisa(odenecek)} TL ayrıldı`), belirsiz > 0 && `${belirsiz} ödemenin tutarı belli değil`].filter(Boolean).join(", ");
  // Karşılaştırma geçen ayın aynı gününe kadardır.
  const fark = {
    yok: "Geçen ayın bu günlerinde kayıt yok",
    fazla: `Geçen ayın aynı gününe göre ${paraYaz(ozet.fark, 0)} TL fazla`,
    az: `Geçen ayın aynı gününe göre ${paraYaz(-ozet.fark, 0)} TL az`,
    esit: "Geçen ayın aynı günüyle eşit",
  }[ozet.durum];
  return (
    <Kagit>
      <Yazi kalin="orta" renk={RENK.murekkepSoluk}>{AYDA[new Date().getMonth()]} harcadığın</Yazi>
      <Tutar deger={ozet.buAy} boy={boy} kalin="baslik" renk={RENK.murekkep} style={s.buyukTutar} />
      <View style={s.butceCubugu}><View style={[s.ayrilan, { width: `${oran(ozet.buAy + odenecek)}%` }]} /><View style={[s.butceDolu, { width: `${oran(ozet.buAy)}%` }, azaldi && s.azaldi, asildi && s.asildi]} /></View>
      <View style={s.butceSatiri}>
        <Yazi boy={14} kalin="kalin" renk={asildi ? RENK.kagitHata : azaldi ? RENK.uyariCizgi : RENK.murekkep}>{kalanMetni}</Yazi>
        <Yazi boy={14} renk={RENK.murekkepSoluk}>Bütçe {paraKisa(butce)} TL</Yazi>
      </View>
      {odemeNotu !== "" && <Yazi boy={14} renk={RENK.murekkepSoluk}>{odemeNotu}</Yazi>}
      <Kesik style={s.kesik} />
      <Yazi kalin="orta" renk={ozet.durum === "az" || ozet.durum === "esit" ? RENK.kagitDolu : RENK.murekkepSoluk}>{fark}</Yazi>
    </Kagit>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 18, paddingHorizontal: KENAR },
  bos: { gap: 12, paddingTop: 14 },
  baslikSatiri: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  buyukTutar: { letterSpacing: -0.9, marginTop: 2 },
  butceCubugu: { height: 12, marginTop: 14, borderRadius: 6, overflow: "hidden", backgroundColor: RENK.kagitDugme },
  butceDolu: { height: 12, borderRadius: 6, backgroundColor: RENK.kagitDolu },
  /** Harcananın arkasında, bu ay ödeneceklerin yeri. */
  ayrilan: { position: "absolute", left: 0, height: 12, borderRadius: 6, backgroundColor: karistir(RENK.kagitDolu, RENK.kagitDugme, 0.35) },
  azaldi: { backgroundColor: RENK.uyariCizgi },
  asildi: { backgroundColor: RENK.kagitHata },
  butceSatiri: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 12, marginTop: 9 },
  kesik: { marginTop: 15, marginBottom: 13 },
});
