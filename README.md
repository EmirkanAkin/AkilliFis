<div align="center">

<img src="assets/images/splash.png" width="96" alt="AkıllıFiş simgesi">

# AkıllıFiş

**Fişini çek, harcaman kendiliğinden yazılsın.**

![Android](https://img.shields.io/badge/Android-APK-5fcf86?logo=android&logoColor=white)
[![Son sürüm](https://img.shields.io/github/v/release/EmirkanAkin/AkilliFis?label=son%20s%C3%BCr%C3%BCm&color=5fcf86)](https://github.com/EmirkanAkin/AkilliFis/releases/latest)
[![Testler](https://github.com/EmirkanAkin/AkilliFis/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirkanAkin/AkilliFis/actions/workflows/ci.yml)

<img src="docs/media/ekranlar.webp" width="860" alt="Fişin çekilmesi, okunan fişin kontrolü, ana sayfa ve aylık analiz">

</div>

## Neler yapar?
- **Fişi okur:** Fotoğraf çek ya da galeriden seç; mağaza, tarih, ürünler, fiyatlar ve kategoriler dolar. Eğik ve uzun
  fişler de okunur; adet, kilo ve birim fiyat da yazılır.
- **Paylaş menüsünde durur:** Başka bir uygulamadaki fiş fotoğrafını ya da PDF faturayı AkıllıFiş'e paylaş, okusun.
- **Yanlışı yakalar:** Ürünlerin toplamı fişi tutmuyorsa hatalı fiyatı bulur, doğrusunu önerir. Kaydetmeden önce her
  satırı düzeltebilirsin.
- **Fiyatları hatırlar:** Aynı ürünü hangi markette, ne zaman, kaça aldığını tutar; zam gelenleri listeler. Aynı ürün
  olduğundan emin değilse sana sorar, cevabını unutmaz.
- **Bütçeni izler:** Bu ay ne kadar harcadığını, ne kadar kaldığını ve geçen ayın aynı gününe göre farkı gösterir.
  Kategorilere ayrı bütçe de verebilirsin.
- **Düzenli ödemeleri hatırlatır:** Kira, fatura, abonelik ve taksitlerin günü gelince ana sayfada çıkar, "Ödedim" deyince
  harcamalarına eklenir.
- **Paranın yerini gösterir:** Haftayı, ayı ve yılı öncekiyle kıyaslar, harcamayı kategorilere ayırır; geçmiş dönemlere
  de bakabilirsin.
- **Fişsiz de olur:** Fişi olmayan harcamayı elle, kuruşuna kadar yazarsın.
- **Beklemeden çekersin:** Fişleri art arda çek, arkada okunsun. İnternet yoksa telefonda durur, bağlantı gelince
  kendiliğinden okunur ve kontrol etmen için listede bekler.
- **Kayıtların senindir:** Bütün fişlerini ve ürünlerini Excel dosyası olarak alırsın.
- **Kayıt istemez:** Adını ve bütçeni yazıp başlarsın. İstersen Google hesabını bağlarsın; telefon değişse de fişlerin
  geri gelir.

## İndir
1. **[AkilliFis.apk](https://github.com/EmirkanAkin/AkilliFis/releases/latest/download/AkilliFis.apk)** dosyasını Android
   telefonuna indir ve aç. Telefon "bilinmeyen kaynak" izni ister.
2. Adını ve aylık bütçeni yaz.
3. Alttaki yeşil düğmeye bas, fişini çek.

Güncellemeler uygulamanın içinden gelir: "Güncelleme hazır" çıkınca **Güncelle** demen yeter, yeniden APK indirmezsin.
Elle bakmak için **Profil** içindeki **Sürüm** satırına dokun.
Ara sıra yeni APK gerekir (3.0.0 böyle); uygulama bunu söyler. Eskisini silmeden üzerine kur, kayıtların yerinde kalır.

## Görünüm
| Harcamalar | Fiyat geçmişi | Düzenli ödemeler | Kategori bütçeleri |
| --- | --- | --- | --- |
| <img src="docs/media/harcamalar.webp" width="200" alt="Aylara göre harcama listesi, arama ve kategori süzgeci"> | <img src="docs/media/fiyat.webp" width="200" alt="Sütün hangi markette, ne zaman, kaça alındığı"> | <img src="docs/media/odemeler.webp" width="200" alt="Kira, fatura ve abonelik günleri"> | <img src="docs/media/butceler.webp" width="200" alt="Kategori başına harcanan ve kalan"> |

## Güvenlik ve gizlilik
- Kayıtlarını yalnız sen görürsün; bunu arayüz değil, sunucudaki kurallar sağlar.
- Fotoğraf ve PDF sunucuda saklanmaz, yalnız okunmak için Google Gemini'ye gönderilir; Google hizmetini geliştirmek için inceleyebilir.
  İstemiyorsan harcamayı elle ekle. Gemini anahtarı uygulamada değil, sunucudadır.
- Fişi kaydedince fotoğrafı telefondan da silinir. İstersen Profil'den saklamayı açarsın; o zaman yalnız telefonunda
  durur, telefonun Google yedeğine de girmez.
- Günde 40 fiş okutabilirsin, hak gece yarısı yenilenir; okunamayan fiş haktan düşmez. Bütün kullanıcıların toplamı günde 500 fiştir.
- **Bütün verilerimi sil** fişlerini, bütçelerini, düzenli ödemelerini, profilini, bize yazdıklarını ve
  hesabını hem telefondan hem buluttan siler; geriye yalnız adsız bir okuma sayısı kalır.
- Google hesabı bağlamadıysan uygulamayı silince kayıtların geri gelmez. Bağlarsan Google adın ve e-postan Firebase
  hesabında durur.

## Geliştirme
React Native (Expo 58), Firebase ve Vercel'de küçük bir sunucu. Firebase hesabı gerekmez, emülatörle çalışır
(Node.js 24+, Java 25+).

```bash
git clone https://github.com/EmirkanAkin/AkilliFis.git
cd AkilliFis
npm install && npm install --prefix sunucu
npm test                            # testler
npm run lint                        # tip denetimi ve ESLint
```

Uygulamayı açma, kodun haritası, kendi sunucunu kurma ve yeni sürüm: [docs/GELISTIRME.md](docs/GELISTIRME.md)

## Lisans
[MIT](LICENSE) · [Değişiklikler](CHANGELOG.md) · Yazar: [EmirkanAkin](https://github.com/EmirkanAkin)
