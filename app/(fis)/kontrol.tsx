import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Dugme, Tutar, UstBar, Yazi, titret } from "@/components/ortak/arayuz";
import { FisBasligi } from "@/components/fis/FisBasligi";
import { FisFotosu } from "@/components/fis/FisFotosu";
import { FisBilgisi } from "@/components/fis/FisBilgisi";
import { Ikon } from "@/components/ortak/Ikon";
import { Kagit, Kesik } from "@/components/fis/Kagit";
import { MukerrerUyari } from "@/components/fis/MukerrerUyari";
import { UrunSatiri } from "@/components/fis/Satirlar";
import { UrunPenceresi } from "@/components/fis/UrunPenceresi";
import { UyariModal } from "@/components/ortak/UyariModal";
import { useCekim } from "@/lib/arayuz/useCekim";
import { bastanOku, cekimiKaydet, cekimSil, taslagiYaz } from "@/lib/fis/cekimler";
import { fiyatOnerisi, mukerrerBul } from "@/lib/hesap/istatistik";
import { kategoriAdi } from "@/lib/hesap/kategoriler";
import { useGeriTusu } from "@/lib/arayuz/useGeri";
import { kurusla, paraKisa, paraYaz, tutarOlur } from "@/lib/hesap/para";
import { KENAR, RENK } from "@/lib/arayuz/tema";
import type { Foto, Taslak, TaslakUrun } from "@/lib/fis/kuyruk";
import { useStore } from "@/lib/veri/useStore";

/** Okunan fiş kaydedilmeden önce burada kontrol edilir. */
export default function FisDogrulama() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cekim = useCekim(id);
  return cekim?.fis ? <Kontrol id={id} fis={cekim.fis} foto={cekim.foto} /> : <View style={s.ekran} />;
}

function Kontrol({ id, fis, foto }: { id: string; fis: Taslak; foto: Foto | null }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { magazaAdi, tarih, toplamTutar, urunler, ...taslak } = fis;
  const setTempFis = (veri: Partial<Taslak>) => taslagiYaz(id, veri);
  const kategori = kategoriAdi(taslak.kategori);
  const [bilgiAcik, setBilgiAcik] = useState(false);
  const [acikUrun, setAcikUrun] = useState<number | "yeni" | null>(null);
  const [uyari, setUyari] = useState<"mukerrer" | "cik" | null>(null);

  // Telefonun geri tuşu da okunan fişi sormadan bırakmasın.
  const cikisiSor = () => setUyari("cik");
  useGeriTusu(cikisiSor);

  // Fişte yazan toplam ile ürünlerin toplamı farklıysa hangisinin kaydedileceğini kullanıcı seçer.
  const urunToplami = kurusla(urunler.reduce((t, u) => t + u.fiyat, 0));
  const [fistekiniKullan, setFistekiniKullan] = useState(true);
  const fark = toplamTutar > 0 ? kurusla(urunToplami - toplamTutar) : 0;
  const toplam = fark !== 0 && fistekiniKullan ? toplamTutar : urunToplami;
  const oneri = fiyatOnerisi(urunler, toplamTutar);
  const fiyatsiz = urunler.filter((u) => u.okunamadi).length;
  const eksikler = [!magazaAdi && "mağaza adı", !tarih && "tarih", !tutarOlur(toplam) && "tutar"].filter(Boolean);

  const urunYaz = (sira: number, degisen: Partial<TaslakUrun>) =>
    setTempFis({ urunler: urunler.map((u, i) => (i === sira ? { ...u, ...degisen, okunamadi: undefined } : u)) });
  const cik = () => router.dismissTo("/(tabs)");
  const yenidenOku = () => {
    bastanOku(id);
    router.replace({ pathname: "/cekim", params: { id } });
  };
  const kaydet = (mukerrereRagmen = false) => {
    if (eksikler.length) return;
    if (!mukerrereRagmen && mukerrerBul(useStore.getState().tumFisler, { magaza: magazaAdi, tarih, toplam })) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return setUyari("mukerrer");
    }
    setUyari(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    cekimiKaydet(id, { magaza: magazaAdi, tarih, kategori, toplam }, urunler);
  };

  return (
    <View style={s.ekran}>
      <UstBar baslik="Fişi kontrol et" geri={cikisiSor} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.icerik}>
        {foto && <FisFotosu foto={foto} nerede={{ cekim: id }} />}
        <Kagit>
          <FisBasligi bilgi={{ magaza: magazaAdi, tarih, kategori }} duzelt={() => setBilgiAcik(true)} />
          {urunler.length > 0 && <Yazi boy={13} renk={RENK.murekkepSoluk} style={s.ipucu}>Yanlış okunan ürüne dokun, düzelt.</Yazi>}
          {urunler.map((u, i) => {
            const satir = <UrunSatiri key={i} {...u} bas={() => setAcikUrun(i)} />;
            if (oneri?.sira !== i) return satir;
            const fiyat = paraYaz(oneri.fiyat);
            return (
              <View key={i} style={s.uyari}>
                {satir}
                <Yazi boy={14} renk={RENK.murekkep}>
                  {u.okunamadi ? `Bu fiyat okunamadı. Fişin toplamına göre ${fiyat} olmalı.` : `Ürünlerin toplamı fişten ${paraKisa(Math.abs(fark))} TL ${fark > 0 ? "fazla" : "az"}. Bu fiyat ${fiyat} olabilir.`}
                </Yazi>
                <View style={s.yanYana}>
                  <Dugme metin={`${fiyat} yap`} tur="murekkep" boy="kucuk" bas={() => urunYaz(i, { fiyat: oneri.fiyat })} style={s.esnek} />
                  <Dugme metin="Elle yaz" tur="kagit" boy="kucuk" bas={() => setAcikUrun(i)} />
                </View>
              </View>
            );
          })}
          {urunler.length === 0 && <Yazi renk={RENK.murekkepSoluk} style={s.urunYok}>Ürün okunamadı. İstersen tek tek ekleyebilirsin.</Yazi>}

          {fark !== 0 && !oneri && urunler.length > 0 && (
            <View style={s.uyari}>
              <Yazi boy={14} renk={RENK.murekkep} style={s.uyariMetni}>
                {fiyatsiz > 0 ? `${fiyatsiz} ürünün fiyatı okunamadı; üstüne dokunup yazabilirsin. ` : `Ürünlerin toplamı fişten ${paraKisa(Math.abs(fark))} TL ${fark > 0 ? "fazla; indirim olabilir" : "az; okunmayan ürün olabilir"}. `}Hangi toplam kaydedilsin?
              </Yazi>
              <View style={s.yanYana}>
                {([[true, "Fişteki", toplamTutar], [false, "Ürünler", urunToplami]] as const).map(([fisteki, ad, tutar]) => {
                  const secili = fistekiniKullan === fisteki;
                  return (
                    <Pressable key={ad} accessibilityRole="radio" aria-checked={secili} onPress={() => { titret(); setFistekiniKullan(fisteki); }} style={[s.secenek, secili && s.secili]}>
                      <Yazi boy={13} renk={secili ? RENK.kagit : RENK.murekkep}>{ad}</Yazi>
                      <Yazi kalin="kalin" renk={secili ? RENK.kagit : RENK.murekkep}>{paraYaz(tutar)} TL</Yazi>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
          {fiyatsiz > 1 && foto && <Dugme metin="Fişi yeniden oku" tur="kagit" bas={yenidenOku} style={s.yenidenOku} />}
          {fark === 0 && toplamTutar > 0 && urunler.length > 0 && fiyatsiz === 0 && (
            <View style={s.tutuyor}>
              <Ikon ad="tik" boy={18} renk={RENK.kagitDolu} kalinlik={2.4} />
              <Yazi boy={14} kalin="orta" renk={RENK.kagitDolu}>Ürünler fişin toplamını tutuyor</Yazi>
            </View>
          )}

          <Kesik style={s.kesik} />
          <View style={s.toplam}>
            <Yazi boy={16} kalin="orta" renk={RENK.murekkep}>{toplam === toplamTutar ? "Fişteki toplam" : "Toplam"}</Yazi>
            <Tutar deger={toplam} boy={29} kalin="baslik" renk={RENK.murekkep} />
          </View>
        </Kagit>
      </ScrollView>

      <View style={[s.alt, { paddingBottom: Math.max(20, bottom + 10) }]}>
        <Dugme metin="Ürün ekle" boy="buyuk" bas={() => setAcikUrun("yeni")} />
        <Dugme metin={eksikler.length ? `Eksik: ${eksikler.join(", ")}` : "Kaydet"} tur="vurgu" boy="buyuk" pasif={eksikler.length > 0} bas={() => kaydet()} style={s.esnek} />
      </View>

      {bilgiAcik && <FisBilgisi bilgi={{ magaza: magazaAdi, tarih, kategori }} kaydet={(b) => setTempFis({ magazaAdi: b.magaza, tarih: b.tarih, kategori: b.kategori })} kapat={() => setBilgiAcik(false)} />}
      {acikUrun === "yeni" && <UrunPenceresi kategori={kategori} kaydet={(u) => setTempFis({ urunler: [...urunler, u] })} kapat={() => setAcikUrun(null)} />}
      {typeof acikUrun === "number" && (
        <UrunPenceresi
          urun={urunler[acikUrun]}
          kaydet={(u) => setTempFis({ urunler: urunler.map((eski, i) => (i === acikUrun ? u : eski)) })}
          sil={() => setTempFis({ urunler: urunler.filter((_, i) => i !== acikUrun) })}
          kapat={() => setAcikUrun(null)}
        />
      )}
      <MukerrerUyari acik={uyari === "mukerrer"} kapat={() => setUyari(null)} ekle={() => kaydet(true)} />
      <UyariModal
        acik={uyari === "cik"}
        baslik="Kaydetmeden çıkılsın mı?"
        mesaj="Sonraya bırakırsan fiş ana sayfada seni bekler."
        kapat={() => setUyari(null)}
        butonlar={[{ metin: "Kontrole dön", bas: () => setUyari(null), ana: true }, { metin: "Sonraya bırak", bas: cik }, { metin: "Fişi sil", bas: () => cekimSil(id), sil: true }]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 14, paddingHorizontal: KENAR, paddingBottom: 24 },
  esnek: { flex: 1 },
  yanYana: { flexDirection: "row", gap: 8, marginTop: 10 },
  uyari: { marginHorizontal: -10, marginVertical: 6, padding: 10, paddingTop: 4, borderRadius: 16, backgroundColor: RENK.uyari },
  uyariMetni: { paddingTop: 6 },
  secenek: { flex: 1, minHeight: 54, justifyContent: "center", paddingHorizontal: 14, borderRadius: 13, borderWidth: 1, borderColor: RENK.uyariCizgi },
  secili: { backgroundColor: RENK.murekkep, borderColor: RENK.murekkep },
  ipucu: { paddingTop: 4, paddingBottom: 2 },
  urunYok: { paddingVertical: 14 },
  yenidenOku: { marginTop: 10 },
  tutuyor: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 10 },
  kesik: { marginTop: 12, marginBottom: 12 },
  toplam: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12 },
  alt: { flexDirection: "row", gap: 12, paddingHorizontal: KENAR, paddingTop: 12 },
});
