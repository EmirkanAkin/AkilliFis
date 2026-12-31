import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dugme, Girdi, SecimKutusu, UstBar, Yazi } from "@/components/ortak/arayuz";
import { FisFotosu } from "@/components/fis/FisFotosu";
import { Kagit } from "@/components/fis/Kagit";
import { KategoriSecici } from "@/components/fis/KategoriSecici";
import { MukerrerUyari } from "@/components/fis/MukerrerUyari";
import { KategoriTasi, UrunSatiri } from "@/components/fis/Satirlar";
import { TakvimModal } from "@/components/ortak/TakvimModal";
import { UrunPenceresi } from "@/components/fis/UrunPenceresi";
import { UyariModal } from "@/components/ortak/UyariModal";
import { cekimiKaydet } from "@/lib/fis/cekimler";
import { magazaKategorisi, magazaOnerileri } from "@/lib/hesap/hatirla";
import { mukerrerBul } from "@/lib/hesap/istatistik";
import type { FisUrunu } from "@/lib/veri/kayit";
import { kurusla, paraGirdi, paraOku, paraYaz, tutarOlur } from "@/lib/hesap/para";
import { gunAyYil, tarihYaz } from "@/lib/hesap/tarih";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import { useGeri, useGeriTusu } from "@/lib/arayuz/useGeri";
import { useStore } from "@/lib/veri/useStore";

export default function ManuelEkle() {
  const router = useRouter();
  /** Okunamayan ya da okunması beklenmeyen fiş elle giriliyor. */
  const { cekim } = useLocalSearchParams<{ cekim?: string }>();
  const foto = useStore((d) => d.kuyruk.find((c) => c.id === cekim)?.foto);
  const geri = useGeri();
  const { bottom } = useSafeAreaInsets();
  const tumFisler = useStore((d) => d.tumFisler);
  const [magaza, setMagaza] = useState("");
  const [miktar, setMiktar] = useState("");
  /** Tutarı kullanıcı yazdı; ürün eklenince değişmez. */
  const [elleTutar, setElleTutar] = useState(false);
  const [tarih, setTarih] = useState(() => tarihYaz(new Date()));
  /** Seçilmediyse mağazanın son kategorisi gelir. */
  const [secilen, setSecilen] = useState("");
  const kategori = secilen || magazaKategorisi(tumFisler, magaza) || "";
  const oneriler = magazaOnerileri(tumFisler, magaza);
  const [urunler, setUrunler] = useState<FisUrunu[]>([]);
  const [secim, setSecim] = useState<"tarih" | "kategori" | null>(null);
  const [acikUrun, setAcikUrun] = useState<number | "yeni" | null>(null);
  const [mukerrer, setMukerrer] = useState(false);
  const [cikiyor, setCikiyor] = useState(false);
  const ac = (hangi: "tarih" | "kategori") => { Keyboard.dismiss(); setSecim(hangi); };

  const tutarYaz = (yeni: string) => { setMiktar((eski) => paraGirdi(yeni, eski)); setElleTutar(/\d/.test(yeni)); };
  /** Ürün listesi değişince tutar, elle yazılmadıysa ürünlerden hesaplanır. */
  const urunleriYaz = (liste: FisUrunu[]) => {
    setUrunler(liste);
    if (!elleTutar) setMiktar(liste.length ? paraYaz(liste.reduce((t, u) => t + u.fiyat, 0)) : "");
  };
  const toplam = paraOku(miktar) ?? 0;
  const urunToplami = kurusla(urunler.reduce((t, u) => t + u.fiyat, 0));
  // Yazılanlar sormadan silinmesin.
  const dolu = miktar !== "" || magaza.trim() !== "" || urunler.length > 0;
  const cikisiSor = () => setCikiyor(true);
  useGeriTusu(cikisiSor, dolu);
  const eksikler = [!tutarOlur(toplam) && "tutar", !magaza.trim() && "mağaza", !kategori && "kategori"].filter(Boolean);

  const kaydet = (mukerrereRagmen = false) => {
    if (eksikler.length) return;
    if (!mukerrereRagmen && mukerrerBul(tumFisler, { magaza, tarih, toplam })) return setMukerrer(true);
    setMukerrer(false);
    cekimiKaydet(cekim, { magaza, tarih, kategori, toplam }, urunler);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismissTo("/(tabs)");
  };

  return (
    <KeyboardAvoidingView style={s.ekran} behavior="padding">
      <UstBar baslik="Harcama ekle" ikon="kapat" geri={dolu ? cikisiSor : geri} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.icerik}>
        {cekim && foto && <FisFotosu foto={foto} nerede={{ cekim }} />}
        <Girdi etiket="Tutar" value={miktar} onChangeText={tutarYaz} keyboardType="decimal-pad" placeholder="0,00" maxLength={14} birim="TL" style={s.buyuk} />
        <View style={s.magaza}>
          <Girdi etiket="Mağaza" value={magaza} onChangeText={setMagaza} autoCapitalize="words" maxLength={80} placeholder="Örn. Migros" />
          {oneriler.length > 0 && <View style={s.oneriler}>{oneriler.map((ad) => <Dugme key={ad} metin={ad} boy="kucuk" bas={() => { Keyboard.dismiss(); setMagaza(ad); }} />)}</View>}
        </View>
        <SecimKutusu etiket="Tarih" bas={() => ac("tarih")}>
          <Yazi boy={16} kalin="orta">{gunAyYil(tarih)}</Yazi>
        </SecimKutusu>
        <SecimKutusu etiket="Kategori" bas={() => ac("kategori")}>
          {kategori !== "" && <KategoriTasi kategori={kategori} boy={32} />}
          <Yazi boy={16} kalin="orta" renk={kategori ? RENK.yazi : RENK.soluk}>{kategori || "Kategori seç"}</Yazi>
        </SecimKutusu>
        <View style={s.urunler}>
          <Yazi boy={14} kalin="orta" renk={RENK.soluk}>Ürünler, istersen</Yazi>
          {urunler.length > 0 && <Kagit style={s.kagit}>{urunler.map((u, i) => <UrunSatiri key={i} {...u} bas={() => setAcikUrun(i)} />)}</Kagit>}
          {elleTutar && urunler.length > 0 && toplam !== urunToplami && (
            <View style={s.fark}>
              <Yazi boy={14} renk={RENK.soluk} style={s.esnek}>Ürünlerin toplamı {paraYaz(urunToplami)} TL, yazdığın tutar {paraYaz(toplam)} TL.</Yazi>
              <Dugme metin="Ürünlerden al" boy="kucuk" bas={() => { setMiktar(paraYaz(urunToplami)); setElleTutar(false); }} />
            </View>
          )}
          <Dugme metin="Ürün ekle" ikon="arti" bas={() => { Keyboard.dismiss(); setAcikUrun("yeni"); }} />
        </View>
      </ScrollView>
      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Dugme metin={eksikler.length ? `Eksik: ${eksikler.join(", ")}` : "Kaydet"} tur="vurgu" boy="buyuk" pasif={eksikler.length > 0} bas={() => kaydet()} />
      </View>

      <TakvimModal acik={secim === "tarih"} tarih={tarih} sec={setTarih} kapat={() => setSecim(null)} />
      <KategoriSecici acik={secim === "kategori"} baslik="Harcamanın kategorisi" secili={kategori} sec={setSecilen} kapat={() => setSecim(null)} />
      {acikUrun === "yeni" && <UrunPenceresi kategori={kategori} kaydet={(u) => urunleriYaz([...urunler, u])} kapat={() => setAcikUrun(null)} />}
      {typeof acikUrun === "number" && (
        <UrunPenceresi
          urun={urunler[acikUrun]}
          kaydet={(u) => urunleriYaz(urunler.map((eski, i) => (i === acikUrun ? u : eski)))}
          sil={() => urunleriYaz(urunler.filter((_, i) => i !== acikUrun))}
          kapat={() => setAcikUrun(null)}
        />
      )}
      <UyariModal
        acik={cikiyor}
        baslik="Kaydetmeden çıkılsın mı?"
        mesaj={cekim ? "Yazdıkların silinir. Fişin ana sayfada seni bekler." : "Yazdıkların silinir."}
        kapat={() => setCikiyor(false)}
        butonlar={[{ metin: "Çık", bas: () => { setCikiyor(false); geri(); } }, { metin: "Devam et", bas: () => setCikiyor(false), ana: true }]}
      />
      <MukerrerUyari acik={mukerrer} kapat={() => setMukerrer(false)} ekle={() => kaydet(true)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 18, paddingHorizontal: KENAR, paddingTop: 6, paddingBottom: 24 },
  buyuk: { minHeight: 66, fontSize: 30 },
  magaza: { gap: 10 },
  oneriler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  urunler: { gap: 10 },
  kagit: { paddingTop: 10, paddingBottom: 6 },
  fark: { flexDirection: "row", alignItems: "center", gap: 12 },
  esnek: { flex: 1 },
  alt: { paddingHorizontal: KENAR, paddingTop: 12 },
});
