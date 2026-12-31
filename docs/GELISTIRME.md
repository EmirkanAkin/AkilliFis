# Geliştirme

## Emülatörle çalıştırma
Node.js 24+ (npm 11+) ve Java 25+ gerekir.

```bash
npm install && npm install --prefix sunucu
npx firebase-tools emulators:start --only firestore,auth --project demo-akillifis
```

Ayrı bir pencerede:

```bash
EXPO_PUBLIC_EMULATOR=127.0.0.1 EXPO_PUBLIC_FIREBASE_API_KEY=demo EXPO_PUBLIC_FIREBASE_PROJECT_ID=demo-akillifis npx expo start --web
```

| Komut | İşi |
| --- | --- |
| `npm run lint` | Tip denetimi ve ESLint |
| `npm test` | Hesap, telefondaki kayıt ve sunucu testleri, güncelleme denetimi |
| `npm run test:kurallar` | Firestore kuralları, okuma hakkı ve iki telefonlu eşitleme, emülatörde |

## Nasıl çalışır?
1. Fotoğraf telefonda küçültülür (PDF olduğu gibi kalır) ve sıraya girer. Sıradaki fiş, internet varken oturum jetonuyla birlikte fiş okuma sunucusuna gider.
2. Sunucu jetonu doğrular, günlük hakkı düşer, fotoğraftaysa eğimi düzeltir ve fişi Gemini'ye satır satır okutur.
3. Ürünleri, indirimleri ve toplamı model değil kod hesaplar. Toplam tutmazsa fiş yeniden okunur.
4. Kullanıcı onaylayınca fiş telefona yazılır ve Firestore'a gönderilir. Açılışta yalnız değişen fişler indirilir.
5. Ürünler ayrıca saklanmaz; fiyat geçmişi her açılışta fişlerden hesaplanır. Ürünü adı ve paket boyu tanımlar
   ([`urunAdi.ts`](../lib/hesap/urunAdi.ts)). Adı yalnız benzeyenler kullanıcıya sorulur.
6. Kategori bütçeleri, düzenli ödemeler ve "aynı ürün mü?" cevapları profil belgesinde durur; satır satır eşitlenir.

| Klasör | İçeriği |
| --- | --- |
| [`app`](../app) | Ekranlar (Expo Router). Parantezli klasörler yalnız gruplar, adrese girmez: `(tabs)` alt menüdekiler, `(kurulum)` ilk açılış, `(fis)` fiş çekme ve düzeltme, `(butce)` bütçe ve düzenli ödemeler, `(fiyat)` ürün fiyatları, `(ayarlar)` ad ve gizlilik |
| [`components`](../components) | Parçalar: `ortak` (menü, düğme, pencere), `fis` (fiş kâğıdı ve satırları), `fiyat` (ürün fiyatları), `odeme` (düzenli ödemeler), `giris` (ilk açılış) |
| [`lib/hesap`](../lib/hesap) | Yalnız hesap: para, tarih, istatistik, fiyat geçmişi ([`fiyat.ts`](../lib/hesap/fiyat.ts)), düzenli ödemeler ([`odeme.ts`](../lib/hesap/odeme.ts)), kategori ve mağaza hatırlama ([`hatirla.ts`](../lib/hesap/hatirla.ts)) |
| [`lib/fis`](../lib/fis) | Bekleyen fişler ([`cekimler.ts`](../lib/fis/cekimler.ts)): kuyruk ([`kuyruk.ts`](../lib/fis/kuyruk.ts)), sırayla okuma ([`okuyucu.ts`](../lib/fis/okuyucu.ts)) ve dosyalar ([`dosya.ts`](../lib/fis/dosya.ts)) |
| [`lib/veri`](../lib/veri) | Durum (Zustand), telefondaki kayıt ([`kayit.ts`](../lib/veri/kayit.ts)), Firebase, oturum ve eşitleme ([`esitle.ts`](../lib/veri/esitle.ts), [`ayarlar.ts`](../lib/veri/ayarlar.ts)) |
| [`lib/arayuz`](../lib/arayuz) | Renkler ve yazı tipleri ([`tema.ts`](../lib/arayuz/tema.ts)), ikonlar, ekranların ortak kancaları |
| [`eklentiler`](../eklentiler) | Derleme sırasında çalışanlar: `yedek.js` fotoğrafları telefonun Google yedeğinden çıkarır, `decode-uri.js` paketteki bir kütüphanenin yerine geçer |
| [`scripts`](../scripts) | Telefon güncellemesi gönderme ve yeni APK gerekip gerekmediğinin denetimi |
| [`tests`](../tests) | `birim` hesap ve kayıt, `emulator` Firestore emülatörü isteyenler, `yardimci` ikisinin ortak parçaları |
| [`assets`](../assets) | Yazı tipi ve simgeler. `logo` içindeki SVG'ler asıl çizimdir (`simge-kucuk.svg` en küçük boylar için); `images` içindeki PNG'ler onlardan üretilir |
| [`sunucu`](../sunucu) | Vercel'de çalışan fiş okuma işlevi ve kendi testleri |
| [`firebase`](../firebase) | Kimin neyi okuyup yazabileceği |

## Kendi sunucunu kurma
1. `sunucu` klasörünü Vercel'e kök dizin olarak ekle, `GEMINI_API_KEY` ve `FIREBASE_PROJECT_ID` değişkenlerini gir.
   Google Cloud'da yalnız "Cloud Datastore User" yetkisi olan bir servis hesabı aç, JSON anahtarını `FIREBASE_SERVIS_HESABI` değişkenine yapıştır. Günlük okuma sayaçlarını sunucu bununla yazar.
2. Sunucunun adresini uygulamada `EXPO_PUBLIC_API_URL` yap.
3. Firestore kurallarını ve dizinini `firebase deploy --only firestore` ile yükle. Okuma sınırları `sunucu/lib/hak.js` içindedir. Kurallar
   sayaçlara kullanıcıların yazmasını engeller; bu yüzden önce servis hesabı tanımlı sunucuyu, sonra kuralları yükle, yoksa fiş okunmaz.
4. Google düğmesi `EXPO_PUBLIC_GOOGLE_CLIENT_ID` yazılınca görünür.

Gemini anahtarını asla `EXPO_PUBLIC_` ile başlatma; o değişkenler APK'nın içinden okunabilir.

## Yeni sürüm
- **Ekran ya da davranış değiştiyse:** `package.json` ve `app.json` sürümünü artır (Profil'de bu yazar), commit et, `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama
  içinden alır.
- **Telefona kurulan bir parça değiştiyse** (`npm test` bunu söyler): `app.json` içindeki `runtimeVersion` değerini bir
  artır, `node scripts/apk-imza.mjs --yaz` ve `eas build -p android --profile preview` çalıştır, APK adresini, inen
  dosyanın parmak izini (`sha256sum AkilliFis.apk`) ve aynı `runtime` değerini `release.json` dosyasına yaz, `v2.3.0` gibi bir etiket gönder.
