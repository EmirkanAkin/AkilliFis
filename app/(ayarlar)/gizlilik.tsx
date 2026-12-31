import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { UstBar, Yazi } from "@/components/ortak/arayuz";
import { KENAR, RENK } from "@/lib/arayuz/tema";

const BOLUMLER: { baslik: string; metin: string }[] = [
  { baslik: "Fişin fotoğrafı", metin: "Fotoğraf ya da paylaştığın PDF, okunması için önce AkıllıFiş'in sunucusuna, oradan Google'ın yapay zekâ servisi Gemini'ye gider. Sunucumuzda saklamayız. Google, gönderilenleri hizmetini geliştirmek ya da kötüye kullanımı önlemek için inceleyebilir. Üstünde kimlik, adres ya da kart bilgisi olan fişi çekme; harcamayı elle ekle." },
  { baslik: "Telefonunda duran fotoğraflar", metin: "Çektiğin fotoğraf, sen fişi kaydedene ya da silene kadar telefonunda durur, sonra silinir. Profil'deki \"Fiş fotoğraflarını sakla\" seçeneğini açarsan kaydettiğin fişin fotoğrafı da kalır. Fotoğraflar bizim bulutumuza ve Google'ın telefon yedeğine gitmez; uygulamayı silersen onlar da silinir." },
  { baslik: "Kaydedilenler", metin: "Adın, aylık ve kategori bütçelerin, düzenli ödemelerin ve fişlerin: mağaza, tarih, ürünler, miktarlar, fiyatlar ve kategoriler. \"Aynı ürün mü?\" sorularına verdiğin cevaplar da kaydedilir. Bunlar telefonunda ve Google Firebase'de durur. Google hesabını bağlarsan Google adın ve e-postan da Firebase'de durur." },
  { baslik: "Kötüye kullanımı önlemek için", metin: "Günde kaç fiş okuttuğun sayılır. Aynı internet bağlantısından çok hızlı istek gelmesin diye bağlantı adresinin geri çevrilemeyen bir özeti tutulur; adresin kendisi yazılmaz." },
  { baslik: "Kim görebilir?", metin: "Fişlerini uygulamada yalnız sen görürsün. Reklam yoktur, bilgilerin satılmaz. \"Bize yaz\" ile gönderdiğin mesajı ve adını uygulamanın geliştiricisi okur." },
  { baslik: "Nasıl silinir?", metin: "Profil sayfasındaki \"Bütün verilerimi sil\" düğmesi fişlerini, profilini, mesajlarını ve hesabını telefondan ve buluttan siler. Geriye yalnız adsız okuma sayıları kalır. Tek bir fişi silmek için fişin içindeki çöp kutusuna dokun; saklanan fotoğrafı da silinir." },
];

export default function Gizlilik() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={s.ekran}>
      <UstBar baslik="Gizlilik" geri={() => router.back()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingBottom: bottom + 32 }]}>
        {BOLUMLER.map(({ baslik, metin }) => (
          <View key={baslik} style={s.bolum}>
            <Yazi boy={18} kalin="kalin" accessibilityRole="header">{baslik}</Yazi>
            <Yazi boy={16} renk={RENK.soluk}>{metin}</Yazi>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 24, paddingHorizontal: KENAR, paddingTop: 8 },
  bolum: { gap: 6 },
});
