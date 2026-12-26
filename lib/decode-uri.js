// expo-router'ın kullandığı `decode-uri-component` bozuk bir bağlantıda uygulamayı dondurabiliyor
// (GHSA-vcc3-ghjq-m6fr, GHSA-qr28-fpjm-wq7f). metro.config.js onun yerine bu dosyayı bağlar: çözülemeyen metin olduğu gibi kalır.
module.exports = function decodeUriComponent(value) {
  const text = value.replace(/\+/g, ' ');
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};
