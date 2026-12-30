const en = {
  account: {
    accountOfAria: "Account of {name}",
    blockedByMe: "You have blocked {username}",
    blockedMe: "{username} has blocked you",
    deleted: "Account Deleted",
    deletedAccountName: "Deleted Account",
    editAccount: "Edit account",
    editAccountShort: "Edit account",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet",
      emptyFeed: "has nothing in their feed yet",
      emptyMedia: "has no media yet",
      emptyReplies: "hasn't replied yet",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Join Hey to follow @{name}",
        message: "Follow to see their new posts in your feed.",
        title: "Posts"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Search this account's posts",
      searchEmpty: "No posts match",
      searchPlaceholder: "Search posts"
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
      followedBy: "Followed by {names}",
      fourPlus: "{name0}, {name1}, {name2} and others",
      mutualTitle: "Mutual Followers",
      other: "other",
      others: "others",
      threeNames: "{name0}, {name1} and {name2}",
      threeNamesWithCount:
        "{name0}, {name1}, {name2} and {count} {othersLabel}",
      threeNamesWithMore: "{name0}, {name1}, {name2} and {count} more",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Following",
    followShort: "Follow",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Communities founded"
    },
    joined: "Joined {date}",
    menu: {
      block: "Block",
      copyLink: "Copy link",
      linkCopied: "Link copied",
      more: "More",
      mute: "Mute",
      report: "Report account",
      unblock: "Unblock",
      unmute: "Unmute",
      viewOnExplorer: "View on explorer"
    },
    metaDescription: "{name} ({username}) on Hey",
    otherLensAccounts: "Other Lens accounts",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Upgrade",
    sendGiftUltra: "Send gift Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "and",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Close",
      comments: "comments",
      detailsIntro:
        "These balances accumulate on-chain when others use paid actions on that content, such as",
      detailsOutro:
        ", as configured by the app. Figures are read from the protocol and are informational; they do not represent funds in your connected wallet.",
      openEarningsAria: "Open explanation of social payment earnings",
      openPostEarningsAria:
        "Open explanation of social payment earnings for this post",
      postSummaryOther:
        "This post's author has accrued {amount} from social payment fees for this publication on Hey.",
      postSummaryOwner:
        "You have earned {amount} on this post from social payment fees on Hey.",
      quotes: "quote posts",
      reposts: "reposts (mirrors)",
      summaryOther:
        "This account has earned a total of {amount} on Hey from social payment fees tied to its publications.",
      summaryOwner:
        "You have earned a total of {amount} on Hey from social payment fees tied to your publications.",
      title: "Social payment earnings",
      tooltip:
        "Total {symbol} from social payment fees ({amount}). Click for details."
    },
    superFollowShort: "Super follow",
    unfollow: "Unfollow",
    unfollowShort: "Unfollow",
    viewCover: "View cover picture"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "You can switch accounts later from the profile menu.",
    chooseAccountTitle: "Which account do you want to log in with?",
    connectWalletDescription: "Connect your wallet to continue.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Logging in hit a snag",
    guestIntent: {
      bookmarkTitle: "Join Hey to save this post",
      commentTitle: "Join Hey to reply to this post",
      followTitle: "Join Hey to follow @{name}",
      likeTitle: "Join Hey to like this post",
      postTitle: "Join Hey to post",
      quoteTitle: "Join Hey to quote this post",
      repostTitle: "Join Hey to repost this",
      tipTitle: "Join Hey to send a tip",
      willFinish: "Log in and we'll finish it for you."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Log in to Hey",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Sign the message in your wallet",
    signup: {
      alreadyHaveAccount: "Already have an account? Log in",
      available: "Username is available",
      availableHandle: "@lens/{handle} is yours if you want it",
      backToUsername: "Back to username",
      checking: "Checking…",
      hopeGoodOne: "Choose a username you like",
      mintingDescription:
        "This will take a few seconds to a few minutes. Please be patient.",
      mintingSlow: "Taking longer than expected…",
      mintingTitle: "We are preparing your account",
      reconnectDescription:
        "Your account is still being created. Reconnect the same wallet to continue.",
      reconnectTitle: "Reconnect wallet to finish",
      redirectFailed: "Couldn't finish signing you in. Tap Retry to try again.",
      redirecting: "We are taking you to your account…",
      requirements: "Free · Wallet needed · About a minute",
      stepDone: "Done",
      stepUsername: "Username",
      stepWallet: "Wallet",
      submit: "Sign up",
      successDescription:
        "Welcome to Hey. Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Your account is ready",
      suggestionsTitle: "Try one of these instead:",
      unavailable: "Username not available",
      usernameLabel: "Username",
      usernamePlaceholder: "username…",
      usernameRules:
        "{min}–{max} characters, lowercase letters, numbers and underscores",
      validation: {
        usernameMax: "Username should not exceed 26 characters",
        usernameMin: "Username should be at least 5 characters",
        usernamePattern:
          "Username must only contain lowercase letters, numbers, and underscores"
      },
      welcomeDescription:
        "Choose a username to get started. You can always change it later.",
      welcomeTitle: "Welcome to Hey"
    },
    signupCard: {
      button: "Sign up now",
      title: "Create your Hey account"
    },
    signupTitle: "Create your Hey account",
    wallet: {
      browser: "Browser Wallet",
      cancelRequest: "Cancel",
      confirmBody:
        "After approving, return to Hey. You will be signed in or your action will finish by itself.",
      confirmTitle: "Confirm in {name}",
      metaMaskBrowser: "Open in the MetaMask browser",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Open {name}",
      sendingTitle: "Sending request to your wallet…",
      walletApp: "your wallet app",
      walletConnect: "WalletConnect"
    },
    walletTermsPrefix: "By connecting your wallet, you agree to our"
  },
  bookmarks: {
    empty: "No bookmarks yet. Save a post and it waits for you here.",
    failedToLoad: "Failed to load bookmark feed"
  },
  comment: {
    empty: "Be the first one to comment",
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
      breadcrumb: "Breadcrumb",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Opens the composer",
      dismiss: "Dismiss",
      imageCredit: "Image credit",
      imagePosition: "{current} of {total}",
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
      superFollow: "Super follow",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Clipboard is not available in this browser",
    conjunction: {
      and: "and"
    },
    copyFailed: "Failed to copy",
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
      appNeedsRefresh: "Something broke on this page. Refresh to keep going.",
      chainSerializerUnavailable: "Chain transaction serializer unavailable",
      checkConnection: "Check your connection and try again.",
      gmNotSupportedOnNetwork: "GM is not supported on this network.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Enter a valid wallet address.",
      invalidSessionSigner: "Invalid session signer address",
      signlessSessionMissing:
        "Silent posting session key is missing. Complete setup to continue.",
      signlessSessionNotRegistered:
        "Silent posting session key is not registered as an account manager.",
      signlessSessionUnhealthy:
        "Silent posting is not fully set up. Complete setup to continue.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong",
      temporaryServerError:
        "The service is temporarily unavailable. Please try again in a moment.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Unsupported chain",
      uploadToIpfsFailed: "uploadFileToIPFS failed",
      walletAccountRequired: "Wallet account required",
      walletNotConnected: "Wallet not connected"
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
        "Hey is a decentralized social media app where users post, interact, and earn through social payments on a permissionless onchain social graph.",
      defaultTitle: "Hey - Decentralized Social Media"
    },
    network: {
      backOnline: "Back online. Refreshing…",
      offline: "You're offline. Feeds will refresh when the connection is back."
    },
    reels: {
      backToStart: "Back to start",
      commentsTitle: "Comments",
      hideControls: "Hide controls",
      loadingMore: "Loading more…",
      loadMoreComments: "Load more comments",
      open: "Open reels",
      playbackSpeed: "Playback speed",
      resetZoom: "Reset",
      showControls: "Show controls",
      swipeUpHint: "Swipe up for next",
      title: "Reels",
      unmute: "Unmute",
      videoLoadFailed: "Video couldn't be loaded",
      writeReply: "Write a reply…"
    },
    retry: "Retry",
    session: {
      ended:
        "Your Hey session expired. Log in again. Your wallet may still appear connected; that is separate and is OK.",
      offline:
        "Connection lost. You're still signed in - we'll sync when you're back online."
    },
    videoThumbnailAlt: "thumbnail",
    view: "View",
    walletErrors: {
      feeRetryHint: "Keep this tab open. Wait a moment, then tap Retry.",
      noActiveConnection: "No active wallet connection found.",
      socialPaymentDisconnected:
        "The fee step couldn't be completed. Try again."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Discover members to follow.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Embed code copied",
    codeHeading: "Embed code",
    copyCode: "Copy code",
    intro:
      "Embed public Hey posts on your website with a lightweight widget. Paste a post link below to preview it, or copy embed code from any post’s Share menu.",
    linkDefaultHint: "No link yet, so the default example post is showing.",
    linkHeading: "Post link",
    linkInvalid: "Paste a valid hey.xyz post link.",
    linkLabel: "Hey post URL",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Only public, non-gated posts can be embedded. Deleted or followers-only posts show an unavailable state.",
    pageTitle: "Embed posts",
    previewHeading: "Preview",
    title: "Embed posts"
  },
  experience: {
    authors: "Authors in 7 days",
    checkStatus: "Check status",
    dailyIncluded:
      "Daily claims count too. The seventh stamp adds 7 HP once, including for Ultra.",
    discuss: "Explore",
    eligible:
      "Active members ({tiers}) ranked in the top {rank} by HP earn GHO.",
    finished: "Completed",
    hpSplit:
      "Tasks +{earned} HP · Collected {taskHp} HP · Claimable {claimable} HP",
    interests: "Choose up to 3 interests",
    invalidSlippage: "Enter more than 0 and less than 100% (up to 2 decimals)",
    joinHint: "Log in to review the rules and confirm joining.",
    latest: "Latest activity",
    skip: "Skip",
    today: "Today +{total} HP",
    tomorrowCap: "Tomorrow up to {max} HP from tasks",
    unconfirmed: "Confirmation pending. Check the status before sending again."
  },
  footer: {
    developer: "Developer",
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
      empty: "Community has no posts yet",
      emptyFeed: "No posts in this community yet",
      emptyMedia: "No media in this community yet",
      emptyReplies: "No replies in this community yet",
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
      loginToJoin: "Log in to join",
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
      changePhoto: "Change community photo",
      description: "Description",
      descriptionPlaceholder: "Tell us something about your community",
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
      description: "A named feed for people who share a topic.",
      descriptionLabel: "Description",
      descriptionPlaceholder: "Please provide additional details",
      mintingDescription:
        "This will take a few seconds to a few minutes. Please be patient.",
      mintingTitle: "We are preparing your community",
      name: "Name",
      namePlaceholder: "my-community",
      redirecting: "We are taking you to your community…",
      successDescription:
        "Welcome to your new community. Start sharing posts and growing with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Your community is ready",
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
      managed: "Communities you manage",
      managedShort: "Managed",
      popularShort: "Popular",
      yours: "Your communities",
      yoursShort: "Joined"
    }
  },
  guest: {
    bar: {
      dismiss: "Dismiss",
      title: "Join Hey"
    },
    composer: {
      cta: "Join Hey",
      description: "Share what you're thinking, like and reply.",
      title: "What's happening?"
    },
    connectPrompt:
      "Browse who to follow. Tap Follow to join Hey and start building your feed.",
    followProfile: "Join Hey to follow @{name}",
    join: {
      description: "Like, reply and earn GHO from your posts.",
      login: "Log in",
      signup: "Create account",
      title: "Join Hey"
    },
    loggedOut: "You're logged out.",
    replyPrompt: "Log in to reply",
    walls: {
      analytics: {
        points:
          "See how often your posts are viewed · Find your best day and hour · Track your engagement",
        title: "Join Hey to see your analytics"
      },
      bookmarks: {
        points:
          "Save posts for later · Keep them private · Read them on any device",
        title: "Join Hey to see your bookmarks"
      },
      groups: {
        points:
          "Keep your communities in one place · Post to members · Manage your group",
        title: "Join Hey to see your communities"
      },
      notifications: {
        points:
          "See who liked and replied · Follow new followers back · Never miss a tip",
        title: "Join Hey to see your notifications"
      },
      settings: {
        points:
          "Control who can reply · Mute words and accounts · Manage your wallet",
        title: "Join Hey to open your settings"
      },
      wallet: {
        points:
          "See your GHO balance · Track your earnings · Deposit and withdraw",
        title: "Join Hey to open your wallet"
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
        none: "No warning",
        noneDescription: "Show this post normally in feeds",
        nsfw: "NSFW",
        nsfwDescription: "Adult or not-safe-for-work content",
        sensitive: "Sensitive",
        sensitiveDescription: "Distressing or sensitive material",
        spoiler: "Spoiler",
        spoilerDescription: "Reveals plot or surprise details",
        title: "Content warning",
        toolbar: "Content warning"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Draft saved",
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
      emojiSearch: "Search",
      everyone: "Everyone",
      format: {
        bold: "Bold",
        italic: "Italic",
        strike: "Strike",
        toggle: "Text formatting"
      },
      gif: "GIF",
      gifEmpty: "No GIFs found",
      gifError: "Couldn't load GIFs",
      gifPopular: "Popular",
      gifPoweredBy: "Powered by",
      gifSearch: "Search GIFs",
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
        confirming: "Confirming…",
        countdownHoursMinutes: "{hours}h {minutes}m",
        countdownMinutes: "{minutes}m",
        deploy: "Deploy",
        deployConfirmed: "Deploy transaction confirmed.",
        deployOnly: "Deploy only",
        deployOnNetwork: "Deploy on {network}",
        deployOnNetworkAria: "Deploy on {network}",
        empty: "No networks found",
        gmConfirmed: "GM transaction confirmed.",
        gmInCountdown: "GM in {countdown}",
        gmOnNetwork: "GM on {network}",
        menuLabel: "GM card",
        networkLogoAlt: "{network} logo",
        nextGmIn: "Next GM in {countdown}",
        notSupportedOnNetwork: "GM is not supported on this network.",
        poweredBy: "Powered by OnchainGM",
        ready: "Ready",
        sayGm: "GM",
        sayGmOnNetworkAria: "Say GM on {network}",
        search: "Search networks",
        title: "Network to share GM card",
        toolbar: "OnchainGM"
      },
      placeholder: "What's new?",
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
        toolbar: "Post options"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Quote it instead",
      quoteInsteadHint: "A comment cannot also quote a post",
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
      saveDraft: "Save draft",
      saveDraftFailed:
        "Couldn't save the draft. Copy your text before closing.",
      saveDraftMediaMessage:
        "Your text will be here when you come back. Photos, videos and other extras won't be saved.",
      saveDraftMessage:
        "Your text will be here when you come back. Extras such as polls won't be saved.",
      saveDraftTitle: "Save draft?",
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
        empty: "No matching stocks",
        error: "Couldn't load stocks",
        hint: "Pick a stock to add its card to your post",
        search: "Search stocks",
        title: "Add a stock",
        toolbar: "Add stock"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Post composer toolbar",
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
        contentMax: "Content should not exceed 25000 characters",
        emptyComment: "Comment should not be empty",
        emptyPost: "Post should not be empty",
        emptyQuote: "Quote should not be empty",
        mentionsMax: "You can only mention 50 people at a time",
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
    failedToLoadFeed: "Couldn't load posts",
    failedToLoadHighlights: "Couldn't load Discover",
    failedToLoadTimeline: "Couldn't load Following",
    feed: {
      addGroupFeed: "Add community feeds",
      allPosts: "For You",
      allPostsShort: "For You",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Show other accounts that shared the same update",
      duplicateContentShared: "shared the same update",
      duplicateContentShowLess: "Show less",
      duplicateContentShowMore: "+{count} more",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "No posts yet.",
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
      highlightsShort: "Discover",
      highlightsTrendingLabel: "Trending",
      keyboardShortcutsHint:
        "n New post\n1–3 Switch tabs\nj / k Next / previous post\nr Refresh feed",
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
      pinnedAllPosts: "All posts",
      pinnedAllPostsAria: "Show all Hey posts in the home feed bar",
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
        title: "Join a community that interests you and build your own feed",
        titleJoined: "Communities you've joined"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Add photo",
      allDone: "You're all set",
      allDoneBody: "Your home feed is ready. Enjoy Hey!",
      continue: "Continue",
      dismiss: "Hide getting started",
      done: "Done",
      firstPost: "Share your first post",
      follow: "Follow 3 people",
      goToFeed: "Go to my feed",
      joinGroup: "Join a community",
      profile: "Add a profile photo and bio",
      subtitle: "A few steps to make your home feed yours.",
      title: "Get started on Hey"
    },
    guestFeed: {
      message: "Like, reply and start earning.",
      title: "Join Hey"
    },
    hero: {
      subtitle:
        "Hey is a decentralized and permissionless social media platform.",
      subtitleSecond: "Start earning from your content immediately.",
      title: "Welcome to Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Loading new posts",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ new posts",
    newPostsPlural: "{count} new posts",
    newPostsShowAria: "Show {label}",
    newPostsSingular: "1 new post",
    noPostsFound: "No posts found",
    noPostsYet: "No posts yet",
    pullToRefresh: {
      pull: "Pull to refresh",
      refreshing: "Refreshing…"
    },
    socialPaymentFeeCheckUnavailable:
      "Social payment fee check is temporarily unavailable. Try again in a moment.",
    socialPaymentFeeFilterUnavailable:
      "We could not verify social payment fees on-chain. Posts and comments stay hidden until a chain connection is available.",
    suggested: {
      empty: "Nothing to suggest"
    }
  },
  installApp: {
    action: "Install app",
    gotIt: "Got it",
    stepAdd: "Choose “Add to Home Screen”, then open Hey from there",
    stepMenu: "Open your browser menu",
    stepShare: "Tap the Share icon in your browser",
    stepsSubtitle: "Two taps and Hey sits next to your other apps.",
    stepsTitle: "Add to Home Screen",
    subtitle: "Faster and smoother, right from your home screen.",
    title: "Install Hey on your phone"
  },
  language: {
    chinese: "Chinese",
    description: "Choose the language you want to use in Hey.",
    english: "English",
    french: "French",
    german: "German",
    indonesian: "Indonesian",
    japanese: "Japanese",
    malay: "Malay",
    russian: "Russian",
    spanish: "Spanish",
    tamil: "Tamil",
    title: "Language",
    translation: {
      autoTranslate: "Translate posts automatically",
      autoTranslateHint:
        "Automatically translate posts written in other languages in your feed.",
      neverTranslateFrom: "Never translate from",
      neverTranslateFromHint:
        "Always keep posts in the selected language untranslated.",
      off: "Off",
      skipKnownLanguages: "Skip my browser languages",
      skipKnownLanguagesHint:
        "Skip automatic translation for languages your browser already uses.",
      title: "Post translation"
    },
    turkish: "Turkish",
    ukrainian: "Ukrainian",
    vietnamese: "Vietnamese"
  },
  lifi: {
    allChains: "All chains",
    approving: "Let this route use your {symbol}. Nothing leaves yet.",
    arrivedNotice: "Your transfer has arrived",
    back: "Back",
    balance: "Balance {amount}",
    balanceFailed: "Balance unavailable",
    basePageDescription:
      "Base Bridge and swap exchanges ETH for USDC on Base, with a live Hey quote before you confirm.",
    bestOf: "best of {count}",
    carriers: "Who is asked?",
    carriersHint:
      "The ones you turn off are not asked for a price. The more are asked, the better the price.",
    checkAmount: "Check the amount",
    checkRecipient: "Check the recipient",
    checkWallet: "It sets off as soon as you confirm.",
    completedNote: "Your money is there.",
    connectWallet: "Connect wallet",
    cost: "Cost",
    costCarrier: "Carrier fee",
    costMixed: "Carrier and price",
    costNetwork: "Network fee",
    costPrice: "Price difference",
    custom: "Custom",
    declined: "Not approved in the wallet. Nothing was sent.",
    duration: "Arrives in",
    dustHidden: "{count} small balances hidden",
    elsewhere: "On other networks",
    emptySearch: "No token matches that search.",
    enterAmount: "Enter an amount",
    exchangeFrom: "What do you send?",
    exchangeTab: "Bridge & swap",
    exchangeTo: "What do you want to receive?",
    factFeeBody:
      "You only pay the networks and whoever carries the money. You see how much before you send.",
    factFeeTitle: "Hey takes no fee",
    factFriendBody:
      "On Lens their Hey name is all it takes. On other networks, paste their wallet address.",
    factFriendTitle: "Send it to a friend",
    factPriceBody:
      "LI.FI, Relay, Across and Gas.zip are asked at the same time. The one that leaves you the most comes first.",
    factPriceTitle: "The best price finds you",
    factWalletBody:
      "Hey cannot reach into your wallet. Nothing leaves until you confirm it there.",
    factWalletTitle: "Only you can move it",
    failedNote:
      "The transaction did not go through. Check your balance before you try again.",
    feeFree: "None",
    from: "You send",
    gasEach: "For each",
    gasEmpty: "empty",
    gasForEach: "{amount} each",
    gasIntro:
      "Send what network fees are paid with to several networks at once.",
    gasOut: "not now",
    gasReserveRequired:
      "Keep a little {symbol} for the network fee. You can send up to {amount}.",
    gasTab: "Gas",
    gasWhere: "Which networks?",
    heyFee: "Hey fee",
    hideBalances: "Hide balances",
    hideDust: "Hide small balances",
    highImpact: "This takes {amount} ({percent}) off my money. I accept.",
    history: "Your transfers",
    historyClear: "Clear history",
    historyEmpty: "No transfers yet",
    historyEmptyHint:
      "Your first one shows up here. You can follow it here even after closing the page.",
    historyNote: "Kept on this device only.",
    howItWorks: "How it works",
    indexPageDescription:
      "Bridge and swap on Hey moves Base ETH to a network gas token, including GHO on Lens, after a live route.",
    indexPageTitle: "Bridge and swap tokens across Hey",
    insufficientCta: "Not enough {symbol}",
    inYourWallet: "In your wallet",
    lensBridgeLink: "Open the Lens bridge",
    max: "Max",
    minimum: "At least",
    modeLabel: "Bridge mode",
    mostTraded: "Most traded",
    networkCount: "{count} networks",
    networkHeading: "{name} bridge",
    networkNotFound: "No network by that name.",
    networkNotFoundDescription:
      "This bridge network is not available on Hey. Open the bridge index and choose a supported EVM network.",
    networkNotFoundTitle: "Bridge network not found | Hey",
    networkPageDescription:
      "{name} Bridge and swap sends Base ETH to {symbol}, the {name} gas token, on a live Hey route.",
    networkPageTitle: "{name} Bridge and swap tokens on Hey",
    networks: "Networks",
    networksFailed:
      "The networks did not load. Check your connection and try again.",
    newTransfer: "New transfer",
    noGas:
      "You have no {symbol} on {network} for the network fee. Unless your wallet covers it, this will not go through.",
    noRouteHint:
      "There is no route for this right now. Try another amount or token.",
    noRouteMuted:
      "None of the ones that are on carries this. Turn on the others in the settings.",
    nothingSent:
      "Nothing seems to have left your wallet. Take a look there before you try again.",
    notListed: "Not here? Type its name or address.",
    otherRecipient:
      "This goes to another wallet: {address}. Check it, it cannot be taken back.",
    ownerRequired: "Connect the wallet that owns this Lens account to bridge.",
    ownerRequiredTitle: "Switch to the account owner wallet",
    pageTitle: "Bridge",
    paste: "Paste",
    personReceived: "{name} has the money.",
    personReceives:
      "This goes to {address}. Once sent, it cannot be taken back.",
    pin: "Pin network",
    priceMoved: "The price has moved. It was {amount} before.",
    pricesFailed:
      "The prices did not come through. Check your connection and try again.",
    quoteAria: "Live price, renewed by itself",
    quoting: "Finding the best price…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "You receive",
    recentlyUsed: "Recently used",
    recipient: "Recipient",
    recipientAddress: "Wallet address",
    recipientAddressPlaceholder: "Wallet address, starting with 0x",
    recipientFollowed: "People you follow",
    recipientForget: "Remove {name} from the list",
    recipientHint:
      "To send to a friend, search for their Hey name or paste a wallet address.",
    recipientHintAddress:
      "To send to a friend, paste their wallet address. Hey names work on Lens only.",
    recipientInvalid: "Enter a valid address.",
    recipientIsBurn: "Nobody owns this address. Money sent there is gone.",
    recipientIsContract:
      "{address} is a contract on {network}. Do not send unless you know the money can be taken out again.",
    recipientIsToken: "This is the address of a token, not a wallet.",
    recipientLensOnly:
      "{address} can only receive on Lens. For {network}, enter a wallet address.",
    recipientOnConnect: "Set once you connect a wallet",
    recipientOwnAccount: "Your Hey account · {name}",
    recipientOwnAccountHint: "To spend on Hey",
    recipientPlaceholder: "Hey name or 0x address",
    recipientRecent: "Recently sent to",
    recipientTitle: "Who receives it?",
    recipientUnused:
      "{address} has never been used on {network}. Make sure it is the right one, this cannot be undone.",
    recipientUse: "Send to this address on {network}",
    refreshPrice: "Refresh the price",
    refunded: "Your money came back",
    refundNote:
      "It could not be delivered, so it went back to the wallet it came from.",
    repeat: "Repeat",
    requestCopied: "Link copied. Whoever opens it sends to you.",
    requestLink: "Link to pay me",
    resetSettings: "Reset to defaults",
    review: "Review",
    reviewOnce: "Your wallet will ask you to confirm.",
    reviewTwice:
      "Your wallet may ask twice: first to allow {symbol}, then to confirm.",
    route: "Route",
    routeBest: "Balanced",
    routeBestHint:
      "The one that leaves you the most, without a long wait over a few cents.",
    routeCheap: "Best price",
    routeCheapHint: "The route that leaves you the most comes first.",
    routeFast: "Fastest",
    routeFastHint: "The quickest route comes first. It may cost a little more.",
    routeLimit: "This route carries up to about {amount} at a time.",
    routeTitle: "What matters more?",
    search: "Search",
    searchEverywhere: "Search all networks",
    searchNetworkPlaceholder: "Search networks",
    searchTokenPlaceholder: "Search by name or address",
    selectChain: "Select chain",
    sendToSelf: "Your wallet",
    settings: "Settings",
    shareTitle: "Share your transfer",
    showAllNetworks: "All {count} networks",
    showFewerNetworks: "Show fewer",
    slippage: "Allowed price movement",
    slippageAuto: "Auto",
    slippageHigh: "That is a lot. You may end up with much less.",
    slippageHint:
      "If the price turns against you by more than {percent} on the way, it is called off.",
    slippageLow: "That is very tight. It may not go through.",
    staleNote:
      "No news for over a day. The transaction link shows where it stands.",
    stalledHint:
      "Your wallet is still waiting. Open it and look for the request.",
    startBridge: "Send {amount} {symbol}",
    startSwap: "Swap now",
    stateFailed: "Failed",
    stateRefunded: "Returned",
    stateStale: "No news",
    statusCompleted: "Arrived",
    statusFailed: "It did not work",
    statusPending: "On its way",
    statusPendingHint: "You can leave this page. The transfer carries on.",
    stepSign: "Confirm in your wallet",
    supportedNetworks: "Where to?",
    swapCompleted: "Swap done",
    swapDirection: "Swap direction",
    switchAccount: "Switch account",
    switching: "First switch your wallet to {network}.",
    tagCheapest: "Cheapest",
    tokenBack: "Choose another",
    tokenDoubt: "Not verified",
    tokenFlagged:
      "A security check found {symbol} risky. You may not be able to sell it again and could lose your money.",
    tokenFlaggedTitle: "Risky token",
    tokenUnverified:
      "Anyone can use the name {symbol}, and nobody has verified this token. Make sure the address is the one you are after.",
    tokenUnverifiedTitle: "Unverified token",
    tokenUse: "Use it anyway",
    topUp: "Add {amount} of {symbol}",
    topUpHint: "No {symbol} there for fees.",
    topUpMissing: "Not possible on this route.",
    topUpRow: "Comes along",
    transaction: "Transaction",
    tryAgain: "Try again",
    unknownToken: "This address is not in the token list.",
    unpin: "Unpin network",
    useAmount: "Continue with {amount}",
    viewTransfer: "Show",
    walletMissing:
      "This address is a smart wallet that is not set up on {network}. Money sent there may be out of reach.",
    walletMissingConsent: "I know. Send it anyway.",
    writeCoins: "Write the amount in tokens",
    writeDollars: "Write the amount in dollars",
    yourPick: "your pick"
  },
  messages: {
    accept: "Accept",
    attach: "Attach a photo or file",
    attachmentAfterAccept: "Accept to view",
    attachmentEmpty: "This file is empty. Choose another.",
    attachmentOpen: "Open attachment",
    attachmentPreparing: "Preparing…",
    attachmentTapToReceive: "Tap to download",
    attachmentTooLarge: "Files can be up to 25 MB.",
    block: "Block",
    blockedByMe:
      "You blocked {name}. Unblock them on their profile to see and send messages.",
    blockedMe: "You can't message {name}.",
    cannotSend: "You can't send messages in this conversation right now.",
    conversations: "Conversations",
    delivered: "Delivered",
    deliveryConnecting: "Connecting to {name}'s inbox…",
    deliveryWaiting: "Will be delivered when {name} opens Hey.",
    discard: "Remove",
    emptyBody:
      "Start a conversation with anyone on Lens. Your messages stay with your account.",
    emptyTitle: "No messages yet",
    failed: "Not delivered",
    firstMessageHint:
      "This is the start of your conversation. Your first message reaches {name} as a message request.",
    guestPoints:
      "Message anyone on Lens · Accept message requests · Your inbox follows your account",
    guestTitle: "Join Hey to see your messages",
    ignore: "Ignore",
    loadEarlier: "Load earlier messages",
    loadFailed: "Couldn't load messages",
    loading: "Loading messages",
    message: "Message",
    newChat: "New message",
    newChatPlaceholder: "Search people on Lens",
    newMessagesBelow: "New messages",
    noConversations: "No conversations yet.",
    noPreview: "No messages yet",
    noRequests: "No message requests.",
    notSentRetry: "Not sent · Tap to retry",
    placeholderTo: "Message {name}",
    queued: "Queued",
    removeAttachment: "Remove attachment",
    request: "Request",
    requestBody: "{name} wants to message you. Accept to reply.",
    requests: "Requests",
    requestsHint:
      "People messaging you for the first time appear here. Accept to reply, or ignore to remove the request.",
    requestTitle: "Message request",
    send: "Send",
    sending: "Sending",
    sent: "Sent",
    signInAgain: "Log in again to open your messages.",
    title: "Messages",
    tooLong: "Messages can be up to 4,000 characters.",
    unread: "Unread",
    unreadCount: "{count} unread",
    viewProfile: "View profile"
  },
  navbar: {
    accountMenu: "Account menu",
    bookmarks: "Bookmarks",
    bridge: "Bridge",
    closeMenu: "Close menu",
    connect: "Connect",
    createPost: "Create post",
    darkMode: "Dark mode",
    groups: "Communities",
    home: "Home",
    leaderboard: "Leaderboard",
    lightMode: "Light mode",
    login: "Log in",
    logout: "Log out",
    menu: "Menu",
    notifications: "Notifications",
    premium: "Premium",
    profile: "Profile",
    search: "Search",
    settings: "Settings",
    stock: "Stocks",
    support: "Support",
    switchAccount: "Switch account",
    switchAccountConnectWallet: "Connect your wallet to switch accounts",
    switchAccountFailedToLoad: "Failed to load accounts",
    switchAccountLoading: "Loading accounts",
    switchAccountNoWalletTitle: "No wallet connected",
    wallet: "Wallet",
    yourAccount: "Your account",
    yourProfile: "Your profile"
  },
  notifications: {
    andName: "and {name}",
    andOthers: "and {count} others",
    approvedJoinRequest: "approved your request to join",
    collectedYour: "collected your post",
    collectedYourMany: "collected your post",
    commentedOnComment: "commented on your comment",
    commentedOnPost: "commented on your post",
    emptyActions: "No actions yet",
    emptyComments: "No comments yet",
    emptyDislikes: "No dislikes yet",
    emptyInbox: "No notifications yet",
    emptyInboxHint: "Likes, replies, new followers and tips show up here.",
    emptyLikes: "No likes yet",
    emptyMentions: "No mentions yet",
    emptyTips: "No tips yet",
    failedToLoad: "Failed to load notifications",
    feed: {
      actions: "Actions",
      all: "All",
      allShort: "All",
      comments: "Comments",
      commentsShort: "Comments",
      dislikes: "Dislikes",
      dislikesShort: "Dislikes",
      likes: "Likes",
      likesShort: "Likes",
      mentions: "Mentions",
      mentionsShort: "Mentions",
      tips: "Tips",
      tipsShort: "Tips"
    },
    followed: "followed you",
    followedMany: "followed you",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "liked your comment",
    likedCommentMany: "liked your comment",
    likedYour: "liked your post",
    likedYourMany: "liked your post",
    markAllRead: "Mark all as read",
    markRead: "Read",
    mentionedInComment: "mentioned you in a comment",
    mentionedInPost: "mentioned you in a post",
    openNotification: "Open notification",
    postDeleted: "This post has been deleted.",
    quotedPost: "quoted your post",
    rejectedJoinRequest: "rejected your request to join",
    repostedYour: "reposted your post",
    repostedYourMany: "reposted your post",
    selectToPreview: "Select a notification to preview",
    tippedYou: "tipped you",
    tippedYour: "tipped your post",
    tippedYourWithAmount: "sent a {amount} {symbol} tip on your post",
    tippedYouWithAmount: "sent you a {amount} {symbol} tip",
    today: "Today",
    tokenReceived: "You have received {amount} {symbol}",
    votedInYourPoll: "voted in your poll",
    votedInYourPollMany: "voted in your poll",
    yesterday: "Yesterday",
    you: "you"
  },
  post: {
    actions: {
      comment: "Comment",
      commentsCount: "{count} Comments",
      dislike: "Dislike",
      like: "Like",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Repost",
      repostOrQuote: "Repost or Quote",
      repostsAndQuotesCount: "{count} Reposts and Quotes",
      undislike: "Remove dislike",
      unlike: "Unlike",
      views: "Hey views"
    },
    collect: {
      available: "{count} available",
      collected: "Collected",
      collectNow: "Collect now",
      collectors: "{count} collector(s)",
      collectorsTitle: "Collectors",
      count: "{count} Collect(s)",
      ended: "This collection has ended",
      feeRecipients: "Fee recipients",
      loginToCollect: "Log in to collect",
      percentCollected: "{percent}% Collected",
      platformFeeAmount: "~{fee} {currency} (2.5%)",
      revenue: "Revenue:",
      saleEndedOn: "Sale ended on:",
      saleEnds: "Sale ends:",
      soldOut: "This collection has been sold out",
      success: "Collected successfully",
      title: "Collect",
      token: "Token:",
      unavailable: "Collect action is unavailable"
    },
    contentWarning: {
      hidden: "This post is marked as {label}",
      hide: "Hide",
      nsfw: "NSFW",
      sensitive: "Sensitive",
      show: "Show",
      spoiler: "Spoiler"
    },
    edited: " · Edited",
    editedLabel: "Edited",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Open on Hey",
      unavailable: "This post is unavailable to embed."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "Posted in {name}",
      reposted: "reposted"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Post action registration failed and the publication could not be removed automatically.",
      configureFailed: "Configure post action failed",
      configureModuleFailed:
        "Publication could not register the network fee module. It was removed; try again.",
      executeDeleteFailed:
        "Fee payment failed and the publication could not be removed automatically. Delete it from your profile or retry when you have GHO.",
      feeNotPaid:
        "Your post is live but the GHO network fee was not paid. Top up your Lens account with GHO and retry.",
      feeStillPending:
        "The network fee is still pending. Your post remains saved; top up GHO and retry.",
      feeUnpayable:
        "This network fee can no longer be paid: the thread's root post was deleted on-chain. Nothing is owed.",
      gasBalanceRequired:
        "This action needs GHO for network gas in your connected wallet. Sponsorship is unavailable and your Lens account cannot pay gas directly.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading: "Paying network fee from your Lens account. Keep this tab open.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Network fee was already paid for this publication.",
      resumeFailed: "Could not complete the pending network fee. Try again.",
      resumeInProgress: "Resuming pending network fee…",
      resumeSuccess: "Pending network fee completed.",
      retryFeeStep: "Retry fee step",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "The network fee is still pending. Your post remains saved; top up GHO and retry.",
      socialPaymentFailed: "Social payment failed",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "View pending fees"
    },
    hiddenByAuthor: "{type} was hidden by the author",
    hiddenComments: {
      hide: "Hide hidden comments",
      show: "Show hidden comments",
      toggleAria: "Toggle hidden comments"
    },
    linkPreview: {
      sharedLink: "Shared link"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Bookmark",
      bookmarkSuccess: "Post bookmarked",
      copyCommentText: "Copy comment text",
      copyEmbedCode: "Copy embed code",
      copyLink: "Copy link",
      copyLinkAria: "Copy link to post",
      copyPostText: "Copy post text",
      delete: "Delete",
      edit: "Edit",
      embedCodeCopied: "Embed code copied to clipboard",
      hideComment: "Hide comment",
      hideCommentSuccess: "Comment hidden",
      linkCopied: "Link copied",
      more: "More",
      notInterested: "Not interested",
      notInterestedSuccess: "Marked as not Interested",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Remove bookmark",
      report: "Report post",
      share: "Share",
      shareAria: "Share post",
      shareViaEmail: "Share via email",
      shareViaTelegram: "Share on Telegram",
      shareViaWhatsapp: "Share on WhatsApp",
      shareViaX: "Share on X",
      showTranslation: "Show translation",
      textCopied: "Content copied to clipboard",
      translate: "Translate",
      translateFailed: "Could not translate this post",
      translateSuccess: "Translation ready",
      translateUnchanged: "This post is already in your language",
      unbookmarkSuccess: "Removed post bookmark",
      undoNotInterested: "Undo Not interested",
      undoNotInterestedSuccess: "Undo Not interested",
      unhideComment: "Unhide comment",
      unhideCommentSuccess: "Comment unhidden",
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
    openPost: "Open post",
    page: {
      cannotCommentMessage:
        "You don't have permission to comment on this post.",
      cannotCommentTitle: "You cannot comment on this post",
      documentTitle: "{type} by {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Scroll to top",
      title: "Post"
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
      comment: "Comment",
      post: "Post",
      quote: "Quote",
      repost: "Repost"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} created successfully",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Lens indexing is running about {minutes} min behind. Your post is on-chain and will show up once it catches up.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Sending…",
      postNotIndexedYet: "Post not indexed yet",
      processingFailed: "{type} processing failed",
      publishedMayTakeAMoment:
        "Your post is live. It may take a moment to show up in the feed.",
      publishedMayTakeAMomentComment:
        "Your comment is live. It may take a moment to show up.",
      publishedMayTakeAMomentQuote:
        "Your quote is live. It may take a moment to show up in the feed.",
      publishedSuccess: "Your post has been shared",
      publishedSuccessComment: "Your comment has been shared",
      publishedSuccessPendingFee:
        "Your post is live - network fee is still due.",
      publishedSuccessPendingFeeComment:
        "Your comment is live - network fee is still due.",
      publishedSuccessPendingFeeQuote:
        "Your quote is live - network fee is still due.",
      publishedSuccessQuote: "Your quote has been shared",
      stagePublishing: "Sharing post…",
      stagePublishingComment: "Sharing comment…",
      stagePublishingQuote: "Sharing quote…",
      stageSubmitting: "Sending…",
      stillIndexing: "It may take a moment to show up in the feed.",
      tipped: "Tipped {amount} {symbol}",
      view: "View"
    },
    quote: {
      comment: "Quote comment",
      post: "Quote post",
      removeAria: "Remove Quote"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Be the first one to quote",
      failedToLoad: "Failed to load quotes",
      title: "Quotes"
    },
    relevantPeople: {
      failedToLoad: "Failed to load relevant people",
      showMore: "Show more",
      title: "Relevant people"
    },
    repost: {
      again: "Repost again",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Repost",
      processingFailed: "Repost processing failed",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Repost is still processing. Please refresh in a moment.",
      success: "Post has been reposted",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Undo repost",
      undoSuccess: "Undone repost"
    },
    showLess: "Show less",
    showMore: "Show more",
    stats: {
      bookmark: "Bookmark",
      bookmarksTitle: "Bookmarks",
      collect: "Collect",
      collectorsTitle: "Collectors",
      collectsTitle: "Collects",
      comment: "Comment",
      commentsTitle: "Comments",
      dislike: "Dislike",
      dislikesTitle: "Dislikes",
      earnings: "Earnings",
      like: "Like",
      likesTitle: "Likes",
      quote: "Quote",
      quotesTitle: "Quotes",
      repost: "Repost",
      repostsTitle: "Reposts",
      tip: "Tip",
      tippersTitle: "Tippers",
      tipsTitle: "Tips",
      view: "View",
      viewsTitle: "Views"
    },
    thread: {
      openRootAria: "Open root post at top of thread",
      rootPost: "Root post"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "This content is in your language",
      button: "Translate",
      buttonAria: "Translate post to your language",
      failed: "Translation failed",
      failedOffline: "Offline — couldn't translate",
      failedRateLimited: "Translation busy — retrying shortly",
      failedTimeout: "Translation timed out",
      loading: "Translating…",
      retry: "Translate again",
      showOriginal: "Show original",
      showOriginalAria: "Show original post text",
      showTranslated: "Show translation",
      showTranslatedAria: "Show translated post text",
      toggleOriginal: "Original",
      toggleTranslation: "Translation",
      translatedFrom: "Translated from {language}",
      translationReady: "Translation ready",
      unknownSourceLanguage: "another language"
    },
    viewInfo: {
      body: "How many times this post was seen.",
      dismiss: "Got it",
      learnMore: "Learn how it works",
      ownStats: "See your own view stats",
      title: "Hey views"
    },
    viewStats: {
      earningsHint: "Social payments this post earned you",
      engagements: "Engagements",
      engagementsHint:
        "Every Hey action on this post: likes, dislikes, replies, reposts, quotes, bookmarks, tips and collects.",
      openAnalytics: "Open your analytics",
      rate: "Engagement rate",
      rateHint: "Engagements divided by views.",
      title: "Post analytics",
      views: "Hey views",
      viewsHint: "How many times this post was seen."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "How your name will appear",
    checkout: {
      amountDue: "Amount due today",
      annualPrice: "Annual plan price",
      cancel: "Cancel",
      confirmPay: "Confirm and pay",
      lensAccountBalance: "Lens account balance: {balance} {symbol}",
      newExpiryDate: "New expiry date",
      quoteFailed: "Could not load the checkout price. Try again.",
      renewExtensionNote:
        "Renewing adds one year from your current expiry. Your subscription will extend until {date}.",
      titleRenew: "Renew {tier}",
      titleSubscribe: "Subscribe to {tier}",
      titleUpgrade: "Upgrade to {tier}",
      upgradeCreditNote:
        "Pro-rata credit from your current plan is applied to today's charge."
    },
    compare: {
      allPosts: "More visible in All Posts",
      badge: "Badge beside your name",
      dailyHp: "HP per task",
      discussions: "Higher in Discussions",
      feature: "Feature",
      included: "Included",
      notIncluded: "Not included",
      referral: "Earn Hey Points by inviting",
      rewards: "User rewards and leaderboard",
      title: "Compare plans",
      whoToFollow: "Priority in Who to Follow",
      whoToFollowTop: "Top spot",
      youMightLike: "Priority in You might like"
    },
    connectOwner: "Connect the wallet that owns this Lens account",
    footerNote:
      "Subscriptions are billed in native {symbol} from your Lens account wallet. Each plan is valid for one year and renews or extends from your current expiry when you subscribe again.",
    gift: {
      balance: "Balance {amount} {symbol}",
      cannotGiftSelf: "You can't gift Premium to yourself",
      description:
        "Gift a year of the badge, visibility, and rewards to another Hey member.",
      loadingRecipient: "Checking recipient subscription…",
      notEnough: "Not enough {symbol} · Deposit",
      recipient: "Recipient",
      recipientPlaceholder: "Search by @username…",
      recipientRequired: "Select a recipient to gift Premium",
      submit: "Send gift",
      success:
        "Your Premium gift is on its way. Their badge shows up on their profile right away.",
      tier: "Tier",
      tierRenew: "Renew",
      tierSubscribe: "New subscription",
      tierUpgrade: "Upgrade",
      title: "Gift Premium"
    },
    guestCta: "Sign up and get {tier}",
    hero: {
      subtitle:
        "Stand out with a colored badge, get your posts seen more, and join Hey Points and user rewards.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "More visible in All Posts",
      badge: "{tier} badge",
      doubleHp: "2 HP per task, up to 10 HP a day",
      followPriority: "Priority in suggestions",
      includesBasic: "Everything in Basic",
      includesPro: "Everything in Pro",
      rewards: "User rewards and leaderboard"
    },
    insufficientBalance: "Insufficient GHO balance in your Lens account",
    insufficientLensAccountBalance:
      "Insufficient GHO in your Lens account. Top up to continue.",
    lensAccountBalanceDetails:
      "Lens account balance: {balance} {symbol}. Required: {required} {symbol}.",
    lowerTierUnavailable: "Unavailable",
    lowerTierUnavailableHint:
      "Downgrades are not available while your subscription is active.",
    mostPopular: "Most popular",
    noActiveSubscription:
      "Your Premium subscription is no longer active. Subscribe again instead of upgrading.",
    notLoggedIn: {
      message:
        "Log in to view plans, manage your subscription, and gift Premium.",
      pageTitle: "Premium",
      title: "Log in to access Premium"
    },
    pageTitle: "Premium",
    perYear: "per year",
    plans: {
      title: "Stand out for a year"
    },
    renew: "Renew",
    renewSuccess: "Premium renewed successfully",
    status: {
      activeUntil: "Active until {date}",
      loading: "Loading subscription…",
      none: "No active Premium subscription",
      title: "Your subscription"
    },
    subscribe: "Subscribe",
    subscribeSuccess: "Premium subscription activated",
    tierDescription:
      "{tier} badge beside your name, on your profile, posts, and mentions",
    tierDescriptionAllPostsVisibility: "Your posts show up more in All Posts",
    tierDescriptionDiscussionsExtraVisibility:
      "Your voice sits higher in Discussions",
    tierDescriptionDoubleHp: "2 HP per task, up to 10 HP a day",
    tierDescriptionEnterprise:
      "The top plan for businesses and individual users",
    tierDescriptionIncludesBasicBenefits:
      "Everything in Basic, plus the Pro badge",
    tierDescriptionIncludesProBenefits:
      "Everything in Pro, plus the Ultra badge",
    tierDescriptionReferralLink: "Invite a friend and earn Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Be one of the first accounts in You might like",
    tierDescriptionUserRewardsEligibility:
      "Join user rewards and get on the leaderboard",
    tierDescriptionWhoToFollowPriority: "Show up sooner in Who to Follow",
    tierDescriptionWhoToFollowTopPriority:
      "Be suggested first in Who to Follow",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Top up Lens account",
    upgrade: "Upgrade to {tier}",
    upgradeButton: "Upgrade",
    upgradeDueToday: "due today",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium upgraded successfully"
  },
  search: {
    accounts: "Accounts",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Clear all",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Try searching for people or keywords",
    failedLoadAccounts: "Failed to load accounts",
    failedLoadGroups: "Failed to load communities",
    failedLoadPosts: "Failed to load posts",
    fieldPlaceholder: "People, posts, communities",
    groups: "Communities",
    guestPosts: {
      message: "Log in with a Lens account to search posts on Hey.",
      title: "Log in to search posts"
    },
    lookElsewhere: "It may be one tab over.",
    noAccounts: "No accounts for “{query}”",
    noGroups: "No communities for “{query}”",
    noPosts: "No posts for “{query}”",
    posts: "Posts",
    recentTitle: "Recent searches",
    removeRecent: "Remove {name} from recent searches",
    searchingUsers: "Searching users",
    shortcutCommunity: "Community",
    shortcutStock: "Stock",
    shortcuts: "Shortcuts",
    shortcutTopic: "Topic",
    slowPostsSearch:
      "Searching posts for a common word can take a little while…",
    stockDocumentDescription:
      "Read Hey posts about {symbol} ({name}), a tokenized stock on Base. Trade it and follow posts on Hey.",
    stockDocumentTitle: "{symbol} tokenized stock posts on Hey",
    topicDocumentDescription:
      "Read the latest posts and conversations about #{tag} on Hey, and join in.",
    topicDocumentTitle: "#{tag} posts and discussion on Hey",
    validation: {
      queryMax: "Query should not exceed 100 characters",
      queryMin: "Enter something to search",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Analytics",
    appearance: "Appearance",
    appearanceAutomatic: "Automatic",
    appearanceDark: "Dark",
    appearanceLight: "Light",
    blocked: {
      empty: "You are not blocking any accounts",
      failedToLoad: "Failed to load blocked accounts",
      pageTitle: "Blocked accounts",
      title: "Blocked accounts",
      unblock: "Unblock"
    },
    blockedAccounts: "Blocked accounts",
    common: {
      cancel: "Cancel",
      copied: "Copied to clipboard",
      link: "Link",
      manage: "Manage",
      remove: "Remove",
      revoke: "Revoke",
      save: "Save",
      unlink: "Unlink",
      unmanage: "Unmanage",
      update: "Update"
    },
    developer: "Developer",
    developerPage: {
      accessToken: "Your temporary access token",
      builderToken: "Your temporary builder token",
      clickToCopy: "Copy",
      generateBuilderToken: "Generate builder token",
      pageTitle: "Developer settings",
      refreshToken: "Your temporary refresh token",
      securityWarning:
        "Keep these tokens private. Anyone with them can act on your account.",
      title: "Your temporary access token"
    },
    language: "Language",
    manager: "Manager",
    managerPage: {
      accountNowManaged: "Account shown in your account switcher",
      accountNowUnmanaged: "Account hidden from your account switcher",
      activeSignlessKeyRotationDue:
        "Your silent posting session key is over 30 days old. Remove it here, then renew silent posting when the app prompts you.",
      addingManager: "Adding manager…",
      addManager: "Add manager",
      addManagerModal: "Add Account Manager",
      addressPlaceholder: "{address} or wagmi",
      canSpendFunds: "Can spend funds",
      docsLink: "Read how account managers work",
      emptyManaged: "You are not managing any accounts",
      emptyManagers: "No account managers added",
      emptyUnmanaged: "You have not hidden any accounts",
      failedLoadManaged: "Failed to load managed accounts",
      failedLoadManagers: "Failed to load account managers",
      failedLoadUnmanaged: "Failed to load hidden accounts",
      hideAccount: "Hide",
      lensManagerBadge: "Lens manager",
      managedIntro: "Lens accounts managed by the same owner.",
      managerAccessRotationDue:
        "This manager has not been used for 7 days. Remove it if you no longer need it.",
      managerAdded: "Manager added successfully",
      managerRemoved: "Manager removed successfully",
      managersIntro:
        "Managers are addresses that can post, comment and transact on your behalf. Only add addresses you trust, and do not grant spending permissions you are not comfortable with.",
      managersRemoved: "Removed {count} managers",
      pageTitle: "Manager settings",
      removeSelected: "Remove selected ({count})",
      selectAllManagers: "Select all",
      showAccount: "Show",
      staleSignlessKeyRotationDue:
        "This silent posting session key is over 30 days old and may no longer be in use. Remove it to reduce risk.",
      tabManaged: "Accounts",
      tabManagers: "Managers",
      tabUnmanaged: "Hidden",
      title: "Manager settings",
      unmanagedIntro:
        "Accounts you hid from your account switcher. Showing one puts it back.",
      wrongWalletDescription:
        "You need to switch to correct wallet to manage this account. Please switch to the correct wallet to manage this account.",
      wrongWalletTitle: "Switch to correct wallet"
    },
    monetize: "Super follow",
    monetizePage: {
      amount: "Amount",
      enterValidAmount: "Enter a valid amount",
      pageTitle: "Monetize settings",
      payableIn: "Payable in {symbol}",
      superFollow: "Super follow",
      superFollowDescription:
        "Charge a one-time {symbol} fee for new followers to follow your account.",
      superFollowRemoved: "Super Follow removed",
      superFollowUpdated: "Super Follow updated"
    },
    mutedWords: {
      add: "Add",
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
        "Hear from us when the safety margin on your USDC loan shrinks.",
      loanAlertsFailed: "Could not save this setting. Try again.",
      loanAlertsTitle: "Loan alerts",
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
    personalize: "Personalize",
    personalizePage: {
      accountAddress: "Account Address",
      accountUpdated: "Account updated",
      apply: "Apply",
      avatar: "Avatar",
      bio: "Bio",
      bioPlaceholder: "Tell us something about you",
      cancel: "Cancel",
      changeAvatar: "Change profile photo",
      changeCover: "Change cover",
      cover: "Cover",
      coverOptimalSize: "Optimal cover picture size is",
      cropAvatar: "Crop picture",
      cropCover: "Crop cover picture",
      cropHint: "Drag to reposition",
      dropToUpload: "Drop to upload",
      imageHint:
        "PNG, JPG, GIF or WEBP · up to 20 MB · drag an image onto the photo or cover",
      imageTooLarge: "Images must be 20 MB or smaller",
      imageUnsupported: "Choose a PNG, JPG, GIF or WEBP image",
      imageUploadFailed: "The image couldn't be uploaded. Try again.",
      imageUploading: "Uploading image…",
      location: "Location",
      locationPlaceholder: "Miami…",
      name: "Name",
      namePlaceholder: "Gavin…",
      pageTitle: "Personalize settings",
      removeCover: "Remove cover",
      title: "Personalize",
      unsavedChanges: "You have unsaved changes",
      upload: "Upload",
      validation: {
        bioMax: "Bio should not exceed 260 characters",
        invalidWebsite: "Invalid website",
        locationMax: "Location should not exceed 100 characters",
        nameMax: "Name should not exceed 100 characters",
        nameSymbols: "Account name must not contain restricted symbols",
        xMax: "X handle must not exceed 100 characters"
      },
      website: "Website",
      websitePlaceholder: "https://hooli.com…",
      x: "X",
      xPlaceholder: "gavin…",
      zoom: "Zoom"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Sessions",
    sessionsPage: {
      currentDevice: "This device",
      empty: "You are not logged in on any other devices",
      expiresAt: "Expires at -",
      failedToLoad: "Failed to load sessions",
      lastAccessed: "Last accessed -",
      origin: "Origin -",
      pageTitle: "Sessions settings",
      registered: "Registered -",
      revokeConfirmDescription:
        "This device will be signed out and will need to log in again.",
      revokeConfirmTitle: "Revoke session?",
      revokeCurrentConfirmDescription:
        "This is your active session. Revoking it will sign you out immediately.",
      revoked: "Session revoked",
      title: "Sessions"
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
    title: "Settings",
    username: "Username",
    usernamePage: {
      link: "Link",
      linkConfirm:
        "Are you sure you want to link this username to your account?",
      linkDescription:
        "Link a username to your account to showcase it publicly, allowing others to easily identify and connect with you based on your unique online identity.",
      linkedTo: "Linked to",
      linkHeading: "Link a username",
      linkSuccess: "Linked",
      noUsernames: "No usernames found to link",
      pageTitle: "Username settings",
      title: "Username",
      unlinkDefaultHeading: "Unlink default username",
      unlinkDescription:
        "Unlinking your default username will remove it from your account, preventing others from easily identifying and connecting with you based on your unique online identity.",
      unlinkSuccess: "Unlinked"
    }
  },
  shared: {
    accountPreview: {
      notFound: "No account found"
    },
    alert: {
      block: {
        description: "Are you sure you want to block {username}?",
        success: "Blocked successfully",
        title: "Block Account"
      },
      deletePost: {
        confirm: "Delete",
        description:
          "This can't be undone and it will be removed from your account, the timeline of any accounts that follow you, and from Hey search results.",
        failed: "Failed to delete post",
        success: "Post deleted",
        title: "Delete Post?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Are you sure you want to mute {username}?",
        success: "Muted successfully",
        title: "Mute Account",
        unmuteDescription: "Are you sure you want to unmute {username}?",
        unmuteSuccess: "Unmuted successfully"
      },
      unblock: {
        success: "Unblocked successfully"
      },
      unfollow: {
        description:
          "Their posts will no longer show up in your Following feed.",
        title: "Unfollow @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Other",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Add artist",
      addCover: "Add cover",
      addTitle: "Add title",
      pause: "Pause audio",
      play: "Play audio",
      validation: {
        invalidArtist: "Invalid artist name",
        invalidCover: "Invalid cover image",
        invalidTitle: "Invalid audio title"
      }
    },
    avatarAlt: "Avatar",
    chooseFile: "Choose File",
    error: {
      copied: "Copied",
      copyDetails: "Copy error details",
      description: "Please refresh the page. If it keeps happening, tell us.",
      pageTitle: "Something went wrong",
      refresh: "Refresh",
      reportHint: "Report this error to the Hey team.",
      supportEmail: "support@hey.xyz",
      title: "Something went wrong"
    },
    feed: {
      scrollRestoreFailed: "Couldn't restore scroll position"
    },
    followers: {
      failedToLoad: "Failed to load followers",
      failedToLoadFollowing: "Failed to load following",
      failedToLoadMutual: "Failed to load mutual followers"
    },
    modal: {
      actions: {
        empty: "No actions.",
        failedToLoad: "Failed to load actions"
      },
      deposit: "Deposit",
      dislikes: {
        empty: "No dislikes.",
        failedToLoad: "Failed to load dislikes"
      },
      likes: {
        empty: "No likes.",
        failedToLoad: "Failed to load likes"
      },
      pinPost: "Pin to profile",
      reportAccount: "Report account",
      reportPost: "Report Post",
      reposts: {
        empty: "No reposts.",
        failedToLoad: "Failed to load reposts"
      },
      superFollow: "Super follow"
    },
    notFound: {
      accountMessage:
        "No account uses @{handle}. Check the username and try again.",
      accountSearch: "Find accounts",
      accountTitle: "We couldn't find this account",
      goHome: "Go to home",
      message:
        "The link may be old or mistyped. Search for it, or head back home.",
      pageTitle: "Page not found",
      redirecting: "Taking you to the home page in {seconds} sec",
      title: "This page could not be found"
    },
    notLoggedIn: {
      message: "Log in to continue",
      pageTitle: "Not logged in",
      title: "You're not logged in"
    },
    post: {
      attachmentsPrepareFailed:
        "Something went wrong while preparing attachments",
      attachmentsUploadPartialFailed: "Some attachments failed to upload",
      audioSizeLimit: "Audio size should be less than {maxMb}MB",
      editedSuccess: "Post edited successfully",
      editingFailed: "Post editing failed",
      fileFormatNotAllowed: "File format not allowed.",
      imageSizeLimit: "Image size should be less than {maxMb}MB",
      stillProcessing: "Post is still processing. Please refresh in a moment.",
      uploadFailed: "Something went wrong while uploading",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Video size should be less than {maxMb}MB"
    },
    report: {
      description: "Description",
      descriptionPlaceholder: "Please provide additional details",
      failed: "Failed to report",
      reason: {
        account: {
          impersonation: "Impersonation",
          other: "Other",
          repetitiveSpam: "Repetitive spam"
        },
        post: {
          animalAbuse: "Animal abuse",
          directThreat: "Direct threat",
          fakeEngagement: "Fake engagement",
          harassment: "Harassment",
          hateSpeech: "Hate speech",
          impersonation: "Impersonation",
          manipulationAlgo: "Algorithm manipulation",
          misleading: "Misleading",
          misuseHashtags: "Hashtag misuse",
          nudity: "Nudity",
          offensive: "Offensive",
          repetitive: "Repetitive",
          scam: "Scam",
          selfHarm: "Self-harm",
          somethingElse: "Something else",
          unauthorizedSale: "Unauthorized sale",
          unrelated: "Unrelated",
          violence: "Violence"
        }
      },
      selectType: "Select type",
      submit: "Report",
      successAccount: "Account reported",
      successPost: "Post reported",
      type: "Type",
      validation: {
        commentMax: "Additional comments should not exceed 260 characters"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "No matching users",
      searching: "Searching…"
    },
    signupTitle: "Sign up",
    tip: {
      balance: "Balance:",
      enterValidAmount: "Enter a valid tip amount",
      loginToTip: "Log in to tip",
      submit: "Tip",
      submitAmount: "Tip {amount}",
      submitLabeled: "Tip {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Amount",
      bridgeBaseToLensGho: "Bridge to the Lens network",
      continueAction: "Continue",
      deposit: "Deposit {amount} {symbol}",
      depositSuccessful: "Deposit successful",
      enterValidAmount: "Enter a valid amount",
      insufficientWalletBalance:
        "Insufficient token balance in your connected wallet on Lens.",
      sufficientLensBalance:
        "Your Lens account has enough {symbol} ({balance}). You can continue.",
      topUpAccount: "Top-up your account",
      transferFailed: "Transfer failed"
    },
    ui: {
      search: "Search"
    },
    video: {
      live: "LIVE",
      pause: "Pause video",
      play: "Play video",
      streamOffline: "Stream is offline",
      streamPrivate: "Stream is private"
    },
    wallet: {
      connectOrSwitch: "Connect or switch to the correct wallet"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "This claim adds the +7 HP bonus",
        cardAria: "Open your daily HP card",
        claimableBonusHint: "This claim adds the +7 HP bonus",
        claimableHint: "{remaining} claims to the +7 HP bonus",
        claimableHintOne: "Last claim before the +7 HP bonus",
        claimableTitle: "+{hp} HP is waiting for you",
        claimButton: "Claim +{hp} HP",
        claimedTitle: "+{hp} HP earned",
        claimReady: "Ready to claim",
        completedSubtitle: "A new card starts tomorrow",
        completedTitle: "+{hp} HP · Card complete",
        composeButton: "Create post",
        excludedSubtitle: "This account is excluded from HP rewards.",
        excludedTitle: "Daily HP is unavailable",
        nextClaimIn: "Next claim in {hours}h {minutes}m",
        nextClaimInClock: "New claim in {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "New claim in {minutes}:{seconds}",
        nextHint: "{remaining} claims to the +7 HP bonus",
        notEligibleSubtitle:
          "Post, comment, repost, quote and stock trade: each pays +{hp} HP, up to {max} HP a day",
        notEligibleTitle: "Complete a task today",
        progress: "{progress}/7",
        stampBonus: "Claim 7 bonus",
        stampEmpty: "Claim {step} empty",
        stampFilled: "Claim {step} complete",
        stampNext: "Claim {step} next",
        summary: "{progress}/7 claims, +{hp} HP earned on this card",
        todayTitle: "Today's HP is claimed",
        tomorrowBonus: "Tomorrow +{hp} HP bonus",
        tomorrowReward: "Tomorrow +{hp} HP",
        topUpHint: "New tasks done. Add them to today's claim",
        topUpSubtitle: "Added to today's claim",
        unavailableSubtitle:
          "We'll retry automatically. Try again in a moment.",
        unavailableTitle: "Daily HP is unavailable right now"
      },
      claimedTitle: "Daily +{hp} HP claimed",
      claiming: "Claiming...",
      cta: "Claim +{hp} HP",
      description:
        "Your tasks earned +{hp} HP today. Claim it before 00:00 UTC.",
      error: "Could not claim your HP",
      excludedDescription:
        "This account is excluded from HP rewards, so daily HP is not available.",
      ineligibleDescription:
        "Each task pays +{hp} HP: post, comment, repost, quote and a stock trade. Up to {max} HP a day.",
      maxedTitle: "All tasks done: +{hp} HP today",
      moreTasksHint: "Finish the open tasks for +{hp} HP more",
      resetAt: "Resets at {time}",
      success: "+{hp} HP added to your account",
      tasks: {
        aria: "Today's HP tasks",
        claimed: "Claimed",
        comment: "Comment",
        heading: "Today's tasks",
        post: "Post",
        quote: "Quote",
        ready: "Ready to claim",
        repost: "Repost",
        reward: "+{hp} HP",
        stockTrade: "Trade a stock",
        todo: "Not done yet"
      },
      title: "Daily Hey points",
      todayTotal: "Today {hp}/{max} HP",
      topUpDescription:
        "New tasks earned +{hp} HP more. Add it to today's claim.",
      ultraNudge: "Go Ultra: 2 HP per task, up to 10 HP a day",
      unavailableDescription:
        "Couldn't check your daily HP right now. It will retry automatically."
    },
    julyLeaderboard: {
      cta: "View leaderboard",
      description:
        "Top 20 active Basic, Pro, and Ultra creators who earn the most author shares win monthly GHO rewards. Browse the leaderboard.",
      prize: "Monthly GHO prizes",
      title: "Creator Awards"
    },
    platformStats: {
      posts: "Posts",
      title: "Hey all-time stats",
      views: "Views"
    },
    popularCommunities: {
      memberPlural: "{count} members",
      memberSingular: "{count} member",
      showMore: "See all",
      title: "Popular communities"
    },
    postAuthor: {
      title: "Author"
    },
    premium: {
      description: "Get noticed with your badge, and get your posts seen more.",
      featureBadge:
        "Colored verification badge on profile, posts, and mentions",
      featureSupport: "Support Hey and stand out in every conversation",
      learnMore: "View plans",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Upgrade to Ultra",
        description: "Top placement, 2x daily HP, and the Ultra badge.",
        featureBadge: "Colored Ultra badge on profile, posts, and mentions",
        featureEnterprise: "Ideal for teams and businesses",
        title: "Upgrade to Ultra"
      },
      upgradeLabel: "Upgrade",
      upgradePro: {
        cta: "Upgrade to Pro",
        description: "Show up sooner in Who to Follow.",
        featureBadge: "Colored Pro badge on profile, posts, and mentions",
        title: "Upgrade to Pro"
      }
    },
    searchPlaceholder: "Search",
    socialPayment: {
      description:
        "With Hey Social Payment, comments, reposts, and quotes on your posts are charged in GHO; a share of each fee is credited to you.",
      eyebrow: "Revenue sharing",
      featureComments: "Revenue share from comments, reposts, and quotes",
      featureOnChain:
        "Fees are enforced on-chain under Hey Social Payment rules",
      featureReposts: "Earn from reposts and quotes on your posts",
      learnMore: "Social Payment",
      title: "Earn from your content"
    },
    stockMovers: {
      seeAll: "All stocks",
      title: "Biggest movers today"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in {month} win GHO rewards.",
      title: "Hey user rewards"
    },
    whoToFollow: {
      empty: "No suggestions right now.",
      loadRecommendationsFailed: "Failed to load recommendations",
      loadSuggestionsFailed: "Failed to load suggestions",
      showMore: "See all",
      suggestedForYou: "Suggested for you",
      title: "Who to follow"
    }
  },
  stock: {
    actions: {
      announced: "Announced",
      applied: "Applied",
      dividend: "Cash dividend",
      effectiveDate: "Effective {date}",
      exDate: "Ex-date {date}",
      holderGainDividend:
        "The last dividend was reinvested and added {amount} shares to your position.",
      holderGainSplit: "The split added {amount} shares to your position.",
      note: "Dividends are reinvested automatically after withholding and fees. Your token balance stays the same; each token now stands for more shares.",
      other: "Corporate action",
      paymentDate: "Paid {date}",
      perShare: "{value} per share",
      reverseSplit: "{to}-for-{from} reverse split",
      shareGrowth: "{value} shares per token",
      showAll: "Show all",
      showLess: "Show less",
      split: "{to}-for-{from} stock split",
      title: "Dividends & splits",
      txAria: "View the transaction on BaseScan (opens in a new tab)"
    },
    browse: {
      amount: "{amount} shares",
      assetClassStocks: "Stocks",
      avgCost: "Avg. cost {value}",
      avgCostShort: "Avg",
      balancesLoading: "Reading your balances on Base…",
      breakdownByAssetClass: "By asset class",
      breakdownByStock: "By stock",
      chartNoData: "No chart data",
      contract: "Contract",
      costBasis: "Cost {value}",
      csvExported: "CSV downloaded",
      dayChange: "24h",
      etfCategoryAll: "All ETFs",
      etfCategoryAria: "ETF category",
      etfCategoryCommodities: "Commodities",
      etfCategoryCrypto: "Crypto",
      etfCategoryEquities: "Equities",
      etfCategoryTreasuries: "Treasuries",
      etfEmpty: "No tokenized ETFs match this filter yet.",
      exportCsv: "Export CSV",
      hideAmounts: "Hide amounts",
      howItWorks: "How does it work?",
      introAddFunds: "Add USDC on Base",
      introCompliance: "Not available to US persons.",
      introPointPrice:
        "Each token tracks a real share's price, including splits and dividends.",
      introPointTrade: "Buy and sell with USDC in seconds, right from Hey.",
      introPointWallet: "Tokens sit in your own wallet; Hey never holds them.",
      ledgerTitle: "Positions & CSV",
      marketClosed: "US market closed",
      marketOpen: "US market open",
      othersList: "Others · {count} stocks",
      pnlDownload: "Download",
      pnlNet: "Total PnL",
      pnlPartial:
        "Some shares have no known purchase price (received or bought outside the tracked history), so they are left out.",
      pnlRealized: "From sales",
      pnlShare: "Share PnL card",
      pnlShareDialogTitle: "PnL card",
      pnlShowAmounts: "Show amounts",
      pnlSyncing: "Reading your trade history…",
      pnlUntracked: "Cost unknown for {count}",
      portfolio7d: "7D",
      positionTitle: "Your position",
      rowPnlLabel: "Total",
      sectorAi: "AI & Chips",
      sectorCrypto: "Crypto",
      sectorEnergy: "Energy",
      sectorFinance: "Finance",
      sectorHealthcare: "Healthcare",
      sectorTech: "Tech",
      sortAria: "Sort",
      sortAToZ: "A to Z",
      sortChange: "24h change",
      sortHighFirst: "highest first",
      sortLowFirst: "lowest first",
      sortName: "A–Z",
      sortPnl: "PnL",
      sortPopular: "Popular",
      sortPrice: "Price",
      sortValue: "Value",
      sortZToA: "Z to A",
      tabAll: "All stocks",
      tabEtfs: "ETFs",
      tabPositions: "My positions",
      tabsAria: "Stock list",
      tabTradable: "Buyable on Hey",
      tabWatchlist: "Watchlist",
      tokenInfo: "Token details",
      tradableEmpty:
        "This list is still being prepared. Check back in a minute.",
      unpricedHint:
        "These stocks have no price yet, so they are left out of the total.",
      watchlistAdd: "Add to watchlist",
      watchlistEmpty:
        "Your watchlist is empty. Tap the star on a stock's page to add it.",
      watchlistRemove: "Remove from watchlist"
    },
    detailTitle: "{name} ({symbol}) price and chart",
    empty: "No tokenized stocks are available on Base right now.",
    error: "Couldn't load your stock balances. Try again later.",
    holdings: "Your stock balances (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Loading stock balances…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} unpriced",
    portfolioValue: "Portfolio value",
    premium: {
      above: "On Base it trades {percent} above the share's value",
      below: "On Base it trades {percent} below the share's value",
      hint: "Compares what the token trades for on Base with the price of the stock itself.",
      inLine: "On Base it trades in line with the share's value"
    },
    pricing: "Pricing…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Day range",
      liquidity: "Pool liquidity on Base",
      previousClose: "Previous close",
      source: "Share data: Yahoo Finance. Pool data: GeckoTerminal.",
      title: "Key stats",
      volume: "24h volume on Base",
      yearRange: "52-week range"
    },
    whatIf: {
      amountAria: "Amount",
      note: "Based on past prices. No promise about the future.",
      pickAria: "Pick a company",
      sentence:
        "If you had put {amount} into {name} {period}, today you would have",
      share: "Share",
      title: "What if you had bought?"
    }
  },
  stockLoan: {
    add: "Add",
    addAmount: "Add {amount} {symbol}",
    addHint: "Adding it widens your safety margin",
    borrowNeedsMore: "Add collateral first",
    borrowTab: "Borrow",
    cardFigure: "Against your stocks, up to",
    cardInvite:
      "Put one of these stocks up as collateral and get up to {percent} of its value in USDC. The stock stays yours.",
    cardRate: "{percent} interest a year",
    changed: "Prices or terms just changed. Check the amount again.",
    collateral: "Your collateral",
    collateralAdded: "Collateral added",
    collateralKept:
      "Collateral can't be sold, but it still counts in your portfolio.",
    collateralNote: "{amount} as collateral",
    collateralRemoved: "Shares are back in your wallet",
    collateralTab: "Collateral",
    collateralTag: "collateral",
    connect: "Connect a wallet to continue.",
    done: "Done",
    filter: "Works as collateral",
    freeInPool: "Free in the pool",
    getUsdc: "Get {amount} USDC",
    getUsdcIdle: "Get USDC",
    howCollateral:
      "You put your stock up as collateral. It stays yours and keeps counting in your portfolio.",
    howRepay:
      "Pay back whenever you like, there is no due date. Your stock comes back once the loan is closed.",
    howRisk:
      "Hey keeps you within a safe limit: nothing is sold until your stock has lost about a third of its value. Below that, part of it is sold to cover the loan.",
    howUsdc:
      "USDC is in your wallet within seconds. Interest is {percent} a year and can change.",
    inWallet: "{amount} in your wallet",
    keepsShares: "Stays yours",
    lendAmount: "Deposit {amount} USDC",
    lendBalance: "USDC you lent",
    lendDone: "USDC deposited",
    lendNote:
      "Your USDC is lent to people who put up stocks as collateral. Taking it back needs free USDC in the pool.",
    lendOffer: "Earn on your USDC",
    lendPowered: "Your USDC goes to Aave V4.",
    lendRate: "{percent} a year",
    lendTab: "Deposit",
    loan: "Your USDC loan",
    loanLeft: "Loan left",
    lockedEmpty: "No USDC left to borrow right now",
    lockedFull: "The collateral limit is full",
    lockedPaused: "Paused for now",
    manageCollateral: "Manage collateral",
    marketUnavailable: "The loan terms could not be loaded.",
    needBody:
      "Once you have it, put it up here and get up to {percent} of its value in USDC. The stock stays yours.",
    needMore: "You need a little more {symbol}",
    needOne: "First you need one of these stocks",
    needStock: "First you need some {symbol}",
    netValue: "After your loan {value}",
    noDebt: "Nothing owed",
    noDueDate: "No due date",
    notCollateral: "Not used as collateral",
    noteBody: "Up to {percent} of its value in USDC, without selling",
    noteTitle: "Works as collateral",
    nothingToAdd: "You hold no other stock that works as collateral.",
    offer: "Get USDC without selling",
    overLimit: "The safe limit is {value} USDC.",
    payAmount: "Pay {amount} USDC",
    payIdle: "Repay",
    payOff: "Pay off the loan",
    penalty: "Penalty if sold",
    pickAmount: "Pick an amount",
    pickHint: "Once you pick an amount, this shows how far the price can fall.",
    powered: "The loan comes from Aave V4.",
    priceFrozen:
      "The market is closed and opens {time}. The price can jump then, so leave some room.",
    putUp: "Put up collateral",
    readError: "Your collateral could not be read, so it is missing here.",
    receivedTitle: "USDC is in your wallet",
    removable: "Up to {amount} can leave",
    remove: "Remove",
    removeAmount: "Remove {amount} {symbol}",
    repaid: "Payment received",
    repaidAll: "Your loan is paid off",
    repayTab: "Repay",
    returned: "Back in your wallet",
    safety: "Safety margin",
    safetyFixAdd: "Pay {usdc} USDC or add {amount} {symbol} to be safe again.",
    safetyFixPay: "Pay {usdc} USDC to be safe again.",
    salePrice: "Sale price",
    saleValue: "Sale value",
    sellLocked:
      "{amount} of your shares are collateral. Take them out first to sell them.",
    stateRisk: "At risk",
    stateSafe: "Safe",
    stateWarn: "Watch",
    stepApprove: "Give permission",
    stepBorrow: "Get USDC",
    stepCollateral: "Add collateral",
    stepDone: "Done",
    stepFailed: "This step did not go through. You can safely try again.",
    stepLend: "Deposit USDC",
    stepRepay: "Repay",
    stepUnlend: "Withdraw USDC",
    stepWithdraw: "Take shares back",
    tabsAria: "Loan action",
    takeBack: "Take my shares back",
    takeBackHint: "All collateral, once the loan is closed",
    today: "Today",
    unlendAmount: "Withdraw {amount} USDC",
    unlendDone: "USDC is back in your wallet",
    unlendTab: "Withdraw",
    upTo: "Up to {value}",
    useOther: "Use {symbol} instead",
    willSell:
      "If {symbol} falls {percent}, part of your shares is sold to cover the loan.",
    willSellAll:
      "If your collateral loses {percent} in total, part of it is sold to cover the loan.",
    yearlyInterest: "Yearly interest",
    yearlyInterestVariable: "Yearly interest (variable)",
    yearlyYield: "Yearly yield (variable)",
    youDeposit: "You deposit",
    youPay: "You pay",
    youWithdraw: "You withdraw"
  },
  tokenizedStock: {
    buy: "Buy {symbol}",
    cardAria: "Tokenized stock card for {symbol}",
    cardsLabel: "Stock cards in this post",
    chartLoading: "Loading the price chart.",
    chartSummary: "Price chart for {symbol} over {range}, {from} to {to}",
    chartUnavailable: "There is no price history for this stock yet.",
    complianceLink: "Learn more",
    disclaimer: "Not offered to US persons (Regulation S).",
    lastClose: "Market closed · last close {time}",
    priceUnavailable: "No price yet",
    priceUnavailableBody:
      "No price has been published for {name} yet. It will show here as soon as there is one.",
    range: {
      "1D": "1 day",
      "1M": "1 month",
      "1Y": "1 year",
      "5D": "5 days",
      "5Y": "5 years",
      "6M": "6 months",
      MAX: "Max",
      YTD: "Year to date"
    },
    rangeAria: "Chart range",
    sell: "Sell",
    staleNotice: "This price may be out of date.",
    totalSupply: "Total supply {value}",
    trade: {
      addFunds: "Add {symbol}",
      approvalDoneSwapFailed:
        "The approval went through but the trade didn't. It's safe to try again.",
      balanceLabel: "Balance {value} {symbol}",
      balanceUnavailable: "Balance unavailable",
      bestQuoteLabel: "Best quote",
      buyAria: "Buy {symbol} in Hey on Base",
      buyTab: "Buy",
      cashAssetAria: "Asset to pay or receive with",
      confirmInWallet: "Confirm in your wallet. This can take a moment.",
      connectWallet: "Connect wallet",
      fundingLink: "Add funds on Base",
      insufficientGas: "Keep some ETH on Base to pay the network fee.",
      insufficientToken: "Not enough {symbol} on Base.",
      maxButton: "Max",
      noPriceShort: "Waiting for a price",
      priceImpactLabel: "Price impact",
      progressLabel: "Trade progress",
      quickAmountsAria: "Quick amounts",
      quoteFailed: "No price available for this amount. Try a smaller amount.",
      quoteNoLiquidity: "This stock cannot be bought or sold on Base yet.",
      receiptTitle: "Trade confirmed",
      receiveValueUsd: "≈ {value}",
      sellAria: "Sell {symbol} in Hey on Base",
      sellTab: "Sell",
      shallowPoolNotice:
        "Few of these are traded on Base, so this trade fills {percent} away from the market price. What you get is the amount shown above.",
      shareTrade: "Share",
      sideAria: "Trade side",
      tradingUnavailable: "Trading is unavailable right now.",
      tradingUnavailableShort: "Unavailable",
      transfersPaused: "Trading is paused for this stock.",
      transfersPausedShort: "Paused",
      unitPriceLabel: "Price",
      viewTransaction: "View transaction",
      waitingForPrice:
        "Buying and selling unlock automatically as soon as a price is published.",
      youPay: "You pay",
      youReceive: "You receive"
    },
    updatedAt: "Last updated {time}"
  },
  wallet: {
    activity: {
      empty: "No payments yet. Your first post can change that.",
      loadError: "Couldn't load earnings. Try again later.",
      loadMore: "Show earlier days",
      retry: "Try again",
      viewOnExplorer: "View on explorer"
    },
    addressCopied: "Lens account address copied",
    addressCopyFailed: "Failed to copy address",
    balance: "Balance",
    bridge: "Bridge",
    bridgeNote: "Other networks",
    copyAddressLabel: "Copy Lens account address",
    deposit: {
      title: "Deposit"
    },
    depositNote: "Add money",
    earnings: "Your earnings",
    earningsNote: "You earn when people like, reply to and repost your posts.",
    lastWeek: "Last 7 days",
    lensAccount: "Lens account",
    lensOnly: "Only send to it on the Lens network.",
    notLoggedIn: {
      pageTitle: "Wallet"
    },
    paymentCount: "{count} payments",
    paymentCountOne: "{count} payment",
    payments: "Payments",
    showAllPayments: "Show all {count}",
    stocksNote: "Buy, sell, and borrow against them",
    title: "Wallet",
    withdraw: {
      amountExceedsBalance: "Amount exceeds balance",
      available: "Available: {amount} {symbol}",
      connectOwnerHint: "Connect the wallet that owns this Lens account",
      insufficientFunds: "Insufficient funds",
      kept: "Kept for network fees",
      title: "Withdraw",
      withdrawalFailed: "Withdrawal failed",
      withdrawalSuccessful: "Withdrawal successful"
    },
    withdrawNote: "To your wallet"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Would you like to receive notifications for likes, comments, follows, and tips while Hey is closed?",
    promptTitle: "Turn on notifications?"
  }
};

export default en;
