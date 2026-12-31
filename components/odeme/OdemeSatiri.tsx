import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";

import { gunMetni, kalanTaksit, type Siradaki } from "@/lib/hesap/odeme";
import { paraKisa } from "@/lib/hesap/para";
import { RENK } from "@/lib/arayuz/tema";
import { odendi } from "@/lib/veri/islemler";
import { KategoriTasi } from "@/components/fis/Satirlar";
import { Dugme, Yazi, titret } from "@/components/ortak/arayuz";
import { odemeTarihi } from "./OdemeOnayi";

/** Düzenli ödeme satırı. `ode`: tutarı sormak gerekince çağrılır; verilmezse "Ödedim" düğmesi görünmez. */
export function OdemeSatiri({ siradaki, bas, ode }: { siradaki: Siradaki; bas: () => void; ode?: () => void }) {
  const { id, odeme, gun, kalanGun } = siradaki;
  const taksit = kalanTaksit(odeme);
  const odedim = () => {
    if (!odeme.tutar) return ode!();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    odendi(id, gun, odeme.tutar, odemeTarihi(siradaki));
  };
  return (
    <View style={s.satir}>
      <Pressable accessibilityRole="button" onPress={() => { titret(); bas(); }} style={({ pressed }) => [s.sol, pressed && s.basili]}>
        <KategoriTasi kategori={odeme.kategori} />
        <View style={s.esnek}>
          <Yazi boy={16} kalin="kalin" numberOfLines={1}>{odeme.ad}</Yazi>
          <Yazi boy={14} renk={kalanGun < 0 ? RENK.hata : RENK.soluk} numberOfLines={2}>{gunMetni(siradaki)}{odeme.siklik === "yil" ? ", yılda bir" : taksit === 1 ? ", son taksit" : taksit ? `, ${taksit} taksit kaldı` : ""}</Yazi>
        </View>
        <Yazi kalin="kalin" renk={odeme.tutar ? RENK.yazi : RENK.soluk}>{odeme.tutar ? `${paraKisa(odeme.tutar)} TL` : "Değişiyor"}</Yazi>
      </Pressable>
      {ode && <Dugme metin="Ödedim" tur="kalkik" boy="kucuk" etiket={`${odeme.ad}: ödedim`} bas={odedim} />}
    </View>
  );
}

const s = StyleSheet.create({
  satir: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 66 },
  sol: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60 },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
});
