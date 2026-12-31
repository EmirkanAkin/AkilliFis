const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const guvenliCozucu = path.join(__dirname, "eklentiler/decode-uri.js");
config.resolver.resolveRequest = (baglam, ad, platform) =>
  ad === "decode-uri-component" ? { type: "sourceFile", filePath: guvenliCozucu } : baglam.resolveRequest(baglam, ad, platform);

module.exports = config;
