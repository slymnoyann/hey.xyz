import type en from "./en";

const ta: typeof en = {
  account: {
    accountOfAria: "{name} இன் கணக்கு",
    blockedByMe: "நீங்கள் {username} ஐத் தடுத்துள்ளீர்கள்",
    blockedMe: "{username} உங்களைத் தடுத்துள்ளார்",
    deleted: "கணக்கு நீக்கப்பட்டது",
    deletedAccountName: "நீக்கப்பட்ட கணக்கு",
    editAccount: "கணக்கைத் திருத்து",
    editAccountShort: "கணக்கைத் திருத்து",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "@{name}-ஐப் பின்தொடர Hey-இல் சேருங்கள்",
        message: "அவர்களின் புதிய பதிவுகளை உங்கள் ஊட்டத்தில் காணப் பின்தொடருங்கள்.",
        title: "பதிவுகள்"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "இந்த கணக்கின் இடுகைகளைத் தேடு",
      searchEmpty: "பொருந்தும் இடுகைகள் இல்லை",
      searchPlaceholder: "இடுகைகளைத் தேடு"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} மற்றும் மேலும் {count}",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "பின்தொடர்கிறார்",
    followShort: "பின்தொடர்",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "நிறுவிய சமூகங்கள்"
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
    otherLensAccounts: "பிற Lens கணக்குகள்",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "மேம்படுத்து",
    sendGiftUltra: "Ultra பரிசு அனுப்பு",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "மற்றும்",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "மூடு",
      comments: "கருத்துகள்",
      detailsIntro:
        "இந்த இருப்புகள் பிளாக்செயினில் குவிகின்றன, மற்றவர்கள் அந்த உள்ளடக்கத்தில் கட்டண நடவடிக்கைகளைப் பயன்படுத்தும்போது, உதாரணமாக",
      detailsOutro:
        ", பயன்பாட்டில் உள்ளமைக்கப்பட்டபடி. எண்ணிக்கைகள் நெறிமுறையிலிருந்து படிக்கப்படுகின்றன மற்றும் தகவல் நோக்கங்களுக்கானவை; அவை உங்கள் இணைக்கப்பட்ட பணப்பையில் உள்ள நிதிகளைக் குறிக்கவில்லை.",
      openEarningsAria: "சமூக கட்டண வருவாயின் விளக்கத்தைத் திற",
      openPostEarningsAria: "இந்த இடுகைக்கான சமூக கட்டண வருவாயின் விளக்கத்தைத் திற",
      postSummaryOther:
        "இந்த இடுகையின் ஆசிரியர் Hey இல் இந்த வெளியீட்டிற்கான சமூக கட்டண கட்டணங்களிலிருந்து {amount} சேகரித்துள்ளார்.",
      postSummaryOwner:
        "Hey இல் சமூக கட்டண கட்டணங்களிலிருந்து இந்த இடுகையில் நீங்கள் {amount} சம்பாதித்துள்ளீர்கள்.",
      quotes: "மேற்கோள் இடுகைகள்",
      reposts: "மீள்பதிவுகள் (கண்ணாடிகள்)",
      summaryOther:
        "இந்த கணக்கு அதன் வெளியீடுகளுடன் தொடர்புடைய சமூக கட்டண கட்டணங்களிலிருந்து Hey இல் மொத்தம் {amount} சம்பாதித்துள்ளது.",
      summaryOwner:
        "உங்கள் வெளியீடுகளுடன் தொடர்புடைய சமூக கட்டண கட்டணங்களிலிருந்து Hey இல் நீங்கள் மொத்தம் {amount} சம்பாதித்துள்ளீர்கள்.",
      title: "சமூக கட்டண வருவாய்",
      tooltip:
        "சமூக கட்டண கட்டணங்களிலிருந்து மொத்த {symbol} ({amount}). விவரங்களுக்கு கிளிக் செய்யவும்."
    },
    superFollowShort: "சூப்பர் பின்தொடர்",
    unfollow: "பின்தொடர்வதை நிறுத்து",
    unfollowShort: "பின்தொடர்வதை நிறுத்து",
    viewCover: "கவர் படத்தைக் காட்டு"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "கணக்குகளை பின்னர் சுயவிவர மெனுவில் மாற்றலாம்.",
    chooseAccountTitle: "எந்தக் கணக்கில் உள்நுழைய விரும்புகிறீர்கள்?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "இந்தப் பதிவைச் சேமிக்க Hey-இல் சேருங்கள்",
      commentTitle: "இந்தப் பதிவுக்குப் பதிலளிக்க Hey-இல் சேருங்கள்",
      followTitle: "@{name}-ஐப் பின்தொடர Hey-இல் சேருங்கள்",
      likeTitle: "இந்தப் பதிவை விரும்ப Hey-இல் சேருங்கள்",
      postTitle: "பதிவிட Hey-இல் சேருங்கள்",
      quoteTitle: "இந்தப் பதிவை மேற்கோள் காட்ட Hey-இல் சேருங்கள்",
      repostTitle: "இதை மறுபதிவிட Hey-இல் சேருங்கள்",
      tipTitle: "நுனைப்பணம் அனுப்ப Hey-இல் சேருங்கள்",
      willFinish: "உள்நுழையுங்கள், நாங்கள் அதை முடித்துத் தருகிறோம்."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "ஏற்கனவே கணக்கு உள்ளதா? உள்நுழைக",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} உங்களுடையதாகலாம்",
      backToUsername: "Back to username",
      checking: "சரிபார்க்கிறது…",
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
      requirements: "இலவசம் · வாலட் தேவை · சுமார் ஒரு நிமிடம்",
      stepDone: "முடிந்தது",
      stepUsername: "பயனர் பெயர்",
      stepWallet: "வாலட்",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "இவற்றில் ஒன்றை முயற்சி செய்:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} எழுத்துகள், சிறிய எழுத்துகள், எண்கள் மற்றும் அடிக்கோடுகள்",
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
      cancelRequest: "ரத்துசெய்",
      confirmBody: "அங்கீகரித்த பிறகு Hey-க்குத் திரும்பவும். மீதம் தானாகவே முடியும்.",
      confirmTitle: "{name} இல் உறுதிப்படுத்தவும்",
      metaMaskBrowser: "MetaMask உலாவியில் திற",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "{name} திற",
      sendingTitle: "உங்கள் வாலட்டிற்குக் கோரிக்கை அனுப்பப்படுகிறது…",
      walletApp: "வாலட்",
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
      breadcrumb: "வழித்தடம்",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "இடுகை உருவாக்கியைத் திறக்கும்",
      dismiss: "நிராகரி",
      imageCredit: "படக் கடன்",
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
      superFollow: "சூப்பர் பின்தொடர்",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "இந்த உலாவியில் கிளிப்போர்டு கிடைக்கவில்லை",
    conjunction: {
      and: "and"
    },
    copyFailed: "நகலெடுக்க முடியவில்லை",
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
      appNeedsRefresh: "இந்தப் பக்கத்தில் சிக்கல் ஏற்பட்டது. தொடர புதுப்பிக்கவும்.",
      chainSerializerUnavailable: "சங்கிலி பரிவர்த்தனை serializer கிடைக்கவில்லை",
      checkConnection: "இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
      gmNotSupportedOnNetwork: "இந்த நெட்வொர்க்கில் GM ஆதரிக்கப்படவில்லை.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "சரியான வாலட் முகவரியை உள்ளிடவும்.",
      invalidSessionSigner: "தவறான அமர்வு கையொப்பமிடும் முகவரி",
      signlessSessionMissing:
        "அமைதியான பதிவின் அமர்வு விசை இல்லை. தொடர அமைப்பை முடிக்கவும்.",
      signlessSessionNotRegistered:
        "அமைதியான பதிவின் அமர்வு விசை கணக்கு மேலாளராக பதிவு செய்யப்படவில்லை.",
      signlessSessionUnhealthy:
        "அமைதியான பதிவு முழுமையாக அமைக்கப்படவில்லை. தொடர அமைப்பை முடிக்கவும்.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "சேவை தற்காலிகமாக கிடைக்கவில்லை. சிறிது நேரத்திற்குப் பிறகு மீண்டும் முயற்சிக்கவும்.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "ஆதரிக்கப்படாத சங்கிலி",
      uploadToIpfsFailed: "IPFS-க்கு பதிவேற்றம் தோல்வியடைந்தது",
      walletAccountRequired: "Wallet கணக்கு தேவை",
      walletNotConnected: "Wallet இணைக்கப்படவில்லை"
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
        "Hey என்பது அனுமதியற்ற ஆன்செயின் சமூக வரைபடத்தில் பயனர்கள் இடுகையிட்டு, தொடர்புகொண்டு, சமூகக் கொடுப்பனவுகளால் சம்பாதிக்கும் பரவலாக்கப்பட்ட சமூக ஊடகச் செயலி.",
      defaultTitle: "Hey - பரவலாக்கப்பட்ட சமூக ஊடகம்"
    },
    network: {
      backOnline: "மீண்டும் ஆன்லைனில். புதுப்பிக்கிறது…",
      offline: "நீங்கள் ஆஃப்லைனில் உள்ளீர்கள். இணைப்பு திரும்பியதும் ஊட்டங்கள் புதுப்பிக்கப்படும்."
    },
    reels: {
      backToStart: "தொடக்கத்திற்குச் செல்",
      commentsTitle: "கருத்துகள்",
      hideControls: "கட்டுப்பாடுகளை மறை",
      loadingMore: "மேலும் ஏற்றுகிறது…",
      loadMoreComments: "மேலும் கருத்துகளை ஏற்று",
      open: "ரீல்ஸைத் திற",
      playbackSpeed: "இயக்க வேகம்",
      resetZoom: "மீட்டமை",
      showControls: "கட்டுப்பாடுகளைக் காட்டு",
      swipeUpHint: "அடுத்ததற்கு மேலே ஸ்வைப் செய்யவும்",
      title: "Reels",
      unmute: "ஒலியை இயக்கு",
      videoLoadFailed: "வீடியோவை ஏற்ற முடியவில்லை",
      writeReply: "பதில் எழுதவும்…"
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
        "இந்தத் தாவலைத் திறந்து வைத்திருங்கள். சிறிது காத்திருந்து மீண்டும் முயற்சி என்பதைத் தட்டவும்.",
      noActiveConnection: "செயலில் உள்ள பணப்பை இணைப்பு கிடைக்கவில்லை.",
      socialPaymentDisconnected: "கட்டணப் படி முடிக்கப்படவில்லை. மீண்டும் முயற்சிக்கவும்."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "பின்தொடரக்கூடிய உறுப்பினர்களைக் கண்டறியுங்கள்.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "எம்பெட் குறியீடு நகலெடுக்கப்பட்டது!",
    codeHeading: "எம்பெட் குறியீடு",
    copyCode: "குறியீட்டை நகலெடு",
    intro:
      "இலகுரக விட்ஜெட் மூலம் பொது Hey இடுகைகளை உங்கள் தளத்தில் உட்பொதியுங்கள். முன்னோட்டத்திற்கு கீழே இடுகை இணைப்பை ஒட்டவும் அல்லது பகிர் மெனுவிலிருந்து எம்பெட் குறியீட்டை நகலெடுக்கவும்.",
    linkDefaultHint:
      "இன்னும் இணைப்பு இல்லை, எனவே இயல்புநிலை எடுத்துக்காட்டு இடுகை காட்டப்படுகிறது.",
    linkHeading: "இடுகை இணைப்பு",
    linkInvalid: "செல்லுபடியாகும் hey.xyz இடுகை இணைப்பை ஒட்டவும்.",
    linkLabel: "Hey இடுகை URL",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "பொது மற்றும் கட்டுப்பாடற்ற இடுகைகளை மட்டுமே உட்பொதியலாம். நீக்கப்பட்ட அல்லது பின்தொடர்பவர்களுக்கு மட்டும் உள்ள இடுகைகள் கிடைக்காத நிலையைக் காட்டும்.",
    pageTitle: "இடுகைகளை உட்பொதியுங்கள்",
    previewHeading: "முன்னோட்டம்",
    title: "இடுகைகளை உட்பொதியுங்கள்"
  },
  experience: {
    authors: "7 நாட்களில் எழுதியவர்கள்",
    checkStatus: "நிலையைச் சரிபார்",
    dailyIncluded:
      "தினமும் பெற்ற HP கணக்கில் சேரும். ஏழாவது முத்திரைக்கு Ultra உட்பட அனைவருக்கும் ஒருமுறை 7 HP கிடைக்கும்.",
    discuss: "உரையாடல்கள்",
    eligible:
      "HP அடிப்படையில் முதல் {rank} செயலில் உள்ள உறுப்பினர்கள் ({tiers}) GHO பெறுவர்.",
    finished: "முடிந்தது",
    hpSplit: "பணிகள் +{earned} HP · பெற்றது {taskHp} HP · பெறலாம் {claimable} HP",
    interests: "3 விருப்பங்கள் வரை தேர்வு செய்யவும்",
    invalidSlippage:
      "0 ஐ விட அதிகமாகவும் 100% ஐ விடக் குறைவாகவும் உள்ளிடவும் (2 தசம இடங்கள் வரை)",
    joinHint: "உள்நுழைந்து விதிகளைப் படித்து சேர்வதை உறுதிப்படுத்தவும்.",
    latest: "கடைசிச் செயல்பாடு",
    skip: "தவிர்",
    today: "இன்று +{total} HP",
    tomorrowCap: "நாளை பணிகளில் அதிகபட்சம் {max} HP",
    unconfirmed: "உறுதியாகவில்லை. மீண்டும் அனுப்பும் முன் நிலையைச் சரிபார்க்கவும்."
  },
  footer: {
    developer: "டெவலப்பர்",
    embed: "உட்பொதி",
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
      changePhoto: "சமூகப் படத்தை மாற்று",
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
      dismiss: "மூடு",
      title: "Hey-இல் சேருங்கள்"
    },
    composer: {
      cta: "Hey-இல் சேருங்கள்",
      description: "உங்கள் எண்ணங்களைப் பகிருங்கள், விரும்பி பதிலளியுங்கள்.",
      title: "என்ன நடக்கிறது?"
    },
    connectPrompt:
      "பின்தொடர யார் இருக்கிறார்கள் எனப் பாருங்கள். பின்தொடர் என்பதைத் தட்டி Hey-இல் இணைந்து உங்கள் ஊட்டத்தை உருவாக்குங்கள்.",
    followProfile: "Hey-இல் சேர்ந்து @{name}-ஐப் பின்தொடருங்கள்",
    join: {
      description: "விரும்பி, பதிலளித்து, உங்கள் பதிவுகளில் GHO சம்பாதியுங்கள்.",
      login: "உள்நுழை",
      signup: "கணக்கை உருவாக்கு",
      title: "Hey-இல் சேருங்கள்"
    },
    loggedOut: "நீங்கள் வெளியேறிவிட்டீர்கள்.",
    replyPrompt: "பதிலளிக்க உள்நுழையுங்கள்",
    walls: {
      analytics: {
        points:
          "உங்கள் இடுகைகள் எத்தனை முறை பார்க்கப்பட்டன என்று பாருங்கள் · சிறந்த நாள் மற்றும் நேரத்தைக் கண்டறியுங்கள் · உங்கள் ஈடுபாட்டைக் கண்காணியுங்கள்",
        title: "உங்கள் பகுப்பாய்வைப் பார்க்க Hey-இல் சேருங்கள்"
      },
      bookmarks: {
        points:
          "பதிவுகளைப் பின்னர் சேமிக்கவும் · தனிப்பட்டதாக வைத்திருங்கள் · எந்தச் சாதனத்திலும் படியுங்கள்",
        title: "Hey-இல் சேர்ந்து உங்கள் சேமிப்புகளைப் பாருங்கள்"
      },
      groups: {
        points:
          "சமூகங்களை ஒரே இடத்தில் · உறுப்பினர்களுக்கு இடுங்கள் · குழுவை நிர்வகியுங்கள்",
        title: "உங்கள் சமூகங்களைப் பார்க்க Hey-இல் சேருங்கள்"
      },
      notifications: {
        points:
          "யார் விரும்பினர், பதிலளித்தனர் எனப் பாருங்கள் · புதிய பின்தொடர்பவர்களை மீண்டும் பின்தொடருங்கள் · நுனைப்பணத்தைத் தவறவிடாதீர்கள்",
        title: "Hey-இல் சேர்ந்து உங்கள் அறிவிப்புகளைப் பாருங்கள்"
      },
      settings: {
        points:
          "யார் பதிலளிக்கலாம் என்பதைக் கட்டுப்படுத்துங்கள் · சொற்கள் மற்றும் கணக்குகளை முடக்குங்கள் · வாலட்டை நிர்வகியுங்கள்",
        title: "Hey-இல் சேர்ந்து உங்கள் அமைப்புகளைத் திறங்கள்"
      },
      wallet: {
        points:
          "உங்கள் GHO இருப்பைப் பாருங்கள் · வருவாயைப் பின்தொடருங்கள் · வைப்பு மற்றும் எடுப்பு",
        title: "Hey-இல் சேர்ந்து உங்கள் வாலட்டைத் திறங்கள்"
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
        none: "எச்சரிக்கை இல்லை",
        noneDescription: "இந்த இடுகையை ஊட்டங்களில் வழக்கம்போலக் காட்டு",
        nsfw: "NSFW",
        nsfwDescription: "வயதுவந்தோர் அல்லது பணிக்குப் பொருந்தாத உள்ளடக்கம்",
        sensitive: "உணர்ச்சிகரமான",
        sensitiveDescription: "அதிர்ச்சி தரக்கூடிய அல்லது உணர்ச்சிகரமான பொருள்",
        spoiler: "ஸ்பாய்லர்",
        spoilerDescription: "கதை அல்லது ஆச்சரிய விவரங்களை வெளிப்படுத்துகிறது",
        title: "உள்ளடக்க எச்சரிக்கை",
        toolbar: "உள்ளடக்க எச்சரிக்கை"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "வரைவு சேமிக்கப்பட்டது",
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
        toggle: "உரை வடிவமைப்பு"
      },
      gif: "GIF",
      gifEmpty: "GIFகள் இல்லை",
      gifError: "GIFகளை ஏற்ற முடியவில்லை",
      gifPopular: "பிரபலமானவை",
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
        thread: "தொடர்",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "உறுதிப்படுத்துகிறது…",
        countdownHoursMinutes: "{hours}மணி {minutes}நிமி",
        countdownMinutes: "{minutes}நிமி",
        deploy: "Deploy",
        deployConfirmed: "Deploy பரிவர்த்தனை உறுதிப்படுத்தப்பட்டது.",
        deployOnly: "Deploy மட்டும்",
        deployOnNetwork: "{network}-இல் deploy",
        deployOnNetworkAria: "{network}-இல் deploy",
        empty: "No networks found",
        gmConfirmed: "GM பரிவர்த்தனை உறுதிப்படுத்தப்பட்டது.",
        gmInCountdown: "{countdown}-இல் GM",
        gmOnNetwork: "{network}-இல் GM",
        menuLabel: "GM அட்டை",
        networkLogoAlt: "{network} லோகோ",
        nextGmIn: "அடுத்த GM {countdown}",
        notSupportedOnNetwork: "இந்த நெட்வொர்க்கில் GM ஆதரிக்கப்படவில்லை.",
        poweredBy: "OnchainGM மூலம் இயக்கப்படுகிறது",
        ready: "தயார்",
        sayGm: "GM",
        sayGmOnNetworkAria: "{network}-இல் GM சொல்லுங்கள்",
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
        toolbar: "இடுகை விருப்பங்கள்"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "மேற்கோளாக மாற்று",
      quoteInsteadHint: "கருத்தில் மேற்கோள் காட்ட முடியாது",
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
      saveDraft: "வரைவைச் சேமி",
      saveDraftFailed:
        "வரைவைச் சேமிக்க முடியவில்லை. மூடுவதற்கு முன் உங்கள் உரையை நகலெடுக்கவும்.",
      saveDraftMediaMessage:
        "நீங்கள் திரும்பும்போது உங்கள் உரை இங்கே இருக்கும். படங்கள், வீடியோக்கள் மற்றும் பிற இணைப்புகள் சேமிக்கப்படாது.",
      saveDraftMessage:
        "நீங்கள் திரும்பும்போது உங்கள் உரை இங்கே இருக்கும். வாக்கெடுப்பு போன்றவை சேமிக்கப்படாது.",
      saveDraftTitle: "வரைவைச் சேமிக்கவா?",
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
        empty: "பொருந்தும் பங்குகள் இல்லை",
        error: "பங்குகளை ஏற்ற முடியவில்லை",
        hint: "உங்கள் இடுகையில் அட்டையைச் சேர்க்க ஒரு பங்கைத் தேர்ந்தெடுக்கவும்",
        search: "பங்குகளைத் தேடு…",
        title: "பங்கு சேர்",
        toolbar: "பங்கு சேர்"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "பதிவு கருவிப்பட்டி",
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
      allPostsShort: "அனைத்து இடுகைகள்",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria: "அதே புதுப்பிப்பைப் பகிர்ந்த மற்ற கணக்குகளைக் காட்டு",
      duplicateContentShared: "அதே புதுப்பிப்பைப் பகிர்ந்தனர்",
      duplicateContentShowLess: "குறைவாகக் காட்டு",
      duplicateContentShowMore: "+{count} பேர் மேலும்",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "இன்னும் இடுகைகள் இல்லை.",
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
      highlightsShort: "கண்டுபிடி",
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
      pinnedAllPosts: "அனைத்து இடுகைகள்",
      pinnedAllPostsAria: "முகப்பு ஊட்டப் பட்டியில் அனைத்து Hey இடுகைகளையும் காட்டு",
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
        title: "உங்களுக்கு விருப்பமான குழுவில் சேர்ந்து உங்கள் ஃபீடை உருவாக்குங்கள்",
        titleJoined: "Communities you've joined"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "புகைப்படம் சேர்",
      allDone: "எல்லாம் தயார்",
      allDoneBody: "உங்கள் முகப்பு ஊட்டம் தயார். Hey-ஐ அனுபவியுங்கள்!",
      continue: "தொடர்க",
      dismiss: "தொடக்கப் படிகளை மறை",
      done: "முடிந்தது",
      firstPost: "உங்கள் முதல் பதிவைப் பகிருங்கள்",
      follow: "3 பேரைப் பின்தொடருங்கள்",
      goToFeed: "என் ஊட்டத்திற்குச் செல்",
      joinGroup: "ஒரு சமூகத்தில் சேருங்கள்",
      profile: "சுயவிவரப் படம் மற்றும் விவரம் சேர்க்கவும்",
      subtitle: "உங்கள் முகப்பை உங்களுக்கானதாக்க சில படிகள்.",
      title: "Hey-இல் தொடங்குங்கள்"
    },
    guestFeed: {
      message: "விரும்பி, பதிலளித்து, சம்பாதிக்கத் தொடங்குங்கள்.",
      title: "Hey-இல் சேருங்கள்"
    },
    hero: {
      subtitle: "Hey என்பது ஒரு பரவலாக்கப்பட்ட, அனுமதியில்லாத சமூக ஊடக தளம்.",
      subtitleSecond: "உங்கள் உள்ளடக்கத்திலிருந்து உடனே சம்பாதிக்கத் தொடங்குங்கள்.",
      title: "Hey க்கு வரவேற்கிறோம்"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "புதிய இடுகைகளை ஏற்றுகிறது",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ புதிய இடுகைகள்",
    newPostsPlural: "{count} புதிய இடுகைகள்",
    newPostsShowAria: "{label} காட்டு",
    newPostsSingular: "1 புதிய இடுகை",
    noPostsFound: "பதிவுகள் எதுவும் கிடைக்கவில்லை!",
    noPostsYet: "இன்னும் இடுகைகள் இல்லை!",
    pullToRefresh: {
      pull: "புதுப்பிக்க இழுக்கவும்",
      refreshing: "புதுப்பிக்கிறது…"
    },
    socialPaymentFeeCheckUnavailable:
      "சமூகக் கட்டணச் செயல் சரிபார்ப்பு தற்காலிகமாகக் கிடைக்கவில்லை. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
    socialPaymentFeeFilterUnavailable:
      "சங்கிலித்தளத்தில் சமூகக் கட்டணச் செயல்களைச் சரிபார்க்க முடியவில்லை. சங்கிலி இணைப்பு கிடைக்கும் வரை இடுகைகளும் கருத்துகளும் மறைக்கப்படும்.",
    suggested: {
      empty: "பரிந்துரைகள் இல்லை"
    }
  },
  installApp: {
    action: "செயலியை நிறுவு",
    gotIt: "சரி",
    stepAdd:
      "“முகப்புத் திரையில் சேர்” என்பதைத் தேர்ந்தெடுத்து, அங்கிருந்து Hey-ஐத் திறக்கவும்",
    stepMenu: "உலாவி மெனுவைத் திறக்கவும்",
    stepShare: "உலாவியில் பகிர் ஐகானைத் தட்டவும்",
    stepsSubtitle: "இரண்டு தட்டலில் Hey உங்கள் மற்ற செயலிகளுடன் இருக்கும்.",
    stepsTitle: "முகப்புத் திரையில் சேர்",
    subtitle: "முகப்புத் திரையிலிருந்தே வேகமாகவும் சீராகவும்.",
    title: "உங்கள் போனில் Hey-ஐ நிறுவுங்கள்"
  },
  language: {
    chinese: "சீனம்",
    description: "Hey இல் பயன்படுத்த விரும்பும் மொழியைத் தேர்ந்தெடுக்கவும்.",
    english: "ஆங்கிலம்",
    french: "பிரெஞ்சு",
    german: "ஜெர்மன்",
    indonesian: "இந்தோனேசியம்",
    japanese: "ஜப்பானியம்",
    malay: "மலாய்",
    russian: "ரஷ்யன்",
    spanish: "ஸ்பானிஷ்",
    tamil: "தமிழ்",
    title: "மொழி",
    translation: {
      autoTranslate: "இடுகைகளைத் தானாக மொழிபெயர்",
      autoTranslateHint: "உங்கள் ஊட்டத்தில் பிற மொழி பதிவுகளை தானாக மொழிபெயர்க்கும்.",
      neverTranslateFrom: "இதிலிருந்து ஒருபோதும் மொழிபெயர்க்க வேண்டாம்",
      neverTranslateFromHint:
        "தேர்ந்தெடுத்த மொழி பதிவுகளை எப்போதும் மொழிபெயர்க்காமல் வைத்திருக்கும்.",
      off: "முடக்கு",
      skipKnownLanguages: "உலாவி மொழிகளைத் தவிர்",
      skipKnownLanguagesHint:
        "உங்கள் உலாவி அறிந்த மொழிகளுக்கு தானியங்கி மொழிபெயர்ப்பைத் தவிர்க்கும்.",
      title: "இடுகை மொழிபெயர்ப்பு"
    },
    turkish: "துருக்கியம்",
    ukrainian: "உக்ரைனியன்",
    vietnamese: "வியட்நாமியம்"
  },
  lifi: {
    allChains: "அனைத்து நெட்வொர்க்குகள்",
    approving:
      "இந்த வழி உங்கள் {symbol}-ஐப் பயன்படுத்த அனுமதிக்கவும். இன்னும் எதுவும் செல்லவில்லை.",
    arrivedNotice: "உங்கள் பரிமாற்றம் வந்து சேர்ந்தது",
    back: "பின்செல்",
    balance: "இருப்பு {amount}",
    balanceFailed: "இருப்பு கிடைக்கவில்லை",
    basePageDescription:
      "Base: பாலமும் பரிமாற்றமும் Base-இல் ETH-ஐ USDC-ஆக மாற்றும். உறுதிப்படுத்தும் முன் Hey நேரடி விலையைக் காட்டும்.",
    bestOf: "{count}-ல் சிறந்தது",
    carriers: "யாரிடம் கேட்க வேண்டும்?",
    carriersHint:
      "அணைத்தவர்களிடம் விலை கேட்கப்படாது. அதிகம் பேரிடம் கேட்டால் விலை சிறப்பாக இருக்கும்.",
    checkAmount: "அளவைச் சரிபார்க்கவும்",
    checkRecipient: "பெறுநரைச் சரிபார்க்கவும்",
    checkWallet: "நீங்கள் உறுதிப்படுத்தியதும் உடனே புறப்படும்.",
    completedNote: "உங்கள் பணம் சேர்ந்துவிட்டது.",
    connectWallet: "பணப்பையை இணை",
    cost: "செலவு",
    costCarrier: "கொண்டு செல்லும் கட்டணம்",
    costMixed: "கட்டணமும் விலையும்",
    costNetwork: "நெட்வொர்க் கட்டணம்",
    costPrice: "விலை வித்தியாசம்",
    custom: "வேறு",
    declined: "வாலெட்டில் அனுமதிக்கப்படவில்லை. எதுவும் அனுப்பப்படவில்லை.",
    duration: "வந்து சேரும் நேரம்",
    dustHidden: "{count} சிறிய இருப்புகள் மறைக்கப்பட்டன",
    elsewhere: "மற்ற நெட்வொர்க்குகளில்",
    emptySearch: "அந்த தேடலுக்கு பொருந்தும் டோக்கன் இல்லை.",
    enterAmount: "தொகையை உள்ளிடவும்",
    exchangeFrom: "எதை அனுப்புகிறீர்கள்?",
    exchangeTab: "பாலம் & மாற்று",
    exchangeTo: "எதைப் பெற விரும்புகிறீர்கள்?",
    factFeeBody:
      "நெட்வொர்க்குக்கும் பணத்தை எடுத்துச் செல்பவருக்கும் மட்டுமே செலுத்துகிறீர்கள். அனுப்பும் முன்பே செலவு தெரியும்.",
    factFeeTitle: "Hey கட்டணம் வாங்காது",
    factFriendBody:
      "Lens-ல் Hey பெயர் போதும். மற்ற நெட்வொர்க்குகளில் வாலெட் முகவரியை ஒட்டுங்கள்.",
    factFriendTitle: "நண்பருக்கும் அனுப்பலாம்",
    factPriceBody:
      "LI.FI, Relay, Across, Gas.zip ஆகியவற்றிடம் ஒரே நேரத்தில் கேட்கப்படும். உங்களுக்கு அதிகம் தருவது முதலில் வரும்.",
    factPriceTitle: "சிறந்த விலை தானாகக் கிடைக்கும்",
    factWalletBody:
      "Hey உங்கள் வாலெட்டை அணுக முடியாது. நீங்கள் அங்கு உறுதிப்படுத்தும் வரை எதுவும் செல்லாது.",
    factWalletTitle: "உங்கள் பணம் உங்கள் கையில்",
    failedNote: "பரிவர்த்தனை நிறைவேறவில்லை. மீண்டும் முயலும் முன் இருப்பைச் சரிபார்க்கவும்.",
    feeFree: "இல்லை",
    from: "அனுப்புவது",
    gasEach: "தலா",
    gasEmpty: "காலி",
    gasForEach: "தலா {amount}",
    gasIntro: "கட்டணத்துக்கான பணத்தை ஒரே முறையில் பல நெட்வொர்க்குகளுக்கு அனுப்புங்கள்.",
    gasOut: "இப்போது இல்லை",
    gasReserveRequired:
      "நெட்வொர்க் கட்டணத்திற்குச் சிறிது {symbol} வைத்திருக்கவும். {amount} வரை அனுப்பலாம்.",
    gasTab: "கேஸ்",
    gasWhere: "எந்த நெட்வொர்க்குகள்?",
    heyFee: "Hey கட்டணம்",
    hideBalances: "இருப்பை மறை",
    hideDust: "சிறிய இருப்புகளை மறை",
    highImpact: "{amount} ({percent}) குறையும் என்பதை ஏற்கிறேன்.",
    history: "உங்கள் பரிமாற்றங்கள்",
    historyClear: "வரலாற்றை அழி",
    historyEmpty: "இன்னும் பரிமாற்றங்கள் இல்லை",
    historyEmptyHint:
      "முதல் பரிமாற்றம் இங்கே தோன்றும். பக்கத்தை மூடினாலும் இங்கே பின்தொடரலாம்.",
    historyNote: "இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்.",
    howItWorks: "இது எப்படி வேலை செய்கிறது",
    indexPageDescription:
      "Hey-இல் பாலமும் பரிமாற்றமும் Base ETH-ஐ வேறு வலையின் எரிவாயு டோக்கனுக்கு அனுப்பும். Lens-இல் GHO உட்பட, நேரடி வழிக்குப் பிறகு.",
    indexPageTitle: "Hey-இல் பாலம் மற்றும் பரிமாற்றம்",
    insufficientCta: "போதுமான {symbol} இல்லை",
    inYourWallet: "உங்கள் வாலெட்டில்",
    lensBridgeLink: "Lens பாலத்தைத் திற",
    max: "முழுதும்",
    minimum: "குறைந்தது",
    modeLabel: "பாலம் முறை",
    mostTraded: "அதிகம் வர்த்தகமாவது",
    networkCount: "{count} நெட்வொர்க்",
    networkHeading: "{name} பாலம்",
    networkNotFound: "அந்தப் பெயரில் நெட்வொர்க் இல்லை.",
    networkNotFoundDescription:
      "இந்த பால வலை Hey-இல் இல்லை. பட்டியலைத் திறந்து ஆதரவுள்ள EVM வலையைத் தேர்ந்தெடுக்கவும்.",
    networkNotFoundTitle: "பால வலை கிடைக்கவில்லை | Hey",
    networkPageDescription:
      "{name}: பாலமும் பரிமாற்றமும் Base ETH-ஐ {name} எரிவாயு டோக்கன் {symbol}-க்கு Hey நேரடி வழியில் அனுப்பும்.",
    networkPageTitle: "{name}: Hey-இல் பாலம் மற்றும் பரிமாற்றம்",
    networks: "நெட்வொர்க்குகள்",
    networksFailed: "நெட்வொர்க்குகள் ஏற்றப்படவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.",
    newTransfer: "புதிய பரிமாற்றம்",
    noGas:
      "{network} நெட்வொர்க்கில் கட்டணத்துக்கு உங்களிடம் {symbol} இல்லை. உங்கள் வாலெட் அதை ஏற்காவிட்டால் இது நிறைவேறாது.",
    noRouteHint: "இதற்கு இப்போது வழி இல்லை. வேறு தொகை அல்லது டோக்கனை முயலவும்.",
    noRouteMuted:
      "இயக்கத்தில் உள்ள எதுவும் இதைக் கொண்டு செல்லாது. அமைப்புகளில் மற்றவற்றையும் இயக்கவும்.",
    nothingSent:
      "உங்கள் வாலெட்டிலிருந்து எதுவும் செல்லவில்லை எனத் தெரிகிறது. மீண்டும் முயலும் முன் அங்கு பார்க்கவும்.",
    notListed: "இங்கே இல்லையா? அதன் பெயரையோ முகவரியையோ எழுதுங்கள்.",
    otherRecipient:
      "இது வேறு வாலெட்டுக்குச் செல்கிறது: {address}. சரிபார்க்கவும், திரும்பப் பெற முடியாது.",
    ownerRequired: "பாலத்திற்கு இந்த Lens கணக்கின் உரிமையாளர் பணப்பையை இணைக்கவும்.",
    ownerRequiredTitle: "கணக்கு உரிமையாளரின் வாலெட்டுக்கு மாறுங்கள்",
    pageTitle: "பாலம்",
    paste: "ஒட்டு",
    personReceived: "{name} பணத்தைப் பெற்றார்.",
    personReceives:
      "இது {address} என்பவருக்குச் செல்கிறது. அனுப்பிய பின் திரும்பப் பெற முடியாது.",
    pin: "வலையை பொருத்து",
    priceMoved: "விலை மாறியது. முன்பு {amount}.",
    pricesFailed: "விலைகள் வரவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.",
    quoteAria: "நேரடி விலை, தானாகப் புதுப்பிக்கப்படும்",
    quoting: "சிறந்த விலையைத் தேடுகிறது…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "பெறுவது",
    recentlyUsed: "சமீபத்தில் பயன்படுத்தியவை",
    recipient: "பெறுநர்",
    recipientAddress: "வாலெட் முகவரி",
    recipientAddressPlaceholder: "0x வாலெட் முகவரி",
    recipientFollowed: "நீங்கள் பின்தொடர்பவர்கள்",
    recipientForget: "{name} பெயரைப் பட்டியலிலிருந்து நீக்கு",
    recipientHint:
      "நண்பருக்கு அனுப்ப, அவருடைய Hey பெயரைத் தேடுங்கள் அல்லது வாலெட் முகவரியை ஒட்டுங்கள்.",
    recipientHintAddress:
      "நண்பருக்கு அனுப்ப, அவரது வாலெட் முகவரியை ஒட்டுங்கள். Hey பெயர்கள் Lens-ல் மட்டுமே வேலை செய்யும்.",
    recipientInvalid: "சரியான முகவரியை உள்ளிடுங்கள்.",
    recipientIsBurn: "இந்த முகவரிக்கு உரிமையாளர் இல்லை. அங்கு அனுப்பிய பணம் திரும்பாது.",
    recipientIsContract:
      "{address} என்பது {network} நெட்வொர்க்கில் ஒரு ஒப்பந்தம். பணத்தை வெளியே எடுக்க முடியும் என உறுதியாகத் தெரியாவிட்டால் அனுப்ப வேண்டாம்.",
    recipientIsToken: "இது ஒரு டோக்கனின் முகவரி, வாலெட் அல்ல.",
    recipientLensOnly:
      "{address} Lens-ல் மட்டுமே பெற முடியும். {network}-க்கு வாலெட் முகவரியை உள்ளிடுங்கள்.",
    recipientOnConnect: "வாலெட்டை இணைத்ததும் தெரியும்",
    recipientOwnAccount: "உங்கள் Hey கணக்கு · {name}",
    recipientOwnAccountHint: "Hey-ல் செலவிட",
    recipientPlaceholder: "Hey பெயர் அல்லது 0x முகவரி",
    recipientRecent: "சமீபத்தில் அனுப்பியவர்கள்",
    recipientTitle: "யாருக்குச் செல்கிறது?",
    recipientUnused:
      "{address} இதுவரை {network} நெட்வொர்க்கில் பயன்படுத்தப்படவில்லை. சரியானதா என உறுதி செய்யுங்கள், திரும்பப் பெற முடியாது.",
    recipientUse: "{network} நெட்வொர்க்கில் இந்த முகவரிக்கு அனுப்பு",
    refreshPrice: "விலையைப் புதுப்பி",
    refunded: "பணம் திரும்ப வந்தது",
    refundNote: "வழங்க முடியவில்லை, அனுப்பிய வாலெட்டுக்கே திரும்பியது.",
    repeat: "மீண்டும் செய்",
    requestCopied: "இணைப்பு நகலெடுக்கப்பட்டது. திறப்பவர் உங்களுக்கு அனுப்புவார்.",
    requestLink: "எனக்குப் பணம் அனுப்பும் இணைப்பு",
    resetSettings: "இயல்புக்கு மீட்டமை",
    review: "சரிபார்",
    reviewOnce: "உங்கள் வாலெட் உறுதிப்படுத்தக் கேட்கும்.",
    reviewTwice:
      "வாலெட் இருமுறை கேட்கலாம்: முதலில் {symbol} அனுமதி, பிறகு உறுதிப்படுத்தல்.",
    route: "வழி",
    routeBest: "சமநிலை",
    routeBestHint:
      "அதிகம் மிச்சமாகும் வழி முன்னால் வரும், ஆனால் சில சென்ட்டுக்காக நீண்ட நேரம் காக்க வைக்காது.",
    routeCheap: "சிறந்த விலை",
    routeCheapHint: "உங்களுக்கு அதிகம் தரும் வழி முதலில் வரும்.",
    routeFast: "வேகமானது",
    routeFastHint: "வேகமான வழி முதலில் வரும். சற்று அதிகம் செலவாகலாம்.",
    routeLimit:
      "இந்த வழி ஒரே முறையில் அதிகபட்சம் சுமார் {amount} மட்டுமே எடுத்துச் செல்லும்.",
    routeTitle: "எது முக்கியம்?",
    search: "தேடு",
    searchEverywhere: "அனைத்து நெட்வொர்க்குகளிலும் தேடு",
    searchNetworkPlaceholder: "நெட்வொர்க்குகளைத் தேடு",
    searchTokenPlaceholder: "பெயர் அல்லது முகவரி",
    selectChain: "வலையை தேர்ந்தெடு",
    sendToSelf: "உங்கள் வாலெட்",
    settings: "அமைப்புகள்",
    shareTitle: "உங்கள் பரிமாற்றத்தைப் பகிர்",
    showAllNetworks: "அனைத்து {count} நெட்வொர்க்குகள்",
    showFewerNetworks: "குறைவாகக் காட்டு",
    slippage: "அனுமதிக்கும் விலை மாற்றம்",
    slippageAuto: "தானாக",
    slippageHigh: "இது அதிகம். மிகக் குறைவாகக் கிடைக்கலாம்.",
    slippageHint: "விலை உங்களுக்கு எதிராக {percent}-க்கு மேல் மாறினால் ரத்து செய்யப்படும்.",
    slippageLow: "இது மிகக் குறைவு. நிறைவேறாமல் போகலாம்.",
    staleNote: "ஒரு நாளுக்கு மேலாகத் தகவல் இல்லை. பரிவர்த்தனை இணைப்பில் நிலையைக் காணலாம்.",
    stalledHint:
      "உங்கள் வாலெட் இன்னும் காத்திருக்கிறது. அதைத் திறந்து கோரிக்கையைப் பார்க்கவும்.",
    startBridge: "{amount} {symbol} அனுப்பு",
    startSwap: "பரிமாற்று",
    stateFailed: "தோல்வி",
    stateRefunded: "திரும்பியது",
    stateStale: "தகவல் இல்லை",
    statusCompleted: "வந்து சேர்ந்தது",
    statusFailed: "நிறைவேறவில்லை",
    statusPending: "வழியில் உள்ளது",
    statusPendingHint: "இந்தப் பக்கத்தை விட்டுச் செல்லலாம். பரிமாற்றம் தொடரும்.",
    stepSign: "வாலெட்டில் உறுதி செய்க",
    supportedNetworks: "எங்கே?",
    swapCompleted: "பரிமாற்றம் முடிந்தது",
    swapDirection: "திசையை மாற்று",
    switchAccount: "கணக்கை மாற்று",
    switching: "முதலில் உங்கள் வாலெட்டை {network}-க்கு மாற்றவும்.",
    tagCheapest: "மலிவு",
    tokenBack: "வேறு தேர்வு செய்",
    tokenDoubt: "சரிபார்க்கப்படவில்லை",
    tokenFlagged:
      "பாதுகாப்புச் சோதனையில் {symbol} ஆபத்தானதாகக் கண்டறியப்பட்டது. மீண்டும் விற்க முடியாமல் பணத்தை இழக்கலாம்.",
    tokenFlaggedTitle: "ஆபத்தான டோக்கன்",
    tokenUnverified:
      "{symbol} என்ற பெயரை யாரும் பயன்படுத்தலாம், இந்த டோக்கனை யாரும் சரிபார்க்கவில்லை. நீங்கள் தேடும் டோக்கனின் முகவரிதானா என உறுதி செய்யுங்கள்.",
    tokenUnverifiedTitle: "சரிபார்க்கப்படாத டோக்கன்",
    tokenUse: "இருந்தும் பயன்படுத்து",
    topUp: "{amount} மதிப்புள்ள {symbol} சேர்",
    topUpHint: "அங்கு கட்டண {symbol} இல்லை.",
    topUpMissing: "இந்த வழியில் முடியாது.",
    topUpRow: "உடன் வருவது",
    transaction: "பரிவர்த்தனை",
    tryAgain: "மீண்டும் முயற்சி",
    unknownToken: "இந்த முகவரி டோக்கன் பட்டியலில் இல்லை.",
    unpin: "பொருத்தலை நீக்கு",
    useAmount: "{amount} உடன் தொடர்",
    viewTransfer: "காட்டு",
    walletMissing:
      "இந்த முகவரி {network} நெட்வொர்க்கில் இல்லாத ஒரு ஸ்மார்ட் வாலெட். அங்கு அனுப்பிய பணத்தை அணுக முடியாமல் போகலாம்.",
    walletMissingConsent: "எனக்குத் தெரியும். இருந்தும் அனுப்பு.",
    writeCoins: "தொகையை டோக்கனில் எழுது",
    writeDollars: "தொகையை டாலரில் எழுது",
    yourPick: "உங்கள் தேர்வு"
  },
  messages: {
    accept: "ஏற்கவும்",
    attach: "புகைப்படம் அல்லது கோப்பை இணைக்கவும்",
    attachmentAfterAccept: "பார்க்க ஏற்கவும்",
    attachmentEmpty: "இந்தக் கோப்பு காலியாக உள்ளது. வேறொன்றைத் தேர்வுசெய்யவும்.",
    attachmentOpen: "இணைப்பைத் திற",
    attachmentPreparing: "தயாராகிறது…",
    attachmentTapToReceive: "பதிவிறக்க தட்டவும்",
    attachmentTooLarge: "கோப்புகள் அதிகபட்சம் 25 MB இருக்கலாம்.",
    block: "தடு",
    blockedByMe:
      "நீங்கள் {name} அவர்களைத் தடுத்துள்ளீர்கள். செய்திகளைப் பார்க்கவும் அனுப்பவும் அவர்களின் சுயவிவரத்தில் தடையை நீக்குங்கள்.",
    blockedMe: "{name} அவர்களுக்கு செய்தி அனுப்ப முடியாது.",
    cannotSend: "இந்த உரையாடலில் இப்போது செய்திகளை அனுப்ப முடியாது.",
    conversations: "உரையாடல்கள்",
    delivered: "வழங்கப்பட்டது",
    deliveryConnecting: "{name} இன் இன்பாக்ஸுடன் இணைக்கிறது…",
    deliveryWaiting: "{name} Hey-ஐத் திறக்கும்போது வழங்கப்படும்.",
    discard: "அகற்று",
    emptyBody:
      "Lens-இல் யாருடனும் உரையாடலைத் தொடங்குங்கள். உங்கள் செய்திகள் உங்கள் கணக்குடன் இருக்கும்.",
    emptyTitle: "இன்னும் செய்திகள் இல்லை",
    failed: "வழங்கப்படவில்லை",
    firstMessageHint:
      "இது உங்கள் உரையாடலின் தொடக்கம். உங்கள் முதல் செய்தி {name} அவர்களுக்கு செய்திக் கோரிக்கையாகச் செல்லும்.",
    guestPoints:
      "Lens-இல் யாருக்கும் செய்தி அனுப்புங்கள் · செய்தி கோரிக்கைகளை ஏற்கவும் · உங்கள் இன்பாக்ஸ் கணக்குடன் வரும்",
    guestTitle: "உங்கள் செய்திகளைப் பார்க்க Hey-இல் சேருங்கள்",
    ignore: "புறக்கணி",
    loadEarlier: "முந்தைய செய்திகளை ஏற்று",
    loadFailed: "செய்திகளை ஏற்ற முடியவில்லை",
    loading: "செய்திகள் ஏற்றப்படுகின்றன",
    message: "செய்தி",
    newChat: "புதிய செய்தி",
    newChatPlaceholder: "Lens-இல் நபர்களைத் தேடுங்கள்",
    newMessagesBelow: "புதிய செய்திகள்",
    noConversations: "இன்னும் உரையாடல்கள் இல்லை.",
    noPreview: "இன்னும் செய்திகள் இல்லை",
    noRequests: "செய்தி கோரிக்கைகள் இல்லை.",
    notSentRetry: "அனுப்பப்படவில்லை · மீண்டும் முயல தட்டவும்",
    placeholderTo: "{name} அவர்களுக்கு செய்தி அனுப்பு",
    queued: "வரிசையில்",
    removeAttachment: "இணைப்பை அகற்று",
    request: "கோரிக்கை",
    requestBody: "{name} உங்களுக்குச் செய்தி அனுப்ப விரும்புகிறார். பதிலளிக்க ஏற்கவும்.",
    requests: "கோரிக்கைகள்",
    requestsHint:
      "முதல் முறையாக உங்களுக்கு எழுதுபவர்கள் இங்கே தோன்றுவர். பதிலளிக்க ஏற்கவும், கோரிக்கையை அகற்ற புறக்கணிக்கவும்.",
    requestTitle: "செய்திக் கோரிக்கை",
    send: "அனுப்பு",
    sending: "அனுப்புகிறது",
    sent: "அனுப்பப்பட்டது",
    signInAgain: "உங்கள் செய்திகளைத் திறக்க மீண்டும் உள்நுழையவும்.",
    title: "செய்திகள்",
    tooLong: "செய்திகள் அதிகபட்சம் 4,000 எழுத்துகள் இருக்கலாம்.",
    unread: "படிக்கப்படவில்லை",
    unreadCount: "{count} படிக்கப்படாதவை",
    viewProfile: "சுயவிவரத்தைப் பார்"
  },
  navbar: {
    accountMenu: "கணக்கு மெனு",
    bookmarks: "சேமித்தவை",
    bridge: "பாலம்",
    closeMenu: "மெனுவை மூடு",
    connect: "Connect",
    createPost: "இடுகை உருவாக்கு",
    darkMode: "இருண்ட பயன்முறை",
    groups: "சமூகங்கள்",
    home: "முகப்பு",
    leaderboard: "தரவரிசை",
    lightMode: "வெளிச்ச பயன்முறை",
    login: "உள்நுழை",
    logout: "வெளியேறு",
    menu: "மெனு",
    notifications: "அறிவிப்புகள்",
    premium: "பிரீமியம்",
    profile: "சுயவிவரம்",
    search: "தேடு",
    settings: "அமைப்புகள்",
    stock: "பங்குகள்",
    support: "ஆதரவு",
    switchAccount: "கணக்கை மாற்று",
    switchAccountConnectWallet: "கணக்குகளை மாற்ற உங்கள் பணப்பையை இணைக்கவும்",
    switchAccountFailedToLoad: "கணக்குகளை ஏற்ற முடியவில்லை",
    switchAccountLoading: "கணக்குகளை ஏற்றுகிறது",
    switchAccountNoWalletTitle: "பணப்பை இணைக்கப்படவில்லை",
    wallet: "பணப்பை",
    yourAccount: "உங்கள் கணக்கு",
    yourProfile: "உங்கள் சுயவிவரம்"
  },
  notifications: {
    andName: "மற்றும் {name}",
    andOthers: "மற்றும் {count} பேர்",
    approvedJoinRequest: "சேர்வதற்கான உங்கள் கோரிக்கையை ஒப்புதல்படுத்தினார்",
    collectedYour: "உங்கள் இடுகையைச் சேகரித்தார்",
    collectedYourMany: "உங்கள் இடுகையைச் சேகரித்தனர்",
    commentedOnComment: "உங்கள் கருத்தில் பதிலளித்தார்",
    commentedOnPost: "உங்கள் இடுகையில் கருத்திட்டார்",
    emptyActions: "இன்னும் செயல்கள் ஏதுமில்லை",
    emptyComments: "இன்னும் கருத்துகள் ஏதுமில்லை",
    emptyDislikes: "இன்னும் விருப்பமில்லைகள் இல்லை",
    emptyInbox: "செய்திகள் ஏதுமில்லை!",
    emptyInboxHint:
      "விருப்பங்கள், பதில்கள், புதிய பின்தொடர்பவர்கள், வெகுமதிகள் இங்கே தோன்றும்.",
    emptyLikes: "இன்னும் விருப்பங்கள் இல்லை",
    emptyMentions: "இன்னும் குறிப்புகள் இல்லை",
    emptyTips: "இன்னும் வெகுமதிகள் இல்லை",
    failedToLoad: "அறிவிப்புகளை ஏற்ற முடியவில்லை",
    feed: {
      actions: "செயல்கள்",
      all: "அனைத்தும்",
      allShort: "அனைத்தும்",
      comments: "கருத்துகள்",
      commentsShort: "கருத்துகள்",
      dislikes: "விருப்பமில்லை",
      dislikesShort: "விருப்பமில்லை",
      likes: "விருப்பங்கள்",
      likesShort: "விருப்பங்கள்",
      mentions: "குறிப்புகள்",
      mentionsShort: "குறிப்புகள்",
      tips: "வெகுமதிகள்",
      tipsShort: "வெகுமதிகள்"
    },
    followed: "உங்களைப் பின்தொடர்ந்தார்",
    followedMany: "உங்களைப் பின்தொடர்ந்தனர்",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "உங்கள் கருத்தை விரும்பினார்",
    likedCommentMany: "உங்கள் கருத்தை விரும்பினர்",
    likedYour: "உங்கள் இடுகையை விரும்பினார்",
    likedYourMany: "உங்கள் இடுகையை விரும்பினர்",
    markAllRead: "அனைத்தையும் படித்ததாகக் குறிக்கவும்",
    markRead: "படித்தது",
    mentionedInComment: "ஓர் கருத்தில் உங்களைக் குறிப்பிட்டார்",
    mentionedInPost: "ஓர் இடுகையில் உங்களைக் குறிப்பிட்டார்",
    openNotification: "அறிவிப்பைத் திற",
    postDeleted: "இந்த இடுகை அகற்றப்பட்டது.",
    quotedPost: "உங்கள் இடுகையை மேற்கோளாகக் காட்டினார்",
    rejectedJoinRequest: "சேர்வதற்கான உங்கள் கோரிக்கையை நிராகரித்தார்",
    repostedYour: "உங்கள் இடுகையை மறுபதிவு செய்தார்",
    repostedYourMany: "உங்கள் இடுகையை மறுபதிவு செய்தனர்",
    selectToPreview: "முன்னோட்டத்திற்கு அறிவிப்பைத் தேர்ந்தெடுக்கவும்",
    tippedYou: "உங்களுக்கு வெகுமதி அளித்தார்",
    tippedYour: "உங்கள் இடுகைக்கு வெகுமதி அளித்தார்",
    tippedYourWithAmount: "உங்கள் இடுகைக்கு {amount} {symbol} வெகுமதி அனுப்பினார்",
    tippedYouWithAmount: "உங்களுக்கு {amount} {symbol} வெகுமதி அனுப்பினார்",
    today: "இன்று",
    tokenReceived: "நீங்கள் {amount} {symbol} பெற்றுள்ளீர்கள்",
    votedInYourPoll: "உங்கள் கருத்துக்கணிப்பில் வாக்களித்தார்",
    votedInYourPollMany: "உங்கள் கருத்துக்கணிப்பில் வாக்களித்தனர்",
    yesterday: "நேற்று",
    you: "நீங்கள்"
  },
  post: {
    actions: {
      comment: "கருத்து",
      commentsCount: "{count} கருத்துகள்",
      dislike: "விருப்பின்மை",
      like: "விருப்பம்",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "மறுபதிவு",
      repostOrQuote: "மறுபதிவு அல்லது மேற்கோள்",
      repostsAndQuotesCount: "{count} மறுபதிவுகள் மற்றும் மேற்கோள்கள்",
      undislike: "விருப்பின்மையை நீக்கு",
      unlike: "விருப்பத்தை நீக்கு",
      views: "Hey பார்வைகள்"
    },
    collect: {
      available: "{count} கிடைக்கிறது",
      collected: "சேகரிக்கப்பட்டது",
      collectNow: "இப்போது சேகரி",
      collectors: "{count} சேகரிப்பாளர்கள்",
      collectorsTitle: "சேகரிப்பாளர்கள்",
      count: "{count} சேகரிப்புகள்",
      ended: "இந்த சேகரிப்பு முடிந்தது",
      feeRecipients: "கட்டணப் பெறுநர்கள்",
      loginToCollect: "சேகரிக்க உள்நுழையவும்",
      percentCollected: "{percent}% சேகரிக்கப்பட்டது",
      platformFeeAmount: "~{fee} {currency} (2.5%)",
      revenue: "வருவாய்:",
      saleEndedOn: "விற்பனை முடிந்த தேதி:",
      saleEnds: "விற்பனை முடிவு:",
      soldOut: "இந்த சேகரிப்பு விற்றுத் தீர்ந்தது",
      success: "வெற்றிகரமாக சேகரிக்கப்பட்டது",
      title: "சேகரி",
      token: "டோக்கன்:",
      unavailable: "சேகரிப்புச் செயல் கிடைக்கவில்லை"
    },
    contentWarning: {
      hidden: "இந்த இடுகை {label} எனக் குறிக்கப்பட்டுள்ளது",
      hide: "மறை",
      nsfw: "NSFW",
      sensitive: "உணர்ச்சிகரமான",
      show: "காட்டு",
      spoiler: "ஸ்பாய்லர்"
    },
    edited: " · திருத்தப்பட்டது",
    editedLabel: "திருத்தப்பட்டது",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Hey-இல் திற",
      unavailable: "இந்த இடுகையை உட்பொதிய முடியாது."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "{name} இல் பதிவிடப்பட்டது",
      reposted: "மறுபதிவு செய்தார்"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "இடுகைச் செயல் பதிவு தோல்வியடைந்தது, வெளியீட்டைத் தானாக அகற்ற முடியவில்லை.",
      configureFailed: "இடுகைச் செயலைக் கட்டமைக்க முடியவில்லை",
      configureModuleFailed:
        "வெளியீடு நெட்வொர்க் கட்டணத் தொகுதியைப் பதிவு செய்ய முடியவில்லை. அகற்றப்பட்டது; மீண்டும் முயற்சிக்கவும்.",
      executeDeleteFailed:
        "கட்டணம் செலுத்துதல் தோல்வியடைந்தது, வெளியீட்டைத் தானாக அகற்ற முடியவில்லை. உங்கள் சுயவிவரத்திலிருந்து நீக்கவும் அல்லது GHO உள்ளபோது மீண்டும் முயற்சிக்கவும்.",
      feeNotPaid:
        "வெளியீடு சேமிக்கப்படவில்லை: GHO நெட்வொர்க் கட்டணம் செலுத்தப்படவில்லை. உங்கள் Lens கணக்கில் GHO நிரப்பி மீண்டும் முயற்சிக்கவும்.",
      feeStillPending:
        "நெட்வொர்க் கட்டணம் இன்னும் நிலுவையில் உள்ளது. உங்கள் இடுகை சேமிக்கப்பட்டுள்ளது; GHO நிரப்பி மீண்டும் முயற்சிக்கவும்.",
      feeUnpayable:
        "இந்த நெட்வொர்க் கட்டணத்தை இனி செலுத்த முடியாது: த்ரெட்டின் மூல இடுகை ஆன்செயினில் நீக்கப்பட்டது. நிலுவை எதுவும் இல்லை.",
      gasBalanceRequired:
        "இந்தச் செயலுக்கு இணைக்கப்பட்ட பணப்பையில் நெட்வொர்க் கேஸுக்கு GHO தேவை. ஸ்பான்சர்ஷிப் கிடைக்கவில்லை, Lens கணக்கு கேஸை நேரடியாக செலுத்த முடியாது.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Lens கணக்கிலிருந்து பிணையக் கட்டணம் செலுத்தப்படுகிறது. இந்தத் தாவலைத் திறந்து வைத்திருங்கள்.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "இந்த வெளியீட்டின் பிணையக் கட்டணம் ஏற்கனவே செலுத்தப்பட்டுள்ளது.",
      resumeFailed:
        "நிலுவையில் உள்ள பிணையக் கட்டணத்தை முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      resumeInProgress: "நிலுவையில் உள்ள பிணையக் கட்டணம் தொடரப்படுகிறது…",
      resumeSuccess: "நிலுவையில் உள்ள பிணையக் கட்டணம் முடிந்தது.",
      retryFeeStep: "கட்டணப் படியை மீண்டும் முயற்சி",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "நெட்வொர்க் கட்டணம் சரியான நேரத்தில் முடிக்கப்படாததால் வெளியீடு அகற்றப்பட்டது.",
      socialPaymentFailed: "சமூகக் கட்டணம் தோல்வியடைந்தது",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "நிலுவை கட்டணங்களைக் காட்டு"
    },
    hiddenByAuthor: "{type} ஆசிரியரால் மறைக்கப்பட்டது",
    hiddenComments: {
      hide: "மறைக்கப்பட்ட கருத்துகளை மறை",
      show: "மறைக்கப்பட்ட கருத்துகளைக் காட்டு",
      toggleAria: "மறைக்கப்பட்ட கருத்துகளை மாற்று"
    },
    linkPreview: {
      sharedLink: "பகிரப்பட்ட இணைப்பு"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "சேமி",
      bookmarkSuccess: "இடுகை சேமிக்கப்பட்டது!",
      copyCommentText: "கருத்து உரையை நகலெடு",
      copyEmbedCode: "எம்பெட் குறியீட்டை நகலெடு",
      copyLink: "இணைப்பை நகலெடு",
      copyLinkAria: "இடுகை இணைப்பை நகலெடு",
      copyPostText: "இடுகை உரையை நகலெடு",
      delete: "நீக்கு",
      edit: "திருத்து",
      embedCodeCopied: "எம்பெட் குறியீடு கிளிப்போர்டுக்கு நகலெடுக்கப்பட்டது!",
      hideComment: "கருத்தை மறை",
      hideCommentSuccess: "கருத்து மறைக்கப்பட்டது",
      linkCopied: "கிளிப்போர்டுக்கு நகலெடுக்கப்பட்டது!",
      more: "மேலும்",
      notInterested: "ஆர்வமில்லை",
      notInterestedSuccess: "ஆர்வமில்லை எனக் குறிக்கப்பட்டது",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "சேமிப்பை அகற்று",
      report: "இடுகையைப் புகாரளி",
      share: "பகிர்",
      shareAria: "இடுகையைப் பகிர்",
      shareViaEmail: "மின்னஞ்சலில் பகிர்",
      shareViaTelegram: "Telegram-ல் பகிர்",
      shareViaWhatsapp: "WhatsApp-ல் பகிர்",
      shareViaX: "X-ல் பகிர்",
      showTranslation: "மொழிபெயர்ப்பைக் காட்டு",
      textCopied: "உள்ளடக்கம் கிளிப்போர்டுக்கு நகலெடுக்கப்பட்டது!",
      translate: "மொழிபெயர்",
      translateFailed: "இடுகையை மொழிபெயர்க்க முடியவில்லை",
      translateSuccess: "மொழிபெயர்ப்பு தயார்",
      translateUnchanged: "இந்த இடுகை ஏற்கனவே உங்கள் மொழியில் உள்ளது",
      unbookmarkSuccess: "இடுகை சேமிப்பிலிருந்து அகற்றப்பட்டது!",
      undoNotInterested: "ஆர்வமில்லை என்பதைச் செயல்தவிர்",
      undoNotInterestedSuccess: "ஆர்வமில்லை என்பது செயல்தவிர்க்கப்பட்டது",
      unhideComment: "கருத்தைக் காட்டு",
      unhideCommentSuccess: "கருத்து மீண்டும் காட்டப்பட்டது",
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
    openPost: "இடுகையைத் திற",
    page: {
      cannotCommentMessage: "இந்த இடுகையில் கருத்திட உங்களுக்கு அனுமதி இல்லை.",
      cannotCommentTitle: "இந்த இடுகையில் கருத்திட முடியாது",
      documentTitle: "{username} இன் {type} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "மேலே செல்",
      title: "இடுகை"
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
      comment: "கருத்து",
      post: "இடுகை",
      quote: "மேற்கோள்",
      repost: "மறுபதிவு"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} வெற்றிகரமாக உருவாக்கப்பட்டது!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Lens குறியீடாக்கம் சுமார் {minutes} நிமிடங்கள் பின்தங்கியுள்ளது. உங்கள் பதிவு சங்கிலியில் உள்ளது; அது சரியானதும் தோன்றும்.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "அனுப்புகிறது…",
      postNotIndexedYet: "இடுகை இன்னும் அட்டவணைப்படுத்தப்படவில்லை",
      processingFailed: "{type} செயலாக்கம் தோல்வியடைந்தது",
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
      tipped: "{amount} {symbol} வெகுமதி அளித்தார்",
      view: "காட்டு"
    },
    quote: {
      comment: "கருத்து மேற்கோள்",
      post: "இடுகை மேற்கோள்",
      removeAria: "மேற்கோளை அகற்று"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "முதலில் மேற்கோள் காட்டுங்கள்!",
      failedToLoad: "மேற்கோள்களை ஏற்ற முடியவில்லை",
      title: "மேற்கோள்கள்"
    },
    relevantPeople: {
      failedToLoad: "தொடர்புடைய நபர்களை ஏற்ற முடியவில்லை",
      showMore: "மேலும் காட்டு",
      title: "தொடர்புடைய நபர்கள்"
    },
    repost: {
      again: "மீண்டும் மறுபதிவு",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "மறுபதிவு",
      processingFailed: "மறுபதிவு செயலாக்கம் தோல்வியடைந்தது",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "மறுபதிவு இன்னும் செயலாக்கத்தில் உள்ளது. சிறிது நேரத்தில் புதுப்பிக்கவும்.",
      success: "இடுகை மறுபதிவு செய்யப்பட்டது!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "மறுபதிவைச் செயல்தவிர்",
      undoSuccess: "மறுபதிவு செயல்தவிர்க்கப்பட்டது"
    },
    showLess: "குறைவாகக் காட்டு",
    showMore: "மேலும் காட்டு",
    stats: {
      bookmark: "சேமிப்பு",
      bookmarksTitle: "சேமிப்புகள்",
      collect: "சேகரிப்பு",
      collectorsTitle: "சேகரிப்பாளர்கள்",
      collectsTitle: "சேகரிப்புகள்",
      comment: "கருத்து",
      commentsTitle: "கருத்துகள்",
      dislike: "விருப்பின்மை",
      dislikesTitle: "விருப்பின்மைகள்",
      earnings: "வருவாய்",
      like: "விருப்பம்",
      likesTitle: "விருப்பங்கள்",
      quote: "மேற்கோள்",
      quotesTitle: "மேற்கோள்கள்",
      repost: "மறுபதிவு",
      repostsTitle: "மறுபதிவுகள்",
      tip: "வெகுமதி",
      tippersTitle: "வெகுமதி அளித்தவர்",
      tipsTitle: "வெகுமதிகள்",
      view: "பார்வை",
      viewsTitle: "பார்வைகள்"
    },
    thread: {
      openRootAria: "நூலின் மேலே மூல இடுகையைத் திற",
      rootPost: "மூல இடுகை"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "இந்த உள்ளடக்கம் உங்கள் மொழியில் உள்ளது",
      button: "மொழிபெயர்",
      buttonAria: "இடுகையை உங்கள் மொழிக்கு மொழிபெயர்",
      failed: "மொழிபெயர்ப்பு தோல்வியடைந்தது",
      failedOffline: "இணைப்பு இல்லை — மொழிபெயர்க்க முடியவில்லை",
      failedRateLimited: "மொழிபெயர்ப்பு பிஸியாக உள்ளது — விரைவில் மீண்டும் முயற்சிக்கும்",
      failedTimeout: "மொழிபெயர்ப்பு நேரம் முடிந்தது",
      loading: "மொழிபெயர்க்கிறது…",
      retry: "மீண்டும் மொழிபெயர்",
      showOriginal: "அசலைக் காட்டு",
      showOriginalAria: "அசல் இடுகை உரையைக் காட்டு",
      showTranslated: "மொழிபெயர்ப்பைக் காட்டு",
      showTranslatedAria: "மொழிபெயர்க்கப்பட்ட இடுகை உரையைக் காட்டு",
      toggleOriginal: "அசல்",
      toggleTranslation: "மொழிபெயர்ப்பு",
      translatedFrom: "{language} மொழிபெயர்க்கப்பட்டது",
      translationReady: "மொழிபெயர்ப்பு தயார்",
      unknownSourceLanguage: "மற்றொரு மொழி"
    },
    viewInfo: {
      body: "இந்தப் பதிவு எத்தனை முறை பார்க்கப்பட்டது.",
      dismiss: "சரி",
      learnMore: "இது எப்படி வேலை செய்கிறது",
      ownStats: "உங்கள் பார்வை விவரங்களைக் காண்க",
      title: "Hey பார்வைகள்"
    },
    viewStats: {
      earningsHint: "இந்தப் பதிவின் மூலம் நீங்கள் பெற்ற சமூகக் கட்டணங்கள்",
      engagements: "ஈடுபாடுகள்",
      engagementsHint:
        "இந்தப் பதிவில் உள்ள அனைத்து Hey செயல்களும்: விருப்பம், விருப்பமின்மை, பதில், மறுபகிர்வு, மேற்கோள், புக்மார்க், டிப்ஸ், சேகரிப்பு.",
      openAnalytics: "உங்கள் பகுப்பாய்வைத் திற",
      rate: "ஈடுபாட்டு விகிதம்",
      rateHint: "ஈடுபாடுகளைப் பார்வைகளால் வகுத்தது.",
      title: "பதிவு புள்ளிவிவரம்",
      views: "Hey பார்வைகள்",
      viewsHint: "இந்தப் பதிவு எத்தனை முறை பார்க்கப்பட்டது."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "உங்கள் பெயர் இப்படித் தோன்றும்",
    checkout: {
      amountDue: "இன்று செலுத்த வேண்டிய தொகை",
      annualPrice: "ஆண்டு திட்ட விலை",
      cancel: "ரத்து செய்",
      confirmPay: "உறுதிப்படுத்தி செலுத்து",
      lensAccountBalance: "Lens கணக்கு இருப்பு: {balance} {symbol}",
      newExpiryDate: "புதிய காலாவதி தேதி",
      quoteFailed: "தொகை மதிப்பீட்டை ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      renewExtensionNote:
        "புதுப்பித்தல் உங்கள் தற்போதைய காலாவதியிலிருந்து ஒரு வருடம் சேர்க்கும். உங்கள் சந்தா {date} வரை நீட்டிக்கப்படும்.",
      titleRenew: "{tier} புதுப்பி",
      titleSubscribe: "{tier}க்கு சந்தா சேர்",
      titleUpgrade: "{tier}க்கு மேம்படுத்து",
      upgradeCreditNote:
        "உங்கள் தற்போதைய திட்டத்திலிருந்து விகிதாசார கடன் இன்றைய கட்டணத்தில் பயன்படுத்தப்படும்."
    },
    compare: {
      allPosts: "அனைத்து இடுகைகளில் அதிகம் தெரியும்",
      badge: "பெயருக்கு அருகில் பேட்ஜ்",
      dailyHp: "பணிக்கு HP",
      discussions: "விவாதங்களில் மேலே",
      feature: "அம்சம்",
      included: "உள்ளது",
      notIncluded: "இல்லை",
      referral: "அழைப்பதன் மூலம் Hey Point",
      rewards: "பயனர் வெகுமதிகள் மற்றும் தரவரிசை",
      title: "திட்டங்களை ஒப்பிடு",
      whoToFollow: "யாரைப் பின்தொடர்வதில் முன்னுரிமை",
      whoToFollowTop: "முதலிடம்",
      youMightLike: "உங்களுக்குப் பிடிக்கலாம் பகுதியில் முன்னுரிமை"
    },
    connectOwner: "இந்த Lens கணக்கை வைத்திருக்கும் பணப்பையை இணைக்கவும்",
    footerNote:
      "சந்தாக்கள் உங்கள் Lens கணக்குப் பணப்பையிலிருந்து சொத்து {symbol} மூலம் வசூலிக்கப்படும். ஒவ்வொரு திட்டமும் ஒரு ஆண்டு செல்லுபடி; மீண்டும் சந்தா சேரும்போது தற்போதைய காலாவதியிலிருந்து நீட்டிக்கப்படும்.",
    gift: {
      balance: "இருப்பு {amount} {symbol}",
      cannotGiftSelf: "உங்களுக்கே நீங்கள் பிரீமியத்தைப் பரிசளிக்க முடியாது",
      description:
        "ஒரு ஆண்டு பேட்ஜ், தெரிவுநிலை மற்றும் வெகுமதிகளை மற்றொரு Hey உறுப்பினருக்குப் பரிசளியுங்கள்.",
      loadingRecipient: "பெறுநரின் சந்தா நிலை சரிபார்க்கப்படுகிறது…",
      notEnough: "போதிய {symbol} இல்லை · டெபாசிட்",
      recipient: "பெறுநர்",
      recipientPlaceholder: "@பயனர்பெயர் மூலம் தேடு",
      recipientRequired: "பரிசளிக்க வேண்டிய பெறுநரைத் தேர்ந்தெடுக்கவும்",
      submit: "பரிசு அனுப்பு",
      success:
        "உங்கள் பிரீமியப் பரிசு வழியில் உள்ளது. பேட்ஜ் உடனே அவர்களின் சுயவிவரத்தில் தோன்றும்.",
      tier: "திட்டம்",
      tierRenew: "புதுப்பி",
      tierSubscribe: "புதிய சந்தா",
      tierUpgrade: "மேம்படுத்து",
      title: "பிரீமியத்தைப் பரிசளி"
    },
    guestCta: "பதிவு செய்து {tier} பெறு",
    hero: {
      subtitle:
        "வண்ண பேட்ஜுடன் தனித்து நில்லுங்கள், இடுகைகள் அதிகம் தெரியட்டும், Hey Points மற்றும் பயனர் வெகுமதிகளில் சேருங்கள்.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "அனைத்து இடுகைகளில் அதிகம் தெரியும்",
      badge: "{tier} பேட்ஜ்",
      doubleHp: "பணிக்கு 2 HP, நாளுக்கு அதிகபட்சம் 10 HP",
      followPriority: "பரிந்துரைகளில் முன்னுரிமை",
      includesBasic: "Basic-இல் உள்ள அனைத்தும்",
      includesPro: "Pro-இல் உள்ள அனைத்தும்",
      rewards: "பயனர் வெகுமதிகள் மற்றும் தரவரிசை"
    },
    insufficientBalance: "Lens கணக்கில் GHO இருப்பு போதாது",
    insufficientLensAccountBalance:
      "உங்கள் Lens கணக்கில் போதுமான GHO இல்லை. தொடர இருப்பை நிரப்பவும்.",
    lensAccountBalanceDetails:
      "Lens கணக்கு இருப்பு: {balance} {symbol}. தேவை: {required} {symbol}.",
    lowerTierUnavailable: "செயலற்ற",
    lowerTierUnavailableHint:
      "செயலில் உள்ள சந்தா காலத்தில் குறைந்த திட்டத்திற்கு மாற முடியாது.",
    mostPopular: "மிகவும் பிரபலமானது",
    noActiveSubscription:
      "உங்கள் பிரீமியச் சந்தா இனி செயலில் இல்லை. மேம்படுத்துவதற்குப் பதிலாக மீண்டும் சந்தா சேருங்கள்.",
    notLoggedIn: {
      message:
        "திட்டங்களைப் பார்க்க, சந்தாவை நிர்வகிக்க மற்றும் Premium பரிசளிக்க உள்நுழையவும்.",
      pageTitle: "பிரீமியம்",
      title: "Premium-ஐ அணுக உள்நுழையவும்"
    },
    pageTitle: "பிரீமியம்",
    perYear: "ஆண்டுக்கு",
    plans: {
      title: "ஒரு ஆண்டு முழுவதும் தனித்து நில்லுங்கள்"
    },
    renew: "புதுப்பி",
    renewSuccess: "பிரீமியம் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டது",
    status: {
      activeUntil: "{date} வரை செயலில்",
      loading: "சந்தா ஏற்றப்படுகிறது…",
      none: "செயலில் உள்ள பிரீமியச் சந்தா இல்லை",
      title: "உங்கள் சந்தா"
    },
    subscribe: "சந்தா சேர்",
    subscribeSuccess: "பிரீமியச் சந்தா செயல்படுத்தப்பட்டது",
    tierDescription:
      "உங்கள் பெயருக்கு அருகில் {tier} பேட்ஜ்: சுயவிவரம், இடுகைகள், குறிப்பிடல்கள்",
    tierDescriptionAllPostsVisibility:
      "உங்கள் இடுகைகள் அனைத்து இடுகைகள் பிரிவில் அதிகம் தெரியும்",
    tierDescriptionDiscussionsExtraVisibility:
      "விவாதங்களில் உங்கள் குரல் மேலே இருக்கும்",
    tierDescriptionDoubleHp: "பணிக்கு 2 HP, நாளுக்கு அதிகபட்சம் 10 HP",
    tierDescriptionEnterprise: "வணிகங்களுக்கும் தனிநபர் பயனர்களுக்கும் சிறந்த திட்டம்",
    tierDescriptionIncludesBasicBenefits:
      "Basic-இல் உள்ள அனைத்தும், கூடுதலாக Pro பேட்ஜ்",
    tierDescriptionIncludesProBenefits:
      "Pro-இல் உள்ள அனைத்தும், கூடுதலாக Ultra பேட்ஜ்",
    tierDescriptionReferralLink: "நண்பரை அழையுங்கள், Hey Points பெறுங்கள்",
    tierDescriptionSearchYouMightLikePriority:
      "உங்களுக்கு பிடிக்கலாம் பகுதியில் முதலில் பார்க்கப்படும் கணக்குகளில் ஒன்றாக இருங்கள்",
    tierDescriptionUserRewardsEligibility:
      "பயனர் வெகுமதிகளில் சேர்ந்து தரவரிசையில் இடம் பிடியுங்கள்",
    tierDescriptionWhoToFollowPriority:
      "யாரைப் பின்தொடர்வது பிரிவில் முன்னதாகத் தோன்றுங்கள்",
    tierDescriptionWhoToFollowTopPriority:
      "யாரைப் பின்தொடர்வது பிரிவில் முதலில் பரிந்துரைக்கப்படுங்கள்",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Lens கணக்கில் இருப்பு நிரப்பு",
    upgrade: "{tier}க்கு மேம்படுத்து",
    upgradeButton: "மேம்படுத்து",
    upgradeDueToday: "இன்று செலுத்தரೇண்டும்",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "பிரீமியம் வெற்றிகரமாக மேம்படுத்தப்பட்டது"
  },
  search: {
    accounts: "கணக்குகள்",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "அனைத்தையும் அழி",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "நபர்கள் அல்லது முக்கிய வார்த்தைகளைத் தேட முயற்சிக்கவும்",
    failedLoadAccounts: "கணக்குகளை ஏற்ற முடியவில்லை",
    failedLoadGroups: "குழுக்களை ஏற்ற முடியவில்லை",
    failedLoadPosts: "இடுகைகளை ஏற்ற முடியவில்லை",
    fieldPlaceholder: "நபர்கள், இடுகைகள், சமூகங்கள்",
    groups: "சமூகங்கள்",
    guestPosts: {
      message: "Log in with a Lens account to search posts on Hey.",
      title: "Log in to search posts"
    },
    lookElsewhere: "வேறு தாவலில் இருக்கலாம்.",
    noAccounts: "“{query}” க்கு கணக்குகள் இல்லை",
    noGroups: "“{query}” க்கு சமூகங்கள் இல்லை",
    noPosts: "“{query}” க்கு இடுகைகள் இல்லை",
    posts: "இடுகைகள்",
    recentTitle: "சமீபத்திய தேடல்கள்",
    removeRecent: "{name} ஐ சமீபத்திய தேடல்களிலிருந்து நீக்கு",
    searchingUsers: "பயனர்களைத் தேடுகிறது",
    shortcutCommunity: "சமூகம்",
    shortcutStock: "பங்கு",
    shortcuts: "குறுக்குவழிகள்",
    shortcutTopic: "தலைப்பு",
    slowPostsSearch: "பொதுவான சொல்லுக்கு இடுகைகளைத் தேட சிறிது நேரம் ஆகலாம்…",
    stockDocumentDescription:
      "Hey-இல் {symbol} ({name}) இடுகைகளைப் படிக்கவும். Base-இல் டோக்கன் பங்கு. Hey-இல் வர்த்தகம் செய்து பின்தொடரவும்.",
    stockDocumentTitle: "{symbol} டோக்கன் பங்கு இடுகைகள் Hey-இல்",
    topicDocumentDescription:
      "Hey-இல் #{tag} பற்றிய சமீபத்திய பதிவுகளையும் உரையாடல்களையும் படித்து, நீங்களும் சேருங்கள்.",
    topicDocumentTitle: "Hey-இல் #{tag} பதிவுகளும் உரையாடல்களும்",
    validation: {
      queryMax: "வினவல் 100 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது",
      queryMin: "தேட ஏதாவது உள்ளிடவும்",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "பகுப்பாய்வு",
    appearance: "Appearance",
    appearanceAutomatic: "தானியங்கி",
    appearanceDark: "இருள்",
    appearanceLight: "வெளிச்சம்",
    blocked: {
      empty: "நீங்கள் எந்தக் கணக்கையும் தடுக்கவில்லை!",
      failedToLoad: "தடைசெய்யப்பட்ட கணக்குகளை ஏற்ற முடியவில்லை",
      pageTitle: "தடைசெய்யப்பட்ட கணக்குகள்",
      title: "தடைசெய்யப்பட்ட கணக்குகள்",
      unblock: "தடை நீக்கு"
    },
    blockedAccounts: "தடைசெய்யப்பட்ட கணக்குகள்",
    common: {
      cancel: "ரத்து",
      copied: "கிளிப்போர்டுக்கு நகலெடுக்கப்பட்டது",
      link: "இணை",
      manage: "நிர்வகி",
      remove: "அகற்று",
      revoke: "ரத்து செய்",
      save: "சேமி",
      unlink: "இணைப்பை நீக்கு",
      unmanage: "நிர்வகிப்பை நிறுத்து",
      update: "புதுப்பி"
    },
    developer: "டெவலப்பர்",
    developerPage: {
      accessToken: "உங்கள் தற்காலிக அணுகல் டோக்கன்",
      builderToken: "உங்கள் தற்காலிக பில்டர் டோக்கன்",
      clickToCopy: "நகலெடு",
      generateBuilderToken: "பில்டர் டோக்கனை உருவாக்கு",
      pageTitle: "டெவலப்பர் அமைப்புகள்",
      refreshToken: "உங்கள் தற்காலிக புதுப்பிப்பு டோக்கன்",
      securityWarning:
        "இந்த டோக்கன்களை ரகசியமாக வைத்திருங்கள். இவற்றை வைத்திருப்பவர் உங்கள் கணக்கில் செயல்பட முடியும்.",
      title: "உங்கள் தற்காலிக அணுகல் டோக்கன்"
    },
    language: "மொழி",
    manager: "மேலாளர்",
    managerPage: {
      accountNowManaged: "கணக்கு மாற்றியில் கணக்கு காட்டப்பட்டது",
      accountNowUnmanaged: "கணக்கு மாற்றியில் இருந்து கணக்கு மறைக்கப்பட்டது",
      activeSignlessKeyRotationDue:
        "உங்கள் அமைதியான பதிவு அமர்வு விசை 30 நாட்களுக்கும் மேல் பழையது. இங்கே அகற்றி, பயன்பாடு கேட்கும்போது அமைதியான பதிவை புதுப்பிக்கவும்.",
      addingManager: "மேலாளரைச் சேர்க்கிறது…",
      addManager: "மேலாளரைச் சேர்",
      addManagerModal: "கணக்கு மேலாளரைச் சேர்",
      addressPlaceholder: "{address} அல்லது wagmi",
      canSpendFunds: "நிதியைச் செலவிட முடியும்",
      docsLink: "கணக்கு மேலாளர்கள் எவ்வாறு செயல்படுகிறார்கள்",
      emptyManaged: "நீங்கள் எந்தக் கணக்கையும் நிர்வகிக்கவில்லை!",
      emptyManagers: "கணக்கு மேலாளர்கள் சேர்க்கப்படவில்லை!",
      emptyUnmanaged: "நீங்கள் எந்தக் கணக்கையும் மறைக்கவில்லை",
      failedLoadManaged: "நிர்வகிக்கப்படும் கணக்குகளை ஏற்ற முடியவில்லை",
      failedLoadManagers: "கணக்கு மேலாளர்களை ஏற்ற முடியவில்லை",
      failedLoadUnmanaged: "மறைக்கப்பட்ட கணக்குகளை ஏற்ற முடியவில்லை",
      hideAccount: "மறை",
      lensManagerBadge: "Lens மேலாளர்",
      managedIntro: "ஒரே உரிமையாளரால் நிர்வகிக்கப்படும் Lens கணக்குகள்.",
      managerAccessRotationDue:
        "இந்த மேலாளர் 7 நாட்களாக பயன்படுத்தப்படவில்லை. இனி தேவையில்லை என்றால் அகற்றவும்.",
      managerAdded: "மேலாளர் வெற்றிகரமாக சேர்க்கப்பட்டார்",
      managerRemoved: "மேலாளர் வெற்றிகரமாக அகற்றப்பட்டார்",
      managersIntro:
        "மேலாளர்கள் உங்கள் சார்பாக இடுகை மற்றும் கருத்து போன்ற செயல்களுக்குப் பயன்படுத்தப்படுகிறார்கள். செலவு அனுமதிகளை வழங்க வேண்டாம்.",
      managersRemoved: "{count} மேலாளர்கள் நீக்கப்பட்டனர்",
      pageTitle: "மேலாளர் அமைப்புகள்",
      removeSelected: "தேர்ந்தெடுத்தவற்றை நீக்கு ({count})",
      selectAllManagers: "அனைத்தையும் தேர்ந்தெடு",
      showAccount: "காட்டு",
      staleSignlessKeyRotationDue:
        "இந்த அமைதியான பதிவு அமர்வு விசை 30 நாட்களுக்கும் மேல் பழையது; பயன்பாட்டில் இல்லாமல் இருக்கலாம். ஆபத்தை குறைக்க அகற்றவும்.",
      tabManaged: "கணக்குகள்",
      tabManagers: "மேலாளர்கள்",
      tabUnmanaged: "மறைக்கப்பட்டவை",
      title: "மேலாளர் அமைப்புகள்",
      unmanagedIntro: "உங்கள் மேற்பார்வையில் உள்ள ஆனால் நிர்வகிப்பில் இல்லாத கணக்குகள்.",
      wrongWalletDescription:
        "இந்த கணக்கை நிர்வகிக்க சரியான பணப்பைக்கு மாற வேண்டும். இந்த கணக்கை நிர்வகிக்க சரியான பணப்பைக்கு மாறவும்.",
      wrongWalletTitle: "சரியான பணப்பைக்கு மாறு"
    },
    monetize: "சூப்பர் பின்தொடர்",
    monetizePage: {
      amount: "தொகை",
      enterValidAmount: "செல்லுபடியாகும் தொகையை உள்ளிடவும்",
      pageTitle: "பணமாக்கல் அமைப்புகள்",
      payableIn: "{symbol} இல் செலுத்தக்கூடியது",
      superFollow: "சூப்பர் பின்தொடர்",
      superFollowDescription:
        "புதிய பின்தொடர்பவர்களுக்கு ஒருமுறை {symbol} கட்டணம் அமைக்கவும்.",
      superFollowRemoved: "சூப்பர் பின்தொடர் நீக்கப்பட்டது",
      superFollowUpdated: "சூப்பர் ஃபாலோ புதுப்பிக்கப்பட்டது"
    },
    mutedWords: {
      add: "சேர்",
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
        "உங்கள் USDC கடனின் பாதுகாப்பு இடைவெளி குறையும்போது தகவல் பெறுங்கள்.",
      loanAlertsFailed: "இந்த அமைப்பைச் சேமிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
      loanAlertsTitle: "கடன் எச்சரிக்கைகள்",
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
    personalize: "தனிப்பயனாக்கு",
    personalizePage: {
      accountAddress: "கணக்கு முகவரி",
      accountUpdated: "கணக்கு புதுப்பிக்கப்பட்டது",
      apply: "பயன்படுத்து",
      avatar: "அவதார்",
      bio: "சுயவிவரம்",
      bioPlaceholder: "உங்களைப் பற்றி எங்களிடம் சொல்லுங்கள்!",
      cancel: "ரத்துசெய்",
      changeAvatar: "சுயவிவரப் படத்தை மாற்று",
      changeCover: "அட்டைப் படத்தை மாற்று",
      cover: "கவர்",
      coverOptimalSize: "உகந்த கவர் பட அளவு",
      cropAvatar: "படத்தை வெட்டு",
      cropCover: "கவர் படத்தை வெட்டு",
      cropHint: "நிலையை மாற்ற இழுக்கவும்",
      dropToUpload: "பதிவேற்ற விடவும்",
      imageHint:
        "PNG, JPG, GIF அல்லது WEBP · அதிகபட்சம் 20 MB · படத்தை புகைப்படம் அல்லது அட்டையின் மீது இழுக்கலாம்",
      imageTooLarge: "படங்கள் 20 MB அல்லது அதற்குக் குறைவாக இருக்க வேண்டும்",
      imageUnsupported: "PNG, JPG, GIF அல்லது WEBP படத்தைத் தேர்ந்தெடுக்கவும்",
      imageUploadFailed: "படத்தைப் பதிவேற்ற முடியவில்லை. மீண்டும் முயலவும்.",
      imageUploading: "படம் பதிவேற்றப்படுகிறது…",
      location: "இடம்",
      locationPlaceholder: "Miami",
      name: "பெயர்",
      namePlaceholder: "Gavin",
      pageTitle: "தனிப்பயனாக்கல் அமைப்புகள்",
      removeCover: "அட்டைப் படத்தை நீக்கு",
      title: "தனிப்பயனாக்கு",
      unsavedChanges: "சேமிக்கப்படாத மாற்றங்கள் உள்ளன",
      upload: "பதிவேற்று",
      validation: {
        bioMax: "சுயவிவரம் 260 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது",
        invalidWebsite: "செல்லாத வலைத்தளம்",
        locationMax: "இடம் 100 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது",
        nameMax: "பெயர் 100 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது",
        nameSymbols: "கணக்குப் பெயரில் கட்டுப்படுத்தப்பட்ட குறியீடுகள் இருக்கக்கூடாது",
        xMax: "X கைப்பிடி 100 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது"
      },
      website: "வலைத்தளம்",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "பெரிதாக்கு"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "அமர்வுகள்",
    sessionsPage: {
      currentDevice: "இந்த சாதனம்",
      empty: "நீங்கள் வேறு சாதனங்களில் உள்நுழையவில்லை!",
      expiresAt: "காலாவதி -",
      failedToLoad: "அமர்வுகளை ஏற்ற முடியவில்லை",
      lastAccessed: "கடைசி அணுகல் -",
      origin: "மூலம் -",
      pageTitle: "அமர்வு அமைப்புகள்",
      registered: "பதிவு செய்யப்பட்டது -",
      revokeConfirmDescription: "இந்த சாதனம் வெளியேற்றப்படும்; மீண்டும் உள்நுழைய வேண்டும்.",
      revokeConfirmTitle: "அமர்வை ரத்து செய்யவா?",
      revokeCurrentConfirmDescription:
        "இது உங்கள் தற்போதைய அமர்வு. ரத்து செய்தால் உடனே வெளியேற்றப்படுவீர்கள்.",
      revoked: "அமர்வு ரத்து செய்யப்பட்டது",
      title: "அமர்வுகள்"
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
    title: "அமைப்புகள்",
    username: "பயனர்பெயர்",
    usernamePage: {
      link: "இணை",
      linkConfirm: "இந்த பயனர்பெயரை உங்கள் கணக்குடன் இணைக்க விரும்புகிறீர்களா?",
      linkDescription:
        "பயனர்பெயரை உங்கள் கணக்குடன் இணைத்து பொதுவாகக் காட்டுங்கள்; மற்றவர்கள் உங்கள் தனித்துவ ஆன்லைன் அடையாளத்தின் அடிப்படையில் உங்களை அடையாளம் கண்டு இணைக்க முடியும்.",
      linkedTo: "இணைக்கப்பட்டது",
      linkHeading: "பயனர்பெயரை இணை",
      linkSuccess: "இணைக்கப்பட்டது",
      noUsernames: "இணைக்க பயனர்பெயர்கள் கிடைக்கவில்லை!",
      pageTitle: "பயனர்பெயர் அமைப்புகள்",
      title: "பயனர்பெயர்",
      unlinkDefaultHeading: "இயல்புநிலை பயனர்பெயர் இணைப்பை நீக்கு",
      unlinkDescription:
        "இயல்புநிலை பயனர்பெயர் இணைப்பை நீக்குவது உங்கள் கணக்கிலிருந்து அகற்றும்; மற்றவர்கள் உங்கள் தனித்துவ ஆன்லைன் அடையாளத்தின் அடிப்படையில் உங்களை அடையாளம் கண்டு இணைக்க முடியாது.",
      unlinkSuccess: "இணைப்பு நீக்கப்பட்டது"
    }
  },
  shared: {
    accountPreview: {
      notFound: "கணக்கு கிடைக்கவில்லை"
    },
    alert: {
      block: {
        description: "{username} ஐத் தடுக்க விரும்புகிறீர்களா?",
        success: "வெற்றிகரமாக தடுக்கப்பட்டது",
        title: "கணக்கைத் தடு"
      },
      deletePost: {
        confirm: "நீக்கு",
        description:
          "இதைச் செயல்தவிர்க்க முடியாது; உங்கள் கணக்கு, உங்களைப் பின்தொடர்பவர்களின் காலவரிசை மற்றும் Hey தேடல் முடிவுகளிலிருந்து அகற்றப்படும்.",
        failed: "இடுகையை நீக்க முடியவில்லை",
        success: "இடுகை நீக்கப்பட்டது",
        title: "இடுகையை நீக்கவா?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "{username} ஐ ஒலியடக்க விரும்புகிறீர்களா?",
        success: "வெற்றிகரமாக ஒலியடக்கப்பட்டது",
        title: "கணக்கை ஒலியடக்கு",
        unmuteDescription: "{username} ஒலியடக்கத்தை நீக்க விரும்புகிறீர்களா?",
        unmuteSuccess: "வெற்றிகரமாக ஒலியடக்கம் நீக்கப்பட்டது"
      },
      unblock: {
        success: "வெற்றிகரமாக தடை நீக்கப்பட்டது"
      },
      unfollow: {
        description: "இவர்களின் இடுகைகள் உங்கள் Following ஊட்டத்தில் இனி தோன்றாது.",
        title: "@{username} பின்தொடர்வதை நிறுத்தவா?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "மற்றவை",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "கலைஞரைச் சேர்",
      addCover: "கவரைச் சேர்",
      addTitle: "தலைப்பைச் சேர்",
      pause: "ஒலியை இடைநிறுத்து",
      play: "ஒலியை இயக்கு",
      validation: {
        invalidArtist: "செல்லாத கலைஞர் பெயர்",
        invalidCover: "செல்லாத கவர் படம்",
        invalidTitle: "செல்லாத ஆடியோ தலைப்பு"
      }
    },
    avatarAlt: "அவதார்",
    chooseFile: "கோப்பைத் தேர்ந்தெடு",
    error: {
      copied: "நகலெடுக்கப்பட்டது",
      copyDetails: "பிழை விவரங்களை நகலெடு",
      description:
        "எங்கள் பக்கத்தில் ஏதோ தவறு நேர்ந்தது. பக்கத்தைப் புதுப்பிக்க முயற்சிக்கவும்.",
      pageTitle: "500",
      refresh: "புதுப்பி",
      reportHint: "இந்தப் பிழையை Hey குழுவிடம் தெரிவிக்கவும்.",
      supportEmail: "support@hey.xyz",
      title: "ஏதோ தவறு நேர்ந்ததாகத் தோன்றுகிறது!"
    },
    feed: {
      scrollRestoreFailed: "உருளல் நிலையை மீட்டமைக்க முடியவில்லை"
    },
    followers: {
      failedToLoad: "பின்தொடர்பவர்களை ஏற்ற முடியவில்லை",
      failedToLoadFollowing: "பின்தொடர்பவர்களை ஏற்ற முடியவில்லை",
      failedToLoadMutual: "பரஸ்பர பின்தொடர்பவர்களை ஏற்ற முடியவில்லை"
    },
    modal: {
      actions: {
        empty: "செயல்கள் இல்லை.",
        failedToLoad: "செயல்களை ஏற்ற முடியவில்லை"
      },
      deposit: "வைப்பு",
      dislikes: {
        empty: "விருப்பின்மைகள் இல்லை.",
        failedToLoad: "விருப்பின்மைகளை ஏற்ற முடியவில்லை"
      },
      likes: {
        empty: "விருப்பங்கள் இல்லை.",
        failedToLoad: "விருப்பங்களை ஏற்ற முடியவில்லை"
      },
      pinPost: "Pin to profile",
      reportAccount: "கணக்கைப் புகாரளி",
      reportPost: "இடுகையைப் புகாரளி",
      reposts: {
        empty: "மறுபதிவுகள் இல்லை.",
        failedToLoad: "மறுபதிவுகளை ஏற்ற முடியவில்லை"
      },
      superFollow: "சூப்பர் பின்தொடர்"
    },
    notFound: {
      accountMessage:
        "@{handle} என்ற பெயரில் கணக்கு இல்லை. பயனர் பெயரைச் சரிபார்த்து மீண்டும் முயலுங்கள்.",
      accountSearch: "கணக்குகளைத் தேடு",
      accountTitle: "இந்தக் கணக்கைக் கண்டுபிடிக்க முடியவில்லை",
      goHome: "முகப்புக்குச் செல்",
      message: "இந்தப் பக்கம் கிடைக்கவில்லை.",
      pageTitle: "404",
      redirecting: "முகப்புக்குச் செல்ல இன்னும் {seconds} விநாடி",
      title: "அடடா, வழி தவறிவிட்டீர்களா‽"
    },
    notLoggedIn: {
      message: "தொடர உள்நுழையவும்",
      pageTitle: "உள்நுழையவில்லை",
      title: "நீங்கள் உள்நுழையவில்லை"
    },
    post: {
      attachmentsPrepareFailed: "இணைப்புகளைத் தயாரிக்கும்போது ஏதோ தவறு நேர்ந்தது!",
      attachmentsUploadPartialFailed: "சில இணைப்புகள் பதிவேற்றம் தோல்வியடைந்தது",
      audioSizeLimit: "ஆடியோ அளவு {maxMb}MB க்குக் குறைவாக இருக்க வேண்டும்",
      editedSuccess: "இடுகை வெற்றிகரமாக திருத்தப்பட்டது!",
      editingFailed: "இடுகை திருத்தம் தோல்வியடைந்தது",
      fileFormatNotAllowed: "கோப்பு வடிவம் அனுமதிக்கப்படவில்லை.",
      imageSizeLimit: "பட அளவு {maxMb}MB க்குக் குறைவாக இருக்க வேண்டும்",
      stillProcessing:
        "இடுகை இன்னும் செயலாக்கத்தில் உள்ளது. சிறிது நேரத்தில் புதுப்பிக்கவும்.",
      uploadFailed: "பதிவேற்றும்போது ஏதோ தவறு நேர்ந்தது!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "வீடியோ அளவு {maxMb}MB க்குக் குறைவாக இருக்க வேண்டும்"
    },
    report: {
      description: "விளக்கம்",
      descriptionPlaceholder: "கூடுதல் விவரங்களை வழங்கவும்",
      failed: "புகாரளிக்க முடியவில்லை",
      reason: {
        account: {
          impersonation: "அடையாள மோசடி",
          other: "மற்றவை",
          repetitiveSpam: "மீண்டும் மீண்டும் வரும் ஸ்பாம்"
        },
        post: {
          animalAbuse: "விலங்கு துஷ்பிரயோகம்",
          directThreat: "நேரடி அச்சுறுத்தல்",
          fakeEngagement: "போலி ஈடுபாடு",
          harassment: "துன்புறுத்தல்",
          hateSpeech: "வெறுப்புப் பேச்சு",
          impersonation: "அடையாள மோசடி",
          manipulationAlgo: "அல்காரிதம் கையாளுதல்",
          misleading: "தவறான தகவல்",
          misuseHashtags: "ஹேஷ்டேக் தவறான பயன்பாடு",
          nudity: "நிர்வாணம்",
          offensive: "அவமானகரமான உள்ளடக்கம்",
          repetitive: "மீண்டும் மீண்டும் வரும் உள்ளடக்கம்",
          scam: "மோசடி",
          selfHarm: "சுய தீங்கு",
          somethingElse: "வேறு ஏதாவது",
          unauthorizedSale: "அனுமதியில்லாத விற்பனை",
          unrelated: "தொடர்பில்லாத உள்ளடக்கம்",
          violence: "வன்முறை"
        }
      },
      selectType: "வகையைத் தேர்ந்தெடு",
      submit: "புகாரளி",
      successAccount: "கணக்கு புகாரளிக்கப்பட்டது",
      successPost: "இடுகை புகாரளிக்கப்பட்டது",
      type: "வகை",
      validation: {
        commentMax: "கூடுதல் கருத்துகள் 260 எழுத்துகளை விட அதிகமாக இருக்கக்கூடாது"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "பொருந்தும் பயனர்கள் இல்லை",
      searching: "Searching…"
    },
    signupTitle: "பதிவு",
    tip: {
      balance: "இருப்பு:",
      enterValidAmount: "செல்லுபடியாகும் வெகுமதி தொகையை உள்ளிடவும்",
      loginToTip: "வெகுமதி அளிக்க உள்நுழையவும்",
      submit: "வெகுமதி",
      submitAmount: "வெகுமதி {amount}",
      submitLabeled: "வெகுமதி {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "தொகை",
      bridgeBaseToLensGho: "Lens வலைக்கு பாலம்",
      continueAction: "தொடரவும்",
      deposit: "வைப்பு {amount} {symbol}",
      depositSuccessful: "வைப்பு வெற்றியடைந்தது",
      enterValidAmount: "செல்லுபடியாகும் தொகையை உள்ளிடவும்",
      insufficientWalletBalance:
        "Lens-இல் இணைத்த பணப்பையில் போதுமான டோக்கன் இருப்பு இல்லை.",
      sufficientLensBalance:
        "உங்கள் Lens கணக்கில் போதுமான {symbol} உள்ளது ({balance}). தொடரலாம்.",
      topUpAccount: "Lens கணக்கு இருப்பை நிரப்பு",
      transferFailed: "மாற்றம் தோல்வியடைந்தது"
    },
    ui: {
      search: "தேடு"
    },
    video: {
      live: "LIVE",
      pause: "வீடியோவை இடைநிறுத்து",
      play: "வீடியோவை இயக்கு",
      streamOffline: "ஒளிபரப்பு ஆஃப்லைனில்",
      streamPrivate: "தனிப்பட்ட ஒளிபரப்பு"
    },
    wallet: {
      connectOrSwitch: "சரியான பணப்பையை இணைக்கவும் அல்லது மாற்றவும்!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "இந்த claim +7 HP போனஸைச் சேர்க்கிறது",
        cardAria: "தினசரி HP அட்டையைத் திற",
        claimableBonusHint: "இந்த claim +7 HP போனஸைச் சேர்க்கிறது",
        claimableHint: "+7 HP போனஸுக்கு இன்னும் {remaining} claim",
        claimableHintOne: "+7 HP போனஸுக்கு முன் கடைசி claim",
        claimableTitle: "+{hp} HP உங்களுக்காக காத்திருக்கிறது",
        claimButton: "+{hp} HP claim செய்",
        claimedTitle: "+{hp} HP பெற்றீர்கள்!",
        claimReady: "இப்போது பெறலாம்",
        completedSubtitle: "புதிய அட்டை நாளை தொடங்கும்",
        completedTitle: "+{hp} HP! அட்டை முடிந்தது",
        composeButton: "Post உருவாக்கு",
        excludedSubtitle: "இந்த கணக்கு HP வெகுமதிகளிலிருந்து விலக்கப்பட்டுள்ளது.",
        excludedTitle: "தினசரி HP கிடைக்கவில்லை",
        nextClaimIn: "அடுத்த claim {hours} மணி {minutes} நிமிடத்தில்",
        nextClaimInClock: "அடுத்த claim {hours}:{minutes}:{seconds} இல்",
        nextClaimInSeconds: "அடுத்த claim {minutes}:{seconds} இல்",
        nextHint: "+7 HP போனஸுக்கு இன்னும் {remaining} claim",
        notEligibleSubtitle:
          "Post, comment, repost, quote மற்றும் பங்கு வர்த்தகம்: ஒவ்வொன்றும் +{hp} HP, நாளொன்றுக்கு {max} HP வரை",
        notEligibleTitle: "இன்று ஒரு பணியை முடியுங்கள்",
        progress: "{progress}/7",
        stampBonus: "Claim 7 போனஸ்",
        stampEmpty: "Claim {step} காலி",
        stampFilled: "Claim {step} முடிந்தது",
        stampNext: "அடுத்த claim {step}",
        summary: "{progress}/7 claim, இந்த அட்டையில் +{hp} HP பெற்றது",
        todayTitle: "இன்றைய HP பெறப்பட்டது",
        tomorrowBonus: "நாளை +{hp} HP போனஸ்",
        tomorrowReward: "நாளை +{hp} HP",
        topUpHint: "புதிய பணிகள் முடிந்தன. இன்றைய பெறுதலில் சேர்க்கவும்",
        topUpSubtitle: "இன்றைய பெறுதலில் சேர்க்கப்பட்டது",
        unavailableSubtitle:
          "தானாக மீண்டும் முயற்சிக்கிறோம். சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
        unavailableTitle: "தினசரி HP இப்போது கிடைக்கவில்லை"
      },
      claimedTitle: "தினசரி +{hp} HP பெறப்பட்டது",
      claiming: "பெறப்படுகிறது...",
      cta: "+{hp} HP பெறுங்கள்",
      description: "இன்றைய பணிகள் +{hp} HP ஈட்டின. 00:00 UTC-க்கு முன் பெறுங்கள்.",
      error: "HP பெற முடியவில்லை",
      excludedDescription:
        "இந்தக் கணக்கு HP வெகுமதிகளில் இருந்து விலக்கப்பட்டுள்ளதால் தினசரி HP கிடைக்காது.",
      ineligibleDescription:
        "ஒவ்வொரு பணிக்கும் +{hp} HP: post, comment, repost, quote மற்றும் பங்கு வர்த்தகம். நாளொன்றுக்கு அதிகபட்சம் {max} HP.",
      maxedTitle: "எல்லா பணிகளும் முடிந்தன: இன்று +{hp} HP",
      moreTasksHint: "மீதமுள்ள பணிகளை முடித்து மேலும் +{hp} HP பெறுங்கள்",
      resetAt: "{time}க்கு மீட்டமைக்கப்படும்",
      success: "+{hp} HP உங்கள் கணக்கில் சேர்க்கப்பட்டது",
      tasks: {
        aria: "இன்றைய HP பணிகள்",
        claimed: "பெறப்பட்டது",
        comment: "கருத்து",
        heading: "இன்றைய பணிகள்",
        post: "இடுகை",
        quote: "மேற்கோள்",
        ready: "பெறத் தயார்",
        repost: "மீள்பதிவு",
        reward: "+{hp} HP",
        stockTrade: "பங்கு வர்த்தகம்",
        todo: "இன்னும் செய்யவில்லை"
      },
      title: "தினசரி Hey Points",
      todayTotal: "இன்று {hp}/{max} HP",
      topUpDescription:
        "புதிய பணிகள் மேலும் +{hp} HP ஈட்டின. இன்றைய பெறுதலில் சேர்க்கவும்.",
      ultraNudge: "Ultra-க்கு மாறுங்கள்: ஒரு பணிக்கு 2 HP, நாளொன்றுக்கு 10 HP வரை",
      unavailableDescription:
        "உங்கள் தினசரி HP இப்போது சரிபார்க்க முடியவில்லை. தானாக மீண்டும் முயற்சிக்கப்படும்."
    },
    julyLeaderboard: {
      cta: "லீடர்போர்டைப் பார்க்கவும்",
      description:
        "அதிக ஆசிரியர் பங்குகளைப் பெற்ற செயலில் உள்ள Basic, Pro மற்றும் Ultra உருவாக்கிகளில் முதல் 20 பேருக்கு மாதாந்திர GHO வெகுமதி வழங்கப்படும். லீடர்போர்டைப் பாருங்கள்.",
      prize: "மாதாந்திர GHO பரிசுகள்",
      title: "படைப்பாளர் விருதுகள்"
    },
    platformStats: {
      posts: "பார்க்கப்பட்ட இடுகைகள்",
      title: "Hey மொத்தம்",
      views: "பார்வைகள்"
    },
    popularCommunities: {
      memberPlural: "{count} உறுப்பினர்கள்",
      memberSingular: "{count} உறுப்பினர்",
      showMore: "அனைத்தையும் காண்",
      title: "பிரபல சமூகங்கள்"
    },
    postAuthor: {
      title: "ஆசிரியர்"
    },
    premium: {
      description: "பேட்ஜால் கவனிக்கப்படுங்கள், இடுகைகள் அதிகம் தெரியட்டும்.",
      featureBadge: "சுயவிவரம், இடுகைகள் மற்றும் குறிப்பிடல்களில் வண்ண சரிபார்ப்பு பேட்ஜ்",
      featureSupport: "Hey-ஐ ஆதரித்து ஒவ்வொரு உரையாடலிலும் தனித்து நிற்கவும்",
      learnMore: "திட்டங்களைக் காண்க",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Ultra-க்கு மேம்படுத்து",
        description: "மேல் இடம், தினமும் 2 மடங்கு HP, Ultra பேட்ஜ்.",
        featureBadge: "சுயவிவரம், இடுகைகள் மற்றும் குறிப்பிடல்களில் வண்ண Ultra பேட்ஜ்",
        featureEnterprise: "குழுக்களுக்கும் வணிகங்களுக்கும் சிறந்தது",
        title: "Ultra-க்கு மேம்படுத்து"
      },
      upgradeLabel: "மேம்படுத்து",
      upgradePro: {
        cta: "Pro-க்கு மேம்படுத்து",
        description: "யாரைப் பின்தொடர்வது பிரிவில் முன்னதாகத் தோன்றுங்கள்.",
        featureBadge: "சுயவிவரம், இடுகைகள் மற்றும் குறிப்பிடல்களில் வண்ண Pro பேட்ஜ்",
        title: "Pro-க்கு மேம்படுத்து"
      }
    },
    searchPlaceholder: "தேடு…",
    socialPayment: {
      description:
        "Hey சமூகக் கட்டணம் மூலம், உங்கள் இடுகைகளில் கருத்து, மறுபதிவு மற்றும் மேற்கோள்களுக்கு GHO கட்டணம் விதிக்கப்படுகிறது; ஒவ்வொரு கட்டணத்தின் பகுதியும் உங்களுக்கு வழங்கப்படுகிறது.",
      eyebrow: "வருவாய் பகிர்வு",
      featureComments: "கருத்து, மறுபதிவு மற்றும் மேற்கோள்களிலிருந்து வருவாய் பங்கு",
      featureOnChain:
        "கட்டணங்கள் Hey சமூகக் கட்டண விதிகளின்படி சங்கிலியில் விதிக்கப்படுகின்றன",
      featureReposts: "மறுபதிவு மற்றும் மேற்கோள்களிலிருந்து பங்கு பெறுங்கள்",
      learnMore: "சமூக கட்டணம்",
      title: "உங்கள் உள்ளடக்கத்திலிருந்து சம்பாதிக்கவும்"
    },
    stockMovers: {
      seeAll: "அனைத்து பங்குகள்",
      title: "இன்று அதிகம் நகர்ந்தவை"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "இப்போது பரிந்துரைகள் இல்லை.",
      loadRecommendationsFailed: "பரிந்துரைகளை ஏற்ற முடியவில்லை",
      loadSuggestionsFailed: "பரிந்துரைகளை ஏற்ற முடியவில்லை",
      showMore: "அனைத்தையும் காண்",
      suggestedForYou: "உங்களுக்குப் பரிந்துரைக்கப்பட்டது",
      title: "யாரைப் பின்தொடர்வது"
    }
  },
  stock: {
    actions: {
      announced: "அறிவிக்கப்பட்டது",
      applied: "செயல்படுத்தப்பட்டது",
      dividend: "பண ஈவுத்தொகை",
      effectiveDate: "{date} முதல் நடைமுறை",
      exDate: "எக்ஸ்-தேதி {date}",
      holderGainDividend:
        "கடைசி ஈவுத்தொகை மறுமுதலீடு செய்யப்பட்டு உங்கள் நிலையில் {amount} பங்குகளைச் சேர்த்தது.",
      holderGainSplit: "பங்குப் பிரிப்பு உங்கள் நிலையில் {amount} பங்குகளைச் சேர்த்தது.",
      note: "வரி மற்றும் கட்டணங்களுக்குப் பிறகு ஈவுத்தொகைகள் தானாக மறுமுதலீடு செய்யப்படும். உங்கள் டோக்கன் இருப்பு மாறாது; ஒவ்வொரு டோக்கனும் இப்போது அதிக பங்குகளைக் குறிக்கிறது.",
      other: "நிறுவன நடவடிக்கை",
      paymentDate: "{date} செலுத்தப்பட்டது",
      perShare: "ஒரு பங்குக்கு {value}",
      reverseSplit: "{to}:{from} தலைகீழ் பிரிப்பு",
      shareGrowth: "ஒரு டோக்கனுக்கு {value} பங்குகள்",
      showAll: "அனைத்தையும் காட்டு",
      showLess: "குறைவாகக் காட்டு",
      split: "{to}:{from} பங்குப் பிரிப்பு",
      title: "ஈவுத்தொகைகள் & பிரிப்புகள்",
      txAria: "BaseScan இல் பரிவர்த்தனையைப் பார் (புதிய தாவலில் திறக்கும்)"
    },
    browse: {
      amount: "{amount} பங்குகள்",
      assetClassStocks: "பங்குகள்",
      avgCost: "சராசரி விலை {value}",
      avgCostShort: "சராசரி",
      balancesLoading: "Base இல் உங்கள் இருப்புகள் படிக்கப்படுகின்றன…",
      breakdownByAssetClass: "சொத்து வகைப்படி",
      breakdownByStock: "பங்கு வகைப்படி",
      chartNoData: "வரைபடத் தரவு இல்லை",
      contract: "ஒப்பந்தம்",
      costBasis: "செலவு {value}",
      csvExported: "CSV பதிவிறக்கப்பட்டது",
      dayChange: "24 மணி",
      etfCategoryAll: "அனைத்து ETFகள்",
      etfCategoryAria: "ETF வகை",
      etfCategoryCommodities: "பொருட்கள்",
      etfCategoryCrypto: "கிரிப்டோ",
      etfCategoryEquities: "பங்குகள்",
      etfCategoryTreasuries: "கருவூலப் பத்திரங்கள்",
      etfEmpty: "இந்த வடிகட்டிக்கு பொருந்தும் ETFகள் இல்லை.",
      exportCsv: "CSV ஏற்றுமதி",
      hideAmounts: "தொகைகளை மறை",
      howItWorks: "இது எப்படி வேலை செய்கிறது?",
      introAddFunds: "Base-இல் USDC சேர்",
      introCompliance: "அமெரிக்க நபர்களுக்குக் கிடைக்காது.",
      introPointPrice:
        "ஒவ்வொரு டோக்கனும் உண்மையான பங்கின் விலையைப் பின்பற்றுகிறது; பங்கு பிரிப்பு, ஈவுத்தொகை உட்பட.",
      introPointTrade: "USDC மூலம் சில நொடிகளில் Hey-இலிருந்தே வாங்கவும் விற்கவும்.",
      introPointWallet:
        "டோக்கன்கள் உங்கள் சொந்த வாலட்டில் இருக்கும்; Hey அவற்றை வைத்திருப்பதில்லை.",
      ledgerTitle: "நிலைகள் & CSV",
      marketClosed: "அமெரிக்கச் சந்தை மூடியுள்ளது",
      marketOpen: "அமெரிக்கச் சந்தை திறந்துள்ளது",
      othersList: "மற்றவை · {count} பங்குகள்",
      pnlDownload: "பதிவிறக்கு",
      pnlNet: "மொத்த லாபம்/நஷ்டம்",
      pnlPartial:
        "சில பங்குகளின் வாங்கிய விலை தெரியவில்லை (பெறப்பட்டவை அல்லது வரலாற்றுக்கு வெளியே வாங்கியவை), எனவே அவை சேர்க்கப்படவில்லை.",
      pnlRealized: "விற்பனையிலிருந்து",
      pnlShare: "லாப/நஷ்ட அட்டையைப் பகிர்",
      pnlShareDialogTitle: "லாப/நஷ்ட அட்டை",
      pnlShowAmounts: "தொகைகளைக் காட்டு",
      pnlSyncing: "உங்கள் வர்த்தக வரலாறு படிக்கப்படுகிறது…",
      pnlUntracked: "{count} நிலைகளில் விலை தெரியவில்லை",
      portfolio7d: "7நாள்",
      positionTitle: "உங்கள் நிலை",
      rowPnlLabel: "மொத்தம்",
      sectorAi: "AI & சிப்ஸ்",
      sectorCrypto: "கிரிப்டோ",
      sectorEnergy: "ஆற்றல்",
      sectorFinance: "நிதி",
      sectorHealthcare: "சுகாதாரம்",
      sectorTech: "தொழில்நுட்பம்",
      sortAria: "வரிசைப்படுத்து",
      sortAToZ: "A முதல் Z வரை",
      sortChange: "24 மணி நேர மாற்றம்",
      sortHighFirst: "அதிகம் முதலில்",
      sortLowFirst: "குறைவு முதலில்",
      sortName: "A–Z",
      sortPnl: "லாபம்/நஷ்டம்",
      sortPopular: "பிரபலமானவை",
      sortPrice: "விலை",
      sortValue: "மதிப்பு",
      sortZToA: "Z முதல் A வரை",
      tabAll: "அனைத்துப் பங்குகள்",
      tabEtfs: "ETF",
      tabPositions: "என் நிலைகள்",
      tabsAria: "பங்குப் பட்டியல்",
      tabTradable: "Hey-இல் வாங்கலாம்",
      tabWatchlist: "கண்காணிப்புப் பட்டியல்",
      tokenInfo: "டோக்கன் விவரங்கள்",
      tradableEmpty: "இந்தப் பட்டியல் இன்னும் தயாராகிறது. ஒரு நிமிடம் கழித்து பார்க்கவும்.",
      unpricedHint:
        "இந்தப் பங்குகளுக்கு இன்னும் விலை இல்லை, எனவே மொத்தத்தில் சேர்க்கப்படவில்லை.",
      watchlistAdd: "கண்காணிப்புப் பட்டியலில் சேர்",
      watchlistEmpty:
        "உங்கள் கண்காணிப்புப் பட்டியல் காலியாக உள்ளது. சேர்க்க, பங்கின் பக்கத்தில் உள்ள நட்சத்திரத்தைத் தட்டவும்.",
      watchlistRemove: "கண்காணிப்புப் பட்டியலிலிருந்து நீக்கு"
    },
    detailTitle: "{name} ({symbol}) விலை மற்றும் வரைபடம்",
    empty: "Base-இல் இப்போது காட்டப்படும் டோக்கனாக்கப்பட்ட பங்குகள் இல்லை.",
    error: "பங்கு இருப்புகளை ஏற்ற முடியவில்லை. பின்னர் மீண்டும் முயற்சிக்கவும்.",
    holdings: "உங்கள் பங்கு இருப்புகள் (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "பங்கு இருப்புகள் ஏற்றப்படுகின்றன…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} விலை இல்லை",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Base-இல் பங்கின் மதிப்பை விட {percent} அதிகமாக வர்த்தகமாகிறது",
      below: "Base-இல் பங்கின் மதிப்பை விட {percent} குறைவாக வர்த்தகமாகிறது",
      hint: "Base-இல் டோக்கன் வர்த்தகமாகும் விலையைப் பங்கின் சொந்த விலையுடன் ஒப்பிடுகிறது.",
      inLine: "Base-இல் பங்கின் மதிப்புக்கு இணையாக வர்த்தகமாகிறது"
    },
    pricing: "விலை வருகிறது…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "இன்றைய வரம்பு",
      liquidity: "Base-இல் பூல் பணப்புழக்கம்",
      previousClose: "முந்தைய நிறைவு",
      source: "பங்கு தரவு: Yahoo Finance. பூல் தரவு: GeckoTerminal.",
      title: "முக்கிய புள்ளிவிவரங்கள்",
      volume: "Base-இல் 24 மணி நேர அளவு",
      yearRange: "52 வார வரம்பு"
    },

    whatIf: {
      amountAria: "தொகை",
      note: "கடந்த கால விலைகளின்படி. எதிர்காலத்துக்கு உறுதி அல்ல.",
      pickAria: "நிறுவனத்தைத் தேர்ந்தெடுங்கள்",
      sentence: "{period} {name} இல் {amount} போட்டிருந்தால், இன்று",
      share: "பகிர்",
      title: "அன்றே வாங்கியிருந்தால்?"
    }
  },
  stockLoan: {
    add: "சேர்",
    addAmount: "{amount} {symbol} சேர்",
    addHint: "இதைச் சேர்த்தால் உங்கள் பாதுகாப்பு இடைவெளி அதிகரிக்கும்",
    borrowNeedsMore: "முதலில் பிணை சேர்",
    borrowTab: "கடன் பெறு",
    cardFigure: "உங்கள் பங்குகளுக்கு அதிகபட்சம்",
    cardInvite:
      "இந்தப் பங்குகளில் ஒன்றைப் பிணையாக வைத்து, அதன் மதிப்பில் {percent} வரை USDC-ஆகப் பெறுங்கள். பங்கு உங்களுடையதாகவே இருக்கும்.",
    cardRate: "ஆண்டுக்கு {percent} வட்டி",
    changed: "விலை அல்லது நிபந்தனைகள் இப்போது மாறின. தொகையை மீண்டும் சரிபாருங்கள்.",
    collateral: "உங்கள் பிணை",
    collateralAdded: "பிணை சேர்க்கப்பட்டது",
    collateralKept:
      "பிணையில் உள்ள பங்குகளை விற்க முடியாது, ஆனால் அவை உங்கள் போர்ட்ஃபோலியோவில் தொடர்ந்து கணக்கிடப்படும்.",
    collateralNote: "{amount} பிணையாக",
    collateralRemoved: "பங்குகள் உங்கள் வாலட்டுக்குத் திரும்பின",
    collateralTab: "பிணை",
    collateralTag: "பிணை",
    connect: "தொடர வாலட்டை இணைக்கவும்.",
    done: "முடிந்தது",
    filter: "பிணையாக வைக்கலாம்",
    freeInPool: "நிதியில் கிடைப்பது",
    getUsdc: "{amount} USDC பெறு",
    getUsdcIdle: "USDC பெறு",
    howCollateral:
      "உங்கள் பங்கைப் பிணையாக வைக்கிறீர்கள். அது உங்களுடையதாகவே இருக்கும், உங்கள் போர்ட்ஃபோலியோவிலும் கணக்கிடப்படும்.",
    howRepay:
      "எப்போது வேண்டுமானாலும் திருப்பிச் செலுத்தலாம், கெடு இல்லை. கடன் முடிந்ததும் பங்கு உங்களிடம் திரும்பும்.",
    howRisk:
      "Hey உங்களைப் பாதுகாப்பான வரம்பில் வைத்திருக்கும்: பங்கு தன் மதிப்பில் சுமார் மூன்றில் ஒரு பங்கை இழக்கும் வரை எதுவும் விற்கப்படாது. அதற்குக் கீழே சென்றால், கடனை ஈடுகட்ட ஒரு பகுதி விற்கப்படும்.",
    howUsdc:
      "USDC சில நொடிகளில் உங்கள் வாலெட்டுக்கு வரும். வட்டி ஆண்டுக்கு {percent}, மாறலாம்.",
    inWallet: "உங்கள் வாலட்டில் {amount}",
    keepsShares: "உங்களதே",
    lendAmount: "{amount} USDC செலுத்து",
    lendBalance: "நீங்கள் கடனளித்த USDC",
    lendDone: "USDC செலுத்தப்பட்டது",
    lendNote:
      "பங்குகளைப் பிணையாக வைப்பவர்களுக்கு உங்கள் USDC கடனாக வழங்கப்படும். அதைத் திரும்பப் பெற நிதியில் USDC இருப்பு இருக்க வேண்டும்.",
    lendOffer: "உங்கள் USDC மூலம் வருமானம் பெறுங்கள்",
    lendPowered: "உங்கள் USDC Aave V4 இல் செலுத்தப்படும்.",
    lendRate: "ஆண்டுக்கு {percent}",
    lendTab: "செலுத்து",
    loan: "உங்கள் USDC கடன்",
    loanLeft: "மீதக் கடன்",
    lockedEmpty: "இப்போது கடன் பெற USDC எதுவும் இல்லை",
    lockedFull: "பிணை வரம்பு நிறைந்துவிட்டது",
    lockedPaused: "தற்போது இல்லை",
    manageCollateral: "பிணையை நிர்வகி",
    marketUnavailable: "கடன் நிபந்தனைகளை ஏற்ற முடியவில்லை.",
    needBody:
      "வாங்கியதும் இங்கே பிணையாக வைத்து, அதன் மதிப்பில் {percent} வரை USDC-ஆகப் பெறுங்கள். பங்கு உங்களுடையதாகவே இருக்கும்.",
    needMore: "இன்னும் கொஞ்சம் {symbol} தேவை",
    needOne: "முதலில் இந்தப் பங்குகளில் ஒன்று தேவை",
    needStock: "முதலில் கொஞ்சம் {symbol} தேவை",
    netValue: "கடன் போக {value}",
    noDebt: "கடன் இல்லை",
    noDueDate: "கெடு இல்லை",
    notCollateral: "பிணையாகப் பயன்படுத்தப்படவில்லை",
    noteBody: "விற்காமலே மதிப்பில் {percent} வரை USDC",
    noteTitle: "பிணையாக வைக்கலாம்",
    nothingToAdd: "பிணையாக வைக்கக்கூடிய வேறு பங்கு உங்களிடம் இல்லை.",
    offer: "விற்காமல் USDC பெறுங்கள்",
    overLimit: "பாதுகாப்பான வரம்பு {value} USDC.",
    payAmount: "{amount} USDC திருப்பிச் செலுத்து",
    payIdle: "திருப்பிச் செலுத்து",
    payOff: "முழுக் கடனையும் அடை",
    penalty: "விற்கப்பட்டால் அபராதம்",
    pickAmount: "தொகையைத் தேர்ந்தெடு",
    pickHint: "தொகையைத் தேர்ந்தெடுத்ததும், விலை எவ்வளவு குறையலாம் என்பது இங்கே தெரியும்.",
    powered: "இந்தக் கடனை Aave V4 வழங்குகிறது.",
    priceFrozen:
      "சந்தை மூடப்பட்டுள்ளது, {time} திறக்கும். அப்போது விலை திடீரென மாறலாம், எனவே சிறிது இடைவெளி விடுங்கள்.",
    putUp: "பிணை வை",
    readError: "பிணையாக உள்ள உங்கள் பங்குகளைப் படிக்க முடியவில்லை, எனவே அவை இங்கே இல்லை.",
    receivedTitle: "USDC உங்கள் வாலட்டில் உள்ளது",
    removable: "{amount} வரை நீக்கலாம்",
    remove: "நீக்கு",
    removeAmount: "{amount} {symbol} நீக்கு",
    repaid: "கட்டணம் பெறப்பட்டது",
    repaidAll: "உங்கள் கடன் அடைக்கப்பட்டது",
    repayTab: "திருப்பிச் செலுத்து",
    returned: "உங்கள் வாலட்டுக்குத் திரும்பியது",
    safety: "பாதுகாப்பு இடைவெளி",
    safetyFixAdd:
      "மீண்டும் பாதுகாப்பாக இருக்க {usdc} USDC செலுத்துங்கள் அல்லது {amount} {symbol} சேருங்கள்.",
    safetyFixPay: "மீண்டும் பாதுகாப்பாக இருக்க {usdc} USDC செலுத்துங்கள்.",
    salePrice: "விற்கப்படும் விலை",
    saleValue: "விற்கப்படும் மதிப்பு",
    sellLocked:
      "உங்கள் {amount} பங்குகள் பிணையாக உள்ளன. விற்க, முதலில் அவற்றைப் பிணையிலிருந்து நீக்குங்கள்.",
    stateRisk: "ஆபத்து",
    stateSafe: "பாதுகாப்பு",
    stateWarn: "கவனம்",
    stepApprove: "அனுமதி கொடு",
    stepBorrow: "USDC பெறு",
    stepCollateral: "பிணை வை",
    stepDone: "முடிந்தது",
    stepFailed: "இந்தப் படி நிறைவேறவில்லை. பாதுகாப்பாக மீண்டும் முயலலாம்.",
    stepLend: "USDC செலுத்து",
    stepRepay: "திருப்பிச் செலுத்து",
    stepUnlend: "USDC எடு",
    stepWithdraw: "பங்குகளைத் திரும்பப் பெறு",
    tabsAria: "கடன் செயல்",
    takeBack: "என் பங்குகளைத் திரும்பப் பெறு",
    takeBackHint: "கடன் அடைந்ததும் முழுப் பிணையும்",
    today: "இன்று",
    unlendAmount: "{amount} USDC எடு",
    unlendDone: "USDC உங்கள் வாலட்டுக்குத் திரும்பியது",
    unlendTab: "எடு",
    upTo: "{value} வரை",
    useOther: "பதிலாக {symbol} பயன்படுத்து",
    willSell:
      "{symbol} {percent} குறைந்தால், கடனை ஈடுசெய்ய உங்கள் பங்குகளில் ஒரு பகுதி விற்கப்படும்.",
    willSellAll:
      "உங்கள் பிணையின் மொத்த மதிப்பு {percent} குறைந்தால், கடனை ஈடுசெய்ய ஒரு பகுதி விற்கப்படும்.",
    yearlyInterest: "ஆண்டு வட்டி",
    yearlyInterestVariable: "ஆண்டு வட்டி (மாறக்கூடியது)",
    yearlyYield: "ஆண்டு வருமானம் (மாறக்கூடியது)",
    youDeposit: "நீங்கள் செலுத்துவது",
    youPay: "நீங்கள் திருப்பிச் செலுத்துவது",
    youWithdraw: "நீங்கள் எடுப்பது"
  },
  tokenizedStock: {
    buy: "{symbol} வாங்கு",
    cardAria: "{symbol} டோக்கனாக்கப்பட்ட பங்கு அட்டை",
    cardsLabel: "இந்த இடுகையின் பங்கு அட்டைகள்",
    chartLoading: "விலை வரைபடம் ஏற்றப்படுகிறது.",
    chartSummary: "{range} காலத்திற்கான {symbol} விலை வரைபடம், {from} முதல் {to} வரை",
    chartUnavailable: "இந்தப் பங்கிற்கு இன்னும் விலை வரலாறு இல்லை.",
    complianceLink: "மேலும் அறிக",
    disclaimer: "அமெரிக்க நபர்களுக்கு வழங்கப்படுவதில்லை (Regulation S).",
    lastClose: "சந்தை மூடியுள்ளது · கடைசி நிறைவு {time}",
    priceUnavailable: "இன்னும் விலை இல்லை",
    priceUnavailableBody:
      "{name}-க்கு இன்னும் விலை வெளியிடப்படவில்லை. வெளியானதும் இங்கே தெரியும்.",
    range: {
      "1D": "1 நாள்",
      "1M": "1 மாதம்",
      "1Y": "1 வருடம்",
      "5D": "5 நாட்கள்",
      "5Y": "5 வருடங்கள்",
      "6M": "6 மாதங்கள்",
      MAX: "அதிகபட்சம்",
      YTD: "ஆண்டு முதல் இன்றுவரை"
    },
    rangeAria: "வரைபட வரம்பு",
    sell: "விற்",
    staleNotice: "இந்த விலை சமீபத்தியதாக இல்லாமல் இருக்கலாம்.",
    totalSupply: "மொத்த வழங்கல் {value}",
    trade: {
      addFunds: "{symbol} சேர்",
      approvalDoneSwapFailed:
        "ஒப்புதல் முடிந்தது, ஆனால் வர்த்தகம் நடக்கவில்லை. பாதுகாப்பாக மீண்டும் முயற்சிக்கலாம்.",
      balanceLabel: "இருப்பு {value} {symbol}",
      balanceUnavailable: "இருப்பு கிடைக்கவில்லை",
      bestQuoteLabel: "சிறந்த மேற்கோள்",
      buyAria: "Base இல் Hey மூலம் {symbol} வாங்கு",
      buyTab: "வாங்கு",
      cashAssetAria: "செலுத்த அல்லது பெறப் பயன்படும் சொத்து",
      confirmInWallet: "உங்கள் வாலெட்டில் உறுதிப்படுத்தவும். சிறிது நேரம் ஆகலாம்.",
      connectWallet: "பணப்பையை இணை",
      fundingLink: "Base இல் நிதி சேர்",
      insufficientGas: "பிணையக் கட்டணத்தை செலுத்த Base இல் சிறிது ETH வைத்திருங்கள்.",
      insufficientToken: "Base இல் போதுமான {symbol} இல்லை.",
      maxButton: "அதிகபட்சம்",
      noPriceShort: "விலைக்காக காத்திருக்கிறது",
      priceImpactLabel: "விலை தாக்கம்",
      progressLabel: "வர்த்தை முன்னேற்றம்",
      quickAmountsAria: "விரைவு தொகைகள்",
      quoteFailed: "இந்த தொகைக்கு விலை இல்லை. சிறிய தொகையை முயற்சிக்கவும்.",
      quoteNoLiquidity: "இந்தப் பங்கை Base-இல் இன்னும் வாங்கவோ விற்கவோ முடியாது.",
      receiptTitle: "வர்த்தை உறுதிப்படுத்தப்பட்டது",
      receiveValueUsd: "≈ {value}",
      sellAria: "Base இல் Hey மூலம் {symbol} விற்",
      sellTab: "விற்",
      shallowPoolNotice:
        "இந்தப் பங்கு Base-இல் குறைவாகவே வர்த்தகமாகிறது, எனவே இந்த வர்த்தகம் சந்தை விலையிலிருந்து {percent} விலகி நிறைவேறும். மேலே காட்டப்படும் தொகையே உங்களுக்குக் கிடைக்கும்.",
      shareTrade: "பகிர்",
      sideAria: "வர்த்தை திசை",
      tradingUnavailable: "வர்த்தை இப்போது கிடைக்கவில்லை.",
      tradingUnavailableShort: "கிடைக்கவில்லை",
      transfersPaused: "இந்தப் பங்கின் வர்த்தகம் இடைநிறுத்தப்பட்டுள்ளது.",
      transfersPausedShort: "இடைநிறுத்தம்",
      unitPriceLabel: "விலை",
      viewTransaction: "பரிவர்த்தனை",
      waitingForPrice: "விலை வெளியிடப்பட்டவுடன் வாங்குதல் விற்றல் தானாக செயல்படும்.",
      youPay: "நீங்கள் செலுத்துவது",
      youReceive: "நீங்கள் பெறுவது"
    },
    updatedAt: "கடைசி புதுப்பிப்பு {time}"
  },
  wallet: {
    activity: {
      empty: "இன்னும் கொடுப்பனவு இல்லை. உங்கள் முதல் இடுகை அதை மாற்றலாம்.",
      loadError: "வருவாயை ஏற்ற முடியவில்லை. பின்னர் முயற்சிக்கவும்.",
      loadMore: "முந்தைய நாட்களைக் காட்டு",
      retry: "மீண்டும் முயற்சி",
      viewOnExplorer: "எக்ஸ்ப்ளோரரில் பார்"
    },
    addressCopied: "Lens கணக்கு முகவரி நகலெடுக்கப்பட்டது",
    addressCopyFailed: "முகவரியை நகலெடுக்க முடியவில்லை",
    balance: "இருப்பு",
    bridge: "பாலம்",
    bridgeNote: "வேறு வலைகள்",
    copyAddressLabel: "Lens கணக்கு முகவரியை நகலெடு",
    deposit: {
      title: "வைப்பு"
    },
    depositNote: "பணம் சேர்",
    earnings: "உங்கள் வருமானம்",
    earningsNote:
      "உங்கள் இடுகைகளை விரும்பும், பதிலளிக்கும், பகிரும் போது சம்பாதிக்கிறீர்கள்.",
    lastWeek: "கடந்த 7 நாட்கள்",
    lensAccount: "Lens கணக்கு",
    lensOnly: "Lens வலையில் மட்டுமே இதற்கு அனுப்பவும்.",
    notLoggedIn: {
      pageTitle: "பணப்பை"
    },
    paymentCount: "{count} முறை",
    paymentCountOne: "{count} முறை",
    payments: "கொடுப்பனவுகள்",
    showAllPayments: "அனைத்து {count} ஐயும் காட்டு",
    stocksNote: "வாங்கு, விற்பனை செய், அடமானம் வை",
    title: "பணப்பை",
    withdraw: {
      amountExceedsBalance: "தொகை இருப்பை விட அதிகம்",
      available: "கிடைக்கும்: {amount} {symbol}",
      connectOwnerHint: "இந்த Lens கணக்கை வைத்திருக்கும் பணப்பையை இணைக்கவும்",
      insufficientFunds: "போதுமான நிதி இல்லை",
      kept: "வலைக் கட்டணத்திற்கு வைக்கப்படும்",
      title: "திரும்பப் பெறு",
      withdrawalFailed: "திரும்பப் பெறுதல் தோல்வியடைந்தது",
      withdrawalSuccessful: "திரும்பப் பெறுதல் வெற்றி"
    },
    withdrawNote: "பணப்பைக்கு"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Hey மூடியிருக்கும்போதும் லைக், கருத்து, பின்தொடர்தல் மற்றும் டிப் அறிவிப்புகளைப் பெற விரும்புகிறீர்களா?",
    promptTitle: "Turn on notifications?"
  }
};

export default ta;
