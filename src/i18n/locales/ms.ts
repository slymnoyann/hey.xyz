import type en from "./en";

const ms: typeof en = {
  account: {
    accountOfAria: "Akaun {name}",
    blockedByMe: "Anda telah menyekat {username}",
    blockedMe: "{username} telah menyekat anda",
    deleted: "Akaun Dipadam",
    deletedAccountName: "Akaun Dipadam",
    editAccount: "Sunting Akaun",
    editAccountShort: "Sunting Akaun",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Sertai Hey untuk ikut @{name}",
        message: "Ikut untuk lihat siaran baharunya dalam suapan anda.",
        title: "Siaran"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Cari siaran akaun ini",
      searchEmpty: "Tiada siaran yang sepadan dengan",
      searchPlaceholder: "Cari siaran"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} dan {count} lagi",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Mengikut",
    followShort: "Ikut",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Komuniti yang diasaskan"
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
    otherLensAccounts: "Akaun Lens lain",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Naik taraf",
    sendGiftUltra: "Hantar hadiah Ultra",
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
      comments: "komen",
      detailsIntro:
        "Baki ini terkumpul dalam rantaian apabila orang lain menggunakan tindakan berbayar pada kandungan tersebut, seperti",
      detailsOutro:
        ", seperti yang dikonfigurasikan oleh aplikasi. Angka dibaca dari protokol dan bertujuan untuk memberikan maklumat; ia tidak mewakili dana dalam dompet yang disambungkan.",
      openEarningsAria: "Buka penjelasan pendapatan pembayaran sosial",
      openPostEarningsAria:
        "Buka penjelasan pendapatan pembayaran sosial untuk siaran ini",
      postSummaryOther:
        "Penulis siaran ini telah mengumpul {amount} daripada yuran pembayaran sosial untuk penerbitan ini di Hey.",
      postSummaryOwner:
        "Anda telah memperoleh {amount} pada siaran ini daripada yuran pembayaran sosial di Hey.",
      quotes: "siaran petikan",
      reposts: "siaran semula (cermin)",
      summaryOther:
        "Akaun ini telah memperoleh sejumlah {amount} di Hey daripada yuran pembayaran sosial yang berkaitan dengan penerbitannya.",
      summaryOwner:
        "Anda telah memperoleh sejumlah {amount} di Hey daripada yuran pembayaran sosial yang berkaitan dengan penerbitan anda.",
      title: "Pendapatan pembayaran sosial",
      tooltip:
        "Jumlah {symbol} daripada yuran pembayaran sosial ({amount}). Klik untuk butiran."
    },
    superFollowShort: "Super Ikut",
    unfollow: "Nyahikut",
    unfollowShort: "Nyahikut",
    viewCover: "Lihat gambar muka depan"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "Anda boleh tukar akaun kemudian dari menu profil.",
    chooseAccountTitle: "Dengan akaun mana anda mahu log masuk?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Sertai Hey untuk simpan siaran ini",
      commentTitle: "Sertai Hey untuk balas siaran ini",
      followTitle: "Sertai Hey untuk ikut @{name}",
      likeTitle: "Sertai Hey untuk suka siaran ini",
      postTitle: "Sertai Hey untuk menyiarkan",
      quoteTitle: "Sertai Hey untuk memetik siaran ini",
      repostTitle: "Sertai Hey untuk siar semula ini",
      tipTitle: "Sertai Hey untuk hantar tip",
      willFinish: "Log masuk dan kami akan selesaikannya untuk anda."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Sudah ada akaun? Log masuk",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} boleh jadi milik anda",
      backToUsername: "Back to username",
      checking: "Menyemak…",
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
      requirements: "Percuma · Perlu dompet · Kira-kira satu minit",
      stepDone: "Selesai",
      stepUsername: "Nama pengguna",
      stepWallet: "Dompet",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Cuba salah satu ini:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules: "{min}–{max} aksara, huruf kecil, nombor dan garis bawah",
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
        "Selepas meluluskan, kembali ke Hey. Selebihnya selesai secara automatik.",
      confirmTitle: "Sahkan dalam {name}",
      metaMaskBrowser: "Buka dalam pelayar MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Buka {name}",
      sendingTitle: "Menghantar permintaan ke dompet anda…",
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
      breadcrumb: "Jejak navigasi",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Membuka editor siaran",
      dismiss: "Tutup",
      imageCredit: "Kredit imej",
      imagePosition: "{current} daripada {total}",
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
      superFollow: "Super Ikut",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Papan keratan tidak tersedia dalam pelayar ini",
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
        "Sesuatu tidak kena pada halaman ini. Muat semula untuk teruskan.",
      chainSerializerUnavailable: "Penyerial transaksi chain tidak tersedia",
      checkConnection: "Semak sambungan anda dan cuba lagi.",
      gmNotSupportedOnNetwork: "GM tidak disokong pada rangkaian ini.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Masukkan alamat dompet yang sah.",
      invalidSessionSigner: "Alamat penandatangan sesi tidak sah",
      signlessSessionMissing:
        "Kunci sesi siaran senyap tiada. Lengkapkan persediaan untuk meneruskan.",
      signlessSessionNotRegistered:
        "Kunci sesi siaran senyap tidak didaftarkan sebagai pengurus akaun.",
      signlessSessionUnhealthy:
        "Siaran senyap belum disediakan sepenuhnya. Lengkapkan persediaan untuk meneruskan.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Perkhidmatan tidak tersedia buat sementara waktu. Sila cuba lagi sebentar nanti.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Rantai tidak disokong",
      uploadToIpfsFailed: "Muat naik ke IPFS gagal",
      walletAccountRequired: "Akaun wallet diperlukan",
      walletNotConnected: "Wallet tidak disambungkan"
    },
    giphyAlt: "Giphy",
    goBack: "Go back",
    lensLogoAlt: "Lens Logo",
    loader: {
      editingPost: "Editing post…",
      loadingManagedAccounts: "Loading accounts managed by you…",
      loadingSuperFollow: "Memuatkan Super Ikut",
      searchingUsers: "Searching users"
    },
    meta: {
      defaultDescription:
        "Hey ialah aplikasi media sosial terdesentralisasi di mana pengguna menyiarkan, berinteraksi dan menjana pendapatan melalui pembayaran sosial pada graf sosial onchain tanpa kebenaran.",
      defaultTitle: "Hey - Media Sosial Terdesentralisasi"
    },
    network: {
      backOnline: "Kembali dalam talian. Memuat semula…",
      offline:
        "Anda di luar talian. Suapan akan dimuat semula apabila sambungan kembali."
    },
    reels: {
      backToStart: "Kembali ke awal",
      commentsTitle: "Komen",
      hideControls: "Sembunyikan kawalan",
      loadingMore: "Memuatkan lagi…",
      loadMoreComments: "Muatkan lagi komen",
      open: "Buka reels",
      playbackSpeed: "Kelajuan main balik",
      resetZoom: "Set semula",
      showControls: "Tunjukkan kawalan",
      swipeUpHint: "Leret ke atas untuk seterusnya",
      title: "Reels",
      unmute: "Nyahsenyap",
      videoLoadFailed: "Video tidak dapat dimuatkan",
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
        "Biarkan tab ini terbuka. Tunggu sebentar, kemudian ketik Cuba semula.",
      noActiveConnection: "Tiada sambungan dompet aktif ditemui.",
      socialPaymentDisconnected:
        "Langkah yuran tidak dapat diselesaikan. Sila cuba lagi."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Terokai ahli untuk diikuti.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Kod embed disalin!",
    codeHeading: "Kod embed",
    copyCode: "Salin kod",
    intro:
      "Benamkan siaran awam Hey di tapak anda dengan widget ringan. Tampal pautan siaran di bawah untuk pratonton, atau salin kod embed daripada menu Kongsi mana-mana siaran.",
    linkDefaultHint: "Belum ada pautan, jadi siaran contoh lalai dipaparkan.",
    linkHeading: "Pautan siaran",
    linkInvalid: "Tampal pautan siaran hey.xyz yang sah.",
    linkLabel: "URL siaran Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Hanya siaran awam tanpa sekatan boleh dibenamkan. Siaran yang dipadam atau hanya untuk pengikut menunjukkan status tidak tersedia.",
    pageTitle: "Benamkan siaran",
    previewHeading: "Pratonton",
    title: "Benamkan siaran"
  },
  experience: {
    authors: "Penulis dalam 7 hari",
    checkStatus: "Semak status",
    dailyIncluded:
      "Tuntutan harian juga dikira. Cap ketujuh menambah 7 HP sekali, termasuk untuk Ultra.",
    discuss: "Teroka",
    eligible: "{rank} ahli aktif ({tiers}) dengan HP tertinggi mendapat GHO.",
    finished: "Selesai",
    hpSplit:
      "Tugas +{earned} HP · Diterima {taskHp} HP · Tersedia {claimable} HP",
    interests: "Pilih sehingga 3 minat",
    invalidSlippage: "Masukkan lebih 0 dan kurang 100% (maks. 2 perpuluhan)",
    joinHint: "Log masuk, semak peraturan dan sahkan penyertaan.",
    latest: "Aktiviti terakhir",
    skip: "Langkau",
    today: "Hari ini +{total} HP",
    tomorrowCap: "Esok sehingga {max} HP daripada tugas",
    unconfirmed: "Belum disahkan. Semak status sebelum menghantar semula."
  },
  footer: {
    developer: "Pembangun",
    embed: "Benam",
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
      changePhoto: "Tukar foto komuniti",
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
      title: "Sertai Hey"
    },
    composer: {
      cta: "Sertai Hey",
      description: "Kongsi fikiran anda, suka dan balas.",
      title: "Apa yang berlaku?"
    },
    connectPrompt:
      "Lihat siapa yang patut diikuti. Ketik Ikut untuk menyertai Hey dan bina suapan anda.",
    followProfile: "Sertai Hey untuk ikut @{name}",
    join: {
      description: "Suka, balas dan jana GHO daripada siaran anda.",
      login: "Log masuk",
      signup: "Cipta akaun",
      title: "Sertai Hey"
    },
    loggedOut: "Anda telah log keluar.",
    replyPrompt: "Log masuk untuk membalas",
    walls: {
      analytics: {
        points:
          "Lihat berapa kerap siaran anda dilihat · Cari hari dan jam terbaik anda · Jejak interaksi anda",
        title: "Sertai Hey untuk melihat analitik anda"
      },
      bookmarks: {
        points:
          "Simpan siaran untuk kemudian · Kekal peribadi · Baca pada mana-mana peranti",
        title: "Sertai Hey untuk lihat simpanan anda"
      },
      groups: {
        points:
          "Kumpulkan komuniti anda · Siarkan kepada ahli · Urus kumpulan anda",
        title: "Sertai Hey untuk melihat komuniti anda"
      },
      notifications: {
        points:
          "Lihat siapa suka dan balas · Ikut balik pengikut baharu · Jangan terlepas tip",
        title: "Sertai Hey untuk lihat pemberitahuan anda"
      },
      settings: {
        points:
          "Kawal siapa boleh balas · Bisukan perkataan dan akaun · Urus dompet anda",
        title: "Sertai Hey untuk buka tetapan anda"
      },
      wallet: {
        points: "Lihat baki GHO anda · Jejak pendapatan · Masuk dan keluar",
        title: "Sertai Hey untuk buka dompet anda"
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
        none: "Tiada amaran",
        noneDescription: "Paparkan siaran ini seperti biasa dalam suapan",
        nsfw: "NSFW",
        nsfwDescription: "Kandungan dewasa atau tidak sesuai untuk kerja",
        sensitive: "Sensitif",
        sensitiveDescription: "Bahan yang menyedihkan atau sensitif",
        spoiler: "Spoiler",
        spoilerDescription: "Mendedahkan butiran plot atau kejutan",
        title: "Amaran kandungan",
        toolbar: "Amaran kandungan"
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
      gifEmpty: "GIF tidak dijumpai",
      gifError: "Gagal memuatkan GIF",
      gifPopular: "Digemari",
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
        thread: "Thread",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Mengesahkan…",
        countdownHoursMinutes: "{hours}j {minutes}m",
        countdownMinutes: "{minutes}m",
        deploy: "Deploy",
        deployConfirmed: "Transaksi deploy disahkan.",
        deployOnly: "Deploy sahaja",
        deployOnNetwork: "Deploy di {network}",
        deployOnNetworkAria: "Deploy di {network}",
        empty: "No networks found",
        gmConfirmed: "Transaksi GM disahkan.",
        gmInCountdown: "GM dalam {countdown}",
        gmOnNetwork: "GM di {network}",
        menuLabel: "Kad GM",
        networkLogoAlt: "Logo {network}",
        nextGmIn: "GM seterusnya dalam {countdown}",
        notSupportedOnNetwork: "GM tidak disokong pada rangkaian ini.",
        poweredBy: "Dikuasakan oleh OnchainGM",
        ready: "Sedia",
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
        toolbar: "Pilihan siaran"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Petik sebagai gantinya",
      quoteInsteadHint: "Komen tidak boleh memetik siaran",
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
        "Draf tidak dapat disimpan. Salin teks anda sebelum menutup.",
      saveDraftMediaMessage:
        "Teks anda akan ada di sini apabila anda kembali. Foto, video dan tambahan lain tidak disimpan.",
      saveDraftMessage:
        "Teks anda akan ada di sini apabila anda kembali. Tambahan seperti undian tidak disimpan.",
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
        empty: "Tiada saham sepadan",
        error: "Gagal memuatkan saham",
        hint: "Pilih saham untuk menambah kadnya pada siaran anda",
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
      toolbarAria: "Bar alat komposer",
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
      allPostsShort: "Semua siaran",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Tunjukkan akaun lain yang berkongsi kemas kini yang sama",
      duplicateContentShared: "berkongsi kemas kini yang sama",
      duplicateContentShowLess: "Tunjukkan kurang",
      duplicateContentShowMore: "+{count} lagi",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Belum ada siaran.",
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
      highlightsShort: "Teroka",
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
      pinnedAllPosts: "Semua siaran",
      pinnedAllPostsAria:
        "Tunjukkan semua siaran Hey pada bar suapan laman utama",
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
        title: "Sertai kumpulan yang diminati dan bina feed anda sendiri",
        titleJoined: "Komuniti yang anda sertai"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Tambah foto",
      allDone: "Semua sedia",
      allDoneBody: "Suapan utama anda sudah sedia. Nikmati Hey!",
      continue: "Teruskan",
      dismiss: "Sembunyikan langkah permulaan",
      done: "Selesai",
      firstPost: "Kongsi siaran pertama anda",
      follow: "Ikuti 3 orang",
      goToFeed: "Ke suapan saya",
      joinGroup: "Sertai komuniti",
      profile: "Tambah foto profil dan bio",
      subtitle: "Beberapa langkah untuk menjadikan suapan anda milik anda.",
      title: "Mula di Hey"
    },
    guestFeed: {
      message: "Suka, balas dan mula menjana.",
      title: "Sertai Hey"
    },
    hero: {
      subtitle:
        "Hey ialah platform media sosial terdesentralisasi dan tanpa kebenaran.",
      subtitleSecond:
        "Mula jana pendapatan daripada kandungan anda serta-merta.",
      title: "Selamat datang ke Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Memuatkan siaran baharu",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ siaran baharu",
    newPostsPlural: "{count} siaran baharu",
    newPostsShowAria: "Tunjukkan {label}",
    newPostsSingular: "1 siaran baharu",
    noPostsFound: "Tiada siaran dijumpai!",
    noPostsYet: "Tiada siaran lagi!",
    pullToRefresh: {
      pull: "Tarik untuk segar semula",
      refreshing: "Menyegarkan semula…"
    },
    socialPaymentFeeCheckUnavailable:
      "Semakan yuran pembayaran sosial tidak tersedia buat sementara. Sila cuba lagi sebentar.",
    socialPaymentFeeFilterUnavailable:
      "Kami tidak dapat mengesahkan yuran pembayaran sosial on-chain. Siaran dan komen kekal disembunyikan sehingga sambungan rantai tersedia.",
    suggested: {
      empty: "Tiada cadangan"
    }
  },
  installApp: {
    action: "Pasang aplikasi",
    gotIt: "Faham",
    stepAdd: "Pilih “Tambah ke Skrin Utama”, kemudian buka Hey dari situ",
    stepMenu: "Buka menu pelayar",
    stepShare: "Ketik ikon Kongsi dalam pelayar",
    stepsSubtitle: "Dua ketikan, dan Hey berada di sebelah aplikasi lain.",
    stepsTitle: "Tambah ke Skrin Utama",
    subtitle: "Lebih pantas dan lancar, terus dari skrin utama.",
    title: "Pasang Hey pada telefon anda"
  },
  language: {
    chinese: "Cina",
    description: "Pilih bahasa yang anda mahu gunakan di Hey.",
    english: "Inggeris",
    french: "Perancis",
    german: "Jerman",
    indonesian: "Bahasa Indonesia",
    japanese: "Jepun",
    malay: "Bahasa Melayu",
    russian: "Rusia",
    spanish: "Sepanyol",
    tamil: "Tamil",
    title: "Bahasa",
    translation: {
      autoTranslate: "Terjemah siaran secara automatik",
      autoTranslateHint:
        "Terjemahkan siaran dalam bahasa lain secara automatik dalam suapan anda.",
      neverTranslateFrom: "Jangan pernah terjemah daripada",
      neverTranslateFromHint:
        "Sentiasa biarkan siaran dalam bahasa dipilih tanpa diterjemahkan.",
      off: "Mati",
      skipKnownLanguages: "Langkau bahasa pelayar saya",
      skipKnownLanguagesHint:
        "Langkau terjemahan automatik untuk bahasa pelayar anda.",
      title: "Terjemahan siaran"
    },
    turkish: "Turki",
    ukrainian: "Ukraine",
    vietnamese: "Vietnam"
  },
  lifi: {
    allChains: "Semua rangkaian",
    approving:
      "Benarkan laluan ini menggunakan {symbol} anda. Belum ada apa-apa dihantar.",
    arrivedNotice: "Pemindahan anda sudah sampai",
    back: "Kembali",
    balance: "Baki {amount}",
    balanceFailed: "Baki tidak tersedia",
    basePageDescription:
      "Base: jambatan dan tukar menukar ETH kepada USDC di Base, dengan sebut harga langsung Hey sebelum sahkan.",
    bestOf: "terbaik daripada {count}",
    carriers: "Siapa yang ditanya?",
    carriersHint:
      "Yang dimatikan tidak ditanya harganya. Lebih ramai ditanya, lebih baik harganya.",
    checkAmount: "Semak jumlah",
    checkRecipient: "Semak penerima",
    checkWallet: "Ia bertolak sebaik sahaja anda sahkan.",
    completedNote: "Wang anda sudah di sana.",
    connectWallet: "Sambung dompet",
    cost: "Kos",
    costCarrier: "Yuran pembawa",
    costMixed: "Pembawa dan harga",
    costNetwork: "Yuran rangkaian",
    costPrice: "Beza harga",
    custom: "Tersuai",
    declined: "Tidak diluluskan dalam dompet. Tiada apa-apa dihantar.",
    duration: "Tiba dalam",
    dustHidden: "{count} baki kecil disembunyikan",
    elsewhere: "Di rangkaian lain",
    emptySearch: "Tiada token sepadan dengan carian itu.",
    enterAmount: "Masukkan jumlah",
    exchangeFrom: "Apa yang anda hantar?",
    exchangeTab: "Jambatan & tukar",
    exchangeTo: "Apa yang anda mahu terima?",
    factFeeBody:
      "Anda hanya membayar rangkaian dan pihak yang membawa dana. Jumlahnya dipaparkan sebelum anda menghantar.",
    factFeeTitle: "Hey tidak mengenakan yuran",
    factFriendBody:
      "Di Lens, nama Hey sudah cukup. Di rangkaian lain, tampal alamat dompetnya.",
    factFriendTitle: "Boleh hantar kepada rakan",
    factPriceBody:
      "LI.FI, Relay, Across dan Gas.zip ditanya serentak. Yang memberi anda paling banyak muncul dahulu.",
    factPriceTitle: "Harga terbaik tanpa mencari",
    factWalletBody:
      "Hey tidak boleh mengakses dompet anda. Tiada apa-apa keluar sebelum anda sahkan di sana.",
    factWalletTitle: "Hanya anda boleh memindahkannya",
    failedNote:
      "Transaksi tidak berjaya. Semak baki anda sebelum mencuba lagi.",
    feeFree: "Tiada",
    from: "Anda hantar",
    gasEach: "Setiap satu",
    gasEmpty: "kosong",
    gasForEach: "setiap satu {amount}",
    gasIntro:
      "Hantar bekalan untuk membayar yuran ke beberapa rangkaian serentak.",
    gasOut: "tiada buat masa ini",
    gasReserveRequired:
      "Simpan sedikit {symbol} untuk yuran rangkaian. Anda boleh hantar sehingga {amount}.",
    gasTab: "Gas",
    gasWhere: "Rangkaian mana?",
    heyFee: "Yuran Hey",
    hideBalances: "Sembunyikan baki",
    hideDust: "Sembunyikan baki kecil",
    highImpact: "Wang saya berkurang {amount} ({percent}). Saya setuju.",
    history: "Pemindahan anda",
    historyClear: "Kosongkan sejarah",
    historyEmpty: "Belum ada pemindahan",
    historyEmptyHint:
      "Yang pertama akan muncul di sini. Anda boleh mengikutinya walaupun halaman ditutup.",
    historyNote: "Disimpan pada peranti ini sahaja.",
    howItWorks: "Cara ia berfungsi",
    indexPageDescription:
      "Jambatan dan tukar di Hey memindahkan ETH Base ke token gas rangkaian lain, termasuk GHO di Lens, selepas laluan langsung.",
    indexPageTitle: "Jambatan dan tukar token di Hey",
    insufficientCta: "{symbol} tidak mencukupi",
    inYourWallet: "Dalam dompet anda",
    lensBridgeLink: "Buka jambatan Lens",
    max: "Maks",
    minimum: "Sekurang-kurangnya",
    modeLabel: "Mod jambatan",
    mostTraded: "Paling banyak didagangkan",
    networkCount: "{count} rangkaian",
    networkHeading: "Jambatan ke {name}",
    networkNotFound: "Tiada rangkaian dengan nama itu.",
    networkNotFoundDescription:
      "Rangkaian jambatan ini tiada di Hey. Buka indeks dan pilih rangkaian EVM yang disokong.",
    networkNotFoundTitle: "Rangkaian jambatan tidak dijumpai | Hey",
    networkPageDescription:
      "{name}: jambatan dan tukar menghantar ETH Base ke {symbol}, token gas {name}, melalui laluan langsung Hey.",
    networkPageTitle: "{name}: jambatan dan tukar di Hey",
    networks: "Rangkaian",
    networksFailed:
      "Rangkaian gagal dimuatkan. Semak sambungan anda dan cuba lagi.",
    newTransfer: "Pemindahan baharu",
    noGas:
      "Anda tiada {symbol} di {network} untuk yuran rangkaian. Jika dompet anda tidak menanggungnya, ini tidak akan berjaya.",
    noRouteHint:
      "Tiada laluan untuk ini sekarang. Cuba jumlah atau token lain.",
    noRouteMuted:
      "Tiada yang aktif boleh membawanya. Hidupkan juga yang lain dalam tetapan.",
    nothingSent:
      "Nampaknya tiada apa-apa keluar dari dompet anda. Semak dahulu sebelum mencuba lagi.",
    notListed: "Tiada di sini? Taip nama atau alamatnya.",
    otherRecipient:
      "Ini dihantar ke dompet lain: {address}. Semak dahulu, ia tidak boleh dibatalkan.",
    ownerRequired:
      "Sambung dompet pemilik akaun Lens ini untuk menggunakan jambatan.",
    ownerRequiredTitle: "Tukar ke dompet pemilik akaun",
    pageTitle: "Jambatan",
    paste: "Tampal",
    personReceived: "{name} sudah menerima wang itu.",
    personReceives:
      "Ini dihantar kepada {address}. Selepas dihantar, ia tidak boleh ditarik balik.",
    pin: "Semat rangkaian",
    priceMoved: "Harga telah berubah. Sebelum ini {amount}.",
    pricesFailed: "Harga gagal diterima. Semak sambungan anda dan cuba lagi.",
    quoteAria: "Harga langsung, dikemas kini sendiri",
    quoting: "Mencari harga terbaik…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Anda terima",
    recentlyUsed: "Baru digunakan",
    recipient: "Penerima",
    recipientAddress: "Alamat dompet",
    recipientAddressPlaceholder: "Alamat dompet, bermula 0x",
    recipientFollowed: "Yang anda ikuti",
    recipientForget: "Buang {name} daripada senarai",
    recipientHint:
      "Untuk rakan, cari nama Hey mereka atau tampal alamat dompet.",
    recipientHintAddress:
      "Untuk menghantar kepada rakan, tampal alamat dompetnya. Nama Hey hanya berfungsi di Lens.",
    recipientInvalid: "Masukkan alamat yang sah.",
    recipientIsBurn:
      "Alamat ini tiada pemilik. Wang yang dihantar ke sana akan hilang.",
    recipientIsContract:
      "{address} ialah kontrak di {network}. Jangan hantar jika tidak pasti wang itu boleh dikeluarkan semula.",
    recipientIsToken: "Ini alamat token, bukan dompet.",
    recipientLensOnly:
      "{address} hanya boleh menerima di Lens. Untuk {network}, masukkan alamat dompet.",
    recipientOnConnect: "Diketahui selepas dompet disambung",
    recipientOwnAccount: "Akaun Hey anda · {name}",
    recipientOwnAccountHint: "Untuk dibelanjakan di Hey",
    recipientPlaceholder: "Nama Hey atau alamat 0x",
    recipientRecent: "Baru dihantar kepada",
    recipientTitle: "Siapa penerimanya?",
    recipientUnused:
      "{address} belum pernah digunakan di {network}. Pastikan ia betul, ini tidak boleh dibatalkan.",
    recipientUse: "Hantar ke alamat ini di {network}",
    refreshPrice: "Muat semula harga",
    refunded: "Wang anda dikembalikan",
    refundNote: "Ia tidak dapat dihantar, jadi dikembalikan ke dompet asal.",
    repeat: "Ulang",
    requestCopied:
      "Pautan disalin. Sesiapa yang membukanya akan menghantar kepada anda.",
    requestLink: "Pautan bayar kepada saya",
    resetSettings: "Set semula lalai",
    review: "Semak",
    reviewOnce: "Dompet anda akan meminta pengesahan.",
    reviewTwice:
      "Dompet anda mungkin bertanya dua kali: benarkan {symbol}, kemudian sahkan.",
    route: "Laluan",
    routeBest: "Seimbang",
    routeBestHint:
      "Yang meninggalkan paling banyak didahulukan, tanpa menunggu lama demi beberapa sen.",
    routeCheap: "Harga terbaik",
    routeCheapHint: "Laluan yang memberi anda paling banyak muncul dahulu.",
    routeFast: "Terpantas",
    routeFastHint:
      "Laluan terpantas muncul dahulu. Kosnya mungkin sedikit lebih tinggi.",
    routeLimit:
      "Laluan ini membawa paling banyak kira-kira {amount} sekali jalan.",
    routeTitle: "Mana yang lebih penting?",
    search: "Cari",
    searchEverywhere: "Cari di semua rangkaian",
    searchNetworkPlaceholder: "Cari rangkaian",
    searchTokenPlaceholder: "Cari mengikut nama atau alamat",
    selectChain: "Pilih rangkaian",
    sendToSelf: "Dompet anda",
    settings: "Tetapan",
    shareTitle: "Kongsi pemindahan anda",
    showAllNetworks: "Semua {count} rangkaian",
    showFewerNetworks: "Tunjuk kurang",
    slippage: "Perubahan harga dibenarkan",
    slippageAuto: "Auto",
    slippageHigh: "Ini tinggi. Anda mungkin menerima jauh lebih sedikit.",
    slippageHint:
      "Jika harga bergerak lebih {percent} menentang anda, ia dibatalkan.",
    slippageLow: "Ini terlalu ketat. Ia mungkin gagal.",
    staleNote:
      "Tiada berita lebih sehari. Pautan transaksi menunjukkan statusnya.",
    stalledHint: "Dompet anda masih menunggu. Buka dan cari permintaannya.",
    startBridge: "Hantar {amount} {symbol}",
    startSwap: "Tukar sekarang",
    stateFailed: "Gagal",
    stateRefunded: "Dikembalikan",
    stateStale: "Tiada berita",
    statusCompleted: "Sudah sampai",
    statusFailed: "Tidak berjaya",
    statusPending: "Dalam perjalanan",
    statusPendingHint:
      "Anda boleh meninggalkan halaman ini. Pemindahan tetap berjalan.",
    stepSign: "Sahkan dalam dompet anda",
    supportedNetworks: "Ke mana?",
    swapCompleted: "Pertukaran selesai",
    swapDirection: "Tukar arah",
    switchAccount: "Tukar akaun",
    switching: "Tukar dompet anda ke {network} dahulu.",
    tagCheapest: "Termurah",
    tokenBack: "Pilih yang lain",
    tokenDoubt: "Belum disahkan",
    tokenFlagged:
      "Semakan keselamatan mendapati {symbol} berisiko. Anda mungkin tidak dapat menjualnya semula dan kehilangan wang.",
    tokenFlaggedTitle: "Token berisiko",
    tokenUnverified:
      "Sesiapa sahaja boleh menggunakan nama {symbol}, dan token ini belum disahkan. Pastikan alamatnya milik token yang anda cari.",
    tokenUnverifiedTitle: "Token belum disahkan",
    tokenUse: "Guna juga",
    topUp: "Tambah {amount} {symbol}",
    topUpHint: "Tiada {symbol} di sana untuk yuran.",
    topUpMissing: "Tidak boleh pada laluan ini.",
    topUpRow: "Dihantar bersama",
    transaction: "Transaksi",
    tryAgain: "Cuba lagi",
    unknownToken: "Alamat ini tiada dalam senarai token.",
    unpin: "Nyahsemat",
    useAmount: "Teruskan dengan {amount}",
    viewTransfer: "Lihat",
    walletMissing:
      "Alamat ini ialah dompet pintar yang tiada di {network}. Wang yang dihantar ke sana mungkin tidak dapat dicapai.",
    walletMissingConsent: "Saya tahu. Hantar juga.",
    writeCoins: "Tulis jumlah dalam token",
    writeDollars: "Tulis jumlah dalam dolar",
    yourPick: "pilihan anda"
  },
  messages: {
    accept: "Terima",
    attach: "Lampirkan foto atau fail",
    attachmentAfterAccept: "Terima untuk melihat",
    attachmentEmpty: "Fail ini kosong. Pilih fail lain.",
    attachmentOpen: "Buka lampiran",
    attachmentPreparing: "Menyediakan…",
    attachmentTapToReceive: "Ketik untuk memuat turun",
    attachmentTooLarge: "Fail boleh mencapai 25 MB.",
    block: "Sekat",
    blockedByMe:
      "Anda telah menyekat {name}. Nyahsekat di profilnya untuk melihat dan menghantar mesej.",
    blockedMe: "Anda tidak boleh menghantar mesej kepada {name}.",
    cannotSend:
      "Anda tidak boleh menghantar mesej dalam perbualan ini buat masa ini.",
    conversations: "Perbualan",
    delivered: "Dihantar",
    deliveryConnecting: "Menyambung ke peti masuk {name}…",
    deliveryWaiting: "Akan dihantar apabila {name} membuka Hey.",
    discard: "Buang",
    emptyBody:
      "Mulakan perbualan dengan sesiapa di Lens. Mesej anda kekal bersama akaun anda.",
    emptyTitle: "Belum ada mesej",
    failed: "Tidak dihantar",
    firstMessageHint:
      "Ini permulaan perbualan anda. Mesej pertama anda sampai kepada {name} sebagai permintaan mesej.",
    guestPoints:
      "Hantar mesej kepada sesiapa di Lens · Terima permintaan mesej · Peti masuk ikut akaun anda",
    guestTitle: "Sertai Hey untuk melihat mesej anda",
    ignore: "Abaikan",
    loadEarlier: "Muatkan mesej terdahulu",
    loadFailed: "Tidak dapat memuatkan mesej",
    loading: "Memuatkan mesej",
    message: "Mesej",
    newChat: "Mesej baharu",
    newChatPlaceholder: "Cari orang di Lens",
    newMessagesBelow: "Mesej baharu",
    noConversations: "Belum ada perbualan.",
    noPreview: "Belum ada mesej",
    noRequests: "Tiada permintaan mesej.",
    notSentRetry: "Tidak dihantar · Ketik untuk cuba lagi",
    placeholderTo: "Hantar mesej kepada {name}",
    queued: "Dalam baris gilir",
    removeAttachment: "Buang lampiran",
    request: "Permintaan",
    requestBody:
      "{name} mahu menghantar mesej kepada anda. Terima untuk membalas.",
    requests: "Permintaan",
    requestsHint:
      "Orang yang menghantar mesej buat kali pertama muncul di sini. Terima untuk membalas, atau abaikan untuk membuang permintaan.",
    requestTitle: "Permintaan mesej",
    send: "Hantar",
    sending: "Menghantar",
    sent: "Dihantar",
    signInAgain: "Log masuk semula untuk membuka mesej anda.",
    title: "Mesej",
    tooLong: "Mesej boleh mengandungi sehingga 4,000 aksara.",
    unread: "Belum dibaca",
    unreadCount: "{count} belum dibaca",
    viewProfile: "Lihat profil"
  },
  navbar: {
    accountMenu: "Menu akaun",
    bookmarks: "Penanda",
    bridge: "Jambatan",
    closeMenu: "Tutup menu",
    connect: "Connect",
    createPost: "Cipta siaran",
    darkMode: "Mod gelap",
    groups: "Komuniti",
    home: "Utama",
    leaderboard: "Kedudukan",
    lightMode: "Mod cerah",
    login: "Log masuk",
    logout: "Log keluar",
    menu: "Menu",
    notifications: "Pemberitahuan",
    premium: "Premium",
    profile: "Profil",
    search: "Cari",
    settings: "Tetapan",
    stock: "Saham",
    support: "Sokongan",
    switchAccount: "Tukar akaun",
    switchAccountConnectWallet: "Sambung dompet anda untuk menukar akaun",
    switchAccountFailedToLoad: "Gagal memuatkan akaun",
    switchAccountLoading: "Memuatkan akaun",
    switchAccountNoWalletTitle: "Tiada dompet disambungkan",
    wallet: "Dompet",
    yourAccount: "Akaun anda",
    yourProfile: "Profil anda"
  },
  notifications: {
    andName: "dan {name}",
    andOthers: "dan {count} orang lagi",
    approvedJoinRequest: "meluluskan permintaan anda untuk menyertai",
    collectedYour: "mengumpul siaran anda",
    collectedYourMany: "mengumpul siaran anda",
    commentedOnComment: "mengomen komen anda",
    commentedOnPost: "mengomen siaran anda",
    emptyActions: "Tiada tindakan lagi",
    emptyComments: "Tiada komen lagi",
    emptyDislikes: "Tiada dislike lagi",
    emptyInbox: "Tiada pemberitahuan",
    emptyInboxHint:
      "Suka, balasan, pengikut baharu dan tip akan muncul di sini.",
    emptyLikes: "Tiada suka lagi",
    emptyMentions: "Tiada sebutan lagi",
    emptyTips: "Tiada tip lagi",
    failedToLoad: "Gagal memuatkan pemberitahuan",
    feed: {
      actions: "Tindakan",
      all: "Semua",
      allShort: "Semua",
      comments: "Komen",
      commentsShort: "Komen",
      dislikes: "Dislike",
      dislikesShort: "Tidak suka",
      likes: "Suka",
      likesShort: "Suka",
      mentions: "Sebutan",
      mentionsShort: "Sebutan",
      tips: "Tip",
      tipsShort: "Tip"
    },
    followed: "mengikuti anda",
    followedMany: "mengikuti anda",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "menyukai komen anda",
    likedCommentMany: "menyukai komen anda",
    likedYour: "menyukai siaran anda",
    likedYourMany: "menyukai siaran anda",
    markAllRead: "Tandai semua sebagai dibaca",
    markRead: "Dibaca",
    mentionedInComment: "menyebut anda dalam komen",
    mentionedInPost: "menyebut anda dalam siaran",
    openNotification: "Buka pemberitahuan",
    postDeleted: "Siaran ini telah dipadam.",
    quotedPost: "memetik siaran anda",
    rejectedJoinRequest: "menolak permintaan anda untuk menyertai",
    repostedYour: "repost siaran anda",
    repostedYourMany: "repost siaran anda",
    selectToPreview: "Pilih pemberitahuan untuk pratonton",
    tippedYou: "memberi tip kepada anda",
    tippedYour: "memberi tip pada siaran anda",
    tippedYourWithAmount: "menghantar tip {amount} {symbol} pada siaran anda",
    tippedYouWithAmount: "menghantar tip {amount} {symbol} kepada anda",
    today: "Hari ini",
    tokenReceived: "Anda menerima {amount} {symbol}",
    votedInYourPoll: "mengundi dalam undian anda",
    votedInYourPollMany: "mengundi dalam undian anda",
    yesterday: "Semalam",
    you: "anda"
  },
  post: {
    actions: {
      comment: "Komen",
      commentsCount: "{count} Komen",
      dislike: "Tidak suka",
      like: "Suka",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Repost",
      repostOrQuote: "Repost atau Petik",
      repostsAndQuotesCount: "{count} Repost dan Petikan",
      undislike: "Buang tidak suka",
      unlike: "Nyahsuka",
      views: "Tontonan Hey"
    },
    collect: {
      available: "{count} tersedia",
      collected: "Dikumpul",
      collectNow: "Kumpul sekarang",
      collectors: "{count} pengumpul",
      collectorsTitle: "Pengumpul",
      count: "{count} Kumpul",
      ended: "Pengumpulan ini telah tamat",
      feeRecipients: "Penerima yuran",
      loginToCollect: "Log masuk untuk Kumpul",
      percentCollected: "{percent}% Dikumpul",
      platformFeeAmount: "~{fee} {currency} (2.5%)",
      revenue: "Hasil:",
      saleEndedOn: "Jualan tamat pada:",
      saleEnds: "Jualan tamat:",
      soldOut: "Pengumpulan ini telah habis dijual",
      success: "Berjaya dikumpul",
      title: "Kumpul",
      token: "Token:",
      unavailable: "Tindakan kumpul tidak tersedia"
    },
    contentWarning: {
      hidden: "Siaran ini ditanda sebagai {label}",
      hide: "Sembunyikan",
      nsfw: "NSFW",
      sensitive: "Sensitif",
      show: "Tunjukkan",
      spoiler: "Spoiler"
    },
    edited: " · Disunting",
    editedLabel: "Disunting",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Buka di Hey",
      unavailable: "Siaran ini tidak boleh dibenamkan."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "disiarkan di {name}",
      reposted: "repost siaran"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Pendaftaran tindakan siaran gagal dan penerbitan tidak dapat dialih keluar secara automatik.",
      configureFailed: "Konfigurasi tindakan siaran gagal",
      configureModuleFailed:
        "Penerbitan tidak dapat mendaftarkan modul yuran rangkaian. Ia telah dialih keluar; cuba lagi.",
      executeDeleteFailed:
        "Pembayaran yuran gagal dan penerbitan tidak dapat dialih keluar secara automatik. Padamkannya daripada profil anda atau cuba lagi apabila anda mempunyai GHO.",
      feeNotPaid:
        "Penerbitan tidak disimpan: yuran rangkaian GHO tidak dibayar. Tambah GHO asli di Lens ke dompet anda dan cuba lagi.",
      feeStillPending:
        "Yuran rangkaian masih menunggu. Siaran anda kekal disimpan; tambah GHO dan cuba lagi.",
      feeUnpayable:
        "Yuran rangkaian ini tidak lagi boleh dibayar: siaran akar thread telah dipadam on-chain. Tiada apa yang perlu dibayar.",
      gasBalanceRequired:
        "Tindakan ini memerlukan GHO untuk gas rangkaian dalam dompet bersambung anda. Penajaan tidak tersedia dan akaun Lens anda tidak boleh membayar gas secara terus.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Yuran rangkaian sedang dibayar dari akaun Lens anda. Biarkan tab ini terbuka.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Yuran rangkaian untuk siaran ini telah dibayar.",
      resumeFailed:
        "Yuran rangkaian yang belum selesai tidak dapat diselesaikan. Sila cuba lagi.",
      resumeInProgress: "Menyambung semula yuran rangkaian yang belum selesai…",
      resumeSuccess: "Yuran rangkaian yang belum selesai telah selesai.",
      retryFeeStep: "Cuba lagi langkah yuran",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Penerbitan telah dialih keluar kerana yuran rangkaian tidak diselesaikan tepat pada masanya.",
      socialPaymentFailed: "Pembayaran sosial gagal",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Lihat yuran tertunda"
    },
    hiddenByAuthor: "{type} disembunyikan oleh pengarang",
    hiddenComments: {
      hide: "Sembunyikan komen tersembunyi",
      show: "Tunjukkan komen tersembunyi",
      toggleAria: "Togol komen tersembunyi"
    },
    linkPreview: {
      sharedLink: "Pautan dikongsi"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Penanda",
      bookmarkSuccess: "Siaran ditanda!",
      copyCommentText: "Salin teks komen",
      copyEmbedCode: "Salin kod embed",
      copyLink: "Salin pautan",
      copyLinkAria: "Salin pautan ke siaran",
      copyPostText: "Salin teks siaran",
      delete: "Padam",
      edit: "Sunting",
      embedCodeCopied: "Kod embed disalin ke papan klip!",
      hideComment: "Sembunyikan komen",
      hideCommentSuccess: "Komen disembunyikan",
      linkCopied: "Disalin ke papan klip!",
      more: "Lagi",
      notInterested: "Tidak berminat",
      notInterestedSuccess: "Ditanda tidak berminat",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Alih keluar penanda",
      report: "Laporkan siaran",
      share: "Kongsi",
      shareAria: "Kongsi siaran",
      shareViaEmail: "Kongsi melalui e-mel",
      shareViaTelegram: "Kongsi di Telegram",
      shareViaWhatsapp: "Kongsi di WhatsApp",
      shareViaX: "Kongsi di X",
      showTranslation: "Tunjukkan terjemahan",
      textCopied: "Kandungan disalin ke papan klip!",
      translate: "Terjemah",
      translateFailed: "Siaran tidak dapat diterjemahkan",
      translateSuccess: "Terjemahan sedia",
      translateUnchanged: "Siaran ini sudah dalam bahasa anda",
      unbookmarkSuccess: "Penanda siaran dialih keluar!",
      undoNotInterested: "Buat asal tidak berminat",
      undoNotInterestedSuccess: "Buat asal tidak berminat",
      unhideComment: "Nyahsembunyikan komen",
      unhideCommentSuccess: "Komen dinyahsembunyikan",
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
    openPost: "Buka siaran",
    page: {
      cannotCommentMessage:
        "Anda tiada kebenaran untuk mengomen pada siaran ini.",
      cannotCommentTitle: "Anda tidak boleh mengomen pada siaran ini",
      documentTitle: "{type} oleh {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Tatal ke atas",
      title: "Siaran"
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
      comment: "Komen",
      post: "Siaran",
      quote: "Petikan",
      repost: "Repost"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} berjaya dicipta!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Pengindeksan Lens ketinggalan kira-kira {minutes} minit. Siaran anda sudah dalam rantaian dan akan muncul sebaik sahaja ia menyusul.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Menghantar…",
      postNotIndexedYet: "Siaran belum diindeks",
      processingFailed: "Pemprosesan {type} gagal",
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
      comment: "Petik komen",
      post: "Petik siaran",
      removeAria: "Alih Keluar Petikan"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Jadilah yang pertama untuk memetik!",
      failedToLoad: "Gagal memuatkan petikan",
      title: "Petikan"
    },
    relevantPeople: {
      failedToLoad: "Gagal memuatkan orang berkaitan",
      showMore: "Tunjukkan lagi",
      title: "Orang berkaitan"
    },
    repost: {
      again: "Repost lagi",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Repost",
      processingFailed: "Pemprosesan repost gagal",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Repost masih diproses. Sila segar semula sebentar lagi.",
      success: "Siaran telah di-repost!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Buat asal repost",
      undoSuccess: "Repost dibuat asal"
    },
    showLess: "Tunjukkan kurang",
    showMore: "Tunjukkan lagi",
    stats: {
      bookmark: "Penanda",
      bookmarksTitle: "Penanda",
      collect: "Koleksi",
      collectorsTitle: "Pengumpul",
      collectsTitle: "Koleksi",
      comment: "Komen",
      commentsTitle: "Komen",
      dislike: "Tidak suka",
      dislikesTitle: "Tidak suka",
      earnings: "Pendapatan",
      like: "Suka",
      likesTitle: "Suka",
      quote: "Petikan",
      quotesTitle: "Petikan",
      repost: "Repost",
      repostsTitle: "Repost",
      tip: "Tip",
      tippersTitle: "Pemberi tip",
      tipsTitle: "Tip",
      view: "Tontonan",
      viewsTitle: "Tontonan"
    },
    thread: {
      openRootAria: "Buka siaran akar di bahagian atas rentetan",
      rootPost: "Siaran akar"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Kandungan ini dalam bahasa anda",
      button: "Terjemah",
      buttonAria: "Terjemah siaran ke bahasa anda",
      failed: "Terjemahan gagal",
      failedOffline: "Luar talian — tidak dapat menterjemah",
      failedRateLimited: "Terjemahan sibuk — mencuba semula sebentar lagi",
      failedTimeout: "Masa terjemahan tamat",
      loading: "Menterjemah…",
      retry: "Terjemah semula",
      showOriginal: "Tunjukkan asal",
      showOriginalAria: "Tunjukkan teks siaran asal",
      showTranslated: "Tunjukkan terjemahan",
      showTranslatedAria: "Tunjukkan teks siaran yang diterjemah",
      toggleOriginal: "Asal",
      toggleTranslation: "Terjemahan",
      translatedFrom: "Diterjemahkan daripada {language}",
      translationReady: "Terjemahan sedia",
      unknownSourceLanguage: "bahasa lain"
    },
    viewInfo: {
      body: "Berapa kali siaran ini dilihat.",
      dismiss: "Faham",
      learnMore: "Ketahui cara ia berfungsi",
      ownStats: "Lihat statistik tontonan anda",
      title: "Tontonan Hey"
    },
    viewStats: {
      earningsHint: "Bayaran sosial yang anda peroleh daripada siaran ini",
      engagements: "Interaksi",
      engagementsHint:
        "Semua tindakan Hey pada siaran ini: suka, tidak suka, balasan, siar semula, petikan, penanda buku, tip dan koleksi.",
      openAnalytics: "Buka analitik anda",
      rate: "Kadar interaksi",
      rateHint: "Interaksi dibahagi dengan tontonan.",
      title: "Statistik siaran",
      views: "Tontonan Hey",
      viewsHint: "Berapa kali siaran ini dilihat."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Begini nama anda akan dipaparkan",
    checkout: {
      amountDue: "Jumlah perlu dibayar hari ini",
      annualPrice: "Harga pelan tahunan",
      cancel: "Batal",
      confirmPay: "Sahkan dan bayar",
      lensAccountBalance: "Baki akaun Lens: {balance} {symbol}",
      newExpiryDate: "Tarikh tamat tempoh baharu",
      quoteFailed: "Tidak dapat memuatkan harga checkout. Cuba lagi.",
      renewExtensionNote:
        "Pembaharuan menambah satu tahun dari tamat tempoh semasa. Langganan anda akan dilanjutkan sehingga {date}.",
      titleRenew: "Baharui {tier}",
      titleSubscribe: "Langgan {tier}",
      titleUpgrade: "Naik taraf ke {tier}",
      upgradeCreditNote:
        "Kredit prorata dari pelan semasa digunakan untuk caj hari ini."
    },
    compare: {
      allPosts: "Lebih kelihatan dalam Semua siaran",
      badge: "Lencana di sebelah nama anda",
      dailyHp: "HP setiap tugas",
      discussions: "Lebih atas dalam Perbincangan",
      feature: "Ciri",
      included: "Termasuk",
      notIncluded: "Tidak termasuk",
      referral: "Dapatkan Hey Point dengan menjemput",
      rewards: "Ganjaran pengguna dan kedudukan",
      title: "Bandingkan pelan",
      whoToFollow: "Keutamaan dalam Siapa untuk diikuti",
      whoToFollowTop: "Teratas",
      youMightLike: "Keutamaan dalam Anda mungkin suka"
    },
    connectOwner: "Sambung dompet yang memiliki akaun Lens ini",
    footerNote:
      "Langganan dicaj dalam {symbol} asli dari dompet akaun Lens anda. Setiap pelan sah selama satu tahun dan dilanjutkan dari tamat tempoh semasa apabila anda melanggan semula.",
    gift: {
      balance: "Baki {amount} {symbol}",
      cannotGiftSelf: "Anda tidak boleh hadiahkan Premium kepada diri sendiri",
      description:
        "Hadiahkan setahun lencana, keterlihatan dan ganjaran kepada ahli Hey lain.",
      loadingRecipient: "Menyemak langganan penerima…",
      notEnough: "{symbol} tidak mencukupi · Deposit",
      recipient: "Penerima",
      recipientPlaceholder: "Cari mengikut @nama pengguna",
      recipientRequired: "Pilih penerima untuk hadiah Premium",
      submit: "Hantar hadiah",
      success:
        "Hadiah Premium anda sudah dalam perjalanan. Lencana terus muncul di profil mereka.",
      tier: "Pelan",
      tierRenew: "Baharui",
      tierSubscribe: "Langganan baharu",
      tierUpgrade: "Naik taraf",
      title: "Hadiahkan Premium"
    },
    guestCta: "Daftar dan dapatkan {tier}",
    hero: {
      subtitle:
        "Menonjol dengan lencana berwarna, biar siaran anda lebih kerap dilihat, dan sertai Hey Points serta ganjaran pengguna.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Lebih kelihatan dalam Semua siaran",
      badge: "Lencana {tier}",
      doubleHp: "2 HP setiap tugas, sehingga 10 HP sehari",
      followPriority: "Keutamaan dalam cadangan",
      includesBasic: "Semua dalam Basic",
      includesPro: "Semua dalam Pro",
      rewards: "Ganjaran pengguna dan kedudukan"
    },
    insufficientBalance: "Baki GHO dalam akaun Lens tidak mencukupi",
    insufficientLensAccountBalance:
      "GHO tidak mencukupi dalam akaun Lens anda. Tambah baki untuk meneruskan.",
    lensAccountBalanceDetails:
      "Baki akaun Lens: {balance} {symbol}. Diperlukan: {required} {symbol}.",
    lowerTierUnavailable: "Nonaktif",
    lowerTierUnavailableHint:
      "Penurunan pelan tidak tersedia semasa langganan aktif.",
    mostPopular: "Paling popular",
    noActiveSubscription:
      "Langganan Premium anda tidak lagi aktif. Langgan semula dan bukannya naik taraf.",
    notLoggedIn: {
      message:
        "Log masuk untuk melihat pelan, mengurus langganan, dan menghadiahkan Premium.",
      pageTitle: "Premium",
      title: "Log masuk untuk mengakses Premium"
    },
    pageTitle: "Premium",
    perYear: "setahun",
    plans: {
      title: "Menonjol sepanjang tahun"
    },
    renew: "Baharui",
    renewSuccess: "Premium berjaya dibaharui",
    status: {
      activeUntil: "Aktif sehingga {date}",
      loading: "Memuatkan langganan…",
      none: "Tiada langganan Premium aktif",
      title: "Langganan anda"
    },
    subscribe: "Langgan",
    subscribeSuccess: "Langganan Premium diaktifkan",
    tierDescription:
      "Lencana {tier} di sebelah nama anda: di profil, siaran dan sebutan",
    tierDescriptionAllPostsVisibility:
      "Siaran anda lebih kelihatan dalam Semua siaran",
    tierDescriptionDiscussionsExtraVisibility:
      "Suara anda lebih ke atas dalam Perbincangan",
    tierDescriptionDoubleHp: "2 HP setiap tugas, sehingga 10 HP sehari",
    tierDescriptionEnterprise:
      "Pelan tertinggi untuk perniagaan dan pengguna individu",
    tierDescriptionIncludesBasicBenefits:
      "Semua dalam Basic, tambah lencana Pro",
    tierDescriptionIncludesProBenefits: "Semua dalam Pro, tambah lencana Ultra",
    tierDescriptionReferralLink: "Jemput rakan dan dapatkan Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Jadi antara akaun pertama dalam Mungkin anda minat",
    tierDescriptionUserRewardsEligibility:
      "Sertai ganjaran pengguna dan masuk carta",
    tierDescriptionWhoToFollowPriority:
      "Muncul lebih awal dalam Siapa untuk Diikuti",
    tierDescriptionWhoToFollowTopPriority:
      "Dicadangkan paling atas dalam Siapa untuk Diikuti",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Tambah baki akaun Lens",
    upgrade: "Naik taraf ke {tier}",
    upgradeButton: "Naik taraf",
    upgradeDueToday: "perlu dibayar hari ini",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium berjaya dinaik taraf"
  },
  search: {
    accounts: "Akaun",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Kosongkan semua",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Cuba cari orang atau kata kunci",
    failedLoadAccounts: "Gagal memuatkan akaun",
    failedLoadGroups: "Gagal memuatkan kumpulan",
    failedLoadPosts: "Gagal memuatkan siaran",
    fieldPlaceholder: "Orang, siaran, komuniti",
    groups: "Komuniti",
    guestPosts: {
      message: "Log in with a Lens account to search posts on Hey.",
      title: "Log in to search posts"
    },
    lookElsewhere: "Mungkin ada dalam tab lain.",
    noAccounts: "Tiada akaun untuk “{query}”",
    noGroups: "Tiada komuniti untuk “{query}”",
    noPosts: "Tiada siaran untuk “{query}”",
    posts: "Siaran",
    recentTitle: "Carian terkini",
    removeRecent: "Buang {name} daripada carian terkini",
    searchingUsers: "Mencari pengguna",
    shortcutCommunity: "Komuniti",
    shortcutStock: "Saham",
    shortcuts: "Pintasan",
    shortcutTopic: "Topik",
    slowPostsSearch:
      "Carian siaran untuk perkataan biasa mungkin mengambil sedikit masa…",
    stockDocumentDescription:
      "Baca siaran Hey tentang {symbol} ({name}), saham token di Base. Dagangkan dan ikuti siarannya di Hey.",
    stockDocumentTitle: "{symbol} siaran saham bertoken di Hey",
    topicDocumentDescription:
      "Baca siaran dan perbualan terkini tentang #{tag} di Hey, dan sertai.",
    topicDocumentTitle: "Siaran dan perbincangan #{tag} di Hey",
    validation: {
      queryMax: "Pertanyaan tidak boleh melebihi 100 aksara",
      queryMin: "Masukkan sesuatu untuk dicari",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Analitik",
    appearance: "Appearance",
    appearanceAutomatic: "Automatik",
    appearanceDark: "Gelap",
    appearanceLight: "Cerah",
    blocked: {
      empty: "Anda tidak menyekat sebarang akaun!",
      failedToLoad: "Gagal memuatkan akaun yang disekat",
      pageTitle: "Akaun yang disekat",
      title: "Akaun yang disekat",
      unblock: "Nyahsekat"
    },
    blockedAccounts: "Akaun yang disekat",
    common: {
      cancel: "Batal",
      copied: "Disalin ke papan klip",
      link: "Pautkan",
      manage: "Urus",
      remove: "Alih keluar",
      revoke: "Batalkan",
      save: "Simpan",
      unlink: "Nyahpaut",
      unmanage: "Berhenti urus",
      update: "Kemas kini"
    },
    developer: "Pembangun",
    developerPage: {
      accessToken: "Token akses sementara anda",
      builderToken: "Token pembina sementara anda",
      clickToCopy: "Salin",
      generateBuilderToken: "Jana token pembina",
      pageTitle: "Tetapan pembangun",
      refreshToken: "Token segar semula sementara anda",
      securityWarning:
        "Rahsiakan token ini. Sesiapa yang memilikinya boleh bertindak atas akaun anda.",
      title: "Token akses sementara anda"
    },
    language: "Bahasa",
    manager: "Pengurus",
    managerPage: {
      accountNowManaged: "Akaun ditunjukkan dalam penukar akaun",
      accountNowUnmanaged: "Akaun disembunyikan daripada penukar akaun",
      activeSignlessKeyRotationDue:
        "Kunci sesi siaran senyap anda lebih 30 hari. Alih keluar di sini, kemudian perbaharui siaran senyap apabila aplikasi meminta.",
      addingManager: "Menambah pengurus…",
      addManager: "Tambah pengurus",
      addManagerModal: "Tambah Pengurus Akaun",
      addressPlaceholder: "{address} atau wagmi",
      canSpendFunds: "Boleh membelanjakan dana",
      docsLink: "Cara pengurus akaun berfungsi",
      emptyManaged: "Anda tidak menguruskan sebarang akaun!",
      emptyManagers: "Tiada pengurus akaun ditambah!",
      emptyUnmanaged: "Anda belum menyembunyikan sebarang akaun",
      failedLoadManaged: "Gagal memuatkan akaun yang diuruskan",
      failedLoadManagers: "Gagal memuatkan pengurus akaun",
      failedLoadUnmanaged: "Gagal memuatkan akaun tersembunyi",
      hideAccount: "Sembunyikan",
      lensManagerBadge: "Pengurus Lens",
      managedIntro: "Akaun Lens yang diuruskan oleh pemilik yang sama.",
      managerAccessRotationDue:
        "Pengurus ini tidak digunakan selama 7 hari. Alih keluar jika tidak diperlukan lagi.",
      managerAdded: "Pengurus berjaya ditambah",
      managerRemoved: "Pengurus berjaya dialih keluar",
      managersIntro:
        "Pengurus digunakan untuk tindakan seperti mengepos dan mengulas bagi pihak anda. Sila jangan berikan kebenaran perbelanjaan.",
      managersRemoved: "{count} pengurus dibuang",
      pageTitle: "Tetapan pengurus",
      removeSelected: "Buang dipilih ({count})",
      selectAllManagers: "Pilih semua",
      showAccount: "Tunjukkan",
      staleSignlessKeyRotationDue:
        "Kunci sesi siaran senyap ini lebih 30 hari dan mungkin tidak lagi digunakan. Alih keluar untuk mengurangkan risiko.",
      tabManaged: "Akaun",
      tabManagers: "Pengurus",
      tabUnmanaged: "Disembunyikan",
      title: "Tetapan pengurus",
      unmanagedIntro:
        "Akaun di bawah pengawasan anda tetapi tidak di bawah pengurusan anda.",
      wrongWalletDescription:
        "Anda perlu bertukar ke dompet yang betul untuk menguruskan akaun ini. Sila tukar ke dompet yang betul untuk menguruskan akaun ini.",
      wrongWalletTitle: "Tukar ke dompet yang betul"
    },
    monetize: "Super Ikut",
    monetizePage: {
      amount: "Jumlah",
      enterValidAmount: "Masukkan jumlah yang sah",
      pageTitle: "Tetapan monetisasi",
      payableIn: "Boleh dibayar dalam {symbol}",
      superFollow: "Super Ikut",
      superFollowDescription:
        "Kenakan caj sekali {symbol} untuk pengikut baharu mengikuti anda.",
      superFollowRemoved: "Super Ikut dibuang",
      superFollowUpdated: "Super Follow dikemas kini"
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
        "Terima makluman apabila margin keselamatan pinjaman USDC anda mengecil.",
      loanAlertsFailed: "Tetapan ini tidak dapat disimpan. Cuba lagi.",
      loanAlertsTitle: "Amaran pinjaman",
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
    personalize: "Peribadikan",
    personalizePage: {
      accountAddress: "Alamat Akaun",
      accountUpdated: "Akaun dikemas kini",
      apply: "Guna",
      avatar: "Avatar",
      bio: "Bio",
      bioPlaceholder: "Beritahu kami tentang diri anda!",
      cancel: "Batal",
      changeAvatar: "Tukar foto profil",
      changeCover: "Tukar kulit",
      cover: "Kulit",
      coverOptimalSize: "Saiz optimum gambar kulit ialah",
      cropAvatar: "Pangkas gambar",
      cropCover: "Pangkas gambar kulit",
      cropHint: "Seret untuk mengubah kedudukan",
      dropToUpload: "Lepaskan untuk memuat naik",
      imageHint:
        "PNG, JPG, GIF atau WEBP · maks. 20 MB · seret imej ke foto atau kulit",
      imageTooLarge: "Saiz imej mestilah 20 MB atau kurang",
      imageUnsupported: "Pilih imej PNG, JPG, GIF atau WEBP",
      imageUploadFailed: "Imej tidak dapat dimuat naik. Cuba lagi.",
      imageUploading: "Memuat naik imej…",
      location: "Lokasi",
      locationPlaceholder: "Miami",
      name: "Nama",
      namePlaceholder: "Gavin",
      pageTitle: "Tetapan peribadikan",
      removeCover: "Buang kulit",
      title: "Peribadikan",
      unsavedChanges: "Ada perubahan yang belum disimpan",
      upload: "Muat naik",
      validation: {
        bioMax: "Bio tidak boleh melebihi 260 aksara",
        invalidWebsite: "Laman web tidak sah",
        locationMax: "Lokasi tidak boleh melebihi 100 aksara",
        nameMax: "Nama tidak boleh melebihi 100 aksara",
        nameSymbols: "Nama akaun tidak boleh mengandungi simbol terhad",
        xMax: "Pengendali X tidak boleh melebihi 100 aksara"
      },
      website: "Laman web",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "Zum"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Sesi",
    sessionsPage: {
      currentDevice: "Peranti ini",
      empty: "Anda tidak log masuk pada peranti lain!",
      expiresAt: "Tamat pada -",
      failedToLoad: "Gagal memuatkan sesi",
      lastAccessed: "Terakhir diakses -",
      origin: "Asal -",
      pageTitle: "Tetapan sesi",
      registered: "Didaftarkan -",
      revokeConfirmDescription:
        "Peranti ini akan dilog keluar dan perlu log masuk semula.",
      revokeConfirmTitle: "Batalkan sesi?",
      revokeCurrentConfirmDescription:
        "Ini sesi aktif anda. Membatalkannya akan melog keluar anda serta-merta.",
      revoked: "Sesi dibatalkan",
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
    title: "Tetapan",
    username: "Nama pengguna",
    usernamePage: {
      link: "Pautkan",
      linkConfirm:
        "Adakah anda pasti mahu memautkan nama pengguna ini ke akaun anda?",
      linkDescription:
        "Pautkan nama pengguna ke akaun anda untuk mempamerkannya secara awam, membolehkan orang lain mengenali dan berhubung dengan anda berdasarkan identiti dalam talian unik anda.",
      linkedTo: "Dipautkan ke",
      linkHeading: "Pautkan nama pengguna",
      linkSuccess: "Dipautkan",
      noUsernames: "Tiada nama pengguna ditemui untuk dipautkan!",
      pageTitle: "Tetapan nama pengguna",
      title: "Nama pengguna",
      unlinkDefaultHeading: "Nyahpaut nama pengguna lalai",
      unlinkDescription:
        "Menyahpaut nama pengguna lalai anda akan mengalih keluarnya daripada akaun anda, menghalang orang lain daripada mengenali dan berhubung dengan anda berdasarkan identiti dalam talian unik anda.",
      unlinkSuccess: "Dinyahpaut"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Tiada akaun ditemui"
    },
    alert: {
      block: {
        description: "Adakah anda pasti mahu menyekat {username}?",
        success: "Berjaya disekat",
        title: "Sekat Akaun"
      },
      deletePost: {
        confirm: "Padam",
        description:
          "Ini tidak boleh dibuat asal dan ia akan dialih keluar daripada akaun anda, garis masa mana-mana akaun yang mengikuti anda, dan daripada hasil carian Hey.",
        failed: "Gagal memadam siaran",
        success: "Siaran dipadam",
        title: "Padam Siaran?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Adakah anda pasti mahu membisukan {username}?",
        success: "Berjaya dibisukan",
        title: "Bisukan Akaun",
        unmuteDescription: "Adakah anda pasti mahu nyahbisukan {username}?",
        unmuteSuccess: "Berjaya dinyahbisukan"
      },
      unblock: {
        success: "Berjaya dinyahsekat"
      },
      unfollow: {
        description:
          "Siaran mereka tidak lagi dipaparkan dalam suapan Following anda.",
        title: "Nyahikut @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Lain",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Tambah artis",
      addCover: "Tambah kulit",
      addTitle: "Tambah tajuk",
      pause: "Jeda audio",
      play: "Main audio",
      validation: {
        invalidArtist: "Nama artis tidak sah",
        invalidCover: "Imej kulit tidak sah",
        invalidTitle: "Tajuk audio tidak sah"
      }
    },
    avatarAlt: "Avatar",
    chooseFile: "Pilih Fail",
    error: {
      copied: "Disalin",
      copyDetails: "Salin butiran ralat",
      description:
        "Sesuatu telah berlaku di pihak kami. Sila cuba segar semula halaman.",
      pageTitle: "500",
      refresh: "Segar semula",
      reportHint: "Laporkan ralat ini kepada pasukan Hey.",
      supportEmail: "support@hey.xyz",
      title: "Nampaknya sesuatu telah berlaku!"
    },
    feed: {
      scrollRestoreFailed: "Tidak dapat memulihkan kedudukan tatal"
    },
    followers: {
      failedToLoad: "Gagal memuatkan pengikut",
      failedToLoadFollowing: "Gagal memuatkan yang diikuti",
      failedToLoadMutual: "Gagal memuatkan pengikut bersama"
    },
    modal: {
      actions: {
        empty: "Tiada tindakan.",
        failedToLoad: "Gagal memuatkan tindakan"
      },
      deposit: "Tambah dana",
      dislikes: {
        empty: "Tiada tidak suka.",
        failedToLoad: "Gagal memuatkan tidak suka"
      },
      likes: {
        empty: "Tiada suka.",
        failedToLoad: "Gagal memuatkan suka"
      },
      pinPost: "Pin to profile",
      reportAccount: "Laporkan akaun",
      reportPost: "Laporkan Siaran",
      reposts: {
        empty: "Tiada repost.",
        failedToLoad: "Gagal memuatkan repost"
      },
      superFollow: "Super Ikut"
    },
    notFound: {
      accountMessage:
        "Tiada akaun menggunakan @{handle}. Semak nama pengguna dan cuba lagi.",
      accountSearch: "Cari akaun",
      accountTitle: "Kami tidak menemui akaun ini",
      goHome: "Pergi ke laman utama",
      message: "Halaman ini tidak dapat ditemui.",
      pageTitle: "404",
      redirecting: "Menuju laman utama dalam {seconds} saat",
      title: "Alamak, Sesat‽"
    },
    notLoggedIn: {
      message: "Log masuk untuk meneruskan",
      pageTitle: "Belum log masuk",
      title: "Anda belum log masuk"
    },
    post: {
      attachmentsPrepareFailed:
        "Sesuatu telah berlaku semasa menyediakan lampiran!",
      attachmentsUploadPartialFailed: "Beberapa lampiran gagal dimuat naik",
      audioSizeLimit: "Saiz audio mestilah kurang daripada {maxMb}MB",
      editedSuccess: "Siaran berjaya disunting!",
      editingFailed: "Penyuntingan siaran gagal",
      fileFormatNotAllowed: "Format fail tidak dibenarkan.",
      imageSizeLimit: "Saiz imej mestilah kurang daripada {maxMb}MB",
      stillProcessing:
        "Siaran masih diproses. Sila segar semula sebentar lagi.",
      uploadFailed: "Sesuatu telah berlaku semasa memuat naik!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Saiz video mestilah kurang daripada {maxMb}MB"
    },
    report: {
      description: "Penerangan",
      descriptionPlaceholder: "Sila berikan butiran tambahan",
      failed: "Gagal melaporkan",
      reason: {
        account: {
          impersonation: "Peniruan identiti",
          other: "Lain-lain",
          repetitiveSpam: "Spam berulang"
        },
        post: {
          animalAbuse: "Penderaan haiwan",
          directThreat: "Ancaman langsung",
          fakeEngagement: "Interaksi palsu",
          harassment: "Gangguan",
          hateSpeech: "Ucapan kebencian",
          impersonation: "Peniruan identiti",
          manipulationAlgo: "Manipulasi algoritma",
          misleading: "Kandungan mengelirukan",
          misuseHashtags: "Penyalahgunaan hashtag",
          nudity: "Ketelanjangan",
          offensive: "Kandungan menyinggung",
          repetitive: "Kandungan berulang",
          scam: "Penipuan",
          selfHarm: "Mencederakan diri",
          somethingElse: "Lain-lain",
          unauthorizedSale: "Jualan tanpa kebenaran",
          unrelated: "Kandungan tidak berkaitan",
          violence: "Keganasan"
        }
      },
      selectType: "Pilih jenis",
      submit: "Laporkan",
      successAccount: "Akaun dilaporkan",
      successPost: "Siaran dilaporkan",
      type: "Jenis",
      validation: {
        commentMax: "Komen tambahan tidak boleh melebihi 260 aksara"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Tiada pengguna yang sepadan",
      searching: "Searching…"
    },
    signupTitle: "Daftar",
    tip: {
      balance: "Baki:",
      enterValidAmount: "Masukkan jumlah tip yang sah",
      loginToTip: "Log masuk untuk Tip",
      submit: "Beri tip",
      submitAmount: "Tip {amount}",
      submitLabeled: "Beri tip {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Jumlah",
      bridgeBaseToLensGho: "Jambatan ke rangkaian Lens",
      continueAction: "Teruskan",
      deposit: "Deposit {amount} {symbol}",
      depositSuccessful: "Deposit berjaya",
      enterValidAmount: "Masukkan jumlah yang sah",
      insufficientWalletBalance:
        "Baki token tidak mencukupi dalam dompet bersambung anda di Lens.",
      sufficientLensBalance:
        "Akaun Lens anda mempunyai {symbol} yang mencukupi ({balance}). Anda boleh teruskan.",
      topUpAccount: "Tambah nilai akaun anda",
      transferFailed: "Pemindahan gagal"
    },
    ui: {
      search: "Cari"
    },
    video: {
      live: "SIARAN LANGSUNG",
      pause: "Jeda video",
      play: "Mainkan video",
      streamOffline: "Strim di luar talian",
      streamPrivate: "Strim peribadi"
    },
    wallet: {
      connectOrSwitch: "Sambung atau tukar ke dompet yang betul!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Claim ini menambah bonus +7 HP",
        cardAria: "Buka kad HP harian",
        claimableBonusHint: "Claim ini menambah bonus +7 HP",
        claimableHint: "{remaining} claim lagi menuju bonus +7 HP",
        claimableHintOne: "Claim terakhir sebelum bonus +7 HP",
        claimableTitle: "+{hp} HP menanti anda",
        claimButton: "Tuntut +{hp} HP",
        claimedTitle: "+{hp} HP diperoleh!",
        claimReady: "Sedia untuk dituntut",
        completedSubtitle: "Kad baharu bermula esok",
        completedTitle: "+{hp} HP! Kad selesai",
        composeButton: "Cipta siaran",
        excludedSubtitle: "Akaun ini dikecualikan daripada ganjaran HP.",
        excludedTitle: "HP harian tidak tersedia",
        nextClaimIn: "Claim seterusnya dalam {hours} j {minutes} m",
        nextClaimInClock: "Claim seterusnya dalam {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Claim seterusnya dalam {minutes}:{seconds}",
        nextHint: "{remaining} claim lagi menuju bonus +7 HP",
        notEligibleSubtitle:
          "Siaran, komen, repost, petikan dan dagangan saham: setiap satu +{hp} HP, sehingga {max} HP sehari",
        notEligibleTitle: "Selesaikan satu tugasan hari ini",
        progress: "{progress}/7",
        stampBonus: "Bonus claim 7",
        stampEmpty: "Claim {step} kosong",
        stampFilled: "Claim {step} selesai",
        stampNext: "Claim {step} seterusnya",
        summary: "{progress}/7 claim, +{hp} HP diperoleh pada kad ini",
        todayTitle: "HP hari ini sudah dituntut",
        tomorrowBonus: "Esok +{hp} HP bonus",
        tomorrowReward: "Esok +{hp} HP",
        topUpHint: "Tugasan baharu selesai. Tambahkan pada tuntutan hari ini",
        topUpSubtitle: "Ditambah pada tuntutan hari ini",
        unavailableSubtitle:
          "Kami akan mencuba semula secara automatik. Cuba lagi sebentar.",
        unavailableTitle: "HP harian tidak tersedia sekarang"
      },
      claimedTitle: "+{hp} HP harian dituntut",
      claiming: "Menuntut...",
      cta: "Tuntut +{hp} HP",
      description:
        "Tugasan anda memperoleh +{hp} HP hari ini. Tuntut sebelum 00:00 UTC.",
      error: "HP tidak dapat dituntut",
      excludedDescription:
        "Akaun ini dikecualikan daripada ganjaran HP, jadi HP harian tidak tersedia.",
      ineligibleDescription:
        "Setiap tugasan memberi +{hp} HP: siaran, komen, repost, petikan dan dagangan saham. Sehingga {max} HP sehari.",
      maxedTitle: "Semua tugasan selesai: +{hp} HP hari ini",
      moreTasksHint: "Selesaikan tugasan yang tinggal untuk +{hp} HP lagi",
      resetAt: "Set semula pada {time}",
      success: "+{hp} HP ditambah ke akaun anda",
      tasks: {
        aria: "Tugasan HP hari ini",
        claimed: "Dituntut",
        comment: "Komen",
        heading: "Tugasan hari ini",
        post: "Siaran",
        quote: "Petikan",
        ready: "Sedia dituntut",
        repost: "Siar semula",
        reward: "+{hp} HP",
        stockTrade: "Dagangkan saham",
        todo: "Belum selesai"
      },
      title: "Hey Points harian",
      todayTotal: "Hari ini {hp}/{max} HP",
      topUpDescription:
        "Tugasan baharu memperoleh +{hp} HP lagi. Tambahkan pada tuntutan hari ini.",
      ultraNudge: "Pilih Ultra: 2 HP setiap tugasan, sehingga 10 HP sehari",
      unavailableDescription:
        "HP harian anda tidak dapat disemak sekarang. Ia akan dicuba semula secara automatik."
    },
    julyLeaderboard: {
      cta: "Lihat papan pendahulu",
      description:
        "20 pencipta aktif Basic, Pro dan Ultra dengan bahagian pengarang terbanyak menerima ganjaran GHO bulanan. Lihat papan pendahulu.",
      prize: "Ganjaran GHO bulanan",
      title: "Anugerah pencipta"
    },
    platformStats: {
      posts: "Kiriman dilihat",
      title: "Hey sepanjang masa",
      views: "Tontonan"
    },
    popularCommunities: {
      memberPlural: "{count} ahli",
      memberSingular: "{count} ahli",
      showMore: "Lihat semua",
      title: "Komuniti popular"
    },
    postAuthor: {
      title: "Penulis"
    },
    premium: {
      description:
        "Dikenali melalui lencana anda, dan siaran anda lebih kerap dilihat.",
      featureBadge:
        "Lencana pengesahan berwarna di profil, siaran, dan sebutan",
      featureSupport: "Sokong Hey dan tonjol dalam setiap perbualan",
      learnMore: "Lihat pelan",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Naik taraf ke Ultra",
        description: "Kedudukan teratas, 2× HP harian, dan lencana Ultra.",
        featureBadge: "Lencana Ultra berwarna di profil, siaran, dan sebutan",
        featureEnterprise: "Ideal untuk pasukan dan perniagaan",
        title: "Naik taraf ke Ultra"
      },
      upgradeLabel: "Naik taraf",
      upgradePro: {
        cta: "Naik taraf ke Pro",
        description: "Muncul lebih awal dalam Siapa untuk Diikuti.",
        featureBadge: "Lencana Pro berwarna di profil, siaran, dan sebutan",
        title: "Naik taraf ke Pro"
      }
    },
    searchPlaceholder: "Cari…",
    socialPayment: {
      description:
        "Dengan Hey Social Payment, komen, repost dan petikan pada siaran anda dicaj dalam GHO; bahagian setiap yuran dikreditkan kepada anda.",
      eyebrow: "Perkongsian hasil",
      featureComments: "Bahagian hasil daripada komen, repost dan petikan",
      featureOnChain:
        "Yuran dikenakan on-chain mengikut peraturan Hey Social Payment",
      featureReposts: "Pendapatan daripada repost dan petikan siaran anda",
      learnMore: "Pembayaran Sosial",
      title: "Jana dari kandungan anda"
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
      empty: "Tiada cadangan buat masa ini.",
      loadRecommendationsFailed: "Gagal memuatkan cadangan",
      loadSuggestionsFailed: "Gagal memuatkan cadangan",
      showMore: "Lihat semua",
      suggestedForYou: "Dicadangkan untuk anda",
      title: "Siapa untuk Diikuti"
    }
  },
  stock: {
    actions: {
      announced: "Diumumkan",
      applied: "Dilaksanakan",
      dividend: "Dividen tunai",
      effectiveDate: "Berkuat kuasa {date}",
      exDate: "Tarikh ex {date}",
      holderGainDividend:
        "Dividen terakhir dilabur semula dan menambah {amount} saham pada kedudukan anda.",
      holderGainSplit:
        "Pecahan saham menambah {amount} saham pada kedudukan anda.",
      note: "Dividen dilabur semula secara automatik selepas cukai dan yuran. Baki token anda kekal; setiap token kini mewakili lebih banyak saham.",
      other: "Tindakan korporat",
      paymentDate: "Dibayar {date}",
      perShare: "{value} sesaham",
      reverseSplit: "Pecahan songsang {to}:{from}",
      shareGrowth: "{value} saham setiap token",
      showAll: "Tunjuk semua",
      showLess: "Tunjuk kurang",
      split: "Pecahan saham {to}:{from}",
      title: "Dividen & pecahan saham",
      txAria: "Lihat transaksi di BaseScan (dibuka dalam tab baharu)"
    },
    browse: {
      amount: "{amount} unit",
      assetClassStocks: "Saham",
      avgCost: "Kos purata {value}",
      avgCostShort: "Purata",
      balancesLoading: "Membaca baki anda di Base…",
      breakdownByAssetClass: "Mengikut kelas aset",
      breakdownByStock: "Mengikut saham",
      chartNoData: "Tiada data carta",
      contract: "Kontrak",
      costBasis: "Kos {value}",
      csvExported: "CSV dimuat turun",
      dayChange: "24 jam",
      etfCategoryAll: "Semua ETF",
      etfCategoryAria: "Kategori ETF",
      etfCategoryCommodities: "Komoditi",
      etfCategoryCrypto: "Kripto",
      etfCategoryEquities: "Ekuiti",
      etfCategoryTreasuries: "Bon",
      etfEmpty: "Tiada ETF bertoken yang sepadan dengan penapis ini.",
      exportCsv: "Eksport CSV",
      hideAmounts: "Sembunyikan jumlah",
      howItWorks: "Bagaimana ia berfungsi?",
      introAddFunds: "Tambah USDC di Base",
      introCompliance: "Tidak tersedia untuk warga AS.",
      introPointPrice:
        "Setiap token mengikut harga saham sebenar, termasuk pecahan saham dan dividen.",
      introPointTrade:
        "Beli dan jual dengan USDC dalam beberapa saat, terus dari Hey.",
      introPointWallet:
        "Token berada dalam dompet anda sendiri; Hey tidak menyimpannya.",
      ledgerTitle: "Kedudukan & CSV",
      marketClosed: "Pasaran AS ditutup",
      marketOpen: "Pasaran AS dibuka",
      othersList: "Lain-lain · {count} saham",
      pnlDownload: "Muat turun",
      pnlNet: "Jumlah untung/rugi",
      pnlPartial:
        "Sesetengah saham tiada harga beli yang diketahui (diterima atau dibeli di luar sejarah), jadi tidak dikira.",
      pnlRealized: "Daripada jualan",
      pnlShare: "Kongsi kad untung/rugi",
      pnlShareDialogTitle: "Kad untung/rugi",
      pnlShowAmounts: "Tunjukkan jumlah",
      pnlSyncing: "Membaca sejarah dagangan anda…",
      pnlUntracked: "Kos tidak diketahui untuk {count}",
      portfolio7d: "7H",
      positionTitle: "Kedudukan anda",
      rowPnlLabel: "Jumlah",
      sectorAi: "AI & Cip",
      sectorCrypto: "Kripto",
      sectorEnergy: "Tenaga",
      sectorFinance: "Kewangan",
      sectorHealthcare: "Kesihatan",
      sectorTech: "Teknologi",
      sortAria: "Isih",
      sortAToZ: "A hingga Z",
      sortChange: "Perubahan 24 jam",
      sortHighFirst: "tertinggi dahulu",
      sortLowFirst: "terendah dahulu",
      sortName: "A–Z",
      sortPnl: "Untung/Rugi",
      sortPopular: "Popular",
      sortPrice: "Harga",
      sortValue: "Nilai",
      sortZToA: "Z hingga A",
      tabAll: "Semua saham",
      tabEtfs: "ETF",
      tabPositions: "Kedudukan saya",
      tabsAria: "Senarai saham",
      tabTradable: "Boleh dibeli di Hey",
      tabWatchlist: "Senarai pantau",
      tokenInfo: "Butiran token",
      tradableEmpty:
        "Senarai ini masih disediakan. Semak semula dalam seminit.",
      unpricedHint:
        "Saham ini belum ada harga, jadi ia tidak dikira dalam jumlah.",
      watchlistAdd: "Tambah ke senarai pantau",
      watchlistEmpty:
        "Senarai pantau anda kosong. Ketik bintang pada halaman saham untuk menambahnya.",
      watchlistRemove: "Buang daripada senarai pantau"
    },
    detailTitle: "Harga dan carta {name} ({symbol})",
    empty: "Tiada saham ter-token tersedia di Base buat masa ini.",
    error: "Baki saham anda tidak dapat dimuatkan. Cuba lagi kemudian.",
    holdings: "Baki saham anda (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Memuatkan baki saham…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} tiada harga",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Di Base ia diniagakan {percent} melebihi nilai saham",
      below: "Di Base ia diniagakan {percent} kurang daripada nilai saham",
      hint: "Membandingkan harga dagangan token di Base dengan harga saham itu sendiri.",
      inLine: "Di Base ia diniagakan sejajar dengan nilai saham"
    },
    pricing: "Menunggu harga…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Julat hari ini",
      liquidity: "Kecairan pool di Base",
      previousClose: "Harga tutup sebelumnya",
      source: "Data saham: Yahoo Finance. Data pool: GeckoTerminal.",
      title: "Statistik utama",
      volume: "Volum 24 jam di Base",
      yearRange: "Julat 52 minggu"
    },

    whatIf: {
      amountAria: "Jumlah",
      note: "Berdasarkan harga lalu. Bukan jaminan masa depan.",
      pickAria: "Pilih syarikat",
      sentence:
        "Jika anda meletakkan {amount} dalam {name} {period}, hari ini nilainya",
      share: "Kongsi",
      title: "Bagaimana jika anda beli dahulu?"
    }
  },
  stockLoan: {
    add: "Tambah",
    addAmount: "Tambah {amount} {symbol}",
    addHint: "Menambahnya meluaskan margin keselamatan anda",
    borrowNeedsMore: "Tambah cagaran dahulu",
    borrowTab: "Pinjam",
    cardFigure: "Dengan saham anda, hingga",
    cardInvite:
      "Cagarkan salah satu saham ini dan dapatkan hingga {percent} nilainya dalam USDC. Saham itu kekal milik anda.",
    cardRate: "Faedah {percent} setahun",
    changed: "Harga atau syarat baru sahaja berubah. Semak semula jumlahnya.",
    collateral: "Cagaran anda",
    collateralAdded: "Cagaran ditambah",
    collateralKept:
      "Saham cagaran tidak boleh dijual, tetapi masih dikira dalam portfolio anda.",
    collateralNote: "{amount} sebagai cagaran",
    collateralRemoved: "Saham telah kembali ke dompet anda",
    collateralTab: "Cagaran",
    collateralTag: "cagaran",
    connect: "Sambungkan dompet untuk meneruskan.",
    done: "Selesai",
    filter: "Boleh jadi cagaran",
    freeInPool: "Tersedia dalam kumpulan",
    getUsdc: "Dapatkan {amount} USDC",
    getUsdcIdle: "Dapatkan USDC",
    howCollateral:
      "Anda mencagarkan saham anda. Ia kekal milik anda dan terus dikira dalam portfolio anda.",
    howRepay:
      "Bayar bila-bila masa, tiada tarikh akhir. Saham anda kembali selepas pinjaman selesai.",
    howRisk:
      "Hey mengekalkan anda dalam had selamat: tiada yang dijual sehingga saham anda hilang kira-kira satu pertiga nilainya. Di bawah itu, sebahagian dijual untuk menampung pinjaman.",
    howUsdc:
      "USDC sampai ke dompet anda dalam beberapa saat. Faedahnya {percent} setahun dan boleh berubah.",
    inWallet: "{amount} dalam dompet anda",
    keepsShares: "Kekal milik anda",
    lendAmount: "Deposit {amount} USDC",
    lendBalance: "USDC yang anda pinjamkan",
    lendDone: "USDC didepositkan",
    lendNote:
      "USDC anda dipinjamkan kepada orang yang mencagarkan saham. Untuk mengeluarkannya, perlu ada USDC yang tersedia dalam kumpulan.",
    lendOffer: "Jana hasil daripada USDC anda",
    lendPowered: "USDC anda didepositkan ke Aave V4.",
    lendRate: "{percent} setahun",
    lendTab: "Deposit",
    loan: "Pinjaman USDC anda",
    loanLeft: "Baki pinjaman",
    lockedEmpty: "Tiada USDC untuk dipinjam buat masa ini",
    lockedFull: "Had cagaran sudah penuh",
    lockedPaused: "Dijeda buat sementara",
    manageCollateral: "Urus cagaran",
    marketUnavailable: "Syarat pinjaman tidak dapat dimuatkan.",
    needBody:
      "Selepas memilikinya, cagarkan di sini dan dapatkan hingga {percent} nilainya dalam USDC. Saham itu kekal milik anda.",
    needMore: "Anda perlukan sedikit lagi {symbol}",
    needOne: "Anda perlukan salah satu saham ini dahulu",
    needStock: "Anda perlukan {symbol} dahulu",
    netValue: "Selepas ditolak pinjaman {value}",
    noDebt: "Tiada hutang",
    noDueDate: "Tiada tarikh akhir",
    notCollateral: "Tidak digunakan sebagai cagaran",
    noteBody: "Hingga {percent} nilainya dalam USDC, tanpa menjual",
    noteTitle: "Boleh jadi cagaran",
    nothingToAdd: "Anda tiada saham lain yang boleh jadi cagaran.",
    offer: "Dapatkan USDC tanpa menjual",
    overLimit: "Had selamat ialah {value} USDC.",
    payAmount: "Bayar {amount} USDC",
    payIdle: "Bayar balik",
    payOff: "Langsaikan pinjaman",
    penalty: "Penalti jika dijual",
    pickAmount: "Pilih jumlah",
    pickHint:
      "Selepas anda memilih jumlah, di sini ditunjukkan sejauh mana harga boleh jatuh.",
    powered: "Pinjaman ini daripada Aave V4.",
    priceFrozen:
      "Bursa ditutup dan dibuka {time}. Harga boleh melonjak ketika itu, jadi tinggalkan sedikit ruang.",
    putUp: "Beri cagaran",
    readError: "Saham cagaran anda tidak dapat dibaca, jadi ia tiada di sini.",
    receivedTitle: "USDC sudah ada dalam dompet anda",
    removable: "Boleh dikeluarkan sehingga {amount}",
    remove: "Keluarkan",
    removeAmount: "Keluarkan {amount} {symbol}",
    repaid: "Bayaran diterima",
    repaidAll: "Pinjaman anda telah langsai",
    repayTab: "Bayar balik",
    returned: "Kembali ke dompet anda",
    safety: "Margin keselamatan",
    safetyFixAdd:
      "Bayar {usdc} USDC atau tambah {amount} {symbol} untuk kembali selamat.",
    safetyFixPay: "Bayar {usdc} USDC untuk kembali selamat.",
    salePrice: "Harga jualan",
    saleValue: "Nilai jualan",
    sellLocked:
      "{amount} saham anda menjadi cagaran. Keluarkannya dahulu untuk menjual.",
    stateRisk: "Berisiko",
    stateSafe: "Selamat",
    stateWarn: "Awas",
    stepApprove: "Beri kebenaran",
    stepBorrow: "Dapatkan USDC",
    stepCollateral: "Letak cagaran",
    stepDone: "Selesai",
    stepFailed:
      "Langkah ini tidak berjaya. Anda boleh mencuba lagi dengan selamat.",
    stepLend: "Deposit USDC",
    stepRepay: "Bayar balik",
    stepUnlend: "Keluarkan USDC",
    stepWithdraw: "Ambil semula saham",
    tabsAria: "Tindakan pinjaman",
    takeBack: "Ambil semula saham saya",
    takeBackHint: "Semua cagaran, selepas pinjaman langsai",
    today: "Hari ini",
    unlendAmount: "Keluarkan {amount} USDC",
    unlendDone: "USDC telah kembali ke dompet anda",
    unlendTab: "Keluarkan",
    upTo: "Sehingga {value}",
    useOther: "Guna {symbol} sebagai ganti",
    willSell:
      "Jika {symbol} jatuh {percent}, sebahagian saham anda dijual untuk menampung pinjaman.",
    willSellAll:
      "Jika jumlah nilai cagaran anda jatuh {percent}, sebahagiannya dijual untuk menampung pinjaman.",
    yearlyInterest: "Faedah tahunan",
    yearlyInterestVariable: "Faedah tahunan (berubah-ubah)",
    yearlyYield: "Hasil tahunan (berubah-ubah)",
    youDeposit: "Anda deposit",
    youPay: "Anda bayar",
    youWithdraw: "Anda keluarkan"
  },
  tokenizedStock: {
    buy: "Beli {symbol}",
    cardAria: "Kad saham ter-token {symbol}",
    cardsLabel: "Kad saham dalam siaran ini",
    chartLoading: "Memuatkan carta harga.",
    chartSummary: "Carta harga {symbol} sepanjang {range}, {from} hingga {to}",
    chartUnavailable: "Belum ada sejarah harga untuk saham ini.",
    complianceLink: "Ketahui lebih lanjut",
    disclaimer:
      "Tidak ditawarkan kepada orang Amerika Syarikat (Regulation S).",
    lastClose: "Pasaran tutup · harga tutup terakhir {time}",
    priceUnavailable: "Belum ada harga",
    priceUnavailableBody:
      "Harga untuk {name} belum diterbitkan. Ia akan dipaparkan di sini sebaik sahaja ada.",
    range: {
      "1D": "1 hari",
      "1M": "1 bulan",
      "1Y": "1 tahun",
      "5D": "5 hari",
      "5Y": "5 tahun",
      "6M": "6 bulan",
      MAX: "Maks",
      YTD: "Tahun hingga kini"
    },
    rangeAria: "Julat carta",
    sell: "Jual",
    staleNotice: "Harga ini mungkin tidak terkini.",
    totalSupply: "Jumlah bekalan {value}",
    trade: {
      addFunds: "Tambah {symbol}",
      approvalDoneSwapFailed:
        "Kelulusan berjaya tetapi dagangan gagal. Selamat untuk cuba lagi.",
      balanceLabel: "Baki {value} {symbol}",
      balanceUnavailable: "Baki tidak tersedia",
      bestQuoteLabel: "Sebut harga terbaik",
      buyAria: "Beli {symbol} di Hey pada Base",
      buyTab: "Beli",
      cashAssetAria: "Aset untuk bayar atau terima",
      confirmInWallet:
        "Sahkan dalam wallet anda. Ini mungkin mengambil masa sebentar.",
      connectWallet: "Sambungkan dompet",
      fundingLink: "Tambah dana di Base",
      insufficientGas:
        "Simpan sedikit ETH di Base untuk membayar fi rangkaian.",
      insufficientToken: "Tidak cukup {symbol} di Base.",
      maxButton: "Maks",
      noPriceShort: "Menunggu harga",
      priceImpactLabel: "Kesan harga",
      progressLabel: "Kemajuan dagangan",
      quickAmountsAria: "Jumlah pantas",
      quoteFailed:
        "Tiada harga untuk jumlah ini. Cuba jumlah yang lebih kecil.",
      quoteNoLiquidity: "Saham ini belum boleh dibeli atau dijual di Base.",
      receiptTitle: "Dagangan disahkan",
      receiveValueUsd: "≈ {value}",
      sellAria: "Jual {symbol} di Hey pada Base",
      sellTab: "Jual",
      shallowPoolNotice:
        "Saham ini jarang didagangkan di Base, jadi dagangan ini berbeza {percent} daripada harga pasaran. Yang anda terima ialah jumlah di atas.",
      shareTrade: "Kongsi",
      sideAria: "Arah dagangan",
      tradingUnavailable: "Dagangan tidak tersedia buat masa ini.",
      tradingUnavailableShort: "Tidak tersedia",
      transfersPaused: "Dagangan saham ini dijeda.",
      transfersPausedShort: "Dijeda",
      unitPriceLabel: "Harga",
      viewTransaction: "Lihat transaksi",
      waitingForPrice:
        "Beli dan jual diaktifkan secara automatik sebaik sahaja harga diterbitkan.",
      youPay: "Anda bayar",
      youReceive: "Anda terima"
    },
    updatedAt: "Kemas kini terakhir {time}"
  },
  wallet: {
    activity: {
      empty: "Belum ada bayaran. Siaran pertama anda boleh mengubahnya.",
      loadError: "Pendapatan tidak dapat dimuatkan. Cuba lagi nanti.",
      loadMore: "Lihat hari terdahulu",
      retry: "Cuba lagi",
      viewOnExplorer: "Lihat di explorer"
    },
    addressCopied: "Alamat akaun Lens disalin",
    addressCopyFailed: "Gagal menyalin alamat",
    balance: "Baki",
    bridge: "Bridge",
    bridgeNote: "Rangkaian lain",
    copyAddressLabel: "Salin alamat akaun Lens",
    deposit: {
      title: "Tambah dana"
    },
    depositNote: "Tambah wang",
    earnings: "Pendapatan anda",
    earningsNote:
      "Anda dibayar apabila siaran anda disukai, dibalas dan dikongsi.",
    lastWeek: "7 hari lepas",
    lensAccount: "Akaun Lens",
    lensOnly: "Hantar ke alamat ini hanya di rangkaian Lens.",
    notLoggedIn: {
      pageTitle: "Dompet"
    },
    paymentCount: "{count} bayaran",
    paymentCountOne: "{count} bayaran",
    payments: "Bayaran",
    showAllPayments: "Lihat semua {count}",
    stocksNote: "Beli, jual dan pinjam bercagarkannya",
    title: "Dompet",
    withdraw: {
      amountExceedsBalance: "Jumlah melebihi baki",
      available: "Tersedia: {amount} {symbol}",
      connectOwnerHint: "Sambung dompet yang memiliki akaun Lens ini",
      insufficientFunds: "Dana tidak mencukupi",
      kept: "Disimpan untuk yuran rangkaian",
      title: "Keluarkan",
      withdrawalFailed: "Pengeluaran gagal",
      withdrawalSuccessful: "Pengeluaran berjaya"
    },
    withdrawNote: "Ke dompet anda"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Mahu terima pemberitahuan suka, komen, ikutan dan tip semasa Hey ditutup?",
    promptTitle: "Turn on notifications?"
  }
};

export default ms;
