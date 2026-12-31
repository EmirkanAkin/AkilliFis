import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { RENK } from "@/lib/arayuz/tema";
import { fotoPaylas, pdfAc } from "@/lib/fis/dosya";
import type { Foto } from "@/lib/fis/kuyruk";
import { Yazi, titret } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";

/** Fişin küçük fotoğrafı; dokununca büyür. PDF telefondaki okuyucuda açılır. */
export function FisFotosu({ foto, nerede }: { foto: Foto; nerede: { cekim: string } | { fis: string } }) {
  const router = useRouter();
  const [oran, setOran] = useState(0.7);
  const ac = () => {
    titret();
    if (foto.pdf) pdfAc(foto).catch(() => fotoPaylas(foto)).catch(() => {}); // PDF okuyucu yoksa paylaşma penceresi açılır
    else router.push({ pathname: "/foto", params: nerede });
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={foto.pdf ? `${foto.pdf} dosyasını aç` : "Fişin fotoğrafını büyüt"} onPress={ac} style={({ pressed }) => [s.kutu, foto.pdf ? s.pdf : s.foto, pressed && s.basili]}>
      {foto.pdf ? <Ikon ad="liste" boy={24} renk={RENK.soluk} /> : <Image source={{ uri: foto.uri }} onLoad={({ nativeEvent: { source } }) => { if (source?.width) setOran(source.width / source.height); }} style={[s.gorsel, { aspectRatio: oran }]} />}
      {foto.pdf && <Yazi kalin="orta" numberOfLines={1} style={s.ad}>{foto.pdf}</Yazi>}
      <View style={[s.etiket, !foto.pdf && s.kosede]}><Yazi boy={13} kalin="kalin">{foto.pdf ? "Aç" : "Büyüt"}</Yazi></View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 18, overflow: "hidden", backgroundColor: RENK.panel },
  foto: { height: 110 },
  /** Fişin üstü görünür: mağaza ve tarih orada yazar. */
  gorsel: { position: "absolute", top: 0, left: 0, right: 0 },
  pdf: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingLeft: 16, paddingRight: 10 },
  ad: { flex: 1, minWidth: 0 },
  etiket: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 11, backgroundColor: RENK.cizgi },
  kosede: { position: "absolute", right: 10, bottom: 10 },
  basili: { opacity: 0.75 },
});
