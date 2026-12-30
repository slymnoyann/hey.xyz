import type en from "./en";

const uk: typeof en = {
  account: {
    accountOfAria: "Обліковий запис {name}",
    blockedByMe: "Ви заблокували {username}",
    blockedMe: "{username} заблокував(ла) вас",
    deleted: "Акаунт видалено",
    deletedAccountName: "Видалений обліковий запис",
    editAccount: "Редагувати акаунт",
    editAccountShort: "Редагувати акаунт",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Приєднуйся до Hey, щоб стежити за @{name}",
        message: "Стеж, щоб бачити їхні нові дописи у своїй стрічці.",
        title: "Дописи"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Шукати дописи цього акаунта",
      searchEmpty: "Немає дописів за запитом",
      searchPlaceholder: "Шукати дописи"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} і ще {count}",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Підписки",
    followShort: "Підписатися",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Створені спільноти"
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
    otherLensAccounts: "Інші облікові записи Lens",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Покращити",
    sendGiftUltra: "Надіслати Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "та",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Закрити",
      comments: "коментарі",
      detailsIntro:
        "Ці баланси накопичуються в блокчейні, коли інші використовують платні дії з цим контентом, такі як",
      detailsOutro:
        ", як налаштовано в додатку. Цифри зчитуються з протоколу і носять інформаційний характер; вони не представляють кошти у вашому підключеному гаманці.",
      openEarningsAria: "Відкрити пояснення доходів від соціальних платежів",
      openPostEarningsAria:
        "Відкрити пояснення доходів від соціальних платежів для цього поста",
      postSummaryOther:
        "Автор цього поста накопичив {amount} від комісій за соціальні платежі для цієї публікації на Hey.",
      postSummaryOwner:
        "Ви заробили {amount} на цьому пості від комісій за соціальні платежі на Hey.",
      quotes: "цитування",
      reposts: "репости (дзеркала)",
      summaryOther:
        "Цей акаунт заробив загалом {amount} на Hey від комісій за соціальні платежі, пов'язаних з його публікаціями.",
      summaryOwner:
        "Ви заробили загалом {amount} на Hey від комісій за соціальні платежі, пов'язаних з вашими публікаціями.",
      title: "Доходи від соціальних платежів",
      tooltip:
        "Всього {symbol} від комісій за соціальні платежі ({amount}). Натисніть для деталей."
    },
    superFollowShort: "Супер-підписка",
    unfollow: "Відписатися",
    unfollowShort: "Відписатися",
    viewCover: "Переглянути обкладинку"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "Змінити акаунт можна пізніше в меню профілю.",
    chooseAccountTitle: "З якого акаунта входити?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Приєднуйся до Hey, щоб зберегти цей допис",
      commentTitle: "Приєднуйся до Hey, щоб відповісти на цей допис",
      followTitle: "Приєднуйся до Hey, щоб стежити за @{name}",
      likeTitle: "Приєднуйся до Hey, щоб вподобати цей допис",
      postTitle: "Приєднуйся до Hey, щоб публікувати",
      quoteTitle: "Приєднуйся до Hey, щоб цитувати цей допис",
      repostTitle: "Приєднуйся до Hey, щоб зробити репост",
      tipTitle: "Приєднуйся до Hey, щоб надіслати чайові",
      willFinish: "Увійди, і ми все зробимо за тебе."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Вже є акаунт? Увійти",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} може стати вашим",
      backToUsername: "Back to username",
      checking: "Перевіряємо…",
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
      requirements: "Безкоштовно · Потрібен гаманець · Близько хвилини",
      stepDone: "Готово",
      stepUsername: "Ім'я користувача",
      stepWallet: "Гаманець",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Спробуйте один із них:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules: "{min}–{max} символів, малі літери, цифри та підкреслення",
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
      cancelRequest: "Скасувати",
      confirmBody:
        "Після підтвердження поверніться до Hey. Решта відбудеться автоматично.",
      confirmTitle: "Підтвердьте в {name}",
      metaMaskBrowser: "Відкрити в браузері MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Відкрити {name}",
      sendingTitle: "Надсилаємо запит до гаманця…",
      walletApp: "гаманець",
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
      breadcrumb: "Навігаційний ланцюжок",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Відкриває редактор допису",
      dismiss: "Закрити",
      imageCredit: "Авторство зображення",
      imagePosition: "{current} з {total}",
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
      superFollow: "Супер-підписка",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Буфер обміну недоступний у цьому браузері",
    conjunction: {
      and: "and"
    },
    copyFailed: "Не вдалося скопіювати",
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
        "На цій сторінці сталася помилка. Оновіть її, щоб продовжити.",
      chainSerializerUnavailable: "Серіалізатор транзакцій мережі недоступний",
      checkConnection: "Перевірте зʼєднання й спробуйте ще раз.",
      gmNotSupportedOnNetwork: "GM не підтримується в цій мережі.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Введіть дійсну адресу гаманця.",
      invalidSessionSigner: "Недійсна адреса підписанта сесії",
      signlessSessionMissing:
        "Ключ сесії тихої публікації відсутній. Завершіть налаштування, щоб продовжити.",
      signlessSessionNotRegistered:
        "Ключ сесії тихої публікації не зареєстровано як менеджер облікового запису.",
      signlessSessionUnhealthy:
        "Тиха публікація налаштована не повністю. Завершіть налаштування, щоб продовжити.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Сервіс тимчасово недоступний. Будь ласка, спробуйте трохи пізніше.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Непідтримувана мережа",
      uploadToIpfsFailed: "Не вдалося завантажити в IPFS",
      walletAccountRequired: "Потрібен акаунт гаманця",
      walletNotConnected: "Гаманець не підключено"
    },
    giphyAlt: "Giphy",
    goBack: "Go back",
    lensLogoAlt: "Lens Logo",
    loader: {
      editingPost: "Editing post…",
      loadingManagedAccounts: "Loading accounts managed by you…",
      loadingSuperFollow: "Loading Super follow",
      searchingUsers: "Searching users"
    },
    meta: {
      defaultDescription:
        "Hey: децентралізований додаток соціальних мереж, де користувачі публікують дописи, взаємодіють і заробляють через соціальні платежі на бездозвільному ончейн-соціальному графі.",
      defaultTitle: "Hey: децентралізовані соціальні мережі"
    },
    network: {
      backOnline: "Знову онлайн. Оновлюємо…",
      offline: "Немає з'єднання. Стрічки оновляться, щойно зв'язок повернеться."
    },
    reels: {
      backToStart: "На початок",
      commentsTitle: "Коментарі",
      hideControls: "Сховати елементи керування",
      loadingMore: "Завантаження…",
      loadMoreComments: "Показати ще коментарі",
      open: "Відкрити Reels",
      playbackSpeed: "Швидкість відтворення",
      resetZoom: "Скинути",
      showControls: "Показати елементи керування",
      swipeUpHint: "Проведіть вгору для наступного",
      title: "Reels",
      unmute: "Увімкнути звук",
      videoLoadFailed: "Не вдалося завантажити відео",
      writeReply: "Написати відповідь…"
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
        "Не закривайте цю вкладку. Зачекайте трохи і натисніть Повторити.",
      noActiveConnection: "Активне підключення гаманця не знайдено.",
      socialPaymentDisconnected:
        "Крок оплати комісії не завершено. Спробуйте ще раз."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Відкрийте для себе учасників, на яких можна підписатися.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Код вбудовування скопійовано!",
    codeHeading: "Код вбудовування",
    copyCode: "Копіювати код",
    intro:
      "Вбудовуйте публічні дописи Hey на сайт за допомогою легкого віджета. Вставте посилання на допис нижче для попереднього перегляду або скопіюйте код із меню «Поділитися».",
    linkDefaultHint:
      "Посилання ще немає, тому показано приклад допису за замовчуванням.",
    linkHeading: "Посилання на допис",
    linkInvalid: "Вставте коректне посилання на допис hey.xyz.",
    linkLabel: "URL допису Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Вбудовувати можна лише публічні дописи без обмежень. Видалені або лише для підписників показують стан недоступності.",
    pageTitle: "Вбудовування дописів",
    previewHeading: "Попередній перегляд",
    title: "Вбудовування дописів"
  },
  experience: {
    authors: "Авторів за 7 днів",
    checkStatus: "Перевірити стан",
    dailyIncluded:
      "Щоденні отримані HP теж враховуються. Сьома позначка додає 7 HP один раз, зокрема для Ultra.",
    discuss: "Обговорення",
    eligible: "Перші {rank} активних учасників ({tiers}) за HP отримують GHO.",
    finished: "Завершено",
    hpSplit:
      "Завдання +{earned} HP · Отримано {taskHp} HP · Доступно {claimable} HP",
    interests: "Виберіть до 3 інтересів",
    invalidSlippage: "Введіть більше 0 і менше 100% (до 2 десяткових знаків)",
    joinHint: "Увійдіть, прочитайте правила та підтвердьте вступ.",
    latest: "Остання активність",
    skip: "Пропустити",
    today: "Сьогодні +{total} HP",
    tomorrowCap: "Завтра до {max} HP за завдання",
    unconfirmed:
      "Ще не підтверджено. Перевірте стан перед повторною відправкою."
  },
  footer: {
    developer: "Розробник",
    embed: "Вбудувати",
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
      changePhoto: "Змінити фото спільноти",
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
      dismiss: "Закрити",
      title: "Приєднуйся до Hey"
    },
    composer: {
      cta: "Приєднуйся до Hey",
      description: "Ділися думками, став лайки й відповідай.",
      title: "Що відбувається?"
    },
    connectPrompt:
      "Дивись, на кого можна підписатися. Натисни «Підписатися», щоб приєднатися до Hey і зібрати свою стрічку.",
    followProfile: "Приєднуйся до Hey, щоб стежити за @{name}",
    join: {
      description: "Став лайки, відповідай і заробляй GHO на своїх дописах.",
      login: "Увійти",
      signup: "Створити акаунт",
      title: "Приєднуйся до Hey"
    },
    loggedOut: "Ти вийшов з акаунта.",
    replyPrompt: "Увійди, щоб відповісти",
    walls: {
      analytics: {
        points:
          "Дивіться, скільки разів переглядали ваші дописи · Знайдіть найкращий день і годину · Стежте за залученістю",
        title: "Приєднуйтесь до Hey, щоб бачити аналітику"
      },
      bookmarks: {
        points:
          "Зберігай дописи на потім · Тримай їх приватними · Читай на будь-якому пристрої",
        title: "Приєднуйся до Hey, щоб бачити збережене"
      },
      groups: {
        points:
          "Усі спільноти в одному місці · Публікуйте для учасників · Керуйте групою",
        title: "Приєднуйтеся до Hey, щоб бачити свої спільноти"
      },
      notifications: {
        points:
          "Дивись, хто вподобав і відповів · Підписуйся у відповідь на нових підписників · Не пропусти чайові",
        title: "Приєднуйся до Hey, щоб бачити сповіщення"
      },
      settings: {
        points:
          "Керуй, хто може відповідати · Приховуй слова й акаунти · Керуй гаманцем",
        title: "Приєднуйся до Hey, щоб відкрити налаштування"
      },
      wallet: {
        points: "Дивись баланс GHO · Відстежуй заробіток · Поповнюй і виводь",
        title: "Приєднуйся до Hey, щоб відкрити гаманець"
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
        none: "Без попередження",
        noneDescription: "Показувати цей допис у стрічках як зазвичай",
        nsfw: "NSFW",
        nsfwDescription: "Контент для дорослих або недоречний на роботі",
        sensitive: "Чутливий",
        sensitiveDescription: "Тривожний або чутливий матеріал",
        spoiler: "Спойлер",
        spoilerDescription: "Розкриває сюжет або сюрпризи",
        title: "Попередження про вміст",
        toolbar: "Попередження про вміст"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Чернетку збережено",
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
        toggle: "Форматування тексту"
      },
      gif: "GIF",
      gifEmpty: "GIF не знайдено",
      gifError: "Не вдалося завантажити GIF",
      gifPopular: "Популярне",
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
        thread: "Гілка",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Підтвердження…",
        countdownHoursMinutes: "{hours} год {minutes} хв",
        countdownMinutes: "{minutes} хв",
        deploy: "Деплой",
        deployConfirmed: "Транзакцію deploy підтверджено.",
        deployOnly: "Лише деплой",
        deployOnNetwork: "Деплой у {network}",
        deployOnNetworkAria: "Деплой у {network}",
        empty: "No networks found",
        gmConfirmed: "Транзакцію GM підтверджено.",
        gmInCountdown: "GM через {countdown}",
        gmOnNetwork: "GM у {network}",
        menuLabel: "GM-картка",
        networkLogoAlt: "Логотип {network}",
        nextGmIn: "Наступний GM через {countdown}",
        notSupportedOnNetwork: "GM не підтримується в цій мережі.",
        poweredBy: "Працює на OnchainGM",
        ready: "Готово",
        sayGm: "GM",
        sayGmOnNetworkAria: "Сказати GM у {network}",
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
        toolbar: "Параметри публікації"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Процитувати",
      quoteInsteadHint: "Коментар не може цитувати публікацію",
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
      saveDraft: "Зберегти",
      saveDraftFailed:
        "Не вдалося зберегти чернетку. Скопіюй текст перед закриттям.",
      saveDraftMediaMessage:
        "Текст буде тут, коли ти повернешся. Фото, відео та інші доповнення не зберігаються.",
      saveDraftMessage:
        "Текст буде тут, коли ти повернешся. Доповнення, як-от опитування, не зберігаються.",
      saveDraftTitle: "Зберегти чернетку?",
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
        empty: "Відповідних акцій немає",
        error: "Не вдалося завантажити акції",
        hint: "Виберіть акцію, щоб додати її картку до публікації",
        search: "Пошук акцій…",
        title: "Додати акцію",
        toolbar: "Додати акцію"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Панель інструментів публікації",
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
      allPostsShort: "Всі пости",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Показати інші облікові записи, що опублікували те саме оновлення",
      duplicateContentShared: "опублікували те саме оновлення",
      duplicateContentShowLess: "Згорнути",
      duplicateContentShowMore: "ще +{count}",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Поки що немає постів.",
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
      highlightsShort: "Цікаве",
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
      pinnedAllPosts: "Усі пости",
      pinnedAllPostsAria: "Показати всі пости Hey на панелі домашньої стрічки",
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
        title: "Приєднуйся до цікавої спільноти та створюй свій фід",
        titleJoined: "Спільноти, до яких ти приєднався"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Додати фото",
      allDone: "Усе готово",
      allDoneBody: "Твоя стрічка готова. Насолоджуйся Hey!",
      continue: "Продовжити",
      dismiss: "Сховати перші кроки",
      done: "Готово",
      firstPost: "Поділіться першим дописом",
      follow: "Підпишіться на 3 людей",
      goToFeed: "До моєї стрічки",
      joinGroup: "Приєднайтеся до спільноти",
      profile: "Додайте фото профілю та опис",
      subtitle: "Кілька кроків, щоб стрічка стала вашою.",
      title: "Перші кроки в Hey"
    },
    guestFeed: {
      message: "Став лайки, відповідай і починай заробляти.",
      title: "Приєднуйся до Hey"
    },
    hero: {
      subtitle: "Hey - децентралізована соціальна платформа без дозволів.",
      subtitleSecond: "Почніть заробляти на контенті вже зараз.",
      title: "Ласкаво просимо до Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Завантаження нових постів",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ нових постів",
    newPostsPlural: "{count} нових постів",
    newPostsShowAria: "Показати {label}",
    newPostsSingular: "1 новий пост",
    noPostsFound: "Дописів не знайдено!",
    noPostsYet: "Постів поки немає!",
    pullToRefresh: {
      pull: "Потягніть, щоб оновити",
      refreshing: "Оновлення…"
    },
    socialPaymentFeeCheckUnavailable:
      "Перевірка комісії соціальних платежів тимчасово недоступна. Спробуйте через мить.",
    socialPaymentFeeFilterUnavailable:
      "Не вдалося перевірити комісії соціальних платежів у блокчейні. Пости та коментарі приховані, доки немає з’єднання з мережею.",
    suggested: {
      empty: "Немає що запропонувати"
    }
  },
  installApp: {
    action: "Встановити",
    gotIt: "Зрозуміло",
    stepAdd: "Виберіть «На початковий екран» і відкривайте Hey звідти",
    stepMenu: "Відкрийте меню браузера",
    stepShare: "Торкніться значка «Поділитися» у браузері",
    stepsSubtitle: "Два дотики — і Hey поруч з іншими застосунками.",
    stepsTitle: "На початковий екран",
    subtitle: "Швидше й плавніше — просто з головного екрана.",
    title: "Встановіть Hey на телефон"
  },
  language: {
    chinese: "Китайська",
    description: "Оберіть мову, яку хочете використовувати в Hey.",
    english: "Англійська",
    french: "Французька",
    german: "Німецька",
    indonesian: "Індонезійська",
    japanese: "Японська",
    malay: "Малайська",
    russian: "Російська",
    spanish: "Іспанська",
    tamil: "Тамільська",
    title: "Мова",
    translation: {
      autoTranslate: "Перекладати дописи автоматично",
      autoTranslateHint:
        "Автоматично перекладати дописи іншими мовами у вашій стрічці.",
      neverTranslateFrom: "Ніколи не перекладати з",
      neverTranslateFromHint:
        "Завжди залишати дописи обраною мовою без перекладу.",
      off: "Вимк.",
      skipKnownLanguages: "Пропускати мови браузера",
      skipKnownLanguagesHint:
        "Не перекладати автоматично мови, які вже відомі браузеру.",
      title: "Переклад дописів"
    },
    turkish: "Турецька",
    ukrainian: "Українська",
    vietnamese: "В’єтнамська"
  },
  lifi: {
    allChains: "Усі мережі",
    approving:
      "Дозвольте цьому маршруту використовувати ваш {symbol}. Поки що нічого не йде.",
    arrivedNotice: "Ваш переказ надійшов",
    back: "Назад",
    balance: "Баланс {amount}",
    balanceFailed: "Баланс недоступний",
    basePageDescription:
      "Base: міст і обмін міняє ETH на USDC у Base. Перед підтвердженням Hey показує живу котировку.",
    bestOf: "найкращий із {count}",
    carriers: "Кого питати?",
    carriersHint:
      "У вимкнених ціну не питаємо. Що більше увімкнено, то краща ціна.",
    checkAmount: "Перевірте суму",
    checkRecipient: "Перевірте отримувача",
    checkWallet: "Вирушить одразу після підтвердження.",
    completedNote: "Ваші гроші на місці.",
    connectWallet: "Підключити гаманець",
    cost: "Витрати",
    costCarrier: "Комісія перевізника",
    costMixed: "Перевізник і ціна",
    costNetwork: "Комісія мережі",
    costPrice: "Різниця в ціні",
    custom: "Своє",
    declined: "Не підтверджено в гаманці. Нічого не надіслано.",
    duration: "Надійде через",
    dustHidden: "Сховано дрібних балансів: {count}",
    elsewhere: "В інших мережах",
    emptySearch: "Немає токена за цим запитом.",
    enterAmount: "Введіть суму",
    exchangeFrom: "Що надсилаєте?",
    exchangeTab: "Міст і обмін",
    exchangeTo: "Що хочете отримати?",
    factFeeBody:
      "Ви платите лише мережам і тому, хто переносить гроші. Скільки це коштує, видно до надсилання.",
    factFeeTitle: "Hey не бере комісії",
    factFriendBody:
      "У Lens достатньо імені на Hey. В інших мережах вставте адресу гаманця.",
    factFriendTitle: "Можна надіслати другу",
    factPriceBody:
      "LI.FI, Relay, Across і Gas.zip опитуються одночасно. Першим стоїть той, з ким ви отримаєте більше.",
    factPriceTitle: "Найкраща ціна знаходиться сама",
    factWalletBody:
      "Hey не має доступу до вашого гаманця. Нічого не піде, доки ви не підтвердите це там.",
    factWalletTitle: "Грошима керуєте лише ви",
    failedNote:
      "Транзакція не пройшла. Перевірте баланс, перш ніж спробувати знову.",
    feeFree: "Немає",
    from: "Ви надсилаєте",
    gasEach: "На мережу",
    gasEmpty: "порожньо",
    gasForEach: "по {amount}",
    gasIntro: "Надішліть одразу в кілька мереж те, чим там сплачують комісію.",
    gasOut: "поки немає",
    gasReserveRequired:
      "Залиште трохи {symbol} на комісію мережі. Можна надіслати до {amount}.",
    gasTab: "Газ",
    gasWhere: "До яких мереж?",
    heyFee: "Комісія Hey",
    hideBalances: "Сховати баланси",
    hideDust: "Сховати дрібні баланси",
    highImpact: "Я втрачаю {amount} ({percent}) і приймаю це.",
    history: "Ваші перекази",
    historyClear: "Очистити історію",
    historyEmpty: "Переказів ще немає",
    historyEmptyHint:
      "Перший з'явиться тут. За ним можна стежити, навіть якщо закрити сторінку.",
    historyNote: "Зберігається лише на цьому пристрої.",
    howItWorks: "Як це працює",
    indexPageDescription:
      "Міст і обмін у Hey переказує ETH із Base у газовий токен іншої мережі, включно з GHO у Lens, після живого маршруту.",
    indexPageTitle: "Міст і обмін токенів у Hey",
    insufficientCta: "Недостатньо {symbol}",
    inYourWallet: "У вашому гаманці",
    lensBridgeLink: "Відкрити міст Lens",
    max: "Макс.",
    minimum: "Не менше",
    modeLabel: "Режим мосту",
    mostTraded: "Найбільше торгують",
    networkCount: "Мереж: {count}",
    networkHeading: "Міст до {name}",
    networkNotFound: "Мережі з такою назвою немає.",
    networkNotFoundDescription:
      "Цієї мережі моста немає в Hey. Відкрийте список і виберіть підтримувану мережу EVM.",
    networkNotFoundTitle: "Мережу моста не знайдено | Hey",
    networkPageDescription:
      "{name}: міст і обмін надсилає ETH із Base у {symbol}, газовий токен {name}, живим маршрутом Hey.",
    networkPageTitle: "{name}: міст і обмін у Hey",
    networks: "Мережі",
    networksFailed:
      "Мережі не завантажилися. Перевірте з'єднання та спробуйте ще раз.",
    newTransfer: "Новий переказ",
    noGas:
      "У мережі {network} у вас немає {symbol} на комісію. Якщо її не сплатить гаманець, переказ не пройде.",
    noRouteHint:
      "Зараз для цього немає маршруту. Спробуйте іншу суму або токен.",
    noRouteMuted:
      "Ніхто з увімкнених цього не переказує. Увімкніть решту в налаштуваннях.",
    nothingSent:
      "Схоже, з гаманця нічого не пішло. Загляньте в нього, перш ніж спробувати знову.",
    notListed: "Немає в списку? Введіть назву або адресу.",
    otherRecipient:
      "Переказ піде на інший гаманець: {address}. Перевірте адресу, скасувати його не можна.",
    ownerRequired:
      "Підключіть гаманець власника цього облікового запису Lens, щоб користуватися мостом.",
    ownerRequiredTitle: "Перемкніться на гаманець власника",
    pageTitle: "Міст",
    paste: "Вставити",
    personReceived: "Гроші в {name}.",
    personReceives:
      "Це отримає {address}. Після надсилання повернути не можна.",
    pin: "Закріпити мережу",
    priceMoved: "Ціна змінилася. Раніше було {amount}.",
    pricesFailed:
      "Не вдалося отримати ціни. Перевірте з'єднання та спробуйте ще раз.",
    quoteAria: "Жива ціна, оновлюється сама",
    quoting: "Шукаємо найкращу ціну…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Ви отримаєте",
    recentlyUsed: "Нещодавні",
    recipient: "Отримувач",
    recipientAddress: "Адреса гаманця",
    recipientAddressPlaceholder: "Адреса гаманця, починається з 0x",
    recipientFollowed: "Ваші підписки",
    recipientForget: "Прибрати {name} зі списку",
    recipientHint:
      "Щоб надіслати другу, знайдіть його ім'я на Hey або вставте адресу гаманця.",
    recipientHintAddress:
      "Щоб надіслати другові, вставте адресу його гаманця. Імена Hey працюють лише в Lens.",
    recipientInvalid: "Введіть дійсну адресу.",
    recipientIsBurn:
      "У цієї адреси немає власника. Надіслані туди гроші зникнуть.",
    recipientIsContract:
      "{address} у мережі {network} — це контракт. Не надсилайте, якщо не певні, що гроші можна вивести.",
    recipientIsToken: "Це адреса токена, а не гаманця.",
    recipientLensOnly:
      "{address} може отримувати лише в Lens. Для {network} введіть адресу гаманця.",
    recipientOnConnect: "Стане відомо після підключення гаманця",
    recipientOwnAccount: "Ваш акаунт Hey · {name}",
    recipientOwnAccountHint: "Щоб витрачати на Hey",
    recipientPlaceholder: "Ім'я на Hey або адреса 0x",
    recipientRecent: "Нещодавні отримувачі",
    recipientTitle: "Хто отримає?",
    recipientUnused:
      "{address} ще не використовувалася в мережі {network}. Перевірте адресу: скасувати не вийде.",
    recipientUse: "Надіслати на цю адресу в мережі {network}",
    refreshPrice: "Оновити ціну",
    refunded: "Гроші повернулися",
    refundNote: "Доставити не вдалося, гроші повернулися на вихідний гаманець.",
    repeat: "Повторити",
    requestCopied: "Посилання скопійовано. Хто його відкриє, надішле вам.",
    requestLink: "Посилання для оплати мені",
    resetSettings: "Скинути налаштування",
    review: "Перевірити",
    reviewOnce: "Гаманець попросить підтвердження.",
    reviewTwice:
      "Гаманець може спитати двічі: спершу доступ до {symbol}, потім підтвердження.",
    route: "Маршрут",
    routeBest: "Баланс",
    routeBestHint:
      "Спершу те, що залишить більше, але без довгого чекання заради кількох центів.",
    routeCheap: "Найкраща ціна",
    routeCheapHint: "Першим стоїть маршрут, з яким ви отримаєте більше.",
    routeFast: "Найшвидше",
    routeFastHint:
      "Першим стоїть найшвидший маршрут. Він може коштувати трохи більше.",
    routeLimit: "За один раз цей маршрут переносить приблизно до {amount}.",
    routeTitle: "Що важливіше?",
    search: "Пошук",
    searchEverywhere: "Шукати в усіх мережах",
    searchNetworkPlaceholder: "Пошук мереж",
    searchTokenPlaceholder: "Пошук за назвою або адресою",
    selectChain: "Вибрати мережу",
    sendToSelf: "Ваш гаманець",
    settings: "Налаштування",
    shareTitle: "Поділитися переказом",
    showAllNetworks: "Усі мережі: {count}",
    showFewerNetworks: "Згорнути",
    slippage: "Допустима зміна ціни",
    slippageAuto: "Авто",
    slippageHigh: "Це багато. У підсумку ви можете отримати значно менше.",
    slippageHint:
      "Якщо ціна зміниться проти вас більш ніж на {percent}, обмін скасується.",
    slippageLow: "Це дуже мало. Обмін може не пройти.",
    staleNote:
      "Понад добу немає новин. Стан видно за посиланням на транзакцію.",
    stalledHint: "Гаманець усе ще чекає. Відкрийте його та знайдіть запит.",
    startBridge: "Надіслати {amount} {symbol}",
    startSwap: "Обміняти",
    stateFailed: "Не пройшов",
    stateRefunded: "Повернено",
    stateStale: "Немає новин",
    statusCompleted: "Гроші надійшли",
    statusFailed: "Не вдалося",
    statusPending: "У дорозі",
    statusPendingHint: "Сторінку можна закрити. Переказ триватиме.",
    stepSign: "Підтвердьте в гаманці",
    supportedNetworks: "Куди?",
    swapCompleted: "Обмін виконано",
    swapDirection: "Змінити напрям",
    switchAccount: "Змінити акаунт",
    switching: "Спершу перемкніть гаманець на {network}.",
    tagCheapest: "Вигідніше",
    tokenBack: "Обрати інший",
    tokenDoubt: "Не перевірено",
    tokenFlagged:
      "Перевірка безпеки визнала {symbol} ризикованим. Можливо, продати його не вийде, і ви втратите гроші.",
    tokenFlaggedTitle: "Ризикований токен",
    tokenUnverified:
      "Назву {symbol} може взяти будь-хто, а цей токен ніхто не перевіряв. Переконайтеся, що це адреса потрібного токена.",
    tokenUnverifiedTitle: "Неперевірений токен",
    tokenUse: "Усе одно взяти",
    topUp: "Додати {symbol} на {amount}",
    topUpHint: "Там немає {symbol} на комісії.",
    topUpMissing: "На цьому маршруті не можна.",
    topUpRow: "Надійде разом",
    transaction: "Транзакція",
    tryAgain: "Спробувати знову",
    unknownToken: "Цієї адреси немає в списку токенів.",
    unpin: "Відкріпити",
    useAmount: "Продовжити з {amount}",
    viewTransfer: "Показати",
    walletMissing:
      "Це смарт-гаманець, якого немає в мережі {network}. Гроші, надіслані туди, можуть стати недоступними.",
    walletMissingConsent: "Я розумію. Усе одно надіслати.",
    writeCoins: "Писати суму в токенах",
    writeDollars: "Писати суму в доларах",
    yourPick: "ваш вибір"
  },
  messages: {
    accept: "Прийняти",
    attach: "Прикріпити фото або файл",
    attachmentAfterAccept: "Прийміть, щоб переглянути",
    attachmentEmpty: "Файл порожній. Виберіть інший.",
    attachmentOpen: "Відкрити вкладення",
    attachmentPreparing: "Підготовка…",
    attachmentTapToReceive: "Торкніться, щоб завантажити",
    attachmentTooLarge: "Файли — до 25 МБ.",
    block: "Заблокувати",
    blockedByMe:
      "Ви заблокували {name}. Розблокуйте акаунт у профілі, щоб бачити й надсилати повідомлення.",
    blockedMe: "Ви не можете написати {name}.",
    cannotSend: "Зараз ви не можете надсилати повідомлення в цій розмові.",
    conversations: "Розмови",
    delivered: "Доставлено",
    deliveryConnecting: "Підключення до вхідних {name}…",
    deliveryWaiting: "Буде доставлено, коли {name} відкриє Hey.",
    discard: "Видалити",
    emptyBody:
      "Почніть розмову з будь-ким у Lens. Повідомлення прив'язані до вашого акаунта.",
    emptyTitle: "Повідомлень поки немає",
    failed: "Не доставлено",
    firstMessageHint:
      "Це початок вашої розмови. Перше повідомлення надійде {name} як запит на листування.",
    guestPoints:
      "Пишіть будь-кому в Lens · Приймайте запити · Вхідні прив'язані до акаунта",
    guestTitle: "Приєднуйтеся до Hey, щоб бачити повідомлення",
    ignore: "Ігнорувати",
    loadEarlier: "Завантажити попередні повідомлення",
    loadFailed: "Не вдалося завантажити повідомлення",
    loading: "Завантаження повідомлень",
    message: "Повідомлення",
    newChat: "Нове повідомлення",
    newChatPlaceholder: "Знайти людей у Lens",
    newMessagesBelow: "Нові повідомлення",
    noConversations: "Поки немає розмов.",
    noPreview: "Повідомлень поки немає",
    noRequests: "Немає запитів на листування.",
    notSentRetry: "Не надіслано · Торкніться, щоб повторити",
    placeholderTo: "Написати {name}",
    queued: "У черзі",
    removeAttachment: "Видалити вкладення",
    request: "Запит",
    requestBody: "{name} хоче написати вам. Прийміть запит, щоб відповісти.",
    requests: "Запити",
    requestsHint:
      "Тут з'являються ті, хто пише вам уперше. Прийміть, щоб відповісти, або ігноруйте, щоб прибрати запит.",
    requestTitle: "Запит на листування",
    send: "Надіслати",
    sending: "Надсилання",
    sent: "Надіслано",
    signInAgain: "Увійдіть знову, щоб відкрити повідомлення.",
    title: "Повідомлення",
    tooLong: "Повідомлення може містити до 4000 символів.",
    unread: "Непрочитане",
    unreadCount: "Непрочитаних: {count}",
    viewProfile: "Переглянути профіль"
  },
  navbar: {
    accountMenu: "Меню акаунта",
    bookmarks: "Закладки",
    bridge: "Міст",
    closeMenu: "Закрити меню",
    connect: "Connect",
    createPost: "Створити пост",
    darkMode: "Темна тема",
    groups: "Спільноти",
    home: "Головна",
    leaderboard: "Рейтинг",
    lightMode: "Світла тема",
    login: "Увійти",
    logout: "Вийти",
    menu: "Меню",
    notifications: "Сповіщення",
    premium: "Преміум",
    profile: "Профіль",
    search: "Пошук",
    settings: "Налаштування",
    stock: "Акції",
    support: "Підтримка",
    switchAccount: "Змінити акаунт",
    switchAccountConnectWallet: "Підключіть гаманець, щоб змінити акаунт",
    switchAccountFailedToLoad: "Не вдалося завантажити акаунти",
    switchAccountLoading: "Завантаження акаунтів",
    switchAccountNoWalletTitle: "Гаманець не підключено",
    wallet: "Гаманець",
    yourAccount: "Ваш акаунт",
    yourProfile: "Ваш профіль"
  },
  notifications: {
    andName: "і {name}",
    andOthers: "і ще {count}",
    approvedJoinRequest: "схвалив(ла) ваш запит на вступ",
    collectedYour: "зібрав(ла) ваш пост",
    collectedYourMany: "зібрали ваш пост",
    commentedOnComment: "прокоментував(ла) ваш коментар",
    commentedOnPost: "прокоментував(ла) ваш пост",
    emptyActions: "Поки що немає дій",
    emptyComments: "Поки що немає коментарів",
    emptyDislikes: "Поки що немає дизлайків",
    emptyInbox: "Сповіщень немає",
    emptyInboxHint:
      "Тут з’являтимуться вподобання, відповіді, нові підписники й чайові.",
    emptyLikes: "Поки що немає вподобань",
    emptyMentions: "Поки що немає згадок",
    emptyTips: "Поки що немає чайових",
    failedToLoad: "Не вдалося завантажити сповіщення",
    feed: {
      actions: "Дії",
      all: "Усі",
      allShort: "Усі",
      comments: "Коментарі",
      commentsShort: "Коментарі",
      dislikes: "Дизлайки",
      dislikesShort: "Дизлайки",
      likes: "Вподобання",
      likesShort: "Вподобання",
      mentions: "Згадки",
      mentionsShort: "Згадки",
      tips: "Чайові",
      tipsShort: "Чайові"
    },
    followed: "підписався(лася) на вас",
    followedMany: "підписалися на вас",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "вподобав(ла) ваш коментар",
    likedCommentMany: "вподобали ваш коментар",
    likedYour: "вподобав(ла) ваш пост",
    likedYourMany: "вподобали ваш пост",
    markAllRead: "Позначити все прочитаним",
    markRead: "Прочитано",
    mentionedInComment: "згадав(ла) вас у коментарі",
    mentionedInPost: "згадав(ла) вас у пості",
    openNotification: "Відкрити сповіщення",
    postDeleted: "Цей пост видалено.",
    quotedPost: "процитував(ла) ваш пост",
    rejectedJoinRequest: "відхилив(ла) ваш запит на вступ",
    repostedYour: "зробив(ла) репост вашого поста",
    repostedYourMany: "зробили репост вашого поста",
    selectToPreview: "Виберіть сповіщення для перегляду",
    tippedYou: "залишив(ла) вам чайові",
    tippedYour: "залишив(ла) чайові на ваш пост",
    tippedYourWithAmount: "надіслав(ла) чайові {amount} {symbol} на ваш пост",
    tippedYouWithAmount: "надіслав(ла) вам чайові {amount} {symbol}",
    today: "Сьогодні",
    tokenReceived: "Ви отримали {amount} {symbol}",
    votedInYourPoll: "проголосував(ла) у вашому опитуванні",
    votedInYourPollMany: "проголосували у вашому опитуванні",
    yesterday: "Вчора",
    you: "ви"
  },
  post: {
    actions: {
      comment: "Коментар",
      commentsCount: "{count} коментарів",
      dislike: "Не подобається",
      like: "Вподобати",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Репост",
      repostOrQuote: "Репост або цитата",
      repostsAndQuotesCount: "{count} репостів і цитат",
      undislike: "Прибрати не подобається",
      unlike: "Прибрати вподобання",
      views: "Перегляди Hey"
    },
    collect: {
      available: "доступно {count}",
      collected: "Зібрано",
      collectNow: "Зібрати зараз",
      collectors: "{count} колекціонер(ів)",
      collectorsTitle: "Колекціонери",
      count: "{count} збір(ів)",
      ended: "Цей збір завершено",
      feeRecipients: "Одержувачі комісії",
      loginToCollect: "Увійдіть, щоб зібрати",
      percentCollected: "Зібрано {percent}%",
      platformFeeAmount: "~{fee} {currency} (2,5%)",
      revenue: "Дохід:",
      saleEndedOn: "Продаж завершився:",
      saleEnds: "Продаж закінчується:",
      soldOut: "Цей збір розпродано",
      success: "Успішно зібрано",
      title: "Збір",
      token: "Токен:",
      unavailable: "Дію збору недоступно"
    },
    contentWarning: {
      hidden: "Цей допис позначено як {label}",
      hide: "Приховати",
      nsfw: "NSFW",
      sensitive: "Чутливий",
      show: "Показати",
      spoiler: "Спойлер"
    },
    edited: " · Змінено",
    editedLabel: "Змінено",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Відкрити в Hey",
      unavailable: "Цей допис не можна вбудувати."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "опубліковано в {name}",
      reposted: "зробив(ла) репост"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Не вдалося зареєструвати дію з постом, публікацію не вдалося видалити автоматично.",
      configureFailed: "Не вдалося налаштувати дію з постом",
      configureModuleFailed:
        "Публікації не вдалося зареєструвати мережевий модуль комісії. Її видалено; спробуйте знову.",
      executeDeleteFailed:
        "Оплату комісії не вдалося виконати, публікацію не вдалося видалити автоматично. Видаліть її з профілю або повторіть, коли матимете GHO.",
      feeNotPaid:
        "Публікацію не збережено: мережеву комісію GHO не оплачено. Додайте нативний GHO на Lens до гаманця і спробуйте знову.",
      feeStillPending:
        "Мережева комісія досі очікується. Вашу публікацію збережено; поповніть GHO і повторіть спробу.",
      feeUnpayable:
        "Цю мережеву комісію більше не можна сплатити: кореневий пост гілки видалено в блокчейні. Заборгованості немає.",
      gasBalanceRequired:
        "Для цієї дії потрібен GHO для газу мережі в підключеному гаманці. Спонсорство недоступне, а акаунт Lens не може сплатити газ напряму.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Сплачується мережева комісія з вашого облікового запису Lens. Не закривайте цю вкладку.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Мережеву комісію за цю публікацію вже сплачено.",
      resumeFailed:
        "Не вдалося завершити очікувану мережеву комісію. Спробуйте ще раз.",
      resumeInProgress: "Відновлення очікуваної мережевої комісії…",
      resumeSuccess: "Очікувану мережеву комісію завершено.",
      retryFeeStep: "Повторити крок комісії",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Публікацію видалено, оскільки мережеву комісію не було сплачено вчасно.",
      socialPaymentFailed: "Соціальний платіж не вдався",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Переглянути очікуючі комісії"
    },
    hiddenByAuthor: "{type} приховано автором",
    hiddenComments: {
      hide: "Приховати приховані коментарі",
      show: "Показати приховані коментарі",
      toggleAria: "Перемкнути приховані коментарі"
    },
    linkPreview: {
      sharedLink: "Спільне посилання"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Додати в закладки",
      bookmarkSuccess: "Пост додано в закладки!",
      copyCommentText: "Копіювати текст коментаря",
      copyEmbedCode: "Копіювати код вбудовування",
      copyLink: "Копіювати посилання",
      copyLinkAria: "Копіювати посилання на пост",
      copyPostText: "Копіювати текст поста",
      delete: "Видалити",
      edit: "Редагувати",
      embedCodeCopied: "Код вбудовування скопійовано в буфер обміну!",
      hideComment: "Приховати коментар",
      hideCommentSuccess: "Коментар приховано",
      linkCopied: "Скопійовано в буфер обміну!",
      more: "Ще",
      notInterested: "Не цікаво",
      notInterestedSuccess: "Позначено як нецікаве",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Прибрати з закладок",
      report: "Поскаржитися на пост",
      share: "Поділитися",
      shareAria: "Поділитися постом",
      shareViaEmail: "Поділитися електронною поштою",
      shareViaTelegram: "Поділитися в Telegram",
      shareViaWhatsapp: "Поділитися в WhatsApp",
      shareViaX: "Поділитися в X",
      showTranslation: "Показати переклад",
      textCopied: "Вміст скопійовано в буфер обміну!",
      translate: "Перекласти",
      translateFailed: "Не вдалося перекласти допис",
      translateSuccess: "Переклад готовий",
      translateUnchanged: "Цей допис уже вашою мовою",
      unbookmarkSuccess: "Пост прибрано з закладок!",
      undoNotInterested: "Скасувати «Не цікаво»",
      undoNotInterestedSuccess: "Скасовано «Не цікаво»",
      unhideComment: "Показати коментар",
      unhideCommentSuccess: "Коментар знову видимий",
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
    openPost: "Відкрити допис",
    page: {
      cannotCommentMessage: "У вас немає дозволу коментувати цей пост.",
      cannotCommentTitle: "Ви не можете коментувати цей пост",
      documentTitle: "{type} від {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Прокрутити вгору",
      title: "Пост"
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
      comment: "Коментар",
      post: "Пост",
      quote: "Цитата",
      repost: "Репост"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} успішно створено!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Індексація Lens відстає приблизно на {minutes} хв. Ваш допис уже в блокчейні й з’явиться, щойно вона наздожене.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Надсилання…",
      postNotIndexedYet: "Пост ще не проіндексовано",
      processingFailed: "Не вдалося обробити {type}",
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
      tipped: "Чайові {amount} {symbol}",
      view: "Перегляд"
    },
    quote: {
      comment: "Цитата коментаря",
      post: "Цитата поста",
      removeAria: "Видалити цитату"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Будьте першим, хто процитує!",
      failedToLoad: "Не вдалося завантажити цитати",
      title: "Цитати"
    },
    relevantPeople: {
      failedToLoad: "Не вдалося завантажити релевантних людей",
      showMore: "Показати більше",
      title: "Релевантні люди"
    },
    repost: {
      again: "Репостнути знову",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Репост",
      processingFailed: "Не вдалося обробити репост",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing: "Репост ще обробляється. Оновіть сторінку через мить.",
      success: "Пост репостнуто!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Скасувати репост",
      undoSuccess: "Репост скасовано"
    },
    showLess: "Показати менше",
    showMore: "Показати більше",
    stats: {
      bookmark: "Закладка",
      bookmarksTitle: "Закладки",
      collect: "Збір",
      collectorsTitle: "Колекціонери",
      collectsTitle: "Збори",
      comment: "Коментар",
      commentsTitle: "Коментарі",
      dislike: "Не подобається",
      dislikesTitle: "Не подобається",
      earnings: "Дохід",
      like: "Вподобання",
      likesTitle: "Вподобання",
      quote: "Цитата",
      quotesTitle: "Цитати",
      repost: "Репост",
      repostsTitle: "Репости",
      tip: "Чайові",
      tippersTitle: "Ті, хто залишив чайові",
      tipsTitle: "Чайові",
      view: "Перегляд",
      viewsTitle: "Перегляди"
    },
    thread: {
      openRootAria: "Відкрити кореневий пост на початку гілки",
      rootPost: "Кореневий пост"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Цей вміст вашою мовою",
      button: "Перекласти",
      buttonAria: "Перекласти допис вашою мовою",
      failed: "Не вдалося перекласти",
      failedOffline: "Немає мережі — не вдалося перекласти",
      failedRateLimited: "Перекладач зайнятий — скоро повторимо",
      failedTimeout: "Час очікування перекладу вийшов",
      loading: "Переклад…",
      retry: "Перекласти знову",
      showOriginal: "Показати оригінал",
      showOriginalAria: "Показати оригінальний текст допису",
      showTranslated: "Показати переклад",
      showTranslatedAria: "Показати перекладений текст допису",
      toggleOriginal: "Оригінал",
      toggleTranslation: "Переклад",
      translatedFrom: "Перекладено {language}",
      translationReady: "Переклад готовий",
      unknownSourceLanguage: "іншої мови"
    },
    viewInfo: {
      body: "Скільки разів цей допис побачили.",
      dismiss: "Зрозуміло",
      learnMore: "Як це працює",
      ownStats: "Переглянути свою статистику",
      title: "Перегляди в Hey"
    },
    viewStats: {
      earningsHint: "Соціальні платежі, які приніс цей допис",
      engagements: "Взаємодії",
      engagementsHint:
        "Усі дії в Hey з цим дописом: вподобання, дизлайки, відповіді, репости, цитати, закладки, чайові й колекції.",
      openAnalytics: "Відкрити аналітику",
      rate: "Рівень залученості",
      rateHint: "Взаємодії, поділені на перегляди.",
      title: "Статистика допису",
      views: "Перегляди в Hey",
      viewsHint: "Скільки разів цей допис побачили."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Так виглядатиме ваше ім’я",
    checkout: {
      amountDue: "Сума до сплати сьогодні",
      annualPrice: "Річна ціна плану",
      cancel: "Скасувати",
      confirmPay: "Підтвердити та оплатити",
      lensAccountBalance: "Баланс Lens-акаунта: {balance} {symbol}",
      newExpiryDate: "Нова дата закінчення",
      quoteFailed: "Не вдалося завантажити ціну. Спробуйте ще раз.",
      renewExtensionNote:
        "Поновлення додає один рік до поточної дати закінчення. Вашу підписку буде продовжено до {date}.",
      titleRenew: "Поновити {tier}",
      titleSubscribe: "Підписатися на {tier}",
      titleUpgrade: "Перейти на {tier}",
      upgradeCreditNote:
        "Пропорційний кредит з поточного плану застосовується до сьогоднішнього платежу."
    },
    compare: {
      allPosts: "Помітніше у «Всіх дописах»",
      badge: "Значок біля імені",
      dailyHp: "HP за завдання",
      discussions: "Вище в обговореннях",
      feature: "Функція",
      included: "Включено",
      notIncluded: "Не включено",
      referral: "Hey Points за запрошення",
      rewards: "Нагороди та рейтинг",
      title: "Порівняти плани",
      whoToFollow: "Пріоритет у «Кого читати»",
      whoToFollowTop: "На першому місці",
      youMightLike: "Пріоритет у «Вам може сподобатися»"
    },
    connectOwner: "Підключіть гаманець, якому належить цей Lens-акаунт",
    footerNote:
      "Підписки оплачуються в нативному {symbol} з гаманця Lens-акаунта. Кожен план діє один рік і продовжується від поточної дати закінчення при повторній підписці.",
    gift: {
      balance: "Баланс {amount} {symbol}",
      cannotGiftSelf: "Не можна подарувати Premium собі",
      description:
        "Подаруйте іншому учаснику Hey рік значка, видимості та нагород.",
      loadingRecipient: "Перевірка підписки одержувача…",
      notEnough: "Недостатньо {symbol} · Поповнити",
      recipient: "Одержувач",
      recipientPlaceholder: "Пошук за @ім'ям користувача",
      recipientRequired: "Виберіть одержувача для подарунка Premium",
      submit: "Надіслати подарунок",
      success:
        "Подарунок Premium уже в дорозі. Значок одразу з’явиться в профілі.",
      tier: "План",
      tierRenew: "Поновити",
      tierSubscribe: "Нова підписка",
      tierUpgrade: "Підвищити план",
      title: "Подарувати Premium"
    },
    guestCta: "Зареєструйтеся та отримайте {tier}",
    hero: {
      subtitle:
        "Виділяйтеся кольоровим значком, хай пости бачать частіше, і долучайтеся до Hey Points та нагород.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Помітніше у «Всіх дописах»",
      badge: "Значок {tier}",
      doubleHp: "2 HP за завдання, до 10 HP на день",
      followPriority: "Пріоритет у рекомендаціях",
      includesBasic: "Усе з Basic",
      includesPro: "Усе з Pro",
      rewards: "Нагороди та рейтинг"
    },
    insufficientBalance: "Недостатньо GHO на Lens-акаунті",
    insufficientLensAccountBalance:
      "Недостатньо GHO на Lens-акаунті. Поповніть баланс, щоб продовжити.",
    lensAccountBalanceDetails:
      "Баланс Lens-акаунта: {balance} {symbol}. Потрібно: {required} {symbol}.",
    lowerTierUnavailable: "Недоступно",
    lowerTierUnavailableHint:
      "Перехід на нижчий план недоступний під час активної підписки.",
    mostPopular: "Найпопулярніший",
    noActiveSubscription:
      "Ваша підписка Premium більше не активна. Підпишіться знову замість підвищення плану.",
    notLoggedIn: {
      message:
        "Увійдіть, щоб переглядати плани, керувати підпискою та дарувати Premium.",
      pageTitle: "Premium",
      title: "Увійдіть, щоб отримати доступ до Premium"
    },
    pageTitle: "Premium",
    perYear: "на рік",
    plans: {
      title: "Виділяйтеся цілий рік"
    },
    renew: "Поновити",
    renewSuccess: "Premium успішно поновлено",
    status: {
      activeUntil: "Активний до {date}",
      loading: "Завантаження підписки…",
      none: "Немає активної підписки Premium",
      title: "Ваша підписка"
    },
    subscribe: "Підписатися",
    subscribeSuccess: "Підписку Premium активовано",
    tierDescription: "Значок {tier} біля імені: у профілі, постах і згадках",
    tierDescriptionAllPostsVisibility: "Ваші пости помітніші в «Усі пости»",
    tierDescriptionDiscussionsExtraVisibility:
      "Ваш голос вище в «Обговореннях»",
    tierDescriptionDoubleHp: "2 HP за завдання, до 10 HP на день",
    tierDescriptionEnterprise:
      "Найвищий план для бізнесу та індивідуальних користувачів",
    tierDescriptionIncludesBasicBenefits: "Усе з Basic і значок Pro",
    tierDescriptionIncludesProBenefits: "Усе з Pro і значок Ultra",
    tierDescriptionReferralLink: "Запросіть друга й заробляйте Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Будьте серед перших у «Вам може сподобатися»",
    tierDescriptionUserRewardsEligibility:
      "Беріть участь у нагородах і потрапляйте в рейтинг",
    tierDescriptionWhoToFollowPriority:
      "З’являйтеся раніше в «На кого підписатися»",
    tierDescriptionWhoToFollowTopPriority:
      "Вас радять першими в «На кого підписатися»",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Поповнити Lens-акаунт",
    upgrade: "Перейти на {tier}",
    upgradeButton: "Підвищити",
    upgradeDueToday: "до сплати сьогодні",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium успішно оновлено"
  },
  search: {
    accounts: "Акаунти",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Очистити все",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Спробуйте шукати людей або ключові слова",
    failedLoadAccounts: "Не вдалося завантажити акаунти",
    failedLoadGroups: "Не вдалося завантажити спільноти",
    failedLoadPosts: "Не вдалося завантажити пости",
    fieldPlaceholder: "Люди, пости, спільноти",
    groups: "Спільноти",
    guestPosts: {
      message:
        "Увійдіть з обліковим записом Lens, щоб шукати публікації в Hey.",
      title: "Увійдіть, щоб шукати публікації"
    },
    lookElsewhere: "Можливо, це в сусідній вкладці.",
    noAccounts: "За запитом «{query}» акаунтів немає",
    noGroups: "За запитом «{query}» спільнот немає",
    noPosts: "За запитом «{query}» постів немає",
    posts: "Пости",
    recentTitle: "Нещодавні запити",
    removeRecent: "Прибрати {name} з нещодавніх запитів",
    searchingUsers: "Пошук користувачів",
    shortcutCommunity: "Спільнота",
    shortcutStock: "Акція",
    shortcuts: "Швидкі переходи",
    shortcutTopic: "Тема",
    slowPostsSearch:
      "Пошук постів за поширеним словом може тривати трохи довше…",
    stockDocumentDescription:
      "Читайте дописи Hey про {symbol} ({name}), токенізовану акцію на Base. Торгуйте і стежте за дописами в Hey.",
    stockDocumentTitle: "{symbol} дописи токенізованої акції в Hey",
    topicDocumentDescription:
      "Читайте свіжі дописи й обговорення про #{tag} у Hey та долучайтеся.",
    topicDocumentTitle: "#{tag}: дописи та обговорення в Hey",
    validation: {
      queryMax: "Запит не повинен перевищувати 100 символів",
      queryMin: "Введіть текст для пошуку",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Аналітика",
    appearance: "Appearance",
    appearanceAutomatic: "Автоматично",
    appearanceDark: "Темна",
    appearanceLight: "Світла",
    blocked: {
      empty: "Ви нікого не блокуєте!",
      failedToLoad: "Не вдалося завантажити заблоковані акаунти",
      pageTitle: "Заблоковані акаунти",
      title: "Заблоковані акаунти",
      unblock: "Розблокувати"
    },
    blockedAccounts: "Заблоковані акаунти",
    common: {
      cancel: "Скасувати",
      copied: "Скопійовано в буфер обміну",
      link: "Посилання",
      manage: "Керувати",
      remove: "Видалити",
      revoke: "Відкликати",
      save: "Зберегти",
      unlink: "Від’єднати",
      unmanage: "Прибрати керування",
      update: "Оновити"
    },
    developer: "Розробник",
    developerPage: {
      accessToken: "Ваш тимчасовий токен доступу",
      builderToken: "Ваш тимчасовий токен розробника",
      clickToCopy: "Копіювати",
      generateBuilderToken: "Створити токен розробника",
      pageTitle: "Налаштування розробника",
      refreshToken: "Ваш тимчасовий токен оновлення",
      securityWarning:
        "Тримайте ці токени в таємниці. Будь-хто з ними зможе діяти від імені акаунта.",
      title: "Ваш тимчасовий токен доступу"
    },
    language: "Мова",
    manager: "Менеджер",
    managerPage: {
      accountNowManaged: "Акаунт показано в перемикачі акаунтів",
      accountNowUnmanaged: "Акаунт приховано з перемикача акаунтів",
      activeSignlessKeyRotationDue:
        "Ключ сесії безпідписного постингу старіший за 30 днів. Видаліть його тут, потім оновіть безпідписний постинг, коли додаток запропонує.",
      addingManager: "Додавання менеджера…",
      addManager: "Додати менеджера",
      addManagerModal: "Додати менеджера акаунта",
      addressPlaceholder: "{address} або wagmi",
      canSpendFunds: "Може витрачати кошти",
      docsLink: "Як працюють менеджери акаунта",
      emptyManaged: "Ви не керуєте жодним акаунтом!",
      emptyManagers: "Менеджерів акаунта не додано!",
      emptyUnmanaged: "Ви не приховали жодного акаунта",
      failedLoadManaged: "Не вдалося завантажити акаунти під керуванням",
      failedLoadManagers: "Не вдалося завантажити менеджерів акаунта",
      failedLoadUnmanaged: "Не вдалося завантажити приховані акаунти",
      hideAccount: "Приховати",
      lensManagerBadge: "Менеджер Lens",
      managedIntro: "Акаунти Lens, якими керує той самий власник.",
      managerAccessRotationDue:
        "Цей менеджер не використовувався 7 днів. Видаліть його, якщо він більше не потрібен.",
      managerAdded: "Менеджера успішно додано",
      managerRemoved: "Менеджера успішно видалено",
      managersIntro:
        "Менеджери використовуються для дій на кшталт публікації постів і коментарів від вашого імені. Будь ласка, не надавайте дозвіл на витрати.",
      managersRemoved: "Видалено менеджерів: {count}",
      pageTitle: "Налаштування менеджера",
      removeSelected: "Видалити вибрані ({count})",
      selectAllManagers: "Вибрати все",
      showAccount: "Показати",
      staleSignlessKeyRotationDue:
        "Цей ключ сесії безпідписного постингу старіший за 30 днів і, можливо, більше не використовується. Видаліть його, щоб зменшити ризик.",
      tabManaged: "Акаунти",
      tabManagers: "Менеджери",
      tabUnmanaged: "Приховані",
      title: "Налаштування менеджера",
      unmanagedIntro:
        "Акаунти під вашим наглядом, але не під вашим управлінням.",
      wrongWalletDescription:
        "Перемкніться на потрібний гаманець, щоб керувати цим акаунтом.",
      wrongWalletTitle: "Перемкніть гаманець"
    },
    monetize: "Супер-підписка",
    monetizePage: {
      amount: "Сума",
      enterValidAmount: "Введіть коректну суму",
      pageTitle: "Налаштування монетизації",
      payableIn: "Оплата в {symbol}",
      superFollow: "Супер-підписка",
      superFollowDescription:
        "Встановіть разову плату в {symbol} для нових підписників.",
      superFollowRemoved: "Super Follow вимкнено",
      superFollowUpdated: "Super Follow оновлено"
    },
    mutedWords: {
      add: "Додати",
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
        "Дізнавайтеся, коли запас міцності позики в USDC зменшується.",
      loanAlertsFailed: "Не вдалося зберегти налаштування. Спробуйте ще раз.",
      loanAlertsTitle: "Попередження про позику",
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
    personalize: "Персоналізація",
    personalizePage: {
      accountAddress: "Адреса акаунта",
      accountUpdated: "Акаунт оновлено",
      apply: "Застосувати",
      avatar: "Аватар",
      bio: "Про себе",
      bioPlaceholder: "Розкажіть про себе!",
      cancel: "Скасувати",
      changeAvatar: "Змінити фото профілю",
      changeCover: "Змінити обкладинку",
      cover: "Обкладинка",
      coverOptimalSize: "Оптимальний розмір обкладинки",
      cropAvatar: "Обрізати фото",
      cropCover: "Обрізати обкладинку",
      cropHint: "Перетягніть, щоб змістити",
      dropToUpload: "Відпустіть, щоб завантажити",
      imageHint:
        "PNG, JPG, GIF або WEBP · до 20 МБ · перетягніть зображення на фото або обкладинку",
      imageTooLarge: "Зображення має бути не більше 20 МБ",
      imageUnsupported: "Виберіть зображення PNG, JPG, GIF або WEBP",
      imageUploadFailed: "Не вдалося завантажити зображення. Спробуйте ще раз.",
      imageUploading: "Завантаження зображення…",
      location: "Місцезнаходження",
      locationPlaceholder: "Майамі",
      name: "Ім’я",
      namePlaceholder: "Гевін",
      pageTitle: "Налаштування персоналізації",
      removeCover: "Видалити обкладинку",
      title: "Персоналізація",
      unsavedChanges: "Є незбережені зміни",
      upload: "Завантажити",
      validation: {
        bioMax: "Про себе не повинно перевищувати 260 символів",
        invalidWebsite: "Некоректний вебсайт",
        locationMax: "Місцезнаходження не повинно перевищувати 100 символів",
        nameMax: "Ім’я не повинно перевищувати 100 символів",
        nameSymbols: "Ім’я акаунта не повинно містити заборонені символи",
        xMax: "Ім’я в X не повинно перевищувати 100 символів"
      },
      website: "Вебсайт",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "Масштаб"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Сесії",
    sessionsPage: {
      currentDevice: "Цей пристрій",
      empty: "Ви не увійшли на жодному іншому пристрої!",
      expiresAt: "Закінчується -",
      failedToLoad: "Не вдалося завантажити сесії",
      lastAccessed: "Останній доступ -",
      origin: "Джерело -",
      pageTitle: "Налаштування сесій",
      registered: "Зареєстровано -",
      revokeConfirmDescription:
        "Сеанс на цьому пристрої буде завершено, знадобиться повторний вхід.",
      revokeConfirmTitle: "Завершити сеанс?",
      revokeCurrentConfirmDescription:
        "Це ваш поточний сеанс. Після завершення відбудеться негайний вихід.",
      revoked: "Сесію відкликано",
      title: "Сесії"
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
    title: "Налаштування",
    username: "Ім’я користувача",
    usernamePage: {
      link: "Прив’язати",
      linkConfirm:
        "Ви впевнені, що хочете прив’язати це ім’я користувача до акаунта?",
      linkDescription:
        "Прив’яжіть ім’я користувача до акаунта, щоб показувати його публічно - так іншим буде простіше знайти та зв’язатися з вами.",
      linkedTo: "Прив’язано до",
      linkHeading: "Прив’язати ім’я користувача",
      linkSuccess: "Прив’язано",
      noUsernames: "Немає імен користувача для прив’язки!",
      pageTitle: "Налаштування імені користувача",
      title: "Ім’я користувача",
      unlinkDefaultHeading: "Від’єднати ім’я за замовчуванням",
      unlinkDescription:
        "Від’єднання імені за замовчуванням прибере його з акаунта - іншим буде складніше знайти вас за унікальною онлайн-ідентичністю.",
      unlinkSuccess: "Від’єднано"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Акаунт не знайдено"
    },
    alert: {
      block: {
        description: "Ви впевнені, що хочете заблокувати {username}?",
        success: "Успішно заблоковано",
        title: "Заблокувати акаунт"
      },
      deletePost: {
        confirm: "Видалити",
        description:
          "Це не можна скасувати: пост буде видалено з акаунта, стрічок підписників і результатів пошуку Hey.",
        failed: "Не вдалося видалити публікацію",
        success: "Пост видалено",
        title: "Видалити пост?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Ви впевнені, що хочете приховати {username}?",
        success: "Успішно приховано",
        title: "Приховати акаунт",
        unmuteDescription:
          "Ви впевнені, що хочете знову показувати {username}?",
        unmuteSuccess: "Знову показується"
      },
      unblock: {
        success: "Успішно розблоковано"
      },
      unfollow: {
        description:
          "Його дописи більше не з’являтимуться у стрічці «Підписки».",
        title: "Відписатися від @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Інше",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Додати виконавця",
      addCover: "Додати обкладинку",
      addTitle: "Додати назву",
      pause: "Призупинити аудіо",
      play: "Відтворити аудіо",
      validation: {
        invalidArtist: "Некоректне ім’я виконавця",
        invalidCover: "Некоректне зображення обкладинки",
        invalidTitle: "Некоректна назва аудіо"
      }
    },
    avatarAlt: "Аватар",
    chooseFile: "Обрати файл",
    error: {
      copied: "Скопійовано",
      copyDetails: "Скопіювати деталі помилки",
      description:
        "На нашому боці щось пішло не так. Спробуйте оновити сторінку.",
      pageTitle: "500",
      refresh: "Оновити",
      reportHint: "Повідомте про цю помилку команді Hey.",
      supportEmail: "support@hey.xyz",
      title: "Схоже, щось пішло не так!"
    },
    feed: {
      scrollRestoreFailed: "Не вдалося відновити позицію прокрутки"
    },
    followers: {
      failedToLoad: "Не вдалося завантажити підписників",
      failedToLoadFollowing: "Не вдалося завантажити підписки",
      failedToLoadMutual: "Не вдалося завантажити спільних підписників"
    },
    modal: {
      actions: {
        empty: "Немає дій.",
        failedToLoad: "Не вдалося завантажити дії"
      },
      deposit: "Поповнити",
      dislikes: {
        empty: "Немає не подобається.",
        failedToLoad: "Не вдалося завантажити не подобається"
      },
      likes: {
        empty: "Немає вподобань.",
        failedToLoad: "Не вдалося завантажити вподобання"
      },
      pinPost: "Pin to profile",
      reportAccount: "Поскаржитися на акаунт",
      reportPost: "Поскаржитися на пост",
      reposts: {
        empty: "Немає репостів.",
        failedToLoad: "Не вдалося завантажити репости"
      },
      superFollow: "Супер-підписка"
    },
    notFound: {
      accountMessage:
        "Акаунта з іменем @{handle} немає. Перевір ім'я користувача і спробуй ще раз.",
      accountSearch: "Знайти акаунти",
      accountTitle: "Ми не знайшли цей акаунт",
      goHome: "На головну",
      message: "Цю сторінку не знайдено.",
      pageTitle: "404",
      redirecting: "Перехід на головну через {seconds} с",
      title: "Упс, загубилися‽"
    },
    notLoggedIn: {
      message: "Увійдіть, щоб продовжити",
      pageTitle: "Вхід не виконано",
      title: "Ви не ввійшли в систему"
    },
    post: {
      attachmentsPrepareFailed:
        "Щось пішло не так під час підготовки вкладень!",
      attachmentsUploadPartialFailed: "Деякі вкладення не завантажилися",
      audioSizeLimit: "Розмір аудіо має бути меншим за {maxMb} МБ",
      editedSuccess: "Пост успішно відредаговано!",
      editingFailed: "Не вдалося відредагувати пост",
      fileFormatNotAllowed: "Формат файлу не дозволено.",
      imageSizeLimit: "Розмір зображення має бути меншим за {maxMb} МБ",
      stillProcessing: "Пост ще обробляється. Оновіть сторінку через мить.",
      uploadFailed: "Щось пішло не так під час завантаження!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Розмір відео має бути меншим за {maxMb} МБ"
    },
    report: {
      description: "Опис",
      descriptionPlaceholder: "Надайте додаткові відомості",
      failed: "Не вдалося надіслати скаргу",
      reason: {
        account: {
          impersonation: "Видавання себе за іншого",
          other: "Інше",
          repetitiveSpam: "Повторюваний спам"
        },
        post: {
          animalAbuse: "Жорстоке поводження з тваринами",
          directThreat: "Пряма загроза",
          fakeEngagement: "Фальшива активність",
          harassment: "Домагання",
          hateSpeech: "Мова ворожнечі",
          impersonation: "Видавання себе за іншого",
          manipulationAlgo: "Маніпуляція алгоритмом",
          misleading: "Оманливий контент",
          misuseHashtags: "Неправильне використання хештегів",
          nudity: "Нагота",
          offensive: "Образливий контент",
          repetitive: "Повторюваний контент",
          scam: "Шахрайство",
          selfHarm: "Самопошкодження",
          somethingElse: "Щось інше",
          unauthorizedSale: "Несанкціонований продаж",
          unrelated: "Нерелевантний контент",
          violence: "Насильство"
        }
      },
      selectType: "Оберіть тип",
      submit: "Поскаржитися",
      successAccount: "Скаргу на акаунт надіслано",
      successPost: "Скаргу на пост надіслано",
      type: "Тип",
      validation: {
        commentMax: "Додаткові коментарі не повинні перевищувати 260 символів"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Немає відповідних користувачів",
      searching: "Searching…"
    },
    signupTitle: "Реєстрація",
    tip: {
      balance: "Баланс:",
      enterValidAmount: "Введіть коректну суму чайових",
      loginToTip: "Увійдіть, щоб залишити чайові",
      submit: "Чайові",
      submitAmount: "Чайові {amount}",
      submitLabeled: "Чайові {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Сума",
      bridgeBaseToLensGho: "Міст у мережу Lens",
      continueAction: "Продовжити",
      deposit: "Внести {amount} {symbol}",
      depositSuccessful: "Поповнення успішне",
      enterValidAmount: "Введіть коректну суму",
      insufficientWalletBalance:
        "Недостатньо токенів у підключеному гаманці на Lens.",
      sufficientLensBalance:
        "На акаунті Lens достатньо {symbol} ({balance}). Можна продовжити.",
      topUpAccount: "Поповнити акаунт",
      transferFailed: "Переказ не вдався"
    },
    ui: {
      search: "Пошук"
    },
    video: {
      live: "НАЖИВО",
      pause: "Призупинити відео",
      play: "Відтворити відео",
      streamOffline: "Трансляція офлайн",
      streamPrivate: "Трансляція приватна"
    },
    wallet: {
      connectOrSwitch: "Підключіть або перемкніть на потрібний гаманець!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Цей клейм додає бонус +7 HP",
        cardAria: "Відкрити картку щоденних HP",
        claimableBonusHint: "Цей клейм додає бонус +7 HP",
        claimableHint: "До бонусу +7 HP залишилося {remaining} клеймів",
        claimableHintOne: "Останній клейм до бонусу +7 HP",
        claimableTitle: "+{hp} HP чекають на вас",
        claimButton: "Отримати +{hp} HP",
        claimedTitle: "+{hp} HP отримано!",
        claimReady: "Можна забрати зараз",
        completedSubtitle: "Нова картка почнеться завтра",
        completedTitle: "+{hp} HP! Картку заповнено",
        composeButton: "Створити допис",
        excludedSubtitle: "Цей акаунт виключено з нагород HP.",
        excludedTitle: "Щоденні HP недоступні",
        nextClaimIn: "Наступний клейм через {hours} год {minutes} хв",
        nextClaimInClock: "Наступний клейм через {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Наступний клейм через {minutes}:{seconds}",
        nextHint: "До бонусу +7 HP залишилося {remaining} клеймів",
        notEligibleSubtitle:
          "Допис, коментар, репост, цитата й угода з акцією: кожне +{hp} HP, до {max} HP на день",
        notEligibleTitle: "Виконайте завдання сьогодні",
        progress: "{progress}/7",
        stampBonus: "Бонус 7-го клейму",
        stampEmpty: "Клейм {step} порожній",
        stampFilled: "Клейм {step} завершено",
        stampNext: "Наступний клейм {step}",
        summary: "{progress}/7 клеймів, +{hp} HP зароблено на цій картці",
        todayTitle: "Сьогоднішні HP отримано",
        tomorrowBonus: "Завтра +{hp} HP бонус",
        tomorrowReward: "Завтра +{hp} HP",
        topUpHint:
          "Нові завдання виконано. Додайте їх до сьогоднішньої нагороди",
        topUpSubtitle: "Додано до сьогоднішньої нагороди",
        unavailableSubtitle:
          "Ми повторимо спробу автоматично. Спробуйте ще раз за мить.",
        unavailableTitle: "Щоденні HP зараз недоступні"
      },
      claimedTitle: "Щоденний +{hp} HP отримано",
      claiming: "Отримання...",
      cta: "Отримати +{hp} HP",
      description:
        "Завдання принесли сьогодні +{hp} HP. Заберіть їх до 00:00 UTC.",
      error: "Не вдалося отримати HP",
      excludedDescription:
        "Цей акаунт виключено з нагород HP, тому щоденний HP недоступний.",
      ineligibleDescription:
        "Кожне завдання дає +{hp} HP: допис, коментар, репост, цитата й угода з акцією. До {max} HP на день.",
      maxedTitle: "Усі завдання виконано: +{hp} HP сьогодні",
      moreTasksHint: "Виконайте решту завдань і отримайте ще +{hp} HP",
      resetAt: "Скидання о {time}",
      success: "+{hp} HP додано до вашого акаунта",
      tasks: {
        aria: "Завдання HP на сьогодні",
        claimed: "Отримано",
        comment: "Коментар",
        heading: "Завдання дня",
        post: "Допис",
        quote: "Цитата",
        ready: "Можна отримати",
        repost: "Репост",
        reward: "+{hp} HP",
        stockTrade: "Угода з акцією",
        todo: "Ще не виконано"
      },
      title: "Щоденні Hey Points",
      todayTotal: "Сьогодні {hp}/{max} HP",
      topUpDescription:
        "Нові завдання принесли ще +{hp} HP. Додайте їх до сьогоднішньої нагороди.",
      ultraNudge: "Оформіть Ultra: 2 HP за завдання, до 10 HP на день",
      unavailableDescription:
        "Не вдалося перевірити щоденний HP. Повторна спроба відбудеться автоматично."
    },
    julyLeaderboard: {
      cta: "Переглянути таблицю лідерів",
      description:
        "Топ-20 активних творців Basic, Pro та Ultra з найбільшою кількістю часток автора отримують щомісячні нагороди в GHO. Перегляньте таблицю лідерів.",
      prize: "Щомісячні нагороди GHO",
      title: "Нагороди творців"
    },
    platformStats: {
      posts: "Пости з переглядами",
      title: "Hey за весь час",
      views: "Перегляди"
    },
    popularCommunities: {
      memberPlural: "{count} учасників",
      memberSingular: "{count} учасник",
      showMore: "Показати всі",
      title: "Популярні спільноти"
    },
    postAuthor: {
      title: "Автор"
    },
    premium: {
      description: "Вас помітять за значком, а пости бачитимуть частіше.",
      featureBadge: "Кольоровий значок верифікації в профілі, постах і згадках",
      featureSupport: "Підтримайте Hey і виділяйтеся в кожній розмові",
      learnMore: "Переглянути плани",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Перейти на Ultra",
        description: "Верхній рядок, 2× щоденних HP і значок Ultra.",
        featureBadge: "Кольоровий значок Ultra в профілі, постах і згадках",
        featureEnterprise: "Ідеально для команд і бізнесу",
        title: "Перейти на Ultra"
      },
      upgradeLabel: "Покращити",
      upgradePro: {
        cta: "Перейти на Pro",
        description: "З’являйтеся раніше в «На кого підписатися».",
        featureBadge: "Кольоровий значок Pro в профілі, постах і згадках",
        title: "Перейти на Pro"
      }
    },
    searchPlaceholder: "Пошук…",
    socialPayment: {
      description:
        "Завдяки Hey Social Payment коментарі, репости та цитати до ваших дописів оплачуються в GHO; частина кожної комісії зараховується вам.",
      eyebrow: "Розподіл доходу",
      featureComments: "Частка доходу від коментарів, репостів і цитат",
      featureOnChain:
        "Комісії стягуються в блокчейні за правилами Hey Social Payment",
      featureReposts: "Частка від репостів і цитат ваших постів",
      learnMore: "Соціальна оплата",
      title: "Заробляйте на своєму контенті"
    },
    stockMovers: {
      seeAll: "Усі акції",
      title: "Найбільші зміни сьогодні"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Зараз немає пропозицій.",
      loadRecommendationsFailed: "Не вдалося завантажити рекомендації",
      loadSuggestionsFailed: "Не вдалося завантажити пропозиції",
      showMore: "Показати всі",
      suggestedForYou: "Рекомендуємо підписатися",
      title: "На кого підписатися"
    }
  },
  stock: {
    actions: {
      announced: "Оголошено",
      applied: "Застосовано",
      dividend: "Грошові дивіденди",
      effectiveDate: "Набуває чинності {date}",
      exDate: "Екс-дата {date}",
      holderGainDividend:
        "Останні дивіденди реінвестовано, і вони додали {amount} акцій до вашої позиції.",
      holderGainSplit: "Спліт додав {amount} акцій до вашої позиції.",
      note: "Дивіденди автоматично реінвестуються після податків і комісій. Баланс токенів не змінюється: кожен токен тепер відповідає більшій кількості акцій.",
      other: "Корпоративна дія",
      paymentDate: "Виплата {date}",
      perShare: "{value} за акцію",
      reverseSplit: "Зворотний спліт {to}:{from}",
      shareGrowth: "{value} акцій на токен",
      showAll: "Показати все",
      showLess: "Згорнути",
      split: "Спліт {to}:{from}",
      title: "Дивіденди та спліти",
      txAria: "Переглянути транзакцію в BaseScan (відкриється в новій вкладці)"
    },
    browse: {
      amount: "{amount} шт.",
      assetClassStocks: "Акції",
      avgCost: "Сер. ціна {value}",
      avgCostShort: "Сер.",
      balancesLoading: "Читаємо ваші баланси в Base…",
      breakdownByAssetClass: "За класом активів",
      breakdownByStock: "За акціями",
      chartNoData: "Немає даних для графіка",
      contract: "Контракт",
      costBasis: "Витрати {value}",
      csvExported: "CSV завантажено",
      dayChange: "24 год",
      etfCategoryAll: "Усі ETF",
      etfCategoryAria: "Категорія ETF",
      etfCategoryCommodities: "Сировина",
      etfCategoryCrypto: "Крипто",
      etfCategoryEquities: "Акції",
      etfCategoryTreasuries: "Облігації",
      etfEmpty: "Токенізованих ETF за цим фільтром ще немає.",
      exportCsv: "Експорт CSV",
      hideAmounts: "Приховати суми",
      howItWorks: "Як це працює?",
      introAddFunds: "Поповнити USDC на Base",
      introCompliance: "Недоступно для резидентів США.",
      introPointPrice:
        "Кожен токен відстежує ціну справжньої акції з урахуванням спліту та дивідендів.",
      introPointTrade: "Купуйте й продавайте за USDC за секунди прямо в Hey.",
      introPointWallet:
        "Токени зберігаються у вашому власному гаманці; Hey їх не зберігає.",
      ledgerTitle: "Позиції та CSV",
      marketClosed: "Ринок США закритий",
      marketOpen: "Ринок США відкритий",
      othersList: "Інші · {count} акцій",
      pnlDownload: "Завантажити",
      pnlNet: "Загальний P&L",
      pnlPartial:
        "Для частини акцій ціна купівлі невідома (отримані переказом або куплені поза історією), тому їх не враховано.",
      pnlRealized: "З продажів",
      pnlShare: "Поділитися карткою P&L",
      pnlShareDialogTitle: "Картка P&L",
      pnlShowAmounts: "Показувати суми",
      pnlSyncing: "Читаємо історію угод…",
      pnlUntracked: "Ціна невідома для {count}",
      portfolio7d: "7Д",
      positionTitle: "Ваша позиція",
      rowPnlLabel: "Разом",
      sectorAi: "ШІ та чипи",
      sectorCrypto: "Крипто",
      sectorEnergy: "Енергетика",
      sectorFinance: "Фінанси",
      sectorHealthcare: "Здоров’я",
      sectorTech: "Технології",
      sortAria: "Сортування",
      sortAToZ: "від А до Я",
      sortChange: "Зміна за 24 год",
      sortHighFirst: "спочатку більші",
      sortLowFirst: "спочатку менші",
      sortName: "A–Z",
      sortPnl: "P&L",
      sortPopular: "Популярні",
      sortPrice: "Ціна",
      sortValue: "Вартість",
      sortZToA: "від Я до А",
      tabAll: "Усі акції",
      tabEtfs: "ETF",
      tabPositions: "Мої позиції",
      tabsAria: "Список акцій",
      tabTradable: "Можна купити в Hey",
      tabWatchlist: "Обране",
      tokenInfo: "Дані токена",
      tradableEmpty: "Цей список ще готується. Загляньте за хвилину.",
      unpricedHint: "У цих акцій ще немає ціни, тому вони не враховані в сумі.",
      watchlistAdd: "Додати до обраного",
      watchlistEmpty:
        "Обране порожнє. Натисніть зірку на сторінці акції, щоб додати її.",
      watchlistRemove: "Прибрати з обраного"
    },
    detailTitle: "{name} ({symbol}): ціна та графік",
    empty: "Наразі в мережі Base немає доступних токенізованих акцій.",
    error: "Не вдалося завантажити баланси акцій. Спробуйте пізніше.",
    holdings: "Ваші баланси акцій (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Завантаження балансів акцій…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} без ціни",
    portfolioValue: "Portfolio value",
    premium: {
      above: "У Base торгується на {percent} вище за вартість акції",
      below: "У Base торгується на {percent} нижче за вартість акції",
      hint: "Порівнює ціну, за якою токен торгується в Base, з ціною самої акції.",
      inLine: "У Base торгується на рівні вартості акції"
    },
    pricing: "Очікуємо ціну…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Денний діапазон",
      liquidity: "Ліквідність пулу в Base",
      previousClose: "Попереднє закриття",
      source: "Дані акції: Yahoo Finance. Дані пулу: GeckoTerminal.",
      title: "Ключові дані",
      volume: "Обсяг за 24 год у Base",
      yearRange: "Діапазон за 52 тижні"
    },

    whatIf: {
      amountAria: "Сума",
      note: "За минулими цінами. Майбутнього це не обіцяє.",
      pickAria: "Виберіть компанію",
      sentence: "Якби ви вклали {amount} у {name} {period}, сьогодні мали б",
      share: "Поділитися",
      title: "А якби ви купили?"
    }
  },
  stockLoan: {
    add: "Додати",
    addAmount: "Додати {amount} {symbol}",
    addHint: "Це збільшить ваш запас міцності",
    borrowNeedsMore: "Спершу додайте заставу",
    borrowTab: "Позичити",
    cardFigure: "Під ваші акції, до",
    cardInvite:
      "Залиште одну з цих акцій у заставу й отримайте до {percent} її вартості в USDC. Акція залишається вашою.",
    cardRate: "{percent} річних",
    changed: "Ціни або умови щойно змінилися. Перевірте суму ще раз.",
    collateral: "Ваша застава",
    collateralAdded: "Заставу додано",
    collateralKept:
      "Акції в заставі не можна продати, але вони й далі враховуються в портфелі.",
    collateralNote: "{amount} у заставі",
    collateralRemoved: "Акції повернулися до вашого гаманця",
    collateralTab: "Застава",
    collateralTag: "у заставі",
    connect: "Підключіть гаманець, щоб продовжити.",
    done: "Готово",
    filter: "Підходять для застави",
    freeInPool: "Вільно в пулі",
    getUsdc: "Отримати {amount} USDC",
    getUsdcIdle: "Отримати USDC",
    howCollateral:
      "Ви залишаєте акцію в заставу. Вона залишається вашою і далі враховується в портфелі.",
    howRepay:
      "Повертайте коли зручно, строку немає. Коли позику закрито, акція повернеться до вас.",
    howRisk:
      "Hey тримає вас у безпечних межах: нічого не продається, поки акція не втратить близько третини вартості. Нижче частину її продають, щоб покрити позику.",
    howUsdc:
      "USDC надійдуть у гаманець за секунди. Ставка {percent} річних і може змінюватися.",
    inWallet: "{amount} у гаманці",
    keepsShares: "Лишається вашою",
    lendAmount: "Внести {amount} USDC",
    lendBalance: "Ваші USDC під відсоток",
    lendDone: "USDC внесено",
    lendNote:
      "Ваші USDC позичають тим, хто залишає акції в заставу. Щоб забрати їх, у пулі мають бути вільні USDC.",
    lendOffer: "Отримуйте дохід на USDC",
    lendPowered: "Ваші USDC вносяться в Aave V4.",
    lendRate: "{percent} на рік",
    lendTab: "Внести",
    loan: "Ваша позика в USDC",
    loanLeft: "Залишок боргу",
    lockedEmpty: "Зараз немає USDC, які можна позичити",
    lockedFull: "Ліміт застави вичерпано",
    lockedPaused: "Поки на паузі",
    manageCollateral: "Керувати заставою",
    marketUnavailable: "Не вдалося завантажити умови позики.",
    needBody:
      "Коли вона буде у вас, внесіть її тут у заставу й отримайте до {percent} її вартості в USDC. Акція залишається вашою.",
    needMore: "Потрібно трохи більше {symbol}",
    needOne: "Спершу потрібна одна з цих акцій",
    needStock: "Спершу потрібні {symbol}",
    netValue: "За вирахуванням позики {value}",
    noDebt: "Боргу немає",
    noDueDate: "Без строку",
    notCollateral: "Не використовується як застава",
    noteBody: "До {percent} вартості в USDC, не продаючи",
    noteTitle: "Підходить для застави",
    nothingToAdd: "У вас немає інших акцій, придатних для застави.",
    offer: "Отримати USDC без продажу",
    overLimit: "Безпечна межа — {value} USDC.",
    payAmount: "Погасити {amount} USDC",
    payIdle: "Погасити",
    payOff: "Погасити всю позику",
    penalty: "Штраф у разі продажу",
    pickAmount: "Виберіть суму",
    pickHint:
      "Коли ви виберете суму, тут буде видно, наскільки може впасти ціна.",
    powered: "Позику надає Aave V4.",
    priceFrozen:
      "Біржа закрита й відкриється: {time}. У цей момент ціна може різко змінитися, тож залиште запас.",
    putUp: "Внести заставу",
    readError: "Не вдалося прочитати ваші акції в заставі, тому тут їх немає.",
    receivedTitle: "USDC у вашому гаманці",
    removable: "Можна забрати до {amount}",
    remove: "Забрати",
    removeAmount: "Забрати {amount} {symbol}",
    repaid: "Платіж отримано",
    repaidAll: "Вашу позику погашено",
    repayTab: "Погасити",
    returned: "Повернулося до гаманця",
    safety: "Запас міцності",
    safetyFixAdd:
      "Погасіть {usdc} USDC або додайте {amount} {symbol}, щоб знову бути в безпеці.",
    safetyFixPay: "Погасіть {usdc} USDC, щоб знову бути в безпеці.",
    salePrice: "Ціна продажу",
    saleValue: "Вартість у разі продажу",
    sellLocked:
      "{amount} ваших акцій перебувають у заставі. Щоб продати їх, спершу виведіть їх із застави.",
    stateRisk: "Під загрозою",
    stateSafe: "Безпечно",
    stateWarn: "Увага",
    stepApprove: "Дати дозвіл",
    stepBorrow: "Отримати USDC",
    stepCollateral: "Внести заставу",
    stepDone: "Готово",
    stepFailed: "Цей крок не завершився. Можна спокійно спробувати ще раз.",
    stepLend: "Внести USDC",
    stepRepay: "Погасити",
    stepUnlend: "Вивести USDC",
    stepWithdraw: "Забрати акції",
    tabsAria: "Дія з позикою",
    takeBack: "Повернути мої акції",
    takeBackHint: "Уся застава, коли позику буде погашено",
    today: "Сьогодні",
    unlendAmount: "Вивести {amount} USDC",
    unlendDone: "USDC повернулися до вашого гаманця",
    unlendTab: "Вивести",
    upTo: "До {value}",
    useOther: "Використати {symbol}",
    willSell:
      "Якщо {symbol} впаде на {percent}, частину акцій буде продано, щоб покрити позику.",
    willSellAll:
      "Якщо застава подешевшає загалом на {percent}, частину її буде продано, щоб покрити позику.",
    yearlyInterest: "Річна ставка",
    yearlyInterestVariable: "Річна ставка (плаваюча)",
    yearlyYield: "Річний дохід (плаваючий)",
    youDeposit: "Ви вносите",
    youPay: "Ви платите",
    youWithdraw: "Ви виводите"
  },
  tokenizedStock: {
    buy: "Купити {symbol}",
    cardAria: "Картка токенізованої акції {symbol}",
    cardsLabel: "Картки акцій у цьому дописі",
    chartLoading: "Завантаження графіка ціни.",
    chartSummary: "Графік ціни {symbol} за {range}, з {from} до {to}",
    chartUnavailable: "Історії цін для цієї акції ще немає.",
    complianceLink: "Дізнатися більше",
    disclaimer: "Не пропонується особам у США (Regulation S).",
    lastClose: "Ринок закрито · останнє закриття {time}",
    priceUnavailable: "Ціни ще немає",
    priceUnavailableBody:
      "Ціну для {name} ще не опубліковано. Вона з'явиться тут, щойно стане відомою.",
    range: {
      "1D": "1 день",
      "1M": "1 місяць",
      "1Y": "1 рік",
      "5D": "5 днів",
      "5Y": "5 років",
      "6M": "6 місяців",
      MAX: "Макс.",
      YTD: "З початку року"
    },
    rangeAria: "Діапазон графіка",
    sell: "Продати",
    staleNotice: "Ця ціна може бути застарілою.",
    totalSupply: "Загальна пропозиція {value}",
    trade: {
      addFunds: "Поповнити {symbol}",
      approvalDoneSwapFailed:
        "Схвалення пройшло, а угода — ні. Можна безпечно спробувати ще раз.",
      balanceLabel: "Баланс {value} {symbol}",
      balanceUnavailable: "Баланс недоступний",
      bestQuoteLabel: "Найкраща пропозиція",
      buyAria: "Купити {symbol} у Hey на Base",
      buyTab: "Купити",
      cashAssetAria: "Актив для оплати або отримання",
      confirmInWallet: "Підтвердьте у гаманці. Це може зайняти певний час.",
      connectWallet: "Підключити гаманець",
      fundingLink: "Поповнити на Base",
      insufficientGas:
        "Залиште трохи ETH на Base для оплати мережевої комісії.",
      insufficientToken: "Недостатньо {symbol} на Base.",
      maxButton: "Макс.",
      noPriceShort: "Очікуємо ціну",
      priceImpactLabel: "Вплив на ціну",
      progressLabel: "Перебіг угоди",
      quickAmountsAria: "Швидкі суми",
      quoteFailed: "Для цієї суми немає ціни. Спробуйте меншу суму.",
      quoteNoLiquidity: "Цю акцію ще не можна купити чи продати в Base.",
      receiptTitle: "Угоду підтверджено",
      receiveValueUsd: "≈ {value}",
      sellAria: "Продати {symbol} у Hey на Base",
      sellTab: "Продати",
      shallowPoolNotice:
        "Цією акцією в Base торгують мало, тому угода відрізняється від ринкової ціни на {percent}. Ви отримаєте суму, вказану вище.",
      shareTrade: "Поділитися",
      sideAria: "Напрямок угоди",
      tradingUnavailable: "Торгівля наразі недоступна.",
      tradingUnavailableShort: "Недоступно",
      transfersPaused: "Торгівлю цією акцією призупинено.",
      transfersPausedShort: "Призупинено",
      unitPriceLabel: "Ціна",
      viewTransaction: "Транзакція",
      waitingForPrice:
        "Купівля та продаж вмикаються автоматично, щойно публікується ціна.",
      youPay: "Ви платите",
      youReceive: "Ви отримуєте"
    },
    updatedAt: "Останнє оновлення {time}"
  },
  wallet: {
    activity: {
      empty: "Надходжень ще немає. Перший допис може це змінити.",
      loadError: "Не вдалося завантажити доходи. Спробуйте пізніше.",
      loadMore: "Показати попередні дні",
      retry: "Повторити",
      viewOnExplorer: "Відкрити в оглядачі"
    },
    addressCopied: "Адресу акаунта Lens скопійовано",
    addressCopyFailed: "Не вдалося скопіювати адресу",
    balance: "Баланс",
    bridge: "Міст",
    bridgeNote: "Інші мережі",
    copyAddressLabel: "Копіювати адресу акаунта Lens",
    deposit: {
      title: "Поповнити"
    },
    depositNote: "Додати кошти",
    earnings: "Ваш заробіток",
    earningsNote:
      "Ви заробляєте, коли ваші дописи вподобують, коментують і поширюють.",
    lastWeek: "Останні 7 днів",
    lensAccount: "Акаунт Lens",
    lensOnly: "Надсилайте на неї лише в мережі Lens.",
    notLoggedIn: {
      pageTitle: "Гаманець"
    },
    paymentCount: "Платежів: {count}",
    paymentCountOne: "Платежів: {count}",
    payments: "Надходження",
    showAllPayments: "Показати всі {count}",
    stocksNote: "Купівля, продаж і позики під заставу",
    title: "Гаманець",
    withdraw: {
      amountExceedsBalance: "Сума перевищує баланс",
      available: "Доступно: {amount} {symbol}",
      connectOwnerHint: "Підключіть гаманець, якому належить цей акаунт Lens",
      insufficientFunds: "Недостатньо коштів",
      kept: "Лишається на комісії мережі",
      title: "Вивести",
      withdrawalFailed: "Виведення не вдалося",
      withdrawalSuccessful: "Виведення виконано успішно"
    },
    withdrawNote: "На свій гаманець"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Хочете отримувати сповіщення про вподобання, коментарі, підписки та чайові, поки Hey закрито?",
    promptTitle: "Turn on notifications?"
  }
};

export default uk;
