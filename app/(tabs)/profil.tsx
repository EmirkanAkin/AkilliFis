import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AltPencere } from "../../components/ortak/AltPencere";
import { useGuncelleme } from "../../components/ortak/Guncelleme";
import { Dugme, Girdi, Yazi, titret } from "../../components/ortak/arayuz";
import { Ikon } from "../../components/ortak/Ikon";
import { UyariModal } from "../../components/ortak/UyariModal";
import { GOOGLE_VAR, googleIleGir, googleIleOnayla, googleIzniniBirak } from "../../lib/veri/google";
import type { IkonAdi } from "../../lib/ikonlar";
import { ayOzeti } from "../../lib/istatistik";
import { excelYap } from "../../lib/tablo";
import { tarihYaz } from "../../lib/tarih";
import { saklananAdet, saklananlariTemizle, tabloPaylas } from "../../lib/veri/dosya";
import { geriBildirimGonder, herSeyiSil } from "../../lib/veri/oturum";
import { paraKisa } from "../../lib/para";
import { KENAR, MENU_YERI, RENK } from "../../lib/tema";
import { useStore } from "../../lib/veri/useStore";

const SURUM = Constants.expoConfig?.version;
const SURUM_NOTU = {
  bos: "Yenisi var mı bakmak için dokun.",
  bakiyor: "Bakılıyor…",
  iniyor: "Yeni sürüm iniyor…",
  guncel: "Güncel sürümdesin.",
  hazir: "Yenisi hazır, güncellemek için dokun.",
  apk: "Yeni sürüm çıktı, indirmek için dokun.",
  hata: "Bakılamadı, yeniden denemek için dokun.",
};

const titresim = (iyi: boolean) => Haptics.notificationAsync(iyi ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);

export default function Profil() {
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const isim = useStore((d) => d.isim);
  const butce = useStore((d) => d.butce);
  const tumFisler = useStore((d) => d.tumFisler);
  const butceSayisi = useStore((d) => Object.keys(d.ayarlar.kategori_butce).length);
  const odemeSayisi = useStore((d) => Object.keys(d.ayarlar.duzenli).length);
  const googleBagli = useStore((d) => d.googleBagli);
  const oturumDustu = useStore((d) => d.oturumDustu);
  const fotoSakla = useStore((d) => d.fotoSakla);
  const [fotoSor, setFotoSor] = useState(0);
  const [baglaniyor, setBaglaniyor] = useState(false);
  const [silmeAcik, setSilmeAcik] = useState(false);
  const [siliniyor, setSiliniyor] = useState(false);
  const [mesajAcik, setMesajAcik] = useState(false);
  const { durum: guncelleme, yeniSurum, bak, ertele } = useGuncelleme();
  const [bilgi, setBilgi] = useState<{ baslik: string; mesaj: string } | null>(null);

  const sifirla = async () => {
    setSiliniyor(true);
    try {
      if (googleBagli) {
        try {
          if (!(await googleIleOnayla())) return;
        } catch (e: any) {
          titresim(false);
          setSilmeAcik(false);
          setBilgi({ baslik: "Silinmedi", mesaj: e?.code === "auth/user-mismatch" ? "Başka bir Google hesabı seçtin. Uygulamaya bağlı olan hesabı seç." : "Google hesabın doğrulanamadı. Bağlantını kontrol edip yeniden dene." });
          return;
        }
      }
      const tamam = await herSeyiSil();
      if (googleBagli) await googleIzniniBirak();
      titresim(true);
      setSilmeAcik(false);
      router.replace({ pathname: "/ilkgiris", params: tamam ? {} : { kaldi: "1" } });
    } catch {
      titresim(false);
      setSilmeAcik(false);
      setBilgi({ baslik: "Silinemedi", mesaj: "Verilerin tamamı silinemedi. Bağlantını kontrol edip yeniden dene." });
    } finally {
      setSiliniyor(false);
    }
  };

  const saklamayiDegistir = () => {
    useStore.getState().profilYaz({ fotoSakla: !fotoSakla });
    if (fotoSakla) setFotoSor(saklananAdet());
  };
  const excelAl = async () => {
    if (!tumFisler.length) return setBilgi({ baslik: "Henüz kayıt yok", mesaj: "İlk harcamanı ekledikten sonra dosyayı buradan alabilirsin." });
    try {
      await tabloPaylas(`AkilliFis ${tarihYaz(new Date())}.xlsx`, excelYap(tumFisler));
    } catch {
      setBilgi({ baslik: "Dosya hazırlanamadı", mesaj: "Telefonunda yer kalmamış olabilir. Biraz sonra yeniden dene." });
    }
  };

  const surumeBak = async () => {
    ertele(false); // daha önce "Sonra" dendiyse güncelleme penceresi yeniden açılır
    if (guncelleme === "hazir" || guncelleme === "apk") return;
    const sonuc = await bak();
    if (sonuc === "guncel") setBilgi({ baslik: "Güncel sürümdesin", mesaj: `En yeni sürüm olan ${SURUM} telefonunda kurulu.` });
    if (sonuc === "hata") setBilgi({ baslik: "Bakılamadı", mesaj: "Yeni sürüm var mı öğrenilemedi. İnternet bağlantını kontrol edip yeniden dene." });
  };

  const googleBagla = async () => {
    setBaglaniyor(true);
    try {
      if (await googleIleGir()) setBilgi({ baslik: "Hesabın bağlandı", mesaj: "Uygulamayı silsen ya da telefon değiştirsen de aynı Google hesabıyla girince fişlerin geri gelir." });
    } catch {
      setBilgi({ baslik: "Bağlanamadı", mesaj: "Google hesabına bağlanılamadı. İnternet bağlantını kontrol edip yeniden dene." });
    } finally {
      setBaglaniyor(false);
    }
  };

  return (
    <View style={s.ekran}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.icerik, { paddingTop: top + 18, paddingBottom: bottom + MENU_YERI }]}>
        <View>
          <Yazi boy={26} kalin="baslik" accessibilityRole="header">Profil</Yazi>
          <Yazi renk={RENK.soluk} style={s.ozet}>Bu ay {ayOzeti(tumFisler).fisSayisi} fiş, toplam {tumFisler.length} fiş</Yazi>
        </View>
        <View style={s.grup}>
          <Ayar ikon="kisi" ad="Adın" deger={isim} bas={() => router.push("/isimmodal")} />
          <Ayar ikon="kart" ad="Aylık bütçe" deger={`${paraKisa(butce)} TL`} bas={() => router.push("/butcemodal")} />
          <Ayar ikon="cubuk" ad="Kategori bütçeleri" deger={butceSayisi ? String(butceSayisi) : undefined} bas={() => router.push("/butceler")} />
          <Ayar ikon="takvim" ad="Düzenli ödemeler" deger={odemeSayisi ? String(odemeSayisi) : undefined} bas={() => router.push("/duzenli")} son />
        </View>
        <View style={s.grup}>
          <Ayar ikon="galeri" ad="Fiş fotoğraflarını sakla" not="İade ve garanti için. Yalnız bu telefonda durur." acik={fotoSakla} bas={saklamayiDegistir} />
          <Ayar ikon="tablo" ad="Kayıtlarını Excel'e aktar" not="Bütün fişlerin ve ürünlerin tek dosyada." bas={excelAl} son />
        </View>
        <View style={s.grup}>
          {GOOGLE_VAR && (
            <Ayar
              ikon="hesap"
              ad={googleBagli ? "Google hesabına bağlı" : "Google hesabına bağla"}
              not={googleBagli ? "Telefon değiştirsen de fişlerin geri gelir." : "Bağlamazsan uygulamayı silince fişlerin de gider."}
              mesgul={baglaniyor}
              tamam={googleBagli}
              bas={googleBagla}
            />
          )}
          <Ayar ikon="mesaj" ad="Bize yaz" bas={() => setMesajAcik(true)} />
          <Ayar ikon="kilit" ad="Gizlilik" not="Fotoğrafın ve kayıtların nerede duruyor?" bas={() => router.push("/gizlilik")} />
          <Ayar ikon="bilgi" ad="Sürüm" deger={SURUM} not={guncelleme === "hazir" && yeniSurum ? `${yeniSurum} hazır, güncellemek için dokun.` : SURUM_NOTU[guncelleme]} mesgul={guncelleme === "bakiyor" || guncelleme === "iniyor"} bas={surumeBak} son />
        </View>
        <Pressable accessibilityRole="button" onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setSilmeAcik(true); }} style={({ pressed }) => [s.sil, pressed && s.basili]}>
          <Ikon ad="cop" boy={20} renk={RENK.hata} />
          <Yazi boy={16} kalin="kalin" renk={RENK.hata}>Bütün verilerimi sil</Yazi>
        </Pressable>
      </ScrollView>

      <UyariModal
        acik={silmeAcik}
        baslik="Her şey silinsin mi?"
        mesaj={oturumDustu ? "Google oturumun kapalı olduğu için yalnız bu telefondaki kayıtlar ve fotoğraflar silinir. Geri getirilemez. Google hesabındaki kopyayı da silmek için önce yeniden gir." : `Bütün fişlerin, bütçelerin, düzenli ödemelerin, bize yazdıkların, profilin ve hesabın silinir. Geri getirilemez.${googleBagli ? " Senin olduğundan emin olmak için Google hesabını bir kez daha seçmen istenecek." : ""}`}
        mesgul={siliniyor}
        kapat={() => setSilmeAcik(false)}
        butonlar={[{ metin: "Vazgeç", bas: () => setSilmeAcik(false) }, { metin: "Hepsini sil", bas: sifirla, ana: true, sil: true }]}
      />
      <UyariModal
        acik={fotoSor > 0}
        baslik="Saklanan fotoğraflar silinsin mi?"
        mesaj={`Bundan sonra kaydettiğin fişlerin fotoğrafı saklanmayacak. Telefonunda ${fotoSor} fotoğraf duruyor.`}
        kapat={() => setFotoSor(0)}
        butonlar={[{ metin: "Kalsın", bas: () => setFotoSor(0) }, { metin: "Sil", bas: () => { saklananlariTemizle(new Set()); setFotoSor(0); }, ana: true, sil: true }]}
      />
      <UyariModal acik={bilgi !== null} baslik={bilgi?.baslik ?? ""} mesaj={bilgi?.mesaj ?? ""} kapat={() => setBilgi(null)} butonlar={[{ metin: "Tamam", bas: () => setBilgi(null) }]} />
      <BizeYaz acik={mesajAcik} kapat={() => setMesajAcik(false)} sonuc={setBilgi} />
    </View>
  );
}

interface AyarOzellik { ikon: IkonAdi; ad: string; deger?: string; not?: string; bas?: () => void; mesgul?: boolean; tamam?: boolean; acik?: boolean; son?: boolean }
/** `acik` verilirse satır bir anahtardır. */
function Ayar({ ikon, ad, deger, not, bas, mesgul, tamam, acik, son }: AyarOzellik) {
  const basilir = !!bas && !mesgul && !tamam;
  const anahtar = acik !== undefined;
  return (
    <Pressable accessibilityRole={anahtar ? "switch" : basilir ? "button" : undefined} aria-checked={acik} disabled={!basilir} onPress={() => { titret(); bas?.(); }} style={({ pressed }) => [s.ayar, !son && s.cizgili, pressed && s.basili]}>
      <Ikon ad={ikon} boy={22} renk={RENK.soluk} />
      <View style={s.esnek}>
        <Yazi boy={16} kalin="orta">{ad}</Yazi>
        {not && <Yazi boy={13} renk={RENK.soluk}>{not}</Yazi>}
      </View>
      {deger !== undefined && <Yazi boy={16} kalin="kalin" numberOfLines={1} style={s.deger}>{deger}</Yazi>}
      {anahtar && <View pointerEvents="none" importantForAccessibility="no-hide-descendants"><Switch value={acik} trackColor={{ false: RENK.cubuk, true: RENK.vurgu }} thumbColor={RENK.yazi} /></View>}
      {anahtar ? null : mesgul ? <ActivityIndicator color={RENK.vurgu} /> : tamam ? <Ikon ad="tik" boy={20} renk={RENK.vurgu} kalinlik={2.4} /> : basilir ? <Ikon ad="sag" boy={16} renk={RENK.soluk} /> : null}
    </Pressable>
  );
}

/** Yazılanlar gönderilene kadar durur; pencere kapanıp açılsa da silinmez. */
function BizeYaz({ acik, kapat, sonuc }: { acik: boolean; kapat: () => void; sonuc: (b: { baslik: string; mesaj: string }) => void }) {
  const [baslik, setBaslik] = useState("");
  const [mesaj, setMesaj] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const gonder = async () => {
    setGonderiliyor(true);
    try {
      await geriBildirimGonder(baslik, mesaj);
      titresim(true);
      setBaslik("");
      setMesaj("");
      sonuc({ baslik: "Teşekkürler", mesaj: "Mesajın bize ulaştı." });
    } catch {
      titresim(false);
      sonuc({ baslik: "Gönderilemedi", mesaj: useStore.getState().oturumDustu ? "Mesajın duruyor. Google oturumun kapalı; yeniden girince gönder." : "Mesajın duruyor. Bağlantını kontrol edip yeniden gönder." });
    } finally {
      kapat();
      setGonderiliyor(false);
    }
  };
  return (
    <AltPencere acik={acik} baslik="Bize yaz" kapat={() => { if (!gonderiliyor) kapat(); }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.form}>
        <Girdi etiket="Konu" value={baslik} onChangeText={setBaslik} maxLength={40} placeholder="Örn. Fiş yanlış okundu" />
        <Girdi etiket="Mesajın" value={mesaj} onChangeText={setMesaj} multiline maxLength={2000} placeholder="Ne oldu, ne istersin?" textAlignVertical="top" style={s.mesaj} />
        <Dugme metin="Gönder" tur="vurgu" boy="buyuk" pasif={!baslik.trim() || !mesaj.trim()} mesgul={gonderiliyor} bas={gonder} />
      </ScrollView>
    </AltPencere>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: RENK.zemin },
  icerik: { gap: 18, paddingHorizontal: KENAR },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  ozet: { marginTop: 4 },
  grup: { paddingHorizontal: 16, borderRadius: 18, backgroundColor: RENK.panel },
  ayar: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingVertical: 10 },
  cizgili: { borderBottomWidth: 1, borderBottomColor: RENK.cizgi },
  deger: { flexShrink: 1, maxWidth: "50%" },
  sil: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 52 },
  form: { gap: 16, paddingBottom: 4 },
  mesaj: { height: 130, paddingVertical: 14 },
});
