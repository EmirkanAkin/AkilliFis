import { StyleSheet, View } from "react-native";

import type { IkonAdi } from "@/lib/arayuz/ikonlar";
import { RENK } from "@/lib/arayuz/tema";
import { Yazi } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";
import { UyariModal } from "@/components/ortak/UyariModal";

const EKSIKLER: { ikon: IkonAdi; metin: string }[] = [
  { ikon: "telefon", metin: "Telefonun değişir ya da bozulursa fişlerin yeni telefona gelmez." },
  { ikon: "cop", metin: "Uygulamayı silersen kayıtlarını geri getiremezsin." },
  { ikon: "kisi", metin: "Aynı fişleri ikinci bir telefonda göremezsin." },
];

/** Google ile giriş zorunlu değildir; bağlamayan kullanıcı neyin eksik kalacağını burada görür. */
export function GooglesizModal({ acik, mesgul, bagla, gec, kapat = gec }: { acik: boolean; mesgul?: boolean; bagla: () => void; gec: () => void; kapat?: () => void }) {
  return (
    <UyariModal
      acik={acik}
      baslik="Google'sız devam et?"
      mesaj="Fiş okuma, bütçe ve analiz aynı çalışır. Yalnız şunlar eksik kalır:"
      mesgul={mesgul}
      kapat={kapat}
      butonlar={[{ metin: "Google ile bağla", bas: bagla, ana: true }, { metin: "Google'sız devam et", bas: gec }]}
      altAlta
    >
      <View style={s.liste}>
        {EKSIKLER.map(({ ikon, metin }) => (
          <View key={ikon} style={s.satir}>
            <Ikon ad={ikon} boy={22} renk={RENK.vurgu} />
            <Yazi style={s.metin}>{metin}</Yazi>
          </View>
        ))}
        <Yazi boy={14} renk={RENK.soluk}>Fikrini değiştirirsen Profil sayfasından istediğin zaman bağlayabilirsin.</Yazi>
      </View>
    </UyariModal>
  );
}

const s = StyleSheet.create({
  liste: { gap: 14, marginTop: 6 },
  satir: { flexDirection: "row", alignItems: "center", gap: 14 },
  metin: { flex: 1 },
});
