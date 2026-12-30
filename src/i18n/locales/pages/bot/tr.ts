import type { BotPageContent } from "./en";

export const botPageTr: BotPageContent = {
  apis: {
    heading: "Herkese açık API'ler",
    intro:
      "Bazı hizmetler aynı bilgileri herkese açık bir API ile sunar. X, npm ve CoinGecko bağlantılarında ve Coinbase'in hisse logolarında Hey sayfa açmaz, bu API'yi çağırır. Bu çağrılar robots.txt'e değil, her API'nin kendi koşullarına uyar ve şu adı taşır:"
  },
  contact: {
    afterLink:
      " adresine yazın. HeyBot sitenizde sorun çıkarıyorsa sayfanın adresini ve saati bildirin, inceleyelim.",
    beforeLink: "",
    heading: "Sorular"
  },
  control: {
    allow: "Başka robotlara kapalı bir sitede izin vermek için:",
    block: "Engellemek için:",
    firewall:
      "robots.txt izin verdiği hâlde bir güvenlik duvarı HeyBot'u durduruyorsa adına ya da, daha güvenlisi, imzasına izin verin.",
    heading: "Nasıl engellenir, nasıl izin verilir",
    intro:
      "HeyBot bir sayfayı açmadan önce robots.txt dosyanızı okur. HeyBot adına yazılmış kurallara uyar. Böyle bir bölüm yoksa herkes için (*) yazılmış kurallara uyar. Bir değişikliği en geç bir gün içinde fark eder.",
    outro:
      "Kapalı bir sayfanın bağlantısı Hey'de yine çalışır, yalnızca önizlemesi olmaz."
  },
  copyLabel: "Kopyala",
  identity: {
    heading: "Nasıl tanınır",
    name: "Bir sayfa için attığı her istek şu adı taşır:",
    outro:
      "Cloudflare anahtarı onayladıktan sonra bir sayfa için atılan her istek imzalanır. Lütfen IP adresine göre karar vermeyin, adreslerimiz değişebilir.",
    signature:
      "Bir adı herkes kopyalayabilir. Bu yüzden HeyBot'un bir imza anahtarı var. Web Bot Auth kullanır: HTTP Message Signatures (RFC 9421) ve Ed25519. Açık anahtar burada:"
  },
  limits: {
    heading: "Ne yapmaz",
    items: [
      "Arama dizini oluşturmaz, yapay zekâ eğitmek için metin toplamaz.",
      "Sayfadaki kodu çalıştırmaz, form doldurmaz, oturum açmaz.",
      "Kendini tarayıcı ya da insan gibi göstermez, robot denetimlerini çözmez. Sayfa onu geri çevirirse o sayfayı yalnızca sitenin programlar için yayımladığı yerlerde arar: akışında (/feed/ veya /rss) ve WordPress oEmbed adresinde."
    ]
  },
  metaDescription:
    "HeyBot, önizleme göstermek için Hey'de paylaşılan bağlantıları okur. Nasıl tanınır, nasıl izin verilir, nasıl engellenir.",
  pageTitle: "HeyBot • Hey",
  subtitle:
    "Gönderide önizleme görünsün diye Hey'de paylaşılan bağlantıları okuyan robot.",
  title: "HeyBot",
  updatedAt: "23 Aralık 2026",
  updatedLabel: "Güncellendi",
  visits: {
    heading: "Ne sıklıkta gelir",
    items: [
      "Hey bir kartı bir gün saklar. Gönderiyi kaç kişi görürse görsün, bu her bağlantı için günde yaklaşık bir ziyaret demektir.",
      "Sayfa okunamadıysa HeyBot birkaç dakika sonra, yalnızca biri gönderiye baktığında yeniden dener.",
      "robots.txt dosyanızı günde yaklaşık bir kez okur. Dosya bekleme süresi istiyorsa (Crawl-delay) HeyBot ona uyar."
    ]
  },
  what: {
    heading: "Ne yapar",
    paragraphs: [
      "Biri Hey'de gönderisine bağlantı koyduğunda HeyBot o sayfayı açar ve dört bilgi alır: başlık, açıklama, sitenin adı ve görselinin adresi. Hey bunları gönderinin altında bir kart olarak gösterir, kart da sizin sayfanıza götürür.",
      "HeyBot'u Hey kendi sunucusunda çalıştırır. HeyBot, gönderilere konan adresleri açar, sayfada bulduğu bağlantıları izlemez. Site bir oEmbed adresi sunuyorsa ona da sorar. İsteklerinde, gönderiyi kimin paylaştığı ya da okuduğu yazmaz."
    ]
  }
};
