import type en from "./en";

const ja: typeof en = {
  account: {
    accountOfAria: "{name}のアカウント",
    blockedByMe: "{username}をブロックしました",
    blockedMe: "{username}があなたをブロックしました",
    deleted: "アカウントは削除されました",
    deletedAccountName: "削除されたアカウント",
    editAccount: "アカウントを編集",
    editAccountShort: "アカウントを編集",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Heyに参加して@{name}をフォロー",
        message: "フォローすると新しい投稿がフィードに表示されます。",
        title: "投稿"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "このアカウントの投稿を検索",
      searchEmpty: "一致する投稿はありません",
      searchPlaceholder: "投稿を検索"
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
      threeNamesWithMore: "{name0}、{name1}、{name2}、他{count}人",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "フォロー中",
    followShort: "フォロー",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "設立したコミュニティ"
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
    otherLensAccounts: "他の Lens アカウント",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "アップグレード",
    sendGiftUltra: "Ultraをギフト",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "と",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "閉じる",
      comments: "コメント",
      detailsIntro:
        "これらの残高は、他の人がそのコンテンツに対して有料アクションを使用したときにオンチェーンで蓄積されます。例えば",
      detailsOutro:
        "など、アプリの設定に従って行われます。数値はプロトコルから読み取られ、情報提供のみを目的としています。接続されたウォレット内の資金を表すものではありません。",
      openEarningsAria: "ソーシャルペイメント収益の説明を開く",
      openPostEarningsAria: "この投稿のソーシャルペイメント収益の説明を開く",
      postSummaryOther:
        "この投稿の著者は、Heyでのこの公開のソーシャルペイメント手数料から{amount}を蓄積しました。",
      postSummaryOwner:
        "この投稿のソーシャルペイメント手数料から{amount}を獲得しました。",
      quotes: "引用投稿",
      reposts: "再投稿(ミラー)",
      summaryOther:
        "このアカウントは、Heyでの公開に関連するソーシャルペイメント手数料から合計{amount}を獲得しました。",
      summaryOwner:
        "あなたの公開に関連するソーシャルペイメント手数料から合計{amount}を獲得しました。",
      title: "ソーシャルペイメント収益",
      tooltip:
        "ソーシャルペイメント手数料からの合計{symbol}({amount})。詳細はクリックしてください。"
    },
    superFollowShort: "スーパーフォロー",
    unfollow: "フォロー解除",
    unfollowShort: "フォロー解除",
    viewCover: "カバー写真を表示"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "アカウントは後でプロフィールメニューから切り替えられます。",
    chooseAccountTitle: "どのアカウントでサインインしますか？",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Heyに参加してこの投稿を保存",
      commentTitle: "Heyに参加してこの投稿に返信",
      followTitle: "Heyに参加して@{name}をフォロー",
      likeTitle: "Heyに参加してこの投稿にいいね",
      postTitle: "Heyに参加して投稿",
      quoteTitle: "Heyに参加してこの投稿を引用",
      repostTitle: "Heyに参加してこれをリポスト",
      tipTitle: "Heyに参加してチップを送る",
      willFinish: "サインインすれば、こちらで完了します。"
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "すでにアカウントをお持ちですか？ログイン",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} はあなたのものにできます",
      backToUsername: "Back to username",
      checking: "確認中…",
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
      requirements: "無料 · ウォレットが必要 · 約1分",
      stepDone: "完了",
      stepUsername: "ユーザー名",
      stepWallet: "ウォレット",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "代わりにこちらをどうぞ:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules: "{min}～{max}文字、小文字・数字・アンダースコア",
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
      cancelRequest: "キャンセル",
      confirmBody: "承認したら Hey に戻ってください。残りは自動で完了します。",
      confirmTitle: "{name} で確認",
      metaMaskBrowser: "MetaMask ブラウザで開く",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "{name} を開く",
      sendingTitle: "ウォレットにリクエストを送信中…",
      walletApp: "ウォレット",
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
      breadcrumb: "パンくずリスト",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "投稿画面を開きます",
      dismiss: "閉じる",
      imageCredit: "画像クレジット",
      imagePosition: "{current} / {total}",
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
      superFollow: "スーパーフォロー",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "このブラウザではクリップボードを利用できません",
    conjunction: {
      and: "and"
    },
    copyFailed: "コピーに失敗しました",
    croppedPreview: {
      account: "Account picture crop preview",
      cover: "Cover picture crop preview"
    },
    datetime: {
      accountJoined: "YYYY年M月",
      collectEnd: "MMM D, YYYY, h:mm A",
      fullPost: "h:mm A · MMM D, YYYY",
      premiumExpiry: "MMM D, YYYY",
      session: "MMM D, YYYY - h:mm:ss A"
    },
    errors: {
      appNeedsRefresh:
        "このページで問題が発生しました。再読み込みして続行してください。",
      chainSerializerUnavailable:
        "チェーントランザクションシリアライザーが利用できません",
      checkConnection: "接続を確認して、もう一度お試しください。",
      gmNotSupportedOnNetwork:
        "このネットワークではGMはサポートされていません。",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "有効なウォレットアドレスを入力してください。",
      invalidSessionSigner: "セッション署名者アドレスが無効です",
      signlessSessionMissing:
        "サイレント投稿のセッションキーがありません。続行するには設定を完了してください。",
      signlessSessionNotRegistered:
        "サイレント投稿のセッションキーがアカウントマネージャーとして登録されていません。",
      signlessSessionUnhealthy:
        "サイレント投稿の設定が完了していません。続行するには設定を完了してください。",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "サービスが一時的に利用できません。しばらくしてからもう一度お試しください。",
      transactionFailed: "Transaction failed",
      unsupportedChain: "サポートされていないチェーン",
      uploadToIpfsFailed: "IPFSへのアップロードに失敗しました",
      walletAccountRequired: "ウォレットアカウントが必要です",
      walletNotConnected: "ウォレットが接続されていません"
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
        "Heyは、パーミッションレスなオンチェーンソーシャルグラフ上で投稿・交流し、ソーシャルペイメントで収益を得られる分散型ソーシャルメディアアプリです。",
      defaultTitle: "Hey - 分散型ソーシャルメディア"
    },
    network: {
      backOnline: "オンラインに戻りました。更新しています…",
      offline: "オフラインです。接続が戻るとフィードを更新します。"
    },
    reels: {
      backToStart: "最初に戻る",
      commentsTitle: "コメント",
      hideControls: "コントロールを非表示",
      loadingMore: "さらに読み込み中…",
      loadMoreComments: "コメントをもっと見る",
      open: "リールを開く",
      playbackSpeed: "再生速度",
      resetZoom: "リセット",
      showControls: "コントロールを表示",
      swipeUpHint: "上にスワイプして次へ",
      title: "Reels",
      unmute: "ミュート解除",
      videoLoadFailed: "動画を読み込めませんでした",
      writeReply: "返信を書く…"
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
        "このタブを閉じないでください。少し待ってから再試行をタップしてください。",
      noActiveConnection: "アクティブなウォレット接続が見つかりません。",
      socialPaymentDisconnected:
        "手数料のステップを完了できませんでした。もう一度お試しください。"
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "フォローできるメンバーを見つけよう。",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "埋め込みコードをコピーしました！",
    codeHeading: "埋め込みコード",
    copyCode: "コードをコピー",
    intro:
      "軽量ウィジェットで公開Hey投稿をサイトに埋め込めます。下に投稿リンクを貼ってプレビューするか、投稿の共有メニューから埋め込みコードをコピーしてください。",
    linkDefaultHint:
      "リンクがまだないため、デフォルトのサンプル投稿を表示しています。",
    linkHeading: "投稿リンク",
    linkInvalid: "有効な hey.xyz 投稿リンクを貼り付けてください。",
    linkLabel: "Hey投稿URL",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "公開かつ制限のない投稿のみ埋め込めます。削除済みやフォロワー限定の投稿は利用不可と表示されます。",
    pageTitle: "投稿を埋め込む",
    previewHeading: "プレビュー",
    title: "投稿を埋め込む"
  },
  experience: {
    authors: "7日間の投稿者",
    checkStatus: "状態を確認",
    dailyIncluded:
      "毎日の受取分も対象です。7個目のスタンプではUltraを含め一度だけ7 HPが加算されます。",
    discuss: "話題を見る",
    eligible: "有効な会員（{tiers}）のHP上位{rank}名にGHOを付与します。",
    finished: "終了",
    hpSplit:
      "タスク +{earned} HP · 受取済み {taskHp} HP · 受取可能 {claimable} HP",
    interests: "興味のある分野を3つまで選択",
    invalidSlippage: "0より大きく100%未満の値を入力（小数第2位まで）",
    joinHint: "ログイン後、ルールを確認して参加を承認してください。",
    latest: "最終活動",
    skip: "スキップ",
    today: "本日 +{total} HP",
    tomorrowCap: "明日のタスクは最大 {max} HP",
    unconfirmed: "未確認です。再送信前に状態を確認してください。"
  },
  footer: {
    developer: "開発者",
    embed: "埋め込み",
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
      changePhoto: "コミュニティ画像を変更",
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
      dismiss: "閉じる",
      title: "Heyに参加"
    },
    composer: {
      cta: "Heyに参加",
      description: "思っていることを共有して、いいねや返信を。",
      title: "いまどうしてる？"
    },
    connectPrompt:
      "フォローする人を見つけよう。フォローを押すと Hey に参加してフィードを作れます。",
    followProfile: "Heyに参加して@{name}をフォロー",
    join: {
      description: "いいねや返信をして、投稿からGHOを稼ごう。",
      login: "ログイン",
      signup: "アカウント作成",
      title: "Heyに参加"
    },
    loggedOut: "ログアウトしています。",
    replyPrompt: "返信するにはログイン",
    walls: {
      analytics: {
        points:
          "投稿の表示回数を確認 · 最適な曜日と時間帯を見つける · エンゲージメントを追跡",
        title: "Heyに参加してアナリティクスを見る"
      },
      bookmarks: {
        points: "投稿をあとで保存 · 非公開で管理 · どの端末でも読める",
        title: "Heyに参加して保存した投稿を見る"
      },
      groups: {
        points: "コミュニティを一か所に · メンバーに投稿 · グループを管理",
        title: "コミュニティを見るには Hey に参加"
      },
      notifications: {
        points:
          "誰がいいね・返信したか見る · 新しいフォロワーをフォローバック · チップを見逃さない",
        title: "Heyに参加して通知を見る"
      },
      settings: {
        points:
          "返信できる人を設定 · 単語とアカウントをミュート · ウォレットを管理",
        title: "Heyに参加して設定を開く"
      },
      wallet: {
        points: "GHO残高を見る · 収益を追跡 · 入出金",
        title: "Heyに参加してウォレットを開く"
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
        none: "警告なし",
        noneDescription: "フィードでこの投稿を通常どおり表示",
        nsfw: "NSFW",
        nsfwDescription: "成人向け、または職場に不適切なコンテンツ",
        sensitive: "センシティブ",
        sensitiveDescription: "不快または繊細な内容",
        spoiler: "ネタバレ",
        spoilerDescription: "あらすじやサプライズの詳細を明かします",
        title: "コンテンツ警告",
        toolbar: "コンテンツ警告"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "下書きを保存しました",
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
        toggle: "テキスト書式"
      },
      gif: "GIF",
      gifEmpty: "GIFが見つかりません",
      gifError: "GIFを読み込めませんでした",
      gifPopular: "人気",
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
        thread: "スレッド",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "確認中…",
        countdownHoursMinutes: "{hours}時間 {minutes}分",
        countdownMinutes: "{minutes}分",
        deploy: "デプロイ",
        deployConfirmed: "Deployトランザクションが確認されました。",
        deployOnly: "デプロイのみ",
        deployOnNetwork: "{network} にデプロイ",
        deployOnNetworkAria: "{network} にデプロイ",
        empty: "No networks found",
        gmConfirmed: "GMトランザクションが確認されました。",
        gmInCountdown: "GMまで {countdown}",
        gmOnNetwork: "{network} で GM",
        menuLabel: "GMカード",
        networkLogoAlt: "{network} のロゴ",
        nextGmIn: "次の GM まで {countdown}",
        notSupportedOnNetwork:
          "このネットワークではGMはサポートされていません。",
        poweredBy: "Powered by OnchainGM",
        ready: "準備完了",
        sayGm: "GM",
        sayGmOnNetworkAria: "{network} で GM する",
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
        toolbar: "投稿オプション"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "引用に切り替える",
      quoteInsteadHint: "コメントでは引用できません",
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
      saveDraft: "下書きを保存",
      saveDraftFailed:
        "下書きを保存できませんでした。閉じる前にテキストをコピーしてください。",
      saveDraftMediaMessage:
        "戻ってくると、テキストはここに残っています。写真や動画などは保存されません。",
      saveDraftMessage:
        "戻ってくると、テキストはここに残っています。アンケートなどは保存されません。",
      saveDraftTitle: "下書きを保存しますか？",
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
        empty: "一致する株式がありません",
        error: "株式を読み込めませんでした",
        hint: "株式を選ぶと投稿にカードが追加されます",
        search: "株式を検索…",
        title: "株式を追加",
        toolbar: "株式を追加"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "投稿ツールバー",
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
      allPostsShort: "すべての投稿",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria: "同じ更新を共有した他のアカウントを表示",
      duplicateContentShared: "が同じ更新を共有しました",
      duplicateContentShowLess: "表示を減らす",
      duplicateContentShowMore: "他{count}件",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "まだ投稿はありません。",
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
      highlightsShort: "発見",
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
      pinnedAllPosts: "すべての投稿",
      pinnedAllPostsAria: "Heyのすべての投稿をホームフィードバーに表示",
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
        title: "気になるコミュニティに参加して、自分のフィードを作ろう",
        titleJoined: "参加中のコミュニティ"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "写真を追加",
      allDone: "準備完了",
      allDoneBody: "ホームフィードの準備ができました。Heyを楽しもう！",
      continue: "続ける",
      dismiss: "はじめのステップを隠す",
      done: "完了",
      firstPost: "最初の投稿をシェア",
      follow: "3人をフォロー",
      goToFeed: "フィードへ",
      joinGroup: "コミュニティに参加",
      profile: "プロフィール写真と自己紹介を追加",
      subtitle: "ホームを自分らしくするためのステップです。",
      title: "Heyをはじめよう"
    },
    guestFeed: {
      message: "いいねや返信をして、稼ぎ始めよう。",
      title: "Heyに参加"
    },
    hero: {
      subtitle:
        "Heyは分散型でパーミッションレスなソーシャルメディアプラットフォームです。",
      subtitleSecond: "今すぐコンテンツから収益を得始めましょう。",
      title: "Heyへようこそ"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "新しい投稿を読み込み中",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ 件の新しい投稿",
    newPostsPlural: "{count} 件の新しい投稿",
    newPostsShowAria: "{label}を表示",
    newPostsSingular: "1 件の新しい投稿",
    noPostsFound: "投稿が見つかりません！",
    noPostsYet: "まだ投稿がありません！",
    pullToRefresh: {
      pull: "引っ張って更新",
      refreshing: "更新中…"
    },
    socialPaymentFeeCheckUnavailable:
      "ソーシャルペイメント手数料の確認は一時的に利用できません。しばらくしてから再度お試しください。",
    socialPaymentFeeFilterUnavailable:
      "ソーシャルペイメント手数料をオンチェーンで確認できませんでした。チェーン接続が利用可能になるまで、投稿とコメントは非表示のままです。",
    suggested: {
      empty: "おすすめはありません"
    }
  },
  installApp: {
    action: "アプリをインストール",
    gotIt: "OK",
    stepAdd: "「ホーム画面に追加」を選び、そこからHeyを開く",
    stepMenu: "ブラウザのメニューを開く",
    stepShare: "ブラウザの共有アイコンをタップ",
    stepsSubtitle: "2回タップするだけで、Heyが他のアプリと並びます。",
    stepsTitle: "ホーム画面に追加",
    subtitle: "ホーム画面から、もっと速くスムーズに。",
    title: "Heyをスマホにインストール"
  },
  language: {
    chinese: "中国語",
    description: "Heyで使用する言語を選択してください。",
    english: "英語",
    french: "フランス語",
    german: "ドイツ語",
    indonesian: "インドネシア語",
    japanese: "日本語",
    malay: "マレー語",
    russian: "ロシア語",
    spanish: "スペイン語",
    tamil: "タミル語",
    title: "言語",
    translation: {
      autoTranslate: "投稿を自動翻訳する",
      autoTranslateHint: "フィード内の他言語の投稿を自動で翻訳します。",
      neverTranslateFrom: "次の言語からは翻訳しない",
      neverTranslateFromHint:
        "選択した言語の投稿は常に翻訳せずそのまま表示します。",
      off: "オフ",
      skipKnownLanguages: "ブラウザの言語をスキップ",
      skipKnownLanguagesHint:
        "ブラウザの言語設定にある言語は自動翻訳しません。",
      title: "投稿の翻訳"
    },
    turkish: "トルコ語",
    ukrainian: "ウクライナ語",
    vietnamese: "ベトナム語"
  },
  lifi: {
    allChains: "すべてのチェーン",
    approving:
      "この経路に {symbol} の使用を許可してください。まだ何も送られません。",
    arrivedNotice: "送金が到着しました",
    back: "戻る",
    balance: "残高 {amount}",
    balanceFailed: "残高を取得できません",
    basePageDescription:
      "Baseのブリッジとスワップは、Base上でETHをUSDCに交換します。確認前にHeyのライブ見積もりを表示します。",
    bestOf: "{count}件中の最良",
    carriers: "どこに見積もりを頼みますか？",
    carriersHint:
      "オフにした先には価格を尋ねません。多いほど良い価格が見つかります。",
    checkAmount: "数量を確認",
    checkRecipient: "受取先を確認",
    checkWallet: "承認するとすぐに送られます。",
    completedNote: "資金が届いています。",
    connectWallet: "ウォレットを接続",
    cost: "コスト",
    costCarrier: "送金業者の手数料",
    costMixed: "業者と価格差",
    costNetwork: "ネットワーク手数料",
    costPrice: "価格差",
    custom: "カスタム",
    declined: "ウォレットで承認されませんでした。何も送られていません。",
    duration: "到着まで",
    dustHidden: "少額の残高{count}件を非表示",
    elsewhere: "他のネットワーク",
    emptySearch: "その検索に合うトークンはありません。",
    enterAmount: "数量を入力",
    exchangeFrom: "何を送りますか？",
    exchangeTab: "ブリッジ・交換",
    exchangeTo: "何を受け取りますか？",
    factFeeBody:
      "支払うのはネットワークと送金サービスの費用だけ。いくらかかるかは送る前に表示されます。",
    factFeeTitle: "Hey は手数料を取りません",
    factFriendBody:
      "LensではHeyの名前だけで送れます。他のネットワークではウォレットアドレスを貼り付けてください。",
    factFriendTitle: "友だちにも送れます",
    factPriceBody:
      "LI.FI、Relay、Across、Gas.zip に同時に問い合わせ、受取額がいちばん多いものを先頭に出します。",
    factPriceTitle: "いちばん良い価格を自動で",
    factWalletBody:
      "Hey はあなたのウォレットに触れられません。そこで承認するまで何も送られません。",
    factWalletTitle: "動かせるのはあなただけ",
    failedNote:
      "取引は完了しませんでした。もう一度試す前に残高を確認してください。",
    feeFree: "なし",
    from: "送る",
    gasEach: "1件あたり",
    gasEmpty: "残高なし",
    gasForEach: "それぞれ {amount}",
    gasIntro: "手数料用のコインを、いくつものネットワークへまとめて送れます。",
    gasOut: "今は不可",
    gasReserveRequired:
      "ネットワーク手数料用に {symbol} を少し残してください。送れるのは {amount} までです。",
    gasTab: "ガス",
    gasWhere: "どのネットワーク？",
    heyFee: "Hey の手数料",
    hideBalances: "残高を隠す",
    hideDust: "少額の残高を隠す",
    highImpact: "{amount}（{percent}）減ることに同意します。",
    history: "送金の履歴",
    historyClear: "履歴を消去",
    historyEmpty: "まだ送金はありません",
    historyEmptyHint:
      "最初の送金がここに表示されます。ページを閉じても、ここで確認できます。",
    historyNote: "この端末にのみ保存されます。",
    howItWorks: "仕組み",
    indexPageDescription:
      "Heyのブリッジとスワップは、BaseのETHを別ネットワークのガストークンへ送ります。LensのGHOも含み、ライブ経路のあと送信します。",
    indexPageTitle: "Heyでブリッジとスワップ",
    insufficientCta: "{symbol}が足りません",
    inYourWallet: "ウォレット内",
    lensBridgeLink: "Lens ブリッジを開く",
    max: "最大",
    minimum: "最低でも",
    modeLabel: "ブリッジモード",
    mostTraded: "取引の多いトークン",
    networkCount: "{count}ネットワーク",
    networkHeading: "{name}ブリッジ",
    networkNotFound: "その名前のネットワークはありません。",
    networkNotFoundDescription:
      "このブリッジ網はHeyにありません。一覧を開き、対応するEVM網を選んでください。",
    networkNotFoundTitle: "ブリッジ網が見つかりません | Hey",
    networkPageDescription:
      "{name}のブリッジとスワップは、BaseのETHを{name}のガストークン{symbol}へ、Heyのライブ経路で送ります。",
    networkPageTitle: "{name}のブリッジとスワップ | Hey",
    networks: "ネットワーク",
    networksFailed:
      "ネットワークを読み込めませんでした。接続を確認して、もう一度お試しください。",
    newTransfer: "新しい送金",
    noGas:
      "{network} に手数料用の {symbol} がありません。ウォレットが負担しない場合、この送金は通りません。",
    noRouteHint:
      "今は対応する経路がありません。別の数量やトークンを試してください。",
    noRouteMuted:
      "オンにしている先では送れません。設定でほかもオンにしてください。",
    nothingSent:
      "ウォレットからは何も送られていないようです。もう一度試す前に確認してください。",
    notListed: "見つからないときは、名前かアドレスを入力してください。",
    otherRecipient:
      "別のウォレット {address} に送られます。取り消せないので確認してください。",
    ownerRequired:
      "ブリッジには、このLensアカウントを所有するウォレットを接続してください。",
    ownerRequiredTitle: "アカウント所有者のウォレットに切り替えてください",
    pageTitle: "ブリッジ",
    paste: "貼り付け",
    personReceived: "{name} が受け取りました。",
    personReceives: "{address} に送ります。送ったあとは取り消せません。",
    pin: "ネットワークを固定",
    priceMoved: "価格が変わりました。先ほどは {amount} でした。",
    pricesFailed:
      "価格を取得できませんでした。接続を確認して、もう一度お試しください。",
    quoteAria: "最新の価格。自動で更新されます",
    quoting: "最適な価格を検索中…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "受け取り",
    recentlyUsed: "最近使ったもの",
    recipient: "受取人",
    recipientAddress: "ウォレットアドレス",
    recipientAddressPlaceholder: "0xで始まるウォレットアドレス",
    recipientFollowed: "フォロー中",
    recipientForget: "{name} をリストから削除",
    recipientHint:
      "友だちに送るには、Hey の名前を検索するかウォレットアドレスを貼り付けてください。",
    recipientHintAddress:
      "友だちに送るには、ウォレットアドレスを貼り付けてください。Heyの名前はLensでのみ使えます。",
    recipientInvalid: "有効なアドレスを入力してください。",
    recipientIsBurn:
      "このアドレスには持ち主がいません。送ったお金は戻りません。",
    recipientIsContract:
      "{address} は {network} 上のコントラクトです。取り出せると分かっている場合だけ送ってください。",
    recipientIsToken: "これはトークンのアドレスで、ウォレットではありません。",
    recipientLensOnly:
      "{address} はLensでのみ受け取れます。{network} にはウォレットアドレスを入力してください。",
    recipientOnConnect: "ウォレットを接続すると決まります",
    recipientOwnAccount: "あなたの Hey アカウント · {name}",
    recipientOwnAccountHint: "Hey で使うため",
    recipientPlaceholder: "Hey の名前か 0x アドレス",
    recipientRecent: "最近の送金先",
    recipientTitle: "誰に送りますか？",
    recipientUnused:
      "{address} は {network} で使われたことがありません。正しいか確認してください。取り消せません。",
    recipientUse: "{network} のこのアドレスに送る",
    refreshPrice: "価格を更新",
    refunded: "返金されました",
    refundNote: "届けられなかったため、送金元のウォレットに戻りました。",
    repeat: "もう一度",
    requestCopied: "リンクをコピーしました。開いた人はあなたに送ります。",
    requestLink: "自分への支払いリンク",
    resetSettings: "初期設定に戻す",
    review: "内容を確認",
    reviewOnce: "ウォレットで承認を求められます。",
    reviewTwice:
      "承認は2回の場合があります。まず {symbol} の許可、次に実行です。",
    route: "経路",
    routeBest: "バランス",
    routeBestHint:
      "手元に最も多く残る経路が先です。わずかな差のために長く待たせません。",
    routeCheap: "価格",
    routeCheapHint: "受取額がいちばん多い経路を先頭に出します。",
    routeFast: "速さ",
    routeFastHint:
      "いちばん早い経路を先頭に出します。少し高くなることがあります。",
    routeLimit: "この経路で一度に送れるのは約 {amount} までです。",
    routeTitle: "何を優先しますか？",
    search: "検索",
    searchEverywhere: "すべてのネットワークで検索",
    searchNetworkPlaceholder: "ネットワークを検索",
    searchTokenPlaceholder: "名前またはアドレスで検索",
    selectChain: "ネットワークを選択",
    sendToSelf: "自分のウォレット",
    settings: "設定",
    shareTitle: "送金をシェア",
    showAllNetworks: "{count} のネットワークをすべて表示",
    showFewerNetworks: "少なく表示",
    slippage: "許容する価格変動",
    slippageAuto: "自動",
    slippageHigh: "高めの設定です。受取額が大きく減ることがあります。",
    slippageHint:
      "途中で価格が {percent} を超えて不利に動いた場合は取り消されます。",
    slippageLow: "かなり厳しい設定です。成立しないことがあります。",
    staleNote: "1日以上更新がありません。取引のリンクで状況を確認できます。",
    stalledHint:
      "ウォレットがまだ承認を待っています。開いてリクエストを確認してください。",
    startBridge: "{amount} {symbol} を送る",
    startSwap: "スワップする",
    stateFailed: "失敗",
    stateRefunded: "返金済み",
    stateStale: "更新なし",
    statusCompleted: "到着しました",
    statusFailed: "うまくいきませんでした",
    statusPending: "送金中",
    statusPendingHint: "このページを離れても送金は続きます。",
    stepSign: "ウォレットで承認",
    supportedNetworks: "どこへ送りますか？",
    swapCompleted: "スワップ完了",
    swapDirection: "方向を入れ替え",
    switchAccount: "アカウントを切り替え",
    switching: "まずウォレットを {network} に切り替えてください。",
    tagCheapest: "最安",
    tokenBack: "別のを選ぶ",
    tokenDoubt: "未確認",
    tokenFlagged:
      "安全性チェックで {symbol} はリスクありと判定されました。売れなくなり、お金を失うおそれがあります。",
    tokenFlaggedTitle: "リスクのあるトークン",
    tokenUnverified:
      "{symbol} という名前は誰でも使えます。このトークンは確認されていません。探しているもののアドレスか確かめてください。",
    tokenUnverifiedTitle: "未確認のトークン",
    tokenUse: "それでも使う",
    topUp: "{symbol} を {amount} 分追加",
    topUpHint: "送り先に手数料用の {symbol} なし",
    topUpMissing: "この経路ではできません。",
    topUpRow: "一緒に届くもの",
    transaction: "トランザクション",
    tryAgain: "もう一度試す",
    unknownToken: "このアドレスはトークン一覧にありません。",
    unpin: "固定を解除",
    useAmount: "{amount} で続ける",
    viewTransfer: "表示",
    walletMissing:
      "このアドレスは {network} に存在しないスマートウォレットです。送ったお金を取り出せないおそれがあります。",
    walletMissingConsent: "承知のうえで送ります。",
    writeCoins: "金額をトークンで入力",
    writeDollars: "金額をドルで入力",
    yourPick: "あなたの選択"
  },
  messages: {
    accept: "承認",
    attach: "写真やファイルを添付",
    attachmentAfterAccept: "承認すると表示されます",
    attachmentEmpty: "このファイルは空です。別のファイルを選んでください。",
    attachmentOpen: "添付ファイルを開く",
    attachmentPreparing: "準備中…",
    attachmentTapToReceive: "タップしてダウンロード",
    attachmentTooLarge: "ファイルは 25 MB までです。",
    block: "ブロック",
    blockedByMe:
      "{name}さんをブロックしています。メッセージを見る・送るにはプロフィールでブロックを解除してください。",
    blockedMe: "{name}さんにはメッセージを送れません。",
    cannotSend: "現在、この会話ではメッセージを送信できません。",
    conversations: "会話",
    delivered: "配信済み",
    deliveryConnecting: "{name} さんの受信箱に接続しています…",
    deliveryWaiting: "{name} さんが Hey を開くと配信されます。",
    discard: "削除",
    emptyBody:
      "Lensの誰とでも会話を始めましょう。メッセージはアカウントに紐づきます。",
    emptyTitle: "まだメッセージはありません",
    failed: "未配信",
    firstMessageHint:
      "会話の始まりです。最初のメッセージは{name}さんにメッセージリクエストとして届きます。",
    guestPoints:
      "Lensの誰にでもメッセージ · メッセージリクエストを承認 · 受信箱はアカウントと一緒",
    guestTitle: "メッセージを見るにはHeyに参加",
    ignore: "無視",
    loadEarlier: "以前のメッセージを読み込む",
    loadFailed: "メッセージを読み込めませんでした",
    loading: "メッセージを読み込み中",
    message: "メッセージ",
    newChat: "新しいメッセージ",
    newChatPlaceholder: "Lensでユーザーを検索",
    newMessagesBelow: "新しいメッセージ",
    noConversations: "まだ会話はありません。",
    noPreview: "まだメッセージはありません",
    noRequests: "メッセージリクエストはありません。",
    notSentRetry: "送信できませんでした · タップして再試行",
    placeholderTo: "{name}さんにメッセージ",
    queued: "送信待ち",
    removeAttachment: "添付ファイルを削除",
    request: "リクエスト",
    requestBody:
      "{name}さんがメッセージを送りたいと言っています。返信するには承認してください。",
    requests: "リクエスト",
    requestsHint:
      "初めてメッセージを送ってきた人がここに表示されます。返信するには承認、リクエストを消すには無視を選んでください。",
    requestTitle: "メッセージリクエスト",
    send: "送信",
    sending: "送信中",
    sent: "送信済み",
    signInAgain: "メッセージを開くにはもう一度サインインしてください。",
    title: "メッセージ",
    tooLong: "メッセージは最大4,000文字です。",
    unread: "未読",
    unreadCount: "未読 {count} 件",
    viewProfile: "プロフィールを見る"
  },
  navbar: {
    accountMenu: "アカウントメニュー",
    bookmarks: "ブックマーク",
    bridge: "ブリッジ",
    closeMenu: "メニューを閉じる",
    connect: "Connect",
    createPost: "投稿を作成",
    darkMode: "ダークモード",
    groups: "コミュニティ",
    home: "ホーム",
    leaderboard: "ランキング",
    lightMode: "ライトモード",
    login: "ログイン",
    logout: "ログアウト",
    menu: "メニュー",
    notifications: "通知",
    premium: "プレミアム",
    profile: "プロフィール",
    search: "検索",
    settings: "設定",
    stock: "株式",
    support: "サポート",
    switchAccount: "アカウントを切り替え",
    switchAccountConnectWallet:
      "アカウントを切り替えるにはウォレットを接続してください",
    switchAccountFailedToLoad: "アカウントを読み込めませんでした",
    switchAccountLoading: "アカウントを読み込み中",
    switchAccountNoWalletTitle: "ウォレットが接続されていません",
    wallet: "ウォレット",
    yourAccount: "あなたのアカウント",
    yourProfile: "あなたのプロフィール"
  },
  notifications: {
    andName: "さんと{name}さんが",
    andOthers: "さん、ほか{count}人が",
    approvedJoinRequest: "さんが参加リクエストを承認しました",
    collectedYour: "さんがあなたの投稿をコレクトしました",
    collectedYourMany: "あなたの投稿をコレクトしました",
    commentedOnComment: "さんがあなたのコメントに返信しました",
    commentedOnPost: "さんがあなたの投稿にコメントしました",
    emptyActions: "まだアクションはありません",
    emptyComments: "まだコメントはありません",
    emptyDislikes: "まだよくないねはありません",
    emptyInbox: "通知はありません",
    emptyInboxHint:
      "いいね、返信、新しいフォロワー、チップがここに表示されます。",
    emptyLikes: "まだいいねはありません",
    emptyMentions: "まだメンションはありません",
    emptyTips: "まだチップはありません",
    failedToLoad: "通知を読み込めませんでした",
    feed: {
      actions: "アクション",
      all: "すべて",
      allShort: "すべて",
      comments: "コメント",
      commentsShort: "コメント",
      dislikes: "よくないね",
      dislikesShort: "よくないね",
      likes: "いいね",
      likesShort: "いいね",
      mentions: "メンション",
      mentionsShort: "メンション",
      tips: "チップ",
      tipsShort: "チップ"
    },
    followed: "さんがあなたをフォローしました",
    followedMany: "あなたをフォローしました",
    followersModal: {
      empty: "表示するフォロワーがいません",
      title: "新しいフォロワー"
    },
    likedComment: "さんがあなたのコメントにいいねしました",
    likedCommentMany: "あなたのコメントにいいねしました",
    likedYour: "さんがあなたの投稿にいいねしました",
    likedYourMany: "あなたの投稿にいいねしました",
    markAllRead: "すべて既読にする",
    markRead: "既読",
    mentionedInComment: "さんがコメントであなたをメンションしました",
    mentionedInPost: "さんが投稿であなたをメンションしました",
    openNotification: "通知を開く",
    postDeleted: "この投稿は削除されました。",
    quotedPost: "さんがあなたの投稿を引用しました",
    rejectedJoinRequest: "さんが参加リクエストを拒否しました",
    repostedYour: "さんがあなたの投稿をリポストしました",
    repostedYourMany: "あなたの投稿をリポストしました",
    selectToPreview: "プレビューする通知を選択",
    tippedYou: "さんがあなたにチップを送りました",
    tippedYour: "さんがあなたの投稿にチップを送りました",
    tippedYourWithAmount:
      "さんがあなたの投稿に {amount} {symbol} のチップを送りました",
    tippedYouWithAmount:
      "さんがあなたに {amount} {symbol} のチップを送りました",
    today: "今日",
    tokenReceived: "{amount} {symbol} を受け取りました",
    votedInYourPoll: "さんがあなたのアンケートに投票しました",
    votedInYourPollMany: "あなたのアンケートに投票しました",
    yesterday: "昨日",
    you: "あなた"
  },
  post: {
    actions: {
      comment: "コメント",
      commentsCount: "{count} 件のコメント",
      dislike: "低評価",
      like: "いいね",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "リポスト",
      repostOrQuote: "リポストまたは引用",
      repostsAndQuotesCount: "{count} 件のリポストと引用",
      undislike: "低評価を取り消す",
      unlike: "いいねを取り消す",
      views: "Heyの表示"
    },
    collect: {
      available: "残り {count}",
      collected: "コレクト済み",
      collectNow: "今すぐコレクト",
      collectors: "{count} 人のコレクター",
      collectorsTitle: "コレクター",
      count: "{count} 回コレクト",
      ended: "このコレクションは終了しました",
      feeRecipients: "手数料受取人",
      loginToCollect: "ログインしてコレクト",
      percentCollected: "{percent}% コレクト済み",
      platformFeeAmount: "約{fee} {currency}（2.5%）",
      revenue: "収益：",
      saleEndedOn: "販売終了日：",
      saleEnds: "販売終了：",
      soldOut: "このコレクションは完売しました",
      success: "コレクトしました",
      title: "コレクト",
      token: "トークン：",
      unavailable: "コレクトアクションは利用できません"
    },
    contentWarning: {
      hidden: "この投稿は{label}とマークされています",
      hide: "隠す",
      nsfw: "NSFW",
      sensitive: "センシティブ",
      show: "表示",
      spoiler: "ネタバレ"
    },
    edited: " · 編集済み",
    editedLabel: "編集済み",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Heyで開く",
      unavailable: "この投稿は埋め込めません。"
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "{name} に投稿",
      reposted: "リポストしました"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "投稿アクションの登録に失敗し、公開物を自動的に削除できませんでした。",
      configureFailed: "投稿アクションの設定に失敗しました",
      configureModuleFailed:
        "公開物にネットワーク手数料モジュールを登録できませんでした。削除されました。再度お試しください。",
      executeDeleteFailed:
        "手数料の支払いに失敗し、公開物を自動的に削除できませんでした。プロフィールから削除するか、GHOがある状態で再試行してください。",
      feeNotPaid:
        "公開物は保存されませんでした：GHOネットワーク手数料が支払われていません。ウォレットにLens用のネイティブGHOを追加して再度お試しください。",
      feeStillPending:
        "ネットワーク手数料はまだ保留中です。投稿は保存されています。GHOを追加して再試行してください。",
      feeUnpayable:
        "このネットワーク手数料は支払えません。スレッドのルート投稿がオンチェーンで削除されました。未払いの金額はありません。",
      gasBalanceRequired:
        "この操作には接続中のウォレットにネットワーク手数料（ガス）用のGHOが必要です。スポンサーが利用できず、Lensアカウントがガスを直接支払うことはできません。",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Lensアカウントからネットワーク手数料を支払っています。このタブを閉じないでください。",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "この公開のネットワーク手数料は既に支払われています。",
      resumeFailed:
        "保留中のネットワーク手数料を完了できませんでした。もう一度お試しください。",
      resumeInProgress: "保留中のネットワーク手数料を再開しています…",
      resumeSuccess: "保留中のネットワーク手数料が完了しました。",
      retryFeeStep: "手数料ステップを再試行",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "ネットワーク手数料が期限内に完了しなかったため、公開物は削除されました。",
      socialPaymentFailed: "ソーシャルペイメントに失敗しました",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "保留中の手数料を表示"
    },
    hiddenByAuthor: "作者により{type}が非表示にされました",
    hiddenComments: {
      hide: "非表示のコメントを隠す",
      show: "非表示のコメントを表示",
      toggleAria: "非表示のコメントを切り替え"
    },
    linkPreview: {
      sharedLink: "共有リンク"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "ブックマーク",
      bookmarkSuccess: "投稿をブックマークしました！",
      copyCommentText: "コメントテキストをコピー",
      copyEmbedCode: "埋め込みコードをコピー",
      copyLink: "リンクをコピー",
      copyLinkAria: "投稿へのリンクをコピー",
      copyPostText: "投稿テキストをコピー",
      delete: "削除",
      edit: "編集",
      embedCodeCopied: "埋め込みコードをクリップボードにコピーしました！",
      hideComment: "コメントを非表示",
      hideCommentSuccess: "コメントを非表示にしました",
      linkCopied: "クリップボードにコピーしました！",
      more: "その他",
      notInterested: "興味なし",
      notInterestedSuccess: "興味なしに設定しました",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "ブックマークを解除",
      report: "投稿を報告",
      share: "共有",
      shareAria: "投稿を共有",
      shareViaEmail: "メールで共有",
      shareViaTelegram: "Telegramで共有",
      shareViaWhatsapp: "WhatsAppで共有",
      shareViaX: "Xで共有",
      showTranslation: "翻訳を表示",
      textCopied: "コンテンツをクリップボードにコピーしました！",
      translate: "翻訳",
      translateFailed: "投稿を翻訳できませんでした",
      translateSuccess: "翻訳の準備ができました",
      translateUnchanged: "この投稿はすでにあなたの言語です",
      unbookmarkSuccess: "ブックマークを解除しました！",
      undoNotInterested: "興味なしを取り消す",
      undoNotInterestedSuccess: "興味なしを取り消しました",
      unhideComment: "コメントの非表示を解除",
      unhideCommentSuccess: "コメントの非表示を解除しました",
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
    openPost: "投稿を開く",
    page: {
      cannotCommentMessage: "この投稿にコメントする権限がありません。",
      cannotCommentTitle: "この投稿にコメントできません",
      documentTitle: "{username}の{type} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "トップへスクロール",
      title: "投稿"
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
      comment: "コメント",
      post: "投稿",
      quote: "引用",
      repost: "リポスト"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type}を作成しました！",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Lens のインデックスが約 {minutes} 分遅れています。投稿はオンチェーンにあり、追いつき次第表示されます。",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "送信中…",
      postNotIndexedYet: "投稿はまだインデックスされていません",
      processingFailed: "{type}の処理に失敗しました",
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
      tipped: "{amount} {symbol} をチップしました",
      view: "表示"
    },
    quote: {
      comment: "引用コメント",
      post: "引用投稿",
      removeAria: "引用を削除"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "最初に引用しましょう！",
      failedToLoad: "引用を読み込めませんでした",
      title: "引用"
    },
    relevantPeople: {
      failedToLoad: "関連するユーザーを読み込めませんでした",
      showMore: "もっと表示",
      title: "関連するユーザー"
    },
    repost: {
      again: "再度リポスト",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "リポスト",
      processingFailed: "リポストの処理に失敗しました",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "リポストはまだ処理中です。しばらくしてから更新してください。",
      success: "投稿をリポストしました！",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "リポストを取り消す",
      undoSuccess: "リポストを取り消しました"
    },
    showLess: "表示を減らす",
    showMore: "もっと表示",
    stats: {
      bookmark: "ブックマーク",
      bookmarksTitle: "ブックマーク",
      collect: "コレクト",
      collectorsTitle: "コレクター",
      collectsTitle: "コレクト",
      comment: "コメント",
      commentsTitle: "コメント",
      dislike: "低評価",
      dislikesTitle: "低評価",
      earnings: "収益",
      like: "いいね",
      likesTitle: "いいね",
      quote: "引用",
      quotesTitle: "引用",
      repost: "リポスト",
      repostsTitle: "リポスト",
      tip: "チップ",
      tippersTitle: "チップを送った人",
      tipsTitle: "チップ",
      view: "表示",
      viewsTitle: "表示"
    },
    thread: {
      openRootAria: "スレッドの先頭でルート投稿を開く",
      rootPost: "ルート投稿"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "このコンテンツはあなたの言語です",
      button: "翻訳",
      buttonAria: "投稿をあなたの言語に翻訳",
      failed: "翻訳に失敗しました",
      failedOffline: "オフラインのため翻訳できません",
      failedRateLimited: "翻訳が混み合っています — まもなく再試行します",
      failedTimeout: "翻訳がタイムアウトしました",
      loading: "翻訳中…",
      retry: "再翻訳",
      showOriginal: "原文を表示",
      showOriginalAria: "投稿の原文を表示",
      showTranslated: "翻訳を表示",
      showTranslatedAria: "翻訳された投稿文を表示",
      toggleOriginal: "原文",
      toggleTranslation: "翻訳",
      translatedFrom: "{language}から翻訳",
      translationReady: "翻訳の準備ができました",
      unknownSourceLanguage: "他の言語"
    },
    viewInfo: {
      body: "この投稿が表示された回数。",
      dismiss: "OK",
      learnMore: "仕組みを見る",
      ownStats: "自分の表示データを見る",
      title: "Hey表示回数"
    },
    viewStats: {
      earningsHint: "この投稿で得たソーシャルペイメント",
      engagements: "エンゲージメント",
      engagementsHint:
        "この投稿へのHeyのすべてのアクション：いいね、よくないね、返信、リポスト、引用、ブックマーク、チップ、コレクト。",
      openAnalytics: "アナリティクスを開く",
      rate: "エンゲージメント率",
      rateHint: "エンゲージメント数を表示回数で割った値。",
      title: "投稿のアナリティクス",
      views: "Hey表示回数",
      viewsHint: "この投稿が表示された回数。"
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "あなたの名前はこのように表示されます",
    checkout: {
      amountDue: "本日のお支払い額",
      annualPrice: "年間プラン料金",
      cancel: "キャンセル",
      confirmPay: "確認して支払う",
      lensAccountBalance: "Lensアカウント残高: {balance} {symbol}",
      newExpiryDate: "新しい有効期限",
      quoteFailed: "決済価格を読み込めませんでした。もう一度お試しください。",
      renewExtensionNote:
        "更新すると現在の有効期限から1年延長されます。サブスクリプションは {date} まで延長されます。",
      titleRenew: "{tier} を更新",
      titleSubscribe: "{tier} に登録",
      titleUpgrade: "{tier} にアップグレード",
      upgradeCreditNote:
        "現在のプランからの日割りクレジットが本日の料金に適用されます。"
    },
    compare: {
      allPosts: "すべての投稿で表示されやすく",
      badge: "名前の横にバッジ",
      dailyHp: "タスクごとのHP",
      discussions: "ディスカッションで上位に",
      feature: "機能",
      included: "含まれる",
      notIncluded: "含まれない",
      referral: "招待で Hey Point を獲得",
      rewards: "ユーザー報酬とランキング",
      title: "プランを比較",
      whoToFollow: "おすすめユーザーで優先",
      whoToFollowTop: "最上位",
      youMightLike: "興味がありそうで優先"
    },
    connectOwner: "このLensアカウントを所有するウォレットを接続してください",
    footerNote:
      "サブスクリプションはLensアカウントウォレットのネイティブ {symbol} で請求されます。各プランは1年間有効で、再登録時に現在の有効期限から延長されます。",
    gift: {
      balance: "残高 {amount} {symbol}",
      cannotGiftSelf: "自分自身にPremiumを贈ることはできません",
      description: "バッジ、露出、報酬の1年分を、ほかのHeyメンバーに贈れます。",
      loadingRecipient: "受取人のサブスクリプションを確認中…",
      notEnough: "{symbol}が不足 · 入金",
      recipient: "受取人",
      recipientPlaceholder: "@ユーザー名で検索",
      recipientRequired: "Premiumギフトの受取人を選択してください",
      submit: "ギフトを送る",
      success:
        "Premiumギフトを送りました。バッジはすぐプロフィールに表示されます。",
      tier: "プラン",
      tierRenew: "更新",
      tierSubscribe: "新規サブスクリプション",
      tierUpgrade: "アップグレード",
      title: "Premiumを贈る"
    },
    guestCta: "登録して {tier} を手に入れる",
    hero: {
      subtitle:
        "カラーバッジで目立ち、投稿をもっと見てもらい、Hey Pointsとユーザー報酬に参加しましょう。",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "すべての投稿で表示されやすく",
      badge: "{tier} バッジ",
      doubleHp: "1タスク2 HP、1日最大10 HP",
      followPriority: "おすすめで優先",
      includesBasic: "Basic のすべて",
      includesPro: "Pro のすべて",
      rewards: "ユーザー報酬とランキング"
    },
    insufficientBalance: "LensアカウントのGHO残高が不足しています",
    insufficientLensAccountBalance:
      "LensアカウントのGHOが不足しています。続行するにはチャージしてください。",
    lensAccountBalanceDetails:
      "Lensアカウント残高: {balance} {symbol}。必要額: {required} {symbol}。",
    lowerTierUnavailable: "無効",
    lowerTierUnavailableHint:
      "有効なサブスクリプション中は下位プランへの変更はできません。",
    mostPopular: "一番人気",
    noActiveSubscription:
      "Premiumサブスクリプションは有効ではありません。アップグレードではなく再度登録してください。",
    notLoggedIn: {
      message:
        "ログインしてプランの確認、サブスクリプション管理、Premiumギフトを利用してください。",
      pageTitle: "Premium",
      title: "Premiumにアクセスするにはログインしてください"
    },
    pageTitle: "Premium",
    perYear: "年あたり",
    plans: {
      title: "1年、目立つ"
    },
    renew: "更新",
    renewSuccess: "Premiumを更新しました",
    status: {
      activeUntil: "{date} まで有効",
      loading: "サブスクリプションを読み込み中…",
      none: "有効なPremiumサブスクリプションがありません",
      title: "あなたのサブスクリプション"
    },
    subscribe: "登録する",
    subscribeSuccess: "Premiumサブスクリプションが有効になりました",
    tierDescription:
      "名前のそばに{tier}バッジ。プロフィール、投稿、メンションでも",
    tierDescriptionAllPostsVisibility: "投稿が「すべての投稿」でもっと見られる",
    tierDescriptionDiscussionsExtraVisibility:
      "ディスカッションで発言が上に来る",
    tierDescriptionDoubleHp: "1タスク2 HP、1日最大10 HP",
    tierDescriptionEnterprise: "企業と個人ユーザー向けの最上位プラン",
    tierDescriptionIncludesBasicBenefits: "Basicのすべてに、Proバッジ",
    tierDescriptionIncludesProBenefits: "Proのすべてに、Ultraバッジ",
    tierDescriptionReferralLink: "友だちを招待してHey Pointsを獲得",
    tierDescriptionSearchYouMightLikePriority:
      "おすすめ欄で最初に見られるアカウントになる",
    tierDescriptionUserRewardsEligibility:
      "ユーザー報酬に参加してランキングに入る",
    tierDescriptionWhoToFollowPriority: "フォロー候補でより早く表示される",
    tierDescriptionWhoToFollowTopPriority:
      "フォロー候補のいちばん上でおすすめされる",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Lensアカウントにチャージ",
    upgrade: "{tier} にアップグレード",
    upgradeButton: "アップグレード",
    upgradeDueToday: "本日のお支払い",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premiumをアップグレードしました"
  },
  search: {
    accounts: "アカウント",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "すべてクリア",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "人やキーワードで検索してみてください",
    failedLoadAccounts: "アカウントを読み込めませんでした",
    failedLoadGroups: "コミュニティを読み込めませんでした",
    failedLoadPosts: "投稿を読み込めませんでした",
    fieldPlaceholder: "ユーザー、投稿、コミュニティ",
    groups: "コミュニティ",
    guestPosts: {
      message: "Lensアカウントでサインインして、Heyで投稿を検索しましょう。",
      title: "投稿を検索するにはログインしてください"
    },
    lookElsewhere: "ほかのタブにあるかもしれません。",
    noAccounts: "「{query}」に一致するアカウントはありません",
    noGroups: "「{query}」に一致するコミュニティはありません",
    noPosts: "「{query}」に一致する投稿はありません",
    posts: "投稿",
    recentTitle: "最近の検索",
    removeRecent: "{name} を最近の検索から削除",
    searchingUsers: "ユーザーを検索中",
    shortcutCommunity: "コミュニティ",
    shortcutStock: "株式",
    shortcuts: "ショートカット",
    shortcutTopic: "トピック",
    slowPostsSearch:
      "よく使われる語の投稿検索には少し時間がかかることがあります…",
    stockDocumentDescription:
      "Heyで{symbol}（{name}）の投稿を読む。Baseのトークン化株式。Heyで取引し、投稿を追う。",
    stockDocumentTitle: "{symbol}の株式 tokenized posts on Hey.",
    topicDocumentDescription:
      "Heyで#{tag}に関する最新の投稿と会話を読んで、参加しましょう。",
    topicDocumentTitle: "Heyの#{tag}の投稿と会話",
    validation: {
      queryMax: "検索クエリは100文字以内にしてください",
      queryMin: "検索する内容を入力してください",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "アナリティクス",
    appearance: "Appearance",
    appearanceAutomatic: "自動",
    appearanceDark: "ダーク",
    appearanceLight: "ライト",
    blocked: {
      empty: "ブロックしているアカウントはありません！",
      failedToLoad: "ブロックしたアカウントを読み込めませんでした",
      pageTitle: "ブロックしたアカウント",
      title: "ブロックしたアカウント",
      unblock: "ブロック解除"
    },
    blockedAccounts: "ブロックしたアカウント",
    common: {
      cancel: "キャンセル",
      copied: "クリップボードにコピーしました",
      link: "リンク",
      manage: "管理",
      remove: "削除",
      revoke: "取り消し",
      save: "保存",
      unlink: "リンク解除",
      unmanage: "管理解除",
      update: "更新"
    },
    developer: "開発者",
    developerPage: {
      accessToken: "一時的なアクセストークン",
      builderToken: "一時的なビルダートークン",
      clickToCopy: "コピー",
      generateBuilderToken: "ビルダートークンを生成",
      pageTitle: "開発者設定",
      refreshToken: "一時的なリフレッシュトークン",
      securityWarning:
        "これらのトークンは共有しないでください。入手した人はあなたのアカウントを操作できます。",
      title: "一時的なアクセストークン"
    },
    language: "言語",
    manager: "マネージャー",
    managerPage: {
      accountNowManaged: "アカウントを切り替えに表示しました",
      accountNowUnmanaged: "アカウントを切り替えから非表示にしました",
      activeSignlessKeyRotationDue:
        "サイレント投稿のセッションキーが30日を超えています。ここで削除し、アプリの案内に従ってサイレント投稿を更新してください。",
      addingManager: "マネージャーを追加中…",
      addManager: "マネージャーを追加",
      addManagerModal: "アカウントマネージャーを追加",
      addressPlaceholder: "{address} または wagmi",
      canSpendFunds: "資金を使用可能",
      docsLink: "アカウントマネージャーの仕組み",
      emptyManaged: "管理中のアカウントはありません！",
      emptyManagers: "アカウントマネージャーが追加されていません！",
      emptyUnmanaged: "非表示にしたアカウントはありません。",
      failedLoadManaged: "管理中のアカウントを読み込めませんでした",
      failedLoadManagers: "アカウントマネージャーを読み込めませんでした",
      failedLoadUnmanaged: "非表示のアカウントを読み込めませんでした",
      hideAccount: "非表示",
      lensManagerBadge: "Lensマネージャー",
      managedIntro: "同じオーナーが管理する Lens アカウント。",
      managerAccessRotationDue:
        "このマネージャーは7日間使用されていません。不要であれば削除してください。",
      managerAdded: "マネージャーを追加しました",
      managerRemoved: "マネージャーを削除しました",
      managersIntro:
        "マネージャーは、投稿やコメントなどあなたに代わって行う操作に使います。支出の権限は付与しないでください。",
      managersRemoved: "{count}件のマネージャーを削除しました",
      pageTitle: "マネージャー設定",
      removeSelected: "選択項目を削除（{count}）",
      selectAllManagers: "すべて選択",
      showAccount: "表示",
      staleSignlessKeyRotationDue:
        "このサイレント投稿のセッションキーは30日を超えており、使用されていない可能性があります。リスク低減のため削除してください。",
      tabManaged: "アカウント",
      tabManagers: "マネージャー",
      tabUnmanaged: "非表示",
      title: "マネージャー設定",
      unmanagedIntro: "あなたが監督しているが管理していないアカウント。",
      wrongWalletDescription:
        "このアカウントを管理するには正しいウォレットに切り替える必要があります。正しいウォレットに切り替えてください。",
      wrongWalletTitle: "正しいウォレットに切り替え"
    },
    monetize: "スーパーフォロー",
    monetizePage: {
      amount: "金額",
      enterValidAmount: "有効な金額を入力してください",
      pageTitle: "収益化設定",
      payableIn: "{symbol} で支払い",
      superFollow: "スーパーフォロー",
      superFollowDescription:
        "新しいフォロワーに1回限りの{symbol}料金を設定します。",
      superFollowRemoved: "スーパーフォローを削除しました",
      superFollowUpdated: "スーパーフォローを更新しました"
    },
    mutedWords: {
      add: "追加",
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
        "USDC ローンの安全マージンが小さくなったときにお知らせします。",
      loanAlertsFailed:
        "この設定を保存できませんでした。もう一度お試しください。",
      loanAlertsTitle: "ローンの警告",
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
    personalize: "カスタマイズ",
    personalizePage: {
      accountAddress: "アカウントアドレス",
      accountUpdated: "アカウントを更新しました",
      apply: "適用",
      avatar: "アバター",
      bio: "自己紹介",
      bioPlaceholder: "あなたについて教えてください！",
      cancel: "キャンセル",
      changeAvatar: "プロフィール画像を変更",
      changeCover: "カバー画像を変更",
      cover: "カバー",
      coverOptimalSize: "最適なカバー画像サイズ：",
      cropAvatar: "画像を切り抜き",
      cropCover: "カバー画像を切り抜き",
      cropHint: "ドラッグして位置を調整",
      dropToUpload: "ドロップしてアップロード",
      imageHint:
        "PNG・JPG・GIF・WEBP · 最大20MB · 画像を写真やカバーにドラッグできます",
      imageTooLarge: "画像は20MB以下にしてください",
      imageUnsupported: "PNG・JPG・GIF・WEBP の画像を選んでください",
      imageUploadFailed:
        "画像をアップロードできませんでした。もう一度お試しください。",
      imageUploading: "画像をアップロード中…",
      location: "場所",
      locationPlaceholder: "Miami",
      name: "名前",
      namePlaceholder: "Gavin",
      pageTitle: "カスタマイズ設定",
      removeCover: "カバー画像を削除",
      title: "カスタマイズ",
      unsavedChanges: "保存されていない変更があります",
      upload: "アップロード",
      validation: {
        bioMax: "自己紹介は260文字以内にしてください",
        invalidWebsite: "無効なウェブサイト",
        locationMax: "場所は100文字以内にしてください",
        nameMax: "名前は100文字以内にしてください",
        nameSymbols: "アカウント名に使用できない記号が含まれています",
        xMax: "Xハンドルは100文字以内にしてください"
      },
      website: "ウェブサイト",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "ズーム"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "セッション",
    sessionsPage: {
      currentDevice: "このデバイス",
      empty: "他のデバイスではログインしていません！",
      expiresAt: "有効期限 -",
      failedToLoad: "セッションを読み込めませんでした",
      lastAccessed: "最終アクセス -",
      origin: "オリジン -",
      pageTitle: "セッション設定",
      registered: "登録日 -",
      revokeConfirmDescription:
        "このデバイスはサインアウトされ、再ログインが必要になります。",
      revokeConfirmTitle: "セッションを取り消しますか？",
      revokeCurrentConfirmDescription:
        "これは現在のアクティブなセッションです。取り消すとすぐにサインアウトされます。",
      revoked: "セッションを取り消しました",
      title: "セッション"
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
    title: "設定",
    username: "ユーザー名",
    usernamePage: {
      link: "リンク",
      linkConfirm: "このユーザー名をアカウントにリンクしてもよろしいですか？",
      linkDescription:
        "ユーザー名をアカウントにリンクして公開表示し、独自のオンラインアイデンティティに基づいて他のユーザーがあなたを識別・接続しやすくします。",
      linkedTo: "リンク先",
      linkHeading: "ユーザー名をリンク",
      linkSuccess: "リンクしました",
      noUsernames: "リンクできるユーザー名が見つかりません！",
      pageTitle: "ユーザー名設定",
      title: "ユーザー名",
      unlinkDefaultHeading: "デフォルトのユーザー名のリンクを解除",
      unlinkDescription:
        "デフォルトのユーザー名のリンクを解除すると、アカウントから削除され、独自のオンラインアイデンティティに基づいて他のユーザーがあなたを識別・接続しにくくなります。",
      unlinkSuccess: "リンクを解除しました"
    }
  },
  shared: {
    accountPreview: {
      notFound: "アカウントが見つかりません"
    },
    alert: {
      block: {
        description: "{username}をブロックしてもよろしいですか？",
        success: "ブロックしました",
        title: "アカウントをブロック"
      },
      deletePost: {
        confirm: "削除",
        description:
          "この操作は取り消せません。アカウント、フォロワーのタイムライン、Heyの検索結果から削除されます。",
        failed: "投稿の削除に失敗しました",
        success: "投稿を削除しました",
        title: "投稿を削除しますか？"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "{username}をミュートしてもよろしいですか？",
        success: "ミュートしました",
        title: "アカウントをミュート",
        unmuteDescription: "{username}のミュートを解除してもよろしいですか？",
        unmuteSuccess: "ミュートを解除しました"
      },
      unblock: {
        success: "ブロックを解除しました"
      },
      unfollow: {
        description:
          "このアカウントの投稿は「フォロー中」フィードに表示されなくなります。",
        title: "@{username} のフォローを解除しますか？"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "その他",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "アーティストを追加",
      addCover: "カバーを追加",
      addTitle: "タイトルを追加",
      pause: "音声を一時停止",
      play: "音声を再生",
      validation: {
        invalidArtist: "無効なアーティスト名",
        invalidCover: "無効なカバー画像",
        invalidTitle: "無効な音声タイトル"
      }
    },
    avatarAlt: "アバター",
    chooseFile: "ファイルを選択",
    error: {
      copied: "コピーしました",
      copyDetails: "エラー詳細をコピー",
      description: "サーバー側で問題が発生しました。ページを更新してください。",
      pageTitle: "500",
      refresh: "更新",
      reportHint: "このエラーをHeyチームに報告してください。",
      supportEmail: "support@hey.xyz",
      title: "問題が発生したようです！"
    },
    feed: {
      scrollRestoreFailed: "スクロール位置を復元できませんでした"
    },
    followers: {
      failedToLoad: "フォロワーを読み込めませんでした",
      failedToLoadFollowing: "フォロー中を読み込めませんでした",
      failedToLoadMutual: "共通のフォロワーを読み込めませんでした"
    },
    modal: {
      actions: {
        empty: "アクションはありません。",
        failedToLoad: "アクションを読み込めませんでした"
      },
      deposit: "入金",
      dislikes: {
        empty: "低評価はありません。",
        failedToLoad: "低評価を読み込めませんでした"
      },
      likes: {
        empty: "いいねはありません。",
        failedToLoad: "いいねを読み込めませんでした"
      },
      pinPost: "Pin to profile",
      reportAccount: "アカウントを報告",
      reportPost: "投稿を報告",
      reposts: {
        empty: "リポストはありません。",
        failedToLoad: "リポストを読み込めませんでした"
      },
      superFollow: "スーパーフォロー"
    },
    notFound: {
      accountMessage:
        "@{handle} を使っているアカウントはありません。ユーザー名を確認してもう一度お試しください。",
      accountSearch: "アカウントを探す",
      accountTitle: "このアカウントは見つかりませんでした",
      goHome: "ホームへ",
      message: "このページは見つかりませんでした。",
      pageTitle: "404",
      redirecting: "{seconds} 秒後にホームへ移動します",
      title: "おっと、迷子になった‽"
    },
    notLoggedIn: {
      message: "続行するにはログインしてください",
      pageTitle: "未ログイン",
      title: "ログインしていません"
    },
    post: {
      attachmentsPrepareFailed: "添付ファイルの準備中に問題が発生しました！",
      attachmentsUploadPartialFailed:
        "一部の添付ファイルのアップロードに失敗しました",
      audioSizeLimit: "音声は{maxMb}MB未満にしてください",
      editedSuccess: "投稿を編集しました！",
      editingFailed: "投稿の編集に失敗しました",
      fileFormatNotAllowed: "許可されていないファイル形式です。",
      imageSizeLimit: "画像は{maxMb}MB未満にしてください",
      stillProcessing:
        "投稿はまだ処理中です。しばらくしてから更新してください。",
      uploadFailed: "アップロード中に問題が発生しました！",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "動画は{maxMb}MB未満にしてください"
    },
    report: {
      description: "説明",
      descriptionPlaceholder: "追加の詳細を入力してください",
      failed: "報告に失敗しました",
      reason: {
        account: {
          impersonation: "なりすまし",
          other: "その他",
          repetitiveSpam: "繰り返しのスパム"
        },
        post: {
          animalAbuse: "動物虐待",
          directThreat: "直接的な脅迫",
          fakeEngagement: "偽のエンゲージメント",
          harassment: "ハラスメント",
          hateSpeech: "ヘイトスピーチ",
          impersonation: "なりすまし",
          manipulationAlgo: "アルゴリズム操作",
          misleading: "誤解を招く内容",
          misuseHashtags: "ハッシュタグの不正利用",
          nudity: "ヌード",
          offensive: "不快な内容",
          repetitive: "繰り返しの投稿",
          scam: "詐欺",
          selfHarm: "自傷行為",
          somethingElse: "その他",
          unauthorizedSale: "無許可の販売",
          unrelated: "無関係な内容",
          violence: "暴力"
        }
      },
      selectType: "種類を選択",
      submit: "報告",
      successAccount: "アカウントを報告しました",
      successPost: "投稿を報告しました",
      type: "種類",
      validation: {
        commentMax: "追加コメントは260文字以内にしてください"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "一致するユーザーがいません",
      searching: "Searching…"
    },
    signupTitle: "サインアップ",
    tip: {
      balance: "残高：",
      enterValidAmount: "有効なチップ金額を入力してください",
      loginToTip: "ログインしてチップ",
      submit: "チップ",
      submitAmount: "{amount} をチップ",
      submitLabeled: "チップ {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "金額",
      bridgeBaseToLensGho: "Lensネットワークへブリッジ",
      continueAction: "続行",
      deposit: "{amount} {symbol} を入金",
      depositSuccessful: "入金に成功しました",
      enterValidAmount: "有効な金額を入力してください",
      insufficientWalletBalance:
        "Lens上の接続ウォレットに十分なトークン残高がありません。",
      sufficientLensBalance:
        "Lensアカウントに十分な{symbol}があります（{balance}）。続行できます。",
      topUpAccount: "アカウントにチャージ",
      transferFailed: "送金に失敗しました"
    },
    ui: {
      search: "検索"
    },
    video: {
      live: "ライブ",
      pause: "動画を一時停止",
      play: "動画を再生",
      streamOffline: "ストリームはオフラインです",
      streamPrivate: "ストリームは非公開です"
    },
    wallet: {
      connectOrSwitch: "正しいウォレットに接続または切り替えてください！"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "このクレームで +7 HP ボーナスが付きます",
        cardAria: "デイリー HP カードを開く",
        claimableBonusHint: "このクレームで +7 HP ボーナスが付きます",
        claimableHint: "+7 HP ボーナスまであと {remaining} クレーム",
        claimableHintOne: "+7 HP ボーナス前の最後のクレーム",
        claimableTitle: "+{hp} HP が待っています",
        claimButton: "+{hp} HP をクレーム",
        claimedTitle: "+{hp} HP 獲得！",
        claimReady: "今すぐ受け取れます",
        completedSubtitle: "新しいカードは明日始まります",
        completedTitle: "+{hp} HP！カード完成",
        composeButton: "投稿を作成",
        excludedSubtitle: "このアカウントは HP 報酬の対象外です。",
        excludedTitle: "デイリー HP は利用できません",
        nextClaimIn: "次のクレームまで {hours} 時間 {minutes} 分",
        nextClaimInClock: "次のクレームまで {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "次のクレームまで {minutes}:{seconds}",
        nextHint: "+7 HP ボーナスまであと {remaining} クレーム",
        notEligibleSubtitle:
          "投稿、コメント、リポスト、引用、株の売買：それぞれ +{hp} HP、1日最大 {max} HP",
        notEligibleTitle: "今日のタスクを1つ完了しよう",
        progress: "{progress}/7",
        stampBonus: "クレーム 7 ボーナス",
        stampEmpty: "クレーム {step} 未完了",
        stampFilled: "クレーム {step} 完了",
        stampNext: "次のクレーム {step}",
        summary: "{progress}/7 クレーム、このカードで +{hp} HP 獲得",
        todayTitle: "今日の HP を受け取りました",
        tomorrowBonus: "明日 +{hp} HP ボーナス",
        tomorrowReward: "明日 +{hp} HP",
        topUpHint: "新しいタスクを完了。今日の受け取りに加えましょう",
        topUpSubtitle: "今日の受け取りに追加しました",
        unavailableSubtitle:
          "自動で再試行します。しばらくしてからもう一度お試しください。",
        unavailableTitle: "デイリー HP は現在利用できません"
      },
      claimedTitle: "デイリー+{hp} HPを受け取りました",
      claiming: "受け取り中...",
      cta: "+{hp} HP を受け取る",
      description:
        "今日のタスクで +{hp} HP を獲得しました。00:00 UTC までに受け取りましょう。",
      error: "HPを受け取れませんでした",
      excludedDescription:
        "このアカウントはHP報酬の対象外のため、デイリーHPは利用できません。",
      ineligibleDescription:
        "タスクごとに +{hp} HP：投稿、コメント、リポスト、引用、株の売買。1日最大 {max} HP。",
      maxedTitle: "全タスク完了：今日は +{hp} HP",
      moreTasksHint: "残りのタスクを完了すると +{hp} HP 追加",
      resetAt: "リセット {time}",
      success: "+{hp} HPをアカウントに追加しました",
      tasks: {
        aria: "今日の HP タスク",
        claimed: "受け取り済み",
        comment: "コメント",
        heading: "今日のタスク",
        post: "投稿",
        quote: "引用",
        ready: "受け取り可能",
        repost: "リポスト",
        reward: "+{hp} HP",
        stockTrade: "株を売買",
        todo: "未完了"
      },
      title: "デイリーHey Points",
      todayTotal: "今日 {hp}/{max} HP",
      topUpDescription:
        "新しいタスクで +{hp} HP 追加。今日の受け取りに加えましょう。",
      ultraNudge: "Ultra なら 1タスク 2 HP、1日最大 10 HP",
      unavailableDescription:
        "現在デイリーHPを確認できませんでした。自動的に再試行します。"
    },
    julyLeaderboard: {
      cta: "リーダーボードを見る",
      description:
        "作者シェアを最も獲得したアクティブな Basic・Pro・Ultra クリエイター上位20名に毎月 GHO 報酬が贈られます。リーダーボードをチェック。",
      prize: "毎月の GHO 報酬",
      title: "クリエイター報酬"
    },
    platformStats: {
      posts: "表示された投稿",
      title: "Hey の全期間",
      views: "表示回数"
    },
    popularCommunities: {
      memberPlural: "{count} 人のメンバー",
      memberSingular: "{count} 人のメンバー",
      showMore: "すべて表示",
      title: "人気のコミュニティ"
    },
    postAuthor: {
      title: "投稿者"
    },
    premium: {
      description: "バッジで気づかれ、投稿をもっと見てもらいましょう。",
      featureBadge: "プロフィール、投稿、メンションにカラーの認証バッジ",
      featureSupport: "Heyを支援し、すべての会話で目立ちましょう",
      learnMore: "プランを見る",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Ultraにアップグレード",
        description: "最上位の表示、毎日2倍のHP、Ultraバッジ。",
        featureBadge: "プロフィール、投稿、メンションにカラーのUltraバッジ",
        featureEnterprise: "チームやビジネスに最適",
        title: "Ultraにアップグレード"
      },
      upgradeLabel: "アップグレード",
      upgradePro: {
        cta: "Proにアップグレード",
        description: "フォロー候補でより早く表示される。",
        featureBadge: "プロフィール、投稿、メンションにカラーのProバッジ",
        title: "Proにアップグレード"
      }
    },
    searchPlaceholder: "検索…",
    socialPayment: {
      description:
        "Heyソーシャルペイメントにより、投稿へのコメント・リポスト・引用にはGHO料金が適用され、その一部があなたに付与されます。",
      eyebrow: "収益分配",
      featureComments: "コメント、リポスト、引用からの収益分配",
      featureOnChain:
        "手数料はHeyソーシャルペイメントのルールに従いオンチェーンで徴収されます",
      featureReposts: "リポストと引用から収益を獲得",
      learnMore: "ソーシャルペイメント",
      title: "コンテンツから収益を得る"
    },
    stockMovers: {
      seeAll: "すべての株式",
      title: "本日の値動き上位"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "現在おすすめはありません。",
      loadRecommendationsFailed: "おすすめを読み込めませんでした",
      loadSuggestionsFailed: "提案を読み込めませんでした",
      showMore: "すべて表示",
      suggestedForYou: "あなたへのおすすめ",
      title: "フォロー候補"
    }
  },
  stock: {
    actions: {
      announced: "発表済み",
      applied: "適用済み",
      dividend: "現金配当",
      effectiveDate: "{date} 発効",
      exDate: "権利落ち日 {date}",
      holderGainDividend:
        "直近の配当は自動で再投資され、保有に {amount} 株が加わりました。",
      holderGainSplit: "株式分割により保有に {amount} 株が加わりました。",
      note: "配当は源泉徴収と手数料を差し引いた後、自動で再投資されます。トークン残高は変わらず、1トークンあたりの株数が増えます。",
      other: "コーポレートアクション",
      paymentDate: "{date} 支払い",
      perShare: "1株あたり {value}",
      reverseSplit: "{from}株→{to}株の株式併合",
      shareGrowth: "1トークンあたり {value} 株",
      showAll: "すべて表示",
      showLess: "表示を減らす",
      split: "{from}株→{to}株の株式分割",
      title: "配当と株式分割",
      txAria: "BaseScan で取引を見る（新しいタブで開きます）"
    },
    browse: {
      amount: "{amount} 株",
      assetClassStocks: "株式",
      avgCost: "平均取得単価 {value}",
      avgCostShort: "平均",
      balancesLoading: "Base の残高を読み込んでいます…",
      breakdownByAssetClass: "資産クラス別",
      breakdownByStock: "銘柄別",
      chartNoData: "チャートデータなし",
      contract: "コントラクト",
      costBasis: "取得額 {value}",
      csvExported: "CSVをダウンロードしました",
      dayChange: "24時間",
      etfCategoryAll: "すべてのETF",
      etfCategoryAria: "ETFカテゴリー",
      etfCategoryCommodities: "コモディティ",
      etfCategoryCrypto: "暗号資産",
      etfCategoryEquities: "株式",
      etfCategoryTreasuries: "国債",
      etfEmpty: "この条件に一致するトークン化ETFはまだありません。",
      exportCsv: "CSV出力",
      hideAmounts: "金額を隠す",
      howItWorks: "どんな仕組み？",
      introAddFunds: "BaseにUSDCを追加",
      introCompliance: "米国居住者はご利用いただけません。",
      introPointPrice:
        "各トークンは実在の株価に連動し、株式分割や配当も反映されます。",
      introPointTrade: "USDCで数秒で売買。Heyから直接取引できます。",
      introPointWallet:
        "トークンはあなた自身のウォレットに保管され、Heyが預かることはありません。",
      ledgerTitle: "ポジションとCSV",
      marketClosed: "米国市場は閉場中",
      marketOpen: "米国市場は開場中",
      othersList: "その他 · {count} 銘柄",
      pnlDownload: "ダウンロード",
      pnlNet: "合計損益",
      pnlPartial:
        "一部の株は取得価格が不明なため（受け取った株や履歴外での購入）、計算に含めていません。",
      pnlRealized: "売却分",
      pnlShare: "損益カードを共有",
      pnlShareDialogTitle: "損益カード",
      pnlShowAmounts: "金額を表示",
      pnlSyncing: "取引履歴を読み込んでいます…",
      pnlUntracked: "{count} 件で取得価格が不明",
      portfolio7d: "7日",
      positionTitle: "あなたのポジション",
      rowPnlLabel: "合計",
      sectorAi: "AI・半導体",
      sectorCrypto: "暗号資産",
      sectorEnergy: "エネルギー",
      sectorFinance: "金融",
      sectorHealthcare: "ヘルスケア",
      sectorTech: "テック",
      sortAria: "並べ替え",
      sortAToZ: "AからZ",
      sortChange: "24時間の変動",
      sortHighFirst: "高い順",
      sortLowFirst: "低い順",
      sortName: "A–Z",
      sortPnl: "損益",
      sortPopular: "人気",
      sortPrice: "価格",
      sortValue: "評価額",
      sortZToA: "ZからA",
      tabAll: "すべての銘柄",
      tabEtfs: "ETF",
      tabPositions: "保有ポジション",
      tabsAria: "銘柄リスト",
      tabTradable: "Heyで購入可能",
      tabWatchlist: "ウォッチリスト",
      tokenInfo: "トークン情報",
      tradableEmpty:
        "このリストは準備中です。少ししてからもう一度確認してください。",
      unpricedHint:
        "これらの株にはまだ価格がないため、合計に含まれていません。",
      watchlistAdd: "ウォッチリストに追加",
      watchlistEmpty:
        "ウォッチリストは空です。銘柄ページの星をタップして追加できます。",
      watchlistRemove: "ウォッチリストから削除"
    },
    detailTitle: "{name}（{symbol}）の価格とチャート",
    empty: "現在、Base上に表示できるトークン化株式はありません。",
    error:
      "株式残高を読み込めませんでした。しばらくしてから再度お試しください。",
    holdings: "あなたの株式残高（Base）",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "株式残高を読み込み中…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} 件は価格なし",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Baseでは株式価値より{percent}高く取引されています",
      below: "Baseでは株式価値より{percent}低く取引されています",
      hint: "Base上でのトークンの取引価格を、株そのものの価格と比較します。",
      inLine: "Baseでは株式価値とほぼ同じ価格で取引されています"
    },
    pricing: "価格を取得中…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "当日の値幅",
      liquidity: "Baseのプール流動性",
      previousClose: "前日終値",
      source: "株価データ：Yahoo Finance。プールデータ：GeckoTerminal。",
      title: "主要データ",
      volume: "Baseの24時間出来高",
      yearRange: "52週の値幅"
    },

    whatIf: {
      amountAria: "金額",
      note: "過去の価格に基づきます。将来を約束しません。",
      pickAria: "会社を選ぶ",
      sentence: "{period}に {name} へ {amount} を入れていたら、今日は",
      share: "シェア",
      title: "もし買っていたら？"
    }
  },
  stockLoan: {
    add: "追加",
    addAmount: "{amount} {symbol} を追加",
    addHint: "追加すると安全マージンが広がります",
    borrowNeedsMore: "先に担保を追加",
    borrowTab: "借りる",
    cardFigure: "あなたの株を担保に最大",
    cardInvite:
      "これらの株のどれかを担保にすると、価値の最大{percent}をUSDCで受け取れます。株はあなたのものです。",
    cardRate: "年利{percent}",
    changed: "価格または条件が変わりました。金額をもう一度確認してください。",
    collateral: "あなたの担保",
    collateralAdded: "担保を追加しました",
    collateralKept:
      "担保の株は売却できませんが、ポートフォリオには引き続き含まれます。",
    collateralNote: "担保 {amount}",
    collateralRemoved: "株がウォレットに戻りました",
    collateralTab: "担保",
    collateralTag: "担保",
    connect: "続けるにはウォレットを接続してください。",
    done: "完了",
    filter: "担保にできる",
    freeInPool: "プールの空き",
    getUsdc: "{amount} USDC を受け取る",
    getUsdcIdle: "USDC を受け取る",
    howCollateral:
      "株を担保として預けます。株はあなたのもので、ポートフォリオにも引き続き含まれます。",
    howRepay:
      "返済はいつでもでき、期限はありません。完済すると株がウォレットに戻ります。",
    howRisk:
      "Heyは安全な範囲に抑えます。株の価値が約3分の1下がるまで売却されません。それ以上下がると、返済のために一部が売却されます。",
    howUsdc:
      "USDCは数秒でウォレットに届きます。金利は年{percent}で、変わることがあります。",
    inWallet: "ウォレットに {amount}",
    keepsShares: "あなたのまま",
    lendAmount: "{amount} USDC を預ける",
    lendBalance: "貸し出し中の USDC",
    lendDone: "USDC を預けました",
    lendNote:
      "あなたの USDC は、株を担保にする人に貸し出されます。引き出すには、プールに空きの USDC が必要です。",
    lendOffer: "USDC で利回りを得る",
    lendPowered: "USDC は Aave V4 に預けられます。",
    lendRate: "年 {percent}",
    lendTab: "預ける",
    loan: "あなたの USDC ローン",
    loanLeft: "ローン残高",
    lockedEmpty: "現在、借りられる USDC がありません",
    lockedFull: "担保の上限に達しています",
    lockedPaused: "一時停止中です",
    manageCollateral: "担保を管理",
    marketUnavailable: "借り入れの条件を読み込めませんでした。",
    needBody:
      "購入したら、ここで担保にすると価値の最大{percent}をUSDCで受け取れます。株はあなたのものです。",
    needMore: "{symbol} がもう少し必要です",
    needOne: "まず、これらの株のどれかが必要です",
    needStock: "まず {symbol} が必要です",
    netValue: "ローンを差し引くと {value}",
    noDebt: "借り入れなし",
    noDueDate: "期限なし",
    notCollateral: "担保として使われていません",
    noteBody: "売らずに価値の最大{percent}をUSDCで",
    noteTitle: "担保にできます",
    nothingToAdd: "担保にできる株はほかにありません。",
    offer: "売らずに USDC を受け取る",
    overLimit: "安全な上限は {value} USDC です。",
    payAmount: "{amount} USDC を返す",
    payIdle: "返済する",
    payOff: "ローンを全額返済",
    penalty: "売却時のペナルティ",
    pickAmount: "金額を選択",
    pickHint:
      "金額を選ぶと、価格がどこまで下がっても大丈夫かがここに表示されます。",
    powered: "ローンは Aave V4 が提供します。",
    priceFrozen:
      "市場は休場中で、{time} に始まります。その時に価格が大きく動くことがあるので、余裕を持たせてください。",
    putUp: "担保に入れる",
    readError:
      "担保にしている株を読み込めなかったため、ここには含まれていません。",
    receivedTitle: "USDC がウォレットに届きました",
    removable: "最大 {amount} まで外せます",
    remove: "外す",
    removeAmount: "{amount} {symbol} を外す",
    repaid: "返済を受け付けました",
    repaidAll: "ローンを完済しました",
    repayTab: "返済",
    returned: "ウォレットに戻った分",
    safety: "安全マージン",
    safetyFixAdd:
      "{usdc} USDC を返すか {amount} {symbol} を追加すると、安全な状態に戻ります。",
    safetyFixPay: "{usdc} USDC を返すと、安全な状態に戻ります。",
    salePrice: "売却される価格",
    saleValue: "売却される評価額",
    sellLocked:
      "{amount} 株が担保になっています。売るには先に担保から外してください。",
    stateRisk: "危険",
    stateSafe: "安全",
    stateWarn: "注意",
    stepApprove: "許可する",
    stepBorrow: "USDC を受け取る",
    stepCollateral: "担保に入れる",
    stepDone: "完了",
    stepFailed:
      "この手順は完了しませんでした。安全にもう一度お試しいただけます。",
    stepLend: "USDC を預ける",
    stepRepay: "返済する",
    stepUnlend: "USDC を引き出す",
    stepWithdraw: "株を取り戻す",
    tabsAria: "ローンの操作",
    takeBack: "株をウォレットに戻す",
    takeBackHint: "ローンの完済後、すべての担保",
    today: "現在",
    unlendAmount: "{amount} USDC を引き出す",
    unlendDone: "USDC がウォレットに戻りました",
    unlendTab: "引き出す",
    upTo: "最大 {value}",
    useOther: "代わりに {symbol} を使う",
    willSell:
      "{symbol} が {percent} 下がると、ローンを補うために株の一部が売却されます。",
    willSellAll:
      "担保の合計額が {percent} 下がると、ローンを補うために一部が売却されます。",
    yearlyInterest: "年利",
    yearlyInterestVariable: "年利（変動）",
    yearlyYield: "年間利回り（変動）",
    youDeposit: "預ける額",
    youPay: "支払う額",
    youWithdraw: "引き出す額"
  },
  tokenizedStock: {
    buy: "{symbol} を購入",
    cardAria: "{symbol} のトークン化株式カード",
    cardsLabel: "この投稿の株式カード",
    chartLoading: "価格チャートを読み込み中です。",
    chartSummary: "{range} の {symbol} の価格チャート、{from} から {to}",
    chartUnavailable: "この株の価格履歴はまだありません。",
    complianceLink: "詳細を見る",
    disclaimer: "米国居住者には提供されません（Regulation S）。",
    lastClose: "市場は閉場中 · 直近の終値 {time}",
    priceUnavailable: "価格はまだありません",
    priceUnavailableBody:
      "{name}の価格はまだ公開されていません。公開され次第、ここに表示されます。",
    range: {
      "1D": "1日",
      "1M": "1か月",
      "1Y": "1年",
      "5D": "5日",
      "5Y": "5年",
      "6M": "6か月",
      MAX: "最大",
      YTD: "年初来"
    },
    rangeAria: "チャート範囲",
    sell: "売却",
    staleNotice: "この価格は最新でない可能性があります。",
    totalSupply: "総供給量 {value}",
    trade: {
      addFunds: "{symbol} を追加",
      approvalDoneSwapFailed:
        "承認は完了しましたが、取引は完了しませんでした。安心して再試行できます。",
      balanceLabel: "残高 {value} {symbol}",
      balanceUnavailable: "残高を取得できません",
      bestQuoteLabel: "最良の見積もり",
      buyAria: "Base 上の Hey で {symbol} を購入",
      buyTab: "購入",
      cashAssetAria: "支払いまたは受け取りに使う資産",
      confirmInWallet:
        "ウォレットで承認してください。少し時間がかかる場合があります。",
      connectWallet: "ウォレットを接続",
      fundingLink: "Base に入金",
      insufficientGas:
        "ネットワーク手数料を支払うために Base に ETH を少し残してください。",
      insufficientToken: "Base 上の {symbol} が足りません。",
      maxButton: "最大",
      noPriceShort: "価格待ち",
      priceImpactLabel: "価格への影響",
      progressLabel: "取引の進行状況",
      quickAmountsAria: "クイック金額",
      quoteFailed:
        "この金額の価格を取得できません。より小さい金額を試してください。",
      quoteNoLiquidity: "この株はまだBaseで売買できません。",
      receiptTitle: "取引が確定しました",
      receiveValueUsd: "≈ {value}",
      sellAria: "Base 上の Hey で {symbol} を売却",
      sellTab: "売却",
      shallowPoolNotice:
        "この株はBaseでの取引が少ないため、市場価格から{percent}離れて約定します。受け取る額は上に表示されている金額です。",
      shareTrade: "シェア",
      sideAria: "取引方向",
      tradingUnavailable: "現在、取引はご利用いただけません。",
      tradingUnavailableShort: "利用不可",
      transfersPaused: "この銘柄の取引は一時停止中です。",
      transfersPausedShort: "停止中",
      unitPriceLabel: "価格",
      viewTransaction: "取引を表示",
      waitingForPrice: "価格が公開されると、売買が自動的に有効になります。",
      youPay: "支払う",
      youReceive: "受け取る"
    },
    updatedAt: "最終更新 {time}"
  },
  wallet: {
    activity: {
      empty: "まだ支払いはありません。最初の投稿から始めましょう。",
      loadError: "収益を読み込めませんでした。後でもう一度お試しください。",
      loadMore: "以前の日を表示",
      retry: "再試行",
      viewOnExplorer: "エクスプローラーで表示"
    },
    addressCopied: "Lensアカウントアドレスをコピーしました",
    addressCopyFailed: "アドレスのコピーに失敗しました",
    balance: "残高",
    bridge: "ブリッジ",
    bridgeNote: "他のネットワーク",
    copyAddressLabel: "Lensアカウントアドレスをコピー",
    deposit: {
      title: "入金"
    },
    depositNote: "お金を追加",
    earnings: "あなたの収益",
    earningsNote: "投稿へのいいね、返信、リポストで収益が得られます。",
    lastWeek: "過去7日間",
    lensAccount: "Lensアカウント",
    lensOnly: "このアドレスへはLensネットワークでのみ送金してください。",
    notLoggedIn: {
      pageTitle: "ウォレット"
    },
    paymentCount: "{count}件",
    paymentCountOne: "{count}件",
    payments: "受け取った支払い",
    showAllPayments: "{count}件すべて表示",
    stocksNote: "売買も、担保にした借り入れも",
    title: "ウォレット",
    withdraw: {
      amountExceedsBalance: "金額が残高を超えています",
      available: "利用可能：{amount} {symbol}",
      connectOwnerHint:
        "このLensアカウントを所有するウォレットを接続してください",
      insufficientFunds: "残高不足",
      kept: "ネットワーク手数料として残す額",
      title: "出金",
      withdrawalFailed: "出金に失敗しました",
      withdrawalSuccessful: "出金に成功しました"
    },
    withdrawNote: "自分のウォレットへ"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Heyを閉じている間も、いいね・コメント・フォロー・チップの通知を受け取りますか？",
    promptTitle: "Turn on notifications?"
  }
};

export default ja;
