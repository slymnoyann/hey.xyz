import type en from "./en";

const id: typeof en = {
  account: {
    accountOfAria: "Akun {name}",
    blockedByMe: "Anda telah memblokir {username}",
    blockedMe: "{username} telah memblokir Anda",
    deleted: "Akun Dihapus",
    deletedAccountName: "Akun Dihapus",
    editAccount: "Edit Akun",
    editAccountShort: "Edit Akun",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Gabung Hey untuk mengikuti @{name}",
        message: "Ikuti untuk melihat postingan barunya di feed kamu.",
        title: "Postingan"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Cari postingan akun ini",
      searchEmpty: "Tidak ada postingan yang cocok dengan",
      searchPlaceholder: "Cari postingan"
    },
    follow: "Follow",
    follower: "Follower",
    followers: "Followers",
    followersModal: {
      empty: "doesn't have any followers yet.",
      followingEmpty: "doesn't follow anyone.",
      mutualEmpty: "doesn't have any mutual followers."
    },
    followersYouKnow: {
      and: "and",
      followedBy: "Followed by",
      fourPlus: "{name0}, {name1}, {name2} and others",
      mutualTitle: "Mutual Followers",
      other: "other",
      others: "others",
      threeNames: "{name0}, {name1} and {name2}",
      threeNamesWithCount:
        "{name0}, {name1}, {name2} and {count} {othersLabel}",
      threeNamesWithMore: "{name0}, {name1}, {name2} dan {count} lainnya",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Mengikuti",
    followShort: "Ikuti",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Komunitas yang didirikan"
    },
    joined: "Joined {date}",
    menu: {
      block: "Block",
      copyLink: "Copy link",
      linkCopied: "Link copied to clipboard!",
      more: "More",
      mute: "Mute",
      report: "Report account",
      unblock: "Unblock",
      unmute: "Unmute",
      viewOnExplorer: "View on explorer"
    },
    metaDescription: "{name} ({username}) on Hey",
    otherLensAccounts: "Akun Lens lainnya",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Upgrade",
    sendGiftUltra: "Kirim hadiah Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "dan",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Tutup",
      comments: "komentar",
      detailsIntro:
        "Saldo ini terakumulasi on-chain ketika orang lain menggunakan tindakan berbayar pada konten tersebut, seperti",
      detailsOutro:
        ", sebagaimana dikonfigurasi oleh aplikasi. Angka-angka dibaca dari protokol dan bersifat informasional; mereka tidak mewakili dana di dompet terhubung Anda.",
      openEarningsAria: "Buka penjelasan pendapatan pembayaran sosial",
      openPostEarningsAria:
        "Buka penjelasan pendapatan pembayaran sosial untuk postingan ini",
      postSummaryOther:
        "Penulis postingan ini telah mengakumulasi {amount} dari biaya pembayaran sosial untuk publikasi ini di Hey.",
      postSummaryOwner:
        "Anda telah mendapatkan {amount} pada postingan ini dari biaya pembayaran sosial di Hey.",
      quotes: "postingan kutipan",
      reposts: "posting ulang (mirror)",
      summaryOther:
        "Akun ini telah mendapatkan total {amount} di Hey dari biaya pembayaran sosial yang terkait dengan publikasinya.",
      summaryOwner:
        "Anda telah mendapatkan total {amount} di Hey dari biaya pembayaran sosial yang terkait dengan publikasi Anda.",
      title: "Pendapatan pembayaran sosial",
      tooltip:
        "Total {symbol} dari biaya pembayaran sosial ({amount}). Klik untuk detail."
    },
    superFollowShort: "Ikuti Super",
    unfollow: "Berhenti mengikuti",
    unfollowShort: "Berhenti mengikuti",
    viewCover: "Lihat foto sampul"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "Kamu bisa berganti akun nanti dari menu profil.",
    chooseAccountTitle: "Dengan akun mana kamu ingin masuk?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Gabung Hey untuk menyimpan postingan ini",
      commentTitle: "Gabung Hey untuk membalas postingan ini",
      followTitle: "Gabung Hey untuk mengikuti @{name}",
      likeTitle: "Gabung Hey untuk menyukai postingan ini",
      postTitle: "Gabung Hey untuk memposting",
      quoteTitle: "Gabung Hey untuk mengutip postingan ini",
      repostTitle: "Gabung Hey untuk memposting ulang ini",
      tipTitle: "Gabung Hey untuk mengirim tip",
      willFinish: "Masuk dan kami akan menyelesaikannya untukmu."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Sudah punya akun? Masuk",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} bisa jadi milikmu",
      backToUsername: "Back to username",
      checking: "Memeriksa…",
      hopeGoodOne: "Hope you get a good one!",
      mintingDescription:
        "This will take a few seconds to a few minutes. Please be patient.",
      mintingSlow: "Taking longer than expected…",
      mintingTitle: "We are preparing your account!",
      reconnectDescription:
        "Your account is still being created. Reconnect the same wallet to continue.",
      reconnectTitle: "Reconnect wallet to finish",
      redirectFailed: "Couldn't finish signing you in. Tap Retry to try again.",
      redirecting: "We are taking you to your account…",
      requirements: "Gratis · Perlu dompet · Sekitar satu menit",
      stepDone: "Selesai",
      stepUsername: "Nama pengguna",
      stepWallet: "Dompet",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Coba salah satu ini:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} karakter, huruf kecil, angka, dan garis bawah",
      validation: {
        usernameMax: "Username should not exceed 26 characters",
        usernameMin: "Username should be at least 5 characters",
        usernamePattern:
          "Username must only contain lowercase letters, numbers, and underscores"
      },
      welcomeDescription:
        "Choose a username to get started. You can always change it later.",
      welcomeTitle: "Welcome to Hey!"
    },
    signupCard: {
      button: "Signup now",
      title: "Get your Hey account now!"
    },
    signupTitle: "Signup to Hey.",
    wallet: {
      browser: "Browser Wallet",
      cancelRequest: "Batal",
      confirmBody:
        "Setelah menyetujui, kembali ke Hey. Sisanya selesai otomatis.",
      confirmTitle: "Konfirmasi di {name}",
      metaMaskBrowser: "Buka di browser MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Buka {name}",
      sendingTitle: "Mengirim permintaan ke dompet Anda…",
      walletApp: "dompet",
      walletConnect: "WalletConnect"
    },
    walletTermsPrefix: "By connecting wallet, you agree to our"
  },
  bookmarks: {
    empty: "No bookmarks yet!",
    failedToLoad: "Failed to load bookmark feed"
  },
  comment: {
    empty: "Be the first one to comment!",
    failedToLoad: "Failed to load comment feed",
    failedToLoadMore: "Failed to load comments",
    hideMore: "Hide more comments",
    noMoreReplies: "No more replies",
    replyingTo: "Replying to",
    replyingToAria: "Replying to {username}",
    replyingToUser: "Replying to {username}",
    showMore: "Show more comments"
  },
  common: {
    accessibility: {
      breadcrumb: "Jejak tautan",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Membuka editor postingan",
      dismiss: "Tutup",
      imageCredit: "Kredit gambar",
      imagePosition: "{current} dari {total}",
      likeHint: "Likes this post",
      mute: "Mute",
      nextImage: "Next image",
      nextReel: "Next reel",
      notifications: "Notifications",
      notificationsCount: "{count} new notifications",
      previousImage: "Previous image",
      previousReel: "Previous reel",
      seek: "Playback position",
      skipToMain: "Skip to main content",
      slider: "Slider",
      superFollow: "Ikuti Super",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Clipboard tidak tersedia di browser ini",
    conjunction: {
      and: "and"
    },
    copyFailed: "Gagal menyalin",
    croppedPreview: {
      account: "Account picture crop preview",
      cover: "Cover picture crop preview"
    },
    datetime: {
      accountJoined: "MMM YYYY",
      collectEnd: "MMM D, YYYY, h:mm A",
      fullPost: "h:mm A · MMM D, YYYY",
      premiumExpiry: "MMM D, YYYY",
      session: "MMM D, YYYY - h:mm:ss A"
    },
    errors: {
      appNeedsRefresh:
        "Terjadi kesalahan di halaman ini. Segarkan untuk melanjutkan.",
      chainSerializerUnavailable: "Serializer transaksi chain tidak tersedia",
      checkConnection: "Periksa koneksimu lalu coba lagi.",
      gmNotSupportedOnNetwork: "GM tidak didukung di jaringan ini.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Masukkan alamat dompet yang valid.",
      invalidSessionSigner: "Alamat penandatangan sesi tidak valid",
      signlessSessionMissing:
        "Kunci posting senyap hilang. Selesaikan penyiapan untuk melanjutkan.",
      signlessSessionNotRegistered:
        "Kunci posting senyap belum terdaftar sebagai pengelola akun.",
      signlessSessionUnhealthy:
        "Posting senyap belum sepenuhnya disiapkan. Selesaikan penyiapan untuk melanjutkan.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Layanan sementara tidak tersedia. Silakan coba lagi sebentar lagi.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Chain tidak didukung",
      uploadToIpfsFailed: "Gagal mengunggah ke IPFS",
      walletAccountRequired: "Akun wallet diperlukan",
      walletNotConnected: "Wallet tidak terhubung"
    },
    giphyAlt: "Giphy",
    goBack: "Go back",
    lensLogoAlt: "Lens Logo",
    loader: {
      editingPost: "Editing post…",
      loadingManagedAccounts: "Loading accounts managed by you…",
      loadingSuperFollow: "Memuat Ikuti Super",
      searchingUsers: "Searching users"
    },
    meta: {
      defaultDescription:
        "Hey adalah aplikasi media sosial terdesentralisasi tempat pengguna memposting, berinteraksi, dan mendapat penghasilan lewat pembayaran sosial pada graf sosial onchain tanpa izin.",
      defaultTitle: "Hey - Media Sosial Terdesentralisasi"
    },
    network: {
      backOnline: "Kembali online. Memperbarui…",
      offline: "Kamu sedang offline. Feed akan diperbarui saat koneksi kembali."
    },
    reels: {
      backToStart: "Kembali ke awal",
      commentsTitle: "Komentar",
      hideControls: "Sembunyikan kontrol",
      loadingMore: "Memuat lainnya…",
      loadMoreComments: "Muat komentar lainnya",
      open: "Buka reels",
      playbackSpeed: "Kecepatan putar",
      resetZoom: "Atur ulang",
      showControls: "Tampilkan kontrol",
      swipeUpHint: "Geser ke atas untuk berikutnya",
      title: "Reels",
      unmute: "Bunyikan",
      videoLoadFailed: "Video tidak dapat dimuat",
      writeReply: "Tulis balasan…"
    },
    retry: "Retry",
    session: {
      ended:
        "Your Hey session expired. Sign in again. Your wallet may still appear connected; that is separate and is OK.",
      offline:
        "Connection lost. You're still signed in - we'll sync when you're back online."
    },
    videoThumbnailAlt: "thumbnail",
    view: "View",
    walletErrors: {
      feeRetryHint:
        "Biarkan tab ini terbuka. Tunggu sebentar, lalu ketuk Coba lagi.",
      noActiveConnection: "Tidak ditemukan koneksi dompet aktif.",
      socialPaymentDisconnected:
        "Langkah biaya tidak dapat diselesaikan. Silakan coba lagi."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Temukan anggota untuk diikuti.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Kode embed disalin!",
    codeHeading: "Kode embed",
    copyCode: "Salin kode",
    intro:
      "Sematkan postingan Hey publik di situs Anda dengan widget ringan. Tempel tautan postingan di bawah untuk pratinjau, atau salin kode embed dari menu Bagikan postingan mana pun.",
    linkDefaultHint:
      "Belum ada tautan, jadi yang tampil adalah postingan contoh default.",
    linkHeading: "Tautan postingan",
    linkInvalid: "Tempel tautan postingan hey.xyz yang valid.",
    linkLabel: "URL postingan Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Hanya postingan publik tanpa batasan yang dapat disematkan. Postingan yang dihapus atau hanya untuk pengikut menampilkan status tidak tersedia.",
    pageTitle: "Sematkan postingan",
    previewHeading: "Pratinjau",
    title: "Sematkan postingan"
  },
  experience: {
    authors: "Penulis dalam 7 hari",
    checkStatus: "Periksa status",
    dailyIncluded:
      "Klaim harian juga dihitung. Stempel ketujuh menambah 7 HP sekali, termasuk untuk Ultra.",
    discuss: "Jelajahi",
    eligible:
      "{rank} anggota aktif ({tiers}) dengan HP tertinggi mendapat GHO.",
    finished: "Selesai",
    hpSplit:
      "Tugas +{earned} HP · Diklaim {taskHp} HP · Tersedia {claimable} HP",
    interests: "Pilih hingga 3 minat",
    invalidSlippage:
      "Masukkan lebih dari 0 dan kurang dari 100% (maks. 2 desimal)",
    joinHint: "Masuk, tinjau aturan lalu konfirmasi untuk bergabung.",
    latest: "Aktivitas terakhir",
    skip: "Lewati",
    today: "Hari ini +{total} HP",
    tomorrowCap: "Besok hingga {max} HP dari tugas",
    unconfirmed: "Belum terkonfirmasi. Periksa status sebelum mengirim ulang."
  },
  footer: {
    developer: "Pengembang",
    embed: "Embed",
    guidelines: "Guidelines",
    hey: "Hey on Lens",
    howItWorks: "How it works",
    privacy: "Privacy",
    referral: "Referral",
    socialPayment: "Social payment",
    support: "Support",
    terms: "Terms"
  },
  group: {
    admins: {
      empty: "No admins",
      failedToLoad: "Failed to load admins",
      label: "Admin",
      labelPlural: "Admins",
      title: "Community Admins"
    },
    banned: {
      empty: "No banned accounts",
      failedToLoad: "Failed to load banned accounts",
      message: "Please contact the community owner to unban yourself.",
      title: "You are banned from this community",
      unban: "Unban account",
      unbanned: "Account unbanned"
    },
    created: "Created {date}",
    feed: {
      empty: "Community has no posts yet!",
      emptyFeed: "No posts in this community yet!",
      emptyMedia: "No media in this community yet!",
      emptyReplies: "No replies in this community yet!",
      failedToLoad: "Failed to load community feed"
    },
    join: {
      cancelRequest: "Cancel Request",
      cannotJoin: "Can't join",
      confirming: "Joining community…",
      confirmingRequest: "Sending join request…",
      failed: "Could not join this community",
      joined: "Joined",
      label: "Join",
      loading: "Loading Super join",
      loginToJoin: "Login to Join",
      requestCancelled: "Request cancelled",
      requestSent: "Request sent",
      requestToJoin: "Request to join",
      success: "Joined community",
      superJoin: "Super Join",
      superJoinDescription: "Support your favorite community on Hey.",
      tokenGated: "Token required"
    },
    leave: {
      label: "Leave",
      success: "Left community"
    },
    members: {
      adminAdded: "Admin added successfully",
      adminRemoved: "Admin removed successfully",
      ban: "Ban account",
      banned: "Account banned",
      empty: "Community doesn't have any members.",
      failedToLoad: "Failed to load members",
      kick: "Kick from community",
      kicked: "Account removed from community",
      makeAdmin: "Make admin",
      member: "Member",
      members: "Members",
      removeAdmin: "Remove admin",
      searchEmpty: "No members match your search.",
      searchPlaceholder: "Search members",
      title: "Members"
    },
    menu: {
      bannedAccounts: "Banned accounts",
      more: "More",
      settings: "Community settings"
    },
    monetize: {
      amount: "Amount",
      amountPlaceholder: "1",
      superJoinTitle: "Super Join"
    },
    owner: {
      label: "Founder"
    },
    requests: {
      approve: "Approve",
      approved: "Request approved",
      empty: "Community doesn't have any membership requests.",
      failedToLoad: "Failed to load membership requests",
      label: "Request",
      labelPlural: "Requests",
      reject: "Reject",
      rejected: "Request rejected",
      title: "Membership Requests"
    },
    rules: {
      approvalDescription: "Toggle to require approval for new members",
      approvalHeading: "Enable Membership Approval",
      approvalUpdated: "Approval rule updated"
    },
    settings: {
      changePhoto: "Ganti foto komunitas",
      description: "Description",
      descriptionPlaceholder: "Tell us something about your community!",
      groupAddress: "Community Address",
      monetize: "Monetize",
      name: "Name",
      namePlaceholder: "Milady",
      personalize: "Personalize",
      rules: "Rules",
      rulesTitle: "Rules settings",
      title: "Settings",
      updated: "Community updated",
      validation: {
        descriptionMax: "Description should not exceed 260 characters",
        nameMax: "Name should not exceed 100 characters",
        namePattern: "Name must not contain spaces or special characters"
      }
    },
    share: {
      aria: "Share community"
    }
  },
  groups: {
    create: {
      button: "Create community",
      description: "Create a new community on Hey",
      descriptionLabel: "Description",
      descriptionPlaceholder: "Please provide additional details",
      mintingDescription:
        "This will take a few seconds to a few minutes. Please be patient.",
      mintingTitle: "We are preparing your community!",
      name: "Name",
      namePlaceholder: "my-community",
      redirecting: "We are taking you to your community…",
      successDescription:
        "Welcome to your new community! Start sharing posts and growing with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your community!",
      title: "Create a community",
      validation: {
        descriptionMax: "Description should not exceed 260 characters",
        nameMax: "Name must be 1 to 50 characters",
        namePattern: "Name must not contain spaces or special characters"
      }
    },
    empty: "No communities.",
    failedToLoad: "Failed to load communities",
    feed: {
      managed: "Managed communities",
      managedShort: "Managed",
      popularShort: "Popular",
      yours: "Your communities",
      yoursShort: "Joined"
    }
  },
  guest: {
    bar: {
      dismiss: "Tutup",
      title: "Gabung Hey"
    },
    composer: {
      cta: "Gabung Hey",
      description: "Bagikan pikiranmu, sukai dan balas.",
      title: "Apa yang terjadi?"
    },
    connectPrompt:
      "Lihat siapa yang layak diikuti. Ketuk Ikuti untuk bergabung dengan Hey dan mulai membangun feed-mu.",
    followProfile: "Gabung Hey untuk mengikuti @{name}",
    join: {
      description: "Sukai, balas, dan dapatkan GHO dari postinganmu.",
      login: "Masuk",
      signup: "Buat akun",
      title: "Gabung Hey"
    },
    loggedOut: "Kamu sudah keluar.",
    replyPrompt: "Masuk untuk membalas",
    walls: {
      analytics: {
        points:
          "Lihat seberapa sering postinganmu dilihat · Temukan hari dan jam terbaikmu · Pantau interaksimu",
        title: "Gabung Hey untuk melihat analitikmu"
      },
      bookmarks: {
        points:
          "Simpan postingan untuk nanti · Tetap privat · Baca di perangkat apa pun",
        title: "Gabung Hey untuk melihat simpananmu"
      },
      groups: {
        points:
          "Kumpulkan komunitasmu · Kirim postingan ke anggota · Kelola grup",
        title: "Gabung Hey untuk melihat komunitasmu"
      },
      notifications: {
        points:
          "Lihat siapa yang menyukai dan membalas · Ikuti balik pengikut baru · Jangan lewatkan tip",
        title: "Gabung Hey untuk melihat notifikasimu"
      },
      settings: {
        points:
          "Atur siapa yang bisa membalas · Bisukan kata dan akun · Kelola dompetmu",
        title: "Gabung Hey untuk membuka pengaturanmu"
      },
      wallet: {
        points: "Lihat saldo GHO-mu · Lacak pendapatanmu · Setor dan tarik",
        title: "Gabung Hey untuk membuka dompetmu"
      }
    }
  },

  home: {
    composer: {
      attachMedia: "Attach media",
      authoredTitle: "{type} by {username}",
      cancel: "Cancel",
      characterCountAria: "{count} of {max} characters, {remaining} remaining",
      collect: {
        addRecipient: "Add recipient",
        chargeDescription: "Get paid whenever someone collects your post",
        chargeHeading: "Charge for collecting",
        collectLimit: "Collect limit",
        duplicateRecipient: "Duplicate recipient address found",
        enableDescription: "This post can be collected",
        enableHeading: "Enable Collect",
        exclusiveContentDescription: "Make collects limited edition",
        exclusiveContentHeading: "Exclusive content",
        exclusivityDescription: "Only followers can collect",
        exclusivityHeading: "Exclusivity",
        license: "License",
        licenseAllRights: "All rights reserved",
        licenseCcoHelper:
          "Anyone can use, modify and distribute the work without any restrictions or need for attribution. CC0",
        licenseCcoLabel: "CC0 - no restrictions",
        licenseCommercialHelper:
          "You allow the collector to use the content for any purpose, except creating or sharing any derivative works, such as remixes.",
        licenseCommercialLabel: "Commercial rights for the collector",
        licenseLearnMore: "Learn more.",
        licenseNoGrant:
          "You are not granting a license to the collector and retain all rights.",
        licensePersonalHelper:
          "You allow the collector to use the content for any personal, non-commercial purpose, except creating or sharing any derivative works, such as remixes.",
        licensePersonalLabel: "Personal rights for the collector",
        licenseTooltip:
          "Creator licenses dictate the use, sharing, and distribution of music, art and other intellectual property - ranging from restrictive to permissive. Once given, you can't change the license.",
        licenseWhatsThis: "What's this?",
        moduleAria: "Collect Module",
        numberOfDays: "Number of days -",
        price: "Price",
        recipientAddressPlaceholder: "{address} or wagmi",
        selectCurrency: "Select currency",
        settings: "Collect Settings",
        splitBelow: "Splits cannot be less than 100%. Total:",
        splitDescription: "Set multiple recipients for the collect fee",
        splitEvenly: "Split evenly",
        splitExceeds: "Splits cannot exceed 100%. Total:",
        splitHeading: "Split revenue",
        timeLimitDescription: "Limit collecting to specific period of time",
        timeLimitHeading: "Time limit"
      },
      comment: "Comment",
      contentWarning: {
        none: "Tanpa peringatan",
        noneDescription: "Tampilkan postingan ini seperti biasa di feed",
        nsfw: "NSFW",
        nsfwDescription: "Konten dewasa atau tidak pantas untuk pekerjaan",
        sensitive: "Sensitif",
        sensitiveDescription: "Materi yang mengganggu atau sensitif",
        spoiler: "Spoiler",
        spoilerDescription: "Mengungkapkan detail alur atau kejutan",
        title: "Peringatan konten",
        toolbar: "Peringatan konten"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Draf disimpan",
      editPost: "Edit post",
      emoji: "Emoji",
      emojiCategories: {
        activities: "Activities",
        animalsNature: "Animals and nature",
        flags: "Flags",
        foodDrink: "Food and drink",
        objects: "Objects",
        recent: "Recent",
        smileysPeople: "Smileys and people",
        symbols: "Symbols",
        travelPlaces: "Travel and places"
      },
      emojiLoadError: "Error while loading emojis",
      emojiSearch: "Search…",
      everyone: "Everyone",
      format: {
        bold: "Bold",
        italic: "Italic",
        strike: "Strike",
        toggle: "Format teks"
      },
      gif: "GIF",
      gifEmpty: "GIF tidak ditemukan",
      gifError: "Gagal memuat GIF",
      gifPopular: "Populer",
      gifPoweredBy: "Powered by",
      gifSearch: "Search for GIFs",
      gifSelect: "Select GIF",
      gifTopics: {
        clap: "Clap",
        funny: "Funny",
        happy: "Happy",
        love: "Love",
        sad: "Sad",
        wow: "Wow",
        yes: "Yes"
      },
      joinCommunityToPost: "Join this community to post",
      keepEditing: "Keep editing",
      loadFailed:
        "Couldn't load the composer. Check your connection and try again.",
      loadingEmojis: "Loading emojis…",
      media: "Media",
      mention: {
        empty: "No users found",
        following: "Following",
        loading: "Searching people…",
        recent: "Recent",
        thread: "Utas",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Mengonfirmasi…",
        countdownHoursMinutes: "{hours}j {minutes}m",
        countdownMinutes: "{minutes}m",
        deploy: "Deploy",
        deployConfirmed: "Transaksi deploy dikonfirmasi.",
        deployOnly: "Hanya deploy",
        deployOnNetwork: "Deploy di {network}",
        deployOnNetworkAria: "Deploy di {network}",
        empty: "No networks found",
        gmConfirmed: "Transaksi GM dikonfirmasi.",
        gmInCountdown: "GM dalam {countdown}",
        gmOnNetwork: "GM di {network}",
        menuLabel: "Kartu GM",
        networkLogoAlt: "Logo {network}",
        nextGmIn: "GM berikutnya dalam {countdown}",
        notSupportedOnNetwork: "GM tidak didukung di jaringan ini.",
        poweredBy: "Didukung oleh OnchainGM",
        ready: "Siap",
        sayGm: "GM",
        sayGmOnNetworkAria: "Ucapkan GM di {network}",
        search: "Search networks…",
        title: "Choose a network to GM on",
        toolbar: "OnchainGM"
      },
      placeholder: "What's new?!",
      poll: {
        addOption: "Add option",
        allowMultiple: "Allow multiple answers",
        allowMultipleDescription: "Voters can select more than one option",
        duration: "Poll length",
        duration1d: "1 day",
        duration1h: "1 hour",
        duration3d: "3 days",
        duration6h: "6 hours",
        duration7d: "7 days",
        enableDescription: "Attach an on-chain poll to this post",
        enableHeading: "Enable poll",
        moduleAria: "Poll",
        optionLabel: "Option {index}",
        optionPlaceholder: "Choice {index}",
        previewAria: "Poll preview",
        removeOption: "Remove option",
        settings: "Poll settings"
      },
      post: "Post",
      postOptions: {
        toolbar: "Opsi postingan"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Kutip sebagai gantinya",
      quoteInsteadHint: "Komentar tidak bisa mengutip postingan",
      removeAttachmentAria: "Remove attachment",
      reply: "Reply",
      replyPlaceholder: "Post your reply",
      reset: "Reset",
      rules: {
        restrictQuotesDescription: "Only people who follow you can quote",
        restrictQuotesHeading: "Restrict quotes to followers",
        restrictRepliesDescription: "Only people who follow you can reply",
        restrictRepliesHeading: "Restrict replies to followers",
        restrictRepostsDescription: "Only people who follow you can repost",
        restrictRepostsHeading: "Restrict reposts to followers",
        title: "Rules",
        toolbar: "Rules"
      },
      save: "Save",
      saveDraft: "Simpan draf",
      saveDraftFailed:
        "Draf tidak dapat disimpan. Salin teks Anda sebelum menutup.",
      saveDraftMediaMessage:
        "Teks Anda akan ada di sini saat Anda kembali. Foto, video, dan tambahan lain tidak disimpan.",
      saveDraftMessage:
        "Teks Anda akan ada di sini saat Anda kembali. Tambahan seperti polling tidak disimpan.",
      saveDraftTitle: "Simpan draf?",
      selectDestination: "Select destination",
      selectGroup: "Select community",
      special: {
        article: "Article",
        articleHint: "Long-form post with an optional title",
        articleTitle: "Article details",
        articleTitleLabel: "Title (optional)",
        articleTitlePlaceholder: "Article title",
        cancel: "Cancel",
        chainIdLabel: "Chain ID",
        clear: "Clear special post type",
        embed: "Embed",
        embedHint: "Embed an external page",
        embedTitle: "Embed URL",
        embedUrlLabel: "Embed URL",
        invalidChainId: "Enter a valid chain ID",
        invalidTxHash: "Enter a valid transaction hash (0x…)",
        invalidUrl: "Enter a valid http(s) URL",
        menuTitle: "Special post type",
        mint: "Mint",
        mintHint: "Share an NFT mint link",
        mintTitle: "Mint link",
        mintUrlLabel: "Mint URL",
        toolbar: "Special post type",
        transaction: "Transaction",
        transactionHint: "Share an on-chain transaction",
        transactionTitle: "Transaction details",
        txHashLabel: "Transaction hash",
        txTypeLabel: "Transaction type"
      },
      stockPicker: {
        empty: "Tidak ada saham yang cocok",
        error: "Gagal memuat saham",
        hint: "Pilih saham untuk menambahkan kartunya ke postingan Anda",
        search: "Cari saham…",
        title: "Tambah saham",
        toolbar: "Tambah saham"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Bilah alat komposer",
      toolbarCollect: "Collect",
      toolbarPoll: "Poll",
      unnamedGroup: "Unnamed Community",
      update: "Update",
      uploadAudio: "Upload audio",
      uploadImages: "Upload image(s)",
      uploadVideo: "Upload video",
      validation: {
        attachmentCountLimit:
          "Exceeded max limit of 1 audio, 1 video, or {maxImages} images",
        contentMax: "Content should not exceed 25000 characters!",
        emptyComment: "Comment should not be empty!",
        emptyPost: "Post should not be empty!",
        emptyQuote: "Quote should not be empty!",
        mentionsMax: "You can only mention 50 people at a time!",
        pasteAttachmentLimit:
          "Please choose either 1 video or up to {maxImages} photos.",
        pollDuplicateOptions: "Poll options must be unique",
        pollEmptyQuestion: "Add a question before posting a poll",
        pollOptionCount: "Polls need between 2 and 10 options",
        pollOptionLength: "Each poll option must be 1–25 characters",
        videoFileEmpty: "Video file is empty",
        videoThumbnail: "Add a valid video thumbnail before posting.",
        waitAttachmentsUpload:
          "Please wait for attachments to finish uploading."
      }
    },
    contentFeed: {
      audio: "Audio",
      images: "Images",
      text: "Text",
      video: "Video"
    },
    failedToLoadFeed: "Failed to load explore feed",
    failedToLoadHighlights: "Failed to load highlights",
    failedToLoadTimeline: "Failed to load timeline",
    feed: {
      addGroupFeed: "Add community feeds",
      allPosts: "For You",
      allPostsShort: "Semua postingan",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Tampilkan akun lain yang membagikan pembaruan yang sama",
      duplicateContentShared: "membagikan pembaruan yang sama",
      duplicateContentShowLess: "Tampilkan lebih sedikit",
      duplicateContentShowMore: "+{count} lainnya",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Belum ada postingan.",
      following: "Following",
      followingContextLabel: "From people you follow",
      followingShort: "Following",
      guestFollowingMessage:
        "Log in or sign up to see posts from people you follow.",
      guestFollowingTitle: "Log in to see Following",
      guestForYouMessage:
        "Log in or sign up to see a chronological feed from communities you're in.",
      guestForYouTitle: "Log in to see For You",
      highlights: "Discover",
      highlightsShort: "Jelajahi",
      highlightsTrendingLabel: "Trending",
      keyboardShortcutsHint:
        "1–3 Switch tabs\nj / k Next / previous post\nr Refresh feed",
      keyboardShortcutsTitle: "Keyboard shortcuts",
      listUpdated: "List updated",
      loadingMore: "Loading more posts…",
      loadMore: "Load more",
      loadMoreAria: "Load more posts",
      manageGroupFeedsHint:
        "Pin communities you have joined to show them as tabs in your home feed. You can add as many as you want.",
      manageGroupFeedsTitle: "Community feeds",
      newPostsAvailable: "New posts available",
      noJoinedGroups: "You have not joined any communities yet.",
      noNewPostsNow: "No new posts to show right now",
      olderDivider: "Older posts",
      pinnedAllPosts: "Semua postingan",
      pinnedAllPostsAria: "Tampilkan semua postingan Hey di bilah feed beranda",
      pinnedGroupFeedAria: "Show {name} in the home feed bar",
      pullToRefreshHint: "Pull down to refresh your feed",
      searchingMore: "Searching for more posts…",
      searchMoreRetry: "Search again",
      searchMoreRetryAria: "Search for more posts again",
      seenDivider: "You've already seen these",
      suggestedGroups: {
        dismiss: "Dismiss suggestion",
        scrollNext: "See more community suggestions",
        scrollPrev: "See previous community suggestions",
        subtitle: "Write with people who share your interests",
        title: "Gabung grup yang kamu minati dan buat feedmu sendiri",
        titleJoined: "Komunitas yang kamu ikuti"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Tambah foto",
      allDone: "Semua siap",
      allDoneBody: "Beranda kamu sudah siap. Selamat menikmati Hey!",
      continue: "Lanjut",
      dismiss: "Sembunyikan langkah awal",
      done: "Selesai",
      firstPost: "Bagikan postingan pertamamu",
      follow: "Ikuti 3 orang",
      goToFeed: "Ke beranda saya",
      joinGroup: "Bergabung dengan komunitas",
      profile: "Tambahkan foto profil dan bio",
      subtitle: "Beberapa langkah agar beranda terasa milikmu.",
      title: "Mulai di Hey"
    },
    guestFeed: {
      message: "Sukai, balas, dan mulai menghasilkan.",
      title: "Gabung Hey"
    },
    hero: {
      subtitle:
        "Hey adalah platform media sosial terdesentralisasi dan tanpa izin.",
      subtitleSecond: "Mulai dapatkan penghasilan dari konten Anda segera.",
      title: "Selamat datang di Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Memuat postingan baru",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ postingan baru",
    newPostsPlural: "{count} postingan baru",
    newPostsShowAria: "Tampilkan {label}",
    newPostsSingular: "1 postingan baru",
    noPostsFound: "Tidak ada postingan ditemukan!",
    noPostsYet: "Belum ada postingan!",
    pullToRefresh: {
      pull: "Tarik untuk segarkan",
      refreshing: "Menyegarkan…"
    },
    socialPaymentFeeCheckUnavailable:
      "Pemeriksaan biaya pembayaran sosial sementara tidak tersedia. Silakan coba lagi sebentar.",
    socialPaymentFeeFilterUnavailable:
      "Kami tidak dapat memverifikasi biaya pembayaran sosial on-chain. Postingan dan komentar tetap disembunyikan hingga koneksi chain tersedia.",
    suggested: {
      empty: "Tidak ada saran"
    }
  },
  installApp: {
    action: "Pasang aplikasi",
    gotIt: "Mengerti",
    stepAdd: "Pilih “Tambah ke Layar Utama”, lalu buka Hey dari sana",
    stepMenu: "Buka menu browser",
    stepShare: "Ketuk ikon Bagikan di browser",
    stepsSubtitle: "Dua ketukan, dan Hey ada di samping aplikasi lainmu.",
    stepsTitle: "Tambah ke Layar Utama",
    subtitle: "Lebih cepat dan lancar, langsung dari layar utama.",
    title: "Pasang Hey di ponselmu"
  },
  language: {
    chinese: "Tionghoa",
    description: "Pilih bahasa yang ingin Anda gunakan di Hey.",
    english: "Inggris",
    french: "Prancis",
    german: "Jerman",
    indonesian: "Bahasa Indonesia",
    japanese: "Jepang",
    malay: "Melayu",
    russian: "Rusia",
    spanish: "Spanyol",
    tamil: "Tamil",
    title: "Bahasa",
    translation: {
      autoTranslate: "Terjemahkan post secara otomatis",
      autoTranslateHint:
        "Terjemahkan postingan berbahasa lain secara otomatis di feed kamu.",
      neverTranslateFrom: "Jangan pernah terjemahkan dari",
      neverTranslateFromHint:
        "Selalu biarkan postingan dalam bahasa yang dipilih tanpa diterjemahkan.",
      off: "Nonaktif",
      skipKnownLanguages: "Lewati bahasa browser saya",
      skipKnownLanguagesHint:
        "Lewati terjemahan otomatis untuk bahasa yang sudah dikenal browser.",
      title: "Terjemahan post"
    },
    turkish: "Turki",
    ukrainian: "Ukraina",
    vietnamese: "Vietnam"
  },
  lifi: {
    allChains: "Semua jaringan",
    approving:
      "Izinkan rute ini memakai {symbol} milikmu. Belum ada yang terkirim.",
    arrivedNotice: "Transfermu sudah sampai",
    back: "Kembali",
    balance: "Saldo {amount}",
    balanceFailed: "Saldo tidak tersedia",
    basePageDescription:
      "Base: bridge dan tukar menukar ETH ke USDC di Base, dengan kutipan langsung Hey sebelum konfirmasi.",
    bestOf: "terbaik dari {count}",
    carriers: "Siapa yang ditanya?",
    carriersHint:
      "Yang dimatikan tidak ditanya harganya. Makin banyak yang ditanya, makin baik harganya.",
    checkAmount: "Periksa jumlah",
    checkRecipient: "Periksa penerima",
    checkWallet: "Langsung berangkat begitu kamu konfirmasi.",
    completedNote: "Uangmu sudah di sana.",
    connectWallet: "Hubungkan dompet",
    cost: "Biaya",
    costCarrier: "Biaya pengantar",
    costMixed: "Pengantar dan harga",
    costNetwork: "Biaya jaringan",
    costPrice: "Selisih harga",
    custom: "Kustom",
    declined: "Tidak disetujui di dompet. Tidak ada yang terkirim.",
    duration: "Tiba dalam",
    dustHidden: "{count} saldo kecil disembunyikan",
    elsewhere: "Di jaringan lain",
    emptySearch: "Tidak ada token yang cocok dengan pencarian itu.",
    enterAmount: "Masukkan jumlah",
    exchangeFrom: "Kirim apa?",
    exchangeTab: "Jembatan & tukar",
    exchangeTo: "Mau terima apa?",
    factFeeBody:
      "Kamu hanya membayar jaringan dan pihak yang membawa dananya. Jumlahnya terlihat sebelum kamu mengirim.",
    factFeeTitle: "Hey tidak memungut biaya",
    factFriendBody:
      "Di Lens cukup nama Hey-nya. Di jaringan lain, tempel alamat dompetnya.",
    factFriendTitle: "Bisa juga untuk teman",
    factPriceBody:
      "LI.FI, Relay, Across, dan Gas.zip ditanya bersamaan. Yang menyisakan paling banyak untukmu muncul pertama.",
    factPriceTitle: "Harga terbaik tanpa mencari",
    factWalletBody:
      "Hey tidak bisa mengakses dompetmu. Tidak ada yang keluar sebelum kamu konfirmasi di sana.",
    factWalletTitle: "Hanya kamu yang bisa memindahkannya",
    failedNote: "Transaksi tidak berhasil. Cek saldomu sebelum mencoba lagi.",
    feeFree: "Tidak ada",
    from: "Kamu kirim",
    gasEach: "Tiap jaringan",
    gasEmpty: "kosong",
    gasForEach: "masing-masing {amount}",
    gasIntro:
      "Kirim bekal untuk membayar biaya jaringan ke beberapa jaringan sekaligus.",
    gasOut: "sedang habis",
    gasReserveRequired:
      "Sisakan sedikit {symbol} untuk biaya jaringan. Kamu bisa mengirim hingga {amount}.",
    gasTab: "Gas",
    gasWhere: "Ke jaringan mana?",
    heyFee: "Biaya Hey",
    hideBalances: "Sembunyikan saldo",
    hideDust: "Sembunyikan saldo kecil",
    highImpact: "Uangku berkurang {amount} ({percent}). Aku setuju.",
    history: "Transfermu",
    historyClear: "Hapus riwayat",
    historyEmpty: "Belum ada transfer",
    historyEmptyHint:
      "Yang pertama akan muncul di sini. Kamu bisa memantaunya meski halaman ditutup.",
    historyNote: "Hanya disimpan di perangkat ini.",
    howItWorks: "Cara kerjanya",
    indexPageDescription:
      "Bridge dan tukar di Hey memindahkan ETH Base ke token gas jaringan lain, termasuk GHO di Lens, setelah rute langsung.",
    indexPageTitle: "Bridge dan tukar token di Hey",
    insufficientCta: "{symbol} tidak cukup",
    inYourWallet: "Di dompet Anda",
    lensBridgeLink: "Buka jembatan Lens",
    max: "Maks",
    minimum: "Paling sedikit",
    modeLabel: "Mode jembatan",
    mostTraded: "Paling banyak ditransaksikan",
    networkCount: "{count} jaringan",
    networkHeading: "Jembatan ke {name}",
    networkNotFound: "Tidak ada jaringan dengan nama itu.",
    networkNotFoundDescription:
      "Jaringan bridge ini tidak ada di Hey. Buka indeks bridge dan pilih jaringan EVM yang didukung.",
    networkNotFoundTitle: "Jaringan bridge tidak ditemukan | Hey",
    networkPageDescription:
      "{name}: bridge dan tukar mengirim ETH Base ke {symbol}, token gas {name}, lewat rute langsung Hey.",
    networkPageTitle: "{name}: bridge dan tukar di Hey",
    networks: "Jaringan",
    networksFailed: "Jaringan gagal dimuat. Periksa koneksimu lalu coba lagi.",
    newTransfer: "Transfer baru",
    noGas:
      "Kamu tidak punya {symbol} di {network} untuk biaya jaringan. Kalau dompetmu tidak menanggungnya, ini tidak akan berhasil.",
    noRouteHint: "Belum ada rute untuk ini. Coba jumlah atau token lain.",
    noRouteMuted:
      "Tidak ada yang aktif bisa membawanya. Nyalakan juga yang lain di pengaturan.",
    nothingSent:
      "Sepertinya tidak ada yang keluar dari dompetmu. Cek dulu sebelum mencoba lagi.",
    notListed: "Tidak ada di sini? Ketik nama atau alamatnya.",
    otherRecipient:
      "Ini dikirim ke dompet lain: {address}. Periksa dulu, tidak bisa dibatalkan.",
    ownerRequired:
      "Hubungkan dompet pemilik akun Lens ini untuk memakai bridge.",
    ownerRequiredTitle: "Beralih ke dompet pemilik akun",
    pageTitle: "Bridge",
    paste: "Tempel",
    personReceived: "{name} sudah menerima uangnya.",
    personReceives:
      "Ini dikirim ke {address}. Setelah terkirim, tidak bisa ditarik kembali.",
    pin: "Sematkan jaringan",
    priceMoved: "Harga berubah. Sebelumnya {amount}.",
    pricesFailed: "Harga gagal dimuat. Periksa koneksimu lalu coba lagi.",
    quoteAria: "Harga langsung, diperbarui sendiri",
    quoting: "Mencari harga terbaik…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Kamu terima",
    recentlyUsed: "Terakhir dipakai",
    recipient: "Penerima",
    recipientAddress: "Alamat dompet",
    recipientAddressPlaceholder: "Alamat dompet, diawali 0x",
    recipientFollowed: "Yang kamu ikuti",
    recipientForget: "Hapus {name} dari daftar",
    recipientHint: "Untuk teman, cari nama Hey-nya atau tempel alamat dompet.",
    recipientHintAddress:
      "Untuk mengirim ke teman, tempel alamat dompetnya. Nama Hey hanya berlaku di Lens.",
    recipientInvalid: "Masukkan alamat yang valid.",
    recipientIsBurn:
      "Alamat ini tidak ada pemiliknya. Uang yang dikirim ke sana hilang.",
    recipientIsContract:
      "{address} adalah kontrak di {network}. Jangan kirim kalau tidak yakin uangnya bisa diambil lagi.",
    recipientIsToken: "Ini alamat token, bukan dompet.",
    recipientLensOnly:
      "{address} hanya bisa menerima di Lens. Untuk {network}, masukkan alamat dompet.",
    recipientOnConnect: "Diketahui setelah dompet terhubung",
    recipientOwnAccount: "Akun Hey-mu · {name}",
    recipientOwnAccountHint: "Untuk dibelanjakan di Hey",
    recipientPlaceholder: "Nama Hey atau alamat 0x",
    recipientRecent: "Terakhir dikirim ke",
    recipientTitle: "Siapa penerimanya?",
    recipientUnused:
      "{address} belum pernah dipakai di {network}. Pastikan alamatnya benar, ini tidak bisa dibatalkan.",
    recipientUse: "Kirim ke alamat ini di {network}",
    refreshPrice: "Perbarui harga",
    refunded: "Uangmu kembali",
    refundNote: "Tidak bisa dikirim, jadi kembali ke dompet asalnya.",
    repeat: "Ulangi",
    requestCopied: "Tautan disalin. Yang membukanya akan mengirim kepadamu.",
    requestLink: "Tautan bayar ke saya",
    resetSettings: "Kembalikan bawaan",
    review: "Tinjau",
    reviewOnce: "Dompetmu akan meminta konfirmasi.",
    reviewTwice:
      "Dompetmu mungkin bertanya dua kali: izinkan {symbol}, lalu konfirmasi.",
    route: "Rute",
    routeBest: "Seimbang",
    routeBestHint:
      "Yang menyisakan paling banyak didahulukan, tanpa menunggu lama demi beberapa sen.",
    routeCheap: "Harga terbaik",
    routeCheapHint: "Rute yang menyisakan paling banyak muncul pertama.",
    routeFast: "Tercepat",
    routeFastHint: "Rute tercepat muncul pertama. Bisa sedikit lebih mahal.",
    routeLimit: "Rute ini membawa paling banyak sekitar {amount} sekali jalan.",
    routeTitle: "Mana yang lebih penting?",
    search: "Cari",
    searchEverywhere: "Cari di semua jaringan",
    searchNetworkPlaceholder: "Cari jaringan",
    searchTokenPlaceholder: "Cari berdasarkan nama atau alamat",
    selectChain: "Pilih jaringan",
    sendToSelf: "Dompetmu",
    settings: "Pengaturan",
    shareTitle: "Bagikan transfermu",
    showAllNetworks: "Semua {count} jaringan",
    showFewerNetworks: "Tampilkan lebih sedikit",
    slippage: "Perubahan harga yang diizinkan",
    slippageAuto: "Otomatis",
    slippageHigh: "Ini tinggi. Kamu bisa menerima jauh lebih sedikit.",
    slippageHint:
      "Jika harga bergerak lebih dari {percent} merugikanmu, transaksi dibatalkan.",
    slippageLow: "Ini terlalu ketat. Transaksi bisa gagal.",
    staleNote:
      "Tidak ada kabar lebih dari sehari. Tautan transaksi menunjukkan statusnya.",
    stalledHint: "Dompetmu masih menunggu. Buka dan cari permintaannya.",
    startBridge: "Kirim {amount} {symbol}",
    startSwap: "Tukar sekarang",
    stateFailed: "Gagal",
    stateRefunded: "Dikembalikan",
    stateStale: "Tanpa kabar",
    statusCompleted: "Sudah sampai",
    statusFailed: "Tidak berhasil",
    statusPending: "Dalam perjalanan",
    statusPendingHint:
      "Kamu boleh meninggalkan halaman ini. Transfer tetap berjalan.",
    stepSign: "Konfirmasi di dompetmu",
    supportedNetworks: "Ke mana?",
    swapCompleted: "Penukaran selesai",
    swapDirection: "Balik arah",
    switchAccount: "Ganti akun",
    switching: "Alihkan dulu dompetmu ke {network}.",
    tagCheapest: "Termurah",
    tokenBack: "Pilih yang lain",
    tokenDoubt: "Belum terverifikasi",
    tokenFlagged:
      "Pemeriksaan keamanan menilai {symbol} berisiko. Kamu mungkin tidak bisa menjualnya lagi dan kehilangan uangmu.",
    tokenFlaggedTitle: "Token berisiko",
    tokenUnverified:
      "Nama {symbol} bisa dipakai siapa saja, dan token ini belum diverifikasi. Pastikan alamatnya milik token yang kamu cari.",
    tokenUnverifiedTitle: "Token belum terverifikasi",
    tokenUse: "Tetap pakai",
    topUp: "Tambah {amount} {symbol}",
    topUpHint: "Tak ada {symbol} di sana untuk biaya.",
    topUpMissing: "Tidak bisa di rute ini.",
    topUpRow: "Ikut dikirim",
    transaction: "Transaksi",
    tryAgain: "Coba lagi",
    unknownToken: "Alamat ini tidak ada di daftar token.",
    unpin: "Lepas sematan",
    useAmount: "Lanjut dengan {amount}",
    viewTransfer: "Lihat",
    walletMissing:
      "Alamat ini adalah dompet pintar yang belum ada di {network}. Uang yang dikirim ke sana mungkin tidak bisa diakses.",
    walletMissingConsent: "Saya tahu. Tetap kirim.",
    writeCoins: "Tulis jumlah dalam token",
    writeDollars: "Tulis jumlah dalam dolar",
    yourPick: "pilihanmu"
  },
  messages: {
    accept: "Terima",
    attach: "Lampirkan foto atau file",
    attachmentAfterAccept: "Terima untuk melihat",
    attachmentEmpty: "File ini kosong. Pilih file lain.",
    attachmentOpen: "Buka lampiran",
    attachmentPreparing: "Menyiapkan…",
    attachmentTapToReceive: "Ketuk untuk mengunduh",
    attachmentTooLarge: "Ukuran file maksimal 25 MB.",
    block: "Blokir",
    blockedByMe:
      "Kamu memblokir {name}. Buka blokir di profilnya untuk melihat dan mengirim pesan.",
    blockedMe: "Kamu tidak dapat mengirim pesan ke {name}.",
    cannotSend: "Kamu tidak dapat mengirim pesan di percakapan ini saat ini.",
    conversations: "Percakapan",
    delivered: "Terkirim",
    deliveryConnecting: "Menghubungkan ke kotak masuk {name}…",
    deliveryWaiting: "Akan terkirim saat {name} membuka Hey.",
    discard: "Hapus",
    emptyBody:
      "Mulai percakapan dengan siapa pun di Lens. Pesanmu tetap bersama akunmu.",
    emptyTitle: "Belum ada pesan",
    failed: "Tidak terkirim",
    firstMessageHint:
      "Ini awal percakapan kalian. Pesan pertamamu sampai ke {name} sebagai permintaan pesan.",
    guestPoints:
      "Kirim pesan ke siapa pun di Lens · Terima permintaan pesan · Kotak masuk mengikuti akunmu",
    guestTitle: "Gabung Hey untuk melihat pesanmu",
    ignore: "Abaikan",
    loadEarlier: "Muat pesan sebelumnya",
    loadFailed: "Gagal memuat pesan",
    loading: "Memuat pesan",
    message: "Pesan",
    newChat: "Pesan baru",
    newChatPlaceholder: "Cari orang di Lens",
    newMessagesBelow: "Pesan baru",
    noConversations: "Belum ada percakapan.",
    noPreview: "Belum ada pesan",
    noRequests: "Tidak ada permintaan pesan.",
    notSentRetry: "Tidak terkirim · Ketuk untuk mencoba lagi",
    placeholderTo: "Kirim pesan ke {name}",
    queued: "Dalam antrean",
    removeAttachment: "Hapus lampiran",
    request: "Permintaan",
    requestBody: "{name} ingin mengirim pesan kepadamu. Terima untuk membalas.",
    requests: "Permintaan",
    requestsHint:
      "Orang yang pertama kali mengirim pesan muncul di sini. Terima untuk membalas, atau abaikan untuk menghapus permintaan.",
    requestTitle: "Permintaan pesan",
    send: "Kirim",
    sending: "Mengirim",
    sent: "Dikirim",
    signInAgain: "Masuk lagi untuk membuka pesanmu.",
    title: "Pesan",
    tooLong: "Pesan maksimal 4.000 karakter.",
    unread: "Belum dibaca",
    unreadCount: "{count} belum dibaca",
    viewProfile: "Lihat profil"
  },
  navbar: {
    accountMenu: "Menu akun",
    bookmarks: "Markah",
    bridge: "Jembatan",
    closeMenu: "Tutup menu",
    connect: "Connect",
    createPost: "Buat postingan",
    darkMode: "Mode gelap",
    groups: "Komunitas",
    home: "Beranda",
    leaderboard: "Peringkat",
    lightMode: "Mode terang",
    login: "Masuk",
    logout: "Keluar",
    menu: "Menu",
    notifications: "Notifikasi",
    premium: "Premium",
    profile: "Profil",
    search: "Cari",
    settings: "Pengaturan",
    stock: "Saham",
    support: "Dukungan",
    switchAccount: "Ganti akun",
    switchAccountConnectWallet: "Hubungkan dompet Anda untuk mengganti akun",
    switchAccountFailedToLoad: "Gagal memuat akun",
    switchAccountLoading: "Memuat akun",
    switchAccountNoWalletTitle: "Tidak ada dompet terhubung",
    wallet: "Dompet",
    yourAccount: "Akun Anda",
    yourProfile: "Profil Anda"
  },
  notifications: {
    andName: "dan {name}",
    andOthers: "dan {count} lainnya",
    approvedJoinRequest: "menyetujui permintaan Anda untuk bergabung",
    collectedYour: "mengoleksi postingan Anda",
    collectedYourMany: "mengoleksi postingan Anda",
    commentedOnComment: "mengomentari komentar Anda",
    commentedOnPost: "mengomentari postingan Anda",
    emptyActions: "Belum ada aksi",
    emptyComments: "Belum ada komentar",
    emptyDislikes: "Belum ada dislike",
    emptyInbox: "Belum ada notifikasi",
    emptyInboxHint:
      "Suka, balasan, pengikut baru, dan tip akan muncul di sini.",
    emptyLikes: "Belum ada suka",
    emptyMentions: "Belum ada sebutan",
    emptyTips: "Belum ada tip",
    failedToLoad: "Gagal memuat notifikasi",
    feed: {
      actions: "Aksi",
      all: "Semua",
      allShort: "Semua",
      comments: "Komentar",
      commentsShort: "Komentar",
      dislikes: "Dislike",
      dislikesShort: "Tidak suka",
      likes: "Suka",
      likesShort: "Suka",
      mentions: "Sebutan",
      mentionsShort: "Sebutan",
      tips: "Tip",
      tipsShort: "Tip"
    },
    followed: "mengikuti Anda",
    followedMany: "mengikuti Anda",
    followersModal: {
      empty: "Tidak ada pengikut untuk ditampilkan",
      title: "Pengikut baru"
    },
    likedComment: "menyukai komentar Anda",
    likedCommentMany: "menyukai komentar Anda",
    likedYour: "menyukai postingan Anda",
    likedYourMany: "menyukai postingan Anda",
    markAllRead: "Tandai semua sudah dibaca",
    markRead: "Dibaca",
    mentionedInComment: "menyebut Anda di komentar",
    mentionedInPost: "menyebut Anda di postingan",
    openNotification: "Buka notifikasi",
    postDeleted: "Postingan ini telah dihapus.",
    quotedPost: "mengutip postingan Anda",
    rejectedJoinRequest: "menolak permintaan Anda untuk bergabung",
    repostedYour: "merepost postingan Anda",
    repostedYourMany: "merepost postingan Anda",
    selectToPreview: "Pilih notifikasi untuk pratinjau",
    tippedYou: "memberi tip kepada Anda",
    tippedYour: "memberi tip pada postingan Anda",
    tippedYourWithAmount: "mengirim tip {amount} {symbol} pada postingan Anda",
    tippedYouWithAmount: "mengirim tip {amount} {symbol} kepada Anda",
    today: "Hari ini",
    tokenReceived: "Anda menerima {amount} {symbol}",
    votedInYourPoll: "memilih di jajak pendapat Anda",
    votedInYourPollMany: "memilih di jajak pendapat Anda",
    yesterday: "Kemarin",
    you: "Anda"
  },
  post: {
    actions: {
      comment: "Komentar",
      commentsCount: "{count} Komentar",
      dislike: "Tidak suka",
      like: "Suka",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Repost",
      repostOrQuote: "Repost atau Kutip",
      repostsAndQuotesCount: "{count} Repost dan Kutipan",
      undislike: "Batalkan tidak suka",
      unlike: "Batal suka",
      views: "Tayangan Hey"
    },
    collect: {
      available: "{count} tersedia",
      collected: "Dikoleksi",
      collectNow: "Koleksi sekarang",
      collectors: "{count} kolektor",
      collectorsTitle: "Kolektor",
      count: "{count} Koleksi",
      ended: "Koleksi ini telah berakhir",
      feeRecipients: "Penerima biaya",
      loginToCollect: "Masuk untuk Koleksi",
      percentCollected: "{percent}% Dikoleksi",
      platformFeeAmount: "~{fee} {currency} (2,5%)",
      revenue: "Pendapatan:",
      saleEndedOn: "Penjualan berakhir pada:",
      saleEnds: "Penjualan berakhir:",
      soldOut: "Koleksi ini sudah habis terjual",
      success: "Berhasil dikoleksi",
      title: "Koleksi",
      token: "Token:",
      unavailable: "Aksi koleksi tidak tersedia"
    },
    contentWarning: {
      hidden: "Postingan ini ditandai sebagai {label}",
      hide: "Sembunyikan",
      nsfw: "NSFW",
      sensitive: "Sensitif",
      show: "Tampilkan",
      spoiler: "Spoiler"
    },
    edited: " · Diedit",
    editedLabel: "Diedit",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Buka di Hey",
      unavailable: "Postingan ini tidak dapat disematkan."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "diposting di {name}",
      reposted: "merepost postingan"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Pendaftaran aksi postingan gagal dan publikasi tidak dapat dihapus secara otomatis.",
      configureFailed: "Konfigurasi aksi postingan gagal",
      configureModuleFailed:
        "Publikasi tidak dapat mendaftarkan modul biaya jaringan. Publikasi dihapus; coba lagi.",
      executeDeleteFailed:
        "Pembayaran biaya gagal dan publikasi tidak dapat dihapus secara otomatis. Hapus dari profil Anda atau coba lagi saat Anda memiliki GHO.",
      feeNotPaid:
        "Publikasi tidak disimpan: biaya jaringan GHO tidak dibayar. Tambahkan GHO native di Lens ke dompet Anda dan coba lagi.",
      feeStillPending:
        "Biaya jaringan masih tertunda. Postingan Anda tetap tersimpan; tambahkan GHO dan coba lagi.",
      feeUnpayable:
        "Biaya jaringan ini tidak dapat dibayar lagi: postingan akar thread telah dihapus on-chain. Tidak ada yang perlu dibayar.",
      gasBalanceRequired:
        "Aksi ini memerlukan GHO untuk gas jaringan di dompet terhubung Anda. Sponsorship tidak tersedia dan akun Lens Anda tidak bisa membayar gas secara langsung.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Biaya jaringan sedang dibayar dari akun Lens Anda. Biarkan tab ini terbuka.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Biaya jaringan publikasi ini sudah dibayar.",
      resumeFailed:
        "Biaya jaringan yang tertunda tidak dapat diselesaikan. Coba lagi.",
      resumeInProgress: "Melanjutkan biaya jaringan yang tertunda…",
      resumeSuccess: "Biaya jaringan yang tertunda selesai.",
      retryFeeStep: "Coba lagi langkah biaya",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Publikasi dihapus karena biaya jaringan tidak diselesaikan tepat waktu.",
      socialPaymentFailed: "Pembayaran sosial gagal",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Lihat biaya tertunda"
    },
    hiddenByAuthor: "{type} disembunyikan oleh penulis",
    hiddenComments: {
      hide: "Sembunyikan komentar tersembunyi",
      show: "Tampilkan komentar tersembunyi",
      toggleAria: "Alihkan komentar tersembunyi"
    },
    linkPreview: {
      sharedLink: "Tautan dibagikan"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Markah",
      bookmarkSuccess: "Postingan ditandai!",
      copyCommentText: "Salin teks komentar",
      copyEmbedCode: "Salin kode embed",
      copyLink: "Salin tautan",
      copyLinkAria: "Salin tautan ke postingan",
      copyPostText: "Salin teks postingan",
      delete: "Hapus",
      edit: "Edit",
      embedCodeCopied: "Kode embed disalin ke papan klip!",
      hideComment: "Sembunyikan komentar",
      hideCommentSuccess: "Komentar disembunyikan",
      linkCopied: "Disalin ke clipboard!",
      more: "Lainnya",
      notInterested: "Tidak tertarik",
      notInterestedSuccess: "Ditandai tidak tertarik",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Hapus markah",
      report: "Laporkan postingan",
      share: "Bagikan",
      shareAria: "Bagikan postingan",
      shareViaEmail: "Bagikan via email",
      shareViaTelegram: "Bagikan di Telegram",
      shareViaWhatsapp: "Bagikan di WhatsApp",
      shareViaX: "Bagikan di X",
      showTranslation: "Tampilkan terjemahan",
      textCopied: "Konten disalin ke clipboard!",
      translate: "Terjemahkan",
      translateFailed: "Postingan tidak dapat diterjemahkan",
      translateSuccess: "Terjemahan siap",
      translateUnchanged: "Postingan ini sudah dalam bahasa Anda",
      unbookmarkSuccess: "Markah postingan dihapus!",
      undoNotInterested: "Batalkan tidak tertarik",
      undoNotInterestedSuccess: "Batalkan tidak tertarik",
      unhideComment: "Tampilkan komentar",
      unhideCommentSuccess: "Komentar ditampilkan",
      unpin: "Unpin from profile",
      unpinSuccess: "Post unpinned"
    },
    mintPreview: {
      label: "Mint"
    },
    mutedWord: {
      hiddenWithWord: 'Hidden because it contains "{word}"',
      hide: "Hide",
      show: "Show anyway"
    },
    openPost: "Buka postingan",
    page: {
      cannotCommentMessage:
        "Anda tidak memiliki izin untuk berkomentar pada postingan ini.",
      cannotCommentTitle: "Anda tidak dapat berkomentar pada postingan ini",
      documentTitle: "{type} oleh {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Gulir ke atas",
      title: "Postingan"
    },
    pin: {
      cancel: "Cancel",
      confirmPin:
        "This will appear at the top of your profile and replace any previously pinned post.",
      confirmUnpin:
        "It will still be visible on your feed, but it will no longer be featured at the top of your profile.",
      enable: "Enable",
      enableDescription:
        "You must first enable this Account Action before you're able to pin posts to your profile.",
      enableNote: "Pins are visible across all Lens apps.",
      pin: "Pin",
      unpin: "Unpin"
    },
    poll: {
      alreadyVoted: "You already voted in this poll",
      closed: "Poll ended",
      endedOn: "Ended {time}",
      endsIn: "Ends {time}",
      expired: "This poll has ended",
      failedToLoad: "Couldn't load poll",
      insufficientGas:
        "Voting is free, but the gas sponsor didn't respond. Try again in a moment.",
      loginToVote: "Log in to vote",
      multipleHint: "Select one or more options",
      title: "Poll",
      totalVotes: "{count} votes",
      vote: "Vote",
      voted: "Voted",
      voteFailed: "Vote failed",
      votersAria: "View who voted",
      votersEmpty: "No votes yet",
      votersFailed: "Couldn't load voters",
      votersTitle: "Voters",
      voting: "Voting…"
    },
    postRulePrepay: {
      feePreview:
        "Protocol fee required before publishing: {amount} from your Lens account.",
      loading: "Paying interaction fee from your Lens account…",
      prepaidReady:
        "Interaction fee already paid. You can publish within 10 minutes.",
      publishing: "Payment confirmed. Publishing…",
      stillActive:
        "You already prepaid for this interaction. Publish within 10 minutes or wait for the slot to expire.",
      submitting: "Paying fee and publishing…"
    },
    publicationType: {
      comment: "Komentar",
      post: "Postingan",
      quote: "Kutipan",
      repost: "Repost"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} berhasil dibuat!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Pengindeksan Lens tertinggal sekitar {minutes} menit. Postinganmu sudah on-chain dan akan muncul setelah pengindeksan menyusul.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Mengirim…",
      postNotIndexedYet: "Postingan belum diindeks",
      processingFailed: "Pemrosesan {type} gagal",
      publishedMayTakeAMoment:
        "Your post is live. It may take a moment to show up in the feed.",
      publishedMayTakeAMomentComment:
        "Your comment is live. It may take a moment to show up.",
      publishedMayTakeAMomentQuote:
        "Your quote is live. It may take a moment to show up in the feed.",
      publishedSuccess: "Your post has been shared!",
      publishedSuccessComment: "Your comment has been shared!",
      publishedSuccessPendingFee:
        "Your post is live - network fee is still due.",
      publishedSuccessPendingFeeComment:
        "Your comment is live - network fee is still due.",
      publishedSuccessPendingFeeQuote:
        "Your quote is live - network fee is still due.",
      publishedSuccessQuote: "Your quote has been shared!",
      stagePublishing: "Sharing post…",
      stagePublishingComment: "Sharing comment…",
      stagePublishingQuote: "Sharing quote…",
      stageSubmitting: "Sending…",
      stillIndexing: "It may take a moment to show up in the feed.",
      tipped: "Memberi tip {amount} {symbol}",
      view: "Lihat"
    },
    quote: {
      comment: "Kutip komentar",
      post: "Kutip postingan",
      removeAria: "Hapus Kutipan"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Jadilah yang pertama mengutip!",
      failedToLoad: "Gagal memuat kutipan",
      title: "Kutipan"
    },
    relevantPeople: {
      failedToLoad: "Gagal memuat orang relevan",
      showMore: "Tampilkan lebih banyak",
      title: "Orang relevan"
    },
    repost: {
      again: "Repost lagi",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Repost",
      processingFailed: "Pemrosesan repost gagal",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing: "Repost masih diproses. Silakan segarkan sebentar lagi.",
      success: "Postingan telah di-repost!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Batalkan repost",
      undoSuccess: "Repost dibatalkan"
    },
    showLess: "Tampilkan lebih sedikit",
    showMore: "Tampilkan lebih banyak",
    stats: {
      bookmark: "Markah",
      bookmarksTitle: "Markah",
      collect: "Koleksi",
      collectorsTitle: "Kolektor",
      collectsTitle: "Koleksi",
      comment: "Komentar",
      commentsTitle: "Komentar",
      dislike: "Tidak suka",
      dislikesTitle: "Tidak suka",
      earnings: "Penghasilan",
      like: "Suka",
      likesTitle: "Suka",
      quote: "Kutipan",
      quotesTitle: "Kutipan",
      repost: "Repost",
      repostsTitle: "Repost",
      tip: "Tip",
      tippersTitle: "Pemberi tip",
      tipsTitle: "Tip",
      view: "Tayangan",
      viewsTitle: "Tayangan"
    },
    thread: {
      openRootAria: "Buka postingan utama di bagian atas thread",
      rootPost: "Postingan utama"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Konten ini dalam bahasa Anda",
      button: "Terjemahkan",
      buttonAria: "Terjemahkan postingan ke bahasa Anda",
      failed: "Terjemahan gagal",
      failedOffline: "Offline — gagal menerjemahkan",
      failedRateLimited: "Terjemahan sibuk — mencoba lagi sebentar lagi",
      failedTimeout: "Waktu terjemahan habis",
      loading: "Menerjemahkan…",
      retry: "Terjemahkan lagi",
      showOriginal: "Tampilkan asli",
      showOriginalAria: "Tampilkan teks postingan asli",
      showTranslated: "Tampilkan terjemahan",
      showTranslatedAria: "Tampilkan teks postingan yang diterjemahkan",
      toggleOriginal: "Asli",
      toggleTranslation: "Terjemahan",
      translatedFrom: "Diterjemahkan dari {language}",
      translationReady: "Terjemahan siap",
      unknownSourceLanguage: "bahasa lain"
    },
    viewInfo: {
      body: "Berapa kali postingan ini dilihat.",
      dismiss: "Mengerti",
      learnMore: "Pelajari cara kerjanya",
      ownStats: "Lihat statistik tayangan Anda",
      title: "Tayangan Hey"
    },
    viewStats: {
      earningsHint: "Pembayaran sosial yang kamu dapat dari postingan ini",
      engagements: "Interaksi",
      engagementsHint:
        "Semua aksi Hey pada postingan ini: suka, tidak suka, balasan, repost, kutipan, markah, tip, dan koleksi.",
      openAnalytics: "Buka analitik Anda",
      rate: "Tingkat interaksi",
      rateHint: "Interaksi dibagi tayangan.",
      title: "Statistik postingan",
      views: "Tayangan Hey",
      viewsHint: "Berapa kali postingan ini dilihat."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Begini tampilan nama Anda",
    checkout: {
      amountDue: "Jumlah yang harus dibayar hari ini",
      annualPrice: "Harga paket tahunan",
      cancel: "Batal",
      confirmPay: "Konfirmasi dan bayar",
      lensAccountBalance: "Saldo akun Lens: {balance} {symbol}",
      newExpiryDate: "Tanggal kedaluwarsa baru",
      quoteFailed: "Tidak dapat memuat harga checkout. Coba lagi.",
      renewExtensionNote:
        "Perpanjangan menambahkan satu tahun dari kedaluwarsa saat ini. Langganan Anda akan diperpanjang hingga {date}.",
      titleRenew: "Perpanjang {tier}",
      titleSubscribe: "Berlangganan {tier}",
      titleUpgrade: "Tingkatkan ke {tier}",
      upgradeCreditNote:
        "Kredit prorata dari paket saat ini diterapkan pada biaya hari ini."
    },
    compare: {
      allPosts: "Lebih terlihat di Semua postingan",
      badge: "Lencana di samping namamu",
      dailyHp: "HP per tugas",
      discussions: "Lebih atas di Diskusi",
      feature: "Fitur",
      included: "Termasuk",
      notIncluded: "Tidak termasuk",
      referral: "Dapatkan Hey Point dengan mengundang",
      rewards: "Hadiah pengguna dan peringkat",
      title: "Bandingkan paket",
      whoToFollow: "Prioritas di Siapa yang diikuti",
      whoToFollowTop: "Teratas",
      youMightLike: "Prioritas di Mungkin kamu suka"
    },
    connectOwner: "Hubungkan dompet yang memiliki akun Lens ini",
    footerNote:
      "Langganan ditagih dalam {symbol} asli dari dompet akun Lens Anda. Setiap paket berlaku satu tahun dan diperpanjang dari kedaluwarsa saat ini saat Anda berlangganan lagi.",
    gift: {
      balance: "Saldo {amount} {symbol}",
      cannotGiftSelf: "Anda tidak bisa memberi Premium kepada diri sendiri",
      description:
        "Hadiahkan setahun lencana, visibilitas, dan hadiah ke anggota Hey lain.",
      loadingRecipient: "Memeriksa langganan penerima…",
      notEnough: "{symbol} tidak cukup · Setor",
      recipient: "Penerima",
      recipientPlaceholder: "Cari berdasarkan @nama pengguna",
      recipientRequired: "Pilih penerima untuk hadiah Premium",
      submit: "Kirim hadiah",
      success:
        "Hadiah Premium-mu sudah dalam perjalanan. Lencananya langsung muncul di profil mereka.",
      tier: "Paket",
      tierRenew: "Perpanjang",
      tierSubscribe: "Langganan baru",
      tierUpgrade: "Tingkatkan",
      title: "Hadiahkan Premium"
    },
    guestCta: "Daftar dan dapatkan {tier}",
    hero: {
      subtitle:
        "Tampil menonjol dengan lencana berwarna, biar postinganmu lebih sering dilihat, dan ikut Hey Points serta hadiah pengguna.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Lebih terlihat di Semua postingan",
      badge: "Lencana {tier}",
      doubleHp: "2 HP per tugas, hingga 10 HP sehari",
      followPriority: "Prioritas di saran",
      includesBasic: "Semua fitur Basic",
      includesPro: "Semua fitur Pro",
      rewards: "Hadiah pengguna dan peringkat"
    },
    insufficientBalance: "Saldo GHO di akun Lens tidak mencukupi",
    insufficientLensAccountBalance:
      "GHO tidak cukup di akun Lens Anda. Isi saldo untuk melanjutkan.",
    lensAccountBalanceDetails:
      "Saldo akun Lens: {balance} {symbol}. Diperlukan: {required} {symbol}.",
    lowerTierUnavailable: "Nonaktif",
    lowerTierUnavailableHint:
      "Turun ke paket yang lebih rendah tidak tersedia selama langganan aktif.",
    mostPopular: "Paling populer",
    noActiveSubscription:
      "Langganan Premium Anda tidak lagi aktif. Berlangganan lagi alih-alih meningkatkan paket.",
    notLoggedIn: {
      message:
        "Masuk untuk melihat paket, mengelola langganan, dan memberi hadiah Premium.",
      pageTitle: "Premium",
      title: "Masuk untuk mengakses Premium"
    },
    pageTitle: "Premium",
    perYear: "per tahun",
    plans: {
      title: "Tampil menonjol selama setahun"
    },
    renew: "Perpanjang",
    renewSuccess: "Premium berhasil diperpanjang",
    status: {
      activeUntil: "Aktif hingga {date}",
      loading: "Memuat langganan…",
      none: "Tidak ada langganan Premium aktif",
      title: "Langganan Anda"
    },
    subscribe: "Berlangganan",
    subscribeSuccess: "Langganan Premium diaktifkan",
    tierDescription:
      "Lencana {tier} di samping namamu: di profil, postingan, dan mention",
    tierDescriptionAllPostsVisibility:
      "Postinganmu lebih terlihat di Semua postingan",
    tierDescriptionDiscussionsExtraVisibility:
      "Suaramu lebih di atas di Diskusi",
    tierDescriptionDoubleHp: "2 HP per tugas, hingga 10 HP sehari",
    tierDescriptionEnterprise:
      "Paket tertinggi untuk bisnis dan pengguna individu",
    tierDescriptionIncludesBasicBenefits:
      "Semua yang ada di Basic, plus lencana Pro",
    tierDescriptionIncludesProBenefits:
      "Semua yang ada di Pro, plus lencana Ultra",
    tierDescriptionReferralLink: "Undang teman dan dapatkan Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Jadi salah satu akun pertama di Mungkin menarik bagi Anda",
    tierDescriptionUserRewardsEligibility:
      "Ikut hadiah pengguna dan masuk papan peringkat",
    tierDescriptionWhoToFollowPriority:
      "Muncul lebih dulu di Siapa yang Diikuti",
    tierDescriptionWhoToFollowTopPriority:
      "Direkomendasikan paling atas di Siapa yang Diikuti",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Isi saldo akun Lens",
    upgrade: "Tingkatkan ke {tier}",
    upgradeButton: "Tingkatkan",
    upgradeDueToday: "dibayar hari ini",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium berhasil ditingkatkan"
  },
  search: {
    accounts: "Akun",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Hapus semua",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Coba cari orang atau kata kunci",
    failedLoadAccounts: "Gagal memuat akun",
    failedLoadGroups: "Gagal memuat grup",
    failedLoadPosts: "Gagal memuat postingan",
    fieldPlaceholder: "Orang, postingan, komunitas",
    groups: "Komunitas",
    guestPosts: {
      message: "Log in with a Lens account to search posts on Hey.",
      title: "Log in to search posts"
    },
    lookElsewhere: "Mungkin ada di tab lain.",
    noAccounts: "Tidak ada akun untuk “{query}”",
    noGroups: "Tidak ada komunitas untuk “{query}”",
    noPosts: "Tidak ada postingan untuk “{query}”",
    posts: "Postingan",
    recentTitle: "Pencarian terakhir",
    removeRecent: "Hapus {name} dari pencarian terakhir",
    searchingUsers: "Mencari pengguna",
    shortcutCommunity: "Komunitas",
    shortcutStock: "Saham",
    shortcuts: "Pintasan",
    shortcutTopic: "Topik",
    slowPostsSearch:
      "Mencari postingan untuk kata umum bisa memakan waktu sebentar…",
    stockDocumentDescription:
      "Baca postingan Hey tentang {symbol} ({name}), saham token di Base. Perdagangkan dan ikuti postingannya di Hey.",
    stockDocumentTitle: "{symbol} postingan saham token di Hey",
    topicDocumentDescription:
      "Baca postingan dan percakapan terbaru tentang #{tag} di Hey, lalu ikut bergabung.",
    topicDocumentTitle: "Postingan dan diskusi #{tag} di Hey",
    validation: {
      queryMax: "Kueri tidak boleh lebih dari 100 karakter",
      queryMin: "Masukkan sesuatu untuk dicari",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Analitik",
    appearance: "Appearance",
    appearanceAutomatic: "Otomatis",
    appearanceDark: "Gelap",
    appearanceLight: "Terang",
    blocked: {
      empty: "Anda tidak memblokir akun apa pun!",
      failedToLoad: "Gagal memuat akun yang diblokir",
      pageTitle: "Akun yang diblokir",
      title: "Akun yang diblokir",
      unblock: "Buka blokir"
    },
    blockedAccounts: "Akun yang diblokir",
    common: {
      cancel: "Batal",
      copied: "Disalin ke clipboard",
      link: "Tautkan",
      manage: "Kelola",
      remove: "Hapus",
      revoke: "Cabut",
      save: "Simpan",
      unlink: "Lepas tautan",
      unmanage: "Berhenti kelola",
      update: "Perbarui"
    },
    developer: "Pengembang",
    developerPage: {
      accessToken: "Token akses sementara Anda",
      builderToken: "Token builder sementara Anda",
      clickToCopy: "Salin",
      generateBuilderToken: "Buat token builder",
      pageTitle: "Pengaturan pengembang",
      refreshToken: "Token refresh sementara Anda",
      securityWarning:
        "Jaga kerahasiaan token ini. Siapa pun yang memilikinya dapat bertindak atas akunmu.",
      title: "Token akses sementara Anda"
    },
    language: "Bahasa",
    manager: "Manajer",
    managerPage: {
      accountNowManaged: "Akun ditampilkan di pengalih akun",
      accountNowUnmanaged: "Akun disembunyikan dari pengalih akun",
      activeSignlessKeyRotationDue:
        "Kunci sesi posting tanpa tanda tangan Anda sudah lebih dari 30 hari. Hapus di sini, lalu perbarui saat aplikasi meminta.",
      addingManager: "Menambahkan manajer…",
      addManager: "Tambah manajer",
      addManagerModal: "Tambah Manajer Akun",
      addressPlaceholder: "{address} atau wagmi",
      canSpendFunds: "Dapat menggunakan dana",
      docsLink: "Cara kerja manajer akun",
      emptyManaged: "Anda tidak mengelola akun apa pun!",
      emptyManagers: "Tidak ada manajer akun yang ditambahkan!",
      emptyUnmanaged: "Anda belum menyembunyikan akun apa pun",
      failedLoadManaged: "Gagal memuat akun yang dikelola",
      failedLoadManagers: "Gagal memuat manajer akun",
      failedLoadUnmanaged: "Gagal memuat akun tersembunyi",
      hideAccount: "Sembunyikan",
      lensManagerBadge: "Manajer Lens",
      managedIntro: "Akun Lens yang dikelola oleh pemilik yang sama.",
      managerAccessRotationDue:
        "Manajer ini belum digunakan selama 7 hari. Hapus jika sudah tidak diperlukan lagi.",
      managerAdded: "Manajer berhasil ditambahkan",
      managerRemoved: "Manajer berhasil dihapus",
      managersIntro:
        "Manajer digunakan untuk tindakan seperti memposting dan berkomentar atas nama Anda. Mohon jangan berikan izin pengeluaran.",
      managersRemoved: "{count} manajer dihapus",
      pageTitle: "Pengaturan manajer",
      removeSelected: "Hapus yang dipilih ({count})",
      selectAllManagers: "Pilih semua",
      showAccount: "Tampilkan",
      staleSignlessKeyRotationDue:
        "Kunci sesi posting tanpa tanda tangan ini sudah lebih dari 30 hari dan mungkin tidak lagi digunakan. Hapus untuk mengurangi risiko.",
      tabManaged: "Akun",
      tabManagers: "Manajer",
      tabUnmanaged: "Disembunyikan",
      title: "Pengaturan manajer",
      unmanagedIntro:
        "Akun di bawah pengawasan Anda tetapi tidak di bawah pengelolaan Anda.",
      wrongWalletDescription:
        "Anda perlu beralih ke dompet yang benar untuk mengelola akun ini. Silakan beralih ke dompet yang benar untuk mengelola akun ini.",
      wrongWalletTitle: "Beralih ke dompet yang benar"
    },
    monetize: "Ikuti Super",
    monetizePage: {
      amount: "Jumlah",
      enterValidAmount: "Masukkan jumlah yang valid",
      pageTitle: "Pengaturan monetisasi",
      payableIn: "Dibayar dalam {symbol}",
      superFollow: "Ikuti Super",
      superFollowDescription:
        "Kenakan biaya {symbol} satu kali bagi pengikut baru untuk mengikutimu.",
      superFollowRemoved: "Ikuti Super dihapus",
      superFollowUpdated: "Super Follow diperbarui"
    },
    mutedWords: {
      add: "Tambah",
      addDescription:
        "Posts can be muted based on their text, their tags, or both. Avoid common words that appear in many posts, or you may see fewer posts.",
      addTitle: "Add muted words and tags",
      duration: "Duration",
      duration7Days: "7 days",
      duration24Hours: "24 hours",
      duration30Days: "30 days",
      durationForever: "Forever",
      empty: "You haven't muted any words or tags yet",
      excludeFollowing: "Exclude people you follow",
      excludeFollowingHint: "Excludes people you follow",
      expired: "Expired",
      expiresIn: "Expires {time}",
      failedToLoad: "Failed to load muted words",
      failedToRemove: "Could not remove muted word",
      failedToSave: "Could not save muted word",
      inTags: "in tags",
      inTextAndTags: "in text and tags",
      invalidValue: "Please enter a valid word, tag, or phrase to mute",
      limitReached: "You can mute up to 100 words",
      pageTitle: "Muted words and tags",
      placeholder: "Word or tag",
      remove: "Remove",
      removeConfirm:
        'This will delete "{word}" from your muted words. You can always add it back later.',
      removeTitle: "Remove muted word",
      renew: "Renew",
      renewDescription: "Choose how long to mute this word again.",
      target: "Mute in",
      targetContent: "Text and tags",
      targetTag: "Tags only",
      title: "Muted words and tags"
    },
    notifications: "Notifications",
    notificationsPage: {
      enableFailed: "Could not enable browser notifications. Try again.",
      loanAlertsDescription:
        "Dapatkan kabar saat batas aman pinjaman USDC-mu menyusut.",
      loanAlertsFailed: "Setelan ini tidak bisa disimpan. Coba lagi.",
      loanAlertsTitle: "Peringatan pinjaman",
      notConfigured: "Push notifications are not configured for this build.",
      pageTitle: "Notification settings",
      permissionDenied:
        "Notifications are blocked in your browser. Enable them in site settings, then try again.",
      pushDescription:
        "Get likes, comments, follows, and tips even when Hey is closed.",
      pushTitle: "Browser push notifications",
      title: "Notifications",
      unsupported: "This browser does not support push notifications."
    },
    personalize: "Personalisasi",
    personalizePage: {
      accountAddress: "Alamat Akun",
      accountUpdated: "Akun diperbarui",
      apply: "Terapkan",
      avatar: "Avatar",
      bio: "Bio",
      bioPlaceholder: "Ceritakan tentang diri Anda!",
      cancel: "Batal",
      changeAvatar: "Ganti foto profil",
      changeCover: "Ganti sampul",
      cover: "Sampul",
      coverOptimalSize: "Ukuran optimal foto sampul adalah",
      cropAvatar: "Crop foto",
      cropCover: "Crop foto sampul",
      cropHint: "Seret untuk mengatur posisi",
      dropToUpload: "Lepas untuk mengunggah",
      imageHint:
        "PNG, JPG, GIF, atau WEBP · maks. 20 MB · seret gambar ke foto atau sampul",
      imageTooLarge: "Ukuran gambar maksimal 20 MB",
      imageUnsupported: "Pilih gambar PNG, JPG, GIF, atau WEBP",
      imageUploadFailed: "Gambar gagal diunggah. Coba lagi.",
      imageUploading: "Mengunggah gambar…",
      location: "Lokasi",
      locationPlaceholder: "Miami",
      name: "Nama",
      namePlaceholder: "Gavin",
      pageTitle: "Pengaturan personalisasi",
      removeCover: "Hapus sampul",
      title: "Personalisasi",
      unsavedChanges: "Ada perubahan yang belum disimpan",
      upload: "Unggah",
      validation: {
        bioMax: "Bio tidak boleh lebih dari 260 karakter",
        invalidWebsite: "Situs web tidak valid",
        locationMax: "Lokasi tidak boleh lebih dari 100 karakter",
        nameMax: "Nama tidak boleh lebih dari 100 karakter",
        nameSymbols: "Nama akun tidak boleh mengandung simbol terlarang",
        xMax: "Handle X tidak boleh lebih dari 100 karakter"
      },
      website: "Situs web",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "Zoom"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Sesi",
    sessionsPage: {
      currentDevice: "Perangkat ini",
      empty: "Anda tidak masuk di perangkat lain!",
      expiresAt: "Kedaluwarsa pada -",
      failedToLoad: "Gagal memuat sesi",
      lastAccessed: "Terakhir diakses -",
      origin: "Asal -",
      pageTitle: "Pengaturan sesi",
      registered: "Terdaftar -",
      revokeConfirmDescription:
        "Perangkat ini akan keluar dan harus masuk kembali.",
      revokeConfirmTitle: "Cabut sesi?",
      revokeCurrentConfirmDescription:
        "Ini sesi aktifmu saat ini. Mencabutnya akan langsung mengeluarkanmu.",
      revoked: "Sesi dicabut",
      title: "Sesi"
    },
    signlessPage: {
      bannerDescription:
        "Enable silent posting with a one-time wallet confirmation. After that, posts and reposts can be signed in the background without MetaMask popups.",
      bannerTitle: "Post without wallet popups",
      dismissAction: "Not now",
      enableAction: "Enable silent posting",
      enabled: "Silent posting enabled",
      enabling: "Enabling silent posting…",
      gateAutoContinue: "You will continue automatically after confirmation.",
      gateDescription:
        "Hey requires silent posting for your account. Confirm once with your wallet to continue, or sign out.",
      gateOwnerRequired:
        "This account needs silent posting enabled by the account owner. Sign out and log in as the owner to continue.",
      gateRepairAction: "Repair silent posting",
      gateRepairBadge: "Setup incomplete",
      gateRepairDescription:
        "Your session key is not registered on-chain. Confirm once with your wallet to register it as an account manager, or sign out.",
      gateRepairing: "Repairing silent posting…",
      gateRepairStepRegister:
        "Confirm once in your wallet to register the session key as account manager.",
      gateRepairStepTitle: "What happens next",
      gateRepairSuccessTitle: "Silent posting repaired",
      gateRepairTitle: "Repair silent posting",
      gateRotationAction: "Rotate session key",
      gateRotationDescription:
        "Your silent posting session key has expired. Confirm twice in your wallet to remove the old key and register a new one.",
      gateRotationExpiredHint:
        "Silent posting is paused until you rotate the session key.",
      gateRotationTitle: "Rotate session key",
      gateSessionKeyLabel: "Session key to register",
      gateSetupBadge: "Required setup",
      gateSetupSuccessTitle: "Silent posting enabled",
      gateSignAction: "Confirm in wallet",
      gateSignStepConfirming: "Confirming on-chain…",
      gateSignStepConfirmingDescription:
        "Your wallet approved the request. Waiting for the transaction to confirm on-chain.",
      gateSignStepConfirmingTitle: "Confirming transaction",
      gateSignStepContinuing: "Continuing…",
      gateSignStepDescription:
        "Approve once in your wallet to finish silent posting setup.",
      gateSignStepDone: "Confirmed",
      gateSignStepFinishing: "Finishing setup…",
      gateSignStepFinishingDescription:
        "Almost done. Syncing your silent posting session.",
      gateSignStepFinishingTitle: "Finishing setup",
      gateSignStepIndexing: "Indexing…",
      gateSignStepIndexingDescription:
        "Transaction confirmed. Waiting for Lens to finish indexing.",
      gateSignStepIndexingTitle: "Indexing transaction",
      gateSignStepPreparing: "Preparing…",
      gateSignStepPreparingDescription:
        "Setting up your silent posting session key.",
      gateSignStepPreparingTitle: "Preparing setup",
      gateSignStepTitle: "Confirm in your wallet",
      gateSignStepWaiting: "Waiting for wallet…",
      gateSignStepWaitingDescription:
        "Complete the confirmation in your wallet to continue.",
      gateSignStepWaitingTitle: "Waiting for confirmation",
      gateTitle: "Set up silent posting",
      gateWalletReconnectAction: "Retry wallet connection",
      gateWalletReconnectDescription:
        "Your wallet is not connected. Reconnect it to confirm silent posting setup.",
      managerSetupFailed:
        "Could not register the session key as account manager. Silent posting was not enabled.",
      repaired: "Silent posting repaired",
      rotating: "Rotating session key…",
      rotationGraceWarning:
        "Your session key expires in {days} days. Rotate it soon to avoid interruption.",
      rotationSuccess: "Session key rotated successfully",
      signOutAction: "Sign out"
    },
    title: "Pengaturan",
    username: "Nama pengguna",
    usernamePage: {
      link: "Tautkan",
      linkConfirm:
        "Apakah Anda yakin ingin menautkan nama pengguna ini ke akun Anda?",
      linkDescription:
        "Tautkan nama pengguna ke akun Anda untuk menampilkannya secara publik, sehingga orang lain dapat dengan mudah mengenali dan terhubung dengan Anda berdasarkan identitas online unik Anda.",
      linkedTo: "Ditautkan ke",
      linkHeading: "Tautkan nama pengguna",
      linkSuccess: "Ditautkan",
      noUsernames: "Tidak ada nama pengguna yang ditemukan untuk ditautkan!",
      pageTitle: "Pengaturan nama pengguna",
      title: "Nama pengguna",
      unlinkDefaultHeading: "Lepas tautan nama pengguna default",
      unlinkDescription:
        "Melepas tautan nama pengguna default akan menghapusnya dari akun Anda, sehingga orang lain tidak dapat dengan mudah mengenali dan terhubung dengan Anda berdasarkan identitas online unik Anda.",
      unlinkSuccess: "Tautan dilepas"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Akun tidak ditemukan"
    },
    alert: {
      block: {
        description: "Apakah Anda yakin ingin memblokir {username}?",
        success: "Berhasil diblokir",
        title: "Blokir Akun"
      },
      deletePost: {
        confirm: "Hapus",
        description:
          "Tindakan ini tidak dapat dibatalkan dan postingan akan dihapus dari akun Anda, timeline akun yang mengikuti Anda, dan hasil pencarian Hey.",
        failed: "Gagal menghapus postingan",
        success: "Postingan dihapus",
        title: "Hapus Postingan?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Apakah Anda yakin ingin membisukan {username}?",
        success: "Berhasil dibisukan",
        title: "Bisukan Akun",
        unmuteDescription: "Apakah Anda yakin ingin membunyikan {username}?",
        unmuteSuccess: "Berhasil dibunyikan"
      },
      unblock: {
        success: "Berhasil dibuka blokirnya"
      },
      unfollow: {
        description:
          "Kiriman mereka tidak akan lagi muncul di feed Following Anda.",
        title: "Berhenti mengikuti @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Lainnya",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Tambah artis",
      addCover: "Tambah sampul",
      addTitle: "Tambah judul",
      pause: "Jeda audio",
      play: "Putar audio",
      validation: {
        invalidArtist: "Nama artis tidak valid",
        invalidCover: "Gambar sampul tidak valid",
        invalidTitle: "Judul audio tidak valid"
      }
    },
    avatarAlt: "Avatar",
    chooseFile: "Pilih File",
    error: {
      copied: "Disalin",
      copyDetails: "Salin detail error",
      description:
        "Terjadi kesalahan di pihak kami. Silakan coba segarkan halaman.",
      pageTitle: "500",
      refresh: "Segarkan",
      reportHint: "Laporkan error ini ke tim Hey.",
      supportEmail: "support@hey.xyz",
      title: "Sepertinya terjadi kesalahan!"
    },
    feed: {
      scrollRestoreFailed: "Tidak dapat memulihkan posisi scroll"
    },
    followers: {
      failedToLoad: "Gagal memuat pengikut",
      failedToLoadFollowing: "Gagal memuat yang diikuti",
      failedToLoadMutual: "Gagal memuat pengikut bersama"
    },
    modal: {
      actions: {
        empty: "Tidak ada aksi.",
        failedToLoad: "Gagal memuat aksi"
      },
      deposit: "Setor",
      dislikes: {
        empty: "Tidak ada tidak suka.",
        failedToLoad: "Gagal memuat tidak suka"
      },
      likes: {
        empty: "Tidak ada suka.",
        failedToLoad: "Gagal memuat suka"
      },
      pinPost: "Pin to profile",
      reportAccount: "Laporkan akun",
      reportPost: "Laporkan Postingan",
      reposts: {
        empty: "Tidak ada repost.",
        failedToLoad: "Gagal memuat repost"
      },
      superFollow: "Ikuti Super"
    },
    notFound: {
      accountMessage:
        "Tidak ada akun dengan @{handle}. Periksa nama pengguna dan coba lagi.",
      accountSearch: "Cari akun",
      accountTitle: "Kami tidak menemukan akun ini",
      goHome: "Ke beranda",
      message: "Halaman ini tidak dapat ditemukan.",
      pageTitle: "404",
      redirecting: "Menuju beranda dalam {seconds} detik",
      title: "Ups, Tersesat‽"
    },
    notLoggedIn: {
      message: "Masuk untuk melanjutkan",
      pageTitle: "Belum masuk",
      title: "Anda belum masuk"
    },
    post: {
      attachmentsPrepareFailed: "Terjadi kesalahan saat menyiapkan lampiran!",
      attachmentsUploadPartialFailed: "Beberapa lampiran gagal diunggah",
      audioSizeLimit: "Ukuran audio harus kurang dari {maxMb} MB",
      editedSuccess: "Postingan berhasil diedit!",
      editingFailed: "Pengeditan postingan gagal",
      fileFormatNotAllowed: "Format file tidak diizinkan.",
      imageSizeLimit: "Ukuran gambar harus kurang dari {maxMb} MB",
      stillProcessing:
        "Postingan masih diproses. Silakan segarkan sebentar lagi.",
      uploadFailed: "Terjadi kesalahan saat mengunggah!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Ukuran video harus kurang dari {maxMb} MB"
    },
    report: {
      description: "Deskripsi",
      descriptionPlaceholder: "Berikan detail tambahan",
      failed: "Gagal melaporkan",
      reason: {
        account: {
          impersonation: "Peniruan identitas",
          other: "Lainnya",
          repetitiveSpam: "Spam berulang"
        },
        post: {
          animalAbuse: "Penyiksaan hewan",
          directThreat: "Ancaman langsung",
          fakeEngagement: "Interaksi palsu",
          harassment: "Pelecehan",
          hateSpeech: "Ujaran kebencian",
          impersonation: "Peniruan identitas",
          manipulationAlgo: "Manipulasi algoritme",
          misleading: "Konten menyesatkan",
          misuseHashtags: "Penyalahgunaan hashtag",
          nudity: "Ketelanjangan",
          offensive: "Konten ofensif",
          repetitive: "Konten berulang",
          scam: "Penipuan",
          selfHarm: "Menyakiti diri sendiri",
          somethingElse: "Lainnya",
          unauthorizedSale: "Penjualan tanpa izin",
          unrelated: "Konten tidak relevan",
          violence: "Kekerasan"
        }
      },
      selectType: "Pilih jenis",
      submit: "Laporkan",
      successAccount: "Akun dilaporkan",
      successPost: "Postingan dilaporkan",
      type: "Jenis",
      validation: {
        commentMax: "Komentar tambahan tidak boleh lebih dari 260 karakter"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Tidak ada pengguna yang cocok",
      searching: "Searching…"
    },
    signupTitle: "Daftar",
    tip: {
      balance: "Saldo:",
      enterValidAmount: "Masukkan jumlah tip yang valid",
      loginToTip: "Masuk untuk Tip",
      submit: "Beri tip",
      submitAmount: "Tip {amount}",
      submitLabeled: "Beri tip {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Jumlah",
      bridgeBaseToLensGho: "Bridge ke jaringan Lens",
      continueAction: "Lanjutkan",
      deposit: "Deposit {amount} {symbol}",
      depositSuccessful: "Deposit berhasil",
      enterValidAmount: "Masukkan jumlah yang valid",
      insufficientWalletBalance:
        "Saldo token tidak cukup di dompet terhubung Anda di Lens.",
      sufficientLensBalance:
        "Akun Lens Anda memiliki cukup {symbol} ({balance}). Anda dapat melanjutkan.",
      topUpAccount: "Isi ulang akun Anda",
      transferFailed: "Transfer gagal"
    },
    ui: {
      search: "Cari"
    },
    video: {
      live: "SIARAN LANGSUNG",
      pause: "Jeda video",
      play: "Putar video",
      streamOffline: "Stream offline",
      streamPrivate: "Stream privat"
    },
    wallet: {
      connectOrSwitch: "Hubungkan atau beralih ke dompet yang benar!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Claim ini menambahkan bonus +7 HP",
        cardAria: "Buka kartu HP harian",
        claimableBonusHint: "Claim ini menambahkan bonus +7 HP",
        claimableHint: "{remaining} claim lagi menuju bonus +7 HP",
        claimableHintOne: "Claim terakhir sebelum bonus +7 HP",
        claimableTitle: "+{hp} HP menunggu Anda",
        claimButton: "Klaim +{hp} HP",
        claimedTitle: "+{hp} HP didapat!",
        claimReady: "Siap diklaim",
        completedSubtitle: "Kartu baru dimulai besok",
        completedTitle: "+{hp} HP! Kartu selesai",
        composeButton: "Buat postingan",
        excludedSubtitle: "Akun ini dikecualikan dari hadiah HP.",
        excludedTitle: "HP harian tidak tersedia",
        nextClaimIn: "Claim berikutnya dalam {hours} j {minutes} mnt",
        nextClaimInClock: "Claim berikutnya dalam {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Claim berikutnya dalam {minutes}:{seconds}",
        nextHint: "{remaining} claim lagi menuju bonus +7 HP",
        notEligibleSubtitle:
          "Posting, komentar, repost, kutip, dan trading saham: masing-masing +{hp} HP, hingga {max} HP per hari",
        notEligibleTitle: "Selesaikan satu tugas hari ini",
        progress: "{progress}/7",
        stampBonus: "Bonus claim 7",
        stampEmpty: "Claim {step} kosong",
        stampFilled: "Claim {step} selesai",
        stampNext: "Claim {step} berikutnya",
        summary: "{progress}/7 claim, +{hp} HP didapat di kartu ini",
        todayTitle: "HP hari ini sudah diklaim",
        tomorrowBonus: "Besok +{hp} HP bonus",
        tomorrowReward: "Besok +{hp} HP",
        topUpHint: "Tugas baru selesai. Tambahkan ke klaim hari ini",
        topUpSubtitle: "Ditambahkan ke klaim hari ini",
        unavailableSubtitle:
          "Kami akan mencoba lagi otomatis. Coba lagi sebentar lagi.",
        unavailableTitle: "HP harian tidak tersedia saat ini"
      },
      claimedTitle: "+{hp} HP harian diklaim",
      claiming: "Mengklaim...",
      cta: "Klaim +{hp} HP",
      description:
        "Tugasmu menghasilkan +{hp} HP hari ini. Klaim sebelum 00:00 UTC.",
      error: "Gagal mengklaim HP",
      excludedDescription:
        "Akun ini dikecualikan dari hadiah HP, jadi HP harian tidak tersedia.",
      ineligibleDescription:
        "Setiap tugas memberi +{hp} HP: posting, komentar, repost, kutip, dan trading saham. Hingga {max} HP per hari.",
      maxedTitle: "Semua tugas selesai: +{hp} HP hari ini",
      moreTasksHint: "Selesaikan tugas yang tersisa untuk +{hp} HP lagi",
      resetAt: "Reset pukul {time}",
      success: "+{hp} HP ditambahkan ke akunmu",
      tasks: {
        aria: "Tugas HP hari ini",
        claimed: "Diklaim",
        comment: "Komentar",
        heading: "Tugas hari ini",
        post: "Posting",
        quote: "Kutip",
        ready: "Siap diklaim",
        repost: "Posting ulang",
        reward: "+{hp} HP",
        stockTrade: "Trading saham",
        todo: "Belum selesai"
      },
      title: "Hey Points harian",
      todayTotal: "Hari ini {hp}/{max} HP",
      topUpDescription:
        "Tugas baru menghasilkan +{hp} HP lagi. Tambahkan ke klaim hari ini.",
      ultraNudge: "Pilih Ultra: 2 HP per tugas, hingga 10 HP per hari",
      unavailableDescription:
        "HP harianmu belum bisa diperiksa sekarang. Akan dicoba lagi secara otomatis."
    },
    julyLeaderboard: {
      cta: "Lihat papan peringkat",
      description:
        "20 kreator aktif Basic, Pro, dan Ultra dengan bagian penulis terbanyak menerima hadiah GHO bulanan. Lihat papan peringkat.",
      prize: "Hadiah GHO bulanan",
      title: "Penghargaan kreator"
    },
    platformStats: {
      posts: "Postingan dilihat",
      title: "Hey sepanjang waktu",
      views: "Tayangan"
    },
    popularCommunities: {
      memberPlural: "{count} anggota",
      memberSingular: "{count} anggota",
      showMore: "Lihat semua",
      title: "Komunitas populer"
    },
    postAuthor: {
      title: "Penulis"
    },
    premium: {
      description:
        "Dikenali lewat lencanamu, dan postinganmu lebih sering dilihat.",
      featureBadge:
        "Lencana verifikasi berwarna di profil, postingan, dan mention",
      featureSupport: "Dukung Hey dan tampil menonjol di setiap percakapan",
      learnMore: "Lihat paket",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Upgrade ke Ultra",
        description: "Posisi teratas, 2× HP harian, dan lencana Ultra.",
        featureBadge:
          "Lencana Ultra berwarna di profil, postingan, dan mention",
        featureEnterprise: "Ideal untuk tim dan bisnis",
        title: "Upgrade ke Ultra"
      },
      upgradeLabel: "Upgrade",
      upgradePro: {
        cta: "Upgrade ke Pro",
        description: "Muncul lebih dulu di Siapa yang Diikuti.",
        featureBadge: "Lencana Pro berwarna di profil, postingan, dan mention",
        title: "Upgrade ke Pro"
      }
    },
    searchPlaceholder: "Cari…",
    socialPayment: {
      description:
        "Dengan Hey Social Payment, komentar, repost, dan kutipan pada postingan Anda dibebankan dalam GHO; bagian dari setiap biaya dikreditkan kepada Anda.",
      eyebrow: "Bagi hasil",
      featureComments: "Bagian pendapatan dari komentar, repost, dan kutipan",
      featureOnChain:
        "Biaya diberlakukan on-chain sesuai aturan Hey Social Payment",
      featureReposts: "Hasilkan dari repost dan kutipan postingan Anda",
      learnMore: "Pembayaran Sosial",
      title: "Dapatkan dari konten Anda"
    },
    stockMovers: {
      seeAll: "Semua saham",
      title: "Pergerakan terbesar hari ini"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Tidak ada saran saat ini.",
      loadRecommendationsFailed: "Gagal memuat rekomendasi",
      loadSuggestionsFailed: "Gagal memuat saran",
      showMore: "Lihat semua",
      suggestedForYou: "Disarankan untuk Anda",
      title: "Siapa yang Diikuti"
    }
  },
  stock: {
    actions: {
      announced: "Diumumkan",
      applied: "Diterapkan",
      dividend: "Dividen tunai",
      effectiveDate: "Berlaku {date}",
      exDate: "Ex-date {date}",
      holderGainDividend:
        "Dividen terakhir diinvestasikan ulang dan menambah {amount} saham ke posisimu.",
      holderGainSplit: "Pemecahan saham menambah {amount} saham ke posisimu.",
      note: "Dividen diinvestasikan ulang secara otomatis setelah pajak dan biaya. Saldo tokenmu tetap; setiap token kini mewakili lebih banyak saham.",
      other: "Aksi korporasi",
      paymentDate: "Dibayar {date}",
      perShare: "{value} per saham",
      reverseSplit: "Reverse split {to}:{from}",
      shareGrowth: "{value} saham per token",
      showAll: "Tampilkan semua",
      showLess: "Tampilkan lebih sedikit",
      split: "Stock split {to}:{from}",
      title: "Dividen & pemecahan saham",
      txAria: "Lihat transaksi di BaseScan (terbuka di tab baru)"
    },
    browse: {
      amount: "{amount} lembar",
      assetClassStocks: "Saham",
      avgCost: "Biaya rata-rata {value}",
      avgCostShort: "Rata2",
      balancesLoading: "Membaca saldo kamu di Base…",
      breakdownByAssetClass: "Per kelas aset",
      breakdownByStock: "Per saham",
      chartNoData: "Tidak ada data grafik",
      contract: "Kontrak",
      costBasis: "Biaya {value}",
      csvExported: "CSV diunduh",
      dayChange: "24 jam",
      etfCategoryAll: "Semua ETF",
      etfCategoryAria: "Kategori ETF",
      etfCategoryCommodities: "Komoditas",
      etfCategoryCrypto: "Kripto",
      etfCategoryEquities: "Saham",
      etfCategoryTreasuries: "Obligasi",
      etfEmpty: "Belum ada ETF tertokenisasi yang cocok dengan filter ini.",
      exportCsv: "Ekspor CSV",
      hideAmounts: "Sembunyikan jumlah",
      howItWorks: "Bagaimana cara kerjanya?",
      introAddFunds: "Tambah USDC di Base",
      introCompliance: "Tidak tersedia untuk warga AS.",
      introPointPrice:
        "Setiap token mengikuti harga saham sungguhan, termasuk pemecahan saham dan dividen.",
      introPointTrade:
        "Beli dan jual dengan USDC dalam hitungan detik, langsung dari Hey.",
      introPointWallet:
        "Token ada di dompetmu sendiri; Hey tidak menyimpannya.",
      ledgerTitle: "Posisi & CSV",
      marketClosed: "Pasar AS tutup",
      marketOpen: "Pasar AS buka",
      othersList: "Lainnya · {count} saham",
      pnlDownload: "Unduh",
      pnlNet: "Total laba/rugi",
      pnlPartial:
        "Sebagian saham tidak punya harga beli yang diketahui (diterima atau dibeli di luar riwayat), jadi tidak dihitung.",
      pnlRealized: "Dari penjualan",
      pnlShare: "Bagikan kartu laba/rugi",
      pnlShareDialogTitle: "Kartu laba/rugi",
      pnlShowAmounts: "Tampilkan jumlah",
      pnlSyncing: "Membaca riwayat transaksimu…",
      pnlUntracked: "Biaya tidak diketahui untuk {count}",
      portfolio7d: "7H",
      positionTitle: "Posisimu",
      rowPnlLabel: "Total",
      sectorAi: "AI & Chip",
      sectorCrypto: "Kripto",
      sectorEnergy: "Energi",
      sectorFinance: "Keuangan",
      sectorHealthcare: "Kesehatan",
      sectorTech: "Teknologi",
      sortAria: "Urutkan",
      sortAToZ: "A ke Z",
      sortChange: "Perubahan 24 jam",
      sortHighFirst: "tertinggi dulu",
      sortLowFirst: "terendah dulu",
      sortName: "A–Z",
      sortPnl: "PnL",
      sortPopular: "Populer",
      sortPrice: "Harga",
      sortValue: "Nilai",
      sortZToA: "Z ke A",
      tabAll: "Semua saham",
      tabEtfs: "ETF",
      tabPositions: "Posisiku",
      tabsAria: "Daftar saham",
      tabTradable: "Bisa dibeli di Hey",
      tabWatchlist: "Daftar pantau",
      tokenInfo: "Detail token",
      tradableEmpty: "Daftar ini masih disiapkan. Coba lagi sebentar lagi.",
      unpricedHint:
        "Saham ini belum punya harga, jadi tidak dihitung dalam total.",
      watchlistAdd: "Tambahkan ke daftar pantau",
      watchlistEmpty:
        "Daftar pantaumu kosong. Ketuk bintang di halaman saham untuk menambahkannya.",
      watchlistRemove: "Hapus dari daftar pantau"
    },
    detailTitle: "Harga dan grafik {name} ({symbol})",
    empty: "Belum ada saham ter-tokenisasi yang tersedia di Base saat ini.",
    error: "Saldo sahammu gagal dimuat. Coba lagi nanti.",
    holdings: "Saldo sahammu (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Memuat saham…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} tanpa harga",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Di Base diperdagangkan {percent} di atas nilai saham",
      below: "Di Base diperdagangkan {percent} di bawah nilai saham",
      hint: "Membandingkan harga perdagangan token di Base dengan harga sahamnya sendiri.",
      inLine: "Di Base diperdagangkan setara nilai saham"
    },
    pricing: "Menunggu harga…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Rentang harian",
      liquidity: "Likuiditas pool di Base",
      previousClose: "Penutupan sebelumnya",
      source: "Data saham: Yahoo Finance. Data pool: GeckoTerminal.",
      title: "Statistik utama",
      volume: "Volume 24 jam di Base",
      yearRange: "Rentang 52 minggu"
    },

    whatIf: {
      amountAria: "Jumlah",
      note: "Berdasarkan harga lalu. Bukan janji untuk masa depan.",
      pickAria: "Pilih perusahaan",
      sentence:
        "Andai kamu menaruh {amount} di {name} {period}, hari ini nilainya",
      share: "Bagikan",
      title: "Andai dulu kamu beli?"
    }
  },
  stockLoan: {
    add: "Tambah",
    addAmount: "Tambah {amount} {symbol}",
    addHint: "Menambahnya memperlebar batas amanmu",
    borrowNeedsMore: "Tambah jaminan dulu",
    borrowTab: "Pinjam",
    cardFigure: "Dengan sahammu, hingga",
    cardInvite:
      "Jaminkan salah satu saham ini dan dapatkan hingga {percent} nilainya dalam USDC. Sahamnya tetap milikmu.",
    cardRate: "Bunga {percent} per tahun",
    changed: "Harga atau ketentuan baru saja berubah. Periksa lagi jumlahnya.",
    collateral: "Jaminanmu",
    collateralAdded: "Jaminan ditambahkan",
    collateralKept:
      "Saham jaminan tidak bisa dijual, tetapi tetap dihitung di portofoliomu.",
    collateralNote: "{amount} sebagai jaminan",
    collateralRemoved: "Saham sudah kembali ke dompetmu",
    collateralTab: "Jaminan",
    collateralTag: "jaminan",
    connect: "Hubungkan dompet untuk melanjutkan.",
    done: "Selesai",
    filter: "Bisa jadi jaminan",
    freeInPool: "Tersedia di pool",
    getUsdc: "Ambil {amount} USDC",
    getUsdcIdle: "Ambil USDC",
    howCollateral:
      "Kamu menjaminkan sahammu. Sahamnya tetap milikmu dan tetap dihitung di portofoliomu.",
    howRepay:
      "Bayar kapan saja, tidak ada jatuh tempo. Sahammu kembali setelah pinjaman lunas.",
    howRisk:
      "Hey menjagamu di batas aman: tidak ada yang dijual sebelum nilai sahammu turun sekitar sepertiga. Di bawah itu, sebagian dijual untuk menutup pinjaman.",
    howUsdc:
      "USDC masuk ke dompetmu dalam hitungan detik. Bunganya {percent} per tahun dan bisa berubah.",
    inWallet: "{amount} di dompetmu",
    keepsShares: "Tetap milikmu",
    lendAmount: "Setor {amount} USDC",
    lendBalance: "USDC yang kamu pinjamkan",
    lendDone: "USDC disetor",
    lendNote:
      "USDC-mu dipinjamkan kepada orang yang menjaminkan sahamnya. Untuk menariknya, harus ada USDC yang tersedia di pool.",
    lendOffer: "Dapatkan hasil dari USDC-mu",
    lendPowered: "USDC-mu disetor ke Aave V4.",
    lendRate: "{percent} per tahun",
    lendTab: "Setor",
    loan: "Pinjaman USDC-mu",
    loanLeft: "Sisa pinjaman",
    lockedEmpty: "Saat ini tidak ada USDC yang bisa dipinjam",
    lockedFull: "Batas jaminan sudah penuh",
    lockedPaused: "Dijeda sementara",
    manageCollateral: "Kelola jaminan",
    marketUnavailable: "Ketentuan pinjaman tidak bisa dimuat.",
    needBody:
      "Setelah punya, jaminkan di sini dan dapatkan hingga {percent} nilainya dalam USDC. Sahamnya tetap milikmu.",
    needMore: "Kamu perlu sedikit lagi {symbol}",
    needOne: "Kamu perlu salah satu saham ini dulu",
    needStock: "Kamu perlu {symbol} dulu",
    netValue: "Setelah dikurangi pinjaman {value}",
    noDebt: "Tidak ada utang",
    noDueDate: "Tanpa tenggat",
    notCollateral: "Tidak dipakai sebagai jaminan",
    noteBody: "Hingga {percent} nilainya dalam USDC, tanpa menjual",
    noteTitle: "Bisa jadi jaminan",
    nothingToAdd: "Kamu tidak punya saham lain yang bisa jadi jaminan.",
    offer: "Dapatkan USDC tanpa menjual",
    overLimit: "Batas amannya {value} USDC.",
    payAmount: "Bayar {amount} USDC",
    payIdle: "Bayar pinjaman",
    payOff: "Lunasi pinjaman",
    penalty: "Denda jika terjual",
    pickAmount: "Pilih jumlah",
    pickHint:
      "Setelah memilih jumlah, di sini terlihat seberapa jauh harga boleh turun.",
    powered: "Pinjaman berasal dari Aave V4.",
    priceFrozen:
      "Bursa sedang tutup dan buka {time}. Harga bisa melonjak saat itu, jadi sisakan ruang.",
    putUp: "Beri jaminan",
    readError:
      "Sahammu yang dijaminkan tidak bisa dibaca, jadi tidak tampil di sini.",
    receivedTitle: "USDC sudah di dompetmu",
    removable: "Bisa dilepas hingga {amount}",
    remove: "Lepas",
    removeAmount: "Lepas {amount} {symbol}",
    repaid: "Pembayaran diterima",
    repaidAll: "Pinjamanmu lunas",
    repayTab: "Bayar",
    returned: "Kembali ke dompetmu",
    safety: "Batas aman",
    safetyFixAdd:
      "Bayar {usdc} USDC atau tambah {amount} {symbol} agar kembali aman.",
    safetyFixPay: "Bayar {usdc} USDC agar kembali aman.",
    salePrice: "Harga jual",
    saleValue: "Nilai jual",
    sellLocked:
      "{amount} sahammu menjadi jaminan. Lepas dulu dari jaminan untuk menjualnya.",
    stateRisk: "Berisiko",
    stateSafe: "Aman",
    stateWarn: "Waspada",
    stepApprove: "Beri izin",
    stepBorrow: "Ambil USDC",
    stepCollateral: "Pasang jaminan",
    stepDone: "Selesai",
    stepFailed:
      "Langkah ini tidak berhasil. Kamu bisa mencobanya lagi dengan aman.",
    stepLend: "Setor USDC",
    stepRepay: "Bayar pinjaman",
    stepUnlend: "Tarik USDC",
    stepWithdraw: "Ambil kembali saham",
    tabsAria: "Tindakan pinjaman",
    takeBack: "Ambil kembali sahamku",
    takeBackHint: "Semua jaminan, setelah pinjaman lunas",
    today: "Hari ini",
    unlendAmount: "Tarik {amount} USDC",
    unlendDone: "USDC sudah kembali ke dompetmu",
    unlendTab: "Tarik",
    upTo: "Hingga {value}",
    useOther: "Pakai {symbol} saja",
    willSell:
      "Jika {symbol} turun {percent}, sebagian sahammu dijual untuk menutup pinjaman.",
    willSellAll:
      "Jika total nilai jaminanmu turun {percent}, sebagian dijual untuk menutup pinjaman.",
    yearlyInterest: "Bunga per tahun",
    yearlyInterestVariable: "Bunga per tahun (berubah-ubah)",
    yearlyYield: "Hasil per tahun (berubah-ubah)",
    youDeposit: "Kamu setor",
    youPay: "Kamu bayar",
    youWithdraw: "Kamu tarik"
  },
  tokenizedStock: {
    buy: "Beli {symbol}",
    cardAria: "Kartu saham ter-tokenisasi {symbol}",
    cardsLabel: "Kartu saham di postingan ini",
    chartLoading: "Memuat grafik harga.",
    chartSummary: "Grafik harga {symbol} selama {range}, {from} hingga {to}",
    chartUnavailable: "Belum ada riwayat harga untuk saham ini.",
    complianceLink: "Selengkapnya",
    disclaimer: "Tidak ditawarkan kepada orang Amerika Serikat (Regulation S).",
    lastClose: "Pasar tutup · penutupan terakhir {time}",
    priceUnavailable: "Belum ada harga",
    priceUnavailableBody:
      "Harga untuk {name} belum diterbitkan. Harganya akan muncul di sini begitu tersedia.",
    range: {
      "1D": "1 hari",
      "1M": "1 bulan",
      "1Y": "1 tahun",
      "5D": "5 hari",
      "5Y": "5 tahun",
      "6M": "6 bulan",
      MAX: "Maks",
      YTD: "Sejak awal tahun"
    },
    rangeAria: "Rentang grafik",
    sell: "Jual",
    staleNotice: "Harga ini mungkin belum diperbarui.",
    totalSupply: "Total pasokan {value}",
    trade: {
      addFunds: "Tambah {symbol}",
      approvalDoneSwapFailed:
        "Persetujuan berhasil, tetapi transaksinya gagal. Aman untuk mencoba lagi.",
      balanceLabel: "Saldo {value} {symbol}",
      balanceUnavailable: "Saldo tidak tersedia",
      bestQuoteLabel: "Penawaran terbaik",
      buyAria: "Beli {symbol} di Hey pada Base",
      buyTab: "Beli",
      cashAssetAria: "Aset untuk membayar atau menerima",
      confirmInWallet:
        "Konfirmasi di wallet kamu. Ini bisa memakan waktu sebentar.",
      connectWallet: "Hubungkan dompet",
      fundingLink: "Tambah dana di Base",
      insufficientGas:
        "Simpan sedikit ETH di Base untuk membayar biaya jaringan.",
      insufficientToken: "{symbol} di Base tidak cukup.",
      maxButton: "Maks",
      noPriceShort: "Menunggu harga",
      priceImpactLabel: "Dampak harga",
      progressLabel: "Kemajuan transaksi",
      quickAmountsAria: "Jumlah cepat",
      quoteFailed:
        "Tidak ada harga untuk jumlah ini. Coba jumlah yang lebih kecil.",
      quoteNoLiquidity: "Saham ini belum bisa dibeli atau dijual di Base.",
      receiptTitle: "Transaksi dikonfirmasi",
      receiveValueUsd: "≈ {value}",
      sellAria: "Jual {symbol} di Hey pada Base",
      sellTab: "Jual",
      shallowPoolNotice:
        "Saham ini jarang diperdagangkan di Base, jadi transaksi ini berbeda {percent} dari harga pasar. Yang kamu terima adalah jumlah di atas.",
      shareTrade: "Bagikan",
      sideAria: "Arah perdagangan",
      tradingUnavailable: "Perdagangan tidak tersedia saat ini.",
      tradingUnavailableShort: "Tidak tersedia",
      transfersPaused: "Perdagangan saham ini sedang dijeda.",
      transfersPausedShort: "Dijeda",
      unitPriceLabel: "Harga",
      viewTransaction: "Lihat transaksi",
      waitingForPrice: "Beli dan jual aktif otomatis begitu harga diterbitkan.",
      youPay: "Kamu bayar",
      youReceive: "Kamu terima"
    },
    updatedAt: "Terakhir diperbarui {time}"
  },
  wallet: {
    activity: {
      empty: "Belum ada pembayaran. Postingan pertama Anda bisa mengubahnya.",
      loadError: "Pendapatan tidak dapat dimuat. Coba lagi nanti.",
      loadMore: "Lihat hari sebelumnya",
      retry: "Coba lagi",
      viewOnExplorer: "Lihat di explorer"
    },
    addressCopied: "Alamat akun Lens disalin",
    addressCopyFailed: "Gagal menyalin alamat",
    balance: "Saldo",
    bridge: "Bridge",
    bridgeNote: "Jaringan lain",
    copyAddressLabel: "Salin alamat akun Lens",
    deposit: {
      title: "Setor"
    },
    depositNote: "Tambah dana",
    earnings: "Penghasilan Anda",
    earningsNote:
      "Anda mendapat bayaran saat postingan Anda disukai, dibalas, dan dibagikan.",
    lastWeek: "7 hari terakhir",
    lensAccount: "Akun Lens",
    lensOnly: "Kirim ke alamat ini hanya di jaringan Lens.",
    notLoggedIn: {
      pageTitle: "Dompet"
    },
    paymentCount: "{count} pembayaran",
    paymentCountOne: "{count} pembayaran",
    payments: "Pembayaran",
    showAllPayments: "Lihat semua {count}",
    stocksNote: "Beli, jual, dan pinjam dengan jaminannya",
    title: "Dompet",
    withdraw: {
      amountExceedsBalance: "Jumlah melebihi saldo",
      available: "Tersedia: {amount} {symbol}",
      connectOwnerHint: "Hubungkan dompet yang memiliki akun Lens ini",
      insufficientFunds: "Dana tidak cukup",
      kept: "Disisakan untuk biaya jaringan",
      title: "Tarik",
      withdrawalFailed: "Penarikan gagal",
      withdrawalSuccessful: "Penarikan berhasil"
    },
    withdrawNote: "Ke dompet Anda"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Ingin menerima notifikasi suka, komentar, pengikut, dan tip saat Hey ditutup?",
    promptTitle: "Turn on notifications?"
  }
};

export default id;
