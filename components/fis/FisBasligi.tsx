import { StyleSheet, View } from "react-native";

import { gunAyYil } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { IkonDugme, Yazi } from "@/components/ortak/arayuz";
import type { Bilgi } from "./FisBilgisi";
import { Kesik } from "./Kagit";

/** Fiş kâğıdının üstü: mağaza, tarih, kategori ve düzeltme düğmesi. */
export function FisBasligi({ bilgi, duzelt }: { bilgi: Bilgi; duzelt: () => void }) {
  return (
    <>
      <View style={s.ust}>
        <View style={s.esnek}>
          <Yazi boy={26} kalin="baslik" renk={bilgi.magaza ? RENK.murekkep : RENK.kagitHata} numberOfLines={2} accessibilityRole="header">{bilgi.magaza || "Mağaza adı yok"}</Yazi>
          <Yazi boy={14} renk={RENK.murekkepSoluk} style={s.alt}>
            {bilgi.tarih ? gunAyYil(bilgi.tarih) : <Yazi boy={14} kalin="kalin" renk={RENK.kagitHata}>Tarih yok</Yazi>}, {bilgi.kategori}
          </Yazi>
        </View>
        <IkonDugme ad="kalem" etiket="Mağaza, tarih ve kategoriyi düzelt" bas={duzelt} renk={RENK.murekkep} zemin={RENK.kagitDugme} />
      </View>
      <Kesik style={s.kesik} />
    </>
  );
}

const s = StyleSheet.create({
  ust: { flexDirection: "row", alignItems: "center", gap: 12 },
  esnek: { flex: 1, minWidth: 0 },
  alt: { marginTop: 3 },
  kesik: { marginTop: 14, marginBottom: 8 },
});
