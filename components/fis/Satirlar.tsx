import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";

import { kategoriAdi, kategoriStili } from "@/lib/hesap/kategoriler";
import { miktarMetni, type Miktar } from "@/lib/hesap/para";
import { gunAy } from "@/lib/hesap/tarih";
import { karistir, RENK } from "@/lib/arayuz/tema";
import type { Fis } from "@/lib/veri/useStore";
import { Tutar, Yazi, titret } from "@/components/ortak/arayuz";
import { Ikon } from "@/components/ortak/Ikon";

/** Kategorinin renkli karesi. Kâğıtta dolu, koyu zeminde kısık renkle çizilir. */
export function KategoriTasi({ kategori, boy = 44, kagitta }: { kategori?: string; boy?: number; kagitta?: boolean }) {
  const { renk, ikon } = kategoriStili(kategori);
  return (
    <View style={[s.tas, { width: boy, height: boy, borderRadius: Math.round(boy * 0.32), backgroundColor: kagitta ? renk : karistir(renk, RENK.zemin, 0.24) }]}>
      <Ikon ad={ikon} boy={Math.round(boy * 0.52)} renk={kagitta ? RENK.vurguUstu : renk} />
    </View>
  );
}

/** `bulunan`: aramada eşleşen ürün; kategorinin yerinde yazar. */
interface FisOzellik { fis: Fis; bulunan?: string; ac: (id: string) => void; sil: (id: string) => void; cizgili?: boolean; /** Gün başlığının altında tarih yinelenmez. */ tarihsiz?: boolean }
/** Basılı tutmanın ekran okuyucudaki karşılığı: eylemler menüsünde "Sil". */
const SIL_EYLEMI = [{ name: "sil", label: "Sil" }];
/** Listelerdeki harcama satırı. Basılı tutunca silmeyi sorar. */
export const FisSatiri = memo(function FisSatiri({ fis, bulunan, ac, sil, cizgili, tarihsiz }: FisOzellik) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => { titret(); ac(fis.id); }}
      accessibilityActions={SIL_EYLEMI}
      onAccessibilityAction={() => sil(fis.id)}
      onLongPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {}); sil(fis.id); }}
      style={({ pressed }) => [s.satir, cizgili && s.cizgili, pressed && s.basili]}
    >
      <KategoriTasi kategori={fis.kategori} />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="kalin" numberOfLines={1}>{fis.magaza_adi || "Mağaza adı yok"}</Yazi>
        <Yazi boy={14} renk={RENK.soluk} numberOfLines={1}>{bulunan ?? kategoriAdi(fis.kategori)}{tarihsiz ? "" : `, ${gunAy(fis.tarih)}`}</Yazi>
      </View>
      <Tutar deger={fis.toplam_tutar} />
    </Pressable>
  );
});

interface UrunOzellik extends Miktar { ad: string; kategori?: string; fiyat: number | string; okunamadi?: boolean; bas?: () => void }
/** Fiş kâğıdındaki ürün satırı. */
export function UrunSatiri({ ad, kategori, fiyat, okunamadi, bas, ...miktar }: UrunOzellik) {
  return (
    <Pressable accessibilityRole={bas ? "button" : undefined} disabled={!bas} onPress={() => { titret(); bas?.(); }} style={({ pressed }) => [s.urun, pressed && s.basili]}>
      <KategoriTasi kategori={kategori} boy={36} kagitta />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="kalin" renk={RENK.murekkep} numberOfLines={2} style={s.siki}>{ad}</Yazi>
        <Yazi boy={13} renk={RENK.murekkepSoluk}>{[miktarMetni(miktar), kategoriAdi(kategori)].filter(Boolean).join(", ")}</Yazi>
      </View>
      {okunamadi ? <Yazi kalin="kalin" renk={RENK.kagitHata}>Fiyatı yaz</Yazi> : <Tutar deger={fiyat} renk={RENK.murekkep} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  tas: { alignItems: "center", justifyContent: "center" },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  satir: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 66 },
  cizgili: { borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  urun: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 6 },
  siki: { lineHeight: 20 },
});
