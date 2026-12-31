import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet } from "react-native";

import { gunAyYil } from "@/lib/hesap/tarih";
import { RENK } from "@/lib/arayuz/tema";
import { AltPencere } from "@/components/ortak/AltPencere";
import { Dugme, Girdi, SecimKutusu, Yazi } from "@/components/ortak/arayuz";
import { KategoriSecici } from "./KategoriSecici";
import { KategoriTasi } from "./Satirlar";
import { TakvimModal } from "@/components/ortak/TakvimModal";

export interface Bilgi { magaza: string; tarih: string; kategori: string }

/** Fişin mağazasını, tarihini ve kategorisini düzeltir. Açıkken çizilir; bu yüzden her açılışta güncel bilgiyle başlar. */
export function FisBilgisi({ bilgi, kaydet, kapat }: { bilgi: Bilgi; kaydet: (b: Bilgi) => void; kapat: () => void }) {
  const [b, setB] = useState(bilgi);
  const [secim, setSecim] = useState<"tarih" | "kategori" | null>(null);
  const gecerli = b.magaza.trim() !== "";
  const ac = (hangi: "tarih" | "kategori") => { Keyboard.dismiss(); setSecim(hangi); };
  return (
    <>
      <AltPencere acik baslik="Fişin bilgileri" kapat={kapat}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.ic}>
          <Girdi etiket="Mağaza" value={b.magaza} onChangeText={(magaza) => setB((x) => ({ ...x, magaza }))} autoFocus={!b.magaza} autoCapitalize="words" maxLength={80} placeholder="Örn. Migros" returnKeyType="done" />
          <SecimKutusu etiket="Tarih" bas={() => ac("tarih")}>
            <Yazi boy={16} kalin="orta" renk={b.tarih ? RENK.yazi : RENK.soluk}>{b.tarih ? gunAyYil(b.tarih) : "Tarih seç"}</Yazi>
          </SecimKutusu>
          <SecimKutusu etiket="Kategori" bas={() => ac("kategori")}>
            <KategoriTasi kategori={b.kategori} boy={32} />
            <Yazi boy={16} kalin="orta">{b.kategori}</Yazi>
          </SecimKutusu>
          <Dugme metin="Tamam" tur="vurgu" boy="buyuk" pasif={!gecerli} bas={() => { kaydet({ ...b, magaza: b.magaza.trim() }); kapat(); }} />
        </ScrollView>
      </AltPencere>
      <TakvimModal acik={secim === "tarih"} tarih={b.tarih} sec={(tarih) => setB((x) => ({ ...x, tarih }))} kapat={() => setSecim(null)} />
      <KategoriSecici acik={secim === "kategori"} baslik="Fişin kategorisi" secili={b.kategori} sec={(kategori) => setB((x) => ({ ...x, kategori }))} kapat={() => setSecim(null)} />
    </>
  );
}

const s = StyleSheet.create({ ic: { gap: 16, paddingBottom: 4 } });
