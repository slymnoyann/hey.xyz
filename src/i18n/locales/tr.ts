import type en from "./en";

const tr: typeof en = {
  account: {
    accountOfAria: "{name} hesabı",
    blockedByMe: "{username} kullanıcısını engelledin",
    blockedMe: "{username} seni engelledi",
    deleted: "Hesap silindi",
    deletedAccountName: "Silinmiş hesap",
    editAccount: "Hesabı düzenle",
    editAccountShort: "Hesabı düzenle",
    feed: {
      collected: "Toplananlar",
      emptyCollected: "henüz hiçbir şey toplamadı",
      emptyFeed: "henüz akışında hiç gönderi yok",
      emptyMedia: "henüz medya paylaşmadı",
      emptyReplies: "henüz kimseye yanıt vermedi",
      failedToLoad: "Hesap akışı yüklenemedi",
      feed: "Akış",
      guestFeed: {
        followTitle: "@{name} adlı kişiyi takip etmek için Hey'e katıl",
        message: "Yeni gönderilerini akışında görmek için takip et.",
        title: "Paylaşımlar"
      },
      media: "Medya",
      pinned: "Sabitlendi",
      replies: "Yanıtlar",
      searchAria: "Bu hesabın gönderilerinde ara",
      searchEmpty: "Eşleşen gönderi yok",
      searchPlaceholder: "Gönderilerde ara"
    },
    follow: "Takip et",
    follower: "Takipçi",
    followers: "Takipçi",
    followersModal: {
      empty: "henüz takipçisi yok.",
      followingEmpty: "henüz kimseyi takip etmiyor.",
      mutualEmpty: "henüz ortak takipçisi yok."
    },
    followersYouKnow: {
      and: "ve",
      followedBy: "{names} takip ediyor",
      fourPlus: "{name0}, {name1}, {name2} ve diğerleri",
      mutualTitle: "Ortak takipçiler",
      other: "kişi daha",
      others: "kişi daha",
      threeNames: "{name0}, {name1} ve {name2}",
      threeNamesWithCount: "{name0}, {name1}, {name2} ve {count} {othersLabel}",
      threeNamesWithMore: "{name0}, {name1}, {name2} ve {count} kişi daha",
      twoNames: "{name0} ve {name1}"
    },
    following: "Takip edilen",
    followingShort: "Takip edilen",
    followShort: "Takip et",
    followsYou: "Seni takip ediyor",
    foundedCommunities: {
      title: "Kurduğu topluluklar"
    },
    joined: "Katılım: {date}",
    menu: {
      block: "Engelle",
      copyLink: "Bağlantıyı kopyala",
      linkCopied: "Bağlantı kopyalandı",
      more: "Daha fazlası",
      mute: "Sessize al",
      report: "Hesabı bildir",
      unblock: "Engeli kaldır",
      unmute: "Sessizi kaldır",
      viewOnExplorer: "Explorer'da görüntüle"
    },
    metaDescription: "{name} ({username}) Hey'de",
    otherLensAccounts: "Diğer Lens hesapları",
    pageTitle: "{name} ({username}) • Hey",
    post: "Gönderi",
    posts: "Gönderi",
    premiumUpgrade: "Yükselt",
    sendGiftUltra: "Ultra hediye gönder",
    shortcutsTitle: "Hesap",
    socialPayment: {
      and: "ve",
      breakdownActionHub: "Etkileşim ücreti (Action Hub)",
      breakdownHeading: "Zincir üstü döküm",
      breakdownNote:
        "Toplam, etkileşim ücreti (Action Hub) ile gönderi kuralı ücreti (Post Rule) tutarlarının toplamıdır. Her ücretli etkileşim tek bir yoldan ödenmelidir; her iki satır da sıfırdan büyükse, görünen yorum, yeniden paylaşım ve alıntılarla karşılaştır.",
      breakdownPostRule: "Gönderi kuralı ücreti (Post Rule)",
      breakdownTotal: "Toplam",
      close: "Kapat",
      comments: "yorumlar",
      detailsIntro:
        "Bu bakiyeler, başkaları ilgili içerik için ücretli işlemler kullandığında zincir üzerinde birikir; örneğin",
      detailsOutro:
        " gibi işlemler için - bunlar uygulama ayarlarına göre belirlenir. Tutarlar protokolden okunur ve yalnızca bilgilendirme amaçlıdır; bağlı cüzdanındaki varlıkları temsil etmez.",
      openEarningsAria: "Sosyal ödeme kazançları açıklamasını aç",
      openPostEarningsAria:
        "Bu gönderi için sosyal ödeme kazançları açıklamasını aç",
      postSummaryOther:
        "Bu gönderinin yazarı, Hey üzerindeki bu yayın için sosyal ödeme ücretlerinden toplam {amount} tutarında pay biriktirdi.",
      postSummaryOwner:
        "Bu gönderide Hey sosyal ödeme ücretlerinden toplam {amount} kazandın.",
      quotes: "alıntı gönderileri",
      reposts: "yeniden paylaşımlar",
      summaryOther:
        "Bu hesap, yayınlarına bağlı Hey sosyal ödeme ücretlerinden toplam {amount} kazandı.",
      summaryOwner:
        "Yayınlarına bağlı Hey sosyal ödeme ücretlerinden toplam {amount} kazandın.",
      title: "Sosyal ödeme kazançları",
      tooltip:
        "Sosyal ödeme ücretlerinden toplam {symbol} ({amount}). Ayrıntılar için tıkla."
    },
    superFollowShort: "Süper takip",
    unfollow: "Takibi bırak",
    unfollowShort: "Takibi bırak",
    viewCover: "Kapak fotoğrafını görüntüle"
  },
  auth: {
    changeWallet: "Cüzdanı değiştir",
    chooseAccountDescription:
      "Hesabını profil menüsünden daha sonra değiştirebilirsin.",
    chooseAccountTitle: "Hangi hesapla giriş yapacaksın?",
    connectWalletDescription: "Devam etmek için cüzdanını bağla.",
    errorBoundaryClose: "Kapat",
    errorBoundaryTitle: "Girişte bir sorun oluştu",
    guestIntent: {
      bookmarkTitle: "Bu gönderiyi kaydetmek için Hey'e katıl",
      commentTitle: "Bu gönderiye yanıt vermek için Hey'e katıl",
      followTitle: "@{name} adlı kişiyi takip etmek için Hey'e katıl",
      likeTitle: "Bu gönderiyi beğenmek için Hey'e katıl",
      postTitle: "Paylaşım yapmak için Hey'e katıl",
      quoteTitle: "Bu gönderiyi alıntılamak için Hey'e katıl",
      repostTitle: "Bunu yeniden paylaşmak için Hey'e katıl",
      tipTitle: "Bahşiş göndermek için Hey'e katıl",
      willFinish: "Giriş yap, işlemi senin adına tamamlayalım."
    },
    loadingAccounts: "Yönettiğin hesaplar yükleniyor…",
    loginTitle: "Hey'e giriş yap",
    signMessageDescription:
      "Hey, bu adresin sahibi olduğunu doğrulamak için bu imzayı kullanır.",
    signMessageTitle: "Lütfen mesajı imzala.",
    signup: {
      alreadyHaveAccount: "Zaten hesabın var mı? Giriş yap",
      available: "Bu kullanıcı adı müsait",
      availableHandle: "@lens/{handle} senin olabilir",
      backToUsername: "Kullanıcı adına dön",
      checking: "Kontrol ediliyor…",
      hopeGoodOne: "Kısa ve akılda kalıcı bir ad seç.",
      mintingDescription:
        "Bu işlem birkaç saniye ile birkaç dakika sürebilir. Lütfen bekle.",
      mintingSlow: "Beklenenden uzun sürüyor…",
      mintingTitle: "Hesabın hazırlanıyor",
      reconnectDescription:
        "Hesabın hâlâ oluşturuluyor. Devam etmek için aynı cüzdanı yeniden bağla.",
      reconnectTitle: "Bitirmek için cüzdanı yeniden bağla",
      redirectFailed: "Giriş tamamlanamadı. Aşağıdaki düğmeyle yeniden dene.",
      redirecting: "Hesabına yönlendiriliyorsun…",
      requirements: "Ücretsiz · Cüzdan gerekir · Yaklaşık 1 dakika",
      stepDone: "Bitti",
      stepUsername: "Kullanıcı adı",
      stepWallet: "Cüzdan",
      submit: "Kayıt ol",
      successDescription:
        "Hey'e hoş geldin. Gönderi paylaşmaya ve diğer kullanıcılarla bağlantı kurmaya başlayabilirsin.",
      successEmojiAlt: "Baş dönmesi emojisi",
      successTitle: "Hesabın hazır",
      suggestionsTitle: "Bunlardan birini dene:",
      unavailable: "Bu kullanıcı adı alınamıyor",
      usernameLabel: "Kullanıcı adı",
      usernamePlaceholder: "kullaniciadi",
      usernameRules: "{min}–{max} karakter, küçük harf, rakam ve alt çizgi",
      validation: {
        usernameMax: "Kullanıcı adı en fazla 26 karakter olabilir",
        usernameMin: "Kullanıcı adı en az 5 karakter olmalıdır",
        usernamePattern:
          "Kullanıcı adı yalnızca küçük harf, rakam ve alt çizgi (_) içerebilir"
      },
      welcomeDescription:
        "Başlamak için bir kullanıcı adı seç. İstediğin zaman değiştirebilirsin.",
      welcomeTitle: "Hey'e hoş geldin"
    },
    signupCard: {
      button: "Hemen kayıt ol",
      title: "Hey hesabını oluştur"
    },
    signupTitle: "Hey'e kayıt ol",
    wallet: {
      browser: "Tarayıcı cüzdanı",
      cancelRequest: "Vazgeç",
      confirmBody:
        "Onayladıktan sonra Hey'e dön. İşlem kendiliğinden tamamlanır.",
      confirmTitle: "{name} içinde onayla",
      metaMaskBrowser: "MetaMask tarayıcısında aç",
      mobileGuide: "Cüzdan uygulamasında onayla, sonra buraya dön.",
      openApp: "{name} uygulamasını aç",
      sendingTitle: "İstek cüzdanına gönderiliyor…",
      walletApp: "Cüzdan",
      walletConnect: "WalletConnect"
    },
    walletTermsPrefix: "Cüzdanı bağlayarak şunları kabul etmiş olursun:"
  },
  bookmarks: {
    empty: "Henüz yer imin yok. Kaydettiğin gönderiler burada seni bekler.",
    failedToLoad: "Yer imleri yüklenemedi"
  },
  comment: {
    empty: "İlk yorumu sen yaz",
    failedToLoad: "Yorumlar yüklenemedi",
    failedToLoadMore: "Daha fazla yorum yüklenemedi",
    hideMore: "Ek yorumları gizle",
    noMoreReplies: "Başka yanıt yok",
    replyingTo: "Yanıt verilen",
    replyingToAria: "{username} kullanıcısına yanıt",
    replyingToUser: "{username} adlı kullanıcıya yanıt olarak",
    showMore: "Daha fazla yorum göster"
  },
  common: {
    accessibility: {
      breadcrumb: "İçerik haritası",
      clearSearch: "Aramayı temizle",
      close: "Kapat",
      createPostHint: "Gönderi oluşturmayı açar",
      dismiss: "Kapat",
      imageCredit: "Görsel kredisi",
      imagePosition: "{current} / {total}",
      likeHint: "Bu gönderiyi beğen",
      mute: "Sesi kapat",
      nextImage: "Sonraki görsel",
      nextReel: "Sonraki reel",
      notifications: "Bildirimler",
      notificationsCount: "{count} yeni bildirim",
      previousImage: "Önceki görsel",
      previousReel: "Önceki reel",
      seek: "Oynatma konumu",
      skipToMain: "Ana içeriğe geç",
      slider: "Kaydırıcı",
      superFollow: "Süper takip",

      tip: "Bahşiş",
      toggle: "Aç/Kapat",
      unmute: "Sesi aç",
      volume: "Ses"
    },
    attachmentAlt: "Gönderi eki",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Panoya kopyalama bu tarayıcıda kullanılamıyor",
    conjunction: {
      and: "ve"
    },
    copyFailed: "Kopyalanamadı",
    croppedPreview: {
      account: "Profil fotoğrafı kırpma önizlemesi",
      cover: "Kapak fotoğrafı kırpma önizlemesi"
    },
    datetime: {
      accountJoined: "MMMM YYYY",
      collectEnd: "D MMM YYYY HH:mm",
      fullPost: "HH:mm · D MMM YYYY",
      premiumExpiry: "D MMMM YYYY",
      session: "D MMM YYYY - HH:mm:ss"
    },
    errors: {
      appNeedsRefresh:
        "Bu sayfada bir sorun oluştu. Devam etmek için sayfayı yenile.",
      chainSerializerUnavailable: "Zincir işlem serileştiricisi kullanılamıyor",
      checkConnection: "Bağlantını kontrol edip tekrar dene.",
      gmNotSupportedOnNetwork: "Bu ağda GM desteklenmiyor.",
      insufficientFunds: "Yetersiz bakiye",
      invalidAddress: "Geçerli bir cüzdan adresi gir.",
      invalidSessionSigner: "Geçersiz oturum imzalayıcı adresi",
      signlessSessionMissing:
        "Sessiz paylaşım oturum anahtarı eksik. Devam etmek için kurulumu tamamla.",
      signlessSessionNotRegistered:
        "Sessiz paylaşım oturum anahtarı hesap yöneticisi olarak kayıtlı değil.",
      signlessSessionUnhealthy:
        "Sessiz paylaşım tam olarak kurulu değil. Devam etmek için kurulumu tamamla.",
      signWallet: "Lütfen işlemi cüzdanında onayla.",
      somethingWentWrong: "Bir sorun oluştu.",
      temporaryServerError:
        "Hizmet geçici olarak kullanılamıyor. Lütfen birazdan tekrar dene.",
      transactionFailed: "İşlem tamamlanamadı",
      unsupportedChain: "Desteklenmeyen zincir",
      uploadToIpfsFailed: "IPFS yüklemesi başarısız",
      walletAccountRequired: "Cüzdan hesabı gerekli",
      walletNotConnected: "Cüzdan bağlı değil"
    },
    giphyAlt: "Giphy",
    goBack: "Geri dön",
    lensLogoAlt: "Lens logosu",
    loader: {
      editingPost: "Gönderi düzenleniyor…",
      loadingManagedAccounts: "Yönettiğin hesaplar yükleniyor…",
      loadingSuperFollow: "Süper takip bilgileri yükleniyor",
      searchingUsers: "Kullanıcılar aranıyor"
    },
    meta: {
      defaultDescription:
        "Hey, kullanıcıların izinsiz bir onchain sosyal grafikte paylaşım yaptığı, etkileşim kurduğu ve sosyal ödemelerle kazandığı merkeziyetsiz bir sosyal medya uygulamasıdır.",
      defaultTitle: "Hey - Merkeziyetsiz Sosyal Medya"
    },
    network: {
      backOnline: "Tekrar çevrimiçisin. Yenileniyor…",
      offline: "Çevrimdışısın. Bağlantı gelince akışlar yenilenecek."
    },
    reels: {
      backToStart: "Başa dön",
      commentsTitle: "Yorumlar",
      hideControls: "Denetimleri gizle",
      loadingMore: "Daha fazla yükleniyor…",
      loadMoreComments: "Daha fazla yorum yükle",
      open: "Reels'i aç",
      playbackSpeed: "Oynatma hızı",
      resetZoom: "Sıfırla",
      showControls: "Denetimleri göster",
      swipeUpHint: "Sonraki için yukarı kaydır",
      title: "Reels",
      unmute: "Sesi aç",
      videoLoadFailed: "Video yüklenemedi",
      writeReply: "Yanıt yaz…"
    },
    retry: "Yeniden dene",
    session: {
      ended:
        "Hey oturumunun süresi doldu. Lütfen yeniden giriş yap. Cüzdanın hâlâ bağlı görünebilir; bu ayrı bir durumdur ve sorun değil.",
      offline:
        "Bağlantı kesildi. Oturumun açık kaldı - çevrimiçi olduğunda verilerin senkronize edilecek."
    },
    videoThumbnailAlt: "Önizleme görseli",
    view: "Görüntüle",
    walletErrors: {
      feeRetryHint: "Bu sekmeyi kapatma. Biraz bekleyip Yeniden dene'ye dokun.",
      noActiveConnection: "Aktif bir cüzdan bağlantısı bulunamadı.",
      socialPaymentDisconnected: "Ücret adımı tamamlanamadı. Tekrar dene."
    },
    websiteAlt: "Web sitesi",
    xLogoAlt: "X logosu"
  },
  connect: {
    description: "Takip edebileceğin üyeleri keşfet.",
    empty:
      "Önerilen herkesi zaten takip ediyorsun veya şu an öneri bulunmuyor.",
    loadFailed: "Bağlantı önerileri yüklenemedi",
    sectionEnterprise: "Ultra üyeler",
    sectionPro: "Pro üyeler"
  },
  embedPage: {
    codeCopied: "Embed kodu kopyalandı",
    codeHeading: "Embed kodu",
    copyCode: "Kodu kopyala",
    intro:
      "Herkese açık Hey gönderilerini hafif bir widget ile sitene gömebilirsin. Önizlemek için aşağıya bir gönderi linki yapıştır veya herhangi bir gönderinin Paylaş menüsünden embed kodunu kopyala.",
    linkDefaultHint:
      "Henüz link yok, bu yüzden varsayılan örnek gönderi gösteriliyor.",
    linkHeading: "Gönderi linki",
    linkInvalid: "Geçerli bir hey.xyz gönderi linki yapıştır.",
    linkLabel: "Hey gönderi URL’si",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Yalnızca herkese açık, kısıtsız gönderiler gömülebilir. Silinen veya yalnızca takipçilere açık gönderilerde kullanılamaz durumu görünür.",
    pageTitle: "Gönderi gömme",
    previewHeading: "Önizleme",
    title: "Gönderi gömme"
  },
  experience: {
    authors: "7 gündeki yazarlar",
    checkStatus: "Durumu kontrol et",
    dailyIncluded:
      "Günlük alınan HP de sayılır. Yedinci damgada Ultra dâhil herkese bir defa 7 HP eklenir.",
    discuss: "Konuşmalara göz at",
    eligible:
      "Aktif üyeler ({tiers}) arasında HP sıralamasında ilk {rank} kişiye GHO ödülü verilir.",
    finished: "Tamamlandı",
    hpSplit:
      "Görevler +{earned} HP · Alınan {taskHp} HP · Alınabilir {claimable} HP",
    interests: "En fazla 3 ilgi alanı seç",
    invalidSlippage:
      "0 ile 100 arasında bir yüzde gir (en fazla 2 ondalık basamak)",
    joinHint:
      "Giriş yaptıktan sonra kuralları inceleyip katılımını onaylayabilirsin.",
    latest: "Son etkinlik",
    skip: "Atla",
    today: "Bugün toplam +{total} HP",
    tomorrowCap: "Yarın görevlerden en fazla {max} HP",
    unconfirmed:
      "İşlem henüz doğrulanmadı. Tekrar göndermeden önce durumunu kontrol et."
  },
  footer: {
    developer: "Geliştirici",
    embed: "Gömme",
    guidelines: "Topluluk kuralları",
    hey: "Hey Lens'te",
    howItWorks: "Nasıl çalışır?",
    privacy: "Gizlilik",
    referral: "Referans",
    socialPayment: "Sosyal ödeme",
    support: "Destek",
    terms: "Koşullar"
  },
  group: {
    admins: {
      empty: "Yönetici yok",
      failedToLoad: "Yöneticiler yüklenemedi",
      label: "Yönetici",
      labelPlural: "Yönetici",
      title: "Topluluk yöneticileri"
    },
    banned: {
      empty: "Yasaklı hesap yok",
      failedToLoad: "Yasaklı hesaplar yüklenemedi",
      message:
        "Yasağın kaldırılması için lütfen topluluk sahibiyle iletişime geç.",
      title: "Bu topluluktan yasaklandın",
      unban: "Yasağı kaldır",
      unbanned: "Hesabın yasağı kaldırıldı"
    },
    created: "Oluşturuldu: {date}",
    feed: {
      empty: "Bu toplulukta henüz gönderi yok",
      emptyFeed: "Bu toplulukta henüz gönderi yok",
      emptyMedia: "Bu toplulukta henüz medya yok",
      emptyReplies: "Bu toplulukta henüz yanıt yok",
      failedToLoad: "Topluluk akışı yüklenemedi"
    },
    join: {
      cancelRequest: "İsteği iptal et",
      cannotJoin: "Katılamazsın",
      confirming: "Topluluğa katılım onaylanıyor…",
      confirmingRequest: "Katılım isteği gönderiliyor…",
      failed: "Bu topluluğa katılamadın",
      joined: "Katıldın",
      label: "Katıl",
      loading: "Süper katılım yükleniyor",
      loginToJoin: "Katılmak için giriş yap",
      requestCancelled: "İstek iptal edildi",
      requestSent: "İstek gönderildi",
      requestToJoin: "Katılım isteği gönder",
      success: "Topluluğa katıldın",
      superJoin: "Süper katılım",
      superJoinDescription: "Hey'de sevdiğin topluluğu destekle.",
      tokenGated: "Token gerekli"
    },
    leave: {
      label: "Ayrıl",
      success: "Topluluktan ayrıldın"
    },
    members: {
      adminAdded: "Yönetici eklendi",
      adminRemoved: "Yöneticilik kaldırıldı",
      ban: "Hesabı yasakla",
      banned: "Hesap yasaklandı",
      empty: "Toplulukta henüz üye yok.",
      failedToLoad: "Üyeler yüklenemedi",
      kick: "Topluluktan çıkar",
      kicked: "Hesap topluluktan çıkarıldı",
      makeAdmin: "Yönetici yap",
      member: "Üye",
      members: "Üye",
      removeAdmin: "Yöneticiliği kaldır",
      searchEmpty: "Aramanızla eşleşen üye yok.",
      searchPlaceholder: "Üye ara",
      title: "Üyeler"
    },
    menu: {
      bannedAccounts: "Yasaklı hesaplar",
      more: "Daha fazlası",
      settings: "Topluluk ayarları"
    },
    monetize: {
      amount: "Tutar",
      amountPlaceholder: "1",
      superJoinTitle: "Süper katılım"
    },
    owner: {
      label: "Kurucu"
    },
    requests: {
      approve: "Onayla",
      approved: "İstek onaylandı",
      empty: "Bekleyen üyelik isteği yok.",
      failedToLoad: "Üyelik istekleri yüklenemedi",
      label: "İstek",
      labelPlural: "İstekler",
      reject: "Reddet",
      rejected: "İstek reddedildi",
      title: "Üyelik istekleri"
    },
    rules: {
      approvalDescription:
        "Yeni üyeler için yönetici onayı zorunlu olsun istiyorsan aç",
      approvalHeading: "Üyelik isteklerini onayla",
      approvalUpdated: "Onay kuralı güncellendi"
    },
    settings: {
      changePhoto: "Topluluk görselini değiştir",
      description: "Açıklama",
      descriptionPlaceholder: "Topluluğun hakkında kısaca bilgi ver",
      groupAddress: "Topluluk adresi",
      monetize: "Gelir",
      name: "Ad",
      namePlaceholder: "Milady",
      personalize: "Görünüm",
      rules: "Kurallar",
      rulesTitle: "Kural ayarları",
      title: "Ayarlar",
      updated: "Topluluk güncellendi",
      validation: {
        descriptionMax: "Açıklama en fazla 260 karakter olabilir",
        nameMax: "Ad en fazla 100 karakter olabilir",
        namePattern: "Ad boşluk veya özel karakter içeremez"
      }
    },
    share: {
      aria: "Topluluğu paylaş"
    }
  },
  groups: {
    create: {
      button: "Topluluk oluştur",
      description:
        "Ortak ilgi alanları için kendi alanını kur ve üyelerini topla.",
      descriptionLabel: "Açıklama",
      descriptionPlaceholder: "İsteğe bağlı ek bilgiler",
      mintingDescription:
        "Bu işlem birkaç saniye ile birkaç dakika sürebilir. Lütfen bekle.",
      mintingTitle: "Topluluğun oluşturuluyor",
      name: "Ad",
      namePlaceholder: "toplulugum",
      redirecting: "Topluluğuna yönlendiriliyorsun…",
      successDescription:
        "Yeni topluluğuna hoş geldin. Gönderi paylaşmaya ve topluluğunu büyütmeye başla.",
      successEmojiAlt: "Baş dönmesi emojisi",
      successTitle: "Topluluğun hazır",
      title: "Topluluk oluştur",
      validation: {
        descriptionMax: "Açıklama en fazla 260 karakter olabilir",
        nameMax: "Ad 1 ile 50 karakter arasında olmalı",
        namePattern: "Ad boşluk veya özel karakter içeremez"
      }
    },
    empty: "Henüz topluluk yok.",
    failedToLoad: "Topluluklar yüklenemedi",
    feed: {
      managed: "Yönettiğin topluluklar",
      managedShort: "Yönettiklerin",
      popularShort: "Popüler",
      yours: "Toplulukların",
      yoursShort: "Toplulukların"
    }
  },
  guest: {
    bar: {
      dismiss: "Kapat",
      title: "Hey'e katıl"
    },
    composer: {
      cta: "Hey'e katıl",
      description: "Düşündüklerini paylaş, beğen ve yanıtla.",
      title: "Neler oluyor?"
    },
    connectPrompt:
      "Kimi takip edeceğine göz at. Takip et'e dokunarak Hey'e katıl ve akışını oluştur.",
    followProfile: "@{name} adlı kişiyi takip etmek için Hey'e katıl",
    join: {
      description: "Beğen, yanıtla ve gönderilerinden GHO kazan.",
      login: "Giriş yap",
      signup: "Hey'e katıl",
      title: "Hey'de yeni misin?"
    },
    loggedOut: "Oturumun kapatıldı.",
    replyPrompt: "Yanıtlamak için giriş yap",
    walls: {
      analytics: {
        points:
          "Gönderilerinin kaç kez görüldüğünü gör · En iyi gün ve saatini bul · Etkileşimini takip et",
        title: "Analitiğini görmek için Hey'e katıl"
      },
      bookmarks: {
        points: "Gönderileri sonrası için kaydet · Gizli tut · Her cihazda oku",
        title: "Yer imlerini görmek için Hey'e katıl"
      },
      groups: {
        points:
          "Topluluklarını bir arada tut · Üyelere gönderi paylaş · Grubunu yönet",
        title: "Topluluklarını görmek için Hey'e katıl"
      },
      notifications: {
        points:
          "Kimlerin beğendiğini gör · Yeni takipçilere karşılık ver · Bahşişleri kaçırma",
        title: "Bildirimlerini görmek için Hey'e katıl"
      },
      settings: {
        points:
          "Yanıtları kimin yazacağını seç · Kelime ve hesap sustur · Cüzdanını yönet",
        title: "Ayarlarını açmak için Hey'e katıl"
      },
      wallet: {
        points: "GHO bakiyeni gör · Kazançlarını takip et · Yatır ve çek",
        title: "Cüzdanını açmak için Hey'e katıl"
      }
    }
  },

  home: {
    composer: {
      attachMedia: "Medya ekle",
      authoredTitle: "{username} kullanıcısından {type}",
      cancel: "Vazgeç",
      characterCountAria: "{count}/{max} karakter, {remaining} kaldı",
      collect: {
        addRecipient: "Alıcı ekle",
        chargeDescription:
          "Birisi gönderini koleksiyonuna eklediğinde ücret al",
        chargeHeading: "Koleksiyon ücreti",
        collectLimit: "Koleksiyon limiti",
        duplicateRecipient: "Aynı alıcı adresi iki kez eklenemez",
        enableDescription: "Bu gönderi koleksiyona eklenebilir",
        enableHeading: "Koleksiyonu aç",
        exclusiveContentDescription: "Koleksiyonu sınırlı sayıda yap",
        exclusiveContentHeading: "Özel içerik",
        exclusivityDescription: "Yalnızca takipçiler koleksiyona ekleyebilir",
        exclusivityHeading: "Takipçilere özel",
        license: "Lisans",
        licenseAllRights: "Tüm hakları saklıdır",
        licenseCcoHelper:
          "Herkes eseri atıf veya kısıtlama olmadan kullanabilir, değiştirebilir ve paylaşabilir. CC0",
        licenseCcoLabel: "CC0 - kısıtlama yok",
        licenseCommercialHelper:
          "Toplayıcının içeriği ticari amaçlar da dahil kullanmasına izin verirsin; ancak remiks gibi türev eser oluşturup paylaşamaz.",
        licenseCommercialLabel: "Toplayıcı için ticari kullanım hakkı",
        licenseLearnMore: "Ayrıntılı bilgi",
        licenseNoGrant:
          "Toplayıcıya lisans tanımazsın; tüm haklar sende kalır.",
        licensePersonalHelper:
          "Toplayıcının içeriği kişisel, ticari olmayan amaçlarla kullanmasına izin verirsin; ancak remiks gibi türev eser oluşturup paylaşamaz.",
        licensePersonalLabel: "Toplayıcı için kişisel kullanım hakkı",
        licenseTooltip:
          "İçerik lisansları; müzik, görsel ve diğer fikri mülkiyetin nasıl kullanılacağını, paylaşılacağını ve dağıtılacağını belirler (kısıtlayıcıdan esnek düzene kadar). Bir kez verildikten sonra değiştirilemez.",
        licenseWhatsThis: "Bu nedir?",
        moduleAria: "Koleksiyon modülü",
        numberOfDays: "Gün sayısı -",
        price: "Fiyat",
        recipientAddressPlaceholder: "{address} veya wagmi",
        selectCurrency: "Para birimini seç",
        settings: "Koleksiyon ayarları",
        splitBelow: "Pay yüzdeleri %100'ün altında olamaz. Toplam:",
        splitDescription: "Koleksiyon ücretini birden fazla alıcıya böl",
        splitEvenly: "Eşit böl",
        splitExceeds: "Pay yüzdeleri %100'ü geçemez. Toplam:",
        splitHeading: "Gelir paylaşımı",
        timeLimitDescription: "Koleksiyonu belirli bir süreyle sınırla",
        timeLimitHeading: "Süre sınırı"
      },
      comment: "Yorum",
      contentWarning: {
        none: "Uyarı yok",
        noneDescription: "Bu gönderiyi akışta normal göster",
        nsfw: "NSFW",
        nsfwDescription: "Yetişkin veya işe uygun olmayan içerik",
        sensitive: "Hassas",
        sensitiveDescription: "Rahatsız edici veya hassas materyal",
        spoiler: "Spoiler",
        spoilerDescription: "Konu veya sürpriz ayrıntıları açıklar",
        title: "İçerik uyarısı",
        toolbar: "İçerik uyarısı"
      },
      createPost: "Gönderi oluştur",
      discard: "Sil",
      discardMessage: "Taslağın silinecek.",
      discardTitle: "Gönderi silinsin mi?",
      draftSaved: "Taslak kaydedildi",
      editPost: "Gönderiyi düzenle",
      emoji: "Emoji",
      emojiCategories: {
        activities: "Aktiviteler",
        animalsNature: "Hayvanlar ve doğa",
        flags: "Bayraklar",
        foodDrink: "Yiyecek ve içecek",
        objects: "Nesneler",
        recent: "Son kullanılanlar",
        smileysPeople: "Suratlar ve insanlar",
        symbols: "Semboller",
        travelPlaces: "Seyahat ve yerler"
      },
      emojiLoadError: "Emojiler yüklenirken bir hata oluştu",
      emojiSearch: "Ara",
      everyone: "Herkes",
      format: {
        bold: "Kalın",
        italic: "İtalik",
        strike: "Üstü çizili",
        toggle: "Metin biçimlendirme"
      },
      gif: "GIF",
      gifEmpty: "GIF bulunamadı",
      gifError: "GIF'ler yüklenemedi",
      gifPopular: "Popüler",
      gifPoweredBy: "Sağlayıcı:",
      gifSearch: "GIF ara",
      gifSelect: "GIF seç",
      gifTopics: {
        clap: "Alkış",
        funny: "Komik",
        happy: "Mutlu",
        love: "Aşk",
        sad: "Üzgün",
        wow: "Vay",
        yes: "Evet"
      },
      joinCommunityToPost: "Göndermek için bu topluluğa katıl",
      keepEditing: "Yazmaya devam et",
      loadFailed:
        "Gönderi oluşturucu yüklenemedi. Bağlantını kontrol edip tekrar dene.",
      loadingEmojis: "Emojiler yükleniyor…",
      media: "Medya",
      mention: {
        empty: "Kullanıcı bulunamadı",
        following: "Takip ettiklerin",
        loading: "Kişiler aranıyor…",
        recent: "Son kullanılanlar",
        thread: "Konuşma",
        title: "Birini etiketle"
      },
      myProfile: "Benim profilim",
      noMatchingCommunities: "Eşleşen topluluk yok",
      onchainGm: {
        confirming: "Onaylanıyor…",
        countdownHoursMinutes: "{hours}sa {minutes}dk",
        countdownMinutes: "{minutes}dk",
        deploy: "Dağıt",
        deployConfirmed: "Deploy işlemi onaylandı.",
        deployOnly: "Yalnızca deploy",
        deployOnNetwork: "{network} üzerinde deploy",
        deployOnNetworkAria: "{network} üzerinde deploy",
        empty: "Ağ bulunamadı",
        gmConfirmed: "GM işlemi onaylandı.",
        gmInCountdown: "{countdown} sonra GM",
        gmOnNetwork: "{network} üzerinde GM",
        menuLabel: "GM kartı",
        networkLogoAlt: "{network} logosu",
        nextGmIn: "Sonraki GM: {countdown}",
        notSupportedOnNetwork: "Bu ağda GM desteklenmiyor.",
        poweredBy: "OnchainGM tarafından desteklenmektedir",
        ready: "Hazır",
        sayGm: "GM",
        sayGmOnNetworkAria: "{network} üzerinde GM söyle",
        search: "Ağ ara",
        title: "GM kart paylaşılacak ağ",
        toolbar: "OnchainGM"
      },
      placeholder: "Neler oluyor?",
      poll: {
        addOption: "Seçenek ekle",
        allowMultiple: "Birden fazla cevap",
        allowMultipleDescription:
          "Oy verenler birden fazla seçenek işaretleyebilir",
        duration: "Anket süresi",
        duration1d: "1 gün",
        duration1h: "1 saat",
        duration3d: "3 gün",
        duration6h: "6 saat",
        duration7d: "7 gün",
        enableDescription: "Bu gönderiye zincir üstü anket ekle",
        enableHeading: "Anketi aç",
        moduleAria: "Anket",
        optionLabel: "Seçenek {index}",
        optionPlaceholder: "Seçenek {index}",
        previewAria: "Anket önizlemesi",
        removeOption: "Seçeneği kaldır",
        settings: "Anket ayarları"
      },
      post: "Gönder",
      postOptions: {
        toolbar: "Gönderi seçenekleri"
      },
      postTo: "Paylaşılacak yer",
      postToHint: "Göndermeden önce bir topluluk veya profilini seç.",
      quote: "Alıntıla",
      quoteInsteadAction: "Alıntıya çevir",
      quoteInsteadHint: "Yorum aynı zamanda alıntı yapamaz",
      removeAttachmentAria: "Eki kaldır",
      reply: "Yanıtla",
      replyPlaceholder: "Yanıtını gönder",
      reset: "Sıfırla",
      rules: {
        restrictQuotesDescription:
          "Yalnızca seni takip edenler alıntılayabilir",
        restrictQuotesHeading: "Alıntıyı takipçilerle sınırla",
        restrictRepliesDescription:
          "Yalnızca seni takip edenler yanıt yazabilir",
        restrictRepliesHeading: "Yanıtları takipçilerle sınırla",
        restrictRepostsDescription:
          "Yalnızca seni takip edenler yeniden paylaşabilir",
        restrictRepostsHeading: "Yeniden paylaşımı takipçilerle sınırla",
        title: "Kurallar",
        toolbar: "Kurallar"
      },
      save: "Kaydet",
      saveDraft: "Taslağı kaydet",
      saveDraftFailed: "Taslak kaydedilemedi. Kapatmadan önce metnini kopyala.",
      saveDraftMediaMessage:
        "Metnin döndüğünde burada olacak. Fotoğraf, video ve diğer ekler kaydedilmez.",
      saveDraftMessage:
        "Metnin döndüğünde burada olacak. Anket gibi ekler kaydedilmez.",
      saveDraftTitle: "Taslak kaydedilsin mi?",
      selectDestination: "Hedef seç",
      selectGroup: "Topluluk seç",
      special: {
        article: "Makale",
        articleHint: "İsteğe bağlı başlıklı uzun form gönderi",
        articleTitle: "Makale ayrıntıları",
        articleTitleLabel: "Başlık (isteğe bağlı)",
        articleTitlePlaceholder: "Makale başlığı",
        cancel: "İptal",
        chainIdLabel: "Zincir ID",
        clear: "Özel gönderi tipini temizle",
        embed: "Gömülü içerik",
        embedHint: "Harici bir sayfayı göm",
        embedTitle: "Gömülü URL",
        embedUrlLabel: "Gömülü URL",
        invalidChainId: "Geçerli bir zincir ID gir",
        invalidTxHash: "Geçerli bir işlem hash'i gir (0x…)",
        invalidUrl: "Geçerli bir http(s) URL gir",
        menuTitle: "Özel gönderi tipi",
        mint: "Mint",
        mintHint: "NFT mint bağlantısı paylaş",
        mintTitle: "Mint bağlantısı",
        mintUrlLabel: "Mint URL’si",
        toolbar: "Özel gönderi tipi",
        transaction: "İşlem",
        transactionHint: "Zincir üstü bir işlemi paylaş",
        transactionTitle: "İşlem ayrıntıları",
        txHashLabel: "İşlem hash'i",
        txTypeLabel: "İşlem tipi"
      },
      stockPicker: {
        empty: "Eşleşen hisse yok",
        error: "Hisseler yüklenemedi",
        hint: "Gönderine kart eklemek için bir hisse seç",
        search: "Hisse ara",
        title: "Hisse ekle",
        toolbar: "Hisse ekle"
      },
      thumbnail: {
        emptyHint: "Devam etmek için bir kapak görseli yükle.",
        generateFailed: "Video önizleme görselleri oluşturulamadı",
        title: "Kapak görseli seç",
        upload: "Yükle",
        uploadFailed: "Kapak görseli yüklenemedi"
      },
      toolbarAria: "Gönderi araç çubuğu",
      toolbarCollect: "Koleksiyona ekle",
      toolbarPoll: "Anket",
      unnamedGroup: "Adsız topluluk",
      update: "Güncelle",
      uploadAudio: "Ses yükle",
      uploadImages: "Görsel yükle",
      uploadVideo: "Video yükle",
      validation: {
        attachmentCountLimit:
          "En fazla 1 ses, 1 video veya {maxImages} görsel ekleyebilirsin",
        contentMax: "Metin en fazla 25000 karakter olabilir",
        emptyComment: "Yorum boş olamaz",
        emptyPost: "Gönderi metni boş olamaz",
        emptyQuote: "Alıntı boş olamaz",
        mentionsMax: "Tek seferde en fazla 50 kişiyi etiketleyebilirsin",
        pasteAttachmentLimit:
          "Lütfen ya 1 video ya da en fazla {maxImages} fotoğraf seç.",
        pollDuplicateOptions: "Anket seçenekleri birbirinden farklı olmalı",
        pollEmptyQuestion: "Anket yayınlamadan önce bir soru yaz",
        pollOptionCount: "Ankette 2 ile 10 arasında seçenek olmalı",
        pollOptionLength: "Her anket seçeneği 1–25 karakter olmalı",
        videoFileEmpty: "Video dosyası boş veya geçersiz",
        videoThumbnail:
          "Paylaşmadan önce geçerli bir video kapak görseli ekle.",
        waitAttachmentsUpload: "Eklerin yüklenmesinin tamamlanmasını bekle."
      }
    },
    contentFeed: {
      audio: "Ses",
      images: "Görseller",
      text: "Metin",
      video: "Video"
    },
    failedToLoadFeed: "Gönderiler yüklenemedi",
    failedToLoadHighlights: "Keşfet yüklenemedi",
    failedToLoadTimeline: "Takip edilenler yüklenemedi",
    feed: {
      addGroupFeed: "Topluluk akışı ekle",
      allPosts: "Senin için",
      allPostsShort: "Senin için",
      caughtUpDiscoverAccounts: "Hesapları keşfet",
      caughtUpExploreHighlights: "Öne çıkanları keşfet",
      caughtUpGroupSuggestions: "Topluluk önerileri",
      caughtUpSubtitle: "Yeni gönderiler için daha sonra tekrar bak",
      caughtUpTitle: "Şimdilik her şey güncel",
      commentBurstLabel: "{name} {count} yorum yaptı",
      commentOwnThreadLabel: "{name} kendi gönderisine {count} yorum yaptı",
      commentReplyContext: "{name} gönderisine yanıt",
      duplicateContentExpandAria:
        "Aynı güncellemeyi paylaşan diğer hesapları göster",
      duplicateContentShared: "aynı güncellemeyi paylaştı",
      duplicateContentShowLess: "Daha az göster",
      duplicateContentShowMore: "+{count} kişi daha",
      emptyAllPostsMessage: "Topluluklarından henüz gönderi yok.",
      emptyFollowingCta: "Hesapları keşfet",
      emptyFollowingMessage:
        "Takip ettiğin kişilerin gönderilerini burada göreceksin.",
      emptyHighlightsMessage: "Şu an trend olan bir gönderi yok.",
      emptyNoJoinedGroupsCta: "Topluluklara göz at",
      emptyPinnedAllPostsMessage: "Henüz gönderi yok.",
      following: "Takip edilenler",
      followingContextLabel: "Sadece takip ettiklerinden",
      followingShort: "Takip edilenler",
      guestFollowingMessage:
        "Takip ettiğin kişilerin gönderilerini görmek için giriş yap veya üye ol.",
      guestFollowingTitle: "Takip edilenler için giriş yap",
      guestForYouMessage:
        "Üye olduğun toplulukların zamana göre sıralanan akışını görmek için giriş yap veya üye ol.",
      guestForYouTitle: "Senin için akışını görmek için giriş yap",
      highlights: "Keşfet",
      highlightsShort: "Keşfet",
      highlightsTrendingLabel: "Trend",
      keyboardShortcutsHint:
        "n Yeni gönderi\n1–3 Sekme değiştir\nj / k Sonraki / önceki gönderi\nr Akışı yenile",
      keyboardShortcutsTitle: "Klavye kısayolları",
      listUpdated: "Liste güncellendi",
      loadingMore: "Daha fazla gönderi aranıyor…",
      loadMore: "Daha fazla yükle",
      loadMoreAria: "Daha fazla gönderi yükle",
      manageGroupFeedsHint:
        "Üye olduğun toplulukları ana sayfa sekmesi olarak sabitle. İstediğin kadar ekleyebilirsin.",
      manageGroupFeedsTitle: "Topluluk akışları",
      newPostsAvailable: "Yeni gönderiler var",
      noJoinedGroups: "Henüz katıldığın bir topluluk yok.",
      noNewPostsNow: "Şu an gösterilecek yeni gönderi yok",
      olderDivider: "Daha eski gönderiler",
      pinnedAllPosts: "Tüm gönderiler",
      pinnedAllPostsAria:
        "Hey uygulamasındaki tüm gönderileri ana sayfa çubuğunda göster",
      pinnedGroupFeedAria: "{name} topluluğunu ana sayfa çubuğunda göster",
      pullToRefreshHint: "Akışı yenilemek için aşağı çek",
      searchingMore: "Daha fazla aranıyor…",
      searchMoreRetry: "Tekrar ara",
      searchMoreRetryAria: "Daha fazla gönderi aramayı tekrar dene",
      seenDivider: "Bunları zaten gördün",
      suggestedGroups: {
        dismiss: "Öneriyi kaldır",
        scrollNext: "Daha fazla topluluk önerisi",
        scrollPrev: "Önceki topluluk önerileri",
        subtitle: "Aynı ilgi alanındaki insanlarla paylaş",
        title: "İlgini çeken topluluğa katıl, kendi akışını oluştur",
        titleJoined: "Katıldığın topluluklar"
      },
      swipeTabsHint: "Sekmeler arasında geçmek için sola veya sağa kaydır",
      tabsAriaLabel: "Ana sayfa akış filtreleri",
      viewAllComments: "Tüm yorumları gör"
    },
    firstSteps: {
      addPhoto: "Fotoğraf ekle",
      allDone: "Her şey hazır",
      allDoneBody: "Ana akışın hazır. Hey'in tadını çıkar!",
      continue: "Devam",
      dismiss: "İlk adımları gizle",
      done: "Tamamlandı",
      firstPost: "İlk gönderini paylaş",
      follow: "3 kişiyi takip et",
      goToFeed: "Akışıma git",
      joinGroup: "Bir topluluğa katıl",
      profile: "Profil fotoğrafı ve bio ekle",
      subtitle: "Ana akışını sana göre hale getirecek birkaç adım.",
      title: "Hey'de ilk adımlar"
    },
    guestFeed: {
      message: "Beğen, yanıtla ve paylaş.",
      title: "Hey'e katıl"
    },
    hero: {
      subtitle: "Hey, merkeziyetsiz ve izinsiz bir sosyal medya platformudur.",
      subtitleSecond: "İçeriğinden hemen kazanmaya başla.",
      title: "Hey'e hoş geldin"
    },
    highlightsListUpdated: "Liste güncellendi",
    highlightsListUpdatedShowAria: "Güncellenmiş öne çıkanları göster",
    loadingNewPosts: "Yeni gönderiler yükleniyor",
    newPostsCapped: "50+ yeni gönderi",
    newPostsMax: "99+ yeni gönderi",
    newPostsPlural: "{count} yeni gönderi",
    newPostsShowAria: "{label} göster",
    newPostsSingular: "1 yeni gönderi",
    noPostsFound: "Gönderi bulunamadı",
    noPostsYet: "Henüz gönderi yok",
    pullToRefresh: {
      pull: "Yenilemek için çek",
      refreshing: "Yenileniyor…"
    },
    socialPaymentFeeCheckUnavailable:
      "Sosyal ödeme ücreti doğrulaması geçici olarak kullanılamıyor. Lütfen kısa süre sonra tekrar dene.",
    socialPaymentFeeFilterUnavailable:
      "Sosyal ödeme ücretleri zincir üzerinde doğrulanamadı. Zincir bağlantısı sağlanana kadar gönderiler ve yorumlar gizlenir.",
    suggested: {
      empty: "Şu an önerebileceğimiz bir şey yok"
    }
  },
  installApp: {
    action: "Uygulamayı yükle",
    gotIt: "Anladım",
    stepAdd: "“Ana Ekrana Ekle”yi seç, sonra Hey'i oradan aç",
    stepMenu: "Tarayıcı menüsünü aç",
    stepShare: "Tarayıcındaki Paylaş simgesine dokun",
    stepsSubtitle: "İki dokunuşla Hey diğer uygulamalarının yanında.",
    stepsTitle: "Ana Ekrana Ekle",
    subtitle: "Ana ekranından aç, daha hızlı ve akıcı kullan.",
    title: "Hey'i telefonuna yükle"
  },
  language: {
    chinese: "Çince",
    description: "Hey arayüzünde kullanmak istediğin dili seç.",
    english: "İngilizce",
    french: "Fransızca",
    german: "Almanca",
    indonesian: "Endonezce",
    japanese: "Japonca",
    malay: "Malayca",
    russian: "Rusça",
    spanish: "İspanyolca",
    tamil: "Tamilce",
    title: "Dil",
    translation: {
      autoTranslate: "Gönderileri otomatik çevir",
      autoTranslateHint:
        "Akışında farklı dilde yazılan gönderileri otomatik olarak çevirir.",
      neverTranslateFrom: "Şu dilden asla çevirme",
      neverTranslateFromHint:
        "Seçilen dildeki gönderileri her zaman orijinal dilinde bırakır.",
      off: "Kapalı",
      skipKnownLanguages: "Tarayıcı dillerimi atla",
      skipKnownLanguagesHint:
        "Tarayıcının bildiği dillerdeki gönderileri otomatik çevirmez.",
      title: "Gönderi çevirisi"
    },
    turkish: "Türkçe",
    ukrainian: "Ukraynaca",
    vietnamese: "Vietnamca"
  },
  lifi: {
    allChains: "Tüm ağlar",
    approving:
      "Bu rotanın {symbol} kullanmasına izin ver. Henüz bir şey gitmez.",
    arrivedNotice: "Transferin ulaştı",
    back: "Geri",
    balance: "Bakiye {amount}",
    balanceFailed: "Bakiye alınamadı",
    basePageDescription:
      "Base köprü ve takas, ETH’yi Base üzerinde USDC ile değiştirir. Onaydan önce Hey canlı kota gösterir.",
    bestOf: "{count} rotanın en iyisi",
    carriers: "Kimlere sorulsun?",
    carriersHint:
      "Kapattığına fiyat sorulmaz. Ne kadar çok kişiye sorulursa fiyat o kadar iyi olur.",
    checkAmount: "Tutarı kontrol et",
    checkRecipient: "Alıcıyı kontrol et",
    checkWallet: "Onayladığın anda yola çıkar.",
    completedNote: "Paran yerinde.",
    connectWallet: "Cüzdanı bağla",
    cost: "Maliyet",
    costCarrier: "Taşıma ücreti",
    costMixed: "Taşıma ve fiyat farkı",
    costNetwork: "Ağ ücreti",
    costPrice: "Fiyat farkı",
    custom: "Özel",
    declined: "Cüzdanda onaylanmadı, hiçbir şey gönderilmedi.",
    duration: "Ulaşma süresi",
    dustHidden: "{count} küçük bakiye gizli",
    elsewhere: "Diğer ağlarda",
    emptySearch: "Bu aramaya uyan token yok.",
    enterAmount: "Tutar gir",
    exchangeFrom: "Ne gönderiyorsun?",
    exchangeTab: "Köprü ve takas",
    exchangeTo: "Ne almak istiyorsun?",
    factFeeBody:
      "Yalnızca ağın ve taşıyanın kendi ücretini ödersin. Ne kadar eksileceğini göndermeden önce görürsün.",
    factFeeTitle: "Hey komisyon almaz",
    factFriendBody:
      "Lens ağında Hey adını yazman yeter. Diğer ağlarda cüzdan adresini yapıştır.",
    factFriendTitle: "Arkadaşına da gönderebilirsin",
    factPriceBody:
      "LI.FI, Relay, Across ve Gas.zip'e aynı anda sorulur. Sana en çok bırakan öne gelir.",
    factPriceTitle: "En iyi fiyatı senin için bulur",
    factWalletBody:
      "Hey cüzdanına erişemez. Sen orada onaylamadan hiçbir şey gitmez.",
    factWalletTitle: "Paran hep senin elinde",
    failedNote: "İşlem tamamlanamadı. Yeniden denemeden önce bakiyene bak.",
    feeFree: "Yok",
    from: "Gönderdiğin",
    gasEach: "Ağ başına",
    gasEmpty: "boş",
    gasForEach: "her birine {amount}",
    gasIntro:
      "İşlem ücreti için gereken parayı tek seferde birden çok ağa gönder.",
    gasOut: "şu an yok",
    gasReserveRequired:
      "Ağ ücreti için biraz {symbol} kalmalı. En çok {amount} gönderebilirsin.",
    gasTab: "Gas",
    gasWhere: "Hangi ağlara?",
    heyFee: "Hey komisyonu",
    hideBalances: "Bakiyeleri gizle",
    hideDust: "Küçük bakiyeleri gizle",
    highImpact: "Paramdan {amount} ({percent}) eksilecek, kabul ediyorum.",
    history: "Transferlerin",
    historyClear: "Geçmişi temizle",
    historyEmpty: "Henüz transferin yok",
    historyEmptyHint:
      "İlk transferin burada görünür. Sayfayı kapatsan da buradan izlersin.",
    historyNote: "Yalnızca bu cihazda saklanır.",
    howItWorks: "Nasıl çalışır",
    indexPageDescription:
      "Hey’de köprü ve takas, Base ETH varlığını Lens’teki GHO dahil desteklenen ağların yerel gas token’ına canlı rota üzerinden aktarır.",
    indexPageTitle: "Hey’de ağlar arası köprü ve takas",
    insufficientCta: "{symbol} bakiyen yetmiyor",
    inYourWallet: "Cüzdanında",
    lensBridgeLink: "Lens köprüsünü aç",
    max: "Maks",
    minimum: "En az",
    modeLabel: "Köprü modu",
    mostTraded: "En çok işlem görenler",
    networkCount: "{count} ağ",
    networkHeading: "{name} köprüsü",
    networkNotFound: "Bu adda bir ağ yok.",
    networkNotFoundDescription:
      "Bu köprü ağı Hey’de yok. Köprü dizinini açıp desteklenen bir EVM ağı seç.",
    networkNotFoundTitle: "Köprü ağı bulunamadı | Hey",
    networkPageDescription:
      "{name} köprü ve takas, Base ETH varlığını canlı Hey rotasıyla {name} ağının yerel gas token’ı {symbol} olarak aktarır.",
    networkPageTitle: "{name} köprü ve takas tokenları Hey’de",
    networks: "Ağlar",
    networksFailed: "Ağlar yüklenemedi. Bağlantını kontrol edip tekrar dene.",
    newTransfer: "Yeni aktarım",
    noGas:
      "{network} ağında işlem ücreti için {symbol} bakiyen yok. Ücreti cüzdanın karşılamıyorsa bu işlem geçmez.",
    noRouteHint:
      "Şu an bunun için bir rota yok. Başka bir tutar ya da token dene.",
    noRouteMuted:
      "Açık olanlardan hiçbiri bunu taşımıyor. Ayarlardan ötekileri de aç.",
    nothingSent:
      "Cüzdanından bir şey çıkmamış görünüyor. Yeniden denemeden önce oraya bir bak.",
    notListed: "Aradığın burada yoksa adını ya da adresini yaz.",
    otherRecipient:
      "Bu, başka bir cüzdana gidiyor: {address}. Adresi kontrol et, geri alınamaz.",
    ownerRequired: "Köprü için bu Lens hesabına sahip cüzdanı bağla.",
    ownerRequiredTitle: "Hesap sahibinin cüzdanına geç",
    pageTitle: "Köprü",
    paste: "Yapıştır",
    personReceived: "{name} parayı aldı.",
    personReceives: "Bunu {address} alacak. Gönderdikten sonra geri alınamaz.",
    pin: "Ağı sabitle",
    priceMoved: "Fiyat değişti. Önce {amount} idi.",
    pricesFailed: "Fiyatlar gelmedi. Bağlantını kontrol edip tekrar dene.",
    quoteAria: "Canlı fiyat, kendiliğinden yenilenir",
    quoting: "En iyi fiyat aranıyor…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Alacağın",
    recentlyUsed: "Son kullandıkların",
    recipient: "Alıcı",
    recipientAddress: "Cüzdan adresi",
    recipientAddressPlaceholder: "0x ile başlayan cüzdan adresi",
    recipientFollowed: "Takip ettiklerin",
    recipientForget: "{name} listeden çıksın",
    recipientHint:
      "Bir arkadaşına göndermek için Hey adını ara ya da cüzdan adresini yapıştır.",
    recipientHintAddress:
      "Bir arkadaşına göndermek için cüzdan adresini yapıştır. Hey adları yalnızca Lens ağında çalışır.",
    recipientInvalid: "Geçerli bir adres gir.",
    recipientIsBurn: "Bu adresin sahibi yok. Oraya giden para geri gelmez.",
    recipientIsContract:
      "{address}, {network} ağında bir sözleşme. Paranın oradan çıkabileceğinden emin değilsen gönderme.",
    recipientIsToken: "Bu bir token adresi, cüzdan değil.",
    recipientLensOnly:
      "{address} yalnızca Lens ağında para alabilir. {network} için bir cüzdan adresi gir.",
    recipientOnConnect: "Cüzdanını bağlayınca belli olur",
    recipientOwnAccount: "Hey hesabın · {name}",
    recipientOwnAccountHint: "Hey'de harcamak için",
    recipientPlaceholder: "Hey adı ya da 0x adresi",
    recipientRecent: "Son gönderdiklerin",
    recipientTitle: "Kime gidiyor?",
    recipientUnused:
      "{address}, {network} ağında hiç kullanılmamış. Doğru adres olduğundan emin ol, geri alınamaz.",
    recipientUse: "{network} ağında bu adrese gönder",
    refreshPrice: "Fiyatı yenile",
    refunded: "Paran geri geldi",
    refundNote: "Teslim edilemedi, gönderdiğin cüzdana döndü.",
    repeat: "Tekrarla",
    requestCopied: "Bağlantı kopyalandı. Açan kişi sana gönderir.",
    requestLink: "Bana ödeme bağlantısı",
    resetSettings: "Varsayılana sıfırla",
    review: "Gözden geçir",
    reviewOnce: "Cüzdanın açılıp onayını isteyecek.",
    reviewTwice: "Cüzdanın iki kez sorabilir: önce {symbol} izni, sonra işlem.",
    route: "Rota",
    routeBest: "Dengeli",
    routeBestHint:
      "En çok bırakan öne gelir, ama birkaç sent için uzun bekletmez.",
    routeCheap: "En iyi fiyat",
    routeCheapHint: "Sana en çok bırakan rota öne gelir.",
    routeFast: "En hızlı",
    routeFastHint:
      "En çabuk ulaşan rota öne gelir. Biraz daha pahalı olabilir.",
    routeLimit: "Bu rota tek seferde en çok yaklaşık {amount} taşıyor.",
    routeTitle: "Hangisi daha önemli?",
    search: "Ara",
    searchEverywhere: "Tüm ağlarda ara",
    searchNetworkPlaceholder: "Ağ ara",
    searchTokenPlaceholder: "Ada veya adrese göre ara",
    selectChain: "Ağ seç",
    sendToSelf: "Kendi cüzdanın",
    settings: "Ayarlar",
    shareTitle: "Transferini paylaş",
    showAllNetworks: "{count} ağın tümü",
    showFewerNetworks: "Daha az göster",
    slippage: "İzin verilen fiyat oynaması",
    slippageAuto: "Otomatik",
    slippageHigh: "Bu çok yüksek. Eline çok daha az geçebilir.",
    slippageHint:
      "Fiyat bu arada aleyhine {percent} üzerinde oynarsa işlem yapılmaz.",
    slippageLow: "Bu çok dar. İşlem gerçekleşmeyebilir.",
    staleNote:
      "Bir günü aşkın süredir haber yok. Durumunu işlem bağlantısında görebilirsin.",
    stalledHint: "Cüzdanın hâlâ onay bekliyor. Açıp isteğe bak.",
    startBridge: "{amount} {symbol} gönder",
    startSwap: "Takas et",
    stateFailed: "Olmadı",
    stateRefunded: "Geri geldi",
    stateStale: "Haber yok",
    statusCompleted: "Ulaştı",
    statusFailed: "Transfer olmadı",
    statusPending: "Yolda",
    statusPendingHint: "Sayfadan ayrılabilirsin, transfer devam eder.",
    stepSign: "Cüzdanında onayla",
    supportedNetworks: "Nereye?",
    swapCompleted: "Takas tamam",
    swapDirection: "Yönü değiştir",
    switchAccount: "Hesap değiştir",
    switching: "Önce cüzdanını {network} ağına geçir.",
    tagCheapest: "En ucuz",
    tokenBack: "Başka seç",
    tokenDoubt: "Doğrulanmamış",
    tokenFlagged:
      "{symbol} bir güvenlik denetiminde riskli bulundu. Aldıktan sonra satamayabilir, paranı kaybedebilirsin.",
    tokenFlaggedTitle: "Riskli token",
    tokenUnverified:
      "{symbol} adını herkes kullanabilir ve bu token'ı doğrulayan yok. Adresin aradığın token'a ait olduğundan emin ol.",
    tokenUnverifiedTitle: "Doğrulanmamış token",
    tokenUse: "Yine de kullan",
    topUp: "Yanına {amount} {symbol} ekle",
    topUpHint: "Orada ücret için {symbol} yok.",
    topUpMissing: "Bu rotada olmuyor.",
    topUpRow: "Yanında gelen",
    transaction: "İşlem",
    tryAgain: "Tekrar dene",
    unknownToken: "Bu adres token listesinde yok.",
    unpin: "Sabitlemeyi kaldır",
    useAmount: "{amount} ile devam et",
    viewTransfer: "Göster",
    walletMissing:
      "Bu adres bir akıllı cüzdan ve {network} ağında kurulu değil. Oraya giden paraya ulaşılamayabilir.",
    walletMissingConsent: "Biliyorum, yine de gönder.",
    writeCoins: "Tutarı token olarak yaz",
    writeDollars: "Tutarı dolar olarak yaz",
    yourPick: "senin seçimin"
  },
  messages: {
    accept: "Kabul et",
    attach: "Fotoğraf veya dosya ekle",
    attachmentAfterAccept: "Görmek için kabul et",
    attachmentEmpty: "Bu dosya boş. Başka bir dosya seç.",
    attachmentOpen: "Eki aç",
    attachmentPreparing: "Hazırlanıyor…",
    attachmentTapToReceive: "İndirmek için dokun",
    attachmentTooLarge: "Dosyalar en fazla 25 MB olabilir.",
    block: "Engelle",
    blockedByMe:
      "{name} kişisini engelledin. Mesajları görmek ve yazmak için profilinden engeli kaldır.",
    blockedMe: "{name} kişisine mesaj gönderemezsin.",
    cannotSend: "Bu sohbete şu anda mesaj gönderemezsin.",
    conversations: "Sohbetler",
    delivered: "İletildi",
    deliveryConnecting: "{name} kişisinin mesaj kutusuna bağlanılıyor…",
    deliveryWaiting: "{name} Hey'i açtığında iletilecek.",
    discard: "Kaldır",
    emptyBody:
      "Lens'teki herkesle sohbet başlat. Mesajların hesabınla birlikte gelir.",
    emptyTitle: "Henüz mesaj yok",
    failed: "İletilemedi",
    firstMessageHint:
      "Sohbetinizin başlangıcı. İlk mesajın {name} kişisine mesaj isteği olarak gider.",
    guestPoints:
      "Lens'te herkese mesaj gönder · Mesaj isteklerini kabul et · Gelen kutun hesabınla gelir",
    guestTitle: "Mesajlarını görmek için Hey'e katıl",
    ignore: "Yok say",
    loadEarlier: "Önceki mesajları yükle",
    loadFailed: "Mesajlar yüklenemedi",
    loading: "Mesajlar yükleniyor",
    message: "Mesaj",
    newChat: "Yeni mesaj",
    newChatPlaceholder: "Lens'te kişi ara",
    newMessagesBelow: "Yeni mesajlar",
    noConversations: "Henüz sohbet yok.",
    noPreview: "Henüz mesaj yok",
    noRequests: "Mesaj isteği yok.",
    notSentRetry: "Gönderilemedi · Tekrar denemek için dokun",
    placeholderTo: "Mesaj yaz",
    queued: "Sırada",
    removeAttachment: "Eki kaldır",
    request: "İstek",
    requestBody:
      "{name} sana mesaj göndermek istiyor. Yanıtlamak için kabul et.",
    requests: "İstekler",
    requestsHint:
      "İlk kez yazan kişiler burada görünür. Yanıtlamak için kabul et, isteği kaldırmak için yok say.",
    requestTitle: "Mesaj isteği",
    send: "Gönder",
    sending: "Gönderiliyor",
    sent: "Gönderildi",
    signInAgain: "Mesajlarını açmak için yeniden giriş yap.",
    title: "Mesajlar",
    tooLong: "Mesajlar en fazla 4.000 karakter olabilir.",
    unread: "Okunmadı",
    unreadCount: "{count} okunmamış",
    viewProfile: "Profili görüntüle"
  },
  navbar: {
    accountMenu: "Hesap menüsü",
    bookmarks: "Yer imleri",
    bridge: "Köprü",
    closeMenu: "Menüyü kapat",
    connect: "Bağlan",
    createPost: "Gönderi oluştur",
    darkMode: "Karanlık tema",
    groups: "Topluluklar",
    home: "Anasayfa",
    leaderboard: "Sıralama",
    lightMode: "Açık tema",
    login: "Giriş yap",
    logout: "Çıkış yap",
    menu: "Menü",
    notifications: "Bildirimler",
    premium: "Premium",
    profile: "Profil",
    search: "Ara",
    settings: "Ayarlar",
    stock: "Hisseler",
    support: "Destek",
    switchAccount: "Hesap değiştir",
    switchAccountConnectWallet: "Hesap değiştirmek için cüzdanını bağla",
    switchAccountFailedToLoad: "Hesaplar yüklenemedi",
    switchAccountLoading: "Hesaplar yükleniyor",
    switchAccountNoWalletTitle: "Cüzdan bağlı değil",
    wallet: "Cüzdan",
    yourAccount: "Hesabın",
    yourProfile: "Profilin"
  },
  notifications: {
    andName: "ve {name}",
    andOthers: "ve {count} kişi daha",
    approvedJoinRequest: "katılma isteğini onayladı",
    collectedYour: "gönderini koleksiyona ekledi",
    collectedYourMany: "gönderini koleksiyona ekledi",
    commentedOnComment: "yorumuna yorum yazdı",
    commentedOnPost: "gönderine yorum yazdı",
    emptyActions: "Henüz gönderi işlemi yok",
    emptyComments: "Henüz yorum yok",
    emptyDislikes: "Henüz beğenmeme yok",
    emptyInbox: "Henüz bildirimin yok",
    emptyInboxHint:
      "Beğeniler, yanıtlar, yeni takipçiler ve bahşişler burada görünür.",
    emptyLikes: "Henüz beğeni yok",
    emptyMentions: "Henüz etiket yok",
    emptyTips: "Henüz bahşiş yok",
    failedToLoad: "Bildirimler yüklenemedi",
    feed: {
      actions: "İşlemler",
      all: "Tümü",
      allShort: "Tümü",
      comments: "Yorumlar",
      commentsShort: "Yorumlar",
      dislikes: "Beğenilmeyenler",
      dislikesShort: "Beğenilmeyenler",
      likes: "Beğeniler",
      likesShort: "Beğeniler",
      mentions: "Etiketler",
      mentionsShort: "Etiketler",
      tips: "Bahşişler",
      tipsShort: "Bahşişler"
    },
    followed: "seni takip etti",
    followedMany: "seni takip etti",
    followersModal: {
      empty: "Gösterilecek takipçi yok",
      title: "Yeni takipçiler"
    },
    likedComment: "yorumunu beğendi",
    likedCommentMany: "yorumunu beğendi",
    likedYour: "gönderini beğendi",
    likedYourMany: "gönderini beğendi",
    markAllRead: "Tümünü okundu olarak işaretle",
    markRead: "Okundu",
    mentionedInComment: "bir yorumda seni etiketledi",
    mentionedInPost: "bir gönderide seni etiketledi",
    openNotification: "Bildirimi aç",
    postDeleted: "Bu gönderi silinmiş.",
    quotedPost: "gönderini alıntıladı",
    rejectedJoinRequest: "katılma isteğini reddetti",
    repostedYour: "gönderini yeniden paylaştı",
    repostedYourMany: "gönderini yeniden paylaştı",
    selectToPreview: "Önizlemek için bir bildirim seç",
    tippedYou: "sana bahşiş gönderdi",
    tippedYour: "gönderine bahşiş gönderdi",
    tippedYourWithAmount: "gönderine {amount} {symbol} bahşiş yolladı",
    tippedYouWithAmount: "sana {amount} {symbol} bahşiş yolladı",
    today: "Bugün",
    tokenReceived: "{amount} {symbol} aldın",
    votedInYourPoll: "anketine katıldı",
    votedInYourPollMany: "anketine katıldı",
    yesterday: "Dün",
    you: "sen"
  },
  post: {
    actions: {
      comment: "Yorum",
      commentsCount: "{count} yorum",
      dislike: "Beğenmeme",
      like: "Beğen",
      likeHint: "Bu gönderiyi beğen",
      reactionAddFailed: "Tepki eklenemedi",
      reactionUndoFailed: "Tepki geri alınamadı",
      repost: "Yeniden paylaş",
      repostOrQuote: "Yeniden paylaş veya alıntıla",
      repostsAndQuotesCount: "{count} yeniden paylaşım ve alıntı",
      undislike: "Beğenmemeyi kaldır",
      unlike: "Beğeniyi kaldır",
      views: "Hey gösterimi"
    },
    collect: {
      available: "{count} kaldı",
      collected: "Koleksiyonda",
      collectNow: "Şimdi koleksiyona ekle",
      collectors: "{count} koleksiyoncu",
      collectorsTitle: "Koleksiyoncular",
      count: "{count} koleksiyon",
      ended: "Bu koleksiyon süresi doldu",
      feeRecipients: "Ücret payı alıcıları",
      loginToCollect: "Koleksiyona eklemek için giriş yap",
      percentCollected: "{percent}% toplandı",
      platformFeeAmount: "~{fee} {currency} (%2,5)",
      revenue: "Gelir:",
      saleEndedOn: "Satışın bittiği tarih:",
      saleEnds: "Satışın biteceği tarih:",
      soldOut: "Bu koleksiyon tükendi",
      success: "Koleksiyona başarıyla eklendi",
      title: "Koleksiyon",
      token: "Token:",
      unavailable: "Koleksiyon şu anda kullanılamıyor"
    },
    contentWarning: {
      hidden: "Bu gönderi {label} olarak işaretlendi",
      hide: "Gizle",
      nsfw: "NSFW",
      sensitive: "Hassas",
      show: "Göster",
      spoiler: "Spoiler"
    },
    edited: " · Düzenlendi",
    editedLabel: "Düzenlendi",
    editHistory: {
      empty: "Düzenleme geçmişi bulunamadı.",
      failedToLoad: "Düzenleme geçmişi yüklenemedi",
      noContent: "Bu sürümde metin içeriği yok.",
      title: "Düzenleme geçmişi"
    },
    embed: {
      openOnHey: "Hey'de aç",
      unavailable: "Bu gönderi gömülemez."
    },
    embedPreview: {
      frameTitle: "Gömülü içerik",
      label: "Gömülü"
    },
    feed: {
      postedInGroup: "{name} içinde paylaşıldı",
      reposted: "yeniden paylaştı"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "Gönderin yayında ancak ağ ücreti için Lens hesabında daha fazla GHO gerekiyor.",
      bannerPending:
        "Gönderin yayında ancak ağ ücreti henüz tamamlanmadı. Yayını bitirmek için ödemeyi tamamla.",
      bannerSignless:
        "Gönderin yayında ancak ağ ücreti için önce sessiz yayının onarılması gerekiyor.",
      configureDeleteFailed:
        "Gönderi işlemi kaydedilemedi ve yayın otomatik olarak kaldırılamadı.",
      configureFailed: "Gönderi işlemi yapılandırılamadı",
      configureModuleFailed:
        "Yayın, ağ ücreti modülünü kaydedemedi ve kaldırıldı; lütfen tekrar dene.",
      executeDeleteFailed:
        "Ücret ödemesi tamamlanamadı ve yayın otomatik silinemedi. Yayını profilinden kaldır veya hesabında yeterli GHO olduğunda yeniden dene.",
      feeNotPaid:
        "Gönderin yayında ancak GHO ağ ücreti ödenmedi. Lens hesabına GHO yükleyip tekrar dene.",
      feeStillPending:
        "Ağ ücreti hâlâ bekliyor. Gönderin kayıtlı; GHO yükleyip tekrar dene.",
      feeUnpayable:
        "Bu ağ ücreti artık ödenemiyor: konunun kök gönderisi zincirde silinmiş. Ödenecek bir tutar yok.",
      gasBalanceRequired:
        "Bu işlem için bağlı cüzdanında ağ ücreti (gas) olarak GHO bulunmalı. Sponsorluk kullanılamıyor ve Lens hesabı gas'ı doğrudan ödeyemiyor.",
      indexerNotReady:
        "Gönderin zincirde kayıtlı. Indexer henüz hazır değil - kısa süre sonra tekrar dene.",
      loading: "Ağ ücreti Lens hesabından ödeniyor. Bu sekmeyi kapatma.",
      payNow: "Ağ ücretini öde",
      pendingFeesDescription:
        "Bu gönderiler zincirde kayıtlı. Her biri için ağ ücretini aşağıdan tamamla.",
      pendingFeesGateHint:
        "Yayınlanmış bir gönderinin ağ ücreti bekliyor. Sessiz yayını onararak otomatik tamamla.",
      pendingFeesTitle: "Bekleyen ağ ücretleri",
      pendingSignlessRepair:
        "Bekleyen ağ ücretini tamamlamak için sessiz yayını onar.",
      repairSignless: "Sessiz yayını onar",
      resumeAlreadyPaid: "Bu yayın için ağ ücreti zaten ödenmiş.",
      resumeFailed: "Bekleyen ağ ücreti tamamlanamadı. Tekrar dene.",
      resumeInProgress: "Bekleyen ağ ücreti sürdürülüyor…",
      resumeSuccess: "Bekleyen ağ ücreti tamamlandı.",
      retryFeeStep: "Ücret adımını yeniden dene",
      retryNow: "Tekrar dene",
      returnReminder:
        "Ağ ücreti tamamlanmamış bir gönderin var. Gönderin kayıtlı - hazır olduğunda ödemeyi tamamla.",
      rolledBackAfterTimeout:
        "Ağ ücreti hâlâ bekliyor. Gönderin kayıtlı; GHO yükleyip tekrar dene.",
      socialPaymentFailed: "Sosyal ödeme tamamlanamadı",
      viewPendingFees: "Bekleyen ücretleri gör",
      viewPendingFeesShort: "Bekleyen ücretleri gör"
    },
    hiddenByAuthor: "{type} yazar tarafından gizlendi",
    hiddenComments: {
      hide: "Gizli yorumları gizle",
      show: "Gizli yorumları göster",
      toggleAria: "Gizli yorumları aç/kapat"
    },
    linkPreview: {
      sharedLink: "Paylaşılan bağlantı"
    },
    media: {
      loadFailed: "Medya yüklenemedi"
    },
    menu: {
      bookmark: "Yer imine ekle",
      bookmarkSuccess: "Gönderi yer imlerine eklendi",
      copyCommentText: "Yorum metnini kopyala",
      copyEmbedCode: "Embed kodunu kopyala",
      copyLink: "Bağlantıyı kopyala",
      copyLinkAria: "Gönderi bağlantısını kopyala",
      copyPostText: "Gönderi metnini kopyala",
      delete: "Sil",
      edit: "Düzenle",
      embedCodeCopied: "Embed kodu panoya kopyalandı",
      hideComment: "Yorumu gizle",
      hideCommentSuccess: "Yorum gizlendi",
      linkCopied: "Bağlantı kopyalandı",
      more: "Daha fazlası",
      notInterested: "İlgilenmiyorum",
      notInterestedSuccess: "İlgilenmiyorum olarak işaretlendi",
      pin: "Profile sabitle",
      pinSuccess: "Gönderi sabitlendi",
      removeBookmark: "Yer iminden çıkar",
      report: "Gönderiyi bildir",
      share: "Paylaş",
      shareAria: "Gönderiyi paylaş",
      shareViaEmail: "E-posta ile paylaş",
      shareViaTelegram: "Telegram'da paylaş",
      shareViaWhatsapp: "WhatsApp'ta paylaş",
      shareViaX: "X'te paylaş",
      showTranslation: "Çeviriyi göster",
      textCopied: "İçerik panoya kopyalandı",
      translate: "Çevir",
      translateFailed: "Gönderi çevrilemedi",
      translateSuccess: "Çeviri hazır",
      translateUnchanged: "Bu gönderi zaten dilinde",
      unbookmarkSuccess: "Yer imi kaldırıldı",
      undoNotInterested: "İlgilenmiyorum işaretini kaldır",
      undoNotInterestedSuccess: "İlgilenmiyorum işareti kaldırıldı",
      unhideComment: "Yorumu tekrar göster",
      unhideCommentSuccess: "Yorum tekrar görünür",
      unpin: "Profilden kaldır",
      unpinSuccess: "Gönderi sabitlemesi kaldırıldı"
    },
    mintPreview: {
      label: "Mint"
    },
    mutedWord: {
      hiddenWithWord: '"{word}" kelimesi nedeniyle gizlendi',
      hide: "Gizle",
      show: "Yine de göster"
    },
    openPost: "Gönderiyi aç",
    page: {
      cannotCommentMessage: "Bu gönderiye yorum yazma iznin yok.",
      cannotCommentTitle: "Bu gönderiye yorum yazamazsın",
      documentTitle: "{username} tarafından {type} • Hey",
      failedToLoad: "Gönderi yüklenemedi",
      scrollToTop: "En üste git",
      title: "Gönderi"
    },
    pin: {
      cancel: "İptal",
      confirmPin:
        "Bu gönderi profilinin en üstünde görünür ve varsa önceki sabitlemenin yerini alır.",
      confirmUnpin:
        "Akışında görünmeye devam eder, ancak profilinin en üstünde öne çıkarılmaz.",
      enable: "Etkinleştir",
      enableDescription:
        "Gönderileri profiline sabitlemek için önce bu Hesap Eylemini etkinleştirmen gerekir.",
      enableNote: "Sabitlemeler tüm Lens uygulamalarında görünür.",
      pin: "Sabitle",
      unpin: "Kaldır"
    },
    poll: {
      alreadyVoted: "Bu ankette zaten oy kullandın",
      closed: "Anket sona erdi",
      endedOn: "{time} sona erdi",
      endsIn: "{time} bitiyor",
      expired: "Bu anket sona erdi",
      failedToLoad: "Anket yüklenemedi",
      insufficientGas:
        "Oy vermek ücretsiz, ancak gas sponsorluğu yanıt vermedi. Biraz sonra tekrar dene.",
      loginToVote: "Oy vermek için giriş yap",
      multipleHint: "Bir veya birden fazla seçenek işaretle",
      title: "Anket",
      totalVotes: "{count} oy",
      vote: "Oy ver",
      voted: "Oy verildi",
      voteFailed: "Oy verilemedi",
      votersAria: "Oy verenleri gör",
      votersEmpty: "Henüz oy yok",
      votersFailed: "Oy verenler yüklenemedi",
      votersTitle: "Oy verenler",
      voting: "Oy veriliyor…"
    },
    postRulePrepay: {
      feePreview:
        "Yayınlamadan önce protokol ücreti gerekir: Lens hesabından {amount}.",
      loading: "Etkileşim ücreti Lens hesabından ödeniyor…",
      prepaidReady:
        "Etkileşim ücreti zaten ödendi. 10 dakika içinde yayınlayabilirsin.",
      publishing: "Ödeme onaylandı. Yayınlanıyor…",
      stillActive:
        "Bu etkileşim için zaten ön ödeme yaptın. 10 dakika içinde yayınla veya sürenin dolmasını bekle.",
      submitting: "Ücret ödeniyor ve yayınlanıyor…"
    },
    publicationType: {
      comment: "Yorum",
      post: "Gönderi",
      quote: "Alıntı",
      repost: "Yeniden paylaşım"
    },
    publish: {
      actionsPending: "Bu gönderi hâlâ yayınlanıyor.",
      createdSuccess: "{type} paylaşıldı",
      draftBusy: "Önce açık yazıyı bitir veya kapat. Bu taslak duruyor.",
      indexerDelayed:
        "Lens indekslemesi yaklaşık {minutes} dk geride. Gönderin zincirde; indeksleme yetişince akışta görünecek.",
      indexerTimedOut: "Dizin zaman aşımına uğradı. Biraz sonra yenile.",
      indexingFailed: "Gönderi işlenemedi, tekrar dene.",
      mediaMissing: "Görselleri yeniden eklemeniz gerekiyor.",
      openDraft: "Taslağı aç",
      pendingSending: "Gönderiliyor…",
      postNotIndexedYet: "Gönderi henüz dizine eklenmedi",
      processingFailed: "{type} işlenirken sorun oluştu",
      publishedMayTakeAMoment:
        "Gönderin yayınlandı, akışta görünmesi biraz sürebilir.",
      publishedMayTakeAMomentComment:
        "Yorumun yayınlandı, görünmesi biraz sürebilir.",
      publishedMayTakeAMomentQuote:
        "Alıntın yayınlandı, akışta görünmesi biraz sürebilir.",
      publishedSuccess: "Gönderin paylaşıldı",
      publishedSuccessComment: "Yorumun paylaşıldı",
      publishedSuccessPendingFee:
        "Gönderin yayında - ağ ücreti henüz tamamlanmadı.",
      publishedSuccessPendingFeeComment:
        "Yorumun yayında - ağ ücreti henüz tamamlanmadı.",
      publishedSuccessPendingFeeQuote:
        "Alıntın yayında - ağ ücreti henüz tamamlanmadı.",
      publishedSuccessQuote: "Alıntın paylaşıldı",
      stagePublishing: "Gönderi paylaşılıyor…",
      stagePublishingComment: "Yorum paylaşılıyor…",
      stagePublishingQuote: "Alıntı paylaşılıyor…",
      stageSubmitting: "Gönderiliyor…",
      stillIndexing: "Akışta görünmesi biraz sürebilir.",
      tipped: "{amount} {symbol} bahşiş gönderildi",
      view: "Görüntüle"
    },
    quote: {
      comment: "Yorumu alıntıla",
      post: "Gönderiyi alıntıla",
      removeAria: "Alıntıyı kaldır"
    },
    quotes: {
      documentTitle: "{username} kullanıcısının gönderi alıntıları • Hey",
      empty: "İlk alıntıyı sen yap",
      failedToLoad: "Alıntılar yüklenemedi",
      title: "Alıntılar"
    },
    relevantPeople: {
      failedToLoad: "İlgili kişiler yüklenemedi",
      showMore: "Daha fazlasını göster",
      title: "İlgili kişiler"
    },
    repost: {
      again: "Yeniden paylaş",
      indexerTimedOut: "Dizin zaman aşımına uğradı. Biraz sonra yenile.",
      indexingFailed: "Yeniden paylaşım işlenemedi, tekrar dene.",
      label: "Yeniden paylaş",
      processingFailed: "Yeniden paylaşım tamamlanamadı",
      publishedMayTakeAMoment:
        "Yeniden paylaşım yayınlandı, görünmesi biraz sürebilir.",
      stageSubmitting: "Yeniden paylaşılıyor…",
      stillProcessing:
        "Yeniden paylaşım hâlâ işleniyor. Biraz sonra sayfayı yenile.",
      success: "Gönderi yeniden paylaşıldı",
      successPendingFee:
        "Yeniden paylaşım kaydedildi - ağ ücreti henüz tamamlanmadı.",
      undo: "Yeniden paylaşımı geri al",
      undoSuccess: "Yeniden paylaşım geri alındı"
    },
    showLess: "Daha azını göster",
    showMore: "Daha fazlasını göster",
    stats: {
      bookmark: "Yer imi",
      bookmarksTitle: "Yer imi",
      collect: "Koleksiyon",
      collectorsTitle: "Koleksiyoncular",
      collectsTitle: "Koleksiyon",
      comment: "Yorum",
      commentsTitle: "Yorum",
      dislike: "Beğenmeme",
      dislikesTitle: "Beğenmeme",
      earnings: "Kazanç",
      like: "Beğeni",
      likesTitle: "Beğeni",
      quote: "Alıntı",
      quotesTitle: "Alıntı",
      repost: "Yeniden paylaşım",
      repostsTitle: "Yeniden paylaşım",
      tip: "Bahşiş",
      tippersTitle: "Bahşiş gönderenler",
      tipsTitle: "Bahşiş",
      view: "Gösterim",
      viewsTitle: "Gösterimler"
    },
    thread: {
      openRootAria: "Başlık gönderisine git",
      rootPost: "Başlık gönderisi"
    },
    transactionPreview: {
      label: "İşlem",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Diğer"
    },
    translate: {
      alreadyInYourLanguage: "Bu içerik senin dilinde",
      button: "Çevir",
      buttonAria: "Gönderiyi diline çevir",
      failed: "Çeviri başarısız oldu",
      failedOffline: "Bağlantı yok — çevrilemedi",
      failedRateLimited: "Çeviri yoğun — birazdan tekrar denenecek",
      failedTimeout: "Çeviri zaman aşımına uğradı",
      loading: "Çevriliyor…",
      retry: "Yeniden çevir",
      showOriginal: "Orijinali göster",
      showOriginalAria: "Orijinal gönderi metnini göster",
      showTranslated: "Çeviriyi göster",
      showTranslatedAria: "Çevrilmiş gönderi metnini göster",
      toggleOriginal: "Orijinal",
      toggleTranslation: "Çeviri",
      translatedFrom: "{language} çevrildi",
      translationReady: "Çeviri hazır",
      unknownSourceLanguage: "başka bir dil"
    },
    viewInfo: {
      body: "Bu gönderinin Hey'de görülme sayısı.",
      dismiss: "Tamam",
      learnMore: "Nasıl çalıştığını öğren",
      ownStats: "Kendi görüntülenme verilerini gör",
      title: "Hey gösterimi"
    },
    viewStats: {
      earningsHint: "Bu gönderiden sosyal ödemeyle kazandığın",
      engagements: "Etkileşimler",
      engagementsHint:
        "Bu gönderideki tüm Hey aksiyonları: beğeni, beğenmeme, yorum, yeniden paylaşım, alıntı, yer imi, bahşiş ve koleksiyon.",
      openAnalytics: "Analizlerini aç",
      rate: "Etkileşim oranı",
      rateHint: "Etkileşimlerin gösterimlere oranı.",
      title: "Gönderi istatistikleri",
      views: "Hey gösterimi",
      viewsHint: "Bu gönderinin Hey'de kaç kez görüldüğü."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Temel",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Adın böyle görünecek",
    checkout: {
      amountDue: "Bugün ödenecek tutar",
      annualPrice: "Yıllık plan ücreti",
      cancel: "İptal",
      confirmPay: "Onayla ve öde",
      lensAccountBalance: "Lens hesap bakiyesi: {balance} {symbol}",
      newExpiryDate: "Yeni bitiş tarihi",
      quoteFailed: "Ödeme tutarı alınamadı. Lütfen tekrar dene.",
      renewExtensionNote:
        "Yenileme, mevcut bitiş tarihine bir yıl ekler. Aboneliğin {date} tarihine kadar uzar.",
      titleRenew: "{tier} yenile",
      titleSubscribe: "{tier} aboneliği",
      titleUpgrade: "{tier} sürümüne yükselt",
      upgradeCreditNote:
        "Mevcut plandaki kalan süreniz için orantılı tutar bugünkü ücretten düşülür."
    },
    compare: {
      allPosts: "Tüm gönderiler'de daha görünür",
      badge: "Adının yanında rozet",
      dailyHp: "Görev başına HP",
      discussions: "Tartışmalarda daha yukarıda",
      feature: "Özellik",
      included: "Dahil",
      notIncluded: "Dahil değil",
      referral: "Davet ederek Hey Point kazan",
      rewards: "Kullanıcı ödülleri ve sıralama",
      title: "Planları karşılaştır",
      whoToFollow: "Kimi takip etsem'de öncelik",
      whoToFollowTop: "En üstte",
      youMightLike: "İlgini çekebilir'de öncelik"
    },
    connectOwner: "Bu Lens hesabına sahip cüzdanı bağla",
    footerNote:
      "Abonelik ücretleri Lens hesap cüzdanındaki {symbol} ile tahsil edilir. Her plan bir yıl geçerlidir; yenilediğinde süre mevcut bitiş tarihinden itibaren uzar.",
    gift: {
      balance: "Bakiye {amount} {symbol}",
      cannotGiftSelf: "Premium'u kendine hediye edemezsin",
      description:
        "Bir yıllık rozeti, görünürlüğü ve ödül kapısını bir Hey üyesine armağan et.",
      loadingRecipient: "Alıcının aboneliği kontrol ediliyor…",
      notEnough: "Yetersiz {symbol} · Yatır",
      recipient: "Alıcı",
      recipientPlaceholder: "@kullaniciadi ile ara",
      recipientRequired: "Hediye göndermek için bir alıcı seç",
      submit: "Hediye gönder",
      success: "Premium hediyen yola çıktı. Rozeti hemen profilinde görünecek.",
      tier: "Plan",
      tierRenew: "Yenile",
      tierSubscribe: "Yeni abonelik",
      tierUpgrade: "Yükselt",
      title: "Premium hediye et"
    },
    guestCta: "{tier} planını seç",
    hero: {
      subtitle:
        "Renkli rozetinle öne çık, gönderilerin daha çok görülsün, Hey Point ve kullanıcı ödüllerine katıl.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Tüm gönderiler'de daha görünür",
      badge: "{tier} rozeti",
      doubleHp: "Görev başına 2 HP, günde en fazla 10 HP",
      followPriority: "Önerilerde öncelik",
      includesBasic: "Temel'deki her şey",
      includesPro: "Pro'daki her şey",
      rewards: "Kullanıcı ödülleri ve sıralama"
    },
    insufficientBalance: "Lens hesabında yeterli GHO yok",
    insufficientLensAccountBalance:
      "Lens hesabında yeterli GHO bulunmuyor. Devam etmek için bakiye yükle.",
    lensAccountBalanceDetails:
      "Lens hesap bakiyesi: {balance} {symbol}. Gerekli: {required} {symbol}.",
    lowerTierUnavailable: "Pasif",
    lowerTierUnavailableHint:
      "Aktif abonelik süresince daha düşük bir plana geçilemez.",
    mostPopular: "En popüler",
    noActiveSubscription:
      "Premium aboneliğin sona ermiş görünüyor. Yükseltmek yerine yeniden abone ol.",
    notLoggedIn: {
      message:
        "Planları görüntülemek, aboneliğini yönetmek ve Premium hediye etmek için giriş yap.",
      pageTitle: "Premium",
      title: "Premium'a erişmek için giriş yap"
    },
    pageTitle: "Premium",
    perYear: "yıllık",
    plans: {
      title: "Bir yıl boyunca öne çık"
    },
    renew: "Yenile",
    renewSuccess: "Premium aboneliğin yenilendi",
    status: {
      activeUntil: "{date} tarihine kadar geçerli",
      loading: "Abonelik bilgisi yükleniyor…",
      none: "Aktif Premium aboneliğin yok",
      title: "Aboneliğin"
    },
    subscribe: "Abone ol",
    subscribeSuccess: "Premium aboneliğin etkinleştirildi",
    tierDescription:
      "Adının yanında {tier} rozeti: profilde, gönderide ve etiketlendiğin yerde",
    tierDescriptionAllPostsVisibility:
      "Gönderilerin Tüm gönderiler'de daha görünür olsun",
    tierDescriptionDiscussionsExtraVisibility:
      "Tartışmalarda sözün daha yukarıda dursun",
    tierDescriptionDoubleHp: "Görev başına 2 HP, günde en fazla 10 HP",
    tierDescriptionEnterprise:
      "İşletmeler ve bireysel kullanıcılar için en üst plan",
    tierDescriptionIncludesBasicBenefits:
      "Temel'deki her şey, bir de Pro rozeti",
    tierDescriptionIncludesProBenefits: "Pro'daki her şey, bir de Ultra rozeti",
    tierDescriptionReferralLink: "Arkadaşını davet et, Hey Point kazan",
    tierDescriptionSearchYouMightLikePriority:
      "İlgini çekebilir'de ilk bakılan hesaplardan ol",
    tierDescriptionUserRewardsEligibility:
      "Kullanıcı ödüllerine katıl, sıralamaya gir",
    tierDescriptionWhoToFollowPriority:
      "Kimi takip etsem'de yeni insanlara daha önce görünsün",
    tierDescriptionWhoToFollowTopPriority:
      "Kimi takip etsem'de en üst sırada öneril",
    tiers: {
      basic: "Temel",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Lens hesabına bakiye yükle",
    upgrade: "{tier} sürümüne yükselt",
    upgradeButton: "Yükselt",
    upgradeDueToday: "bugün ödenecek",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium planın yükseltildi"
  },
  search: {
    accounts: "Hesaplar",
    cancel: "Vazgeç",
    clearQuery: "Aramayı temizle",
    clearRecents: "Tümünü temizle",
    documentTitle: "Hey’de “{query}”",
    dropdownEmptyHint: "Kişi veya anahtar kelime aramayı dene",
    failedLoadAccounts: "Hesaplar yüklenemedi",
    failedLoadGroups: "Topluluklar yüklenemedi",
    failedLoadPosts: "Gönderiler yüklenemedi",
    fieldPlaceholder: "Kişi, gönderi, topluluk ara",
    groups: "Topluluklar",
    guestPosts: {
      message: "Hey'de gönderi aramak için bir Lens hesabıyla giriş yap.",
      title: "Gönderi aramak için giriş yap"
    },
    lookElsewhere: "Belki diğer sekmelerdedir.",
    noAccounts: "“{query}” için hesap bulunamadı",
    noGroups: "“{query}” için topluluk bulunamadı",
    noPosts: "“{query}” için gönderi bulunamadı",
    posts: "Gönderiler",
    recentTitle: "Son aramalar",
    removeRecent: "{name} son aramalardan kaldırılsın",
    searchingUsers: "Kullanıcılar aranıyor",
    shortcutCommunity: "Topluluk",
    shortcutStock: "Hisse",
    shortcuts: "Kısayollar",
    shortcutTopic: "Konu",
    slowPostsSearch: "Sık geçen kelimelerde gönderi araması biraz sürebilir…",
    stockDocumentDescription:
      "Hey'de {symbol} ({name}) hakkında gönderileri oku. Base'deki tokenize hisse. Hey'de işlem yap ve gönderileri takip et.",
    stockDocumentTitle: "{symbol} tokenize hisse gönderileri Hey'de",
    topicDocumentDescription:
      "Hey'de #{tag} hakkındaki son gönderileri ve sohbetleri oku, sen de katıl.",
    topicDocumentTitle: "Hey'de #{tag} gönderileri ve sohbetleri",
    validation: {
      queryMax: "Arama en fazla 100 karakter olabilir",
      queryMin: "Aramak için bir şey yaz",
      queryMinLength: "Aramak için en az 3 karakter yaz"
    }
  },
  settings: {
    analytics: "Analitik",
    appearance: "Görünüm",
    appearanceAutomatic: "Otomatik",
    appearanceDark: "Koyu",
    appearanceLight: "Açık",
    blocked: {
      empty: "Engellediğin hesap yok.",
      failedToLoad: "Engellenen hesaplar yüklenemedi",
      pageTitle: "Engellenen hesaplar",
      title: "Engellenen hesaplar",
      unblock: "Engeli kaldır"
    },
    blockedAccounts: "Engellenen hesaplar",
    common: {
      cancel: "İptal",
      copied: "Panoya kopyalandı",
      link: "Bağla",
      manage: "Yönet",
      remove: "Kaldır",
      revoke: "İptal et",
      save: "Kaydet",
      unlink: "Bağlantıyı kaldır",
      unmanage: "Yönetimi bırak",
      update: "Güncelle"
    },
    developer: "Geliştirici",
    developerPage: {
      accessToken: "Geçici erişim jetonun",
      builderToken: "Geçici geliştirici jetonun",
      clickToCopy: "Kopyala",
      generateBuilderToken: "Geliştirici jetonu oluştur",
      pageTitle: "Geliştirici ayarları",
      refreshToken: "Geçici yenileme jetonun",
      securityWarning:
        "Bu jetonları kimseyle paylaşma. Bunlara erişen herkes hesabın adına işlem yapabilir.",
      title: "Geçici erişim jetonun"
    },
    language: "Dil",
    manager: "Yönetici",
    managerPage: {
      accountNowManaged: "Hesap, hesap değiştiricide gösteriliyor",
      accountNowUnmanaged: "Hesap, hesap değiştiriciden gizlendi",
      activeSignlessKeyRotationDue:
        "Sessiz paylaşım session key'in 30 günden eski. Buradan kaldır; uygulama seni yenilemeye yönlendirecek.",
      addingManager: "Yönetici ekleniyor…",
      addManager: "Yönetici ekle",
      addManagerModal: "Hesap yöneticisi ekle",
      addressPlaceholder: "{address} veya wagmi",
      canSpendFunds: "Harcama yapabilir",
      docsLink: "Hesap yöneticilerinin nasıl çalıştığını oku",
      emptyManaged: "Yönettiğin hesap yok.",
      emptyManagers: "Henüz hesap yöneticisi eklemedin.",
      emptyUnmanaged: "Gizlediğin hesap yok.",
      failedLoadManaged: "Yönetilen hesaplar yüklenemedi",
      failedLoadManagers: "Hesap yöneticileri yüklenemedi",
      failedLoadUnmanaged: "Gizlenen hesaplar yüklenemedi",
      hideAccount: "Gizle",
      lensManagerBadge: "Lens yöneticisi",
      managedIntro: "Aynı owner tarafından yönetilen Lens hesapları.",
      managerAccessRotationDue:
        "Bu yönetici 7 gündür kullanılmadı. Artık gerekli değilse kaldır.",
      managerAdded: "Yönetici eklendi",
      managerRemoved: "Yönetici kaldırıldı",
      managersIntro:
        "Yöneticiler senin adına paylaşım yapma, yorum yazma ve işlem gerçekleştirme yetkisine sahip adreslerdir. Yalnızca güvendiğin adresleri ekle ve harcama yetkilerini dikkatli ver.",
      managersRemoved: "{count} yönetici kaldırıldı",
      pageTitle: "Yönetici ayarları",
      removeSelected: "Seçilenleri kaldır ({count})",
      selectAllManagers: "Tümünü seç",
      showAccount: "Göster",
      staleSignlessKeyRotationDue:
        "Bu sessiz paylaşım session key'i 30 günden eski ve kullanılmıyor olabilir. Riski azaltmak için kaldır.",
      tabManaged: "Hesaplar",
      tabManagers: "Yöneticiler",
      tabUnmanaged: "Gizlenenler",
      title: "Yönetici ayarları",
      unmanagedIntro:
        "Hesap değiştiriciden gizlediğin hesaplar. Göster'e basmak hesabı geri getirir.",
      wrongWalletDescription:
        "Bu hesabı yönetmek için doğru cüzdana geçmelisin. Lütfen hesabın sahibi cüzdana geç.",
      wrongWalletTitle: "Doğru cüzdanı seç"
    },
    monetize: "Süper takip",
    monetizePage: {
      amount: "Tutar",
      enterValidAmount: "Geçerli bir tutar gir",
      pageTitle: "Gelir ayarları",
      payableIn: "{symbol} cinsinden",
      superFollow: "Süper takip",
      superFollowDescription:
        "Yeni takipçilerden hesabını takip etmek için tek seferlik {symbol} ücreti al.",
      superFollowRemoved: "Süper takip kaldırıldı",
      superFollowUpdated: "Süper takip güncellendi"
    },
    mutedWords: {
      add: "Ekle",
      addDescription:
        "Gönderiler metinlerine, etiketlerine veya ikisine göre sessize alınabilir. Birçok gönderide geçen yaygın kelimelerden kaçın, aksi halde daha az gönderi görebilirsin.",
      addTitle: "Sessize alınan kelime ve etiket ekle",
      duration: "Süre",
      duration7Days: "7 gün",
      duration24Hours: "24 saat",
      duration30Days: "30 gün",
      durationForever: "Süresiz",
      empty: "Henüz sessize alınan kelime veya etiket yok",
      excludeFollowing: "Takip ettiğim kişileri hariç tut",
      excludeFollowingHint: "Takip ettiklerim hariç",
      expired: "Süresi doldu",
      expiresIn: "{time} dolacak",
      failedToLoad: "Sessize alınan kelimeler yüklenemedi",
      failedToRemove: "Kelime kaldırılamadı",
      failedToSave: "Kelime kaydedilemedi",
      inTags: "sadece etiketlerde",
      inTextAndTags: "metin ve etiketlerde",
      invalidValue:
        "Sessize almak için geçerli bir kelime, etiket veya ifade gir",
      limitReached: "En fazla 100 kelime sessize alabilirsin",
      pageTitle: "Sessize alınan kelimeler ve etiketler",
      placeholder: "Kelime veya etiket",
      remove: "Kaldır",
      removeConfirm:
        '"{word}" sessize alınan kelimelerinden silinecek. İstersen daha sonra yeniden ekleyebilirsin.',
      removeTitle: "Kelimeyi kaldır",
      renew: "Yenile",
      renewDescription:
        "Bu kelimeyi yeniden ne kadar süre sessize almak istediğini seç.",
      target: "Nerede sessize alınsın",
      targetContent: "Metin ve etiketler",
      targetTag: "Sadece etiketler",
      title: "Sessize alınan kelimeler ve etiketler"
    },
    notifications: "Bildirimler",
    notificationsPage: {
      enableFailed: "Tarayıcı bildirimleri açılamadı. Tekrar dene.",
      loanAlertsDescription: "USDC borcunda güvenlik payı azalınca haber al.",
      loanAlertsFailed: "Bu ayar kaydedilemedi. Tekrar dene.",
      loanAlertsTitle: "Borç uyarıları",
      notConfigured: "Bu sürüm için anlık bildirimler yapılandırılmamış.",
      pageTitle: "Bildirim ayarları",
      permissionDenied:
        "Bildirimler tarayıcında engellenmiş. Site ayarlarından açıp tekrar dene.",
      pushDescription:
        "Hey kapalıyken bile beğeni, yorum, takip ve bahşişleri al.",
      pushTitle: "Tarayıcı bildirimleri",
      title: "Bildirimler",
      unsupported: "Bu tarayıcı anlık bildirimleri desteklemiyor."
    },
    personalize: "Profil",
    personalizePage: {
      accountAddress: "Hesap adresi",
      accountUpdated: "Profil güncellendi",
      apply: "Uygula",
      avatar: "Profil fotoğrafı",
      bio: "Biyografi",
      bioPlaceholder: "Kendinden kısaca bahset",
      cancel: "Vazgeç",
      changeAvatar: "Profil fotoğrafını değiştir",
      changeCover: "Kapak görselini değiştir",
      cover: "Kapak görseli",
      coverOptimalSize: "Önerilen kapak boyutu:",
      cropAvatar: "Fotoğrafı kırp",
      cropCover: "Kapak görselini kırp",
      cropHint: "Konumlandırmak için sürükle",
      dropToUpload: "Yüklemek için bırak",
      imageHint:
        "PNG, JPG, GIF veya WEBP · en fazla 20 MB · görseli fotoğrafın ya da kapağın üstüne sürükleyebilirsin",
      imageTooLarge: "Görsel en fazla 20 MB olabilir",
      imageUnsupported: "PNG, JPG, GIF veya WEBP bir görsel seç",
      imageUploadFailed: "Görsel yüklenemedi. Tekrar dene.",
      imageUploading: "Görsel yükleniyor…",
      location: "Konum",
      locationPlaceholder: "İstanbul",
      name: "Görünen ad",
      namePlaceholder: "Gavin",
      pageTitle: "Profil ayarları",
      removeCover: "Kapak görselini kaldır",
      title: "Profil",
      unsavedChanges: "Kaydedilmemiş değişiklikler var",
      upload: "Yükle",
      validation: {
        bioMax: "Biyografi en fazla 260 karakter olabilir",
        invalidWebsite: "Geçersiz web adresi",
        locationMax: "Konum en fazla 100 karakter olabilir",
        nameMax: "Ad en fazla 100 karakter olabilir",
        nameSymbols: "Hesap adı izin verilmeyen semboller içeremez",
        xMax: "X kullanıcı adı en fazla 100 karakter olabilir"
      },
      website: "Web sitesi",
      websitePlaceholder: "https://ornek.com",
      x: "X",
      xPlaceholder: "kullaniciadi",
      zoom: "Yakınlaştır"
    },
    referral: "Referans programı",
    sectionAccount: "Hesap",
    sectionDanger: "Oturum",
    sectionDeveloper: "Geliştirici",
    sectionNotifications: "Bildirimler",
    sectionPrivacy: "Gizlilik",
    sessions: "Oturumlar",
    sessionsPage: {
      currentDevice: "Bu cihaz",
      empty: "Başka bir cihazda açık oturumun yok.",
      expiresAt: "Bitiş tarihi:",
      failedToLoad: "Oturumlar yüklenemedi",
      lastAccessed: "Son erişim:",
      origin: "Kaynak:",
      pageTitle: "Oturum ayarları",
      registered: "Kayıt tarihi:",
      revokeConfirmDescription:
        "Bu cihazdaki oturum kapatılır ve tekrar giriş yapılması gerekir.",
      revokeConfirmTitle: "Oturumu sonlandır?",
      revokeCurrentConfirmDescription:
        "Bu şu an kullandığın aktif oturum. Sonlandırırsan hemen çıkış yapılır.",
      revoked: "Oturum sonlandırıldı",
      title: "Oturumlar"
    },
    signlessPage: {
      bannerDescription:
        "Tek seferlik cüzdan onayı ile sessiz paylaşımı aç. Sonrasında gönderi ve yeniden paylaşım işlemleri MetaMask penceresi olmadan arka planda imzalanır.",
      bannerTitle: "Cüzdan penceresi olmadan paylaş",
      dismissAction: "Şimdi değil",
      enableAction: "Sessiz paylaşımı aç",
      enabled: "Sessiz paylaşım açıldı",
      enabling: "Sessiz paylaşım açılıyor…",
      gateAutoContinue: "Onaydan sonra otomatik olarak devam edeceksin.",
      gateDescription:
        "Hey'de devam etmek için sessiz paylaşım zorunludur. Cüzdanınla bir kez onayla veya çıkış yap.",
      gateOwnerRequired:
        "Bu hesap için sessiz paylaşımı yalnızca hesap sahibi açabilir. Devam etmek için çıkış yapıp sahip cüzdanıyla giriş yap.",
      gateRepairAction: "Sessiz paylaşımı onar",
      gateRepairBadge: "Kurulum eksik",
      gateRepairDescription:
        "Session key'in zincirde kayıtlı değil. Cüzdanınla bir kez onaylayarak hesap yöneticisi olarak ekle veya çıkış yap.",
      gateRepairing: "Sessiz paylaşım onarılıyor…",
      gateRepairStepRegister:
        "Session key'i hesap yöneticisi olarak kaydetmek için cüzdanında bir kez onayla.",
      gateRepairStepTitle: "Sonraki adımlar",
      gateRepairSuccessTitle: "Sessiz paylaşım onarıldı",
      gateRepairTitle: "Sessiz paylaşımı onar",
      gateRotationAction: "Session key'i yenile",
      gateRotationDescription:
        "Sessiz paylaşım session key'inin süresi doldu. Eski key'i kaldırıp yenisini kaydetmek için cüzdanında iki kez onayla.",
      gateRotationExpiredHint:
        "Session key yenilenene kadar sessiz paylaşım duraklatıldı.",
      gateRotationTitle: "Session key'i yenile",
      gateSessionKeyLabel: "Kaydedilecek session key",
      gateSetupBadge: "Zorunlu kurulum",
      gateSetupSuccessTitle: "Sessiz paylaşım açıldı",
      gateSignAction: "Cüzdanda onayla",
      gateSignStepConfirming: "Zincirde onaylanıyor…",
      gateSignStepConfirmingDescription:
        "Cüzdan isteği onayladı. İşlemin zincirde onaylanması bekleniyor.",
      gateSignStepConfirmingTitle: "İşlem onaylanıyor",
      gateSignStepContinuing: "Devam ediliyor…",
      gateSignStepDescription:
        "Sessiz paylaşım için cüzdanında bir kez onayla.",
      gateSignStepDone: "Onaylandı",
      gateSignStepFinishing: "Kurulum tamamlanıyor…",
      gateSignStepFinishingDescription:
        "Neredeyse bitti. Sessiz paylaşım oturumu senkronize ediliyor.",
      gateSignStepFinishingTitle: "Kurulum tamamlanıyor",
      gateSignStepIndexing: "İndeksleniyor…",
      gateSignStepIndexingDescription:
        "İşlem onaylandı. Lens indekslemesinin bitmesi bekleniyor.",
      gateSignStepIndexingTitle: "İşlem indeksleniyor",
      gateSignStepPreparing: "Hazırlanıyor…",
      gateSignStepPreparingDescription:
        "Sessiz paylaşım session key'i hazırlanıyor.",
      gateSignStepPreparingTitle: "Kurulum hazırlanıyor",
      gateSignStepTitle: "Cüzdanında onayla",
      gateSignStepWaiting: "Cüzdan bekleniyor…",
      gateSignStepWaitingDescription:
        "Devam etmek için cüzdan penceresindeki onayı tamamla.",
      gateSignStepWaitingTitle: "Onay bekleniyor",
      gateTitle: "Sessiz paylaşım gerekli",
      gateWalletReconnectAction: "Cüzdan bağlantısını yeniden dene",
      gateWalletReconnectDescription:
        "Cüzdanın bağlı değil. Sessiz paylaşımı onaylamak için yeniden bağla.",
      managerSetupFailed:
        "Session key hesap yöneticisi olarak kaydedilemedi. Sessiz paylaşım açılamadı.",
      repaired: "Sessiz paylaşım onarıldı",
      rotating: "Session key yenileniyor…",
      rotationGraceWarning:
        "Session key'in {days} gün içinde sona erecek. Kesinti yaşamamak için yakında yenile.",
      rotationSuccess: "Session key başarıyla yenilendi",
      signOutAction: "Çıkış yap"
    },
    title: "Ayarlar",
    username: "Kullanıcı adı",
    usernamePage: {
      link: "Bağla",
      linkConfirm:
        "Bu kullanıcı adını hesabına bağlamak istediğinden emin misin?",
      linkDescription:
        "Profiline bir kullanıcı adı bağlayarak herkese açık görüntüle; böylece seni daha kolay bulabilirler.",
      linkedTo: "Bağlı",
      linkHeading: "Kullanıcı adı bağla",
      linkSuccess: "Bağlantı kuruldu",
      noUsernames: "Bağlanabilecek uygun kullanıcı adı bulunamadı.",
      pageTitle: "Kullanıcı adı ayarları",
      title: "Kullanıcı adı",
      unlinkDefaultHeading: "Varsayılan kullanıcı adının bağlantısını kaldır",
      unlinkDescription:
        "Varsayılan kullanıcı adının bağlantısını kaldırırsan profilden kalkar; başkaları seni bu adla bulmakta güçlük çekebilir.",
      unlinkSuccess: "Bağlantı kaldırıldı"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Hesap bulunamadı"
    },
    alert: {
      block: {
        description:
          "{username} kullanıcısını engellemek istediğinden emin misin?",
        success: "Kullanıcı engellendi",
        title: "Hesabı engelle"
      },
      deletePost: {
        confirm: "Sil",
        description:
          "Bu işlem geri alınamaz; gönderi hesabından, seni takip edenlerin zaman çizelgesinden ve Hey arama sonuçlarından kaldırılır.",
        failed: "Gönderi silinemedi",
        success: "Gönderi silindi",
        title: "Gönderi silinsin mi?"
      },
      leaveGroup: {
        description:
          "Tekrar katılana kadar bu topluluğun akışına erişimini kaybedersin.",
        title: "{group} topluluğundan ayrılmak istiyor musun?"
      },
      mute: {
        description:
          "{username} kullanıcısını sessize almak istediğinden emin misin?",
        success: "Kullanıcı sessize alındı",
        title: "Hesabı sessize al",
        unmuteDescription:
          "{username} kullanıcısının sessizini kaldırmak istediğinden emin misin?",
        unmuteSuccess: "Sessiz kaldırıldı"
      },
      unblock: {
        success: "Engel kaldırıldı"
      },
      unfollow: {
        description:
          "Bu kullanıcının gönderileri artık Takip Edilenler zaman akışında görüntülenmeyecek.",
        title: "@{username} adlı kişinin takibi bırakılsın mı?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Diğer",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Sanatçı ekle",
      addCover: "Kapak ekle",
      addTitle: "Başlık ekle",
      pause: "Sesi duraklat",
      play: "Sesi oynat",
      validation: {
        invalidArtist: "Geçersiz sanatçı adı",
        invalidCover: "Geçersiz kapak görseli",
        invalidTitle: "Geçersiz başlık"
      }
    },
    avatarAlt: "Profil fotoğrafı",
    chooseFile: "Dosya seç",
    error: {
      copied: "Kopyalandı",
      copyDetails: "Hata detayını kopyala",
      description:
        "Sunucuda beklenmedik bir sorun oluştu. Sayfayı yenilemeyi dene.",
      pageTitle: "Bir şeyler ters gitti",
      refresh: "Yenile",
      reportHint: "Hatayı Hey ekibine bildir.",
      supportEmail: "support@hey.xyz",
      title: "Bir şeyler ters gitti"
    },
    feed: {
      scrollRestoreFailed: "Kaydırma konumu korunamadı"
    },
    followers: {
      failedToLoad: "Takipçiler yüklenemedi",
      failedToLoadFollowing: "Takip edilenler yüklenemedi",
      failedToLoadMutual: "Ortak takipçiler yüklenemedi"
    },
    modal: {
      actions: {
        empty: "Kayıtlı işlem yok.",
        failedToLoad: "İşlemler yüklenemedi"
      },
      deposit: "Yatır",
      dislikes: {
        empty: "Beğenmeme yok.",
        failedToLoad: "Beğenmemeler yüklenemedi"
      },
      likes: {
        empty: "Beğeni yok.",
        failedToLoad: "Beğeniler yüklenemedi"
      },
      pinPost: "Profile sabitle",
      reportAccount: "Hesabı bildir",
      reportPost: "Gönderiyi bildir",
      reposts: {
        empty: "Yeniden paylaşım yok.",
        failedToLoad: "Yeniden paylaşımlar yüklenemedi"
      },
      superFollow: "Süper takip"
    },
    notFound: {
      accountMessage:
        "@{handle} adında bir hesap yok. Kullanıcı adını kontrol edip tekrar dene.",
      accountSearch: "Hesapları keşfet",
      accountTitle: "Bu hesabı bulamadık",
      goHome: "Ana sayfaya dön",
      message: "Bağlantı eski ya da hatalı olabilir. Ara veya ana sayfaya dön.",
      pageTitle: "Sayfa bulunamadı",
      redirecting: "{seconds} saniye içinde ana sayfaya yönlendirileceksin",
      title: "Bu sayfa bulunamadı"
    },
    notLoggedIn: {
      message: "Devam etmek için giriş yap",
      pageTitle: "Oturum açık değil",
      title: "Oturum açık değil"
    },
    post: {
      attachmentsPrepareFailed: "Ekler hazırlanırken bir sorun oluştu.",
      attachmentsUploadPartialFailed: "Bazı ekler yüklenemedi",
      audioSizeLimit: "Ses dosyası {maxMb} MB'den küçük olmalıdır",
      editedSuccess: "Gönderi güncellendi",
      editingFailed: "Gönderi düzenlenemedi",
      fileFormatNotAllowed: "Bu dosya biçimi desteklenmiyor.",
      imageSizeLimit: "Görsel boyutu {maxMb} MB'den küçük olmalıdır",
      stillProcessing: "Gönderi hâlâ işleniyor. Biraz sonra sayfayı yenile.",
      uploadFailed: "Yükleme sırasında bir sorun oluştu.",
      uploadTimedOut:
        "Yükleme zaman aşımına uğradı. Bağlantını kontrol edip daha küçük bir dosyayla tekrar dene.",
      videoSizeLimit: "Video boyutu {maxMb} MB'den küçük olmalıdır"
    },
    report: {
      description: "Açıklama",
      descriptionPlaceholder: "İsteğe bağlı ek ayrıntılar",
      failed: "Bildirim gönderilemedi",
      reason: {
        account: {
          impersonation: "Kimlik taklidi",
          other: "Diğer",
          repetitiveSpam: "Tekrarlayan spam"
        },
        post: {
          animalAbuse: "Hayvan istismarı",
          directThreat: "Doğrudan tehdit",
          fakeEngagement: "Sahte etkileşim",
          harassment: "Taciz",
          hateSpeech: "Nefret söylemi",
          impersonation: "Kimlik taklidi",
          manipulationAlgo: "Algoritma manipülasyonu",
          misleading: "Yanıltıcı içerik",
          misuseHashtags: "Hashtag kötüye kullanımı",
          nudity: "Çıplaklık",
          offensive: "Saldırgan içerik",
          repetitive: "Tekrarlayan içerik",
          scam: "Dolandırıcılık",
          selfHarm: "Kendine zarar verme",
          somethingElse: "Başka bir şey",
          unauthorizedSale: "İzinsiz satış",
          unrelated: "Alakasız içerik",
          violence: "Şiddet"
        }
      },
      selectType: "Tür seç",
      submit: "Bildir",
      successAccount: "Hesap bildirildi",
      successPost: "Gönderi bildirildi",
      type: "Tür",
      validation: {
        commentMax: "Ek notlar en fazla 260 karakter olabilir"
      }
    },
    search: {
      noMatchingResults: "Eşleşen sonuç yok",
      noMatchingUsers: "Eşleşen kullanıcı yok",
      searching: "Aranıyor…"
    },
    signupTitle: "Kayıt ol",
    tip: {
      balance: "Bakiye:",
      enterValidAmount: "Geçerli bir bahşiş tutarı gir",
      loginToTip: "Bahşiş için giriş yap",
      submit: "Bahşiş",
      submitAmount: "{amount} bahşiş gönder",
      submitLabeled: "Bahşiş {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Tutar",
      bridgeBaseToLensGho: "Lens ağına köprüle",
      continueAction: "Devam et",
      deposit: "{amount} {symbol} yatır",
      depositSuccessful: "Yatırma tamamlandı",
      enterValidAmount: "Geçerli bir tutar gir",
      insufficientWalletBalance:
        "Bağlı cüzdanında Lens üzerinde yeterli token bakiyesi yok.",
      sufficientLensBalance:
        "Lens hesabında yeterli {symbol} var ({balance}). Devam edebilirsin.",
      topUpAccount: "Hesabına bakiye yükle",
      transferFailed: "Transfer tamamlanamadı"
    },
    ui: {
      search: "Ara"
    },
    video: {
      live: "CANLI",
      pause: "Videoyu duraklat",
      play: "Videoyu oynat",
      streamOffline: "Yayın çevrimdışı",
      streamPrivate: "Yayın özel"
    },
    wallet: {
      connectOrSwitch: "Bağlan veya doğru cüzdanı seç"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Bu damga +7 HP bonus ekliyor",
        cardAria: "Günlük HP kartını aç",
        claimableBonusHint: "Bu damga +7 HP bonus ekliyor",
        claimableHint: "Bonusa {remaining} gün kaldı",
        claimableHintOne: "Bonustan önceki son gün",
        claimableTitle: "+{hp} HP seni bekliyor",
        claimButton: "Topla +{hp} HP",
        claimedTitle: "+{hp} HP kazandın",
        claimReady: "Şimdi alınabilir",
        completedSubtitle: "Yeni kart yarın başlıyor",
        completedTitle: "+{hp} HP · Kart tamamlandı",
        composeButton: "Gönderi oluştur",
        excludedSubtitle: "Bu hesap HP ödüllerinden hariç tutuluyor.",
        excludedTitle: "Günlük HP kullanılamıyor",
        nextClaimIn: "Yeni gün {hours} sa {minutes} dk sonra",
        nextClaimInClock: "Yeni gün {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Yeni gün {minutes}:{seconds}",
        nextHint: "Bonusa {remaining} gün kaldı",
        notEligibleSubtitle:
          "Gönderi, yorum, repost, alıntı ve hisse alım-satımı: her biri +{hp} HP, günde en fazla {max} HP",
        notEligibleTitle: "Bugün bir görev tamamla",
        progress: "{progress}/7",
        stampBonus: "7. gün bonusu",
        stampEmpty: "{step}. damga boş",
        stampFilled: "{step}. damga tamamlandı",
        stampNext: "{step}. damga sırada",
        summary: "{progress}/7 damga, bu kartta +{hp} HP kazanıldı",
        todayTitle: "Bugünkü HP alındı",
        tomorrowBonus: "Yarın +{hp} HP bonus",
        tomorrowReward: "Yarın +{hp} HP",
        topUpHint: "Yeni görevler tamamlandı. Bugünkü ödülüne ekle",
        topUpSubtitle: "Bugünkü ödülüne eklendi",
        unavailableSubtitle:
          "Otomatik olarak yeniden deneyeceğiz. Birazdan tekrar dene.",
        unavailableTitle: "Günlük HP şu anda kullanılamıyor"
      },
      claimedTitle: "Günlük +{hp} HP alındı",
      claiming: "Alınıyor…",
      cta: "+{hp} HP al",
      description:
        "Görevlerin bugün +{hp} HP kazandırdı. 00:00 UTC'den önce al.",
      error: "HP alınamadı",
      excludedDescription:
        "Bu hesap HP ödüllerinden muaf tutulduğu için günlük HP kullanılamıyor.",
      ineligibleDescription:
        "Her görev +{hp} HP verir: gönderi, yorum, repost, alıntı ve hisse alım-satımı. Günde en fazla {max} HP.",
      maxedTitle: "Tüm görevler tamam: bugün +{hp} HP",
      moreTasksHint: "Açık görevleri tamamla, +{hp} HP daha kazan",
      resetAt: "Yenilenme: {time}",
      success: "+{hp} HP hesabına eklendi",
      tasks: {
        aria: "Bugünkü HP görevleri",
        claimed: "Alındı",
        comment: "Yorum",
        heading: "Bugünkü görevler",
        post: "Gönderi",
        quote: "Alıntı",
        ready: "Alınmaya hazır",
        repost: "Repost",
        reward: "+{hp} HP",
        stockTrade: "Hisse al/sat",
        todo: "Henüz yapılmadı"
      },
      title: "Günlük Hey puanı",
      todayTotal: "Bugün {hp}/{max} HP",
      topUpDescription:
        "Yeni görevler +{hp} HP daha kazandırdı. Bugünkü ödülüne ekle.",
      ultraNudge: "Ultra'ya geç: görev başına 2 HP, günde 10 HP'ye kadar",
      unavailableDescription:
        "Günlük HP durumu şu an kontrol edilemedi. Otomatik olarak yeniden denenecek."
    },
    julyLeaderboard: {
      cta: "Sıralamayı gör",
      description:
        "Aktif Temel, Pro ve Ultra üyelerinden yazar payı kazanan ilk 20'ye aylık GHO ödülü verilir. Sıralamaya göz at.",
      prize: "Aylık GHO ödülleri",
      title: "İçerik Üretici ödülleri"
    },
    platformStats: {
      posts: "Gönderi",
      title: "Hey'de tüm zamanlar",
      views: "Görüntüleme"
    },
    popularCommunities: {
      memberPlural: "{count} üye",
      memberSingular: "{count} üye",
      showMore: "Tümünü gör",
      title: "Popüler topluluklar"
    },
    postAuthor: {
      title: "Yazar"
    },
    premium: {
      description: "Rozetinle fark edil, gönderilerin daha çok görülsün.",
      featureBadge: "Profil, gönderi ve bahsetmelerde renkli doğrulama rozeti",
      featureSupport: "Hey'i destekle ve her etkileşimde fark yaratın",
      learnMore: "Planları görüntüle",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Ultra'ya yükselt",
        description: "En üst sıra, 2 kat günlük HP ve Ultra rozeti.",
        featureBadge: "Profil, gönderi ve bahsetmelerde renkli Ultra rozeti",
        featureEnterprise: "Ekipler ve işletmeler için ideal",
        title: "Ultra'ya yükselt"
      },
      upgradeLabel: "Yükselt",
      upgradePro: {
        cta: "Pro'ya yükselt",
        description: "Kimi takip etsem'de öne çık.",
        featureBadge: "Profil, gönderi ve bahsetmelerde renkli Pro rozeti",
        title: "Pro'ya yükselt"
      }
    },
    searchPlaceholder: "Ara",
    socialPayment: {
      description:
        "Hey Sosyal Ödeme sayesinde gönderilerine gelen yorum, yeniden paylaşım ve alıntılar için GHO ücreti uygulanır; oluşan payın bir kısmı sana aktarılır.",
      eyebrow: "Gelir paylaşımı",
      featureComments: "Yorum, yeniden paylaşım ve alıntılardan gelir payı",
      featureOnChain:
        "Ücretler zincir üzerinde, Hey Sosyal Ödeme kurallarına tabidir",
      featureReposts: "Yeniden paylaşım ve alıntılardan pay kazan",
      learnMore: "Sosyal Ödeme",
      title: "İçeriklerinden para kazan"
    },
    stockMovers: {
      seeAll: "Tüm hisseler",
      title: "Bugün en çok hareket edenler"
    },
    userRewards: {
      cta: "Sıralamayı gör",
      description:
        "{month} ayında tüm HP kazanan aktif Temel, Pro ve Ultra üyelerinden ilk 10'a GHO ödülü verilir.",
      title: "Hey kullanıcı ödülleri"
    },
    whoToFollow: {
      empty: "Şu an önerimiz yok.",
      loadRecommendationsFailed: "Öneriler yüklenemedi",
      loadSuggestionsFailed: "Önerilen hesaplar yüklenemedi",
      showMore: "Tümünü gör",
      suggestedForYou: "Senin için",
      title: "Kimi takip etsem?"
    }
  },
  stock: {
    actions: {
      announced: "Duyuruldu",
      applied: "Uygulandı",
      dividend: "Nakit temettü",
      effectiveDate: "Geçerlilik: {date}",
      exDate: "Hak kesim: {date}",
      holderGainDividend:
        "Son temettü otomatik olarak yeniden yatırıldı ve pozisyonuna {amount} pay ekledi.",
      holderGainSplit: "Bölünme pozisyonuna {amount} pay ekledi.",
      note: "Temettüler stopaj ve ücretler düşüldükten sonra otomatik olarak yeniden yatırılır. Token bakiyen değişmez; her token artık daha fazla payı temsil eder.",
      other: "Kurumsal işlem",
      paymentDate: "Ödeme: {date}",
      perShare: "Hisse başına {value}",
      reverseSplit: "{from}:{to} ters bölünme",
      shareGrowth: "Token başına {value} pay",
      showAll: "Tümünü göster",
      showLess: "Daha az göster",
      split: "{from}:{to} hisse bölünmesi",
      title: "Temettüler ve bölünmeler",
      txAria: "İşlemi BaseScan'de görüntüle (yeni sekmede açılır)"
    },
    browse: {
      amount: "{amount} adet",
      assetClassStocks: "Hisseler",
      avgCost: "Ort. maliyet {value}",
      avgCostShort: "Ort.",
      balancesLoading: "Base'deki bakiyelerin okunuyor…",
      breakdownByAssetClass: "Varlık sınıfı",
      breakdownByStock: "Hisse bazlı",
      chartNoData: "Grafik verisi yok",
      contract: "Kontrat",
      costBasis: "Maliyet {value}",
      csvExported: "CSV indirildi",
      dayChange: "24 sa",
      etfCategoryAll: "Tüm ETF'ler",
      etfCategoryAria: "ETF kategorisi",
      etfCategoryCommodities: "Emtia",
      etfCategoryCrypto: "Kripto",
      etfCategoryEquities: "Hisse",
      etfCategoryTreasuries: "Tahvil",
      etfEmpty: "Bu filtreyle eşleşen tokenize ETF henüz yok.",
      exportCsv: "CSV indir",
      hideAmounts: "Tutarları gizle",
      howItWorks: "Nasıl çalışıyor?",
      introAddFunds: "Base'e USDC ekle",
      introCompliance: "ABD'de yaşayanlar için uygun değildir.",
      introPointPrice:
        "Her token gerçek bir hissenin fiyatını izler; bölünme ve temettüler dahil.",
      introPointTrade:
        "USDC ile saniyeler içinde, doğrudan Hey'den al-sat yap.",
      introPointWallet: "Tokenlar kendi cüzdanında durur; Hey onları saklamaz.",
      ledgerTitle: "Pozisyon dökümü & CSV",
      marketClosed: "ABD piyasası kapalı",
      marketOpen: "ABD piyasası açık",
      othersList: "Diğerleri · {count} hisse",
      pnlDownload: "İndir",
      pnlNet: "Toplam kâr/zarar",
      pnlPartial:
        "Bazı hisselerin alım fiyatı bilinmiyor (transferle gelen ya da geçmişte görünmeyen alımlar); bunlar hesaba katılmadı.",
      pnlRealized: "Sattıklarından",
      pnlShare: "Kâr/zarar kartını paylaş",
      pnlShareDialogTitle: "Kâr/zarar kartı",
      pnlShowAmounts: "Tutarları göster",
      pnlSyncing: "İşlem geçmişin okunuyor…",
      pnlUntracked: "{count} pozisyonda maliyet bilinmiyor",
      portfolio7d: "7G",
      positionTitle: "Pozisyonun",
      rowPnlLabel: "Toplam",
      sectorAi: "Yapay Zeka",
      sectorCrypto: "Kripto",
      sectorEnergy: "Enerji",
      sectorFinance: "Finans",
      sectorHealthcare: "Sağlık",
      sectorTech: "Teknoloji",
      sortAria: "Sıralama",
      sortAToZ: "A'dan Z'ye",
      sortChange: "24 sa. değişim",
      sortHighFirst: "çoktan aza",
      sortLowFirst: "azdan çoğa",
      sortName: "A–Z",
      sortPnl: "Kâr/Zarar",
      sortPopular: "Popüler",
      sortPrice: "Fiyat",
      sortValue: "Değer",
      sortZToA: "Z'den A'ya",
      tabAll: "Tüm hisseler",
      tabEtfs: "ETF",
      tabPositions: "Pozisyonlarım",
      tabsAria: "Hisse listesi",
      tabTradable: "Hey'de alınabilir",
      tabWatchlist: "İzleme listesi",
      tokenInfo: "Token bilgileri",
      tradableEmpty: "Bu liste hâlâ hazırlanıyor. Bir dakika sonra tekrar bak.",
      unpricedHint:
        "Bu hisselerin fiyatı henüz yok, bu yüzden toplama katılmadılar.",
      watchlistAdd: "İzleme listesine ekle",
      watchlistEmpty:
        "İzleme listen boş. Bir hissenin sayfasındaki yıldıza dokunarak ekleyebilirsin.",
      watchlistRemove: "İzleme listesinden çıkar"
    },
    detailTitle: "{name} ({symbol}) fiyatı ve grafiği",
    empty: "Base ağında şu anda listelenecek tokenleştirilmiş hisse yok.",
    error: "Hisse bakiyeleri yüklenemedi. Daha sonra tekrar dene.",
    holdings: "Base'deki hisse bakiyelerin",
    holdingsListed: "Toplam {count} adet hisse listelenmektedir",
    ownerRequired:
      "Hisse bakiyelerini görmek için bu Lens hesabına sahip cüzdanı bağla.",
    pageTitle: "Hisseler",
    pending: "Hisse bakiyeleri yükleniyor…",
    portfolioAria: "Hisse portföy özeti",
    portfolioBreakdownOpen: "Portföy dağılımını aç",
    portfolioBreakdownTitle: "Hisse portföyü",
    portfolioCopyImage: "Görseli kopyala",
    portfolioImageCopied: "Portföy görseli kopyalandı",
    portfolioOthers: "Diğerleri",
    portfolioUnpriced: "{count} fiyatsız",
    portfolioValue: "Portföy değeri",
    premium: {
      above: "Base'de hisse değerinin {percent} üstünde işlem görüyor",
      below: "Base'de hisse değerinin {percent} altında işlem görüyor",
      hint: "Token'ın Base'deki alım satım fiyatını hissenin kendi fiyatıyla karşılaştırır.",
      inLine: "Base'de hisse değeriyle aynı fiyattan işlem görüyor"
    },
    pricing: "Fiyat bekleniyor…",
    shareOnHey: "Hey'de paylaş",
    shareOnX: "X'te paylaş",
    sharePortfolio: "Portföyü paylaş",
    stats: {
      dayRange: "Günlük aralık",
      liquidity: "Base'deki havuz likiditesi",
      previousClose: "Önceki kapanış",
      source: "Hisse verisi: Yahoo Finance. Havuz verisi: GeckoTerminal.",
      title: "Temel veriler",
      volume: "Base'de 24 saatlik hacim",
      yearRange: "52 haftalık aralık"
    },
    whatIf: {
      amountAria: "Tutar",
      note: "Geçmiş fiyata göre. Gelecek için söz vermez.",
      pickAria: "Şirket seç",
      sentence: "{period} {name} hissesine {amount} koysaydın, bugün",
      share: "Paylaş",
      title: "Ya alsaydın?"
    }
  },
  stockLoan: {
    add: "Ekle",
    addAmount: "{amount} {symbol} ekle",
    addHint: "Eklersen güvenlik payın artar",
    borrowNeedsMore: "Önce teminat ekle",
    borrowTab: "Borç al",
    cardFigure: "Hisselerine karşılık en fazla",
    cardInvite:
      "Bu hisselerden birini teminat göster, değerinin en fazla {percent} kadarını USDC olarak al. Hissen senin kalır.",
    cardRate: "Yılda {percent} faiz",
    changed: "Fiyat ya da koşullar az önce değişti. Tutarı yeniden kontrol et.",
    collateral: "Teminatın",
    collateralAdded: "Teminat eklendi",
    collateralKept:
      "Teminattaki hisse satılamaz; değeri portföyünde sayılmaya devam eder.",
    collateralNote: "{amount} teminatta",
    collateralRemoved: "Hisseler cüzdanına döndü",
    collateralTab: "Teminat",
    collateralTag: "teminatta",
    connect: "Devam etmek için cüzdan bağla.",
    done: "Tamam",
    filter: "Teminat olur",
    freeInPool: "Havuzda boşta",
    getUsdc: "{amount} USDC al",
    getUsdcIdle: "USDC al",
    howCollateral:
      "Hisseni teminat gösterirsin. Senin kalır, değeri portföyünde sayılmaya devam eder.",
    howRepay:
      "İstediğin zaman ödersin, vadesi yok. Borç kapanınca hissen cüzdanına döner.",
    howRisk:
      "Hey seni güvenli sınırda tutar: hissen değerinin yaklaşık üçte birini kaybetmeden satılmaz. Daha da düşerse borcu kapatmak için bir kısmı satılır.",
    howUsdc:
      "USDC saniyeler içinde cüzdanına gelir. Faizi yılda {percent}, zamanla değişebilir.",
    inWallet: "{amount} cüzdanda",
    keepsShares: "Senin kalır",
    lendAmount: "{amount} USDC yatır",
    lendBalance: "Yatırdığın USDC",
    lendDone: "USDC yatırıldı",
    lendNote:
      "USDC'n, hisselerini teminat gösterenlere borç verilir. Geri almak için havuzda boşta USDC olması gerekir.",
    lendOffer: "USDC'nden kazan",
    lendPowered: "USDC'n Aave V4'e yatırılır.",
    lendRate: "Yılda {percent}",
    lendTab: "Yatır",
    loan: "USDC borcun",
    loanLeft: "Kalan borç",
    lockedEmpty: "Şu an borç alınacak USDC kalmadı",
    lockedFull: "Teminat sınırı dolu",
    lockedPaused: "Şimdilik durduruldu",
    manageCollateral: "Teminatı yönet",
    marketUnavailable: "Kredi koşulları yüklenemedi.",
    needBody:
      "Aldıktan sonra burada teminat göster, değerinin en fazla {percent} kadarını USDC olarak al. Hissen senin kalır.",
    needMore: "Biraz daha {symbol} gerekiyor",
    needOne: "Önce bu hisselerden biri gerekiyor",
    needStock: "Önce biraz {symbol} gerekiyor",
    netValue: "Borcun düşülünce {value}",
    noDebt: "Borcun yok",
    noDueDate: "Vadesi yok",
    notCollateral: "Teminat olarak kullanılmıyor",
    noteBody: "Satmadan, değerinin en fazla {percent} kadarı USDC",
    noteTitle: "Teminat olur",
    nothingToAdd: "Teminat olabilecek başka hissen yok.",
    offer: "Satmadan USDC al",
    overLimit: "Güvenli sınır {value} USDC.",
    payAmount: "{amount} USDC öde",
    payIdle: "Borcu öde",
    payOff: "Borcun tamamını öde",
    penalty: "Satılırsa ceza",
    pickAmount: "Tutar seç",
    pickHint: "Tutarı seçince fiyatın ne kadar düşebileceği burada görünür.",
    powered: "Kredi Aave V4 üzerinden verilir.",
    priceFrozen:
      "Borsa kapalı, açılış {time}. Fiyat o anda birden değişebilir; tutarı buna göre seç.",
    putUp: "Teminat göster",
    readError: "Teminattaki hisselerin okunamadı, bu yüzden burada eksik.",
    receivedTitle: "USDC cüzdanında",
    removable: "En çok {amount} çıkarılabilir",
    remove: "Çıkar",
    removeAmount: "{amount} {symbol} çıkar",
    repaid: "Ödemen alındı",
    repaidAll: "Borcun kapandı",
    repayTab: "Öde",
    returned: "Cüzdanına dönen",
    safety: "Güvenlik payı",
    safetyFixAdd:
      "{usdc} USDC ödersen ya da {amount} {symbol} eklersen yeniden güvende olursun.",
    safetyFixPay: "{usdc} USDC ödersen yeniden güvende olursun.",
    salePrice: "Satılma fiyatı",
    saleValue: "Satılma değeri",
    sellLocked: "{amount} hissen teminatta. Satmak için önce teminattan çıkar.",
    stateRisk: "Riskli",
    stateSafe: "Güvenli",
    stateWarn: "Dikkat",
    stepApprove: "İzin ver",
    stepBorrow: "USDC al",
    stepCollateral: "Teminata koy",
    stepDone: "Tamamlandı",
    stepFailed: "Bu adım gerçekleşmedi. Güvenle tekrar deneyebilirsin.",
    stepLend: "USDC yatır",
    stepRepay: "Borcu öde",
    stepUnlend: "USDC çek",
    stepWithdraw: "Hisseleri geri al",
    tabsAria: "Borç işlemi",
    takeBack: "Hisselerimi cüzdanıma geri al",
    takeBackHint: "Tüm teminat, borç kapanınca",
    today: "Bugün",
    unlendAmount: "{amount} USDC çek",
    unlendDone: "USDC cüzdanına döndü",
    unlendTab: "Çek",
    upTo: "En fazla {value}",
    useOther: "Bunun yerine {symbol} kullan",
    willSell:
      "{symbol} {percent} düşerse borcu kapatmak için hissenin bir kısmı satılır.",
    willSellAll:
      "Teminatın toplam {percent} değer kaybederse borcu kapatmak için bir kısmı satılır.",
    yearlyInterest: "Yıllık faiz",
    yearlyInterestVariable: "Yıllık faiz (değişken)",
    yearlyYield: "Yıllık getiri (değişken)",
    youDeposit: "Yatıracağın",
    youPay: "Ödeyeceğin",
    youWithdraw: "Çekeceğin"
  },
  tokenizedStock: {
    buy: "{symbol} al",
    cardAria: "{symbol} tokenleştirilmiş hisse kartı",
    cardsLabel: "Bu gönderideki hisse kartları",
    chartLoading: "Fiyat grafiği yükleniyor.",
    chartSummary: "{symbol} fiyat grafiği, {range} aralığı, {from} - {to}",
    chartUnavailable: "Bu hissenin fiyat geçmişi henüz yok.",
    complianceLink: "Daha fazla bilgi",
    disclaimer: "ABD kişilerine sunulmaz (Regulation S).",
    lastClose: "Piyasa kapalı · son kapanış {time}",
    priceUnavailable: "Fiyatı henüz yok",
    priceUnavailableBody:
      "{name} için henüz bir fiyat yayınlanmadı. Yayınlanınca burada görünür.",
    range: {
      "1D": "1 gün",
      "1M": "1 ay",
      "1Y": "1 yıl",
      "5D": "5 gün",
      "5Y": "5 yıl",
      "6M": "6 ay",
      MAX: "Maksimum",
      YTD: "Yılbaşından bu yana"
    },
    rangeAria: "Grafik aralığı",
    sell: "{symbol} sat",
    staleNotice: "Bu fiyat güncel olmayabilir.",
    totalSupply: "Toplam arz {value}",
    trade: {
      addFunds: "{symbol} ekle",
      approvalDoneSwapFailed:
        "Onay tamamlandı ama işlem gerçekleşmedi. Güvenle tekrar deneyebilirsin.",
      balanceLabel: "Bakiye {value} {symbol}",
      balanceUnavailable: "Bakiye alınamadı",
      bestQuoteLabel: "En iyi teklif",
      buyAria: "Base ağında Hey üzerinden {symbol} al",
      buyTab: "Al",
      cashAssetAria: "Alım satımda kullanılacak varlık",
      confirmInWallet: "Cüzdanında onayla. Bu biraz sürebilir.",
      connectWallet: "Cüzdan bağla",
      fundingLink: "Base'e fon ekle",
      insufficientGas: "Ağ ücreti için Base'de biraz ETH bulundur.",
      insufficientToken: "Base'de yeterli {symbol} yok.",
      maxButton: "Tümü",
      noPriceShort: "Fiyat bekleniyor",
      priceImpactLabel: "Fiyat etkisi",
      progressLabel: "İşlem ilerlemesi",
      quickAmountsAria: "Hızlı tutarlar",
      quoteFailed: "Bu tutar için fiyat bulunamadı. Daha küçük bir tutar dene.",
      quoteNoLiquidity: "Bu hisse Base'de henüz alınıp satılamıyor.",
      receiptTitle: "İşlem onaylandı",
      receiveValueUsd: "≈ {value}",
      sellAria: "Base ağında Hey üzerinden {symbol} sat",
      sellTab: "Sat",
      shallowPoolNotice:
        "Bu hisse Base'de az alınıp satılıyor, bu yüzden işlem piyasa fiyatından {percent} farklı gerçekleşiyor. Eline geçecek tutar yukarıda yazıyor.",
      shareTrade: "Paylaş",
      sideAria: "İşlem yönü",
      tradingUnavailable: "İşlem şu anda kullanılamıyor.",
      tradingUnavailableShort: "Kullanılamıyor",
      transfersPaused: "Bu hisse için işlemler durduruldu.",
      transfersPausedShort: "Durduruldu",
      unitPriceLabel: "Fiyat",
      viewTransaction: "İşlemi görüntüle",
      waitingForPrice:
        "Fiyat yayınlanır yayınlanmaz alım satım otomatik olarak açılır.",
      youPay: "Ödediğin",
      youReceive: "Alacağın"
    },
    updatedAt: "Son güncelleme {time}"
  },
  wallet: {
    activity: {
      empty: "Henüz ödeme yok. İlk gönderin bunu değiştirebilir.",
      loadError: "Kazançlar yüklenemedi. Daha sonra tekrar dene.",
      loadMore: "Daha eski günleri göster",
      retry: "Tekrar dene",
      viewOnExplorer: "Explorer'da görüntüle"
    },
    addressCopied: "Lens hesap adresi kopyalandı",
    addressCopyFailed: "Adres kopyalanamadı",
    balance: "Bakiye",
    bridge: "Köprü",
    bridgeNote: "Başka ağdan",
    copyAddressLabel: "Lens hesap adresini kopyala",
    deposit: {
      title: "Yatır"
    },
    depositNote: "Para ekle",
    earnings: "Kazançların",
    earningsNote:
      "Gönderilerin beğenildikçe, yanıtlandıkça ve paylaşıldıkça kazanırsın.",
    lastWeek: "Son 7 gün",
    lensAccount: "Lens hesabı",
    lensOnly: "Bu adrese yalnızca Lens ağında gönder.",
    notLoggedIn: {
      pageTitle: "Hesap cüzdanı"
    },
    paymentCount: "{count} ödeme",
    paymentCountOne: "{count} ödeme",
    payments: "Ödemeler",
    showAllPayments: "{count} ödemenin tümünü göster",
    stocksNote: "Al, sat, karşılığında borç al",
    title: "Cüzdan",
    withdraw: {
      amountExceedsBalance: "Tutar bakiyeden fazla olamaz",
      available: "Kullanılabilir: {amount} {symbol}",
      connectOwnerHint: "Bu Lens hesabına sahip cüzdanı bağla",
      insufficientFunds: "Yetersiz bakiye",
      kept: "Ağ ücreti için kalır",
      title: "Çek",
      withdrawalFailed: "Çekim tamamlanamadı",
      withdrawalSuccessful: "Çekim tamamlandı"
    },
    withdrawNote: "Kendi cüzdanına"
  },
  webPush: {
    dismiss: "Kapat",
    enable: "Bildirimleri aç",
    enabling: "Açılıyor…",
    notNow: "Şimdi değil",
    promptBody:
      "Hey kapalıyken beğeni, yorum, takip ve bahşiş bildirimlerini almak ister misin?",
    promptTitle: "Bildirimler açılsın mı?"
  }
};

export default tr;
