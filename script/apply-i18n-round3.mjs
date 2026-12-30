import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const overridesDir = path.join(__dirname, "../src/i18n/overrides");

const feePipeline = {
  de: {
    bannerInsufficientBalance:
      "Dein Beitrag ist live, aber dein Lens-Konto benötigt mehr GHO für die Netzwerkgebühr.",
    bannerPending:
      "Dein Beitrag ist live, aber die Netzwerkgebühr steht noch aus. Schließe die Zahlung ab, um die Veröffentlichung abzuschließen.",
    bannerSignless:
      "Dein Beitrag ist live, aber für die Netzwerkgebühr muss zuerst das stille Posten repariert werden.",
    payNow: "Netzwerkgebühr bezahlen",
    pendingFeesDescription:
      "Diese Beiträge sind on-chain gespeichert. Schließe die Netzwerkgebühr für jeden unten ab.",
    pendingFeesGateHint:
      "Ein veröffentlichter Beitrag wartet auf seine Netzwerkgebühr. Repariere stilles Posten, um sie automatisch abzuschließen.",
    pendingFeesTitle: "Ausstehende Netzwerkgebühren",
    pendingSignlessRepair:
      "Repariere stilles Posten, um die ausstehende Netzwerkgebühr abzuschließen.",
    publishedSuccessPendingFee:
      "Dein Beitrag ist live — Netzwerkgebühr steht noch aus.",
    publishedSuccessPendingFeeComment:
      "Dein Kommentar ist live — Netzwerkgebühr steht noch aus.",
    publishedSuccessPendingFeeQuote:
      "Dein Zitat ist live — Netzwerkgebühr steht noch aus.",
    repairSignless: "Stilles Posten reparieren",
    returnReminder:
      "Du hast einen Beitrag mit unvollständiger Netzwerkgebühr. Dein Beitrag ist gespeichert — schließe die Zahlung ab, wenn du bereit bist.",
    successPendingFee: "Repost gespeichert — Netzwerkgebühr steht noch aus.",
    viewPendingFees: "Ausstehende Gebühren anzeigen"
  },
  es: {
    bannerInsufficientBalance:
      "Tu publicación está activa, pero tu cuenta Lens necesita más GHO para la tarifa de red.",
    bannerPending:
      "Tu publicación está activa, pero la tarifa de red sigue pendiente. Completa el pago para finalizar la publicación.",
    bannerSignless:
      "Tu publicación está activa, pero la tarifa de red requiere reparar primero la publicación silenciosa.",
    payNow: "Pagar tarifa de red",
    pendingFeesDescription:
      "Estas publicaciones están guardadas on-chain. Completa la tarifa de red de cada una abajo.",
    pendingFeesGateHint:
      "Una publicación está esperando su tarifa de red. Repara la publicación silenciosa para completarla automáticamente.",
    pendingFeesTitle: "Tarifas de red pendientes",
    pendingSignlessRepair:
      "Repara la publicación silenciosa para completar la tarifa de red pendiente.",
    publishedSuccessPendingFee:
      "Tu publicación está activa — la tarifa de red sigue pendiente.",
    publishedSuccessPendingFeeComment:
      "Tu comentario está activo — la tarifa de red sigue pendiente.",
    publishedSuccessPendingFeeQuote:
      "Tu cita está activa — la tarifa de red sigue pendiente.",
    repairSignless: "Reparar publicación silenciosa",
    returnReminder:
      "Tienes una publicación con tarifa de red incompleta. Tu publicación está guardada — completa el pago cuando estés listo.",
    successPendingFee: "Repost guardado — la tarifa de red sigue pendiente.",
    viewPendingFees: "Ver tarifas pendientes"
  },
  fr: {
    bannerInsufficientBalance:
      "Votre publication est en ligne, mais votre compte Lens a besoin de plus de GHO pour les frais réseau.",
    bannerPending:
      "Votre publication est en ligne, mais les frais réseau sont encore en attente. Finalisez le paiement pour terminer la publication.",
    bannerSignless:
      "Votre publication est en ligne, mais les frais réseau nécessitent d'abord de réparer la publication silencieuse.",
    payNow: "Payer les frais réseau",
    pendingFeesDescription:
      "Ces publications sont enregistrées on-chain. Finalisez les frais réseau pour chacune ci-dessous.",
    pendingFeesGateHint:
      "Une publication publiée attend ses frais réseau. Réparez la publication silencieuse pour les finaliser automatiquement.",
    pendingFeesTitle: "Frais réseau en attente",
    pendingSignlessRepair:
      "Réparez la publication silencieuse pour finaliser les frais réseau en attente.",
    publishedSuccessPendingFee:
      "Votre publication est en ligne — les frais réseau sont encore dus.",
    publishedSuccessPendingFeeComment:
      "Votre commentaire est en ligne — les frais réseau sont encore dus.",
    publishedSuccessPendingFeeQuote:
      "Votre citation est en ligne — les frais réseau sont encore dus.",
    repairSignless: "Réparer la publication silencieuse",
    returnReminder:
      "Vous avez une publication avec des frais réseau incomplets. Votre publication est enregistrée — finalisez le paiement quand vous êtes prêt.",
    successPendingFee: "Repost enregistré — les frais réseau sont encore dus.",
    viewPendingFees: "Voir les frais en attente"
  },
  id: {
    bannerInsufficientBalance:
      "Postingan Anda sudah aktif, tetapi akun Lens Anda membutuhkan lebih banyak GHO untuk biaya jaringan.",
    bannerPending:
      "Postingan Anda sudah aktif, tetapi biaya jaringan masih tertunda. Selesaikan pembayaran untuk menyelesaikan publikasi.",
    bannerSignless:
      "Postingan Anda sudah aktif, tetapi biaya jaringan memerlukan perbaikan posting tanpa tanda tangan terlebih dahulu.",
    payNow: "Bayar biaya jaringan",
    pendingFeesDescription:
      "Postingan ini tersimpan on-chain. Selesaikan biaya jaringan untuk masing-masing di bawah.",
    pendingFeesGateHint:
      "Postingan yang dipublikasikan menunggu biaya jaringannya. Perbaiki posting tanpa tanda tangan untuk menyelesaikannya secara otomatis.",
    pendingFeesTitle: "Biaya jaringan tertunda",
    pendingSignlessRepair:
      "Perbaiki posting tanpa tanda tangan untuk menyelesaikan biaya jaringan yang tertunda.",
    publishedSuccessPendingFee:
      "Postingan Anda aktif — biaya jaringan masih tertunda.",
    publishedSuccessPendingFeeComment:
      "Komentar Anda aktif — biaya jaringan masih tertunda.",
    publishedSuccessPendingFeeQuote:
      "Kutipan Anda aktif — biaya jaringan masih tertunda.",
    repairSignless: "Perbaiki posting tanpa tanda tangan",
    returnReminder:
      "Anda memiliki postingan dengan biaya jaringan yang belum selesai. Postingan Anda tersimpan — selesaikan pembayaran saat siap.",
    successPendingFee: "Repost tersimpan — biaya jaringan masih tertunda.",
    viewPendingFees: "Lihat biaya tertunda"
  },
  ja: {
    bannerInsufficientBalance:
      "投稿は公開されていますが、ネットワーク手数料のためにLensアカウントにもっとGHOが必要です。",
    bannerPending:
      "投稿は公開されていますが、ネットワーク手数料がまだ保留中です。公開を完了するには支払いを完了してください。",
    bannerSignless:
      "投稿は公開されていますが、ネットワーク手数料の前にサイレント投稿の修復が必要です。",
    payNow: "ネットワーク手数料を支払う",
    pendingFeesDescription:
      "これらの投稿はオンチェーンに保存されています。以下で各投稿のネットワーク手数料を完了してください。",
    pendingFeesGateHint:
      "公開された投稿がネットワーク手数料を待っています。サイレント投稿を修復して自動的に完了してください。",
    pendingFeesTitle: "保留中のネットワーク手数料",
    pendingSignlessRepair:
      "保留中のネットワーク手数料を完了するにはサイレント投稿を修復してください。",
    publishedSuccessPendingFee:
      "投稿は公開されました — ネットワーク手数料はまだ未払いです。",
    publishedSuccessPendingFeeComment:
      "コメントは公開されました — ネットワーク手数料はまだ未払いです。",
    publishedSuccessPendingFeeQuote:
      "引用は公開されました — ネットワーク手数料はまだ未払いです。",
    repairSignless: "サイレント投稿を修復",
    returnReminder:
      "ネットワーク手数料が未完了の投稿があります。投稿は保存されています — 準備ができたら支払いを完了してください。",
    successPendingFee:
      "リポストを保存しました — ネットワーク手数料はまだ未払いです。",
    viewPendingFees: "保留中の手数料を表示"
  },
  ms: {
    bannerInsufficientBalance:
      "Siaran anda sudah aktif, tetapi akaun Lens anda memerlukan lebih GHO untuk yuran rangkaian.",
    bannerPending:
      "Siaran anda sudah aktif, tetapi yuran rangkaian masih tertunda. Lengkapkan pembayaran untuk menyelesaikan penerbitan.",
    bannerSignless:
      "Siaran anda sudah aktif, tetapi yuran rangkaian memerlukan pembaikan siaran senyap dahulu.",
    payNow: "Bayar yuran rangkaian",
    pendingFeesDescription:
      "Siaran ini disimpan on-chain. Lengkapkan yuran rangkaian untuk setiap satu di bawah.",
    pendingFeesGateHint:
      "Siaran yang diterbitkan menunggu yuran rangkaiannya. Baiki siaran senyap untuk melengkapkannya secara automatik.",
    pendingFeesTitle: "Yuran rangkaian tertunda",
    pendingSignlessRepair:
      "Baiki siaran senyap untuk melengkapkan yuran rangkaian yang tertunda.",
    publishedSuccessPendingFee:
      "Siaran anda aktif — yuran rangkaian masih tertunggak.",
    publishedSuccessPendingFeeComment:
      "Komen anda aktif — yuran rangkaian masih tertunggak.",
    publishedSuccessPendingFeeQuote:
      "Petikan anda aktif — yuran rangkaian masih tertunggak.",
    repairSignless: "Baiki siaran senyap",
    returnReminder:
      "Anda mempunyai siaran dengan yuran rangkaian yang tidak lengkap. Siaran anda disimpan — lengkapkan pembayaran apabila bersedia.",
    successPendingFee: "Repost disimpan — yuran rangkaian masih tertunggak.",
    viewPendingFees: "Lihat yuran tertunda"
  },
  ru: {
    bannerInsufficientBalance:
      "Ваша публикация уже в сети, но на Lens-аккаунте нужно больше GHO для сетевой комиссии.",
    bannerPending:
      "Ваша публикация уже в сети, но сетевая комиссия ещё не оплачена. Завершите оплату, чтобы закончить публикацию.",
    bannerSignless:
      "Ваша публикация уже в сети, но для сетевой комиссии сначала нужно восстановить тихую публикацию.",
    payNow: "Оплатить сетевую комиссию",
    pendingFeesDescription:
      "Эти публикации сохранены on-chain. Завершите сетевую комиссию для каждой ниже.",
    pendingFeesGateHint:
      "Опубликованная запись ждёт сетевую комиссию. Восстановите тихую публикацию, чтобы завершить автоматически.",
    pendingFeesTitle: "Ожидающие сетевые комиссии",
    pendingSignlessRepair:
      "Восстановите тихую публикацию, чтобы завершить ожидающую сетевую комиссию.",
    publishedSuccessPendingFee:
      "Публикация в сети — сетевая комиссия ещё не оплачена.",
    publishedSuccessPendingFeeComment:
      "Комментарий в сети — сетевая комиссия ещё не оплачена.",
    publishedSuccessPendingFeeQuote:
      "Цитата в сети — сетевая комиссия ещё не оплачена.",
    repairSignless: "Восстановить тихую публикацию",
    returnReminder:
      "У вас есть публикация с незавершённой сетевой комиссией. Публикация сохранена — завершите оплату, когда будете готовы.",
    successPendingFee: "Репост сохранён — сетевая комиссия ещё не оплачена.",
    viewPendingFees: "Просмотреть ожидающие комиссии"
  },
  ta: {
    bannerInsufficientBalance:
      "உங்கள் பதிவு நேரலையில் உள்ளது, ஆனால் நெட்வொர்க் கட்டணத்திற்கு உங்கள் Lens கணக்கில் மேலும் GHO தேவை.",
    bannerPending:
      "உங்கள் பதிவு நேரலையில் உள்ளது, ஆனால் நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில் உள்ளது. வெளியீட்டை முடிக்க கட்டணத்தை நிறைவு செய்யுங்கள்.",
    bannerSignless:
      "உங்கள் பதிவு நேரலையில் உள்ளது, ஆனால் நெட்வொர்க் கட்டணத்திற்கு முதலில் silent posting-ஐ சரி செய்ய வேண்டும்.",
    payNow: "நெட்வொர்க் கட்டணம் செலுத்து",
    pendingFeesDescription:
      "இந்த பதிவுகள் on-chain-ல் சேமிக்கப்பட்டுள்ளன. கீழே ஒவ்வொன்றுக்கும் நெட்வொர்க் கட்டணத்தை நிறைவு செய்யுங்கள்.",
    pendingFeesGateHint:
      "வெளியிடப்பட்ட பதிவு தனது நெட்வொர்க் கட்டணத்திற்காக காத்திருக்கிறது. தானாக நிறைவு செய்ய silent posting-ஐ சரி செய்யுங்கள்.",
    pendingFeesTitle: "நிலுவையில் உள்ள நெட்வொர்க் கட்டணங்கள்",
    pendingSignlessRepair:
      "நிலுவையில் உள்ள நெட்வொர்க் கட்டணத்தை நிறைவு செய்ய silent posting-ஐ சரி செய்யுங்கள்.",
    publishedSuccessPendingFee:
      "உங்கள் பதிவு நேரலையில் — நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில்.",
    publishedSuccessPendingFeeComment:
      "உங்கள் கருத்து நேரலையில் — நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில்.",
    publishedSuccessPendingFeeQuote:
      "உங்கள் மேற்கோள் நேரலையில் — நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில்.",
    repairSignless: "Silent posting-ஐ சரி செய்",
    returnReminder:
      "முழுமையற்ற நெட்வொர்க் கட்டணத்துடன் ஒரு பதிவு உள்ளது. உங்கள் பதிவு சேமிக்கப்பட்டுள்ளது — தயாராக இருக்கும்போது கட்டணத்தை நிறைவு செய்யுங்கள்.",
    successPendingFee: "Repost சேமிக்கப்பட்டது — நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில்.",
    viewPendingFees: "நிலுவை கட்டணங்களைக் காட்டு"
  },
  uk: {
    bannerInsufficientBalance:
      "Ваша публікація вже в мережі, але на Lens-акаунті потрібно більше GHO для мережевої комісії.",
    bannerPending:
      "Ваша публікація вже в мережі, але мережева комісія ще не сплачена. Завершіть оплату, щоб закінчити публікацію.",
    bannerSignless:
      "Ваша публікація вже в мережі, але для мережевої комісії спочатку потрібно відновити тиху публікацію.",
    payNow: "Сплатити мережеву комісію",
    pendingFeesDescription:
      "Ці публікації збережені on-chain. Завершіть мережеву комісію для кожної нижче.",
    pendingFeesGateHint:
      "Опублікований допис очікує мережеву комісію. Відновіть тиху публікацію, щоб завершити автоматично.",
    pendingFeesTitle: "Очікуючі мережеві комісії",
    pendingSignlessRepair:
      "Відновіть тиху публікацію, щоб завершити очікуючу мережеву комісію.",
    publishedSuccessPendingFee:
      "Публікація в мережі — мережева комісія ще не сплачена.",
    publishedSuccessPendingFeeComment:
      "Коментар у мережі — мережева комісія ще не сплачена.",
    publishedSuccessPendingFeeQuote:
      "Цитата в мережі — мережева комісія ще не сплачена.",
    repairSignless: "Відновити тиху публікацію",
    returnReminder:
      "У вас є публікація з незавершеною мережевою комісією. Публікацію збережено — завершіть оплату, коли будете готові.",
    successPendingFee: "Репост збережено — мережева комісія ще не сплачена.",
    viewPendingFees: "Переглянути очікуючі комісії"
  },
  vi: {
    bannerInsufficientBalance:
      "Bài đăng của bạn đã hoạt động, nhưng tài khoản Lens cần thêm GHO cho phí mạng.",
    bannerPending:
      "Bài đăng của bạn đã hoạt động, nhưng phí mạng vẫn đang chờ. Hoàn tất thanh toán để kết thúc đăng bài.",
    bannerSignless:
      "Bài đăng của bạn đã hoạt động, nhưng phí mạng cần sửa đăng im lặng trước.",
    payNow: "Thanh toán phí mạng",
    pendingFeesDescription:
      "Các bài đăng này được lưu on-chain. Hoàn tất phí mạng cho từng bài bên dưới.",
    pendingFeesGateHint:
      "Một bài đăng đã xuất bản đang chờ phí mạng. Sửa đăng im lặng để hoàn tất tự động.",
    pendingFeesTitle: "Phí mạng đang chờ",
    pendingSignlessRepair: "Sửa đăng im lặng để hoàn tất phí mạng đang chờ.",
    publishedSuccessPendingFee:
      "Bài đăng đã hoạt động — phí mạng vẫn chưa thanh toán.",
    publishedSuccessPendingFeeComment:
      "Bình luận đã hoạt động — phí mạng vẫn chưa thanh toán.",
    publishedSuccessPendingFeeQuote:
      "Trích dẫn đã hoạt động — phí mạng vẫn chưa thanh toán.",
    repairSignless: "Sửa đăng im lặng",
    returnReminder:
      "Bạn có bài đăng với phí mạng chưa hoàn tất. Bài đăng đã được lưu — hoàn tất thanh toán khi sẵn sàng.",
    successPendingFee: "Repost đã lưu — phí mạng vẫn chưa thanh toán.",
    viewPendingFees: "Xem phí đang chờ"
  },
  zh: {
    bannerInsufficientBalance:
      "您的帖子已上线，但 Lens 账户需要更多 GHO 来支付网络费用。",
    bannerPending: "您的帖子已上线，但网络费用仍待完成。请完成支付以结束发布。",
    bannerSignless: "您的帖子已上线，但网络费用需要先修复静默发布。",
    payNow: "支付网络费用",
    pendingFeesDescription:
      "这些帖子已保存在链上。请在下方完成每条帖子的网络费用。",
    pendingFeesGateHint:
      "已发布的帖子正在等待网络费用。修复静默发布以自动完成。",
    pendingFeesTitle: "待处理网络费用",
    pendingSignlessRepair: "修复静默发布以完成待处理的网络费用。",
    publishedSuccessPendingFee: "帖子已上线 — 网络费用仍待支付。",
    publishedSuccessPendingFeeComment: "评论已上线 — 网络费用仍待支付。",
    publishedSuccessPendingFeeQuote: "引用已上线 — 网络费用仍待支付。",
    repairSignless: "修复静默发布",
    returnReminder:
      "您有一条帖子网络费用未完成。帖子已保存 — 准备好后请完成支付。",
    successPendingFee: "转帖已保存 — 网络费用仍待支付。",
    viewPendingFees: "查看待处理费用"
  }
};

const referral = {
  de: {
    footer: "Empfehlung",
    premium: "Empfehlungslinks erstellen und Hey Points verdienen",
    settings: "Empfehlungsprogramm"
  },
  es: {
    footer: "Referidos",
    premium: "Crea enlaces de referidos y gana Hey Points",
    settings: "Programa de referidos"
  },
  fr: {
    footer: "Parrainage",
    premium: "Créez des liens de parrainage et gagnez des Hey Points",
    settings: "Programme de parrainage"
  },
  id: {
    footer: "Rujukan",
    premium: "Buat tautan referral dan dapatkan Hey Points",
    settings: "Program referral"
  },
  ja: {
    footer: "紹介",
    premium: "紹介リンクを作成してHey Pointsを獲得",
    settings: "紹介プログラム"
  },
  ms: {
    footer: "Rujukan",
    premium: "Cipta pautan rujukan dan dapatkan Hey Points",
    settings: "Program rujukan"
  },
  ru: {
    footer: "Рефералы",
    premium: "Создавайте реферальные ссылки и зарабатывайте Hey Points",
    settings: "Реферальная программа"
  },
  ta: {
    footer: "பரிந்துரை",
    premium: "பரிந்துரை இணைப்புகளை உருவாக்கி Hey Points பெறுங்கள்",
    settings: "பரிந்துரை திட்டம்"
  },
  uk: {
    footer: "Реферали",
    premium: "Створюйте реферальні посилання та заробляйте Hey Points",
    settings: "Реферальна програма"
  },
  vi: {
    footer: "Giới thiệu",
    premium: "Tạo liên kết giới thiệu và kiếm Hey Points",
    settings: "Chương trình giới thiệu"
  },
  zh: {
    footer: "推荐",
    premium: "创建推荐链接并赚取 Hey Points",
    settings: "推荐计划"
  }
};

const signlessReconnect = {
  de: {
    action: "Wallet-Verbindung erneut versuchen",
    description:
      "Deine Wallet ist nicht verbunden. Verbinde sie erneut, um stilles Posten zu bestätigen."
  },
  es: {
    action: "Reintentar conexión de billetera",
    description:
      "Tu billetera no está conectada. Vuelve a conectarla para confirmar la publicación silenciosa."
  },
  fr: {
    action: "Réessayer la connexion du portefeuille",
    description:
      "Votre portefeuille n'est pas connecté. Reconnectez-le pour confirmer la publication silencieuse."
  },
  id: {
    action: "Coba lagi koneksi dompet",
    description:
      "Dompet Anda tidak terhubung. Hubungkan kembali untuk mengonfirmasi posting tanpa tanda tangan."
  },
  ja: {
    action: "ウォレット接続を再試行",
    description:
      "ウォレットが接続されていません。サイレント投稿を確認するために再接続してください。"
  },
  ms: {
    action: "Cuba semula sambungan dompet",
    description:
      "Dompet anda tidak disambungkan. Sambung semula untuk mengesahkan siaran senyap."
  },
  ru: {
    action: "Повторить подключение кошелька",
    description:
      "Кошелёк не подключён. Подключите его снова, чтобы подтвердить тихую публикацию."
  },
  ta: {
    action: "Wallet இணைப்பை மீண்டும் முயற்சி",
    description:
      "உங்கள் wallet இணைக்கப்படவில்லை. Silent posting-ஐ உறுதிப்படுத்த மீண்டும் இணைக்கவும்."
  },
  uk: {
    action: "Повторити підключення гаманця",
    description:
      "Гаманець не підключено. Підключіть його знову, щоб підтвердити тиху публікацію."
  },
  vi: {
    action: "Thử lại kết nối ví",
    description:
      "Ví của bạn chưa được kết nối. Kết nối lại để xác nhận đăng im lặng."
  },
  zh: {
    action: "重试钱包连接",
    description: "您的钱包未连接。请重新连接以确认静默发布。"
  }
};

const localeExtras = {
  de: {
    "account.follower": "Abonnent",
    "group.admins.label": "Administrator",
    "group.settings.name": "Gruppenname",
    "groups.create.name": "Gruppenname",
    "home.contentFeed.audio": "Ton",
    "home.contentFeed.text": "Textinhalt",
    "post.publicationType.repost": "Weiterleitung",
    "post.stats.repost": "Weiterleitung",
    "post.translate.toggleOriginal": "Originaltext",
    "settings.manager": "Kontoverwaltung",
    "settings.personalizePage.bio": "Biografie",
    "settings.personalizePage.name": "Anzeigename",
    "shared.video.live": "DIREKT",
    "wallet.notLoggedIn.pageTitle": "Konto-Wallet",
    "wallet.publicationKind.repost.label": "Weiterleitung",
    "wallet.title": "Konto-Wallet"
  },
  es: {
    "account.socialPayment.breakdownTotal": "Importe total",
    "home.contentFeed.audio": "Contenido de audio",
    "post.translate.toggleOriginal": "Ver original"
  },
  fr: {
    "account.socialPayment.breakdownTotal": "Montant total",
    "group.settings.description": "Description du groupe",
    "groups.create.descriptionLabel": "Description du groupe",
    "home.contentFeed.audio": "Contenu audio",
    "home.contentFeed.images": "Contenu visuel",
    "home.feed.discussions": "Fil de discussion",
    "home.feed.discussionsShort": "Fils",
    "navbar.notifications": "Alertes",
    "notifications.feed.mentions": "Mentions dans les publications",
    "notifications.feed.mentionsShort": "Mention",
    "post.translate.toggleOriginal": "Voir l'original",
    "shared.report.reason.post.violence": "Contenu violent"
  },
  id: {
    "account.feed.media": "Multimedia",
    "account.socialPayment.breakdownTotal": "Jumlah total",
    "common.accessibility.tip": "Sumbangan",
    "group.admins.label": "Administrator",
    "home.composer.media": "Multimedia",
    "home.contentFeed.audio": "Suara",
    "notifications.types.repost": "repost ulang",
    "post.stats.tip": "Sumbangan",
    "settings.personalizePage.bio": "Biografi",
    "shared.topUp.deposit": "Setor {amount} {symbol}"
  },
  ms: {
    "account.editAccountShort": "Sunting",
    "account.feed.media": "Multimedia",
    "common.accessibility.tip": "Sumbangan",
    "home.composer.media": "Multimedia",
    "home.contentFeed.audio": "Bunyi",
    "post.stats.tip": "Sumbangan",
    "settings.personalizePage.bio": "Biografi",
    "shared.topUp.deposit": "Tambah {amount} {symbol}"
  }
};

const buildFeePipelineKeys = (locale) => {
  const fp = feePipeline[locale];
  if (!fp) {
    return {};
  }

  return {
    "post.feePipeline.bannerInsufficientBalance": fp.bannerInsufficientBalance,
    "post.feePipeline.bannerPending": fp.bannerPending,
    "post.feePipeline.bannerSignless": fp.bannerSignless,
    "post.feePipeline.payNow": fp.payNow,
    "post.feePipeline.pendingFeesDescription": fp.pendingFeesDescription,
    "post.feePipeline.pendingFeesGateHint": fp.pendingFeesGateHint,
    "post.feePipeline.pendingFeesTitle": fp.pendingFeesTitle,
    "post.feePipeline.pendingSignlessRepair": fp.pendingSignlessRepair,
    "post.feePipeline.repairSignless": fp.repairSignless,
    "post.feePipeline.returnReminder": fp.returnReminder,
    "post.feePipeline.viewPendingFees": fp.viewPendingFees,
    "post.publish.publishedSuccessPendingFee": fp.publishedSuccessPendingFee,
    "post.publish.publishedSuccessPendingFeeComment":
      fp.publishedSuccessPendingFeeComment,
    "post.publish.publishedSuccessPendingFeeQuote":
      fp.publishedSuccessPendingFeeQuote,
    "post.repost.successPendingFee": fp.successPendingFee
  };
};

const buildReferralKeys = (locale) => {
  const ref = referral[locale];
  if (!ref) {
    return {};
  }

  return {
    "footer.referral": ref.footer,
    "premium.tierDescriptionReferralLink": ref.premium,
    "settings.referral": ref.settings
  };
};

const buildSignlessKeys = (locale) => {
  const signless = signlessReconnect[locale];
  if (!signless) {
    return {};
  }

  return {
    "settings.signlessPage.gateWalletReconnectAction": signless.action,
    "settings.signlessPage.gateWalletReconnectDescription": signless.description
  };
};

const locales = [
  "de",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "uk",
  "vi",
  "zh"
];

for (const locale of locales) {
  const filePath = path.join(overridesDir, `${locale}.json`);
  const current = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const extras = {
    ...buildFeePipelineKeys(locale),
    ...buildReferralKeys(locale),
    ...buildSignlessKeys(locale),
    ...(localeExtras[locale] ?? {})
  };
  const merged = { ...current, ...extras };
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`${locale}: patched ${Object.keys(extras).length} keys`);
}
