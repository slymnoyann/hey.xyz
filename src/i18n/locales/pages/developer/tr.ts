import type { DeveloperPageContent } from "./en";

export const developerPageTr: DeveloperPageContent = {
  bot: {
    heading: "Örnek: Hey News botu",
    intro:
      "@heynews gözetimsiz bir yayıncıdır. Zamanlanmış iş RSS okur, kopyaları atlar, Sosyal Ödeme öder ve konu topluluklarına yazar. Sonuç Hey’de okunur; kimse yazmak için siteyi açmaz.",
    notes: [
      "Yaklaşık saatte bir çalışır. Benzer başlık ve bağlantıları 24 saat tekrarlamaz.",
      "Her konu bir Lens grubu + grup akışına denk gelir. Bot hesabı o grubun üyesi olmalıdır.",
      "CreatePost, V2 kuralına grup adresini ekler ki grup payları uygulansın.",
      "İmza anahtarlarını ve cron sırlarını istemcide tutmayın. Bu sayfa gizli kimlik bilgisi belgelemez."
    ],
    steps: [
      {
        body: "Cron bir akış grubu seçer (dünya, teknoloji, bitcoin ve diğerleri), RSS çeker, Google News sarmalayıcılarını makale URL’sine çevirir, daha önce basılanları düşürür.",
        title: "Topla"
      },
      {
        body: "Kısa text-only gönderi (başlık, kaynak, bağlantı) hazırlar. Hey News Lens hesabı olarak kimlik doğrular.",
        title: "Site dışında yaz"
      },
      {
        body: "payForInteraction POST, Grove yüklemesi, o grubun akışında Sosyal Ödeme kuralı ile CreatePost.",
        title: "Zincirde tahsil et"
      },
      {
        body: "İndeksleyiciyi bekler; gönderi toplulukta ve o akışı içeren Hey yüzeylerinde görünür.",
        title: "Hey’de çıkar"
      }
    ]
  },
  clients: {
    heading: "Başka bir istemciye Sosyal Ödeme eklemek",
    intro:
      "Uyumlu istemci, gönderi oluştururken Hey’in güncel post kuralını ekler, orijinal gönderi ücretini peşin öder; izleyici yorum, repost veya alıntı yaptığında yeniden öder. Hey, ücret oturmamış Sosyal Ödeme yayınlarını akışlarında göstermez.",
    notes: [
      "Lens GraphQL ile (hesap sahibi veya hesap yöneticisi) ve Hey uygulama kimliğiyle kimlik doğrulayın.",
      "Peşin ödeme TTL’si 600 saniyedir. Orijinal gönderi ücretini CreatePost’tan hemen önce ödeyin, saatler önce değil.",
      "Topluluk akışlarında kural parametrelerine ve payForInteraction çağrısına grup adresini ekle.",
      "Bu V2 kuralında Sosyal Ödeme tutarını Action Hub’a msg.value olarak göndermeyin. Ücreti Lens hesabının executeTransactions yoluyla post kuralı kontratındaki payForInteraction ile ödeyin.",
      "Eski gönderilerde V1 kuralı veya unknown post action kalmış olabilir. Yeni iş, aşağıdaki güncel V2 post kuralı adresini hedeflemelidir."
    ],
    steps: [
      {
        body: "Kök gönderiyi rules.required.unknownRule = güncel Sosyal Ödeme post kuralı, executeOn CREATING_POST, gönderi/yanıt/repost/alıntı kısıtlı ve prepaidTtlSeconds = 600 ile oluşturun.",
        title: "Oluştururken kuralı takın"
      },
      {
        body: "CreatePost’tan önce payForInteraction çağırın: actionType 0 (POST), entityId 0, configSalt bytes32(0), değer 0,09 GHO. Hey News bunu Lens hesabından yapar; GHO EOA’da değil hesapta durur.",
        title: "Orijinal gönderiyi peşin ödeyin"
      },
      {
        body: "Lens metadata’sını (text-only 3.0.0 veya daha zengin şemalar) Grove’a yükleyin; dönen lens:// URI’yi contentUri olarak verin.",
        title: "Metadata’yı Grove’da saklayın"
      },
      {
        body: "Yorum, repost veya alıntı indekslendikten sonra aynı 0,09 GHO’yu actionType 1, 2 veya 3 ve yayın entity id’si ile ödeyin. Yazar / grup / hazine paylaşımı zincirde uygulanır.",
        title: "Etkileşimde yeniden ödeyin"
      }
    ]
  },
  contracts: {
    heading: "Ağ ve kontrat adresleri",
    intro:
      "Lens Chain id 232. Yerel token GHO (sistem adresi 0x…800A). Kopyalamak için satıra dokun.",
    rows: {
      action: "Eski unknown post action (eski yayınlar)",
      actionHub: "Lens Action Hub",
      app: "Hey uygulama kimliği (kimlik doğrulama / atıf)",
      feed: "Lens küresel akış (feed verilmezse burası)",
      graphql: "Lens GraphQL",
      grove: "Grove depolama",
      postRule: "Sosyal Ödeme post kuralı V2 (yeni gönderilere takın)",
      rpc: "Lens RPC"
    }
  },
  copyLabel: "Kopyala",
  fees: {
    bullets: [
      "0 = POST (orijinal yayın peşin ödemesi)",
      "1 = COMMENT",
      "2 = REPOST",
      "3 = QUOTE (alıntı)",
      "Beğeniler ücretsizdir. Sosyal Ödeme yalnızca yorum, repost, alıntı ve orijinal gönderi ücretidir.",
      "Yorum, alıntı ve grup gönderilerindeki yazar / grup / hazine payları /social-payment tablosunu izler. Cüzdandaki toplam bu sayfadan farklıysa cüzdana güvenin."
    ],
    heading: "Ücretler ve eylem tipleri",
    intro:
      "V2, gas hariç her ücretli eylem için sabit 0,09 GHO’dur. Eylem tipi payForInteraction içindeki uint8’dir."
  },
  metaDescription:
    "Lens istemcine Hey Sosyal Ödeme ekle ve Hey News botuyla aynı yolla siteyi açmadan Hey'e yayın yap.",
  overview: {
    heading: "Bu rehber ne anlatıyor",
    paragraphs: [
      "Hey bir Lens istemcisidir. Gönderiler, yorumlar, repost ve alıntılar Lens Chain üzerindedir. Sosyal Ödeme, bu eylemleri GHO ile tahsil edip yazarlara pay veren zincir üstü ücrettir.",
      "Başka uygulamalar aynı kontratları, GraphQL’i ve Grove yüklemesini kullanabilir. Hey arayüzü şart değildir. Hey News botu (@heynews) zaten böyle çalışır: RSS girer, zincirde gönderi çıkar, kalıcı bağlantı hey.xyz’dedir.",
      "Yayını Hey’e bağlamak için kimlik doğrulamada Hey uygulama kimliğini kullan. Sosyal Ödeme işlemini göndermeden önce Lens hesabında GHO bulundur. Gas, 0,09 GHO Sosyal Ödeme ücretinden ayrıdır."
    ]
  },
  pageTitle: "Geliştirici rehberi • Hey",
  publish: {
    heading: "hey.xyz’yi açmadan yayın",
    intro:
      "Lens hesabı (veya hesap yöneticisi) olarak imza atabilen her backend, bot veya CLI yayın yapabilir. Site yalnızca bir görüntüleyicidir. Hey News besteciyi hiç yüklemez.",
    steps: [
      {
        body: "app = Hey uygulama kimliği ile challenge + authenticate. Doğrudan sahip accountOwner, bot anahtarı accountManager kullanır.",
        title: "Lens’e giriş"
      },
      {
        body: "Lens hesabında (yalnızca EOA değil) en az 0,09 GHO ve gas bırakın.",
        title: "GHO yatırın"
      },
      {
        body: "Post kuralında POST öde, metadata yükle, CreatePost yap, slug indekslenene kadar post({ txHash }) yokla.",
        title: "Öde, yükle, oluştur, bekle"
      },
      {
        body: "Kalıcı adres https://hey.xyz/posts/{slug}. Hesap üyeyse aynı öğeyi grup akışına da yazabilirsin.",
        title: "Kalıcı bağlantıyı paylaş"
      }
    ]
  },
  resources: {
    heading: "Devamı",
    intro: "İnsanlar için ürün kuralları, GraphQL şeması için Lens belgesi."
  },
  subtitle: "İstemciler için Sosyal Ödeme · sitesiz yayın",
  title: "Geliştirici",
  toc: {
    bot: "Hey News botu",
    clients: "İstemci entegrasyonu",
    contracts: "Adresler",
    fees: "Ücretler ve eylem tipleri",
    overview: "Genel bakış",
    publish: "Uygulamasız yayın",
    resources: "Kaynaklar"
  },
  updatedAt: "2 Eyl 2026",
  updatedLabel: "Güncelleme"
};
