import type en from "./en";

const zh: typeof en = {
  account: {
    accountOfAria: "{name} 的账户",
    blockedByMe: "你已屏蔽 {username}",
    blockedMe: "{username} 已屏蔽你",
    deleted: "账号已停用",
    deletedAccountName: "已删除账号",
    editAccount: "编辑主页",
    editAccountShort: "编辑主页",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "加入 Hey 以关注 @{name}",
        message: "关注后即可在动态中看到他们的新帖子。",
        title: "帖子"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "搜索此账户的帖子",
      searchEmpty: "没有匹配的帖子",
      searchPlaceholder: "搜索帖子"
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
      threeNamesWithMore: "{name0}、{name1}、{name2} 等 {count} 人",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "正在关注",
    followShort: "关注",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "创建的社区"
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
    otherLensAccounts: "其他 Lens 账户",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "升级",
    sendGiftUltra: "赠送 Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "和",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "关闭",
      comments: "评论",
      detailsIntro:
        "当其他人对该内容使用付费操作时，这些余额会在链上累积，例如",
      detailsOutro:
        "，由应用程序配置。数据从协议中读取，仅供参考；它们不代表您连接的钱包中的资金。",
      openEarningsAria: "打开社交支付收益说明",
      openPostEarningsAria: "打开此帖子的社交支付收益说明",
      postSummaryOther:
        "此帖子的作者已从 Hey 上此发布的社交支付费用中累积了 {amount}。",
      postSummaryOwner: "您已从 Hey 上此帖子的社交支付费用中赚取了 {amount}。",
      quotes: "引用帖子",
      reposts: "转发（镜像）",
      summaryOther:
        "此账户已从 Hey 上与其发布相关的社交支付费用中赚取了总计 {amount}。",
      summaryOwner:
        "您已从 Hey 上与您的发布相关的社交支付费用中赚取了总计 {amount}。",
      title: "社交支付收益",
      tooltip: "来自社交支付费用的总计 {symbol} ({amount})。点击查看详情。"
    },
    superFollowShort: "超级关注",
    unfollow: "取消关注",
    unfollowShort: "取消关注",
    viewCover: "查看封面照片"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "稍后可在个人资料菜单中切换账户。",
    chooseAccountTitle: "你想用哪个账户登录？",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "加入 Hey 以收藏此帖子",
      commentTitle: "加入 Hey 以回复此帖子",
      followTitle: "加入 Hey 以关注 @{name}",
      likeTitle: "加入 Hey 以点赞此帖子",
      postTitle: "加入 Hey 以发帖",
      quoteTitle: "加入 Hey 以引用此帖子",
      repostTitle: "加入 Hey 以转发此帖子",
      tipTitle: "加入 Hey 以打赏",
      willFinish: "登录后我们会为你完成。"
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "已有账户？登录",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} 可以属于你",
      backToUsername: "Back to username",
      checking: "检查中…",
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
      requirements: "免费 · 需要钱包 · 约一分钟",
      stepDone: "完成",
      stepUsername: "用户名",
      stepWallet: "钱包",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "试试这些：",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules: "{min}–{max} 个字符，小写字母、数字和下划线",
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
      cancelRequest: "取消",
      confirmBody: "批准后返回 Hey，其余步骤会自动完成。",
      confirmTitle: "在 {name} 中确认",
      metaMaskBrowser: "在 MetaMask 浏览器中打开",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "打开 {name}",
      sendingTitle: "正在向您的钱包发送请求…",
      walletApp: "钱包",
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
      breadcrumb: "面包屑导航",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "打开发帖编辑器",
      dismiss: "关闭",
      imageCredit: "图片来源",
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
      superFollow: "超级关注",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "此浏览器无法使用剪贴板",
    conjunction: {
      and: "and"
    },
    copyFailed: "复制失败",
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
      appNeedsRefresh: "此页面出现问题。请刷新后继续。",
      chainSerializerUnavailable: "链交易序列化器不可用",
      checkConnection: "请检查网络连接后重试。",
      gmNotSupportedOnNetwork: "此网络不支持 GM。",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "请输入有效的钱包地址。",
      invalidSessionSigner: "无效的会话签名地址",
      signlessSessionMissing: "缺少静默发帖会话密钥。请完成设置以继续。",
      signlessSessionNotRegistered: "静默发帖会话密钥未注册为账户管理员。",
      signlessSessionUnhealthy: "静默发帖尚未完全设置。请完成设置以继续。",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError: "服务暂时不可用，请稍后再试。",
      transactionFailed: "Transaction failed",
      unsupportedChain: "不支持的链",
      uploadToIpfsFailed: "上传到 IPFS 失败",
      walletAccountRequired: "需要钱包账户",
      walletNotConnected: "钱包未连接"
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
        "Hey 是一款去中心化社交媒体应用，用户可在无需许可的链上社交图谱中发帖、互动，并通过社交支付获得收益。",
      defaultTitle: "Hey - 去中心化社交媒体"
    },
    network: {
      backOnline: "已恢复在线，正在刷新…",
      offline: "你已离线。连接恢复后将刷新动态。"
    },
    reels: {
      backToStart: "回到开头",
      commentsTitle: "评论",
      hideControls: "隐藏控件",
      loadingMore: "正在加载更多…",
      loadMoreComments: "加载更多评论",
      open: "打开 Reels",
      playbackSpeed: "播放速度",
      resetZoom: "重置",
      showControls: "显示控件",
      swipeUpHint: "向上滑动查看下一条",
      title: "Reels",
      unmute: "取消静音",
      videoLoadFailed: "无法加载视频",
      writeReply: "写回复…"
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
      feeRetryHint: "请保持此标签页打开。稍等片刻后点击重试。",
      noActiveConnection: "未找到活跃的钱包连接。",
      socialPaymentDisconnected: "网络费用步骤未能完成。请重试。"
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "发现可以关注的好友。",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "嵌入代码已复制！",
    codeHeading: "嵌入代码",
    copyCode: "复制代码",
    intro:
      "使用轻量小部件将公开的 Hey 帖子嵌入您的网站。在下方粘贴帖子链接以预览，或从任意帖子的分享菜单复制嵌入代码。",
    linkDefaultHint: "尚未输入链接，正在显示默认示例帖子。",
    linkHeading: "帖子链接",
    linkInvalid: "请粘贴有效的 hey.xyz 帖子链接。",
    linkLabel: "Hey 帖子 URL",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "仅可嵌入公开且无限制的帖子。已删除或仅限关注者的帖子将显示不可用状态。",
    pageTitle: "嵌入帖子",
    previewHeading: "预览",
    title: "嵌入帖子"
  },
  experience: {
    authors: "7 天内的作者",
    checkStatus: "检查状态",
    dailyIncluded:
      "每天领取的 HP 也计入。第七枚印章一次性奖励 7 HP，Ultra 会员也一样。",
    discuss: "浏览讨论",
    eligible: "按 HP 排名前 {rank} 的有效会员（{tiers}）可获得 GHO。",
    finished: "已结束",
    hpSplit: "任务 +{earned} HP · 已领取 {taskHp} HP · 可领取 {claimable} HP",
    interests: "最多选择 3 个兴趣",
    invalidSlippage: "请输入大于 0 且小于 100% 的值（最多两位小数）",
    joinHint: "登录后查看规则并确认加入。",
    latest: "最近活动",
    skip: "跳过",
    today: "今天 +{total} HP",
    tomorrowCap: "明天任务最多 {max} HP",
    unconfirmed: "尚未确认。请在重新发送前检查状态。"
  },
  footer: {
    developer: "开发者",
    embed: "嵌入",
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
      changePhoto: "更换社区图片",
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
      dismiss: "关闭",
      title: "加入 Hey"
    },
    composer: {
      cta: "加入 Hey",
      description: "分享你的想法，点赞和回复。",
      title: "有什么新鲜事？"
    },
    connectPrompt:
      "看看值得关注的人。点按关注即可加入 Hey，开始打造你的信息流。",
    followProfile: "加入 Hey 以关注 @{name}",
    join: {
      description: "点赞、回复，并从你的帖子中赚取 GHO。",
      login: "登录",
      signup: "创建账户",
      title: "加入 Hey"
    },
    loggedOut: "你已退出登录。",
    replyPrompt: "登录后回复",
    walls: {
      analytics: {
        points: "查看帖子被浏览的次数 · 找到最佳发布日期和时段 · 追踪互动情况",
        title: "加入 Hey 查看你的数据分析"
      },
      bookmarks: {
        points: "收藏帖子稍后阅读 · 保持私密 · 在任意设备阅读",
        title: "加入 Hey 以查看你的收藏"
      },
      groups: {
        points: "社区集中一处 · 向成员发帖 · 管理你的群组",
        title: "加入 Hey 查看你的社区"
      },
      notifications: {
        points: "查看谁点赞和回复 · 回关新粉丝 · 不错过任何打赏",
        title: "加入 Hey 以查看你的通知"
      },
      settings: {
        points: "控制谁可以回复 · 屏蔽词语和账户 · 管理你的钱包",
        title: "加入 Hey 以打开你的设置"
      },
      wallet: {
        points: "查看 GHO 余额 · 追踪收益 · 充值与提现",
        title: "加入 Hey 以打开你的钱包"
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
        none: "无警告",
        noneDescription: "在动态中正常显示这篇帖子",
        nsfw: "NSFW",
        nsfwDescription: "成人或不适宜在工作场合查看的内容",
        sensitive: "敏感",
        sensitiveDescription: "令人不适或敏感的内容",
        spoiler: "剧透",
        spoilerDescription: "透露剧情或惊喜细节",
        title: "内容警告",
        toolbar: "内容警告"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "草稿已保存",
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
        toggle: "文本格式"
      },
      gif: "GIF",
      gifEmpty: "未找到 GIF",
      gifError: "无法加载 GIF",
      gifPopular: "热门",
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
        thread: "帖子串",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "确认中…",
        countdownHoursMinutes: "{hours}小时 {minutes}分",
        countdownMinutes: "{minutes}分",
        deploy: "部署",
        deployConfirmed: "Deploy 交易已确认。",
        deployOnly: "仅部署",
        deployOnNetwork: "在 {network} 上部署",
        deployOnNetworkAria: "在 {network} 上部署",
        empty: "No networks found",
        gmConfirmed: "GM 交易已确认。",
        gmInCountdown: "{countdown} 后 GM",
        gmOnNetwork: "在 {network} 上 GM",
        menuLabel: "GM 卡片",
        networkLogoAlt: "{network} 标志",
        nextGmIn: "{countdown} 后可再次 GM",
        notSupportedOnNetwork: "此网络不支持 GM。",
        poweredBy: "由 OnchainGM 提供支持",
        ready: "就绪",
        sayGm: "GM",
        sayGmOnNetworkAria: "在 {network} 上说 GM",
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
        toolbar: "帖子选项"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "改为引用",
      quoteInsteadHint: "评论不能引用帖子",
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
      saveDraft: "保存草稿",
      saveDraftFailed: "无法保存草稿。关闭前请复制你的文字。",
      saveDraftMediaMessage:
        "你回来时文字还会在这里。照片、视频和其他附加内容不会保存。",
      saveDraftMessage: "你回来时文字还会在这里。投票等附加内容不会保存。",
      saveDraftTitle: "保存草稿？",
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
        empty: "没有匹配的股票",
        error: "无法加载股票",
        hint: "选择一只股票即可将其卡片添加到帖子中",
        search: "搜索股票…",
        title: "添加股票",
        toolbar: "添加股票"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "发帖工具栏",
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
      allPostsShort: "所有帖子",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria: "显示分享了相同更新的其他账户",
      duplicateContentShared: "分享了相同的更新",
      duplicateContentShowLess: "收起",
      duplicateContentShowMore: "还有 {count} 人",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "暂无帖子。",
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
      highlightsShort: "发现",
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
      pinnedAllPosts: "全部帖子",
      pinnedAllPostsAria: "在首页信息流栏中显示全部 Hey 帖子",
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
        title: "加入感兴趣的群组，打造你自己的动态流",
        titleJoined: "你加入的群组"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "添加照片",
      allDone: "一切就绪",
      allDoneBody: "你的主页动态已准备好。尽情享受 Hey 吧！",
      continue: "继续",
      dismiss: "隐藏入门步骤",
      done: "已完成",
      firstPost: "分享你的第一条动态",
      follow: "关注 3 个人",
      goToFeed: "前往我的动态",
      joinGroup: "加入一个社区",
      profile: "添加头像和简介",
      subtitle: "几步让你的首页更适合你。",
      title: "开始使用 Hey"
    },
    guestFeed: {
      message: "点赞、回复，开始赚取收益。",
      title: "加入 Hey"
    },
    hero: {
      subtitle: "Hey 是一个去中心化、无需许可的社交媒体平台。",
      subtitleSecond: "立即开始从您的内容中获利。",
      title: "欢迎回到 Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "正在加载新帖子…",
    newPostsCapped: "50+ new posts",
    newPostsMax: "已有 99+ 条最新动态",
    newPostsPlural: "共 {count} 条动态未读",
    newPostsShowAria: "载入 {label}",
    newPostsSingular: "1 条尚未阅读",
    noPostsFound: "未找到帖子！",
    noPostsYet: "时间线空荡荡的",
    pullToRefresh: {
      pull: "下拉刷新",
      refreshing: "正在刷新最新内容…"
    },
    socialPaymentFeeCheckUnavailable:
      "社交打赏费用核验服务暂时不可用，请稍后再试。",
    socialPaymentFeeFilterUnavailable:
      "无法在链端验证社交打赏费用参数，为保护体验，暂未展示相关帖子或评论。",
    suggested: {
      empty: "当前没有可参考的推送"
    }
  },
  installApp: {
    action: "安装应用",
    gotIt: "知道了",
    stepAdd: "选择“添加到主屏幕”，然后从主屏幕打开 Hey",
    stepMenu: "打开浏览器菜单",
    stepShare: "轻点浏览器中的分享图标",
    stepsSubtitle: "轻点两下，Hey 就和其他应用排在一起。",
    stepsTitle: "添加到主屏幕",
    subtitle: "从主屏幕打开，更快更流畅。",
    title: "在手机上安装 Hey"
  },
  language: {
    chinese: "中文（简体）",
    description: "选择在 Hey 中使用的界面语言。",
    english: "英语",
    french: "法语",
    german: "德语",
    indonesian: "印尼语",
    japanese: "日语",
    malay: "马来语",
    russian: "俄语",
    spanish: "西班牙语",
    tamil: "泰米尔语",
    title: "语言",
    translation: {
      autoTranslate: "自动翻译帖子",
      autoTranslateHint: "自动翻译信息流中其他语言的帖子。",
      neverTranslateFrom: "永不翻译以下语言",
      neverTranslateFromHint: "始终保留所选语言的帖子原文不翻译。",
      off: "关闭",
      skipKnownLanguages: "跳过浏览器语言",
      skipKnownLanguagesHint: "跳过浏览器已知语言的自动翻译。",
      title: "帖子翻译"
    },
    turkish: "土耳其语",
    ukrainian: "乌克兰语",
    vietnamese: "越南语"
  },
  lifi: {
    allChains: "所有网络",
    approving: "允许该路由使用你的 {symbol}，此时还不会转出。",
    arrivedNotice: "你的转账已到账",
    back: "返回",
    balance: "余额 {amount}",
    balanceFailed: "无法获取余额",
    basePageDescription:
      "Base：跨链与兑换在 Base 上把 ETH 换成 USDC，确认前显示 Hey 的实时报价。",
    bestOf: "{count} 条中最优",
    carriers: "向谁询价？",
    carriersHint: "关闭的渠道不会被询价。询价的越多，价格越好。",
    checkAmount: "请检查数量",
    checkRecipient: "请检查收款地址",
    checkWallet: "确认后立即发出。",
    completedNote: "资金已到账。",
    connectWallet: "连接钱包",
    cost: "成本",
    costCarrier: "通道费",
    costMixed: "通道费与价差",
    costNetwork: "网络费",
    costPrice: "价差",
    custom: "自定义",
    declined: "未在钱包中确认，没有发送任何资金。",
    duration: "预计到账",
    dustHidden: "已隐藏 {count} 笔小额余额",
    elsewhere: "在其他网络上",
    emptySearch: "没有符合该搜索的代币。",
    enterAmount: "输入数量",
    exchangeFrom: "发送什么？",
    exchangeTab: "跨链与兑换",
    exchangeTo: "想收到什么？",
    factFeeBody: "你只需支付网络和承运方的费用，发送前就能看到具体多少。",
    factFeeTitle: "Hey 不收手续费",
    factFriendBody:
      "在 Lens 上只需对方的 Hey 名称。在其他网络上，请粘贴钱包地址。",
    factFriendTitle: "也能转给朋友",
    factPriceBody:
      "同时询问 LI.FI、Relay、Across 和 Gas.zip，让你到手最多的排在最前。",
    factPriceTitle: "自动找到最优价格",
    factWalletBody: "Hey 无法动用你的钱包。在你确认之前，不会转出任何资金。",
    factWalletTitle: "只有你能动用资金",
    failedNote: "交易未能完成。再试之前请先查看余额。",
    feeFree: "无",
    from: "你发送",
    gasEach: "每个网络",
    gasEmpty: "空",
    gasForEach: "各 {amount}",
    gasIntro: "一次向多个网络发送用来支付网络费的币。",
    gasOut: "暂无",
    gasReserveRequired: "请留一点 {symbol} 支付网络费，最多可发送 {amount}。",
    gasTab: "Gas",
    gasWhere: "哪些网络？",
    heyFee: "Hey 手续费",
    hideBalances: "隐藏余额",
    hideDust: "隐藏小额余额",
    highImpact: "我接受损失 {amount}（{percent}）。",
    history: "你的转账",
    historyClear: "清除记录",
    historyEmpty: "还没有转账",
    historyEmptyHint: "第一笔转账会显示在这里，关闭页面后也能在此查看进度。",
    historyNote: "仅保存在此设备上。",
    howItWorks: "工作原理",
    indexPageDescription:
      "Hey 上的跨链与兑换把 Base 上的 ETH 转到另一网络的 gas 代币，包括 Lens 上的 GHO，并在实时路由后发送。",
    indexPageTitle: "在 Hey 上跨链与兑换代币",
    insufficientCta: "{symbol} 不足",
    inYourWallet: "钱包中",
    lensBridgeLink: "打开 Lens 桥",
    max: "最大",
    minimum: "至少",
    modeLabel: "跨链模式",
    mostTraded: "交易最多",
    networkCount: "{count} 个网络",
    networkHeading: "{name} 跨链",
    networkNotFound: "没有该名称的网络。",
    networkNotFoundDescription:
      "Hey 不支持该跨链网络。打开列表，选择一个受支持的 EVM 网络。",
    networkNotFoundTitle: "未找到跨链网络 | Hey",
    networkPageDescription:
      "{name}：跨链与兑换通过 Hey 的实时路由，把 Base 上的 ETH 换成 {name} 的 gas 代币 {symbol}。",
    networkPageTitle: "{name}：在 Hey 上跨链与兑换",
    networks: "网络",
    networksFailed: "网络列表加载失败。请检查连接后重试。",
    newTransfer: "新的转账",
    noGas:
      "你在 {network} 上没有支付网络费的 {symbol}。如果钱包不代付，这笔转账无法完成。",
    noRouteHint: "暂时没有可用路由，请换个数量或代币试试。",
    noRouteMuted: "已开启的渠道都不支持。请在设置中开启其他渠道。",
    nothingSent: "你的钱包似乎没有转出任何资金，再试之前请先查看一下。",
    notListed: "没有找到？输入名称或地址。",
    otherRecipient: "将转入另一个钱包：{address}。请核对，转出后无法撤回。",
    ownerRequired: "连接拥有此 Lens 账户的钱包后才能跨链。",
    ownerRequiredTitle: "请切换到账户所有者的钱包",
    pageTitle: "跨链",
    paste: "粘贴",
    personReceived: "{name} 已收到。",
    personReceives: "将转给 {address}，转出后无法撤回。",
    pin: "固定网络",
    priceMoved: "价格有变动，之前是 {amount}。",
    pricesFailed: "未能获取价格。请检查连接后重试。",
    quoteAria: "实时价格，自动更新",
    quoting: "正在寻找最优价格…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "你将收到",
    recentlyUsed: "最近使用",
    recipient: "收款人",
    recipientAddress: "钱包地址",
    recipientAddressPlaceholder: "以 0x 开头的钱包地址",
    recipientFollowed: "你关注的人",
    recipientForget: "从列表中移除 {name}",
    recipientHint: "要转给朋友，可搜索对方的 Hey 名称或粘贴钱包地址。",
    recipientHintAddress:
      "要转给朋友，请粘贴其钱包地址。Hey 名称仅在 Lens 上可用。",
    recipientInvalid: "请输入有效地址。",
    recipientIsBurn: "该地址无人持有，转入的资金无法找回。",
    recipientIsContract:
      "{address} 在 {network} 上是一个合约。如果不确定资金能取出，请不要转账。",
    recipientIsToken: "这是代币地址，不是钱包。",
    recipientLensOnly:
      "{address} 只能在 Lens 上收款。{network} 请输入钱包地址。",
    recipientOnConnect: "连接钱包后确定",
    recipientOwnAccount: "你的 Hey 账户 · {name}",
    recipientOwnAccountHint: "用于在 Hey 消费",
    recipientPlaceholder: "Hey 名称或 0x 地址",
    recipientRecent: "最近转账",
    recipientTitle: "谁来收款？",
    recipientUnused:
      "{address} 从未在 {network} 上使用过。请确认地址无误，转出后无法撤回。",
    recipientUse: "在 {network} 上转到此地址",
    refreshPrice: "刷新价格",
    refunded: "资金已退回",
    refundNote: "未能送达，已退回原钱包。",
    repeat: "再来一次",
    requestCopied: "链接已复制。打开它的人会转给你。",
    requestLink: "向我付款的链接",
    resetSettings: "恢复默认",
    review: "核对",
    reviewOnce: "钱包会请你确认。",
    reviewTwice: "钱包可能会询问两次：先授权 {symbol}，再确认交易。",
    route: "路由",
    routeBest: "均衡",
    routeBestHint: "优先到手最多的路由，但不会为几分钱久等。",
    routeCheap: "价格最优",
    routeCheapHint: "让你到手最多的路由排在最前。",
    routeFast: "速度最快",
    routeFastHint: "速度最快的路由排在最前，费用可能略高。",
    routeLimit: "这条路由每次最多可转约 {amount}。",
    routeTitle: "更看重什么？",
    search: "搜索",
    searchEverywhere: "在所有网络中搜索",
    searchNetworkPlaceholder: "搜索网络",
    searchTokenPlaceholder: "按名称或地址搜索",
    selectChain: "选择网络",
    sendToSelf: "你的钱包",
    settings: "设置",
    shareTitle: "分享这次转账",
    showAllNetworks: "全部 {count} 个网络",
    showFewerNetworks: "收起",
    slippage: "允许的价格变动",
    slippageAuto: "自动",
    slippageHigh: "这个数值偏高，你最终收到的可能会少很多。",
    slippageHint: "若途中价格对你不利的变动超过 {percent}，交易将取消。",
    slippageLow: "这个数值太小，交易可能无法完成。",
    staleNote: "一天多没有消息了。可通过交易链接查看状态。",
    stalledHint: "钱包仍在等待确认，请打开钱包查看请求。",
    startBridge: "发送 {amount} {symbol}",
    startSwap: "立即兑换",
    stateFailed: "失败",
    stateRefunded: "已退回",
    stateStale: "暂无消息",
    statusCompleted: "已到账",
    statusFailed: "未能完成",
    statusPending: "正在路上",
    statusPendingHint: "你可以离开此页面，转账会继续进行。",
    stepSign: "请在钱包中确认",
    supportedNetworks: "发往哪里？",
    swapCompleted: "兑换完成",
    swapDirection: "交换方向",
    switchAccount: "切换账户",
    switching: "请先将钱包切换到 {network}。",
    tagCheapest: "最便宜",
    tokenBack: "换一个",
    tokenDoubt: "未验证",
    tokenFlagged:
      "安全检测认为 {symbol} 存在风险。买入后可能无法卖出，造成资金损失。",
    tokenFlaggedTitle: "风险代币",
    tokenUnverified:
      "任何人都能使用 {symbol} 这个名称，且该代币未经验证。请确认地址就是你要找的代币。",
    tokenUnverifiedTitle: "未验证的代币",
    tokenUse: "仍然使用",
    topUp: "附带 {amount} 的 {symbol}",
    topUpHint: "那边没有 {symbol} 付网络费。",
    topUpMissing: "该路由不支持。",
    topUpRow: "一并到账",
    transaction: "交易",
    tryAgain: "再试一次",
    unknownToken: "该地址不在代币列表中。",
    unpin: "取消固定",
    useAmount: "用 {amount} 继续",
    viewTransfer: "查看",
    walletMissing:
      "该地址是智能钱包，尚未在 {network} 上部署。转到那里的资金可能无法取用。",
    walletMissingConsent: "我已了解，仍要转账。",
    writeCoins: "以代币输入金额",
    writeDollars: "以美元输入金额",
    yourPick: "你的选择"
  },
  messages: {
    accept: "接受",
    attach: "添加照片或文件",
    attachmentAfterAccept: "接受后可查看",
    attachmentEmpty: "此文件为空，请选择其他文件。",
    attachmentOpen: "打开附件",
    attachmentPreparing: "准备中…",
    attachmentTapToReceive: "点按下载",
    attachmentTooLarge: "文件最大 25 MB。",
    block: "屏蔽",
    blockedByMe: "你已屏蔽 {name}。在其主页解除屏蔽后即可查看和发送消息。",
    blockedMe: "你无法给 {name} 发消息。",
    cannotSend: "你目前无法在此对话中发送消息。",
    conversations: "对话",
    delivered: "已送达",
    deliveryConnecting: "正在连接 {name} 的收件箱…",
    deliveryWaiting: "{name} 打开 Hey 后即会送达。",
    discard: "移除",
    emptyBody: "与 Lens 上的任何人开始对话。消息随你的账户保存。",
    emptyTitle: "还没有消息",
    failed: "未送达",
    firstMessageHint:
      "这是你们对话的开始。你的第一条消息会以私信请求的形式发送给 {name}。",
    guestPoints: "私信 Lens 上的任何人 · 接受私信请求 · 收件箱跟随你的账户",
    guestTitle: "加入 Hey 查看你的私信",
    ignore: "忽略",
    loadEarlier: "加载更早的消息",
    loadFailed: "无法加载消息",
    loading: "正在加载消息",
    message: "私信",
    newChat: "新私信",
    newChatPlaceholder: "在 Lens 上搜索用户",
    newMessagesBelow: "新消息",
    noConversations: "还没有对话。",
    noPreview: "还没有消息",
    noRequests: "没有消息请求。",
    notSentRetry: "未发送 · 点按重试",
    placeholderTo: "给 {name} 发消息",
    queued: "排队中",
    removeAttachment: "移除附件",
    request: "请求",
    requestBody: "{name} 想给你发私信。接受后即可回复。",
    requests: "请求",
    requestsHint:
      "第一次给你发消息的人会出现在这里。接受即可回复，忽略则移除该请求。",
    requestTitle: "私信请求",
    send: "发送",
    sending: "发送中",
    sent: "已发送",
    signInAgain: "请重新登录以打开你的私信。",
    title: "私信",
    tooLong: "消息最多 4,000 个字符。",
    unread: "未读",
    unreadCount: "{count} 条未读",
    viewProfile: "查看主页"
  },
  navbar: {
    accountMenu: "账号菜单",
    bookmarks: "收藏夹",
    bridge: "跨链",
    closeMenu: "关闭菜单",
    connect: "Connect",
    createPost: "写动态",
    darkMode: "深色模式",
    groups: "社区",
    home: "首页",
    leaderboard: "排行榜",
    lightMode: "浅色模式",
    login: "登录",
    logout: "退出账号",
    menu: "菜单",
    notifications: "通知",
    premium: "Premium",
    profile: "个人资料",
    search: "搜索",
    settings: "设置",
    stock: "股票",
    support: "帮助",
    switchAccount: "切换账号",
    switchAccountConnectWallet: "连接钱包以切换账号",
    switchAccountFailedToLoad: "加载账号失败",
    switchAccountLoading: "正在加载账号",
    switchAccountNoWalletTitle: "未连接钱包",
    wallet: "钱包",
    yourAccount: "你的账号",
    yourProfile: "你的个人资料"
  },
  notifications: {
    andName: "和 {name} ",
    andOthers: "和其他 {count} 人",
    approvedJoinRequest: "通过了你的加入申请",
    collectedYour: "收藏了你的帖子",
    collectedYourMany: "收藏了你的帖子",
    commentedOnComment: "评论了你的评论",
    commentedOnPost: "评论了你的帖子",
    emptyActions: "暂无互动",
    emptyComments: "暂无评论",
    emptyDislikes: "暂无踩",
    emptyInbox: "没有新通知",
    emptyInboxHint: "点赞、回复、新粉丝和打赏都会显示在这里。",
    emptyLikes: "暂无点赞",
    emptyMentions: "暂无提及",
    emptyTips: "暂无打赏",
    failedToLoad: "加载通知失败",
    feed: {
      actions: "互动",
      all: "全部",
      allShort: "全部",
      comments: "评论",
      commentsShort: "评论",
      dislikes: "踩",
      dislikesShort: "踩",
      likes: "赞",
      likesShort: "赞",
      mentions: "提及",
      mentionsShort: "提及",
      tips: "打赏",
      tipsShort: "打赏"
    },
    followed: "关注了你",
    followedMany: "关注了你",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "赞了你的评论",
    likedCommentMany: "赞了你的评论",
    likedYour: "赞了你的帖子",
    likedYourMany: "赞了你的帖子",
    markAllRead: "全部标记为已读",
    markRead: "已读",
    mentionedInComment: "在评论中提到了你",
    mentionedInPost: "在帖子中提到了你",
    openNotification: "打开通知",
    postDeleted: "原帖不存在或已被删除。",
    quotedPost: "引用了你的帖子",
    rejectedJoinRequest: "拒绝了你的加入申请",
    repostedYour: "转发了你的帖子",
    repostedYourMany: "转发了你的帖子",
    selectToPreview: "选择通知以预览",
    tippedYou: "打赏了你",
    tippedYour: "打赏了你的帖子",
    tippedYourWithAmount: "向你的帖子打赏了 {amount} {symbol}",
    tippedYouWithAmount: "向你打赏了 {amount} {symbol}",
    today: "今天",
    tokenReceived: "你入账了 {amount} {symbol}",
    votedInYourPoll: "参与了你的投票",
    votedInYourPollMany: "参与了你的投票",
    yesterday: "昨日",
    you: "你"
  },
  post: {
    actions: {
      comment: "评论",
      commentsCount: "{count} 条评论",
      dislike: "点踩",
      like: "点赞",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "转发",
      repostOrQuote: "转发或引用",
      repostsAndQuotesCount: "{count} 次转发和引用",
      undislike: "取消点踩",
      unlike: "取消点赞",
      views: "Hey 浏览"
    },
    collect: {
      available: "还可领取 {count} 份",
      collected: "已收藏",
      collectNow: "立即收藏",
      collectors: "{count} 人已收藏",
      collectorsTitle: "收藏者",
      count: "{count} 人次收藏",
      ended: "这次收藏已经结束",
      feeRecipients: "分成收款地址",
      loginToCollect: "登录后即可收藏",
      percentCollected: "已认领 {percent}%",
      platformFeeAmount: "约 {fee} {currency}（2.5%）",
      revenue: "收入：",
      saleEndedOn: "结束时间：",
      saleEnds: "距离结束：",
      soldOut: "已被抢空",
      success: "收藏成功",
      title: "收藏",
      token: "代币：",
      unavailable: "暂不可收藏"
    },
    contentWarning: {
      hidden: "这篇帖子被标记为{label}",
      hide: "隐藏",
      nsfw: "NSFW",
      sensitive: "敏感",
      show: "显示",
      spoiler: "剧透"
    },
    edited: " · 已编辑",
    editedLabel: "已编辑",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "在 Hey 打开",
      unavailable: "无法嵌入此帖子。"
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "发布于 {name}",
      reposted: "转发了"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "发帖动作登记失败且无法自动删除该内容，请之后在主页里手动处理。",
      configureFailed: "配置发帖付费动作失败",
      configureModuleFailed:
        "网络费用模块登记失败，该内容已被移除，请稍后再试。",
      executeDeleteFailed:
        "手续费未成功支付，帖子未能自动下架。你可以在资料页删除它，或为 Lens 钱包充值后再试一次。",
      feeNotPaid:
        "草稿未正式发布：未完成 GHO 网络费校验。请先向 Lens 账户充值足够的 GHO 后再试一次。",
      feeStillPending:
        "网络费用仍在等待中。您的帖子已保存；请充值 GHO 后重试。",
      feeUnpayable:
        "此网络费用已无法支付：该主题的根帖子已在链上删除，无需支付。",
      gasBalanceRequired:
        "此操作需要连接钱包中的 GHO 支付网络手续费（gas）。赞助不可用，且 Lens 账户无法直接支付 gas。",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading: "正在从您的 Lens 账户支付网络费用。请保持此标签页打开。",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "该内容的网络费用已支付。",
      resumeFailed: "无法完成待处理的网络费用。请重试。",
      resumeInProgress: "正在恢复待处理的网络费用…",
      resumeSuccess: "待处理的网络费用已完成。",
      retryFeeStep: "重试费用步骤",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout: "因网络费用未在规定时间内完成，该内容已被移除。",
      socialPaymentFailed: "社交打赏失败",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "查看待处理费用"
    },
    hiddenByAuthor: "作者已隐藏{type}",
    hiddenComments: {
      hide: "隐藏已隐藏的评论",
      show: "显示隐藏的评论",
      toggleAria: "切换隐藏评论"
    },
    linkPreview: {
      sharedLink: "分享的链接"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "加入书签",
      bookmarkSuccess: "已添加到书签",
      copyCommentText: "复制评论内容",
      copyEmbedCode: "复制嵌入代码",
      copyLink: "复制链接",
      copyLinkAria: "复制帖子链接",
      copyPostText: "复制正文",
      delete: "删除",
      edit: "编辑",
      embedCodeCopied: "嵌入代码已复制到剪贴板！",
      hideComment: "隐藏评论",
      hideCommentSuccess: "评论已隐藏",
      linkCopied: "链接已复制到剪贴板！",
      more: "更多",
      notInterested: "不感兴趣",
      notInterestedSuccess: "已标记为不感兴趣",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "移除书签",
      report: "举报帖子",
      share: "分享",
      shareAria: "分享帖子",
      shareViaEmail: "通过邮件分享",
      shareViaTelegram: "在 Telegram 分享",
      shareViaWhatsapp: "在 WhatsApp 分享",
      shareViaX: "在 X 分享",
      showTranslation: "显示翻译",
      textCopied: "内容已复制到剪贴板！",
      translate: "翻译",
      translateFailed: "无法翻译此帖子",
      translateSuccess: "翻译已就绪",
      translateUnchanged: "此帖子已是您的语言",
      unbookmarkSuccess: "已移除书签",
      undoNotInterested: "撤销不感兴趣",
      undoNotInterestedSuccess: "已撤销不感兴趣标记",
      unhideComment: "取消隐藏评论",
      unhideCommentSuccess: "评论已取消隐藏",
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
    openPost: "打开帖子",
    page: {
      cannotCommentMessage: "你没有在这条帖子下发表评论的权限。",
      cannotCommentTitle: "无法评论此帖子",
      documentTitle: "{username} 的{type} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "滚动到顶部",
      title: "帖子"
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
      comment: "评论",
      post: "帖子",
      quote: "引用",
      repost: "转发"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} 发布成功！",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Lens 索引目前大约落后 {minutes} 分钟。你的帖子已上链，索引追上后就会显示。",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "发送中…",
      postNotIndexedYet: "帖子尚未编入索引",
      processingFailed: "{type}处理失败",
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
      tipped: "已打赏 {amount} {symbol}",
      view: "查看"
    },
    quote: {
      comment: "引用评论",
      post: "引用帖子",
      removeAria: "移除引用"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "还没有引用，来写第一条吧",
      failedToLoad: "加载引用失败",
      title: "引用"
    },
    relevantPeople: {
      failedToLoad: "加载相关人士失败",
      showMore: "显示更多",
      title: "你可能感兴趣的用户"
    },
    repost: {
      again: "再次转发",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "转发",
      processingFailed: "转发处理失败",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing: "转发仍在处理中，请稍后在当前页面下拉刷新查看最新状态。",
      success: "帖子已转发！",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "撤销转发",
      undoSuccess: "已撤销转发"
    },
    showLess: "收起",
    showMore: "查看更多",
    stats: {
      bookmark: "书签",
      bookmarksTitle: "书签",
      collect: "收藏",
      collectorsTitle: "收藏者",
      collectsTitle: "收藏",
      comment: "评论",
      commentsTitle: "评论",
      dislike: "点踩",
      dislikesTitle: "点踩",
      earnings: "收益",
      like: "点赞",
      likesTitle: "点赞",
      quote: "引用",
      quotesTitle: "引用",
      repost: "转发",
      repostsTitle: "转发",
      tip: "打赏",
      tippersTitle: "打赏记录",
      tipsTitle: "打赏",
      view: "浏览",
      viewsTitle: "浏览"
    },
    thread: {
      openRootAria: "在讨论顶部打开原始帖子",
      rootPost: "根帖"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "此内容为您的语言",
      button: "翻译",
      buttonAria: "将帖子翻译为你的语言",
      failed: "翻译失败",
      failedOffline: "网络已断开，无法翻译",
      failedRateLimited: "翻译服务繁忙，稍后自动重试",
      failedTimeout: "翻译请求超时",
      loading: "翻译中…",
      retry: "重新翻译",
      showOriginal: "查看原文",
      showOriginalAria: "显示帖子原文",
      showTranslated: "查看译文",
      showTranslatedAria: "显示帖子译文",
      toggleOriginal: "原文",
      toggleTranslation: "译文",
      translatedFrom: "由{language}翻译",
      translationReady: "翻译已就绪",
      unknownSourceLanguage: "其他语言"
    },
    viewInfo: {
      body: "这条帖子被看到的次数。",
      dismiss: "知道了",
      learnMore: "了解工作原理",
      ownStats: "查看你自己的浏览数据",
      title: "Hey 浏览量"
    },
    viewStats: {
      earningsHint: "这条帖子为你带来的社交支付收入",
      engagements: "互动",
      engagementsHint:
        "这条帖子上的所有 Hey 操作：点赞、点踩、回复、转发、引用、书签、打赏和收藏。",
      openAnalytics: "打开你的数据分析",
      rate: "互动率",
      rateHint: "互动数除以浏览量。",
      title: "帖子数据",
      views: "Hey 浏览量",
      viewsHint: "这条帖子被看到的次数。"
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "您的名字将这样显示",
    checkout: {
      amountDue: "本次应付金额",
      annualPrice: "年度方案价格",
      cancel: "取消",
      confirmPay: "确认并支付",
      lensAccountBalance: "Lens 账户余额：{balance} {symbol}",
      newExpiryDate: "新的到期日",
      quoteFailed: "暂时无法读取结算价格，请稍后再试。",
      renewExtensionNote:
        "续订会在现有到期日上顺延一整年；本次续完后，截止日期为 {date}。",
      titleRenew: "续订 {tier}",
      titleSubscribe: "订阅 {tier}",
      titleUpgrade: "升级到 {tier}",
      upgradeCreditNote: "将把当前方案的剩余折算为本次结账抵扣。"
    },
    compare: {
      allPosts: "在全部帖子中更醒目",
      badge: "名字旁的徽章",
      dailyHp: "每项任务的 HP",
      discussions: "在讨论中排序更靠前",
      feature: "功能",
      included: "包含",
      notIncluded: "不包含",
      referral: "邀请好友赚取 Hey Point",
      rewards: "用户奖励与排行榜",
      title: "比较方案",
      whoToFollow: "在推荐关注中优先",
      whoToFollowTop: "排在最前",
      youMightLike: "在你可能喜欢中优先"
    },
    connectOwner: "请连接绑定此 Lens 账户的钱包持有者地址",
    footerNote:
      "订阅从你的 Lens 账户钱包以原生 {symbol} 扣款；各方案期限为一年；在仍有剩余时长时重新购买，会从当前到期日继续顺延而不会丢失已付天数。",
    gift: {
      balance: "余额 {amount} {symbol}",
      cannotGiftSelf: "你不能给自己赠送 Premium",
      description: "把一年的徽章、曝光和奖励送给另一位 Hey 成员。",
      loadingRecipient: "正在查询对方订阅状态…",
      notEnough: "{symbol} 不足 · 充值",
      recipient: "接收人",
      recipientPlaceholder: "按 @用户名 查找",
      recipientRequired: "请选择接收人后才能赠送 Premium",
      submit: "发送礼物",
      success: "Premium 礼物已送出。徽章会立刻出现在对方的主页上。",
      tier: "方案",
      tierRenew: "续订",
      tierSubscribe: "新订阅",
      tierUpgrade: "升级",
      title: "赠送 Premium"
    },
    guestCta: "注册并获取 {tier}",
    hero: {
      subtitle:
        "用彩色徽章脱颖而出，让帖子被更多人看到，并加入 Hey Points 和用户奖励。",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "在全部帖子中更醒目",
      badge: "{tier} 徽章",
      doubleHp: "每项任务 2 HP，每天最多 10 HP",
      followPriority: "在推荐中优先",
      includesBasic: "包含 Basic 全部权益",
      includesPro: "包含 Pro 全部权益",
      rewards: "用户奖励与排行榜"
    },
    insufficientBalance: "Lens 账户 GHO 余额不足",
    insufficientLensAccountBalance: "Lens 账户 GHO 不足，请先充值后继续。",
    lensAccountBalanceDetails:
      "Lens 账户余额：{balance} {symbol}。本次至少需要：{required} {symbol}。",
    lowerTierUnavailable: "不可用",
    lowerTierUnavailableHint: "订阅有效期内无法降级至较低方案。",
    mostPopular: "最受欢迎",
    noActiveSubscription:
      "你已没有可用的 Premium，无法再走升级结账；请先挑选并重新订阅一个方案。",
    notLoggedIn: {
      message: "登录后即可查看方案、管理订阅并赠送 Premium。",
      pageTitle: "Premium",
      title: "登录以访问 Premium"
    },
    pageTitle: "Premium",
    perYear: "每年",
    plans: {
      title: "显眼一整年"
    },
    renew: "续订",
    renewSuccess: "已成功续订 Premium",
    status: {
      activeUntil: "有效期至 {date}",
      loading: "正在读取订阅状态…",
      none: "当前没有可用的 Premium 订阅",
      title: "你的订阅"
    },
    subscribe: "订阅",
    subscribeSuccess: "Premium 已开通",
    tierDescription: "名字旁边的 {tier} 徽标：主页、帖子和被提及处都能看到",
    tierDescriptionAllPostsVisibility: "你的帖子在「全部帖子」里更容易被看到",
    tierDescriptionDiscussionsExtraVisibility: "你的发言在「讨论」里更靠前",
    tierDescriptionDoubleHp: "每项任务 2 HP，每天最多 10 HP",
    tierDescriptionEnterprise: "面向企业与个人用户的最高方案",
    tierDescriptionIncludesBasicBenefits: "Basic 的全部，再加上 Pro 徽标",
    tierDescriptionIncludesProBenefits: "Pro 的全部，再加上 Ultra 徽标",
    tierDescriptionReferralLink: "邀请朋友，赚取 Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "成为「你可能感兴趣」里最先被看到的账号",
    tierDescriptionUserRewardsEligibility: "加入用户奖励，进入排行榜",
    tierDescriptionWhoToFollowPriority: "在「值得关注的人」里更早出现",
    tierDescriptionWhoToFollowTopPriority: "在「值得关注的人」里排在最前",
    tiers: {
      basic: "基础版",
      enterprise: "Ultra",
      pro: "专业版"
    },
    topUpLensAccount: "为 Lens 账户充值",
    upgrade: "升级到 {tier}",
    upgradeButton: "升级",
    upgradeDueToday: "今日应付",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "已成功升级 Premium"
  },
  search: {
    accounts: "账号",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "清除全部",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "试试输入昵称、@用户名或关键字",
    failedLoadAccounts: "加载账号结果失败",
    failedLoadGroups: "加载群组结果失败",
    failedLoadPosts: "加载帖子结果失败",
    fieldPlaceholder: "搜索用户、帖子、社区",
    groups: "社区",
    guestPosts: {
      message: "使用 Lens 账户登录以在 Hey 上搜索帖子。",
      title: "登录后搜索帖子"
    },
    lookElsewhere: "也许在别的标签页里。",
    noAccounts: "没有与“{query}”相关的账号",
    noGroups: "没有与“{query}”相关的社区",
    noPosts: "没有与“{query}”相关的帖子",
    posts: "帖子",
    recentTitle: "最近搜索",
    removeRecent: "从最近搜索中移除 {name}",
    searchingUsers: "正在搜索用户…",
    shortcutCommunity: "社区",
    shortcutStock: "股票",
    shortcuts: "快捷入口",
    shortcutTopic: "话题",
    slowPostsSearch: "搜索常见词的帖子可能需要一点时间…",
    stockDocumentDescription:
      "在 Hey 阅读关于 {symbol}（{name}）的帖子。这是 Base 上的代币化股票。在 Hey 交易并关注帖子。",
    stockDocumentTitle: "{symbol} 股票 tokenized posts on Hey.",
    topicDocumentDescription:
      "在 Hey 上阅读关于 #{tag} 的最新帖子和讨论，并参与其中。",
    topicDocumentTitle: "Hey 上的 #{tag} 帖子与讨论",
    validation: {
      queryMax: "搜索关键词不能超过 100 个字符",
      queryMin: "请输入你想搜索的内容",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "数据分析",
    appearance: "Appearance",
    appearanceAutomatic: "自动",
    appearanceDark: "深色",
    appearanceLight: "浅色",
    blocked: {
      empty: "目前还没有屏蔽任何人。",
      failedToLoad: "加载黑名单失败",
      pageTitle: "已屏蔽账号",
      title: "已屏蔽账号",
      unblock: "取消屏蔽"
    },
    blockedAccounts: "屏蔽列表",
    common: {
      cancel: "取消",
      copied: "已复制到剪贴板",
      link: "链接",
      manage: "管理",
      remove: "移除",
      revoke: "撤销",
      save: "保存",
      unlink: "取消关联",
      unmanage: "取消协助管理",
      update: "更新"
    },
    developer: "开发者",
    developerPage: {
      accessToken: "你的临时访问令牌",
      builderToken: "临时 Builder Token",
      clickToCopy: "复制",
      generateBuilderToken: "生成 Builder Token",
      pageTitle: "开发者选项",
      refreshToken: "你的临时 Refresh Token",
      securityWarning:
        "请妥善保管这些令牌。任何获取它们的人都可以代你操作账户。",
      title: "你的临时开发者令牌"
    },
    language: "语言",
    manager: "共同管理者",
    managerPage: {
      accountNowManaged: "账号已在账号切换器中显示",
      accountNowUnmanaged: "账号已从账号切换器中隐藏",
      activeSignlessKeyRotationDue:
        "您的静默发帖会话密钥已超过 30 天。请在此移除，然后按应用提示重新启用静默发帖。",
      addingManager: "正在添加管理员…",
      addManager: "添加管理员",
      addManagerModal: "添加账号共同管理者",
      addressPlaceholder: "{address} 或 wagmi",
      canSpendFunds: "允许替你支出 Lens 托管资金",
      docsLink: "账号共同管理者如何运作",
      emptyManaged: "你当前没有受托管理其他账号",
      emptyManagers: "暂未添加任何人作为共同管理员",
      emptyUnmanaged: "你还没有隐藏任何账号。",
      failedLoadManaged: "加载受托账号失败",
      failedLoadManagers: "加载管理员列表失败",
      failedLoadUnmanaged: "加载已隐藏的账号失败",
      hideAccount: "隐藏",
      lensManagerBadge: "Lens 管理员",
      managedIntro: "由同一所有者管理的 Lens 账号。",
      managerAccessRotationDue:
        "此管理员已有 7 天未被使用。如不再需要，请将其移除。",
      managerAdded: "管理员添加成功",
      managerRemoved: "管理员移除成功",
      managersIntro: "管理员用于代表你发帖、评论等操作。请勿授予消费权限。",
      managersRemoved: "已移除 {count} 个管理员",
      pageTitle: "共同管理者设置",
      removeSelected: "移除所选（{count}）",
      selectAllManagers: "全选",
      showAccount: "显示",
      staleSignlessKeyRotationDue:
        "此静默发帖会话密钥已超过 30 天，可能已不再使用。请移除以降低风险。",
      tabManaged: "账号",
      tabManagers: "我的管理员",
      tabUnmanaged: "已隐藏",
      title: "共同管理者",
      unmanagedIntro:
        "这些账号只允许你了解情况，不能直接代替对方支付或发表内容。",
      wrongWalletDescription:
        "要管理这个账号你需要切换到持有者绑定的那只钱包地址。请先切换到自己的正确持有者钱包再试一次。",
      wrongWalletTitle: "请切换到正确钱包地址"
    },
    monetize: "超级关注",
    monetizePage: {
      amount: "金额",
      enterValidAmount: "请输入有效的数值金额",
      pageTitle: "变现设置",
      payableIn: "以 {symbol} 结算支付",
      superFollow: "超级关注",
      superFollowDescription: "为新关注者设置一次性 {symbol} 关注费用。",
      superFollowRemoved: "已移除超级关注",
      superFollowUpdated: "已更新超级关注"
    },
    mutedWords: {
      add: "添加",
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
      loanAlertsDescription: "当你的 USDC 借款安全余量变小时通知你。",
      loanAlertsFailed: "无法保存此设置。请重试。",
      loanAlertsTitle: "借款提醒",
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
    personalize: "个人资料",
    personalizePage: {
      accountAddress: "账号合约地址",
      accountUpdated: "资料已保存",
      apply: "应用",
      avatar: "头像",
      bio: "简介",
      bioPlaceholder: "用一两句话说清楚你是谁吧！",
      cancel: "取消",
      changeAvatar: "更换头像",
      changeCover: "更换封面",
      cover: "封面图",
      coverOptimalSize: "推荐使用以下比例裁切以获得最佳观感：",
      cropAvatar: "裁切头像",
      cropCover: "裁切封面大图",
      cropHint: "拖动以调整位置",
      dropToUpload: "松开即可上传",
      imageHint:
        "PNG、JPG、GIF 或 WEBP · 最大 20 MB · 可将图片拖到头像或封面上",
      imageTooLarge: "图片不能超过 20 MB",
      imageUnsupported: "请选择 PNG、JPG、GIF 或 WEBP 图片",
      imageUploadFailed: "图片上传失败，请重试。",
      imageUploading: "正在上传图片…",
      location: "地区",
      locationPlaceholder: "比如：上海",
      name: "显示名称",
      namePlaceholder: "Gavin",
      pageTitle: "个人资料设置",
      removeCover: "移除封面",
      title: "个人资料",
      unsavedChanges: "有未保存的更改",
      upload: "上传",
      validation: {
        bioMax: "简介不能超过 260 个字符",
        invalidWebsite: "网站地址不正确",
        locationMax: "地区名称不能超过 100 个字符",
        nameMax: "显示名称不能超过 100 个字符",
        nameSymbols: "显示名称不能使用受限的特殊符号组合",
        xMax: "X 用户名不能超过 100 个字符"
      },
      website: "个人网站",
      websitePlaceholder: "https://example.com",
      x: "X（Twitter）",
      xPlaceholder: "gavin",
      zoom: "缩放"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "会话",
    sessionsPage: {
      currentDevice: "此设备",
      empty: "没有检测到在其他设备继续保持登录的记录。",
      expiresAt: "过期时间 ·",
      failedToLoad: "加载会话失败",
      lastAccessed: "最近访问 ·",
      origin: "来源 ·",
      pageTitle: "会话管理",
      registered: "登记时间 ·",
      revokeConfirmDescription: "此设备将被退出登录，需要重新登录。",
      revokeConfirmTitle: "撤销会话？",
      revokeCurrentConfirmDescription:
        "这是你当前正在使用的会话，撤销后将立即退出登录。",
      revoked: "会话已作废",
      title: "已登录会话"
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
    title: "设置",
    username: "用户名",
    usernamePage: {
      link: "关联",
      linkConfirm: "确定要把这个用户名关联到你目前的 Hey 主页吗？",
      linkDescription:
        "用户名关联后会对他人公开可见，之后在设置里也可以随时改掉。",
      linkedTo: "当前已绑定：",
      linkHeading: "绑定用户名",
      linkSuccess: "关联成功",
      noUsernames: "当前没有可以用于关联的余量用户名。",
      pageTitle: "用户名设置",
      title: "用户名",
      unlinkDefaultHeading: "取消绑定默认用户名",
      unlinkDescription:
        "解除默认用户名后，它不会再显示在你的主页默认位置上，别人也不容易再用这个名字找到你。确定要继续吗？",
      unlinkSuccess: "已取消用户名关联。"
    }
  },
  shared: {
    accountPreview: {
      notFound: "找不到对应的账号。"
    },
    alert: {
      block: {
        description: "确定要屏蔽 {username} 吗？",
        success: "已屏蔽对方",
        title: "屏蔽账号"
      },
      deletePost: {
        confirm: "删除帖子",
        description:
          "该操作不可逆，本条内容会从你的主页、粉丝的动态流以及 Hey 搜索结果中一并下架。确定要继续吗？",
        failed: "删除失败，稍后再试一下。",
        success: "帖子已永久删除",
        title: "要删除这篇帖子吗？"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description:
          "确定要静音 {username} 吗？静音后对方的新动态不会出现在首页。",
        success: "已静音该账号",
        title: "静音账号",
        unmuteDescription: "确定为 {username} 取消静音吗？",
        unmuteSuccess: "已取消静音。"
      },
      unblock: {
        success: "已取消屏蔽"
      },
      unfollow: {
        description: "对方的帖子将不再出现在你的“正在关注”动态中。",
        title: "取消关注 @{username}？"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "其他金额…",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "填写艺人或创作者名字",
      addCover: "补充专辑封面插图",
      addTitle: "为这段音频起一个标题吧",
      pause: "暂停音频",
      play: "播放音频",
      validation: {
        invalidArtist: "艺人名称填写不合规（不能留空或过短）。",
        invalidCover: "提供的封面分辨率或格式不可用。",
        invalidTitle: "音频标题不可用，请写一个有效标题。"
      }
    },
    avatarAlt: "用户头像预览",
    chooseFile: "从设备选择文件",
    error: {
      copied: "已复制",
      copyDetails: "复制错误详情",
      description:
        "服务器开小差了--你可以尝试刷新浏览器页面恢复正常使用。假如持续出现，可把截图发给支持团队帮助我们排查问题。",
      pageTitle: "500",
      refresh: "重新加载网页",
      reportHint: "请将此错误反馈给 Hey 团队。",
      supportEmail: "support@hey.xyz",
      title: "好像遇到异常，请别着急"
    },
    feed: {
      scrollRestoreFailed: "很遗憾没能回到你刚才浏览的位置。"
    },
    followers: {
      failedToLoad: "加载粉丝列表失败",
      failedToLoadFollowing: "加载「正在关注」失败",
      failedToLoadMutual: "读取共同关注的用户出错"
    },
    modal: {
      actions: {
        empty: "暂无批量动作记录",
        failedToLoad: "加载动作统计失败。"
      },
      deposit: "向 Lens 账户充值",
      dislikes: {
        empty: "暂无点踩。",
        failedToLoad: "无法加载点踩"
      },
      likes: {
        empty: "这里还没有人喜欢过这篇帖子。",
        failedToLoad: "加载点赞明细失败。"
      },
      pinPost: "Pin to profile",
      reportAccount: "举报账号",
      reportPost: "举报帖子",
      reposts: {
        empty: "暂时没有人为这条内容转发。",
        failedToLoad: "加载转发记录失败。"
      },
      superFollow: "启用超级关注"
    },
    notFound: {
      accountMessage: "没有使用 @{handle} 的账户。请检查用户名后重试。",
      accountSearch: "查找账户",
      accountTitle: "我们找不到这个账户",
      goHome: "返回首页",
      message: "找不到这个页面。检查一下链接是否正确，或者返回首页继续浏览。",
      pageTitle: "404",
      redirecting: "{seconds} 秒后返回首页",
      title: "哎呀，好像迷路了"
    },
    notLoggedIn: {
      message: "请先登录后继续",
      pageTitle: "未登录",
      title: "你尚未登录"
    },
    post: {
      attachmentsPrepareFailed: "准备附件时出现问题",
      attachmentsUploadPartialFailed: "有部分附件没能上传完成",
      audioSizeLimit: "音频不能超过 {maxMb} MB",
      editedSuccess: "帖子已经保存更新",
      editingFailed: "保存编辑失败",
      fileFormatNotAllowed: "暂不支持的文件类型。",
      imageSizeLimit: "图片不能超过 {maxMb} MB",
      stillProcessing: "帖子还在链上打包，请几秒后下拉刷新试一下。",
      uploadFailed: "上传失败，稍后再试试",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "视频不能超过 {maxMb} MB"
    },
    report: {
      description: "说明",
      descriptionPlaceholder: "提供更多细节可以帮助我们更快了解情况。",
      failed: "举报提交失败",
      reason: {
        account: {
          impersonation: "冒充他人",
          other: "其他",
          repetitiveSpam: "重复垃圾信息"
        },
        post: {
          animalAbuse: "虐待动物",
          directThreat: "直接威胁",
          fakeEngagement: "虚假互动",
          harassment: "骚扰",
          hateSpeech: "仇恨言论",
          impersonation: "冒充他人",
          manipulationAlgo: "操纵算法",
          misleading: "误导性内容",
          misuseHashtags: "滥用话题标签",
          nudity: "裸露内容",
          offensive: "冒犯性内容",
          repetitive: "重复内容",
          scam: "诈骗",
          selfHarm: "自残",
          somethingElse: "其他",
          unauthorizedSale: "未经授权的销售",
          unrelated: "无关内容",
          violence: "暴力"
        }
      },
      selectType: "选择类型",
      submit: "提交举报",
      successAccount: "已收到对该账号的举报",
      successPost: "已收到对该帖子的举报",
      type: "类型",
      validation: {
        commentMax: "备注请不要超过 260 个汉字或字符。"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "没找到匹配的用户",
      searching: "Searching…"
    },
    signupTitle: "注册",
    tip: {
      balance: "账户余额：",
      enterValidAmount: "打赏金额不正确，请换一个数字试试。",
      loginToTip: "登录后即可给对方打赏表示支持。",
      submit: "打赏",
      submitAmount: "确认打赏 {amount}",
      submitLabeled: "打赏 {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "金额",
      bridgeBaseToLensGho: "跨链到 Lens 网络",
      continueAction: "继续",
      deposit: "转入 {amount} {symbol}",
      depositSuccessful: "充值成功啦",
      enterValidAmount: "请输入合法的金额数目",
      insufficientWalletBalance: "Lens 上连接的外部钱包代币余额不足。",
      sufficientLensBalance:
        "你的 Lens 账户已有足够的 {symbol}（{balance}），可以继续。",
      topUpAccount: "给 Lens 托管账户充值",
      transferFailed: "转账未成功--请稍后重连钱包再发起一次。"
    },
    ui: {
      search: "搜索关键字"
    },
    video: {
      live: "直播",
      pause: "暂停视频",
      play: "播放视频",
      streamOffline: "直播信号暂时中断",
      streamPrivate: "此直播设为私密场次"
    },
    wallet: {
      connectOrSwitch: "请连接或切换到与当前 Lens 持有者一致的钱包地址。"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "本次领取将获得 +7 HP 奖励",
        cardAria: "打开每日 HP 卡片",
        claimableBonusHint: "本次领取将获得 +7 HP 奖励",
        claimableHint: "距离 +7 HP 奖励还有 {remaining} 次领取",
        claimableHintOne: "获得 +7 HP 奖励前的最后一次领取",
        claimableTitle: "+{hp} HP 正在等你",
        claimButton: "领取 +{hp} HP",
        claimedTitle: "已获得 +{hp} HP！",
        claimReady: "现在可以领取",
        completedSubtitle: "新卡片将于明天开始",
        completedTitle: "+{hp} HP！卡片已完成",
        composeButton: "创建帖子",
        excludedSubtitle: "此账户已被排除在 HP 奖励之外。",
        excludedTitle: "每日 HP 不可用",
        nextClaimIn: "下次领取还有 {hours} 小时 {minutes} 分钟",
        nextClaimInClock: "下次领取还有 {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "下次领取还有 {minutes}:{seconds}",
        nextHint: "距离 +7 HP 奖励还有 {remaining} 次领取",
        notEligibleSubtitle:
          "发帖、评论、转发、引用和股票交易：每项 +{hp} HP，每天最多 {max} HP",
        notEligibleTitle: "今天完成一个任务",
        progress: "{progress}/7",
        stampBonus: "第 7 次领取奖励",
        stampEmpty: "第 {step} 次领取为空",
        stampFilled: "第 {step} 次领取已完成",
        stampNext: "下一次领取：第 {step} 次",
        summary: "{progress}/7 次领取，本卡已获得 +{hp} HP",
        todayTitle: "今天的 HP 已领取",
        tomorrowBonus: "明天 +{hp} HP 奖励",
        tomorrowReward: "明天 +{hp} HP",
        topUpHint: "新任务已完成。把它们加入今天的领取",
        topUpSubtitle: "已加入今天的领取",
        unavailableSubtitle: "我们会自动重试。请稍后再试。",
        unavailableTitle: "每日 HP 目前不可用"
      },
      claimedTitle: "已领取每日 +{hp} HP",
      claiming: "领取中...",
      cta: "领取 +{hp} HP",
      description: "今天的任务为你赚得 +{hp} HP。请在 00:00 UTC 前领取。",
      error: "无法领取 HP",
      excludedDescription:
        "该账户已被排除在 HP 奖励之外，因此无法领取每日 HP。",
      ineligibleDescription:
        "每个任务 +{hp} HP：发帖、评论、转发、引用和股票交易。每天最多 {max} HP。",
      maxedTitle: "任务全部完成：今天 +{hp} HP",
      moreTasksHint: "完成剩余任务，再得 +{hp} HP",
      resetAt: "{time} 重置",
      success: "+{hp} HP 已添加到你的账户",
      tasks: {
        aria: "今天的 HP 任务",
        claimed: "已领取",
        comment: "评论",
        heading: "今天的任务",
        post: "发帖",
        quote: "引用",
        ready: "可领取",
        repost: "转发",
        reward: "+{hp} HP",
        stockTrade: "交易股票",
        todo: "未完成"
      },
      title: "每日 Hey Points",
      todayTotal: "今天 {hp}/{max} HP",
      topUpDescription: "新任务又赚得 +{hp} HP。把它加入今天的领取。",
      ultraNudge: "升级 Ultra：每个任务 2 HP，每天最多 10 HP",
      unavailableDescription: "暂时无法查询你的每日 HP，将自动重试。"
    },
    julyLeaderboard: {
      cta: "查看排行榜",
      description:
        "获得最多作者分成的活跃 Basic、Pro 和 Ultra 创作者前二十名将获得每月 GHO 奖励。查看排行榜。",
      prize: "每月 GHO 奖励",
      title: "创作者奖励"
    },
    platformStats: {
      posts: "被浏览的帖子",
      title: "Hey 全部时间",
      views: "浏览量"
    },
    popularCommunities: {
      memberPlural: "{count} 位成员",
      memberSingular: "{count} 位成员",
      showMore: "查看全部",
      title: "热门社区"
    },
    postAuthor: {
      title: "作者"
    },
    premium: {
      description: "用徽章被人注意到，让帖子被更多人看到。",
      featureBadge: "个人资料、帖子和被 @ 提及处的彩色认证徽章",
      featureSupport: "支持 Hey，在每次互动中脱颖而出",
      learnMore: "查看方案",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "升级到 Ultra",
        description: "最靠前的位置、每天 2 倍 HP，以及 Ultra 徽标。",
        featureBadge: "个人资料、帖子和被 @ 提及处的彩色 Ultra 徽章",
        featureEnterprise: "适合团队与企业",
        title: "升级到 Ultra"
      },
      upgradeLabel: "升级",
      upgradePro: {
        cta: "升级到 Pro",
        description: "在「值得关注的人」里更早出现。",
        featureBadge: "个人资料、帖子和被 @ 提及处的彩色 Pro 徽章",
        title: "升级到 Pro"
      }
    },
    searchPlaceholder: "搜索…",
    socialPayment: {
      description:
        "通过 Hey 社交支付，您帖子上的评论、转发和引用将收取 GHO 费用；每笔费用的一部分将记入您的账户。",
      eyebrow: "收益分成",
      featureComments: "评论、转发和引用的收入分成",
      featureOnChain: "费用根据 Hey 社交支付规则在链上强制执行",
      featureReposts: "从转发和引用中获得分成",
      learnMore: "社交支付",
      title: "从您的内容中获利"
    },
    stockMovers: {
      seeAll: "全部股票",
      title: "今日涨跌幅最大"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "暂时没有合适的推荐，可以稍后再来看看。",
      loadRecommendationsFailed: "推荐列表加载失败",
      loadSuggestionsFailed: "关注建议加载失败",
      showMore: "查看全部",
      suggestedForYou: "猜你想关注",
      title: "值得关注的人"
    }
  },
  stock: {
    actions: {
      announced: "已公告",
      applied: "已执行",
      dividend: "现金股息",
      effectiveDate: "{date} 生效",
      exDate: "除息日 {date}",
      holderGainDividend:
        "最近一次股息已自动再投资，为你的持仓增加了 {amount} 股。",
      holderGainSplit: "拆股为你的持仓增加了 {amount} 股。",
      note: "股息在扣除预扣税和费用后自动再投资。你的代币余额不变，每个代币对应的股数会增加。",
      other: "公司行动",
      paymentDate: "{date} 派发",
      perShare: "每股 {value}",
      reverseSplit: "{from} 并 {to} 合股",
      shareGrowth: "每个代币 {value} 股",
      showAll: "显示全部",
      showLess: "收起",
      split: "{from} 拆 {to} 拆股",
      title: "股息与拆股",
      txAria: "在 BaseScan 查看交易（在新标签页打开）"
    },
    browse: {
      amount: "{amount} 股",
      assetClassStocks: "股票",
      avgCost: "平均成本 {value}",
      avgCostShort: "均价",
      balancesLoading: "正在读取你在 Base 上的余额…",
      breakdownByAssetClass: "按资产类别",
      breakdownByStock: "按股票",
      chartNoData: "暂无图表数据",
      contract: "合约",
      costBasis: "成本 {value}",
      csvExported: "已下载 CSV",
      dayChange: "24小时",
      etfCategoryAll: "全部 ETF",
      etfCategoryAria: "ETF 分类",
      etfCategoryCommodities: "大宗商品",
      etfCategoryCrypto: "加密资产",
      etfCategoryEquities: "股票",
      etfCategoryTreasuries: "国债",
      etfEmpty: "暂无符合筛选条件的代币化 ETF。",
      exportCsv: "导出 CSV",
      hideAmounts: "隐藏金额",
      howItWorks: "这是怎么运作的？",
      introAddFunds: "在 Base 上添加 USDC",
      introCompliance: "不向美国人士提供。",
      introPointPrice: "每个代币跟踪一只真实股票的价格，包括拆股和分红。",
      introPointTrade: "用 USDC 几秒内完成买卖，直接在 Hey 中操作。",
      introPointWallet: "代币存放在你自己的钱包里，Hey 不托管。",
      ledgerTitle: "持仓明细与 CSV",
      marketClosed: "美股已休市",
      marketOpen: "美股交易中",
      othersList: "其他 · {count} 只股票",
      pnlDownload: "下载",
      pnlNet: "总盈亏",
      pnlPartial:
        "部分股票的买入价格未知（转入或在记录之外买入），因此未计入。",
      pnlRealized: "已卖出部分",
      pnlShare: "分享盈亏卡片",
      pnlShareDialogTitle: "盈亏卡片",
      pnlShowAmounts: "显示金额",
      pnlSyncing: "正在读取你的交易记录…",
      pnlUntracked: "{count} 个持仓成本未知",
      portfolio7d: "7天",
      positionTitle: "你的持仓",
      rowPnlLabel: "合计",
      sectorAi: "AI 与芯片",
      sectorCrypto: "加密概念",
      sectorEnergy: "能源",
      sectorFinance: "金融",
      sectorHealthcare: "医疗健康",
      sectorTech: "科技",
      sortAria: "排序",
      sortAToZ: "A 到 Z",
      sortChange: "24小时涨跌",
      sortHighFirst: "从高到低",
      sortLowFirst: "从低到高",
      sortName: "A–Z",
      sortPnl: "盈亏",
      sortPopular: "热门",
      sortPrice: "价格",
      sortValue: "价值",
      sortZToA: "Z 到 A",
      tabAll: "全部股票",
      tabEtfs: "ETF",
      tabPositions: "我的持仓",
      tabsAria: "股票列表",
      tabTradable: "可在 Hey 购买",
      tabWatchlist: "自选",
      tokenInfo: "代币信息",
      tradableEmpty: "该列表仍在准备中，请一分钟后再来看看。",
      unpricedHint: "这些股票暂无价格，因此未计入总额。",
      watchlistAdd: "加入自选",
      watchlistEmpty: "你的自选为空。在股票页面点击星标即可添加。",
      watchlistRemove: "移出自选"
    },
    detailTitle: "{name}（{symbol}）价格与图表",
    empty: "目前 Base 上没有可显示的代币化股票。",
    error: "无法加载你的股票余额。请稍后重试。",
    holdings: "你的股票余额（Base）",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "正在加载股票余额…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} 个无价格",
    portfolioValue: "Portfolio value",
    premium: {
      above: "在 Base 上的交易价格比股票价值高 {percent}",
      below: "在 Base 上的交易价格比股票价值低 {percent}",
      hint: "将代币在 Base 上的交易价格与股票本身的价格进行比较。",
      inLine: "在 Base 上的交易价格与股票价值一致"
    },
    pricing: "等待价格…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "当日区间",
      liquidity: "Base 上的资金池流动性",
      previousClose: "前收盘价",
      source: "股票数据：Yahoo Finance。资金池数据：GeckoTerminal。",
      title: "关键数据",
      volume: "Base 上的 24 小时成交量",
      yearRange: "52 周区间"
    },

    whatIf: {
      amountAria: "金额",
      note: "按过去的价格计算，不代表未来。",
      pickAria: "选择公司",
      sentence: "如果你在{period}把 {amount} 投入 {name}，今天就有",
      share: "分享",
      title: "要是当初买了？"
    }
  },
  stockLoan: {
    add: "添加",
    addAmount: "添加 {amount} {symbol}",
    addHint: "添加后安全余量会变大",
    borrowNeedsMore: "请先增加抵押",
    borrowTab: "借款",
    cardFigure: "以你的股票作抵押，最多",
    cardInvite:
      "抵押其中一只股票，最多可获得其价值 {percent} 的 USDC。股票仍归你所有。",
    cardRate: "年利率 {percent}",
    changed: "价格或条件刚刚发生变化，请重新确认金额。",
    collateral: "你的抵押品",
    collateralAdded: "已添加抵押品",
    collateralKept: "抵押中的股票不能卖出，但仍计入你的投资组合。",
    collateralNote: "{amount} 作抵押",
    collateralRemoved: "股票已回到你的钱包",
    collateralTab: "抵押品",
    collateralTag: "抵押中",
    connect: "连接钱包以继续。",
    done: "完成",
    filter: "可作抵押",
    freeInPool: "池中可用",
    getUsdc: "获取 {amount} USDC",
    getUsdcIdle: "获取 USDC",
    howCollateral: "你将股票作为抵押。它仍归你所有，并继续计入你的投资组合。",
    howRepay: "随时可以还款，没有到期日。还清后，股票会回到你的钱包。",
    howRisk:
      "Hey 会让你保持在安全范围内：股票跌去约三分之一价值之前不会被卖出。若继续下跌，会卖出一部分来偿还借款。",
    howUsdc: "USDC 几秒内到达你的钱包。年利率 {percent}，可能变动。",
    inWallet: "钱包中有 {amount}",
    keepsShares: "仍归你所有",
    lendAmount: "存入 {amount} USDC",
    lendBalance: "你借出的 USDC",
    lendDone: "USDC 已存入",
    lendNote:
      "你的 USDC 会借给以股票作抵押的人。取回时，池中需要有可用的 USDC。",
    lendOffer: "用你的 USDC 赚取收益",
    lendPowered: "你的 USDC 将存入 Aave V4。",
    lendRate: "每年 {percent}",
    lendTab: "存入",
    loan: "你的 USDC 借款",
    loanLeft: "剩余借款",
    lockedEmpty: "目前没有可借的 USDC",
    lockedFull: "抵押额度已满",
    lockedPaused: "暂时停用",
    manageCollateral: "管理抵押品",
    marketUnavailable: "无法加载借款条件。",
    needBody:
      "买入后在这里抵押，最多可获得其价值 {percent} 的 USDC。股票仍归你所有。",
    needMore: "你还需要多一点 {symbol}",
    needOne: "你需要先持有其中一只股票",
    needStock: "你需要先持有一些 {symbol}",
    netValue: "扣除借款后 {value}",
    noDebt: "没有欠款",
    noDueDate: "没有期限",
    notCollateral: "未用作抵押",
    noteBody: "无需卖出，最多可得其价值 {percent} 的 USDC",
    noteTitle: "可作抵押",
    nothingToAdd: "你没有其他可作抵押的股票。",
    offer: "不卖出也能获得 USDC",
    overLimit: "安全上限为 {value} USDC。",
    payAmount: "偿还 {amount} USDC",
    payIdle: "还款",
    payOff: "还清借款",
    penalty: "被卖出时的罚金",
    pickAmount: "选择金额",
    pickHint: "选择金额后，这里会显示价格最多可以下跌多少。",
    powered: "借款由 Aave V4 提供。",
    priceFrozen:
      "市场已休市，将于{time}开市。届时价格可能突然变动，请留出余地。",
    putUp: "提供抵押",
    readError: "无法读取你抵押的股票，因此这里没有显示。",
    receivedTitle: "USDC 已到你的钱包",
    removable: "最多可取出 {amount}",
    remove: "取出",
    removeAmount: "取出 {amount} {symbol}",
    repaid: "已收到还款",
    repaidAll: "你的借款已还清",
    repayTab: "还款",
    returned: "已回到你的钱包",
    safety: "安全余量",
    safetyFixAdd: "偿还 {usdc} USDC 或添加 {amount} {symbol} 即可恢复安全。",
    safetyFixPay: "偿还 {usdc} USDC 即可恢复安全。",
    salePrice: "卖出价格",
    saleValue: "卖出价值",
    sellLocked: "你有 {amount} 股作为抵押。要卖出，请先将其从抵押中取出。",
    stateRisk: "有风险",
    stateSafe: "安全",
    stateWarn: "注意",
    stepApprove: "授权",
    stepBorrow: "获取 USDC",
    stepCollateral: "存入抵押品",
    stepDone: "完成",
    stepFailed: "这一步没有成功，你可以放心重试。",
    stepLend: "存入 USDC",
    stepRepay: "还款",
    stepUnlend: "提取 USDC",
    stepWithdraw: "取回股票",
    tabsAria: "借款操作",
    takeBack: "取回我的股票",
    takeBackHint: "借款还清后取回全部抵押品",
    today: "今天",
    unlendAmount: "提取 {amount} USDC",
    unlendDone: "USDC 已回到你的钱包",
    unlendTab: "提取",
    upTo: "最多 {value}",
    useOther: "改用 {symbol}",
    willSell: "如果 {symbol} 下跌 {percent}，你的部分股票会被卖出以偿还借款。",
    willSellAll:
      "如果抵押品总价值下跌 {percent}，其中一部分会被卖出以偿还借款。",
    yearlyInterest: "年利率",
    yearlyInterestVariable: "年利率（浮动）",
    yearlyYield: "年收益率（浮动）",
    youDeposit: "你存入",
    youPay: "你支付",
    youWithdraw: "你提取"
  },
  tokenizedStock: {
    buy: "买入 {symbol}",
    cardAria: "{symbol} 代币化股票卡片",
    cardsLabel: "此帖子中的股票卡片",
    chartLoading: "正在加载价格图表。",
    chartSummary: "{range} 内 {symbol} 的价格图表，{from} 至 {to}",
    chartUnavailable: "该股票暂无价格历史。",
    complianceLink: "了解更多",
    disclaimer: "不向美国人士提供（Regulation S）。",
    lastClose: "市场已关闭 · 最近收盘 {time}",
    priceUnavailable: "暂无价格",
    priceUnavailableBody: "{name} 的价格尚未公布，公布后会显示在这里。",
    range: {
      "1D": "1天",
      "1M": "1个月",
      "1Y": "1年",
      "5D": "5天",
      "5Y": "5年",
      "6M": "6个月",
      MAX: "最大",
      YTD: "今年迄今"
    },
    rangeAria: "图表范围",
    sell: "卖出",
    staleNotice: "此价格可能不是最新的。",
    totalSupply: "总供应量 {value}",
    trade: {
      addFunds: "充值 {symbol}",
      approvalDoneSwapFailed: "授权已完成，但交易未成功。可以放心重试。",
      balanceLabel: "余额 {value} {symbol}",
      balanceUnavailable: "余额不可用",
      bestQuoteLabel: "最优报价",
      buyAria: "在 Base 上的 Hey 中买入 {symbol}",
      buyTab: "买入",
      cashAssetAria: "用于支付或接收的资产",
      confirmInWallet: "请在钱包中确认。这可能需要一点时间。",
      connectWallet: "连接钱包",
      fundingLink: "在 Base 充值",
      insufficientGas: "在 Base 上保留一些 ETH 以支付网络费用。",
      insufficientToken: "Base 上的 {symbol} 不足。",
      maxButton: "最大",
      noPriceShort: "等待价格",
      priceImpactLabel: "价格影响",
      progressLabel: "交易进度",
      quickAmountsAria: "快捷金额",
      quoteFailed: "该金额没有可用价格。请尝试更小的金额。",
      quoteNoLiquidity: "该股票目前还不能在 Base 上买卖。",
      receiptTitle: "交易已确认",
      receiveValueUsd: "≈ {value}",
      sellAria: "在 Base 上的 Hey 中卖出 {symbol}",
      sellTab: "卖出",
      shallowPoolNotice:
        "该股票在 Base 上交易较少，因此本次成交价与市场价相差 {percent}。你得到的就是上方显示的金额。",
      shareTrade: "分享",
      sideAria: "交易方向",
      tradingUnavailable: "交易当前不可用。",
      tradingUnavailableShort: "不可用",
      transfersPaused: "该股票的交易已暂停。",
      transfersPausedShort: "已暂停",
      unitPriceLabel: "价格",
      viewTransaction: "查看交易",
      waitingForPrice: "价格发布后，买入和卖出会自动开放。",
      youPay: "你支付",
      youReceive: "你获得"
    },
    updatedAt: "最后更新 {time}"
  },
  wallet: {
    activity: {
      empty: "还没有收款。发一条帖子，也许就有了。",
      loadError: "无法加载收益。请稍后再试。",
      loadMore: "查看更早的日期",
      retry: "重试",
      viewOnExplorer: "在区块浏览器中查看"
    },
    addressCopied: "已复制 Lens 账户地址",
    addressCopyFailed: "复制失败，请重试或通过系统长按菜单拷贝。",
    balance: "余额",
    bridge: "跨链桥",
    bridgeNote: "其他网络",
    copyAddressLabel: "复制 Lens 托管账户地址",
    deposit: {
      title: "充值"
    },
    depositNote: "转入资金",
    earnings: "你的收益",
    earningsNote: "你的帖子获得点赞、回复和转发时，你就有收益。",
    lastWeek: "最近 7 天",
    lensAccount: "Lens 托管账户",
    lensOnly: "请只在 Lens 网络上向此地址转账。",
    notLoggedIn: {
      pageTitle: "钱包概览"
    },
    paymentCount: "{count} 笔",
    paymentCountOne: "{count} 笔",
    payments: "收款记录",
    showAllPayments: "查看全部 {count} 笔",
    stocksNote: "买入、卖出、抵押借款",
    title: "钱包概览",
    withdraw: {
      amountExceedsBalance: "输入金额已超过当前可取余额上限",
      available: "可提取额度：{amount} {symbol}",
      connectOwnerHint: "请先连接持有该 Lens 账户的所有者钱包",
      insufficientFunds: "可用余额不足以完成本次提现",
      kept: "预留网络费用",
      title: "提现至外部钱包",
      withdrawalFailed: "提现指令未被执行成功",
      withdrawalSuccessful: "提现已发送至链上，请等待确认完成。"
    },
    withdrawNote: "转到你的钱包"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody: "希望在关闭 Hey 时仍收到点赞、评论、关注和打赏通知吗？",
    promptTitle: "Turn on notifications?"
  }
};

export default zh;
