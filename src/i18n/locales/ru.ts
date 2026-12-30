import type en from "./en";

const ru: typeof en = {
  account: {
    accountOfAria: "Аккаунт {name}",
    blockedByMe: "Вы заблокировали {username}",
    blockedMe: "{username} заблокировал(а) вас",
    deleted: "Аккаунт удалён",
    deletedAccountName: "Удалённый аккаунт",
    editAccount: "Редактировать аккаунт",
    editAccountShort: "Редактировать аккаунт",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Присоединяйся к Hey, чтобы подписаться на @{name}",
        message: "Подпишись, чтобы видеть новые посты в своей ленте.",
        title: "Посты"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Поиск публикаций этого аккаунта",
      searchEmpty: "Нет публикаций по запросу",
      searchPlaceholder: "Поиск публикаций"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} и ещё {count}",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Подписки",
    followShort: "Подписаться",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Созданные сообщества"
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
    otherLensAccounts: "Другие аккаунты Lens",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Улучшить",
    sendGiftUltra: "Подарить Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "и",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Закрыть",
      comments: "комментарии",
      detailsIntro:
        "Эти балансы накапливаются в блокчейне, когда другие используют платные действия с этим контентом, такие как",
      detailsOutro:
        ", как настроено в приложении. Цифры считываются из протокола и носят информационный характер; они не представляют средства в вашем подключенном кошельке.",
      openEarningsAria: "Открыть объяснение доходов от социальных платежей",
      openPostEarningsAria:
        "Открыть объяснение доходов от социальных платежей для этого поста",
      postSummaryOther:
        "Автор этого поста накопил {amount} от комиссий за социальные платежи для этой публикации на Hey.",
      postSummaryOwner:
        "Вы заработали {amount} на этом посте от комиссий за социальные платежи на Hey.",
      quotes: "цитирования",
      reposts: "репосты (зеркала)",
      summaryOther:
        "Этот аккаунт заработал в общей сложности {amount} на Hey от комиссий за социальные платежи, связанных с его публикациями.",
      summaryOwner:
        "Вы заработали в общей сложности {amount} на Hey от комиссий за социальные платежи, связанных с вашими публикациями.",
      title: "Доходы от социальных платежей",
      tooltip:
        "Всего {symbol} от комиссий за социальные платежи ({amount}). Нажмите для подробностей."
    },
    superFollowShort: "Супер-подписка",
    unfollow: "Отписаться",
    unfollowShort: "Отписаться",
    viewCover: "Открыть обложку"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "Сменить аккаунт можно позже в меню профиля.",
    chooseAccountTitle: "С какого аккаунта войти?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Присоединяйся к Hey, чтобы сохранить этот пост",
      commentTitle: "Присоединяйся к Hey, чтобы ответить на этот пост",
      followTitle: "Присоединяйся к Hey, чтобы подписаться на @{name}",
      likeTitle: "Присоединяйся к Hey, чтобы лайкнуть этот пост",
      postTitle: "Присоединяйся к Hey, чтобы публиковать",
      quoteTitle: "Присоединяйся к Hey, чтобы процитировать этот пост",
      repostTitle: "Присоединяйся к Hey, чтобы сделать репост",
      tipTitle: "Присоединяйся к Hey, чтобы отправить чаевые",
      willFinish: "Войди, и мы всё сделаем за тебя."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Уже есть аккаунт? Войти",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} может стать вашим",
      backToUsername: "Back to username",
      checking: "Проверяем…",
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
      requirements: "Бесплатно · Нужен кошелёк · Около минуты",
      stepDone: "Готово",
      stepUsername: "Имя пользователя",
      stepWallet: "Кошелёк",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Попробуйте один из них:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} символов, строчные буквы, цифры и подчёркивания",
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
      cancelRequest: "Отмена",
      confirmBody:
        "После подтверждения вернитесь в Hey. Остальное произойдёт автоматически.",
      confirmTitle: "Подтвердите в {name}",
      metaMaskBrowser: "Открыть в браузере MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Открыть {name}",
      sendingTitle: "Отправляем запрос в кошелёк…",
      walletApp: "кошелёк",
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
      breadcrumb: "Навигационная цепочка",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Открывает редактор публикации",
      dismiss: "Закрыть",
      imageCredit: "Автор изображения",
      imagePosition: "{current} из {total}",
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
      superFollow: "Супер-подписка",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Буфер обмена недоступен в этом браузере",
    conjunction: {
      and: "and"
    },
    copyFailed: "Не удалось скопировать",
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
        "На этой странице произошла ошибка. Обновите её, чтобы продолжить.",
      chainSerializerUnavailable: "Сериализатор транзакций сети недоступен",
      checkConnection: "Проверьте подключение и попробуйте снова.",
      gmNotSupportedOnNetwork: "GM не поддерживается в этой сети.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Введите действительный адрес кошелька.",
      invalidSessionSigner: "Недействительный адрес подписанта сессии",
      signlessSessionMissing:
        "Отсутствует ключ сессии тихой публикации. Завершите настройку, чтобы продолжить.",
      signlessSessionNotRegistered:
        "Ключ сессии тихой публикации не зарегистрирован как менеджер аккаунта.",
      signlessSessionUnhealthy:
        "Тихая публикация настроена не полностью. Завершите настройку, чтобы продолжить.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Сервис временно недоступен. Пожалуйста, попробуйте чуть позже.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Неподдерживаемая сеть",
      uploadToIpfsFailed: "Не удалось загрузить в IPFS",
      walletAccountRequired: "Требуется аккаунт кошелька",
      walletNotConnected: "Кошелёк не подключён"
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
        "Hey: децентрализованное приложение социальных сетей, где пользователи публикуют посты, взаимодействуют и зарабатывают через социальные платежи на безразрешительном ончейн-социальном графе.",
      defaultTitle: "Hey: децентрализованные социальные сети"
    },
    network: {
      backOnline: "Снова в сети. Обновляем…",
      offline: "Нет подключения. Ленты обновятся, когда связь вернётся."
    },
    reels: {
      backToStart: "В начало",
      commentsTitle: "Комментарии",
      hideControls: "Скрыть элементы управления",
      loadingMore: "Загрузка…",
      loadMoreComments: "Показать ещё комментарии",
      open: "Открыть Reels",
      playbackSpeed: "Скорость воспроизведения",
      resetZoom: "Сбросить",
      showControls: "Показать элементы управления",
      swipeUpHint: "Свайпните вверх для следующего",
      title: "Reels",
      unmute: "Включить звук",
      videoLoadFailed: "Не удалось загрузить видео",
      writeReply: "Написать ответ…"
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
        "Не закрывайте эту вкладку. Подождите немного и нажмите «Повторить».",
      noActiveConnection: "Активное подключение кошелька не найдено.",
      socialPaymentDisconnected:
        "Шаг оплаты комиссии не выполнен. Попробуйте снова."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Откройте для себя участников, на которых можно подписаться.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Код встраивания скопирован!",
    codeHeading: "Код встраивания",
    copyCode: "Копировать код",
    intro:
      "Встраивайте публичные посты Hey на сайт с помощью лёгкого виджета. Вставьте ссылку на пост ниже для предпросмотра или скопируйте код из меню «Поделиться».",
    linkDefaultHint:
      "Ссылки пока нет, поэтому показан пример поста по умолчанию.",
    linkHeading: "Ссылка на пост",
    linkInvalid: "Вставьте корректную ссылку на пост hey.xyz.",
    linkLabel: "URL поста Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Встраивать можно только публичные посты без ограничений. Удалённые или только для подписчиков показывают статус недоступности.",
    pageTitle: "Встраивание постов",
    previewHeading: "Предпросмотр",
    title: "Встраивание постов"
  },
  experience: {
    authors: "Авторов за 7 дней",
    checkStatus: "Проверить статус",
    dailyIncluded:
      "Ежедневные начисления учитываются. Седьмая отметка даёт 7 HP один раз, включая Ultra.",
    discuss: "Обсуждения",
    eligible: "Первые {rank} активных участников ({tiers}) по HP получают GHO.",
    finished: "Завершено",
    hpSplit:
      "Задания +{earned} HP · Получено {taskHp} HP · Доступно {claimable} HP",
    interests: "Выберите до 3 интересов",
    invalidSlippage:
      "Введите больше 0 и меньше 100% (до 2 знаков после запятой)",
    joinHint: "Войдите, изучите правила и подтвердите вступление.",
    latest: "Последняя активность",
    skip: "Пропустить",
    today: "Сегодня +{total} HP",
    tomorrowCap: "Завтра до {max} HP за задания",
    unconfirmed:
      "Нет подтверждения. Проверьте статус перед повторной отправкой."
  },
  footer: {
    developer: "Разработчик",
    embed: "Встроить",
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
      changePhoto: "Изменить фото сообщества",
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
      dismiss: "Закрыть",
      title: "Присоединяйся к Hey"
    },
    composer: {
      cta: "Присоединяйся к Hey",
      description: "Делись мыслями, ставь лайки и отвечай.",
      title: "Что происходит?"
    },
    connectPrompt:
      "Смотри, на кого можно подписаться. Нажми «Подписаться», чтобы присоединиться к Hey и собрать свою ленту.",
    followProfile: "Присоединяйся к Hey, чтобы подписаться на @{name}",
    join: {
      description: "Ставь лайки, отвечай и зарабатывай GHO на своих постах.",
      login: "Войти",
      signup: "Создать аккаунт",
      title: "Присоединяйся к Hey"
    },
    loggedOut: "Ты вышел из аккаунта.",
    replyPrompt: "Войди, чтобы ответить",
    walls: {
      analytics: {
        points:
          "Смотрите, сколько раз видели ваши посты · Найдите лучший день и час · Следите за вовлечённостью",
        title: "Присоединяйтесь к Hey, чтобы видеть аналитику"
      },
      bookmarks: {
        points:
          "Сохраняй посты на потом · Держи их приватными · Читай на любом устройстве",
        title: "Присоединяйся к Hey, чтобы видеть закладки"
      },
      groups: {
        points:
          "Все сообщества в одном месте · Публикуйте для участников · Управляйте группой",
        title: "Присоединяйтесь к Hey, чтобы видеть свои сообщества"
      },
      notifications: {
        points:
          "Смотри, кто лайкнул и ответил · Подписывайся на новых подписчиков · Не пропусти чаевые",
        title: "Присоединяйся к Hey, чтобы видеть уведомления"
      },
      settings: {
        points:
          "Настрой, кто может отвечать · Скрывай слова и аккаунты · Управляй кошельком",
        title: "Присоединяйся к Hey, чтобы открыть настройки"
      },
      wallet: {
        points: "Смотри баланс GHO · Отслеживай заработок · Пополняй и выводи",
        title: "Присоединяйся к Hey, чтобы открыть кошелёк"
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
        none: "Без предупреждения",
        noneDescription: "Показывать эту публикацию в лентах как обычно",
        nsfw: "NSFW",
        nsfwDescription: "Контент для взрослых или неуместный на работе",
        sensitive: "Чувствительный",
        sensitiveDescription: "Тяжёлый или чувствительный материал",
        spoiler: "Спойлер",
        spoilerDescription: "Раскрывает сюжет или сюрпризы",
        title: "Предупреждение о содержимом",
        toolbar: "Предупреждение о содержимом"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Черновик сохранён",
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
        toggle: "Форматирование текста"
      },
      gif: "GIF",
      gifEmpty: "GIF не найдены",
      gifError: "Не удалось загрузить GIF",
      gifPopular: "Популярное",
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
        thread: "Ветка",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Подтверждение…",
        countdownHoursMinutes: "{hours} ч {minutes} мин",
        countdownMinutes: "{minutes} мин",
        deploy: "Деплой",
        deployConfirmed: "Транзакция deploy подтверждена.",
        deployOnly: "Только деплой",
        deployOnNetwork: "Деплой в {network}",
        deployOnNetworkAria: "Деплой в {network}",
        empty: "No networks found",
        gmConfirmed: "Транзакция GM подтверждена.",
        gmInCountdown: "GM через {countdown}",
        gmOnNetwork: "GM в {network}",
        menuLabel: "GM-карточка",
        networkLogoAlt: "Логотип {network}",
        nextGmIn: "Следующий GM через {countdown}",
        notSupportedOnNetwork: "GM не поддерживается в этой сети.",
        poweredBy: "Работает на OnchainGM",
        ready: "Готово",
        sayGm: "GM",
        sayGmOnNetworkAria: "Сказать GM в {network}",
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
        toolbar: "Параметры публикации"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Процитировать",
      quoteInsteadHint: "Комментарий не может цитировать публикацию",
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
      saveDraft: "Сохранить",
      saveDraftFailed:
        "Не удалось сохранить черновик. Скопируй текст перед закрытием.",
      saveDraftMediaMessage:
        "Текст будет здесь, когда ты вернёшься. Фото, видео и другие дополнения не сохраняются.",
      saveDraftMessage:
        "Текст будет здесь, когда ты вернёшься. Дополнения, например опросы, не сохраняются.",
      saveDraftTitle: "Сохранить черновик?",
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
        empty: "Подходящих акций нет",
        error: "Не удалось загрузить акции",
        hint: "Выберите акцию, чтобы добавить её карточку в публикацию",
        search: "Поиск акций…",
        title: "Добавить акцию",
        toolbar: "Добавить акцию"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Панель инструментов публикации",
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
      allPostsShort: "Все посты",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Показать другие аккаунты, поделившиеся тем же обновлением",
      duplicateContentShared: "опубликовали одно и то же обновление",
      duplicateContentShowLess: "Скрыть",
      duplicateContentShowMore: "ещё +{count}",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Пока нет постов.",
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
      highlightsShort: "Интересное",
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
      pinnedAllPosts: "Все посты",
      pinnedAllPostsAria: "Показать все посты Hey на панели домашней ленты",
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
        title: "Вступи в интересное сообщество и собери свой фид",
        titleJoined: "Сообщества, в которые ты вступил"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Добавить фото",
      allDone: "Всё готово",
      allDoneBody: "Твоя лента готова. Приятного использования Hey!",
      continue: "Продолжить",
      dismiss: "Скрыть первые шаги",
      done: "Готово",
      firstPost: "Опубликуйте первый пост",
      follow: "Подпишитесь на 3 человек",
      goToFeed: "В мою ленту",
      joinGroup: "Вступите в сообщество",
      profile: "Добавьте фото профиля и описание",
      subtitle: "Несколько шагов, чтобы лента стала вашей.",
      title: "Первые шаги в Hey"
    },
    guestFeed: {
      message: "Ставь лайки, отвечай и начинай зарабатывать.",
      title: "Присоединяйся к Hey"
    },
    hero: {
      subtitle: "Hey - децентрализованная социальная платформа без разрешений.",
      subtitleSecond: "Начните зарабатывать на контенте прямо сейчас.",
      title: "Добро пожаловать в Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Загрузка новых постов",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ новых постов",
    newPostsPlural: "{count} новых постов",
    newPostsShowAria: "Показать {label}",
    newPostsSingular: "1 новый пост",
    noPostsFound: "Посты не найдены!",
    noPostsYet: "Постов пока нет!",
    pullToRefresh: {
      pull: "Потяните, чтобы обновить",
      refreshing: "Обновление…"
    },
    socialPaymentFeeCheckUnavailable:
      "Проверка комиссии социальных платежей временно недоступна. Попробуйте через мгновение.",
    socialPaymentFeeFilterUnavailable:
      "Не удалось проверить комиссии социальных платежей в блокчейне. Посты и комментарии скрыты, пока нет подключения к сети.",
    suggested: {
      empty: "Нечего предложить"
    }
  },
  installApp: {
    action: "Установить",
    gotIt: "Понятно",
    stepAdd: "Выберите «На экран „Домой“» и открывайте Hey оттуда",
    stepMenu: "Откройте меню браузера",
    stepShare: "Нажмите значок «Поделиться» в браузере",
    stepsSubtitle: "Два касания — и Hey рядом с другими приложениями.",
    stepsTitle: "На экран «Домой»",
    subtitle: "Быстрее и плавнее — прямо с главного экрана.",
    title: "Установите Hey на телефон"
  },
  language: {
    chinese: "Китайский",
    description: "Выберите язык, который хотите использовать в Hey.",
    english: "Английский",
    french: "Французский",
    german: "Немецкий",
    indonesian: "Индонезийский",
    japanese: "Японский",
    malay: "Малайский",
    russian: "Русский",
    spanish: "Испанский",
    tamil: "Тамильский",
    title: "Язык",
    translation: {
      autoTranslate: "Переводить публикации автоматически",
      autoTranslateHint:
        "Автоматически переводить публикации на других языках в вашей ленте.",
      neverTranslateFrom: "Никогда не переводить с",
      neverTranslateFromHint:
        "Всегда оставлять публикации на выбранном языке без перевода.",
      off: "Выкл.",
      skipKnownLanguages: "Пропускать языки браузера",
      skipKnownLanguagesHint:
        "Не переводить автоматически языки, указанные в браузере.",
      title: "Перевод публикаций"
    },
    turkish: "Турецкий",
    ukrainian: "Украинский",
    vietnamese: "Вьетнамский"
  },
  lifi: {
    allChains: "Все сети",
    approving:
      "Разрешите этому маршруту использовать ваш {symbol}. Пока ничего не уходит.",
    arrivedNotice: "Ваш перевод дошёл",
    back: "Назад",
    balance: "Баланс {amount}",
    balanceFailed: "Баланс недоступен",
    basePageDescription:
      "Base: мост и обмен меняет ETH на USDC в Base. Перед подтверждением Hey показывает живую котировку.",
    bestOf: "лучший из {count}",
    carriers: "Кого спрашивать?",
    carriersHint:
      "У выключенных цену не спрашиваем. Чем больше включено, тем лучше цена.",
    checkAmount: "Проверьте сумму",
    checkRecipient: "Проверьте получателя",
    checkWallet: "Отправится сразу после подтверждения.",
    completedNote: "Ваши деньги на месте.",
    connectWallet: "Подключить кошелёк",
    cost: "Расходы",
    costCarrier: "Комиссия перевозчика",
    costMixed: "Перевозчик и цена",
    costNetwork: "Комиссия сети",
    costPrice: "Разница в цене",
    custom: "Своё",
    declined: "Не подтверждено в кошельке. Ничего не отправлено.",
    duration: "Придёт через",
    dustHidden: "Скрыто мелких балансов: {count}",
    elsewhere: "В других сетях",
    emptySearch: "Нет токена по этому запросу.",
    enterAmount: "Введите сумму",
    exchangeFrom: "Что отправляете?",
    exchangeTab: "Мост и обмен",
    exchangeTo: "Что хотите получить?",
    factFeeBody:
      "Вы платите только сетям и тому, кто переносит деньги. Сколько это стоит, видно до отправки.",
    factFeeTitle: "Hey не берёт комиссию",
    factFriendBody:
      "В Lens достаточно имени на Hey. В других сетях вставьте адрес кошелька.",
    factFriendTitle: "Можно отправить другу",
    factPriceBody:
      "LI.FI, Relay, Across и Gas.zip опрашиваются одновременно. Первым стоит тот, с кем вы получите больше.",
    factPriceTitle: "Лучшая цена находится сама",
    factWalletBody:
      "У Hey нет доступа к вашему кошельку. Ничего не уйдёт, пока вы не подтвердите это там.",
    factWalletTitle: "Деньгами управляете только вы",
    failedNote:
      "Транзакция не прошла. Проверьте баланс, прежде чем пробовать снова.",
    feeFree: "Нет",
    from: "Вы отправляете",
    gasEach: "На сеть",
    gasEmpty: "пусто",
    gasForEach: "по {amount}",
    gasIntro: "Отправьте сразу в несколько сетей то, чем там платят комиссию.",
    gasOut: "пока нет",
    gasReserveRequired:
      "Оставьте немного {symbol} на комиссию сети. Можно отправить до {amount}.",
    gasTab: "Газ",
    gasWhere: "В какие сети?",
    heyFee: "Комиссия Hey",
    hideBalances: "Скрыть балансы",
    hideDust: "Скрыть мелкие балансы",
    highImpact: "Я теряю {amount} ({percent}) и принимаю это.",
    history: "Ваши переводы",
    historyClear: "Очистить историю",
    historyEmpty: "Переводов пока нет",
    historyEmptyHint:
      "Первый появится здесь. За ним можно следить, даже если закрыть страницу.",
    historyNote: "Хранится только на этом устройстве.",
    howItWorks: "Как это работает",
    indexPageDescription:
      "Мост и обмен в Hey переводит ETH из Base в газовый токен другой сети, включая GHO в Lens, после живого маршрута.",
    indexPageTitle: "Мост и обмен токенов в Hey",
    insufficientCta: "Недостаточно {symbol}",
    inYourWallet: "В вашем кошельке",
    lensBridgeLink: "Открыть мост Lens",
    max: "Макс.",
    minimum: "Не меньше",
    modeLabel: "Режим моста",
    mostTraded: "Самые торгуемые",
    networkCount: "Сетей: {count}",
    networkHeading: "Мост в {name}",
    networkNotFound: "Сети с таким названием нет.",
    networkNotFoundDescription:
      "Этой сети моста нет в Hey. Откройте список и выберите поддерживаемую сеть EVM.",
    networkNotFoundTitle: "Сеть моста не найдена | Hey",
    networkPageDescription:
      "{name}: мост и обмен отправляет ETH из Base в {symbol}, газовый токен {name}, по живому маршруту Hey.",
    networkPageTitle: "{name}: мост и обмен в Hey",
    networks: "Сети",
    networksFailed:
      "Сети не загрузились. Проверьте соединение и попробуйте ещё раз.",
    newTransfer: "Новый перевод",
    noGas:
      "В сети {network} у вас нет {symbol} на комиссию. Если её не оплатит кошелёк, перевод не пройдёт.",
    noRouteHint:
      "Сейчас для этого нет маршрута. Попробуйте другую сумму или токен.",
    noRouteMuted:
      "Никто из включённых это не переводит. Включите остальных в настройках.",
    nothingSent:
      "Похоже, из кошелька ничего не ушло. Загляните в него, прежде чем пробовать снова.",
    notListed: "Нет в списке? Введите название или адрес.",
    otherRecipient:
      "Перевод уйдёт на другой кошелёк: {address}. Проверьте адрес, отменить его нельзя.",
    ownerRequired:
      "Подключите кошелёк владельца этого аккаунта Lens, чтобы пользоваться мостом.",
    ownerRequiredTitle: "Переключитесь на кошелёк владельца",
    pageTitle: "Мост",
    paste: "Вставить",
    personReceived: "Деньги у {name}.",
    personReceives: "Это получит {address}. После отправки вернуть нельзя.",
    pin: "Закрепить сеть",
    priceMoved: "Цена изменилась. Раньше было {amount}.",
    pricesFailed:
      "Не удалось получить цены. Проверьте соединение и попробуйте ещё раз.",
    quoteAria: "Живая цена, обновляется сама",
    quoting: "Ищем лучшую цену…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Вы получите",
    recentlyUsed: "Недавние",
    recipient: "Получатель",
    recipientAddress: "Адрес кошелька",
    recipientAddressPlaceholder: "Адрес кошелька, начинается с 0x",
    recipientFollowed: "Ваши подписки",
    recipientForget: "Убрать {name} из списка",
    recipientHint:
      "Чтобы отправить другу, найдите его имя на Hey или вставьте адрес кошелька.",
    recipientHintAddress:
      "Чтобы отправить другу, вставьте адрес его кошелька. Имена Hey работают только в Lens.",
    recipientInvalid: "Введите действительный адрес.",
    recipientIsBurn:
      "У этого адреса нет владельца. Отправленные туда деньги пропадут.",
    recipientIsContract:
      "{address} в сети {network} — это контракт. Не отправляйте, если не уверены, что деньги можно вывести.",
    recipientIsToken: "Это адрес токена, а не кошелька.",
    recipientLensOnly:
      "{address} может получать только в Lens. Для {network} введите адрес кошелька.",
    recipientOnConnect: "Станет известно после подключения кошелька",
    recipientOwnAccount: "Ваш аккаунт Hey · {name}",
    recipientOwnAccountHint: "Чтобы тратить на Hey",
    recipientPlaceholder: "Имя на Hey или адрес 0x",
    recipientRecent: "Недавние получатели",
    recipientTitle: "Кто получит?",
    recipientUnused:
      "{address} ещё не использовался в сети {network}. Проверьте адрес: отменить будет нельзя.",
    recipientUse: "Отправить на этот адрес в сети {network}",
    refreshPrice: "Обновить цену",
    refunded: "Деньги вернулись",
    refundNote: "Доставить не удалось, деньги вернулись на исходный кошелёк.",
    repeat: "Повторить",
    requestCopied: "Ссылка скопирована. Кто её откроет, отправит вам.",
    requestLink: "Ссылка для оплаты мне",
    resetSettings: "Сбросить настройки",
    review: "Проверить",
    reviewOnce: "Кошелёк попросит подтверждение.",
    reviewTwice:
      "Кошелёк может спросить дважды: сначала доступ к {symbol}, затем подтверждение.",
    route: "Маршрут",
    routeBest: "Баланс",
    routeBestHint:
      "Сначала то, что оставит больше, но без долгого ожидания ради пары центов.",
    routeCheap: "Лучшая цена",
    routeCheapHint: "Первым стоит маршрут, с которым вы получите больше.",
    routeFast: "Быстрее всего",
    routeFastHint:
      "Первым стоит самый быстрый маршрут. Он может стоить чуть дороже.",
    routeLimit: "За один раз этот маршрут переносит примерно до {amount}.",
    routeTitle: "Что важнее?",
    search: "Поиск",
    searchEverywhere: "Искать во всех сетях",
    searchNetworkPlaceholder: "Поиск сетей",
    searchTokenPlaceholder: "Поиск по имени или адресу",
    selectChain: "Выбрать сеть",
    sendToSelf: "Ваш кошелёк",
    settings: "Настройки",
    shareTitle: "Поделиться переводом",
    showAllNetworks: "Все сети: {count}",
    showFewerNetworks: "Свернуть",
    slippage: "Допустимое изменение цены",
    slippageAuto: "Авто",
    slippageHigh: "Это много. В итоге вы можете получить заметно меньше.",
    slippageHint:
      "Если цена сдвинется против вас больше чем на {percent}, обмен отменится.",
    slippageLow: "Это очень мало. Обмен может не пройти.",
    staleNote:
      "Больше суток нет новостей. Состояние видно по ссылке на транзакцию.",
    stalledHint: "Кошелёк всё ещё ждёт. Откройте его и найдите запрос.",
    startBridge: "Отправить {amount} {symbol}",
    startSwap: "Обменять",
    stateFailed: "Не прошёл",
    stateRefunded: "Возвращён",
    stateStale: "Нет новостей",
    statusCompleted: "Деньги дошли",
    statusFailed: "Не получилось",
    statusPending: "В пути",
    statusPendingHint: "Страницу можно закрыть. Перевод продолжится.",
    stepSign: "Подтвердите в кошельке",
    supportedNetworks: "Куда?",
    swapCompleted: "Обмен выполнен",
    swapDirection: "Поменять направление",
    switchAccount: "Сменить аккаунт",
    switching: "Сначала переключите кошелёк на {network}.",
    tagCheapest: "Выгоднее",
    tokenBack: "Выбрать другой",
    tokenDoubt: "Не проверен",
    tokenFlagged:
      "Проверка безопасности сочла {symbol} рискованным. Возможно, продать его не получится, и вы потеряете деньги.",
    tokenFlaggedTitle: "Рискованный токен",
    tokenUnverified:
      "Название {symbol} может взять кто угодно, а этот токен никто не проверял. Убедитесь, что это адрес нужного токена.",
    tokenUnverifiedTitle: "Непроверенный токен",
    tokenUse: "Всё равно взять",
    topUp: "Добавить {symbol} на {amount}",
    topUpHint: "Там нет {symbol} на комиссии.",
    topUpMissing: "На этом маршруте нельзя.",
    topUpRow: "Придёт вместе",
    transaction: "Транзакция",
    tryAgain: "Попробовать снова",
    unknownToken: "Этого адреса нет в списке токенов.",
    unpin: "Открепить",
    useAmount: "Продолжить с {amount}",
    viewTransfer: "Показать",
    walletMissing:
      "Это смарт-кошелёк, которого нет в сети {network}. Деньги, отправленные туда, могут оказаться недоступны.",
    walletMissingConsent: "Я понимаю. Всё равно отправить.",
    writeCoins: "Писать сумму в токенах",
    writeDollars: "Писать сумму в долларах",
    yourPick: "ваш выбор"
  },
  messages: {
    accept: "Принять",
    attach: "Прикрепить фото или файл",
    attachmentAfterAccept: "Примите, чтобы посмотреть",
    attachmentEmpty: "Файл пустой. Выберите другой.",
    attachmentOpen: "Открыть вложение",
    attachmentPreparing: "Подготовка…",
    attachmentTapToReceive: "Нажмите, чтобы скачать",
    attachmentTooLarge: "Файлы — до 25 МБ.",
    block: "Заблокировать",
    blockedByMe:
      "Вы заблокировали {name}. Разблокируйте аккаунт в профиле, чтобы видеть и отправлять сообщения.",
    blockedMe: "Вы не можете написать {name}.",
    cannotSend: "Сейчас вы не можете отправлять сообщения в этой беседе.",
    conversations: "Беседы",
    delivered: "Доставлено",
    deliveryConnecting: "Подключение к входящим {name}…",
    deliveryWaiting: "Будет доставлено, когда {name} откроет Hey.",
    discard: "Удалить",
    emptyBody:
      "Начните беседу с кем угодно в Lens. Сообщения привязаны к вашему аккаунту.",
    emptyTitle: "Сообщений пока нет",
    failed: "Не доставлено",
    firstMessageHint:
      "Это начало вашей беседы. Первое сообщение придёт {name} как запрос на переписку.",
    guestPoints:
      "Пишите кому угодно в Lens · Принимайте запросы · Входящие привязаны к аккаунту",
    guestTitle: "Присоединяйтесь к Hey, чтобы видеть сообщения",
    ignore: "Игнорировать",
    loadEarlier: "Загрузить более ранние сообщения",
    loadFailed: "Не удалось загрузить сообщения",
    loading: "Загрузка сообщений",
    message: "Сообщение",
    newChat: "Новое сообщение",
    newChatPlaceholder: "Найти людей в Lens",
    newMessagesBelow: "Новые сообщения",
    noConversations: "Пока нет переписок.",
    noPreview: "Сообщений пока нет",
    noRequests: "Нет запросов на переписку.",
    notSentRetry: "Не отправлено · Нажмите, чтобы повторить",
    placeholderTo: "Написать {name}",
    queued: "В очереди",
    removeAttachment: "Удалить вложение",
    request: "Запрос",
    requestBody: "{name} хочет написать вам. Примите запрос, чтобы ответить.",
    requests: "Запросы",
    requestsHint:
      "Здесь появляются те, кто пишет вам впервые. Примите, чтобы ответить, или проигнорируйте, чтобы убрать запрос.",
    requestTitle: "Запрос на переписку",
    send: "Отправить",
    sending: "Отправка",
    sent: "Отправлено",
    signInAgain: "Войдите снова, чтобы открыть сообщения.",
    title: "Сообщения",
    tooLong: "Сообщение может содержать до 4000 символов.",
    unread: "Не прочитано",
    unreadCount: "Непрочитанных: {count}",
    viewProfile: "Открыть профиль"
  },
  navbar: {
    accountMenu: "Меню аккаунта",
    bookmarks: "Закладки",
    bridge: "Мост",
    closeMenu: "Закрыть меню",
    connect: "Connect",
    createPost: "Создать пост",
    darkMode: "Тёмная тема",
    groups: "Сообщества",
    home: "Главная",
    leaderboard: "Рейтинг",
    lightMode: "Светлая тема",
    login: "Войти",
    logout: "Выйти",
    menu: "Меню",
    notifications: "Уведомления",
    premium: "Premium",
    profile: "Профиль",
    search: "Поиск",
    settings: "Настройки",
    stock: "Акции",
    support: "Поддержка",
    switchAccount: "Сменить аккаунт",
    switchAccountConnectWallet: "Подключите кошелёк, чтобы сменить аккаунт",
    switchAccountFailedToLoad: "Не удалось загрузить аккаунты",
    switchAccountLoading: "Загрузка аккаунтов",
    switchAccountNoWalletTitle: "Кошелёк не подключён",
    wallet: "Кошелёк",
    yourAccount: "Ваш аккаунт",
    yourProfile: "Ваш профиль"
  },
  notifications: {
    andName: "и {name}",
    andOthers: "и ещё {count}",
    approvedJoinRequest: "одобрил(а) ваш запрос на вступление",
    collectedYour: "собрал(а) ваш пост",
    collectedYourMany: "собрали ваш пост",
    commentedOnComment: "прокомментировал(а) ваш комментарий",
    commentedOnPost: "прокомментировал(а) ваш пост",
    emptyActions: "Пока нет действий",
    emptyComments: "Пока нет комментариев",
    emptyDislikes: "Пока нет дизлайков",
    emptyInbox: "Входящих нет!",
    emptyInboxHint: "Здесь появятся лайки, ответы, новые подписчики и чаевые.",
    emptyLikes: "Пока нет лайков",
    emptyMentions: "Пока нет упоминаний",
    emptyTips: "Пока нет чаевых",
    failedToLoad: "Не удалось загрузить уведомления",
    feed: {
      actions: "Действия",
      all: "Все",
      allShort: "Все",
      comments: "Комментарии",
      commentsShort: "Комментарии",
      dislikes: "Дизлайки",
      dislikesShort: "Дизлайки",
      likes: "Лайки",
      likesShort: "Лайки",
      mentions: "Упоминания",
      mentionsShort: "Упоминания",
      tips: "Чаевые",
      tipsShort: "Чаевые"
    },
    followed: "подписался(ась) на вас",
    followedMany: "подписались на вас",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "оценил(а) ваш комментарий",
    likedCommentMany: "оценили ваш комментарий",
    likedYour: "оценил(а) ваш пост",
    likedYourMany: "оценили ваш пост",
    markAllRead: "Отметить все как прочитанные",
    markRead: "Прочитано",
    mentionedInComment: "упомянул(а) вас в комментарии",
    mentionedInPost: "упомянул(а) вас в посте",
    openNotification: "Открыть уведомление",
    postDeleted: "Этот пост удалён.",
    quotedPost: "процитировал(а) ваш пост",
    rejectedJoinRequest: "отклонил(а) ваш запрос на вступление",
    repostedYour: "сделал(а) репост вашего поста",
    repostedYourMany: "сделали репост вашего поста",
    selectToPreview: "Выберите уведомление для просмотра",
    tippedYou: "оставил(а) вам чаевые",
    tippedYour: "оставил(а) чаевые на ваш пост",
    tippedYourWithAmount: "оставил(а) чаевые {amount} {symbol} на ваш пост",
    tippedYouWithAmount: "отправил(а) вам чаевые {amount} {symbol}",
    today: "Сегодня",
    tokenReceived: "Вы получили {amount} {symbol}",
    votedInYourPoll: "проголосовал(а) в вашем опросе",
    votedInYourPollMany: "проголосовали в вашем опросе",
    yesterday: "Вчера",
    you: "вы"
  },
  post: {
    actions: {
      comment: "Комментарий",
      commentsCount: "{count} комментариев",
      dislike: "Дизлайк",
      like: "Нравится",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Репост",
      repostOrQuote: "Репост или цитата",
      repostsAndQuotesCount: "{count} репостов и цитат",
      undislike: "Убрать дизлайк",
      unlike: "Убрать лайк",
      views: "Просмотры Hey"
    },
    collect: {
      available: "доступно {count}",
      collected: "Собрано",
      collectNow: "Собрать сейчас",
      collectors: "{count} коллекционер(ов)",
      collectorsTitle: "Коллекционеры",
      count: "{count} сбор(ов)",
      ended: "Этот сбор завершён",
      feeRecipients: "Получатели комиссии",
      loginToCollect: "Войдите, чтобы собрать",
      percentCollected: "Собрано {percent}%",
      platformFeeAmount: "~{fee} {currency} (2,5%)",
      revenue: "Доход:",
      saleEndedOn: "Продажа завершилась:",
      saleEnds: "Продажа заканчивается:",
      soldOut: "Этот сбор распродан",
      success: "Успешно собрано",
      title: "Сбор",
      token: "Токен:",
      unavailable: "Действие сбора недоступно"
    },
    contentWarning: {
      hidden: "Эта публикация помечена как {label}",
      hide: "Скрыть",
      nsfw: "NSFW",
      sensitive: "Чувствительный",
      show: "Показать",
      spoiler: "Спойлер"
    },
    edited: " · Изменено",
    editedLabel: "Изменено",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Открыть в Hey",
      unavailable: "Этот пост нельзя встроить."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "опубликовано в {name}",
      reposted: "сделал(а) репост"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Не удалось зарегистрировать действие с постом, публикацию не удалось удалить автоматически.",
      configureFailed: "Не удалось настроить действие с постом",
      configureModuleFailed:
        "Публикации не удалось зарегистрировать сетевой модуль комиссии. Она удалена; попробуйте снова.",
      executeDeleteFailed:
        "Оплата комиссии не удалась, публикацию не удалось удалить автоматически. Удалите её из профиля или повторите, когда будет GHO.",
      feeNotPaid:
        "Публикация не сохранена: сетевая комиссия GHO не оплачена. Пополните аккаунт Lens токеном GHO и попробуйте снова.",
      feeStillPending:
        "Сетевая комиссия всё ещё ожидается. Ваша публикация сохранена; пополните GHO и повторите попытку.",
      feeUnpayable:
        "Эту сетевую комиссию больше нельзя оплатить: корневой пост ветки удалён в блокчейне. Задолженности нет.",
      gasBalanceRequired:
        "Для этого действия нужен GHO для газа сети в подключённом кошельке. Спонсорство недоступно, а аккаунт Lens не может оплатить газ напрямую.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Оплата сетевой комиссии с вашего аккаунта Lens. Не закрывайте эту вкладку.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Сетевая комиссия за эту публикацию уже оплачена.",
      resumeFailed:
        "Не удалось завершить ожидающую сетевую комиссию. Попробуйте снова.",
      resumeInProgress: "Возобновление ожидающей сетевой комиссии…",
      resumeSuccess: "Ожидающая сетевая комиссия завершена.",
      retryFeeStep: "Повторить шаг комиссии",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Публикация удалена, так как сетевая комиссия не была оплачена вовремя.",
      socialPaymentFailed: "Социальный платёж не удался",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Просмотреть ожидающие комиссии"
    },
    hiddenByAuthor: "{type} скрыт(а) автором",
    hiddenComments: {
      hide: "Скрыть скрытые комментарии",
      show: "Показать скрытые комментарии",
      toggleAria: "Переключить скрытые комментарии"
    },
    linkPreview: {
      sharedLink: "Ссылка в посте"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "В закладки",
      bookmarkSuccess: "Пост добавлен в закладки!",
      copyCommentText: "Копировать текст комментария",
      copyEmbedCode: "Копировать код встраивания",
      copyLink: "Копировать ссылку",
      copyLinkAria: "Копировать ссылку на пост",
      copyPostText: "Копировать текст поста",
      delete: "Удалить",
      edit: "Редактировать",
      embedCodeCopied: "Код встраивания скопирован в буфер обмена!",
      hideComment: "Скрыть комментарий",
      hideCommentSuccess: "Комментарий скрыт",
      linkCopied: "Скопировано в буфер обмена!",
      more: "Ещё",
      notInterested: "Не интересно",
      notInterestedSuccess: "Отмечено как неинтересное",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Убрать из закладок",
      report: "Пожаловаться на пост",
      share: "Поделиться",
      shareAria: "Поделиться постом",
      shareViaEmail: "Поделиться по email",
      shareViaTelegram: "Поделиться в Telegram",
      shareViaWhatsapp: "Поделиться в WhatsApp",
      shareViaX: "Поделиться в X",
      showTranslation: "Показать перевод",
      textCopied: "Содержимое скопировано в буфер обмена!",
      translate: "Перевести",
      translateFailed: "Не удалось перевести пост",
      translateSuccess: "Перевод готов",
      translateUnchanged: "Этот пост уже на вашем языке",
      unbookmarkSuccess: "Пост убран из закладок!",
      undoNotInterested: "Отменить «Не интересно»",
      undoNotInterestedSuccess: "Отменено «Не интересно»",
      unhideComment: "Показать комментарий",
      unhideCommentSuccess: "Комментарий снова виден",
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
    openPost: "Открыть пост",
    page: {
      cannotCommentMessage: "У вас нет разрешения комментировать этот пост.",
      cannotCommentTitle: "Вы не можете комментировать этот пост",
      documentTitle: "{type} от {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Прокрутить наверх",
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
      comment: "Комментарий",
      post: "Пост",
      quote: "Цитата",
      repost: "Репост"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} успешно создан(а)!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Индексация Lens отстаёт примерно на {minutes} мин. Ваш пост уже в блокчейне и появится, как только она догонит.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Отправка…",
      postNotIndexedYet: "Пост ещё не проиндексирован",
      processingFailed: "Не удалось обработать {type}",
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
      tipped: "Чаевые {amount} {symbol}",
      view: "Просмотр"
    },
    quote: {
      comment: "Цитата комментария",
      post: "Цитата поста",
      removeAria: "Удалить цитату"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Будьте первым, кто процитирует!",
      failedToLoad: "Не удалось загрузить цитаты",
      title: "Цитаты"
    },
    relevantPeople: {
      failedToLoad: "Не удалось загрузить список",
      showMore: "Показать ещё",
      title: "Упомянутые профили"
    },
    repost: {
      again: "Сделать репост снова",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Репост",
      processingFailed: "Не удалось обработать репост",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Репост ещё обрабатывается. Обновите страницу через несколько секунд.",
      success: "Репост опубликован!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Отменить репост",
      undoSuccess: "Репост отменён"
    },
    showLess: "Показать меньше",
    showMore: "Показать больше",
    stats: {
      bookmark: "Закладка",
      bookmarksTitle: "Закладки",
      collect: "Сбор",
      collectorsTitle: "Коллекционеры",
      collectsTitle: "Сборы",
      comment: "Комментарий",
      commentsTitle: "Комментарии",
      dislike: "Дизлайк",
      dislikesTitle: "Дизлайки",
      earnings: "Доход",
      like: "Лайк",
      likesTitle: "Лайки",
      quote: "Цитата",
      quotesTitle: "Цитаты",
      repost: "Репост",
      repostsTitle: "Репосты",
      tip: "Чаевые",
      tippersTitle: "Оставившие чаевые",
      tipsTitle: "Чаевые",
      view: "Просмотр",
      viewsTitle: "Просмотры"
    },
    thread: {
      openRootAria: "Открыть корневой пост в начале ветки",
      rootPost: "Корневой пост"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Этот контент на вашем языке",
      button: "Перевести",
      buttonAria: "Перевести публикацию на ваш язык",
      failed: "Не удалось перевести",
      failedOffline: "Нет сети — не удалось перевести",
      failedRateLimited: "Переводчик занят — скоро повторим",
      failedTimeout: "Превышено время ожидания перевода",
      loading: "Перевод…",
      retry: "Перевести снова",
      showOriginal: "Показать оригинал",
      showOriginalAria: "Показать оригинальный текст публикации",
      showTranslated: "Показать перевод",
      showTranslatedAria: "Показать переведённый текст публикации",
      toggleOriginal: "Оригинал",
      toggleTranslation: "Перевод",
      translatedFrom: "Переведено {language}",
      translationReady: "Перевод готов",
      unknownSourceLanguage: "другого языка"
    },
    viewInfo: {
      body: "Сколько раз эту публикацию увидели.",
      dismiss: "Понятно",
      learnMore: "Как это работает",
      ownStats: "Посмотреть свою статистику",
      title: "Просмотры в Hey"
    },
    viewStats: {
      earningsHint: "Социальные платежи, которые принесла эта публикация",
      engagements: "Взаимодействия",
      engagementsHint:
        "Все действия в Hey с этой публикацией: лайки, дизлайки, ответы, репосты, цитаты, закладки, чаевые и коллекции.",
      openAnalytics: "Открыть аналитику",
      rate: "Коэффициент вовлечённости",
      rateHint: "Взаимодействия, делённые на просмотры.",
      title: "Статистика публикации",
      views: "Просмотры в Hey",
      viewsHint: "Сколько раз эту публикацию увидели."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Так будет выглядеть ваше имя",
    checkout: {
      amountDue: "К оплате сегодня",
      annualPrice: "Годовая цена плана",
      cancel: "Отмена",
      confirmPay: "Подтвердить и оплатить",
      lensAccountBalance: "Баланс аккаунта Lens: {balance} {symbol}",
      newExpiryDate: "Новая дата окончания",
      quoteFailed: "Не удалось загрузить цену. Попробуйте снова.",
      renewExtensionNote:
        "Продление добавляет один год к текущей дате окончания. Подписка будет активна до {date}.",
      titleRenew: "Продлить {tier}",
      titleSubscribe: "Подписаться на {tier}",
      titleUpgrade: "Перейти на {tier}",
      upgradeCreditNote:
        "Неиспользованная часть текущего плана зачтена в сегодняшнем платеже."
    },
    compare: {
      allPosts: "Заметнее во «Всех постах»",
      badge: "Значок рядом с именем",
      dailyHp: "HP за задание",
      discussions: "Выше в обсуждениях",
      feature: "Функция",
      included: "Включено",
      notIncluded: "Не включено",
      referral: "Hey Points за приглашения",
      rewards: "Награды и рейтинг",
      title: "Сравнить планы",
      whoToFollow: "Приоритет в «Кого читать»",
      whoToFollowTop: "На первом месте",
      youMightLike: "Приоритет в «Вам может понравиться»"
    },
    connectOwner: "Подключите кошелёк, которому принадлежит этот аккаунт Lens",
    footerNote:
      "Подписка списывается в {symbol} с кошелька аккаунта Lens. План действует один год; при повторной покупке срок продлевается от текущей даты окончания.",
    gift: {
      balance: "Баланс {amount} {symbol}",
      cannotGiftSelf: "Нельзя подарить Premium самому себе",
      description:
        "Подарите другому участнику Hey год значка, видимости и наград.",
      loadingRecipient: "Проверка подписки получателя…",
      notEnough: "Недостаточно {symbol} · Пополнить",
      recipient: "Получатель",
      recipientPlaceholder: "Поиск по @имени пользователя",
      recipientRequired: "Выберите получателя для подарка Premium",
      submit: "Отправить подарок",
      success: "Подарок Premium уже в пути. Значок сразу появится в профиле.",
      tier: "План",
      tierRenew: "Продлить",
      tierSubscribe: "Новая подписка",
      tierUpgrade: "Повысить план",
      title: "Подарить Premium"
    },
    guestCta: "Зарегистрируйтесь и получите {tier}",
    hero: {
      subtitle:
        "Выделяйтесь цветным значком, пусть ваши посты видят чаще, и участвуйте в Hey Points и наградах.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Заметнее во «Всех постах»",
      badge: "Значок {tier}",
      doubleHp: "2 HP за задание, до 10 HP в день",
      followPriority: "Приоритет в рекомендациях",
      includesBasic: "Всё из Basic",
      includesPro: "Всё из Pro",
      rewards: "Награды и рейтинг"
    },
    insufficientBalance: "Недостаточно GHO на аккаунте Lens",
    insufficientLensAccountBalance:
      "Недостаточно GHO на аккаунте Lens. Пополните баланс, чтобы продолжить.",
    lensAccountBalanceDetails:
      "Баланс аккаунта Lens: {balance} {symbol}. Требуется: {required} {symbol}.",
    lowerTierUnavailable: "Недоступно",
    lowerTierUnavailableHint:
      "Переход на более низкий план недоступен при активной подписке.",
    mostPopular: "Самый популярный",
    noActiveSubscription:
      "Ваша подписка Premium больше не активна. Оформите подписку заново вместо повышения плана.",
    notLoggedIn: {
      message:
        "Войдите, чтобы просматривать тарифы, управлять подпиской и дарить Premium.",
      pageTitle: "Premium",
      title: "Войдите, чтобы получить доступ к Premium"
    },
    pageTitle: "Premium",
    perYear: "в год",
    plans: {
      title: "Выделяйтесь целый год"
    },
    renew: "Продлить",
    renewSuccess: "Premium успешно продлён",
    status: {
      activeUntil: "Активен до {date}",
      loading: "Загрузка подписки…",
      none: "Нет активной подписки Premium",
      title: "Ваша подписка"
    },
    subscribe: "Подписаться",
    subscribeSuccess: "Подписка Premium активирована",
    tierDescription:
      "Значок {tier} рядом с именем: в профиле, постах и упоминаниях",
    tierDescriptionAllPostsVisibility: "Ваши посты заметнее в «Все посты»",
    tierDescriptionDiscussionsExtraVisibility: "Ваш голос выше в «Обсуждениях»",
    tierDescriptionDoubleHp: "2 HP за задание, до 10 HP в день",
    tierDescriptionEnterprise:
      "Высший план для бизнеса и частных пользователей",
    tierDescriptionIncludesBasicBenefits: "Всё из Basic и значок Pro",
    tierDescriptionIncludesProBenefits: "Всё из Pro и значок Ultra",
    tierDescriptionReferralLink: "Пригласите друга и зарабатывайте Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Будьте среди первых в «Вам может понравиться»",
    tierDescriptionUserRewardsEligibility:
      "Участвуйте в наградах и попадите в рейтинг",
    tierDescriptionWhoToFollowPriority: "Появляйтесь раньше в «Кого читать»",
    tierDescriptionWhoToFollowTopPriority:
      "Вас рекомендуют первыми в «Кого читать»",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Пополнить аккаунт Lens",
    upgrade: "Перейти на {tier}",
    upgradeButton: "Повысить",
    upgradeDueToday: "к оплате сегодня",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium успешно обновлён"
  },
  search: {
    accounts: "Аккаунты",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Очистить всё",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Попробуйте искать людей или ключевые слова",
    failedLoadAccounts: "Не удалось загрузить аккаунты",
    failedLoadGroups: "Не удалось загрузить сообщества",
    failedLoadPosts: "Не удалось загрузить посты",
    fieldPlaceholder: "Люди, посты, сообщества",
    groups: "Сообщества",
    guestPosts: {
      message: "Войдите с аккаунтом Lens, чтобы искать публикации в Hey.",
      title: "Войдите, чтобы искать публикации"
    },
    lookElsewhere: "Возможно, это в соседней вкладке.",
    noAccounts: "По запросу «{query}» аккаунтов нет",
    noGroups: "По запросу «{query}» сообществ нет",
    noPosts: "По запросу «{query}» постов нет",
    posts: "Посты",
    recentTitle: "Недавние запросы",
    removeRecent: "Убрать {name} из недавних запросов",
    searchingUsers: "Поиск пользователей",
    shortcutCommunity: "Сообщество",
    shortcutStock: "Акция",
    shortcuts: "Быстрые переходы",
    shortcutTopic: "Тема",
    slowPostsSearch:
      "Поиск постов по частому слову может занять немного времени…",
    stockDocumentDescription:
      "Читайте посты Hey о {symbol} ({name}), токенизированной акции на Base. Торгуйте и следите за постами в Hey.",
    stockDocumentTitle: "{symbol} посты токенизированной акции в Hey",
    topicDocumentDescription:
      "Читайте свежие публикации и обсуждения о #{tag} в Hey и присоединяйтесь.",
    topicDocumentTitle: "#{tag}: публикации и обсуждения в Hey",
    validation: {
      queryMax: "Запрос не должен превышать 100 символов",
      queryMin: "Введите текст для поиска",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Аналитика",
    appearance: "Appearance",
    appearanceAutomatic: "Автоматически",
    appearanceDark: "Тёмная",
    appearanceLight: "Светлая",
    blocked: {
      empty: "Вы никого не блокируете!",
      failedToLoad: "Не удалось загрузить заблокированные аккаунты",
      pageTitle: "Заблокированные аккаунты",
      title: "Заблокированные аккаунты",
      unblock: "Разблокировать"
    },
    blockedAccounts: "Заблокированные аккаунты",
    common: {
      cancel: "Отмена",
      copied: "Скопировано в буфер обмена",
      link: "Ссылка",
      manage: "Управлять",
      remove: "Удалить",
      revoke: "Отозвать",
      save: "Сохранить",
      unlink: "Отвязать",
      unmanage: "Снять управление",
      update: "Обновить"
    },
    developer: "Разработчик",
    developerPage: {
      accessToken: "Ваш временный токен доступа",
      builderToken: "Ваш временный токен разработчика",
      clickToCopy: "Копировать",
      generateBuilderToken: "Создать токен разработчика",
      pageTitle: "Настройки разработчика",
      refreshToken: "Ваш временный токен обновления",
      securityWarning:
        "Храните эти токены в секрете. Любой, кто их получит, сможет действовать от имени аккаунта.",
      title: "Ваш временный токен доступа"
    },
    language: "Язык",
    manager: "Менеджер",
    managerPage: {
      accountNowManaged: "Аккаунт показан в переключателе аккаунтов",
      accountNowUnmanaged: "Аккаунт скрыт из переключателя аккаунтов",
      activeSignlessKeyRotationDue:
        "Ключ сессии безподписного постинга старше 30 дней. Удалите его здесь, затем обновите безподписной постинг, когда приложение предложит.",
      addingManager: "Добавление менеджера…",
      addManager: "Добавить менеджера",
      addManagerModal: "Добавить менеджера аккаунта",
      addressPlaceholder: "{address} или wagmi",
      canSpendFunds: "Может тратить средства",
      docsLink: "Как работают менеджеры аккаунта",
      emptyManaged: "Вы не управляете ни одним аккаунтом!",
      emptyManagers: "Менеджеры аккаунта не добавлены!",
      emptyUnmanaged: "Вы не скрыли ни одного аккаунта",
      failedLoadManaged: "Не удалось загрузить управляемые аккаунты",
      failedLoadManagers: "Не удалось загрузить менеджеров аккаунта",
      failedLoadUnmanaged: "Не удалось загрузить скрытые аккаунты",
      hideAccount: "Скрыть",
      lensManagerBadge: "Менеджер Lens",
      managedIntro: "Аккаунты Lens, управляемые тем же владельцем.",
      managerAccessRotationDue:
        "Этот менеджер не использовался 7 дней. Удалите его, если он больше не нужен.",
      managerAdded: "Менеджер успешно добавлен",
      managerRemoved: "Менеджер успешно удалён",
      managersIntro:
        "Менеджеры используются для действий вроде публикации постов и комментариев от вашего имени. Пожалуйста, не выдавайте права на расходы.",
      managersRemoved: "Удалено менеджеров: {count}",
      pageTitle: "Настройки менеджера",
      removeSelected: "Удалить выбранные ({count})",
      selectAllManagers: "Выбрать все",
      showAccount: "Показать",
      staleSignlessKeyRotationDue:
        "Этот ключ сессии безподписного постинга старше 30 дней и, возможно, больше не используется. Удалите его, чтобы снизить риск.",
      tabManaged: "Аккаунты",
      tabManagers: "Менеджеры",
      tabUnmanaged: "Скрытые",
      title: "Настройки менеджера",
      unmanagedIntro:
        "Аккаунты под вашим контролем, но не под вашим управлением.",
      wrongWalletDescription:
        "Переключитесь на нужный кошелёк, чтобы управлять этим аккаунтом.",
      wrongWalletTitle: "Переключите кошелёк"
    },
    monetize: "Супер-подписка",
    monetizePage: {
      amount: "Сумма",
      enterValidAmount: "Введите корректную сумму",
      pageTitle: "Настройки монетизации",
      payableIn: "Оплата в {symbol}",
      superFollow: "Супер-подписка",
      superFollowDescription:
        "Установите разовую плату в {symbol} для новых подписчиков.",
      superFollowRemoved: "Super Follow отключён",
      superFollowUpdated: "Super Follow обновлён"
    },
    mutedWords: {
      add: "Добавить",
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
        "Узнавайте, когда запас прочности по займу в USDC уменьшается.",
      loanAlertsFailed: "Не удалось сохранить настройку. Попробуйте ещё раз.",
      loanAlertsTitle: "Предупреждения о займе",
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
    personalize: "Персонализация",
    personalizePage: {
      accountAddress: "Адрес аккаунта",
      accountUpdated: "Аккаунт обновлён",
      apply: "Применить",
      avatar: "Аватар",
      bio: "О себе",
      bioPlaceholder: "Расскажите о себе!",
      cancel: "Отмена",
      changeAvatar: "Изменить фото профиля",
      changeCover: "Изменить обложку",
      cover: "Обложка",
      coverOptimalSize: "Оптимальный размер обложки",
      cropAvatar: "Обрезать фото",
      cropCover: "Обрезать обложку",
      cropHint: "Перетащите, чтобы сдвинуть",
      dropToUpload: "Отпустите, чтобы загрузить",
      imageHint:
        "PNG, JPG, GIF или WEBP · до 20 МБ · перетащите изображение на фото или обложку",
      imageTooLarge: "Изображение должно быть не больше 20 МБ",
      imageUnsupported: "Выберите изображение PNG, JPG, GIF или WEBP",
      imageUploadFailed:
        "Не удалось загрузить изображение. Попробуйте ещё раз.",
      imageUploading: "Загрузка изображения…",
      location: "Местоположение",
      locationPlaceholder: "Майами",
      name: "Имя",
      namePlaceholder: "Гэвин",
      pageTitle: "Настройки персонализации",
      removeCover: "Удалить обложку",
      title: "Персонализация",
      unsavedChanges: "Есть несохранённые изменения",
      upload: "Загрузить",
      validation: {
        bioMax: "О себе не должно превышать 260 символов",
        invalidWebsite: "Некорректный сайт",
        locationMax: "Местоположение не должно превышать 100 символов",
        nameMax: "Имя не должно превышать 100 символов",
        nameSymbols: "Имя аккаунта не должно содержать запрещённые символы",
        xMax: "Имя в X не должно превышать 100 символов"
      },
      website: "Сайт",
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
    sessions: "Сессии",
    sessionsPage: {
      currentDevice: "Это устройство",
      empty: "Вы не вошли ни на одном другом устройстве!",
      expiresAt: "Истекает -",
      failedToLoad: "Не удалось загрузить сессии",
      lastAccessed: "Последний доступ -",
      origin: "Источник -",
      pageTitle: "Настройки сессий",
      registered: "Зарегистрирована -",
      revokeConfirmDescription:
        "Сеанс на этом устройстве будет завершён, потребуется повторный вход.",
      revokeConfirmTitle: "Завершить сеанс?",
      revokeCurrentConfirmDescription:
        "Это ваш текущий сеанс. После завершения произойдёт немедленный выход.",
      revoked: "Сессия отозвана",
      title: "Сессии"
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
    title: "Настройки",
    username: "Имя пользователя",
    usernamePage: {
      link: "Привязать",
      linkConfirm:
        "Вы уверены, что хотите привязать это имя пользователя к аккаунту?",
      linkDescription:
        "Привяжите имя пользователя к аккаунту, чтобы показывать его публично - так другим будет проще найти и связаться с вами.",
      linkedTo: "Привязано к",
      linkHeading: "Привязать имя пользователя",
      linkSuccess: "Привязано",
      noUsernames: "Нет имён пользователя для привязки!",
      pageTitle: "Настройки имени пользователя",
      title: "Имя пользователя",
      unlinkDefaultHeading: "Отвязать имя по умолчанию",
      unlinkDescription:
        "Отвязка имени по умолчанию уберёт его из аккаунта - другим будет сложнее найти вас по уникальной идентичности в сети.",
      unlinkSuccess: "Отвязано"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Аккаунт не найден"
    },
    alert: {
      block: {
        description: "Вы уверены, что хотите заблокировать {username}?",
        success: "Успешно заблокировано",
        title: "Заблокировать аккаунт"
      },
      deletePost: {
        confirm: "Удалить",
        description:
          "Это нельзя отменить: пост будет удалён из аккаунта, лент подписчиков и результатов поиска Hey.",
        failed: "Не удалось удалить публикацию",
        success: "Пост удалён",
        title: "Удалить пост?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Вы уверены, что хотите скрыть {username}?",
        success: "Успешно скрыто",
        title: "Скрыть аккаунт",
        unmuteDescription:
          "Вы уверены, что хотите снова показывать {username}?",
        unmuteSuccess: "Снова показывается"
      },
      unblock: {
        success: "Успешно разблокировано"
      },
      unfollow: {
        description:
          "Его публикации больше не будут появляться в ленте «Подписки».",
        title: "Отписаться от @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Другое",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Добавить исполнителя",
      addCover: "Добавить обложку",
      addTitle: "Добавить название",
      pause: "Поставить аудио на паузу",
      play: "Воспроизвести аудио",
      validation: {
        invalidArtist: "Некорректное имя исполнителя",
        invalidCover: "Некорректное изображение обложки",
        invalidTitle: "Некорректное название аудио"
      }
    },
    avatarAlt: "Аватар",
    chooseFile: "Выбрать файл",
    error: {
      copied: "Скопировано",
      copyDetails: "Скопировать детали ошибки",
      description:
        "На нашей стороне что-то пошло не так. Попробуйте обновить страницу.",
      pageTitle: "500",
      refresh: "Обновить",
      reportHint: "Сообщите об этой ошибке команде Hey.",
      supportEmail: "support@hey.xyz",
      title: "Похоже, что-то пошло не так!"
    },
    feed: {
      scrollRestoreFailed: "Не удалось восстановить позицию прокрутки"
    },
    followers: {
      failedToLoad: "Не удалось загрузить подписчиков",
      failedToLoadFollowing: "Не удалось загрузить подписки",
      failedToLoadMutual: "Не удалось загрузить общих подписчиков"
    },
    modal: {
      actions: {
        empty: "Нет действий.",
        failedToLoad: "Не удалось загрузить действия"
      },
      deposit: "Пополнить",
      dislikes: {
        empty: "Нет дизлайков.",
        failedToLoad: "Не удалось загрузить дизлайки"
      },
      likes: {
        empty: "Нет лайков.",
        failedToLoad: "Не удалось загрузить лайки"
      },
      pinPost: "Pin to profile",
      reportAccount: "Пожаловаться на аккаунт",
      reportPost: "Пожаловаться на пост",
      reposts: {
        empty: "Нет репостов.",
        failedToLoad: "Не удалось загрузить репосты"
      },
      superFollow: "Супер-подписка"
    },
    notFound: {
      accountMessage:
        "Аккаунт с именем @{handle} не найден. Проверь имя пользователя и попробуй снова.",
      accountSearch: "Найти аккаунты",
      accountTitle: "Мы не нашли этот аккаунт",
      goHome: "На главную",
      message: "Эта страница не найдена.",
      pageTitle: "404",
      redirecting: "Переход на главную через {seconds} с",
      title: "Упс, потерялись‽"
    },
    notLoggedIn: {
      message: "Войдите, чтобы продолжить",
      pageTitle: "Не выполнен вход",
      title: "Вы не вошли в систему"
    },
    post: {
      attachmentsPrepareFailed: "Что-то пошло не так при подготовке вложений!",
      attachmentsUploadPartialFailed: "Некоторые вложения не загрузились",
      audioSizeLimit: "Размер аудио должен быть меньше {maxMb} МБ",
      editedSuccess: "Пост успешно отредактирован!",
      editingFailed: "Не удалось отредактировать пост",
      fileFormatNotAllowed: "Формат файла не разрешён.",
      imageSizeLimit: "Размер изображения должен быть меньше {maxMb} МБ",
      stillProcessing:
        "Пост ещё обрабатывается. Обновите страницу через мгновение.",
      uploadFailed: "Что-то пошло не так при загрузке!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Размер видео должен быть меньше {maxMb} МБ"
    },
    report: {
      description: "Описание",
      descriptionPlaceholder: "Укажите дополнительные сведения",
      failed: "Не удалось отправить жалобу",
      reason: {
        account: {
          impersonation: "Выдача себя за другого",
          other: "Другое",
          repetitiveSpam: "Повторяющийся спам"
        },
        post: {
          animalAbuse: "Жестокое обращение с животными",
          directThreat: "Прямая угроза",
          fakeEngagement: "Фальшивая активность",
          harassment: "Домогательства",
          hateSpeech: "Разжигание ненависти",
          impersonation: "Выдача себя за другого",
          manipulationAlgo: "Манипуляция алгоритмом",
          misleading: "Вводящий в заблуждение контент",
          misuseHashtags: "Неправильное использование хэштегов",
          nudity: "Нагота",
          offensive: "Оскорбительный контент",
          repetitive: "Повторяющийся контент",
          scam: "Мошенничество",
          selfHarm: "Самоповреждение",
          somethingElse: "Другое",
          unauthorizedSale: "Несанкционированная продажа",
          unrelated: "Нерелевантный контент",
          violence: "Насилие"
        }
      },
      selectType: "Выберите тип",
      submit: "Пожаловаться",
      successAccount: "Жалоба на аккаунт отправлена",
      successPost: "Жалоба на пост отправлена",
      type: "Тип",
      validation: {
        commentMax:
          "Дополнительные комментарии не должны превышать 260 символов"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Нет подходящих пользователей",
      searching: "Searching…"
    },
    signupTitle: "Регистрация",
    tip: {
      balance: "Баланс:",
      enterValidAmount: "Введите корректную сумму чаевых",
      loginToTip: "Войдите, чтобы оставить чаевые",
      submit: "Чаевые",
      submitAmount: "Чаевые {amount}",
      submitLabeled: "Чаевые {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Сумма",
      bridgeBaseToLensGho: "Мост в сеть Lens",
      continueAction: "Продолжить",
      deposit: "Внести {amount} {symbol}",
      depositSuccessful: "Пополнение успешно",
      enterValidAmount: "Введите корректную сумму",
      insufficientWalletBalance:
        "Недостаточно токенов в подключённом кошельке на Lens.",
      sufficientLensBalance:
        "На аккаунте Lens достаточно {symbol} ({balance}). Можно продолжить.",
      topUpAccount: "Пополнить аккаунт",
      transferFailed: "Перевод не удался"
    },
    ui: {
      search: "Поиск"
    },
    video: {
      live: "В ЭФИРЕ",
      pause: "Приостановить видео",
      play: "Воспроизвести видео",
      streamOffline: "Трансляция офлайн",
      streamPrivate: "Трансляция приватная"
    },
    wallet: {
      connectOrSwitch: "Подключите или переключите на нужный кошелёк!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Этот клейм добавляет бонус +7 HP",
        cardAria: "Открыть карту ежедневных HP",
        claimableBonusHint: "Этот клейм добавляет бонус +7 HP",
        claimableHint: "До бонуса +7 HP осталось {remaining} клеймов",
        claimableHintOne: "Последний клейм до бонуса +7 HP",
        claimableTitle: "+{hp} HP ждут вас",
        claimButton: "Получить +{hp} HP",
        claimedTitle: "+{hp} HP получено!",
        claimReady: "Можно забрать сейчас",
        completedSubtitle: "Новая карта начнётся завтра",
        completedTitle: "+{hp} HP! Карта заполнена",
        composeButton: "Создать публикацию",
        excludedSubtitle: "Этот аккаунт исключён из наград HP.",
        excludedTitle: "Ежедневные HP недоступны",
        nextClaimIn: "Следующий клейм через {hours} ч {minutes} мин",
        nextClaimInClock: "Следующий клейм через {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Следующий клейм через {minutes}:{seconds}",
        nextHint: "До бонуса +7 HP осталось {remaining} клеймов",
        notEligibleSubtitle:
          "Пост, комментарий, репост, цитата и сделка с акцией: каждое +{hp} HP, до {max} HP в день",
        notEligibleTitle: "Выполните задание сегодня",
        progress: "{progress}/7",
        stampBonus: "Бонус 7-го клейма",
        stampEmpty: "Клейм {step} пуст",
        stampFilled: "Клейм {step} завершён",
        stampNext: "Следующий клейм {step}",
        summary: "{progress}/7 клеймов, +{hp} HP заработано на этой карте",
        todayTitle: "Сегодняшние HP получены",
        tomorrowBonus: "Завтра +{hp} HP бонус",
        tomorrowReward: "Завтра +{hp} HP",
        topUpHint: "Новые задания выполнены. Добавьте их к сегодняшней награде",
        topUpSubtitle: "Добавлено к сегодняшней награде",
        unavailableSubtitle:
          "Мы повторим попытку автоматически. Попробуйте ещё раз через минуту.",
        unavailableTitle: "Ежедневные HP сейчас недоступны"
      },
      claimedTitle: "Ежедневный +{hp} HP получен",
      claiming: "Получение...",
      cta: "Получить +{hp} HP",
      description:
        "Задания принесли сегодня +{hp} HP. Заберите их до 00:00 UTC.",
      error: "Не удалось получить HP",
      excludedDescription:
        "Этот аккаунт исключён из наград HP, поэтому ежедневный HP недоступен.",
      ineligibleDescription:
        "Каждое задание даёт +{hp} HP: пост, комментарий, репост, цитата и сделка с акцией. До {max} HP в день.",
      maxedTitle: "Все задания выполнены: +{hp} HP сегодня",
      moreTasksHint: "Выполните оставшиеся задания и получите ещё +{hp} HP",
      resetAt: "Сброс в {time}",
      success: "+{hp} HP добавлен на ваш аккаунт",
      tasks: {
        aria: "Задания HP на сегодня",
        claimed: "Получено",
        comment: "Комментарий",
        heading: "Задания дня",
        post: "Пост",
        quote: "Цитата",
        ready: "Можно получить",
        repost: "Репост",
        reward: "+{hp} HP",
        stockTrade: "Сделка с акцией",
        todo: "Ещё не выполнено"
      },
      title: "Ежедневные Hey Points",
      todayTotal: "Сегодня {hp}/{max} HP",
      topUpDescription:
        "Новые задания принесли ещё +{hp} HP. Добавьте их к сегодняшней награде.",
      ultraNudge: "Оформите Ultra: 2 HP за задание, до 10 HP в день",
      unavailableDescription:
        "Не удалось проверить ежедневный HP. Повторная попытка произойдёт автоматически."
    },
    julyLeaderboard: {
      cta: "Смотреть таблицу лидеров",
      description:
        "Топ-20 активных создателей Basic, Pro и Ultra с наибольшим числом долей автора получают ежемесячные награды в GHO. Смотрите таблицу лидеров.",
      prize: "Ежемесячные награды GHO",
      title: "Награды создателей"
    },
    platformStats: {
      posts: "Посты с просмотрами",
      title: "Hey за всё время",
      views: "Просмотры"
    },
    popularCommunities: {
      memberPlural: "{count} участников",
      memberSingular: "{count} участник",
      showMore: "Показать все",
      title: "Популярные сообщества"
    },
    postAuthor: {
      title: "Автор"
    },
    premium: {
      description: "Вас заметят по значку, а посты будут видеть чаще.",
      featureBadge:
        "Цветной значок верификации в профиле, постах и упоминаниях",
      featureSupport: "Поддержите Hey и выделяйтесь в каждом разговоре",
      learnMore: "Смотреть планы",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Перейти на Ultra",
        description: "Верхняя строка, 2× ежедневных HP и значок Ultra.",
        featureBadge: "Цветной значок Ultra в профиле, постах и упоминаниях",
        featureEnterprise: "Идеально для команд и бизнеса",
        title: "Перейти на Ultra"
      },
      upgradeLabel: "Улучшить",
      upgradePro: {
        cta: "Перейти на Pro",
        description: "Появляйтесь раньше в «Кого читать».",
        featureBadge: "Цветной значок Pro в профиле, постах и упоминаниях",
        title: "Перейти на Pro"
      }
    },
    searchPlaceholder: "Поиск…",
    socialPayment: {
      description:
        "С Hey Social Payment комментарии, репосты и цитаты к вашим публикациям оплачиваются в GHO; часть каждой комиссии зачисляется вам.",
      eyebrow: "Распределение дохода",
      featureComments: "Доля дохода от комментариев, репостов и цитат",
      featureOnChain:
        "Комиссии взимаются в блокчейне по правилам Hey Social Payment",
      featureReposts: "Доля от репостов и цитат ваших постов",
      learnMore: "Социальная оплата",
      title: "Зарабатывайте на своём контенте"
    },
    stockMovers: {
      seeAll: "Все акции",
      title: "Главные движения сегодня"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Сейчас нет предложений.",
      loadRecommendationsFailed: "Не удалось загрузить рекомендации",
      loadSuggestionsFailed: "Не удалось загрузить предложения",
      showMore: "Показать все",
      suggestedForYou: "Рекомендуем подписаться",
      title: "Кого читать"
    }
  },
  stock: {
    actions: {
      announced: "Объявлено",
      applied: "Применено",
      dividend: "Денежные дивиденды",
      effectiveDate: "Вступает в силу {date}",
      exDate: "Экс-дата {date}",
      holderGainDividend:
        "Последние дивиденды реинвестированы и добавили {amount} акций к вашей позиции.",
      holderGainSplit: "Сплит добавил {amount} акций к вашей позиции.",
      note: "Дивиденды автоматически реинвестируются после налогов и комиссий. Баланс токенов не меняется: каждый токен теперь соответствует большему числу акций.",
      other: "Корпоративное действие",
      paymentDate: "Выплата {date}",
      perShare: "{value} на акцию",
      reverseSplit: "Обратный сплит {to}:{from}",
      shareGrowth: "{value} акций на токен",
      showAll: "Показать все",
      showLess: "Свернуть",
      split: "Сплит {to}:{from}",
      title: "Дивиденды и сплиты",
      txAria: "Открыть транзакцию в BaseScan (в новой вкладке)"
    },
    browse: {
      amount: "{amount} шт.",
      assetClassStocks: "Акции",
      avgCost: "Ср. цена {value}",
      avgCostShort: "Ср.",
      balancesLoading: "Читаем ваши балансы в Base…",
      breakdownByAssetClass: "По классу активов",
      breakdownByStock: "По акциям",
      chartNoData: "Нет данных для графика",
      contract: "Контракт",
      costBasis: "Затраты {value}",
      csvExported: "CSV скачан",
      dayChange: "24 ч",
      etfCategoryAll: "Все ETF",
      etfCategoryAria: "Категория ETF",
      etfCategoryCommodities: "Сырьё",
      etfCategoryCrypto: "Крипто",
      etfCategoryEquities: "Акции",
      etfCategoryTreasuries: "Облигации",
      etfEmpty: "Токенизированных ETF по этому фильтру пока нет.",
      exportCsv: "Экспорт CSV",
      hideAmounts: "Скрыть суммы",
      howItWorks: "Как это работает?",
      introAddFunds: "Пополнить USDC на Base",
      introCompliance: "Недоступно для резидентов США.",
      introPointPrice:
        "Каждый токен следует цене реальной акции с учётом сплитов и дивидендов.",
      introPointTrade: "Покупайте и продавайте за USDC за секунды прямо в Hey.",
      introPointWallet:
        "Токены хранятся в вашем собственном кошельке; Hey их не хранит.",
      ledgerTitle: "Позиции и CSV",
      marketClosed: "Рынок США закрыт",
      marketOpen: "Рынок США открыт",
      othersList: "Прочие · {count} акций",
      pnlDownload: "Скачать",
      pnlNet: "Итоговый P&L",
      pnlPartial:
        "Для части акций цена покупки неизвестна (получены переводом или куплены вне истории), поэтому они не учтены.",
      pnlRealized: "С продаж",
      pnlShare: "Поделиться карточкой P&L",
      pnlShareDialogTitle: "Карточка P&L",
      pnlShowAmounts: "Показывать суммы",
      pnlSyncing: "Читаем историю сделок…",
      pnlUntracked: "Цена неизвестна для {count}",
      portfolio7d: "7Д",
      positionTitle: "Ваша позиция",
      rowPnlLabel: "Итого",
      sectorAi: "ИИ и чипы",
      sectorCrypto: "Крипто",
      sectorEnergy: "Энергетика",
      sectorFinance: "Финансы",
      sectorHealthcare: "Здоровье",
      sectorTech: "Технологии",
      sortAria: "Сортировка",
      sortAToZ: "от А до Я",
      sortChange: "Изменение за 24 ч",
      sortHighFirst: "сначала большие",
      sortLowFirst: "сначала меньшие",
      sortName: "A–Z",
      sortPnl: "P&L",
      sortPopular: "Популярные",
      sortPrice: "Цена",
      sortValue: "Стоимость",
      sortZToA: "от Я до А",
      tabAll: "Все акции",
      tabEtfs: "ETF",
      tabPositions: "Мои позиции",
      tabsAria: "Список акций",
      tabTradable: "Можно купить в Hey",
      tabWatchlist: "Избранное",
      tokenInfo: "Данные токена",
      tradableEmpty: "Этот список ещё готовится. Загляните через минуту.",
      unpricedHint: "У этих акций пока нет цены, поэтому они не вошли в сумму.",
      watchlistAdd: "Добавить в избранное",
      watchlistEmpty:
        "Избранное пусто. Нажмите на звезду на странице акции, чтобы добавить её.",
      watchlistRemove: "Убрать из избранного"
    },
    detailTitle: "{name} ({symbol}): цена и график",
    empty: "Сейчас в сети Base нет доступных токенизированных акций.",
    error: "Не удалось загрузить балансы акций. Повторите попытку позже.",
    holdings: "Ваши балансы акций (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Загрузка балансов акций…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} без цены",
    portfolioValue: "Portfolio value",
    premium: {
      above: "В Base торгуется на {percent} выше стоимости акции",
      below: "В Base торгуется на {percent} ниже стоимости акции",
      hint: "Сравнивает цену, по которой токен торгуется в Base, с ценой самой акции.",
      inLine: "В Base торгуется на уровне стоимости акции"
    },
    pricing: "Ждём цену…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Дневной диапазон",
      liquidity: "Ликвидность пула в Base",
      previousClose: "Предыдущее закрытие",
      source: "Данные акции: Yahoo Finance. Данные пула: GeckoTerminal.",
      title: "Ключевые данные",
      volume: "Объём за 24 ч в Base",
      yearRange: "Диапазон за 52 недели"
    },

    whatIf: {
      amountAria: "Сумма",
      note: "По прошлым ценам. Будущего это не обещает.",
      pickAria: "Выберите компанию",
      sentence:
        "Если бы вы вложили {amount} в {name} {period}, сегодня у вас было бы",
      share: "Поделиться",
      title: "А если бы вы купили?"
    }
  },
  stockLoan: {
    add: "Добавить",
    addAmount: "Добавить {amount} {symbol}",
    addHint: "Это увеличит ваш запас прочности",
    borrowNeedsMore: "Сначала добавьте залог",
    borrowTab: "Занять",
    cardFigure: "Под ваши акции, до",
    cardInvite:
      "Оставьте одну из этих акций в залог и получите до {percent} её стоимости в USDC. Акция остаётся вашей.",
    cardRate: "{percent} годовых",
    changed: "Цены или условия только что изменились. Проверьте сумму ещё раз.",
    collateral: "Ваш залог",
    collateralAdded: "Залог добавлен",
    collateralKept:
      "Акции в залоге нельзя продать, но они по-прежнему учитываются в портфеле.",
    collateralNote: "{amount} в залоге",
    collateralRemoved: "Акции вернулись в ваш кошелёк",
    collateralTab: "Залог",
    collateralTag: "в залоге",
    connect: "Подключите кошелёк, чтобы продолжить.",
    done: "Готово",
    filter: "Подходят для залога",
    freeInPool: "Свободно в пуле",
    getUsdc: "Получить {amount} USDC",
    getUsdcIdle: "Получить USDC",
    howCollateral:
      "Вы оставляете акцию в залог. Она остаётся вашей и по-прежнему учитывается в портфеле.",
    howRepay:
      "Возвращайте когда удобно, срока нет. После закрытия займа акция вернётся к вам.",
    howRisk:
      "Hey держит вас в безопасных пределах: ничего не продаётся, пока акция не потеряет около трети стоимости. Ниже часть её продаётся, чтобы покрыть заём.",
    howUsdc:
      "USDC придут в кошелёк за секунды. Ставка {percent} годовых и может меняться.",
    inWallet: "{amount} в кошельке",
    keepsShares: "Остаётся вашим",
    lendAmount: "Внести {amount} USDC",
    lendBalance: "Ваши USDC под процент",
    lendDone: "USDC внесены",
    lendNote:
      "Ваши USDC выдаются в долг тем, кто оставляет акции в залог. Чтобы забрать их, в пуле должны быть свободные USDC.",
    lendOffer: "Получайте доход на USDC",
    lendPowered: "Ваши USDC вносятся в Aave V4.",
    lendRate: "{percent} в год",
    lendTab: "Внести",
    loan: "Ваш заём в USDC",
    loanLeft: "Остаток долга",
    lockedEmpty: "Сейчас нет USDC, которые можно занять",
    lockedFull: "Лимит залога исчерпан",
    lockedPaused: "Пока на паузе",
    manageCollateral: "Управлять залогом",
    marketUnavailable: "Не удалось загрузить условия займа.",
    needBody:
      "Когда она будет у вас, внесите её здесь в залог и получите до {percent} её стоимости в USDC. Акция остаётся вашей.",
    needMore: "Нужно немного больше {symbol}",
    needOne: "Сначала нужна одна из этих акций",
    needStock: "Сначала нужны {symbol}",
    netValue: "За вычетом займа {value}",
    noDebt: "Долга нет",
    noDueDate: "Без срока",
    notCollateral: "Не используется как залог",
    noteBody: "До {percent} стоимости в USDC, не продавая",
    noteTitle: "Подходит для залога",
    nothingToAdd: "У вас нет других акций, подходящих для залога.",
    offer: "Получить USDC без продажи",
    overLimit: "Безопасный предел — {value} USDC.",
    payAmount: "Погасить {amount} USDC",
    payIdle: "Погасить",
    payOff: "Погасить весь заём",
    penalty: "Штраф при продаже",
    pickAmount: "Выберите сумму",
    pickHint:
      "Когда вы выберете сумму, здесь будет видно, насколько может упасть цена.",
    powered: "Заём предоставляет Aave V4.",
    priceFrozen:
      "Биржа закрыта и откроется: {time}. В этот момент цена может резко измениться, поэтому оставьте запас.",
    putUp: "Внести залог",
    readError:
      "Не удалось прочитать ваши акции в залоге, поэтому здесь их нет.",
    receivedTitle: "USDC в вашем кошельке",
    removable: "Можно забрать до {amount}",
    remove: "Забрать",
    removeAmount: "Забрать {amount} {symbol}",
    repaid: "Платёж получен",
    repaidAll: "Ваш заём погашен",
    repayTab: "Погасить",
    returned: "Вернулось в кошелёк",
    safety: "Запас прочности",
    safetyFixAdd:
      "Погасите {usdc} USDC или добавьте {amount} {symbol}, чтобы снова быть в безопасности.",
    safetyFixPay: "Погасите {usdc} USDC, чтобы снова быть в безопасности.",
    salePrice: "Цена продажи",
    saleValue: "Стоимость при продаже",
    sellLocked:
      "{amount} ваших акций находятся в залоге. Чтобы продать их, сначала выведите их из залога.",
    stateRisk: "Под угрозой",
    stateSafe: "Безопасно",
    stateWarn: "Внимание",
    stepApprove: "Дать разрешение",
    stepBorrow: "Получить USDC",
    stepCollateral: "Внести залог",
    stepDone: "Готово",
    stepFailed: "Этот шаг не завершился. Можно спокойно попробовать ещё раз.",
    stepLend: "Внести USDC",
    stepRepay: "Погасить",
    stepUnlend: "Вывести USDC",
    stepWithdraw: "Забрать акции",
    tabsAria: "Действие с займом",
    takeBack: "Вернуть мои акции",
    takeBackHint: "Весь залог, когда заём будет погашен",
    today: "Сегодня",
    unlendAmount: "Вывести {amount} USDC",
    unlendDone: "USDC вернулись в ваш кошелёк",
    unlendTab: "Вывести",
    upTo: "До {value}",
    useOther: "Использовать {symbol}",
    willSell:
      "Если {symbol} упадёт на {percent}, часть акций будет продана, чтобы покрыть заём.",
    willSellAll:
      "Если залог подешевеет в сумме на {percent}, часть его будет продана, чтобы покрыть заём.",
    yearlyInterest: "Годовая ставка",
    yearlyInterestVariable: "Годовая ставка (плавающая)",
    yearlyYield: "Годовой доход (плавающий)",
    youDeposit: "Вы вносите",
    youPay: "Вы платите",
    youWithdraw: "Вы выводите"
  },
  tokenizedStock: {
    buy: "Купить {symbol}",
    cardAria: "Карточка токенизированной акции {symbol}",
    cardsLabel: "Карточки акций в этом посте",
    chartLoading: "Загрузка графика цены.",
    chartSummary: "График цены {symbol} за {range}, с {from} по {to}",
    chartUnavailable: "Истории цен для этой акции пока нет.",
    complianceLink: "Подробнее",
    disclaimer: "Не предлагается лицам в США (Regulation S).",
    lastClose: "Рынок закрыт · последнее закрытие {time}",
    priceUnavailable: "Цены пока нет",
    priceUnavailableBody:
      "Цена для {name} ещё не опубликована. Она появится здесь, как только станет известна.",
    range: {
      "1D": "1 день",
      "1M": "1 месяц",
      "1Y": "1 год",
      "5D": "5 дней",
      "5Y": "5 лет",
      "6M": "6 месяцев",
      MAX: "Макс.",
      YTD: "С начала года"
    },
    rangeAria: "Диапазон графика",
    sell: "Продать",
    staleNotice: "Эта цена может быть устаревшей.",
    totalSupply: "Общее предложение {value}",
    trade: {
      addFunds: "Пополнить {symbol}",
      approvalDoneSwapFailed:
        "Одобрение прошло, а сделка — нет. Можно безопасно попробовать снова.",
      balanceLabel: "Баланс {value} {symbol}",
      balanceUnavailable: "Баланс недоступен",
      bestQuoteLabel: "Лучшее предложение",
      buyAria: "Купить {symbol} в Hey на Base",
      buyTab: "Купить",
      cashAssetAria: "Актив для оплаты или получения",
      confirmInWallet:
        "Подтвердите в кошельке. Это может занять некоторое время.",
      connectWallet: "Подключить кошелёк",
      fundingLink: "Пополнить на Base",
      insufficientGas:
        "Оставьте немного ETH на Base для оплаты сетевой комиссии.",
      insufficientToken: "Недостаточно {symbol} на Base.",
      maxButton: "Макс.",
      noPriceShort: "Ожидаем цену",
      priceImpactLabel: "Влияние на цену",
      progressLabel: "Ход сделки",
      quickAmountsAria: "Быстрые суммы",
      quoteFailed: "Для этой суммы нет цены. Попробуйте меньшую сумму.",
      quoteNoLiquidity: "Эту акцию пока нельзя купить или продать в Base.",
      receiptTitle: "Сделка подтверждена",
      receiveValueUsd: "≈ {value}",
      sellAria: "Продать {symbol} в Hey на Base",
      sellTab: "Продать",
      shallowPoolNotice:
        "Этой акцией в Base торгуют мало, поэтому сделка отличается от рыночной цены на {percent}. Вы получите сумму, указанную выше.",
      shareTrade: "Поделиться",
      sideAria: "Направление сделки",
      tradingUnavailable: "Торговля сейчас недоступна.",
      tradingUnavailableShort: "Недоступно",
      transfersPaused: "Торговля этой акцией приостановлена.",
      transfersPausedShort: "Приостановлено",
      unitPriceLabel: "Цена",
      viewTransaction: "Транзакция",
      waitingForPrice:
        "Покупка и продажа включаются автоматически, как только публикуется цена.",
      youPay: "Вы платите",
      youReceive: "Вы получаете"
    },
    updatedAt: "Последнее обновление {time}"
  },
  wallet: {
    activity: {
      empty: "Поступлений пока нет. Первый пост может это изменить.",
      loadError: "Не удалось загрузить доходы. Попробуйте позже.",
      loadMore: "Показать более ранние дни",
      retry: "Повторить",
      viewOnExplorer: "Открыть в обозревателе"
    },
    addressCopied: "Адрес аккаунта Lens скопирован",
    addressCopyFailed: "Не удалось скопировать адрес",
    balance: "Баланс",
    bridge: "Мост",
    bridgeNote: "Другие сети",
    copyAddressLabel: "Копировать адрес аккаунта Lens",
    deposit: {
      title: "Пополнить"
    },
    depositNote: "Добавить деньги",
    earnings: "Ваш заработок",
    earningsNote:
      "Вы зарабатываете, когда ваши посты лайкают, комментируют и репостят.",
    lastWeek: "Последние 7 дней",
    lensAccount: "Аккаунт Lens",
    lensOnly: "Отправляйте на него только в сети Lens.",
    notLoggedIn: {
      pageTitle: "Кошелёк"
    },
    paymentCount: "Платежей: {count}",
    paymentCountOne: "Платежей: {count}",
    payments: "Поступления",
    showAllPayments: "Показать все {count}",
    stocksNote: "Покупка, продажа и займы под залог",
    title: "Кошелёк",
    withdraw: {
      amountExceedsBalance: "Сумма превышает баланс",
      available: "Доступно: {amount} {symbol}",
      connectOwnerHint:
        "Подключите кошелёк, которому принадлежит этот аккаунт Lens",
      insufficientFunds: "Недостаточно средств",
      kept: "Остаётся на комиссии сети",
      title: "Вывод",
      withdrawalFailed: "Вывод не удался",
      withdrawalSuccessful: "Вывод выполнен успешно"
    },
    withdrawNote: "На свой кошелёк"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Хотите получать уведомления о лайках, комментариях, подписках и чаевых, пока Hey закрыт?",
    promptTitle: "Turn on notifications?"
  }
};

export default ru;
