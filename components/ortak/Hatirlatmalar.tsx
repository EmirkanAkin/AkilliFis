import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { fiyatDefteri } from "@/lib/hesap/fiyat";
import type { IkonAdi } from "@/lib/arayuz/ikonlar";
import { butceDurumu } from "@/lib/hesap/istatistik";
import { yaklasanlar } from "@/lib/hesap/odeme";
import { paraYaz } from "@/lib/hesap/para";
import { RENK } from "@/lib/arayuz/tema";
import { useStore } from "@/lib/veri/useStore";
import { OdemeOnayi } from "@/components/odeme/OdemeOnayi";
import { OdemeSatiri } from "@/components/odeme/OdemeSatiri";
import { Yazi, titret } from "./arayuz";
import { Ikon } from "./Ikon";

/** Ana sayfada bakılması gerekenler: günü gelen ödeme, aşılan kategori bütçesi, zam. Hiçbiri yoksa görünmez. */
export function Hatirlatmalar() {
  const router = useRouter();
  const tumFisler = useStore((d) => d.tumFisler);
  const { duzenli, kategori_butce, kararlar } = useStore((d) => d.ayarlar);
  const [odenen, setOdenen] = useState<string | null>(null);
  const { zamlar, sorular } = useMemo(() => fiyatDefteri(tumFisler, kararlar), [tumFisler, kararlar]);
  const asilan = useMemo(() => butceDurumu(tumFisler, kategori_butce).filter((b) => b.kalan < 0), [tumFisler, kategori_butce]);
  const odemeler = yaklasanlar(duzenli);
  const onay = odemeler.find((o) => o.id === odenen);
  const soru = sorular.length ? `${sorular.length} soru cevabını bekliyor` : "";

  const satirlar: { ikon: IkonAdi; ad: string; not?: string; yol: "/butceler" | "/fiyatlar" }[] = [];
  if (asilan.length) satirlar.push({ ikon: "uyari", ad: asilan.length === 1 ? `${asilan[0].ad} bütçesi aşıldı` : `${asilan.length} kategoride bütçe aşıldı`, not: asilan.length === 1 ? `${paraYaz(-asilan[0].kalan)} TL fazla` : asilan.map((b) => b.ad).join(", "), yol: "/butceler" });
  if (zamlar.length || soru) satirlar.push({ ikon: "etiket", ad: zamlar.length ? `${zamlar.length} üründe zam var` : soru, not: zamlar.length ? soru || undefined : "Adları benzeyen ürünler aynı mı?", yol: "/fiyatlar" });
  if (!odemeler.length && !satirlar.length) return null;
  return (
    <View style={s.kutu}>
      {odemeler.map((o, i) => (
        <View key={o.id} style={(i < odemeler.length - 1 || satirlar.length > 0) && s.cizgili}>
          <OdemeSatiri siradaki={o} bas={() => setOdenen(o.id)} ode={() => setOdenen(o.id)} />
        </View>
      ))}
      {satirlar.map(({ ikon, ad, not, yol }, i) => (
        <Pressable key={yol} accessibilityRole="button" onPress={() => { titret(); router.push(yol); }} style={({ pressed }) => [s.satir, i < satirlar.length - 1 && s.cizgili, pressed && s.basili]}>
          <Ikon ad={ikon} boy={22} renk={yol === "/butceler" ? RENK.hata : RENK.soluk} />
          <View style={s.esnek}>
            <Yazi boy={16} kalin="orta">{ad}</Yazi>
            {not && <Yazi boy={13} renk={RENK.soluk} numberOfLines={1}>{not}</Yazi>}
          </View>
          <Ikon ad="sag" boy={16} renk={RENK.soluk} />
        </Pressable>
      ))}
      {onay && <OdemeOnayi siradaki={onay} kapat={() => setOdenen(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { paddingHorizontal: 16, borderRadius: 18, backgroundColor: RENK.panel },
  satir: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingVertical: 10 },
  cizgili: { borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  basili: { opacity: 0.6 },
  esnek: { flex: 1, minWidth: 0 },
});
