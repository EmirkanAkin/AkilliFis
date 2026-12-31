// Bütün ekranların ortak parçaları: yazı, düğme, girdi, tutar ve sayfa düzeni.
import * as Haptics from "expo-haptics";
import { useState, type ReactNode, type Ref } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type TextProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { IkonAdi } from "@/lib/arayuz/ikonlar";
import { paraYaz } from "@/lib/hesap/para";
import { KENAR, RENK, YAZI } from "@/lib/arayuz/tema";
import { Ikon } from "./Ikon";

export const titret = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

type YaziOzellik = TextProps & { boy?: number; kalin?: keyof typeof YAZI; renk?: string };
export function Yazi({ boy = 15, kalin = "duz", renk = RENK.yazi, style, ...kalan }: YaziOzellik) {
  return <Text maxFontSizeMultiplier={EN_COK_YAZI} {...kalan} style={[{ fontFamily: YAZI[kalin], fontSize: boy, lineHeight: Math.round(boy * (boy > 20 ? 1.2 : 1.4)), color: renk }, style]} />;
}

/** Telefonun yazı boyu ayarı yazıları en çok bu kadar büyütür. */
export const EN_COK_YAZI = 1.3;
/** "1.250,50 TL": sayı büyük, birim küçük. */
export function Tutar({ deger, boy = 16, renk = RENK.yazi, hane = 2, kalin = "kalin", style }: { deger: unknown; boy?: number; renk?: string; hane?: number; kalin?: keyof typeof YAZI; style?: YaziOzellik["style"] }) {
  return (
    <Yazi boy={boy} kalin={kalin} renk={renk} numberOfLines={1} style={[s.rakam, style]}>
      {paraYaz(deger, hane)}<Text style={{ fontSize: Math.max(13, boy * 0.45), fontFamily: YAZI.orta }}> TL</Text>
    </Yazi>
  );
}

type Tur = "vurgu" | "panel" | "kalkik" | "cizgili" | "murekkep" | "kagit" | "sil";
const TURLER: Record<Tur, { zemin: string; kenar: string; yazi: string }> = {
  vurgu: { zemin: RENK.vurgu, kenar: RENK.vurgu, yazi: RENK.vurguUstu },
  panel: { zemin: RENK.panel, kenar: RENK.panel, yazi: RENK.yazi },
  /** Panelin üstünde duran düğme. */
  kalkik: { zemin: RENK.kalkik, kenar: RENK.kalkik, yazi: RENK.yazi },
  cizgili: { zemin: "transparent", kenar: RENK.cubuk, yazi: RENK.yazi },
  murekkep: { zemin: RENK.murekkep, kenar: RENK.murekkep, yazi: RENK.kagit },
  sil: { zemin: RENK.hata, kenar: RENK.hata, yazi: RENK.vurguUstu },
  kagit: { zemin: "transparent", kenar: RENK.uyariCizgi, yazi: RENK.murekkep },
};
interface DugmeOzellik { metin: string; bas: () => void; tur?: Tur; ikon?: IkonAdi; boy?: "kucuk" | "orta" | "buyuk"; pasif?: boolean; mesgul?: boolean; etiket?: string; style?: StyleProp<ViewStyle> }
const BOYLAR = { kucuk: { minHeight: 44, borderRadius: 13, paddingHorizontal: 16 }, orta: { minHeight: 52, borderRadius: 16, paddingHorizontal: 18 }, buyuk: { minHeight: 58, borderRadius: 18, paddingHorizontal: 18 } };

export function Dugme({ metin, bas, tur = "panel", ikon, boy = "orta", pasif, mesgul, etiket, style }: DugmeOzellik) {
  const t = TURLER[tur];
  const kapali = !!(pasif || mesgul);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      aria-disabled={kapali}
      aria-busy={mesgul}
      disabled={kapali}
      onPress={() => { titret(); bas(); }}
      style={({ pressed }) => [s.dugme, BOYLAR[boy], { backgroundColor: t.zemin, borderColor: t.kenar, opacity: pasif ? 0.45 : pressed ? 0.75 : 1 }, style]}
    >
      {mesgul ? <ActivityIndicator color={t.yazi} /> : (
        <>
          {ikon && <Ikon ad={ikon} boy={18} renk={t.yazi} kalinlik={2.2} />}
          <Yazi boy={boy === "buyuk" ? 17 : 15} kalin="kalin" renk={t.yazi} style={s.dugmeYazi}>{metin}</Yazi>
        </>
      )}
    </Pressable>
  );
}

export function IkonDugme({ ad, etiket, bas, renk = RENK.yazi, zemin = "transparent", pasif, style }: { ad: IkonAdi; etiket: string; bas: () => void; renk?: string; zemin?: string; pasif?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      aria-disabled={pasif}
      disabled={pasif}
      onPress={() => { titret(); bas(); }}
      style={({ pressed }) => [s.ikonDugme, { backgroundColor: zemin, opacity: pasif ? 0.4 : pressed ? 0.6 : 1 }, style]}
    >
      <Ikon ad={ad} boy={22} renk={renk} kalinlik={2} />
    </Pressable>
  );
}

type GirdiOzellik = TextInputProps & { etiket: string; etiketGizli?: boolean; hatali?: boolean; birim?: string; kutu?: StyleProp<ViewStyle>; ref?: Ref<TextInputInstance> };
/** Etiketi üstünde duran yazı kutusu; yazarken kenarı parlar. */
export function Girdi({ etiket, etiketGizli, hatali, birim, kutu, style, ...kalan }: GirdiOzellik) {
  const [odakta, setOdakta] = useState(false);
  return (
    <View style={[s.grup, kutu]}>
      {!etiketGizli && <Yazi boy={14} kalin="orta" renk={RENK.soluk}>{etiket}</Yazi>}
      <View style={[s.girdiKutu, { borderColor: odakta ? RENK.vurgu : hatali ? RENK.hata : RENK.cizgi }]}>
        <TextInput
          accessibilityLabel={etiket}
          placeholderTextColor={RENK.soluk}
          cursorColor={RENK.vurgu}
          selectionColor={RENK.cubuk}
          maxFontSizeMultiplier={EN_COK_YAZI}
          {...kalan}
          onFocus={(e) => { setOdakta(true); kalan.onFocus?.(e); }}
          onBlur={(e) => { setOdakta(false); kalan.onBlur?.(e); }}
          style={[s.girdi, style]}
        />
        {birim && <Yazi kalin="kalin" renk={RENK.soluk}>{birim}</Yazi>}
      </View>
    </View>
  );
}

/** Yan yana birkaç seçenekten biri. `dar`: girdinin yanında durur, satırı doldurmaz. */
export function Secenekler<T extends string>({ secenekler, secili, sec, dar }: { secenekler: readonly (readonly [T, string])[]; secili: T; sec: (id: T) => void; dar?: boolean }) {
  return (
    <View style={[s.secenekler, dar && s.seceneklerDar]}>
      {secenekler.map(([id, ad]) => (
        <Pressable key={id} accessibilityRole="radio" aria-checked={id === secili} onPress={() => { titret(); sec(id); }} style={[s.secenek, dar && s.secenekDar, id === secili && s.secenekSecili]}>
          <Yazi boy={dar ? 14 : 15} kalin="kalin" renk={id === secili ? RENK.vurguUstu : RENK.soluk}>{ad}</Yazi>
        </Pressable>
      ))}
    </View>
  );
}

/** Listelerin üstündeki arama satırı. */
export function AramaKutusu({ etiket, deger, yaz }: { etiket: string; deger: string; yaz: (metin: string) => void }) {
  return (
    <View style={s.arama}>
      <Ikon ad="ara" renk={RENK.soluk} />
      <TextInput accessibilityLabel={etiket} style={s.aramaGirdi} placeholder={etiket} placeholderTextColor={RENK.soluk} cursorColor={RENK.vurgu} selectionColor={RENK.cubuk} value={deger} onChangeText={yaz} returnKeyType="search" />
      {deger !== "" && <IkonDugme ad="kapat" etiket="Aramayı temizle" bas={() => yaz("")} renk={RENK.soluk} style={s.aramaTemizle} />}
    </View>
  );
}

/** Basınca seçim açan satır: girdiyle aynı görünür. */
export function SecimKutusu({ etiket, bas, children }: { etiket: string; bas: () => void; children: ReactNode }) {
  return (
    <View style={s.grup}>
      <Yazi boy={14} kalin="orta" renk={RENK.soluk}>{etiket}</Yazi>
      <Pressable accessibilityRole="button" onPress={() => { titret(); bas(); }} style={({ pressed }) => [s.girdiKutu, s.secim, { borderColor: RENK.cizgi, opacity: pressed ? 0.7 : 1 }]}>
        <View style={s.secimIc}>{children}</View>
        <Ikon ad="asagi" boy={18} renk={RENK.soluk} />
      </Pressable>
    </View>
  );
}

/** Alt sayfaların başlığı: solda geri, sağda isteğe bağlı düğme. */
export function UstBar({ baslik, geri, ikon = "sol", sag }: { baslik: string; geri: () => void; ikon?: "sol" | "kapat"; sag?: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[s.ustBar, { paddingTop: top + 10 }]}>
      <IkonDugme ad={ikon} etiket={ikon === "sol" ? "Geri" : "Kapat"} bas={geri} />
      <Yazi boy={22} kalin="kalin" accessibilityRole="header" style={s.esnek}>{baslik}</Yazi>
      {sag}
    </View>
  );
}

export const Yukleniyor = () => <View style={s.orta}><ActivityIndicator size="large" color={RENK.vurgu} /></View>;

/** Listesi boş ekranın ortasındaki açıklama ve düğme. */
export function BosDurum({ baslik, metin, children }: { baslik: string; metin: string; children?: ReactNode }) {
  return (
    <View style={s.bos}>
      <Yazi boy={24} kalin="baslik" style={s.ortala}>{baslik}</Yazi>
      <Yazi boy={16} renk={RENK.soluk} style={s.ortala}>{metin}</Yazi>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  rakam: { fontVariant: ["tabular-nums"] },
  dugme: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, paddingVertical: 8 },
  dugmeYazi: { flexShrink: 1, textAlign: "center" },
  ikonDugme: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  grup: { gap: 7 },
  girdiKutu: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 16, backgroundColor: RENK.panel },
  girdi: { flex: 1, minWidth: 0, minHeight: 50, paddingVertical: 0, color: RENK.yazi, fontFamily: YAZI.orta, fontSize: 16 },
  secenekler: { flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: RENK.panel },
  seceneklerDar: { height: 54, padding: 5 },
  secenek: { flex: 1, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  secenekDar: { flex: 0, minWidth: 54, paddingHorizontal: 8 },
  secenekSecili: { backgroundColor: RENK.yazi },
  arama: { flexDirection: "row", alignItems: "center", gap: 12, height: 52, paddingLeft: 16, borderRadius: 16, backgroundColor: RENK.panel },
  aramaGirdi: { flex: 1, minWidth: 0, height: 52, paddingVertical: 0, color: RENK.yazi, fontFamily: YAZI.duz, fontSize: 16 },
  aramaTemizle: { marginLeft: -12 },
  secim: { justifyContent: "space-between" },
  secimIc: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  ustBar: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 8, paddingRight: KENAR - 8, paddingBottom: 10 },
  esnek: { flex: 1 },
  orta: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: RENK.zemin },
  bos: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 32, paddingHorizontal: 12 },
  ortala: { textAlign: "center" },
});
