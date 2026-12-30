import type { Locale } from "@/i18n/types";

export type MarketingPageMetaKey =
  | "authorPayoutLeaderboard"
  | "copyright"
  | "developer"
  | "embed"
  | "guidelines"
  | "howItWorks"
  | "privacy"
  | "referral"
  | "socialPayment"
  | "socialPaymentLeaderboard"
  | "support"
  | "terms"
  | "userRewardsLeaderboard";

const MARKETING_PAGE_META_DESCRIPTIONS: Record<
  MarketingPageMetaKey,
  Record<Locale, string>
> = {
  authorPayoutLeaderboard: {
    de: "Hey-Autoren-Rangliste: Top-Ersteller nach Social-Payment-Punkten und HP auf der dezentralen Hey-Plattform.",
    en: "All-time Hey author earnings leaderboard. See top creators ranked by social payment points and HP.",
    es: "Clasificación histórica de autores en Hey. Consulta a los creadores mejor posicionados por puntos de pago social y HP.",
    fr: "Classement historique des auteurs Hey. Découvrez les créateurs les mieux classés par points de paiement social et HP.",
    id: "Papan peringkat penghasilan penulis Hey sepanjang masa. Lihat kreator teratas berdasarkan poin social payment dan HP.",
    ja: "Heyの著者収益オールタイムランキング。ソーシャル決済ポイントとHPで順位付けされたトップクリエイターを確認できます。",
    ms: "Carta pendapatan pengarang Hey sepanjang masa. Lihat pencipta teratas mengikut mata social payment dan HP.",
    ru: "Общий рейтинг авторов Hey по заработку. Смотрите лучших создателей по очкам social payment и HP.",
    ta: "Hey ஆசிரியர் வருவாய் அனைத்து கால லீடர்போர்டு. சமூக கட்டண புள்ளிகள் மற்றும் HP அடிப்படையில் சிறந்த படைப்பாளர்களைப் பாருங்கள்.",
    tr: "Hey yazar kazançları tüm zamanlar sıralaması. Sosyal ödeme puanları ve HP'ye göre en iyi içerik üreticilerini görün.",
    uk: "Загальний рейтинг авторів Hey за заробітком. Перегляньте топ-творців за очками social payment та HP.",
    vi: "Bảng xếp hạng thu nhập tác giả Hey mọi thời đại. Xem những người sáng tạo hàng đầu theo điểm social payment và HP.",
    zh: "Hey 作者收益总排行榜。按社交支付积分和 HP 查看排名靠前的创作者。"
  },
  copyright: {
    de: "Hey-Urheberrechts- und DMCA-Richtlinie. Melden Sie Urheberrechtsverletzungen auf unserer dezentralen Social-Media-Plattform.",
    en: "Hey copyright and DMCA policy. Learn how to report intellectual property infringement on our decentralized social platform.",
    es: "Política de copyright y DMCA de Hey. Aprende cómo denunciar infracciones de propiedad intelectual en nuestra plataforma social descentralizada.",
    fr: "Politique de droits d'auteur et DMCA de Hey. Apprenez à signaler une violation de propriété intellectuelle sur notre plateforme sociale décentralisée.",
    id: "Kebijakan hak cipta dan DMCA Hey. Pelajari cara melaporkan pelanggaran kekayaan intelektual di platform sosial terdesentralisasi kami.",
    ja: "Heyの著作権およびDMCAポリシー。分散型ソーシャルプラットフォームでの知的財産権侵害の報告方法をご確認ください。",
    ms: "Dasar hak cipta dan DMCA Hey. Ketahui cara melaporkan pelanggaran harta intelek di platform sosial terdesentralisasi kami.",
    ru: "Политика авторских прав и DMCA Hey. Узнайте, как сообщить о нарушении интеллектуальной собственности на нашей децентрализованной соцплатформе.",
    ta: "Hey பதிப்புரிமை மற்றும் DMCA கொள்கை. எங்கள் பரவலாக்கப்பட்ட சமூக தளத்தில் அறிவுசார் சொத்து மீறல்களை எவ்வாறு புகாரளிப்பது என்பதை அறியுங்கள்.",
    tr: "Hey telif hakkı ve DMCA politikası. Merkeziyetsiz sosyal platformumuzda fikri mülkiyet ihlallerini nasıl bildireceğinizi öğrenin.",
    uk: "Політика авторських прав і DMCA Hey. Дізнайтеся, як повідомити про порушення інтелектуальної власності на нашій децентралізованій соцплатформі.",
    vi: "Chính sách bản quyền và DMCA của Hey. Tìm hiểu cách báo cáo vi phạm quyền sở hữu trí tuệ trên nền tảng xã hội phi tập trung của chúng tôi.",
    zh: "Hey 版权与 DMCA 政策。了解如何在我们的去中心化社交平台上举报知识产权侵权。"
  },
  developer: {
    de: "Integrieren Sie Hey Social Payment in Ihren Lens-Client und veröffentlichen Sie ohne die Website — derselbe Weg wie der Hey-News-Bot.",
    en: "Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot.",
    es: "Integra Hey Social Payment en tu cliente Lens y publica en Hey sin abrir el sitio, con el mismo flujo que el bot de Hey News.",
    fr: "Intégrez Hey Social Payment dans votre client Lens et publiez sur Hey sans ouvrir le site, comme le bot Hey News.",
    id: "Integrasikan Hey Social Payment di klien Lens Anda dan terbitkan ke Hey tanpa membuka situs, dengan jalur yang sama seperti bot Hey News.",
    ja: "LensクライアントにHey Social Paymentを組み込み、Hey Newsボットと同じ経路でサイトを開かずにHeyへ投稿できます。",
    ms: "Integrasikan Hey Social Payment dalam klien Lens anda dan terbitkan ke Hey tanpa membuka tapak, menggunakan laluan yang sama seperti bot Hey News.",
    ru: "Подключите Hey Social Payment в Lens-клиенте и публикуйте на Hey без сайта — тем же путём, что бот Hey News.",
    ta: "உங்கள் Lens கிளையண்டில் Hey Social Payment-ஐ ஒருங்கிணைத்து, Hey News பாட்டைப் போல தளத்தைத் திறக்காமல் Hey-இல் வெளியிடுங்கள்.",
    tr: "Lens istemcinize Hey Sosyal Ödeme ekleyin ve Hey News botuyla aynı yolla siteyi açmadan Hey'e yayın yapın.",
    uk: "Підключіть Hey Social Payment у клієнті Lens і публікуйте на Hey без сайту — тим самим шляхом, що бот Hey News.",
    vi: "Tích hợp Hey Social Payment vào máy khách Lens và đăng lên Hey mà không mở trang web, cùng đường dẫn với bot Hey News.",
    zh: "在 Lens 客户端接入 Hey 社交支付，并像 Hey News 机器人一样无需打开网站即可发布到 Hey。"
  },
  embed: {
    de: "Betten Sie öffentliche Hey-Beiträge mit einem leichten Widget auf Ihrer Website ein.",
    en: "Embed public Hey posts on your website with a lightweight widget and oEmbed support.",
    es: "Incrusta publicaciones públicas de Hey en tu sitio web con un widget ligero y soporte oEmbed.",
    fr: "Intégrez des publications Hey publiques sur votre site avec un widget léger et le support oEmbed.",
    id: "Sematkan postingan Hey publik di situs Anda dengan widget ringan dan dukungan oEmbed.",
    ja: "軽量ウィジェットとoEmbed対応で、公開Hey投稿をサイトに埋め込めます。",
    ms: "Benamkan siaran awam Hey di tapak anda dengan widget ringan dan sokongan oEmbed.",
    ru: "Встраивайте публичные посты Hey на сайт с помощью лёгкого виджета и поддержки oEmbed.",
    ta: "இலகுரக விட்ஜெட் மற்றும் oEmbed ஆதரவுடன் பொது Hey இடுகைகளை உங்கள் தளத்தில் உட்பொதியுங்கள்.",
    tr: "Herkese açık Hey gönderilerini hafif bir widget ve oEmbed desteğiyle sitenize gömün.",
    uk: "Вбудовуйте публічні дописи Hey на сайт за допомогою легкого віджета та підтримки oEmbed.",
    vi: "Nhúng bài đăng Hey công khai vào trang web của bạn với widget nhẹ và hỗ trợ oEmbed.",
    zh: "使用轻量小部件和 oEmbed 支持，将公开的 Hey 帖子嵌入您的网站。"
  },
  guidelines: {
    de: "Hey-Community-Richtlinien zu Sicherheit, Spam, Identitätsdiebstahl und Inhaltsregeln für unser dezentrales soziales Netzwerk.",
    en: "Read Hey community guidelines on safety, spam, impersonation, and content rules for our decentralized social network.",
    es: "Lee las normas de la comunidad Hey sobre seguridad, spam, suplantación y reglas de contenido en nuestra red social descentralizada.",
    fr: "Consultez les règles de la communauté Hey sur la sécurité, le spam, l'usurpation d'identité et les règles de contenu de notre réseau social décentralisé.",
    id: "Baca pedoman komunitas Hey tentang keamanan, spam, peniruan identitas, dan aturan konten di jaringan sosial terdesentralisasi kami.",
    ja: "Heyコミュニティガイドライン。分散型ソーシャルネットワークにおける安全性、スパム、なりすまし、コンテンツルールをご確認ください。",
    ms: "Baca garis panduan komuniti Hey tentang keselamatan, spam, penyamaran identiti dan peraturan kandungan di rangkaian sosial terdesentralisasi kami.",
    ru: "Правила сообщества Hey: безопасность, спам, выдача себя за других и правила контента в нашей децентрализованной соцсети.",
    ta: "Hey சமூக வழிகாட்டுதல்கள். பாதுகாப்பு, ஸ்பாம், ஆள்மாறாட்டம் மற்றும் எங்கள் பரவலாக்கப்பட்ட சமூக வலையமைப்பிற்கான உள்ளடக்க விதிகளைப் படியுங்கள்.",
    tr: "Hey topluluk kuralları: merkeziyetsiz sosyal ağımızda güvenlik, spam, kimlik taklidi ve içerik kuralları.",
    uk: "Правила спільноти Hey: безпека, спам, видавання себе за інших і правила контенту в нашій децентралізованій соцмережі.",
    vi: "Đọc nguyên tắc cộng đồng Hey về an toàn, spam, mạo danh và quy tắc nội dung trên mạng xã hội phi tập trung của chúng tôi.",
    zh: "阅读 Hey 社区准则，了解我们去中心化社交网络的安全、垃圾信息、冒充和内容规则。"
  },
  howItWorks: {
    de: "Erfahren Sie, wie Hey mit Lens, Ihrer Wallet, On-Chain-Beiträgen und Social-Payment-Gebühren funktioniert.",
    en: "Learn how Hey works with Lens, your wallet, on-chain posts, and social payment fees.",
    es: "Descubre cómo funciona Hey con Lens, tu wallet, publicaciones on-chain y tarifas de pago social.",
    fr: "Découvrez comment Hey fonctionne avec Lens, votre portefeuille, les publications on-chain et les frais de paiement social.",
    id: "Pelajari cara kerja Hey dengan Lens, dompet Anda, postingan on-chain, dan biaya social payment.",
    ja: "Lens、ウォレット、オンチェーン投稿、ソーシャル決済手数料を使ったHeyの仕組みをご覧ください。",
    ms: "Ketahui cara Hey berfungsi dengan Lens, dompet anda, siaran on-chain dan yuran social payment.",
    ru: "Узнайте, как работает Hey с Lens, кошельком, on-chain публикациями и комиссиями social payment.",
    ta: "Lens, உங்கள் வாலட், on-chain இடுகைகள் மற்றும் சமூக கட்டண கட்டணங்களுடன் Hey எவ்வாறு செயல்படுகிறது என்பதை அறியுங்கள்.",
    tr: "Hey'nin Lens, cüzdanınız, zincir üstü gönderiler ve sosyal ödeme ücretleriyle nasıl çalıştığını öğrenin.",
    uk: "Дізнайтеся, як працює Hey з Lens, вашим гаманцем, on-chain дописами та комісіями social payment.",
    vi: "Tìm hiểu cách Hey hoạt động với Lens, ví của bạn, bài đăng on-chain và phí social payment.",
    zh: "了解 Hey 如何结合 Lens、钱包、链上帖子和社交支付费用运作。"
  },
  privacy: {
    de: "Hey-Datenschutzrichtlinie: wie wir Analysen, Wallet-Interaktionen und Ihre Daten auf unserer dezentralen Social-Plattform behandeln.",
    en: "Hey Privacy Policy explains how we handle analytics, wallet interactions, and your data on our decentralized social platform.",
    es: "La política de privacidad de Hey explica cómo gestionamos analíticas, interacciones con la wallet y tus datos en nuestra plataforma social descentralizada.",
    fr: "La politique de confidentialité Hey explique comment nous traitons les analyses, les interactions avec le portefeuille et vos données sur notre plateforme sociale décentralisée.",
    id: "Kebijakan Privasi Hey menjelaskan cara kami menangani analitik, interaksi dompet, dan data Anda di platform sosial terdesentralisasi kami.",
    ja: "Heyプライバシーポリシー。分散型ソーシャルプラットフォームにおける分析、ウォレット操作、データの取り扱いについて説明します。",
    ms: "Dasar Privasi Hey menerangkan cara kami mengendalikan analitik, interaksi dompet dan data anda di platform sosial terdesentralisasi kami.",
    ru: "Политика конфиденциальности Hey: как мы обрабатываем аналитику, взаимодействия с кошельком и ваши данные на децентрализованной платформе.",
    ta: "Hey தனியுரிமைக் கொள்கை. எங்கள் பரவலாக்கப்பட்ட சமூக தளத்தில் பகுப்பாய்வு, வாலட் தொடர்புகள் மற்றும் உங்கள் தரவை எவ்வாறு கையாளுகிறோம் என்பதை விளக்குகிறது.",
    tr: "Hey Gizlilik Politikası: merkeziyetsiz sosyal platformumuzda analitik, cüzdan etkileşimleri ve verilerinizi nasıl işlediğimizi açıklar.",
    uk: "Політика конфіденційності Hey: як ми обробляємо аналітику, взаємодію з гаманцем і ваші дані на децентралізованій платформі.",
    vi: "Chính sách quyền riêng tư Hey giải thích cách chúng tôi xử lý phân tích, tương tác ví và dữ liệu của bạn trên nền tảng xã hội phi tập trung.",
    zh: "Hey 隐私政策说明我们如何在去中心化社交平台上处理分析、钱包交互和您的数据。"
  },
  referral: {
    de: "Verdienen Sie Hey Points mit dem Ultra-Empfehlungsprogramm. Teilen Sie Ihren Link und wachsen Sie mit der Hey-Community.",
    en: "Earn Hey Points with the Ultra referral program. Share your link and grow the Hey decentralized social community.",
    es: "Gana Hey Points con el programa de referidos Ultra. Comparte tu enlace y haz crecer la comunidad social descentralizada de Hey.",
    fr: "Gagnez des Hey Points avec le programme de parrainage Ultra. Partagez votre lien et développez la communauté sociale décentralisée Hey.",
    id: "Dapatkan Hey Points dengan program referral Ultra. Bagikan tautan Anda dan kembangkan komunitas sosial terdesentralisasi Hey.",
    ja: "Ultra紹介プログラムでHey Pointsを獲得。リンクを共有してHeyの分散型ソーシャルコミュニティを広げましょう。",
    ms: "Peroleh Hey Points dengan program rujukan Ultra. Kongsi pautan anda dan kembangkan komuniti sosial terdesentralisasi Hey.",
    ru: "Зарабатывайте Hey Points в реферальной программе Ultra. Делитесь ссылкой и развивайте децентрализованное сообщество Hey.",
    ta: "Ultra பரிந்துரை திட்டத்துடன் Hey Points சம்பாதியுங்கள். உங்கள் இணைப்பைப் பகிர்ந்து Hey பரவலாக்கப்பட்ட சமூக சமூகத்தை வளர்த்துக் கொள்ளுங்கள்.",
    tr: "Ultra referans programıyla Hey Points kazanın. Bağlantınızı paylaşın ve Hey merkeziyetsiz sosyal topluluğunu büyütün.",
    uk: "Заробляйте Hey Points у реферальній програмі Ultra. Діліться посиланням і розвивайте децентралізовану спільноту Hey.",
    vi: "Kiếm Hey Points với chương trình giới thiệu Ultra. Chia sẻ liên kết và phát triển cộng đồng xã hội phi tập trung Hey.",
    zh: "通过 Ultra 推荐计划赚取 Hey Points。分享您的链接，壮大 Hey 去中心化社交社区。"
  },
  socialPayment: {
    de: "Auf Hey zahlt echtes Engagement Creator. Kommentare, Reposts und Zitate senden Wert automatisch an den Autor des Originalbeitrags.",
    en: "On Hey, real engagement pays creators. Comments, reposts, and quotes send value to the original post author automatically.",
    es: "En Hey, la interacción real paga a los creadores. Comentarios, reposts y citas envían valor automáticamente al autor de la publicación original.",
    fr: "Sur Hey, l'engagement réel rémunère les créateurs. Commentaires, reposts et citations envoient automatiquement de la valeur à l'auteur de la publication d'origine.",
    id: "Di Hey, interaksi nyata membayar kreator. Komentar, repost, dan kutipan mengirim nilai secara otomatis ke penulis postingan asli.",
    ja: "Heyでは、本物のエンゲージメントがクリエイターに還元されます。コメント、リポスト、引用は自動で元の投稿作者に価値を送ります。",
    ms: "Di Hey, penglibatan sebenar membayar pencipta. Komen, repost dan petikan menghantar nilai secara automatik kepada pengarang siaran asal.",
    ru: "В Hey реальное взаимодействие платит создателям. Комментарии, репосты и цитаты автоматически отправляют ценность автору исходного поста.",
    ta: "Hey-இல் உண்மையான ஈடுபாடு படைப்பாளர்களுக்கு ஊதியம் தருகிறது. கருத்துகள், மறுபதிவுகள், மேற்கோள்கள் தானாகவே அசல் இடுகை ஆசிரியருக்கு மதிப்பை அனுப்புகின்றன.",
    tr: "Hey’de gerçek etkileşim üreticiye döner. Yorum, yeniden paylaşım ve alıntı; yazar payını otomatik olarak ana gönderi sahibine ulaştırır.",
    uk: "У Hey реальна взаємодія платить творцям. Коментарі, репости та цитати автоматично надсилають цінність автору оригінального допису.",
    vi: "Trên Hey, tương tác thật trả tiền cho người sáng tạo. Bình luận, repost và trích dẫn tự động gửi giá trị cho tác giả bài gốc.",
    zh: "在 Hey，真实互动会回报创作者。评论、转发和引用会自动把价值送给原帖作者。"
  },
  socialPaymentLeaderboard: {
    de: "Hey Creator Awards: Rangliste der Top-Autoren, die mit Social Payment in GHO verdienen.",
    en: "Creator awards on Hey: leaderboard of top authors earning GHO from social payment interactions.",
    es: "Premios a creadores en Hey: clasificación de los mejores autores que ganan GHO con interacciones de pago social.",
    fr: "Récompenses créateurs sur Hey : classement des meilleurs auteurs gagnant du GHO via les interactions de paiement social.",
    id: "Penghargaan kreator di Hey: papan peringkat penulis teratas yang memperoleh GHO dari interaksi social payment.",
    ja: "Hey クリエイターアワード：ソーシャル決済のやり取りでGHOを獲得するトップ著者のランキング。",
    ms: "Anugerah pencipta di Hey: carta kedudukan pengarang teratas yang memperoleh GHO daripada interaksi social payment.",
    ru: "Награды создателей Hey: рейтинг лучших авторов, зарабатывающих GHO через social payment.",
    ta: "Hey படைப்பாளர் விருதுகள்: சமூக கட்டண தொடர்புகளிலிருந்து GHO சம்பாதிக்கும் சிறந்த ஆசிரியர்களின் லீடர்போர்டு.",
    tr: "Hey içerik üreticisi ödülleri: sosyal ödeme etkileşimlerinden GHO kazanan en iyi yazarların sıralaması.",
    uk: "Нагороди авторів Hey: рейтинг топ-авторів, які заробляють GHO через social payment.",
    vi: "Giải thưởng nhà sáng tạo trên Hey: bảng xếp hạng tác giả hàng đầu kiếm GHO từ tương tác social payment.",
    zh: "Hey 创作者奖：通过社交支付互动赚取 GHO 的顶尖作者排行榜。"
  },
  support: {
    de: "Kontaktieren Sie den Hey-Support bei Fragen zu Lens-Konto, Wallet, Beiträgen und unserer dezentralen Social-Plattform.",
    en: "Contact Hey support for help with your Lens account, wallet, posts, and using our decentralized social platform.",
    es: "Contacta con el soporte de Hey para obtener ayuda con tu cuenta Lens, wallet, publicaciones y nuestra plataforma social descentralizada.",
    fr: "Contactez le support Hey pour obtenir de l'aide avec votre compte Lens, portefeuille, publications et notre plateforme sociale décentralisée.",
    id: "Hubungi dukungan Hey untuk bantuan terkait akun Lens, dompet, postingan, dan platform sosial terdesentralisasi kami.",
    ja: "Lensアカウント、ウォレット、投稿、分散型ソーシャルプラットフォームの利用についてHeyサポートにお問い合わせください。",
    ms: "Hubungi sokongan Hey untuk bantuan berkaitan akaun Lens, dompet, siaran dan platform sosial terdesentralisasi kami.",
    ru: "Свяжитесь с поддержкой Hey по вопросам аккаунта Lens, кошелька, публикаций и нашей децентрализованной соцплатформы.",
    ta: "Lens கணக்கு, வாலட், இடுகைகள் மற்றும் எங்கள் பரவலாக்கப்பட்ட சமூக தளத்தைப் பயன்படுத்துவது குறித்து Hey ஆதரவைத் தொடர்பு கொள்ளுங்கள்.",
    tr: "Lens hesabı, cüzdan, gönderiler ve merkeziyetsiz sosyal platformumuz hakkında yardım için Hey destek ile iletişime geçin.",
    uk: "Зв'яжіться з підтримкою Hey щодо облікового запису Lens, гаманця, дописів і нашої децентралізованої соцплатформи.",
    vi: "Liên hệ hỗ trợ Hey để được trợ giúp về tài khoản Lens, ví, bài đăng và nền tảng xã hội phi tập trung của chúng tôi.",
    zh: "联系 Hey 支持，获取有关 Lens 账户、钱包、帖子和我们去中心化社交平台使用的帮助。"
  },
  terms: {
    de: "Lesen Sie die Nutzungsbedingungen von Hey, einer dezentralen Social-Media-Plattform auf Lens.",
    en: "Read the Terms & Conditions for using Hey, a decentralized social media platform on Lens.",
    es: "Lee los Términos y Condiciones para usar Hey, una plataforma de redes sociales descentralizada en Lens.",
    fr: "Lisez les conditions générales d'utilisation de Hey, une plateforme de médias sociaux décentralisée sur Lens.",
    id: "Baca Syarat & Ketentuan penggunaan Hey, platform media sosial terdesentralisasi di Lens.",
    ja: "Lens上の分散型ソーシャルメディアプラットフォームHeyの利用規約をお読みください。",
    ms: "Baca Terma & Syarat untuk menggunakan Hey, platform media sosial terdesentralisasi di Lens.",
    ru: "Прочитайте условия использования Hey - децентрализованной соцплатформы на Lens.",
    ta: "Lens இல் உள்ள பரவலாக்கப்பட்ட சமூக ஊடக தளமான Hey-ஐப் பயன்படுத்துவதற்கான விதிமுறைகள் மற்றும் நிபந்தனைகளைப் படியுங்கள்.",
    tr: "Lens üzerindeki merkeziyetsiz sosyal medya platformu Hey için Şartlar ve Koşulları okuyun.",
    uk: "Прочитайте Умови використання Hey - децентралізованої соцплатформи на Lens.",
    vi: "Đọc Điều khoản & Điều kiện khi sử dụng Hey, nền tảng truyền thông xã hội phi tập trung trên Lens.",
    zh: "阅读在去中心化社交平台 Lens 上使用 Hey 的条款与条件。"
  },
  userRewardsLeaderboard: {
    de: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    en: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    es: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    fr: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    id: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    ja: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    ms: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    ru: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    ta: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    tr: "Hey kullanıcı ödülleri: Aralık 2026 ve Ocak 2027 dönemlerinde tüm HP’ye göre aktif Basic, Pro ve Ultra üyeler arasında ilk 10.",
    uk: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    vi: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.",
    zh: "Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members."
  }
};

const PREMIUM_META_DESCRIPTIONS: Record<Locale, string> = {
  de: "Hey Premium-Jahrespläne mit Verifizierungsabzeichen. Unterstützen Sie Hey auf Lens mit Pro- und Ultra-Abos in GHO.",
  en: "Hey Premium yearly plans with verification badges. Support Hey on Lens with Pro and Ultra subscriptions paid in GHO.",
  es: "Planes anuales Hey Premium con insignias de verificación. Apoya Hey en Lens con suscripciones Pro y Ultra pagadas en GHO.",
  fr: "Forfaits annuels Hey Premium avec badges de vérification. Soutenez Hey sur Lens avec des abonnements Pro et Ultra payés en GHO.",
  id: "Paket tahunan Hey Premium dengan lencana verifikasi. Dukung Hey di Lens dengan langganan Pro dan Ultra yang dibayar dalam GHO.",
  ja: "認証バッジ付きのHey Premium年間プラン。GHOで支払うProおよびUltraサブスクリプションでLens上のHeyをサポートできます。",
  ms: "Pelan tahunan Hey Premium dengan lencana pengesahan. Sokong Hey di Lens dengan langganan Pro dan Ultra yang dibayar dalam GHO.",
  ru: "Годовые планы Hey Premium со значками верификации. Поддержите Hey в Lens подписками Pro и Ultra с оплатой в GHO.",
  ta: "சரிபார்ப்பு பேட்ஜ்களுடன் கூடிய Hey Premium ஆண்டு திட்டங்கள். GHO-இல் செலுத்தப்படும் Pro மற்றும் Ultra சந்தாக்களுடன் Lens-இல் Hey-ஐ ஆதரியுங்கள்.",
  tr: "Doğrulama rozetli Hey Premium yıllık planlar. GHO ile ödenen Pro ve Ultra aboneliklerle Lens'te Hey'i destekleyin.",
  uk: "Річні плани Hey Premium із значками верифікації. Підтримайте Hey у Lens підписками Pro та Ultra з оплатою в GHO.",
  vi: "Gói Hey Premium theo năm với huy hiệu xác minh. Hỗ trợ Hey trên Lens bằng gói Pro và Ultra thanh toán bằng GHO.",
  zh: "带认证徽章的 Hey Premium 年度套餐。通过 GHO 支付的 Pro 和 Ultra 订阅支持 Lens 上的 Hey。"
};

export const getMarketingPageMetaDescription = (
  key: MarketingPageMetaKey,
  locale: Locale
): string => MARKETING_PAGE_META_DESCRIPTIONS[key][locale];

export const getPremiumMetaDescription = (locale: Locale): string =>
  PREMIUM_META_DESCRIPTIONS[locale];
