<div align="center">

<img src="assets/images/splash.png" width="96" alt="AkıllıFiş simgesi">

# AkıllıFiş

**Fişini çek, harcaman kendiliğinden yazılsın.**

[![İndir](https://img.shields.io/github/v/release/EmirkanAkin/AkilliFis?label=indir&color=e0a02f)](https://github.com/EmirkanAkin/AkilliFis/releases/latest)
[![Testler](https://github.com/EmirkanAkin/AkilliFis/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirkanAkin/AkilliFis/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-e0a02f)](LICENSE)

<img src="docs/media/ekranlar.webp" width="860" alt="Ana sayfa, okunan fişin kontrolü, analiz ve harcama listesi">

</div>

## Neler yapar?
- **Fişi okur:** Fotoğraf çek ya da galeriden seç; mağaza, tarih, ürünler, fiyatlar ve kategoriler doldurulur. Eğik ve
  uzun fişler de okunur.
- **Kaydetmeden önce sorar:** Okunan her satırı düzeltebilirsin. Ürünlerin toplamı fişi tutmuyorsa yanlış okunan fiyatı
  bulup doğrusunu önerir; bulamazsa hangi toplamın yazılacağını sen seçersin.
- **Bütçeyi izler:** Aylık bütçenin ne kadarını harcadığını ve geçen ayın aynı gününe göre farkı gösterir.
- **Karşılaştırır:** Bu haftayı, ayı ve yılı öncekiyle aynı güne kadar kıyaslar, paranın hangi kategoriye gittiğini gösterir.
- **Elle de eklenir:** Fişi olmayan harcamayı kuruşuna kadar yazarsın.
- **İnternetsiz çalışır:** Fiş önce telefona yazılır, bağlantı gelince buluta gönderilir.
- **Kayıt istemez:** Adını ve bütçeni yazıp başlarsın. Google hesabı isteğe bağlıdır, bağlamazsan neyin
  eksik kalacağını uygulama söyler. Bağlarsan telefon değişse de fişlerin geri gelir.

## Kurulum
Android için [AkilliFis.apk](https://github.com/EmirkanAkin/AkilliFis/releases/latest/download/AkilliFis.apk) dosyasını
indir ve aç. Telefon "bilinmeyen kaynak" izni ister. Dosyayı
[SHA256SUMS.txt](https://github.com/EmirkanAkin/AkilliFis/releases/latest/download/SHA256SUMS.txt) ile doğrulayabilirsin.

Sonraki yenilikler uygulamanın içinden gelir: "Güncelleme hazır" çıkınca **Güncelle** demen yeter, APK indirmezsin.

> **1.x kullananlar:** Eski sürüm yeni sunucu kurallarıyla tam çalışmaz. Yeni APK'yı eskisini silmeden üzerine kur;
> kayıtların yerinde kalır.

## Nasıl çalışır?
1. Fotoğraf telefonda küçültülür ve oturum jetonuyla birlikte fiş okuma sunucusuna gider.
2. Sunucu jetonu doğrular, günlük hakkı düşer, fotoğraftaki eğimi düzeltir ve fişi Gemini'ye satır satır okutur.
3. Ürünleri, indirimleri ve toplamı model değil kod hesaplar. Toplam tutmazsa fiş yeniden okunur.
4. Sen onaylayınca fiş telefona yazılır ve Firestore'a gönderilir. Açılışta yalnız değişen fişler indirilir.

| Klasör | İçeriği |
| --- | --- |
| [`app`](app) | Ekranlar (Expo Router, React Native 0.81) |
| [`components`](components) | Ortak parçalar: fiş kâğıdı, menü, düğmeler, pencereler |
| [`lib`](lib) | Renkler ([`tema.ts`](lib/tema.ts)); para, tarih ve istatistik hesapları; kayıt defteri ([`kayit.ts`](lib/kayit.ts)) ve eşitleme ([`esitle.ts`](lib/esitle.ts)) |
| [`store`](store) | Zustand durumu ve telefondaki kayıt |
| [`sunucu`](sunucu) | Vercel'de çalışan fiş okuma işlevi |
| [`firestore.rules`](firestore.rules) | Kimin neyi okuyup yazabileceği |

## Güvenlik ve gizlilik
- Kayıtlarını yalnız sen görürsün; bunu arayüz değil, sunucudaki kurallar sağlar.
- Gemini anahtarı uygulamada bulunmaz. İstem ve model sunucudadır; uygulama yalnız fotoğraf yollayabilir.
- Fotoğraf sunucuda saklanmaz, ancak okunmak üzere Google Gemini'ye gönderilir. Bunu istemiyorsan harcamayı elle ekle.
- Günde 40 fiş okutulabilir; okunamayan fişin hakkı geri verilir. Kötüye kullanıma karşı bütün kullanıcıların toplamı da
  günde 500 ile sınırlıdır.
- **Bütün verilerimi sil** fişlerini, ürünlerini, profilini, bize yazdıklarını ve hesabını hem telefondan hem buluttan siler.
  Google bağlıysa önce hesabını seçmeni ister. Geriye yalnız adsız bir okuma sayısı kalır.
- Google hesabı bağlamadıysan uygulamayı silince kayıtlarına yeniden ulaşamazsın. Bağlarsan Firebase hesabında Google
  adın ve e-postan da durur.

## Geliştirme
Node.js 24+ (npm 11+) gerekir. Yerelde Firebase hesabı gerekmez, emülatörle çalışır; emülatör Java 25+ ister.

```bash
git clone https://github.com/EmirkanAkin/AkilliFis.git
cd AkilliFis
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

<details>
<summary>Yeni sürüm yayınlama</summary>

- **Ekran ya da davranış değiştiyse:** commit et, `npm run guncelle -- "Ne değişti"` çalıştır. Telefonlar uygulama içinden alır.
- **Telefona kurulan bir parça değiştiyse** (`npm test` bunu söyler): `app.json` içindeki `runtimeVersion` değerini bir artır,
  `node scripts/apk-imza.mjs --yaz` ve `eas build -p android --profile preview` çalıştır, APK adresini ve aynı `runtime`
  değerini `release.json` dosyasına yaz, `v2.3.0` gibi bir etiket gönder.

</details>

Kendi sunucunu kurmak için `sunucu` klasörünü Vercel'e kök dizin olarak ekle, `GEMINI_API_KEY` ve `FIREBASE_PROJECT_ID`
değişkenlerini gir, adresini uygulamada `EXPO_PUBLIC_API_URL` yap. Firestore kurallarını ve dizinini
`firebase deploy --only firestore` ile yükle. Google düğmesi `EXPO_PUBLIC_GOOGLE_CLIENT_ID` yazılınca görünür. Gemini anahtarını asla `EXPO_PUBLIC_` ile başlatma; o
değişkenler APK'nın içinden okunabilir.

## Lisans
[MIT](LICENSE) · Emirkan Akın
