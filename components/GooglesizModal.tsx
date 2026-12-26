import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";

import { UyariModal } from "./UyariModal";

const EKSIKLER: { ikon: ComponentProps<typeof Ionicons>["name"]; metin: string }[] = [
  { ikon: "phone-portrait-outline", metin: "Telefonun değişir ya da bozulursa fişlerin yeni telefona gelmez." },
  { ikon: "trash-outline", metin: "Uygulamayı silersen kayıtlarını geri getiremezsin." },
  { ikon: "people-outline", metin: "Aynı fişleri ikinci bir telefonda göremezsin." },
];

/** Google ile giriş zorunlu değildir; bağlamayan kullanıcı neyin eksik kalacağını burada görür. */
export function GooglesizModal({ acik, mesgul, bagla, gec, kapat = gec }: { acik: boolean; mesgul?: boolean; bagla: () => void; gec: () => void; kapat?: () => void }) {
  return (
    <UyariModal
      acik={acik}
      ikon="cloud-offline-outline"
      renk="#F59E0B"
      baslik="Google'sız devam et?"
      mesaj="Fiş okuma, bütçe ve analiz aynı çalışır. Yalnız şunlar eksik kalır:"
      mesgul={mesgul}
      kapat={kapat}
      butonlar={[{ metin: "Google ile bağla", bas: bagla, tur: "ana" }, { metin: "Google'sız devam et", bas: gec }]}
      altAlta
    >
      <View style={s.liste}>
        {EKSIKLER.map(({ ikon, metin }) => (
          <View key={ikon} style={s.satir}>
            <Ionicons name={ikon} size={18} color="#F59E0B" />
            <Text style={s.metin}>{metin}</Text>
          </View>
        ))}
        <Text style={s.not}>Fikrini değiştirirsen Profil sayfasından istediğin zaman bağlayabilirsin.</Text>
      </View>
    </UyariModal>
  );
}

const s = StyleSheet.create({
  liste: { width: "100%", gap: 14, marginBottom: 24 },
  satir: { flexDirection: "row", alignItems: "center", gap: 12 },
  metin: { flex: 1, color: "rgba(255,255,255,0.85)", fontSize: 14, lineHeight: 20 },
  not: { color: "rgba(255,255,255,0.5)", fontSize: 13, lineHeight: 19, textAlign: "center" },
});
