import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { yuzdeYaz, type Alis, type Urun, type Zam } from "@/lib/hesap/fiyat";
import { paraYaz, type Birim } from "@/lib/hesap/para";
import { gunAy } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { KategoriTasi } from "@/components/fis/Satirlar";
import { Tutar, Yazi, titret } from "@/components/ortak/arayuz";

const BIRIM_EKI: Record<Birim, string> = { adet: "", kg: "/kg", lt: "/litre" };
/** "45,90" ya da "45,90/kg" */
export const birimFiyatYaz = (a: Alis) => `${paraYaz(a.birimFiyat)}${BIRIM_EKI[a.birim]}`;

/** Fiyatı artan ürün: nereden nereye, ne kadar. */
export const ZamSatiri = memo(function ZamSatiri({ zam, ac }: { zam: Zam; ac: (id: string) => void }) {
  const { urun, onceki, fark, yuzde } = zam;
  const [simdi] = urun.alislar;
  return (
    <Pressable accessibilityRole="button" onPress={() => { titret(); ac(urun.id); }} style={({ pressed }) => [s.satir, pressed && s.basili]}>
      <KategoriTasi kategori={urun.kategori} />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="kalin" numberOfLines={1}>{urun.ad}</Yazi>
        <Yazi boy={14} renk={RENK.soluk} numberOfLines={2}>{simdi.magaza}, {birimFiyatYaz(onceki)} → {birimFiyatYaz(simdi)}</Yazi>
      </View>
      <View style={s.sag}>
        <Yazi boy={16} kalin="kalin" renk={RENK.hata} style={s.rakam}>{yuzdeYaz(yuzde)}</Yazi>
        <Yazi boy={13} renk={RENK.soluk} style={s.rakam}>+{paraYaz(fark)} TL</Yazi>
      </View>
    </Pressable>
  );
});

/** Başka mağazada daha ucuza bulunan ürün. */
export const FarkSatiri = memo(function FarkSatiri({ zam, ac }: { zam: Zam; ac: (id: string) => void }) {
  const { urun, onceki, fark } = zam;
  const [simdi] = urun.alislar;
  return (
    <Pressable accessibilityRole="button" onPress={() => { titret(); ac(urun.id); }} style={({ pressed }) => [s.satir, pressed && s.basili]}>
      <KategoriTasi kategori={urun.kategori} />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="kalin" numberOfLines={1}>{urun.ad}</Yazi>
        <Yazi boy={14} renk={RENK.soluk} numberOfLines={2}>{simdi.magaza} {birimFiyatYaz(simdi)}, {onceki.magaza} {birimFiyatYaz(onceki)}</Yazi>
      </View>
      <View style={s.sag}>
        <Tutar deger={fark} />
        <Yazi boy={13} renk={RENK.soluk}>fark</Yazi>
      </View>
    </Pressable>
  );
});

/** Listelerdeki ürün: son fiyatı ve kaç kez alındığı. */
export const FiyatSatiri = memo(function FiyatSatiri({ urun, ac }: { urun: Urun; ac: (id: string) => void }) {
  const [son] = urun.alislar;
  return (
    <Pressable accessibilityRole="button" onPress={() => { titret(); ac(urun.id); }} style={({ pressed }) => [s.satir, s.cizgili, pressed && s.basili]}>
      <KategoriTasi kategori={urun.kategori} />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="kalin" numberOfLines={1}>{urun.ad}</Yazi>
        <Yazi boy={14} renk={RENK.soluk} numberOfLines={1}>{urun.alislar.length} alış, son {gunAy(son.tarih)}, {son.magaza}</Yazi>
      </View>
      <View style={s.sag}>
        <Tutar deger={son.birimFiyat} />
        {son.birim !== "adet" && <Yazi boy={13} renk={RENK.soluk}>{son.birim === "kg" ? "kilosu" : "litresi"}</Yazi>}
      </View>
    </Pressable>
  );
});

const s = StyleSheet.create({
  satir: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 66, paddingVertical: 6 },
  cizgili: { borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  basili: { opacity: 0.6 },
  esnek: { flex: 1, minWidth: 0 },
  sag: { alignItems: "flex-end" },
  rakam: { fontVariant: ["tabular-nums"] },
});
