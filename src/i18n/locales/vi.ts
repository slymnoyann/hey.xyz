import type en from "./en";

const vi: typeof en = {
  account: {
    accountOfAria: "Tài khoản của {name}",
    blockedByMe: "Bạn đã chặn {username}",
    blockedMe: "{username} đã chặn bạn",
    deleted: "Tài khoản đã bị xóa",
    deletedAccountName: "Tài khoản đã xóa",
    editAccount: "Chỉnh sửa tài khoản",
    editAccountShort: "Chỉnh sửa tài khoản",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Tham gia Hey để theo dõi @{name}",
        message: "Theo dõi để thấy bài mới của họ trong bảng tin của bạn.",
        title: "Bài đăng"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Tìm bài đăng của tài khoản này",
      searchEmpty: "Không có bài đăng khớp với",
      searchPlaceholder: "Tìm bài đăng"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} và {count} người nữa",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Đang theo dõi",
    followShort: "Theo dõi",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Cộng đồng đã thành lập"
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
    otherLensAccounts: "Các tài khoản Lens khác",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Nâng cấp",
    sendGiftUltra: "Tặng Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "và",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Đóng",
      comments: "bình luận",
      detailsIntro:
        "Số dư này tích lũy trên chuỗi khi người khác sử dụng các hành động trả phí trên nội dung đó, chẳng hạn như",
      detailsOutro:
        ", theo cấu hình của ứng dụng. Số liệu được đọc từ giao thức và chỉ mang tính thông tin; chúng không đại diện cho tiền trong ví được kết nối của bạn.",
      openEarningsAria: "Mở giải thích về thu nhập thanh toán xã hội",
      openPostEarningsAria:
        "Mở giải thích về thu nhập thanh toán xã hội cho bài đăng này",
      postSummaryOther:
        "Tác giả của bài đăng này đã tích lũy được {amount} từ phí thanh toán xã hội cho ấn phẩm này trên Hey.",
      postSummaryOwner:
        "Bạn đã kiếm được {amount} từ bài đăng này từ phí thanh toán xã hội trên Hey.",
      quotes: "bài đăng trích dẫn",
      reposts: "đăng lại (mirrors)",
      summaryOther:
        "Tài khoản này đã kiếm được tổng cộng {amount} trên Hey từ phí thanh toán xã hội liên quan đến các ấn phẩm của nó.",
      summaryOwner:
        "Bạn đã kiếm được tổng cộng {amount} trên Hey từ phí thanh toán xã hội liên quan đến các ấn phẩm của bạn.",
      title: "Thu nhập thanh toán xã hội",
      tooltip:
        "Tổng {symbol} từ phí thanh toán xã hội ({amount}). Nhấp để biết chi tiết."
    },
    superFollowShort: "Theo dõi đặc biệt",
    unfollow: "Bỏ theo dõi",
    unfollowShort: "Bỏ theo dõi",
    viewCover: "Xem ảnh bìa"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription: "Bạn có thể đổi tài khoản sau trong menu hồ sơ.",
    chooseAccountTitle: "Bạn muốn đăng nhập bằng tài khoản nào?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Tham gia Hey để lưu bài đăng này",
      commentTitle: "Tham gia Hey để trả lời bài đăng này",
      followTitle: "Tham gia Hey để theo dõi @{name}",
      likeTitle: "Tham gia Hey để thích bài đăng này",
      postTitle: "Tham gia Hey để đăng bài",
      quoteTitle: "Tham gia Hey để trích dẫn bài đăng này",
      repostTitle: "Tham gia Hey để đăng lại bài này",
      tipTitle: "Tham gia Hey để gửi tiền tip",
      willFinish: "Đăng nhập và chúng tôi sẽ hoàn tất giúp bạn."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Bạn đã có tài khoản? Đăng nhập",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} có thể là của bạn",
      backToUsername: "Back to username",
      checking: "Đang kiểm tra…",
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
      requirements: "Miễn phí · Cần ví · Khoảng một phút",
      stepDone: "Xong",
      stepUsername: "Tên người dùng",
      stepWallet: "Ví",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Thử một trong những cái này:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules: "{min}–{max} ký tự, chữ thường, số và dấu gạch dưới",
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
      cancelRequest: "Hủy",
      confirmBody:
        "Sau khi phê duyệt, hãy quay lại Hey. Phần còn lại sẽ tự hoàn tất.",
      confirmTitle: "Xác nhận trong {name}",
      metaMaskBrowser: "Mở trong trình duyệt MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Mở {name}",
      sendingTitle: "Đang gửi yêu cầu đến ví của bạn…",
      walletApp: "ví",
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
      breadcrumb: "Đường dẫn",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Mở trình soạn bài viết",
      dismiss: "Đóng",
      imageCredit: "Nguồn ảnh",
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
      superFollow: "Theo dõi đặc biệt",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Không thể dùng bộ nhớ tạm trên trình duyệt này",
    conjunction: {
      and: "and"
    },
    copyFailed: "Sao chép thất bại",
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
      appNeedsRefresh: "Đã xảy ra lỗi trên trang này. Tải lại để tiếp tục.",
      chainSerializerUnavailable:
        "Trình tuần tự hóa giao dịch chuỗi không khả dụng",
      checkConnection: "Kiểm tra kết nối rồi thử lại.",
      gmNotSupportedOnNetwork: "GM không được hỗ trợ trên mạng này.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Nhập địa chỉ ví hợp lệ.",
      invalidSessionSigner: "Địa chỉ ký phiên không hợp lệ",
      signlessSessionMissing:
        "Thiếu khóa phiên đăng bài im lặng. Hoàn tất thiết lập để tiếp tục.",
      signlessSessionNotRegistered:
        "Khóa phiên đăng bài im lặng chưa được đăng ký làm quản lý tài khoản.",
      signlessSessionUnhealthy:
        "Đăng bài im lặng chưa được thiết lập đầy đủ. Hoàn tất thiết lập để tiếp tục.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau giây lát.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Chuỗi không được hỗ trợ",
      uploadToIpfsFailed: "Tải lên IPFS thất bại",
      walletAccountRequired: "Cần tài khoản ví",
      walletNotConnected: "Ví chưa được kết nối"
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
        "Hey là ứng dụng mạng xã hội phi tập trung nơi người dùng đăng bài, tương tác và kiếm tiền qua thanh toán xã hội trên đồ thị xã hội onchain không cần cấp phép.",
      defaultTitle: "Hey - Mạng xã hội phi tập trung"
    },
    network: {
      backOnline: "Đã trực tuyến lại. Đang làm mới…",
      offline:
        "Bạn đang ngoại tuyến. Bảng tin sẽ làm mới khi có kết nối trở lại."
    },
    reels: {
      backToStart: "Về đầu",
      commentsTitle: "Bình luận",
      hideControls: "Ẩn điều khiển",
      loadingMore: "Đang tải thêm…",
      loadMoreComments: "Tải thêm bình luận",
      open: "Mở reels",
      playbackSpeed: "Tốc độ phát",
      resetZoom: "Đặt lại",
      showControls: "Hiện điều khiển",
      swipeUpHint: "Vuốt lên để xem tiếp",
      title: "Reels",
      unmute: "Bật âm thanh",
      videoLoadFailed: "Không thể tải video",
      writeReply: "Viết phản hồi…"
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
      feeRetryHint: "Giữ tab này mở. Đợi một chút, rồi nhấn Thử lại.",
      noActiveConnection: "Không tìm thấy kết nối ví đang hoạt động.",
      socialPaymentDisconnected:
        "Không thể hoàn thành bước phí. Vui lòng thử lại."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Khám phá thành viên để theo dõi.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Đã sao chép mã nhúng!",
    codeHeading: "Mã nhúng",
    copyCode: "Sao chép mã",
    intro:
      "Nhúng bài đăng Hey công khai vào trang web của bạn bằng widget nhẹ. Dán liên kết bài đăng bên dưới để xem trước, hoặc sao chép mã từ menu Chia sẻ của bất kỳ bài nào.",
    linkDefaultHint:
      "Chưa có liên kết, nên đang hiển thị bài đăng mẫu mặc định.",
    linkHeading: "Liên kết bài đăng",
    linkInvalid: "Hãy dán liên kết bài đăng hey.xyz hợp lệ.",
    linkLabel: "URL bài đăng Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Chỉ có thể nhúng bài đăng công khai, không bị hạn chế. Bài đã xóa hoặc chỉ dành cho người theo dõi sẽ hiển thị trạng thái không khả dụng.",
    pageTitle: "Nhúng bài đăng",
    previewHeading: "Xem trước",
    title: "Nhúng bài đăng"
  },
  experience: {
    authors: "Tác giả trong 7 ngày",
    checkStatus: "Kiểm tra trạng thái",
    dailyIncluded:
      "HP nhận hằng ngày cũng được tính. Dấu thứ bảy cộng 7 HP một lần, kể cả Ultra.",
    discuss: "Khám phá",
    eligible:
      "{rank} thành viên đang hoạt động ({tiers}) có HP cao nhất nhận GHO.",
    finished: "Đã kết thúc",
    hpSplit:
      "Nhiệm vụ +{earned} HP · Đã nhận {taskHp} HP · Có thể nhận {claimable} HP",
    interests: "Chọn tối đa 3 sở thích",
    invalidSlippage: "Nhập trên 0 và dưới 100% (tối đa 2 số thập phân)",
    joinHint: "Đăng nhập, xem quy tắc rồi xác nhận tham gia.",
    latest: "Hoạt động gần nhất",
    skip: "Bỏ qua",
    today: "Hôm nay +{total} HP",
    tomorrowCap: "Ngày mai tối đa {max} HP từ nhiệm vụ",
    unconfirmed: "Chưa xác nhận. Kiểm tra trạng thái trước khi gửi lại."
  },
  footer: {
    developer: "Nhà phát triển",
    embed: "Nhúng",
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
      changePhoto: "Đổi ảnh cộng đồng",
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
      dismiss: "Đóng",
      title: "Tham gia Hey"
    },
    composer: {
      cta: "Tham gia Hey",
      description: "Chia sẻ suy nghĩ, thích và trả lời.",
      title: "Chuyện gì đang diễn ra?"
    },
    connectPrompt:
      "Xem nên theo dõi ai. Nhấn Theo dõi để tham gia Hey và bắt đầu xây dựng bảng tin của bạn.",
    followProfile: "Tham gia Hey để theo dõi @{name}",
    join: {
      description: "Thích, trả lời và kiếm GHO từ bài đăng của bạn.",
      login: "Đăng nhập",
      signup: "Tạo tài khoản",
      title: "Tham gia Hey"
    },
    loggedOut: "Bạn đã đăng xuất.",
    replyPrompt: "Đăng nhập để trả lời",
    walls: {
      analytics: {
        points:
          "Xem bài đăng của bạn được xem bao nhiêu lần · Tìm ngày và giờ tốt nhất · Theo dõi mức tương tác",
        title: "Tham gia Hey để xem phân tích của bạn"
      },
      bookmarks: {
        points:
          "Lưu bài đăng để đọc sau · Giữ riêng tư · Đọc trên mọi thiết bị",
        title: "Tham gia Hey để xem mục đã lưu"
      },
      groups: {
        points:
          "Giữ cộng đồng ở một nơi · Đăng cho thành viên · Quản lý nhóm của bạn",
        title: "Tham gia Hey để xem cộng đồng của bạn"
      },
      notifications: {
        points:
          "Xem ai đã thích và trả lời · Theo dõi lại người theo dõi mới · Không bỏ lỡ tiền tip",
        title: "Tham gia Hey để xem thông báo"
      },
      settings: {
        points: "Kiểm soát ai có thể trả lời · Ẩn từ và tài khoản · Quản lý ví",
        title: "Tham gia Hey để mở cài đặt"
      },
      wallet: {
        points: "Xem số dư GHO · Theo dõi thu nhập · Nạp và rút",
        title: "Tham gia Hey để mở ví"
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
        none: "Không cảnh báo",
        noneDescription: "Hiển thị bài viết này bình thường trên bảng tin",
        nsfw: "NSFW",
        nsfwDescription: "Nội dung người lớn hoặc không phù hợp nơi làm việc",
        sensitive: "Nhạy cảm",
        sensitiveDescription: "Nội dung gây khó chịu hoặc nhạy cảm",
        spoiler: "Spoiler",
        spoilerDescription: "Tiết lộ tình tiết hoặc bất ngờ",
        title: "Cảnh báo nội dung",
        toolbar: "Cảnh báo nội dung"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Đã lưu bản nháp",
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
        toggle: "Định dạng văn bản"
      },
      gif: "GIF",
      gifEmpty: "Không tìm thấy GIF",
      gifError: "Không thể tải GIF",
      gifPopular: "Phổ biến",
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
        thread: "Luồng",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Đang xác nhận…",
        countdownHoursMinutes: "{hours}g {minutes}p",
        countdownMinutes: "{minutes}p",
        deploy: "Deploy",
        deployConfirmed: "Giao dịch deploy đã được xác nhận.",
        deployOnly: "Chỉ deploy",
        deployOnNetwork: "Deploy trên {network}",
        deployOnNetworkAria: "Deploy trên {network}",
        empty: "No networks found",
        gmConfirmed: "Giao dịch GM đã được xác nhận.",
        gmInCountdown: "GM sau {countdown}",
        gmOnNetwork: "GM trên {network}",
        menuLabel: "Thẻ GM",
        networkLogoAlt: "Logo {network}",
        nextGmIn: "GM tiếp theo sau {countdown}",
        notSupportedOnNetwork: "GM không được hỗ trợ trên mạng này.",
        poweredBy: "Được hỗ trợ bởi OnchainGM",
        ready: "Sẵn sàng",
        sayGm: "GM",
        sayGmOnNetworkAria: "Nói GM trên {network}",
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
        toolbar: "Tùy chọn bài đăng"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Chuyển thành trích dẫn",
      quoteInsteadHint: "Bình luận không thể trích dẫn bài viết",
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
      saveDraft: "Lưu bản nháp",
      saveDraftFailed:
        "Không thể lưu bản nháp. Hãy sao chép văn bản trước khi đóng.",
      saveDraftMediaMessage:
        "Văn bản sẽ ở đây khi bạn quay lại. Ảnh, video và nội dung kèm theo khác không được lưu.",
      saveDraftMessage:
        "Văn bản sẽ ở đây khi bạn quay lại. Nội dung kèm theo như thăm dò không được lưu.",
      saveDraftTitle: "Lưu bản nháp?",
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
        empty: "Không có cổ phiếu phù hợp",
        error: "Không tải được cổ phiếu",
        hint: "Chọn một cổ phiếu để thêm thẻ vào bài đăng của bạn",
        search: "Tìm cổ phiếu…",
        title: "Thêm cổ phiếu",
        toolbar: "Thêm cổ phiếu"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Thanh công cụ soạn bài",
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
      allPostsShort: "Tất cả bài đăng",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Hiển thị các tài khoản khác đã chia sẻ cùng bản cập nhật",
      duplicateContentShared: "đã chia sẻ cùng bản cập nhật",
      duplicateContentShowLess: "Thu gọn",
      duplicateContentShowMore: "+{count} người khác",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Chưa có bài viết nào.",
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
      highlightsShort: "Khám phá",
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
      pinnedAllPosts: "Tất cả bài viết",
      pinnedAllPostsAria: "Hiện tất cả bài viết Hey trên thanh feed trang chủ",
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
        title: "Tham gia nhóm bạn quan tâm và tạo feed của riêng bạn",
        titleJoined: "Cộng đồng bạn đã tham gia"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Thêm ảnh",
      allDone: "Đã sẵn sàng",
      allDoneBody: "Bảng tin của bạn đã sẵn sàng. Tận hưởng Hey nhé!",
      continue: "Tiếp tục",
      dismiss: "Ẩn các bước đầu tiên",
      done: "Xong",
      firstPost: "Chia sẻ bài đăng đầu tiên",
      follow: "Theo dõi 3 người",
      goToFeed: "Đến bảng tin của tôi",
      joinGroup: "Tham gia một cộng đồng",
      profile: "Thêm ảnh đại diện và tiểu sử",
      subtitle: "Vài bước để bảng tin là của riêng bạn.",
      title: "Bắt đầu với Hey"
    },
    guestFeed: {
      message: "Thích, trả lời và bắt đầu kiếm tiền.",
      title: "Tham gia Hey"
    },
    hero: {
      subtitle:
        "Hey là nền tảng mạng xã hội phi tập trung và không cần cấp phép.",
      subtitleSecond: "Bắt đầu kiếm tiền từ nội dung của bạn ngay lập tức.",
      title: "Chào mừng đến Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Đang tải bài viết mới",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ bài viết mới",
    newPostsPlural: "{count} bài viết mới",
    newPostsShowAria: "Hiển thị {label}",
    newPostsSingular: "1 bài viết mới",
    noPostsFound: "Không tìm thấy bài đăng!",
    noPostsYet: "Chưa có bài viết nào!",
    pullToRefresh: {
      pull: "Kéo để làm mới",
      refreshing: "Đang làm mới…"
    },
    socialPaymentFeeCheckUnavailable:
      "Kiểm tra phí thanh toán xã hội tạm thời không khả dụng. Thử lại sau.",
    socialPaymentFeeFilterUnavailable:
      "Chúng tôi không thể xác minh phí thanh toán xã hội trên chuỗi. Bài viết và bình luận vẫn bị ẩn cho đến khi có kết nối blockchain.",
    suggested: {
      empty: "Không có gợi ý"
    }
  },
  installApp: {
    action: "Cài ứng dụng",
    gotIt: "Đã hiểu",
    stepAdd: "Chọn “Thêm vào MH chính”, rồi mở Hey từ đó",
    stepMenu: "Mở menu trình duyệt",
    stepShare: "Chạm vào biểu tượng Chia sẻ trong trình duyệt",
    stepsSubtitle: "Chỉ hai lần chạm, Hey nằm cạnh các ứng dụng khác.",
    stepsTitle: "Thêm vào MH chính",
    subtitle: "Nhanh và mượt hơn, ngay từ màn hình chính.",
    title: "Cài Hey trên điện thoại"
  },
  language: {
    chinese: "Tiếng Trung",
    description: "Chọn ngôn ngữ bạn muốn sử dụng trên Hey.",
    english: "Tiếng Anh",
    french: "Tiếng Pháp",
    german: "Tiếng Đức",
    indonesian: "Tiếng Indonesia",
    japanese: "Tiếng Nhật",
    malay: "Tiếng Mã Lai",
    russian: "Tiếng Nga",
    spanish: "Tiếng Tây Ban Nha",
    tamil: "Tiếng Tamil",
    title: "Ngôn ngữ",
    translation: {
      autoTranslate: "Tự động dịch bài viết",
      autoTranslateHint:
        "Tự động dịch các bài viết bằng ngôn ngữ khác trên bảng tin của bạn.",
      neverTranslateFrom: "Không bao giờ dịch từ",
      neverTranslateFromHint:
        "Luôn giữ nguyên bài viết bằng ngôn ngữ đã chọn mà không dịch.",
      off: "Tắt",
      skipKnownLanguages: "Bỏ qua ngôn ngữ trình duyệt",
      skipKnownLanguagesHint:
        "Bỏ qua dịch tự động cho các ngôn ngữ trình duyệt đã hỗ trợ.",
      title: "Dịch bài viết"
    },
    turkish: "Tiếng Thổ Nhĩ Kỳ",
    ukrainian: "Tiếng Ukraine",
    vietnamese: "Tiếng Việt"
  },
  lifi: {
    allChains: "Tất cả mạng",
    approving: "Cho phép tuyến này dùng {symbol} của bạn. Chưa có gì được gửi.",
    arrivedNotice: "Khoản chuyển của bạn đã đến",
    back: "Quay lại",
    balance: "Số dư {amount}",
    balanceFailed: "Không lấy được số dư",
    basePageDescription:
      "Base: cầu nối và hoán đổi đổi ETH lấy USDC trên Base, với báo giá trực tiếp của Hey trước khi xác nhận.",
    bestOf: "tốt nhất trong {count}",
    carriers: "Hỏi giá những bên nào?",
    carriersHint:
      "Bên bị tắt sẽ không được hỏi giá. Càng hỏi nhiều bên, giá càng tốt.",
    checkAmount: "Kiểm tra số lượng",
    checkRecipient: "Kiểm tra người nhận",
    checkWallet: "Sẽ đi ngay khi bạn xác nhận.",
    completedNote: "Tiền của bạn đã đến.",
    connectWallet: "Kết nối ví",
    cost: "Chi phí",
    costCarrier: "Phí vận chuyển",
    costMixed: "Vận chuyển và giá",
    costNetwork: "Phí mạng",
    costPrice: "Chênh lệch giá",
    custom: "Tùy chỉnh",
    declined: "Chưa được xác nhận trong ví. Không có gì được gửi.",
    duration: "Đến trong",
    dustHidden: "Đã ẩn {count} số dư nhỏ",
    elsewhere: "Trên mạng khác",
    emptySearch: "Không có token khớp với tìm kiếm đó.",
    enterAmount: "Nhập số lượng",
    exchangeFrom: "Bạn gửi gì?",
    exchangeTab: "Cầu nối & đổi",
    exchangeTo: "Bạn muốn nhận gì?",
    factFeeBody:
      "Bạn chỉ trả cho mạng và bên chuyển tiền. Bạn thấy rõ bao nhiêu trước khi gửi.",
    factFeeTitle: "Hey không thu phí",
    factFriendBody:
      "Trên Lens chỉ cần tên Hey. Trên mạng khác, hãy dán địa chỉ ví.",
    factFriendTitle: "Gửi được cho bạn bè",
    factPriceBody:
      "LI.FI, Relay, Across và Gas.zip được hỏi cùng lúc. Bên để lại cho bạn nhiều nhất đứng đầu.",
    factPriceTitle: "Tự tìm giá tốt nhất",
    factWalletBody:
      "Hey không truy cập được ví của bạn. Không gì rời đi cho đến khi bạn xác nhận trong ví.",
    factWalletTitle: "Chỉ bạn mới chuyển được tiền",
    failedNote:
      "Giao dịch không thành công. Hãy kiểm tra số dư trước khi thử lại.",
    feeFree: "Không có",
    from: "Bạn gửi",
    gasEach: "Mỗi mạng",
    gasEmpty: "trống",
    gasForEach: "mỗi mạng {amount}",
    gasIntro: "Gửi khoản dùng để trả phí mạng đến nhiều mạng cùng lúc.",
    gasOut: "tạm hết",
    gasReserveRequired:
      "Hãy giữ lại một ít {symbol} cho phí mạng. Bạn có thể gửi tối đa {amount}.",
    gasTab: "Gas",
    gasWhere: "Mạng nào?",
    heyFee: "Phí của Hey",
    hideBalances: "Ẩn số dư",
    hideDust: "Ẩn số dư nhỏ",
    highImpact: "Tôi chấp nhận mất {amount} ({percent}).",
    history: "Các khoản chuyển của bạn",
    historyClear: "Xóa lịch sử",
    historyEmpty: "Chưa có khoản chuyển nào",
    historyEmptyHint:
      "Khoản đầu tiên sẽ hiện ở đây. Bạn vẫn theo dõi được dù đã đóng trang.",
    historyNote: "Chỉ lưu trên thiết bị này.",
    howItWorks: "Cách hoạt động",
    indexPageDescription:
      "Cầu nối và hoán đổi trên Hey chuyển ETH Base sang token gas của mạng khác, gồm GHO trên Lens, sau tuyến trực tiếp.",
    indexPageTitle: "Cầu nối và hoán đổi token trên Hey",
    insufficientCta: "Không đủ {symbol}",
    inYourWallet: "Trong ví của bạn",
    lensBridgeLink: "Mở cầu Lens",
    max: "Tối đa",
    minimum: "Ít nhất",
    modeLabel: "Chế độ cầu nối",
    mostTraded: "Giao dịch nhiều nhất",
    networkCount: "{count} mạng",
    networkHeading: "Cầu nối {name}",
    networkNotFound: "Không có mạng nào tên như vậy.",
    networkNotFoundDescription:
      "Mạng cầu nối này không có trên Hey. Mở danh mục và chọn một mạng EVM được hỗ trợ.",
    networkNotFoundTitle: "Không thấy mạng cầu nối | Hey",
    networkPageDescription:
      "{name}: cầu nối và hoán đổi gửi ETH Base tới {symbol}, token gas của {name}, qua tuyến trực tiếp của Hey.",
    networkPageTitle: "{name}: cầu nối và hoán đổi trên Hey",
    networks: "Mạng",
    networksFailed:
      "Không tải được các mạng. Hãy kiểm tra kết nối rồi thử lại.",
    newTransfer: "Chuyển khoản mới",
    noGas:
      "Bạn không có {symbol} trên {network} để trả phí mạng. Nếu ví không trả thay, giao dịch sẽ không thành công.",
    noRouteHint: "Hiện không có tuyến nào. Hãy thử số lượng hoặc token khác.",
    noRouteMuted:
      "Không bên nào đang bật chuyển được khoản này. Hãy bật thêm các bên khác trong cài đặt.",
    nothingSent:
      "Có vẻ chưa có gì rời khỏi ví của bạn. Hãy kiểm tra ví trước khi thử lại.",
    notListed: "Không có ở đây? Hãy nhập tên hoặc địa chỉ.",
    otherRecipient:
      "Khoản này gửi đến ví khác: {address}. Hãy kiểm tra, không thể hoàn tác.",
    ownerRequired: "Kết nối ví sở hữu tài khoản Lens này để dùng cầu nối.",
    ownerRequiredTitle: "Chuyển sang ví của chủ tài khoản",
    pageTitle: "Cầu nối",
    paste: "Dán",
    personReceived: "{name} đã nhận được tiền.",
    personReceives:
      "Khoản này gửi đến {address}. Đã gửi thì không thể lấy lại.",
    pin: "Ghim mạng",
    priceMoved: "Giá đã thay đổi. Trước đó là {amount}.",
    pricesFailed: "Không lấy được giá. Hãy kiểm tra kết nối rồi thử lại.",
    quoteAria: "Giá trực tiếp, tự cập nhật",
    quoting: "Đang tìm giá tốt nhất…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Bạn nhận",
    recentlyUsed: "Dùng gần đây",
    recipient: "Người nhận",
    recipientAddress: "Địa chỉ ví",
    recipientAddressPlaceholder: "Địa chỉ ví, bắt đầu bằng 0x",
    recipientFollowed: "Người bạn theo dõi",
    recipientForget: "Xóa {name} khỏi danh sách",
    recipientHint:
      "Để gửi cho bạn bè, hãy tìm tên Hey của họ hoặc dán địa chỉ ví.",
    recipientHintAddress:
      "Để gửi cho bạn bè, hãy dán địa chỉ ví của họ. Tên Hey chỉ dùng được trên Lens.",
    recipientInvalid: "Nhập một địa chỉ hợp lệ.",
    recipientIsBurn: "Địa chỉ này không có chủ. Tiền gửi vào đó sẽ mất.",
    recipientIsContract:
      "{address} là một hợp đồng trên {network}. Đừng gửi nếu không chắc có thể rút tiền ra.",
    recipientIsToken: "Đây là địa chỉ token, không phải ví.",
    recipientLensOnly:
      "{address} chỉ nhận được trên Lens. Với {network}, hãy nhập địa chỉ ví.",
    recipientOnConnect: "Có khi bạn kết nối ví",
    recipientOwnAccount: "Tài khoản Hey của bạn · {name}",
    recipientOwnAccountHint: "Để chi tiêu trên Hey",
    recipientPlaceholder: "Tên Hey hoặc địa chỉ 0x",
    recipientRecent: "Gửi gần đây",
    recipientTitle: "Ai nhận?",
    recipientUnused:
      "{address} chưa từng được dùng trên {network}. Hãy chắc chắn địa chỉ đúng, không thể hoàn tác.",
    recipientUse: "Gửi đến địa chỉ này trên {network}",
    refreshPrice: "Làm mới giá",
    refunded: "Tiền đã được hoàn lại",
    refundNote: "Không thể chuyển đến nên đã quay về ví gửi.",
    repeat: "Lặp lại",
    requestCopied: "Đã sao chép liên kết. Ai mở sẽ gửi cho bạn.",
    requestLink: "Liên kết trả tiền cho tôi",
    resetSettings: "Đặt lại mặc định",
    review: "Xem lại",
    reviewOnce: "Ví của bạn sẽ yêu cầu xác nhận.",
    reviewTwice:
      "Ví có thể hỏi hai lần: cho phép {symbol} trước, rồi xác nhận.",
    route: "Tuyến",
    routeBest: "Cân bằng",
    routeBestHint:
      "Ưu tiên tuyến để lại nhiều nhất, nhưng không bắt chờ lâu chỉ vì vài xu.",
    routeCheap: "Giá tốt nhất",
    routeCheapHint: "Tuyến để lại cho bạn nhiều nhất đứng đầu.",
    routeFast: "Nhanh nhất",
    routeFastHint: "Tuyến nhanh nhất đứng đầu. Có thể tốn hơn một chút.",
    routeLimit: "Tuyến này chuyển tối đa khoảng {amount} mỗi lần.",
    routeTitle: "Điều gì quan trọng hơn?",
    search: "Tìm",
    searchEverywhere: "Tìm trên mọi mạng",
    searchNetworkPlaceholder: "Tìm mạng",
    searchTokenPlaceholder: "Tìm theo tên hoặc địa chỉ",
    selectChain: "Chọn mạng",
    sendToSelf: "Ví của bạn",
    settings: "Cài đặt",
    shareTitle: "Chia sẻ giao dịch",
    showAllNetworks: "Tất cả {count} mạng",
    showFewerNetworks: "Thu gọn",
    slippage: "Mức biến động giá cho phép",
    slippageAuto: "Tự động",
    slippageHigh: "Mức này cao. Bạn có thể nhận ít hơn nhiều.",
    slippageHint:
      "Nếu giá biến động bất lợi quá {percent}, giao dịch sẽ bị hủy.",
    slippageLow: "Mức này quá thấp. Giao dịch có thể không thành công.",
    staleNote:
      "Hơn một ngày chưa có tin. Liên kết giao dịch cho biết tình trạng.",
    stalledHint: "Ví của bạn vẫn đang chờ. Hãy mở ví và tìm yêu cầu.",
    startBridge: "Gửi {amount} {symbol}",
    startSwap: "Hoán đổi",
    stateFailed: "Thất bại",
    stateRefunded: "Đã hoàn",
    stateStale: "Chưa có tin",
    statusCompleted: "Đã đến nơi",
    statusFailed: "Không thành công",
    statusPending: "Đang trên đường",
    statusPendingHint: "Bạn có thể rời trang này. Giao dịch vẫn tiếp tục.",
    stepSign: "Xác nhận trong ví của bạn",
    supportedNetworks: "Đến đâu?",
    swapCompleted: "Đã hoán đổi xong",
    swapDirection: "Đổi hướng",
    switchAccount: "Đổi tài khoản",
    switching: "Trước tiên hãy chuyển ví sang {network}.",
    tagCheapest: "Rẻ nhất",
    tokenBack: "Chọn token khác",
    tokenDoubt: "Chưa xác minh",
    tokenFlagged:
      "Kiểm tra bảo mật cho thấy {symbol} có rủi ro. Bạn có thể không bán lại được và mất tiền.",
    tokenFlaggedTitle: "Token rủi ro",
    tokenUnverified:
      "Ai cũng có thể dùng tên {symbol}, và token này chưa được xác minh. Hãy chắc chắn đây là địa chỉ của token bạn tìm.",
    tokenUnverifiedTitle: "Token chưa xác minh",
    tokenUse: "Vẫn dùng",
    topUp: "Thêm {amount} {symbol}",
    topUpHint: "Ở đó chưa có {symbol} để trả phí.",
    topUpMissing: "Tuyến này không hỗ trợ.",
    topUpRow: "Đi kèm",
    transaction: "Giao dịch",
    tryAgain: "Thử lại",
    unknownToken: "Địa chỉ này không có trong danh sách token.",
    unpin: "Bỏ ghim",
    useAmount: "Tiếp tục với {amount}",
    viewTransfer: "Xem",
    walletMissing:
      "Địa chỉ này là ví thông minh chưa có trên {network}. Tiền gửi đến đó có thể không lấy ra được.",
    walletMissingConsent: "Tôi biết. Vẫn gửi.",
    writeCoins: "Nhập số lượng theo token",
    writeDollars: "Nhập số tiền theo đô la",
    yourPick: "bạn chọn"
  },
  messages: {
    accept: "Chấp nhận",
    attach: "Đính kèm ảnh hoặc tệp",
    attachmentAfterAccept: "Chấp nhận để xem",
    attachmentEmpty: "Tệp này trống. Hãy chọn tệp khác.",
    attachmentOpen: "Mở tệp đính kèm",
    attachmentPreparing: "Đang chuẩn bị…",
    attachmentTapToReceive: "Chạm để tải xuống",
    attachmentTooLarge: "Tệp tối đa 25 MB.",
    block: "Chặn",
    blockedByMe:
      "Bạn đã chặn {name}. Hãy bỏ chặn trên hồ sơ của họ để xem và gửi tin nhắn.",
    blockedMe: "Bạn không thể nhắn tin cho {name}.",
    cannotSend: "Bạn hiện không thể gửi tin nhắn trong cuộc trò chuyện này.",
    conversations: "Cuộc trò chuyện",
    delivered: "Đã gửi đến",
    deliveryConnecting: "Đang kết nối với hộp thư của {name}…",
    deliveryWaiting: "Sẽ được gửi đến khi {name} mở Hey.",
    discard: "Xóa",
    emptyBody:
      "Bắt đầu trò chuyện với bất kỳ ai trên Lens. Tin nhắn đi theo tài khoản của bạn.",
    emptyTitle: "Chưa có tin nhắn",
    failed: "Chưa gửi được",
    firstMessageHint:
      "Đây là khởi đầu cuộc trò chuyện. Tin nhắn đầu tiên của bạn đến {name} dưới dạng yêu cầu nhắn tin.",
    guestPoints:
      "Nhắn tin cho bất kỳ ai trên Lens · Chấp nhận yêu cầu nhắn tin · Hộp thư đi theo tài khoản",
    guestTitle: "Tham gia Hey để xem tin nhắn",
    ignore: "Bỏ qua",
    loadEarlier: "Tải tin nhắn cũ hơn",
    loadFailed: "Không tải được tin nhắn",
    loading: "Đang tải tin nhắn",
    message: "Nhắn tin",
    newChat: "Tin nhắn mới",
    newChatPlaceholder: "Tìm người trên Lens",
    newMessagesBelow: "Tin nhắn mới",
    noConversations: "Chưa có cuộc trò chuyện nào.",
    noPreview: "Chưa có tin nhắn",
    noRequests: "Không có yêu cầu nhắn tin.",
    notSentRetry: "Chưa gửi được · Chạm để thử lại",
    placeholderTo: "Nhắn tin cho {name}",
    queued: "Đang chờ",
    removeAttachment: "Xóa tệp đính kèm",
    request: "Yêu cầu",
    requestBody: "{name} muốn nhắn tin cho bạn. Chấp nhận để trả lời.",
    requests: "Yêu cầu",
    requestsHint:
      "Người nhắn cho bạn lần đầu sẽ xuất hiện ở đây. Chấp nhận để trả lời, hoặc bỏ qua để xóa yêu cầu.",
    requestTitle: "Yêu cầu nhắn tin",
    send: "Gửi",
    sending: "Đang gửi",
    sent: "Đã gửi",
    signInAgain: "Đăng nhập lại để mở tin nhắn.",
    title: "Tin nhắn",
    tooLong: "Tin nhắn có thể dài tối đa 4.000 ký tự.",
    unread: "Chưa đọc",
    unreadCount: "{count} chưa đọc",
    viewProfile: "Xem hồ sơ"
  },
  navbar: {
    accountMenu: "Menu tài khoản",
    bookmarks: "Dấu trang",
    bridge: "Cầu nối",
    closeMenu: "Đóng menu",
    connect: "Connect",
    createPost: "Tạo bài viết",
    darkMode: "Chế độ tối",
    groups: "Cộng đồng",
    home: "Trangchủ",
    leaderboard: "Bảng xếp hạng",
    lightMode: "Chế độ sáng",
    login: "Đăng nhập",
    logout: "Đăng xuất",
    menu: "Menu",
    notifications: "Thông báo",
    premium: "Premium",
    profile: "Hồ sơ",
    search: "Tìm kiếm",
    settings: "Cài đặt",
    stock: "Cổ phiếu",
    support: "Hỗ trợ",
    switchAccount: "Chuyển tài khoản",
    switchAccountConnectWallet: "Kết nối ví để chuyển tài khoản",
    switchAccountFailedToLoad: "Không tải được tài khoản",
    switchAccountLoading: "Đang tải tài khoản",
    switchAccountNoWalletTitle: "Chưa kết nối ví",
    wallet: "Ví",
    yourAccount: "Tài khoản của bạn",
    yourProfile: "Hồ sơ của bạn"
  },
  notifications: {
    andName: "và {name}",
    andOthers: "và {count} người khác",
    approvedJoinRequest: "đã chấp nhận yêu cầu tham gia",
    collectedYour: "đã thu thập bài viết của bạn",
    collectedYourMany: "đã thu thập bài viết của bạn",
    commentedOnComment: "đã phản hồi bình luận của bạn",
    commentedOnPost: "đã bình luận bài viết của bạn",
    emptyActions: "Chưa có hành động nào",
    emptyComments: "Chưa có bình luận nào",
    emptyDislikes: "Chưa có lượt không thích nào",
    emptyInbox: "Hộp thư trống!",
    emptyInboxHint:
      "Lượt thích, phản hồi, người theo dõi mới và tip sẽ hiện ở đây.",
    emptyLikes: "Chưa có lượt thích nào",
    emptyMentions: "Chưa có lượt nhắc đến nào",
    emptyTips: "Chưa có tip nào",
    failedToLoad: "Không tải được thông báo",
    feed: {
      actions: "Hành động",
      all: "Tất cả",
      allShort: "Tất cả",
      comments: "Bình luận",
      commentsShort: "Bình luận",
      dislikes: "Không thích",
      dislikesShort: "Không thích",
      likes: "Lượt thích",
      likesShort: "Lượt thích",
      mentions: "Nhắc đến",
      mentionsShort: "Nhắc đến",
      tips: "Tip",
      tipsShort: "Tip"
    },
    followed: "đã theo dõi bạn",
    followedMany: "đã theo dõi bạn",
    followersModal: {
      empty: "No followers to show",
      title: "New followers"
    },
    likedComment: "đã thích bình luận của bạn",
    likedCommentMany: "đã thích bình luận của bạn",
    likedYour: "đã thích bài viết của bạn",
    likedYourMany: "đã thích bài viết của bạn",
    markAllRead: "Đánh dấu tất cả đã đọc",
    markRead: "Đã đọc",
    mentionedInComment: "đã nhắc đến bạn trong bình luận",
    mentionedInPost: "đã nhắc đến bạn trong bài viết",
    openNotification: "Mở thông báo",
    postDeleted: "Bài viết này đã bị xóa.",
    quotedPost: "đã trích dẫn bài viết của bạn",
    rejectedJoinRequest: "đã từ chối yêu cầu tham gia",
    repostedYour: "đã đăng lại bài viết của bạn",
    repostedYourMany: "đã đăng lại bài viết của bạn",
    selectToPreview: "Chọn thông báo để xem trước",
    tippedYou: "đã gửi tip cho bạn",
    tippedYour: "đã gửi tip cho bài viết của bạn",
    tippedYourWithAmount: "đã gửi tip {amount} {symbol} cho bài viết của bạn",
    tippedYouWithAmount: "đã gửi tip {amount} {symbol} cho bạn",
    today: "Hôm nay",
    tokenReceived: "Bạn đã nhận {amount} {symbol}",
    votedInYourPoll: "đã bình chọn khảo sát của bạn",
    votedInYourPollMany: "đã bình chọn khảo sát của bạn",
    yesterday: "Hôm qua",
    you: "bạn"
  },
  post: {
    actions: {
      comment: "Bình luận",
      commentsCount: "{count} Bình luận",
      dislike: "Không thích",
      like: "Thích",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Đăng lại",
      repostOrQuote: "Đăng lại hoặc Trích dẫn",
      repostsAndQuotesCount: "{count} Đăng lại và Trích dẫn",
      undislike: "Bỏ không thích",
      unlike: "Bỏ thích",
      views: "Lượt xem Hey"
    },
    collect: {
      available: "{count} còn lại",
      collected: "Đã thu thập",
      collectNow: "Thu thập ngay",
      collectors: "{count} người thu thập",
      collectorsTitle: "Người thu thập",
      count: "{count} lần thu thập",
      ended: "Bộ sưu tập này đã kết thúc",
      feeRecipients: "Người nhận phí",
      loginToCollect: "Đăng nhập để thu thập",
      percentCollected: "Đã thu thập {percent}%",
      platformFeeAmount: "~{fee} {currency} (2,5%)",
      revenue: "Doanh thu:",
      saleEndedOn: "Kết thúc bán:",
      saleEnds: "Kết thúc bán:",
      soldOut: "Bộ sưu tập này đã bán hết",
      success: "Thu thập thành công",
      title: "Thu thập",
      token: "Token:",
      unavailable: "Hành động thu thập không khả dụng"
    },
    contentWarning: {
      hidden: "Bài viết này được đánh dấu là {label}",
      hide: "Ẩn",
      nsfw: "NSFW",
      sensitive: "Nhạy cảm",
      show: "Hiện",
      spoiler: "Spoiler"
    },
    edited: " · Đã chỉnh sửa",
    editedLabel: "Đã chỉnh sửa",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Mở trên Hey",
      unavailable: "Không thể nhúng bài đăng này."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "đã đăng trong {name}",
      reposted: "đã đăng lại"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Đăng ký hành động cho bài viết thất bại và không thể tự động gỡ bài đăng.",
      configureFailed: "Đăng ký hành động cho bài viết thất bại",
      configureModuleFailed:
        "Không thể đăng ký mô-đun phí mạng. Bài đăng đã bị xóa; vui lòng thử lại.",
      executeDeleteFailed:
        "Thanh toán phí thất bại và không thể tự động xóa bài đăng. Xóa từ hồ sơ hoặc thử lại khi có GHO.",
      feeNotPaid:
        "Bài đăng chưa được lưu: phí mạng GHO chưa được thanh toán. Hãy nạp GHO vào tài khoản Lens của bạn rồi thử lại.",
      feeStillPending:
        "Phí mạng vẫn đang chờ. Bài đăng của bạn vẫn được lưu; nạp GHO và thử lại.",
      feeUnpayable:
        "Không thể thanh toán phí mạng này nữa: bài gốc của chuỗi đã bị xóa on-chain. Không còn khoản nào phải trả.",
      gasBalanceRequired:
        "Hành động này cần GHO cho phí gas mạng trong ví đã kết nối. Tài trợ không khả dụng và tài khoản Lens không thể trả gas trực tiếp.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Đang thanh toán phí mạng từ tài khoản Lens của bạn. Giữ tab này mở.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "Phí mạng cho bài đăng này đã được thanh toán.",
      resumeFailed: "Không thể hoàn thành phí mạng đang chờ. Vui lòng thử lại.",
      resumeInProgress: "Đang tiếp tục phí mạng đang chờ…",
      resumeSuccess: "Phí mạng đang chờ đã hoàn tất.",
      retryFeeStep: "Thử lại bước phí",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Bài đăng đã bị gỡ vì phí mạng không được hoàn tất đúng hạn.",
      socialPaymentFailed: "Thanh toán xã hội không thành công",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Xem phí đang chờ"
    },
    hiddenByAuthor: "{type} đã bị tác giả ẩn",
    hiddenComments: {
      hide: "Ẩn bình luận đã ẩn",
      show: "Hiện bình luận đã ẩn",
      toggleAria: "Bật/tắt bình luận đã ẩn"
    },
    linkPreview: {
      sharedLink: "Liên kết được chia sẻ"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Dấu trang",
      bookmarkSuccess: "Đã thêm dấu trang!",
      copyCommentText: "Sao chép nội dung bình luận",
      copyEmbedCode: "Sao chép mã nhúng",
      copyLink: "Sao chép liên kết",
      copyLinkAria: "Sao chép liên kết bài viết",
      copyPostText: "Sao chép nội dung bài viết",
      delete: "Xóa",
      edit: "Chỉnh sửa",
      embedCodeCopied: "Đã sao chép mã nhúng vào clipboard!",
      hideComment: "Ẩn bình luận",
      hideCommentSuccess: "Đã ẩn bình luận",
      linkCopied: "Đã sao chép vào clipboard!",
      more: "Tuỳ chọn",
      notInterested: "Không quan tâm",
      notInterestedSuccess: "Đã đánh dấu không quan tâm",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Gỡ dấu trang",
      report: "Báo cáo bài viết",
      share: "Chia sẻ",
      shareAria: "Chia sẻ bài viết",
      shareViaEmail: "Chia sẻ qua email",
      shareViaTelegram: "Chia sẻ trên Telegram",
      shareViaWhatsapp: "Chia sẻ trên WhatsApp",
      shareViaX: "Chia sẻ trên X",
      showTranslation: "Hiển thị bản dịch",
      textCopied: "Đã sao chép nội dung!",
      translate: "Dịch",
      translateFailed: "Không thể dịch bài viết",
      translateSuccess: "Bản dịch đã sẵn sàng",
      translateUnchanged: "Bài viết này đã ở ngôn ngữ của bạn",
      unbookmarkSuccess: "Đã gỡ dấu trang!",
      undoNotInterested: "Hoàn tác không quan tâm",
      undoNotInterestedSuccess: "Đã hoàn tác không quan tâm",
      unhideComment: "Hiện bình luận",
      unhideCommentSuccess: "Đã hiện bình luận",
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
    openPost: "Mở bài đăng",
    page: {
      cannotCommentMessage: "Bạn không có quyền bình luận bài viết này.",
      cannotCommentTitle: "Bạn không thể bình luận bài viết này",
      documentTitle: "{type} của {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Cuộn lên đầu",
      title: "Bài viết"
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
      comment: "Bình luận",
      post: "Bài viết",
      quote: "Trích dẫn",
      repost: "Đăng lại"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "Đã tạo {type} thành công!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Việc lập chỉ mục của Lens đang chậm khoảng {minutes} phút. Bài đăng của bạn đã lên chuỗi và sẽ hiện ra khi nó bắt kịp.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Đang gửi…",
      postNotIndexedYet: "Bài viết chưa được lập chỉ mục",
      processingFailed: "Xử lý {type} không thành công",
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
      tipped: "Đã gửi tip {amount} {symbol}",
      view: "Xem"
    },
    quote: {
      comment: "Trích dẫn bình luận",
      post: "Trích dẫn bài viết",
      removeAria: "Gỡ trích dẫn"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Hãy là người trích dẫn đầu tiên!",
      failedToLoad: "Không tải được trích dẫn",
      title: "Trích dẫn"
    },
    relevantPeople: {
      failedToLoad: "Không tải được người liên quan",
      showMore: "Xem thêm",
      title: "Người liên quan"
    },
    repost: {
      again: "Đăng lại lần nữa",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Đăng lại",
      processingFailed: "Đăng lại thất bại",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Đăng lại vẫn đang xử lý. Vui lòng làm mới sau giây lát.",
      success: "Đã đăng lại bài viết!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Hoàn tác đăng lại",
      undoSuccess: "Đã hoàn tác đăng lại"
    },
    showLess: "Ẩn bớt",
    showMore: "Xem thêm",
    stats: {
      bookmark: "Dấu trang",
      bookmarksTitle: "Dấu trang",
      collect: "Thu thập",
      collectorsTitle: "Người thu thập",
      collectsTitle: "Thu thập",
      comment: "Bình luận",
      commentsTitle: "Bình luận",
      dislike: "Không thích",
      dislikesTitle: "Không thích",
      earnings: "Thu nhập",
      like: "Lượt thích",
      likesTitle: "Lượt thích",
      quote: "Trích dẫn",
      quotesTitle: "Trích dẫn",
      repost: "Đăng lại",
      repostsTitle: "Đăng lại",
      tip: "Tip",
      tippersTitle: "Người tip",
      tipsTitle: "Tip",
      view: "Lượt xem",
      viewsTitle: "Lượt xem"
    },
    thread: {
      openRootAria: "Mở bài gốc ở đầu chuỗi",
      rootPost: "Bài gốc"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Nội dung này bằng ngôn ngữ của bạn",
      button: "Dịch",
      buttonAria: "Dịch bài đăng sang ngôn ngữ của bạn",
      failed: "Dịch thất bại",
      failedOffline: "Ngoại tuyến — không thể dịch",
      failedRateLimited: "Dịch đang bận — sẽ thử lại ngay",
      failedTimeout: "Hết thời gian chờ dịch",
      loading: "Đang dịch…",
      retry: "Dịch lại",
      showOriginal: "Xem bản gốc",
      showOriginalAria: "Hiển thị nội dung gốc của bài đăng",
      showTranslated: "Xem bản dịch",
      showTranslatedAria: "Hiển thị nội dung bài đăng đã dịch",
      toggleOriginal: "Bản gốc",
      toggleTranslation: "Bản dịch",
      translatedFrom: "Được dịch từ {language}",
      translationReady: "Bản dịch đã sẵn sàng",
      unknownSourceLanguage: "ngôn ngữ khác"
    },
    viewInfo: {
      body: "Số lần bài đăng này được xem.",
      dismiss: "Đã hiểu",
      learnMore: "Tìm hiểu cách hoạt động",
      ownStats: "Xem số liệu lượt xem của bạn",
      title: "Lượt xem Hey"
    },
    viewStats: {
      earningsHint: "Khoản thanh toán xã hội bạn nhận được từ bài đăng này",
      engagements: "Lượt tương tác",
      engagementsHint:
        "Mọi hành động Hey trên bài đăng này: thích, không thích, trả lời, đăng lại, trích dẫn, dấu trang, tiền tip và sưu tầm.",
      openAnalytics: "Mở trang phân tích của bạn",
      rate: "Tỷ lệ tương tác",
      rateHint: "Lượt tương tác chia cho lượt xem.",
      title: "Thống kê bài đăng",
      views: "Lượt xem Hey",
      viewsHint: "Số lần bài đăng này được xem."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Tên của bạn sẽ hiển thị như thế này",
    checkout: {
      amountDue: "Số tiền phải trả hôm nay",
      annualPrice: "Giá gói hàng năm",
      cancel: "Hủy",
      confirmPay: "Xác nhận và thanh toán",
      lensAccountBalance: "Số dư tài khoản Lens: {balance} {symbol}",
      newExpiryDate: "Ngày hết hạn mới",
      quoteFailed: "Không thể tải giá thanh toán. Vui lòng thử lại.",
      renewExtensionNote:
        "Gia hạn thêm một năm kể từ ngày hết hạn hiện tại. Gói đăng ký của bạn sẽ kéo dài đến {date}.",
      titleRenew: "Gia hạn {tier}",
      titleSubscribe: "Đăng ký {tier}",
      titleUpgrade: "Nâng cấp lên {tier}",
      upgradeCreditNote:
        "Tín dụng theo tỷ lệ từ gói hiện tại được áp dụng cho khoản phí hôm nay."
    },
    compare: {
      allPosts: "Hiển thị nhiều hơn trong Tất cả bài đăng",
      badge: "Huy hiệu cạnh tên bạn",
      dailyHp: "HP mỗi nhiệm vụ",
      discussions: "Cao hơn trong Thảo luận",
      feature: "Tính năng",
      included: "Có",
      notIncluded: "Không có",
      referral: "Nhận Hey Point khi mời bạn",
      rewards: "Phần thưởng và bảng xếp hạng",
      title: "So sánh các gói",
      whoToFollow: "Ưu tiên trong Nên theo dõi",
      whoToFollowTop: "Đứng đầu",
      youMightLike: "Ưu tiên trong Có thể bạn thích"
    },
    connectOwner: "Kết nối ví sở hữu tài khoản Lens này",
    footerNote:
      "Gói đăng ký được thanh toán bằng {symbol} gốc từ ví tài khoản Lens của bạn. Mỗi gói có hiệu lực một năm và được gia hạn từ ngày hết hạn hiện tại khi bạn đăng ký lại.",
    gift: {
      balance: "Số dư {amount} {symbol}",
      cannotGiftSelf: "Bạn không thể tặng Premium cho chính mình",
      description:
        "Tặng một năm huy hiệu, độ hiện diện và phần thưởng cho một thành viên Hey khác.",
      loadingRecipient: "Đang kiểm tra gói đăng ký của người nhận…",
      notEnough: "Không đủ {symbol} · Nạp",
      recipient: "Người nhận",
      recipientPlaceholder: "Tìm theo @tên người dùng",
      recipientRequired: "Chọn người nhận để tặng Premium",
      submit: "Gửi quà",
      success:
        "Quà Premium của bạn đang trên đường. Huy hiệu hiện ngay trên hồ sơ của họ.",
      tier: "Gói",
      tierRenew: "Gia hạn",
      tierSubscribe: "Gói mới",
      tierUpgrade: "Nâng cấp",
      title: "Tặng Premium"
    },
    guestCta: "Đăng ký và nhận {tier}",
    hero: {
      subtitle:
        "Nổi bật với huy hiệu màu, để bài viết được thấy nhiều hơn, và tham gia Hey Points cùng phần thưởng người dùng.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Hiển thị nhiều hơn trong Tất cả bài đăng",
      badge: "Huy hiệu {tier}",
      doubleHp: "2 HP mỗi nhiệm vụ, tối đa 10 HP mỗi ngày",
      followPriority: "Ưu tiên trong gợi ý",
      includesBasic: "Mọi thứ của Basic",
      includesPro: "Mọi thứ của Pro",
      rewards: "Phần thưởng và bảng xếp hạng"
    },
    insufficientBalance: "Số dư GHO trong tài khoản Lens không đủ",
    insufficientLensAccountBalance:
      "GHO trong tài khoản Lens không đủ. Nạp thêm để tiếp tục.",
    lensAccountBalanceDetails:
      "Số dư tài khoản Lens: {balance} {symbol}. Cần: {required} {symbol}.",
    lowerTierUnavailable: "Vô hiệu",
    lowerTierUnavailableHint:
      "Không thể hạ cấp gói khi đăng ký của bạn còn hiệu lực.",
    mostPopular: "Phổ biến nhất",
    noActiveSubscription:
      "Gói Premium của bạn không còn hoạt động. Hãy đăng ký lại thay vì nâng cấp.",
    notLoggedIn: {
      message: "Đăng nhập để xem gói, quản lý đăng ký và tặng Premium.",
      pageTitle: "Premium",
      title: "Đăng nhập để truy cập Premium"
    },
    pageTitle: "Premium",
    perYear: "mỗi năm",
    plans: {
      title: "Nổi bật cả năm"
    },
    renew: "Gia hạn",
    renewSuccess: "Gia hạn Premium thành công",
    status: {
      activeUntil: "Hoạt động đến {date}",
      loading: "Đang tải gói đăng ký…",
      none: "Không có gói Premium đang hoạt động",
      title: "Gói đăng ký của bạn"
    },
    subscribe: "Đăng ký",
    subscribeSuccess: "Gói Premium đã được kích hoạt",
    tierDescription:
      "Huy hiệu {tier} cạnh tên bạn: trên hồ sơ, bài viết và lượt nhắc đến",
    tierDescriptionAllPostsVisibility:
      "Bài viết của bạn dễ thấy hơn trong Tất cả bài viết",
    tierDescriptionDiscussionsExtraVisibility:
      "Lời bạn đứng cao hơn trong Thảo luận",
    tierDescriptionDoubleHp: "2 HP mỗi nhiệm vụ, tối đa 10 HP mỗi ngày",
    tierDescriptionEnterprise:
      "Gói cao nhất cho doanh nghiệp và người dùng cá nhân",
    tierDescriptionIncludesBasicBenefits:
      "Mọi thứ của Basic, thêm huy hiệu Pro",
    tierDescriptionIncludesProBenefits: "Mọi thứ của Pro, thêm huy hiệu Ultra",
    tierDescriptionReferralLink: "Mời bạn bè và kiếm Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Là một trong những tài khoản được thấy trước trong Có thể bạn quan tâm",
    tierDescriptionUserRewardsEligibility:
      "Tham gia phần thưởng người dùng và vào bảng xếp hạng",
    tierDescriptionWhoToFollowPriority: "Xuất hiện sớm hơn trong Nên theo dõi",
    tierDescriptionWhoToFollowTopPriority:
      "Được gợi ý đầu tiên trong Nên theo dõi",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Nạp tiền vào tài khoản Lens",
    upgrade: "Nâng cấp lên {tier}",
    upgradeButton: "Nâng cấp",
    upgradeDueToday: "thanh toán hôm nay",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Nâng cấp Premium thành công"
  },
  search: {
    accounts: "Tài khoản",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Xóa tất cả",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Hãy thử tìm người hoặc từ khóa",
    failedLoadAccounts: "Không tải được tài khoản",
    failedLoadGroups: "Không tải được nhóm",
    failedLoadPosts: "Không tải được bài viết",
    fieldPlaceholder: "Mọi người, bài viết, cộng đồng",
    groups: "Cộng đồng",
    guestPosts: {
      message: "Đăng nhập bằng tài khoản Lens để tìm bài đăng trên Hey.",
      title: "Đăng nhập để tìm bài đăng"
    },
    lookElsewhere: "Có thể nó ở tab khác.",
    noAccounts: "Không có tài khoản nào cho “{query}”",
    noGroups: "Không có cộng đồng nào cho “{query}”",
    noPosts: "Không có bài viết nào cho “{query}”",
    posts: "Bài viết",
    recentTitle: "Tìm kiếm gần đây",
    removeRecent: "Xóa {name} khỏi tìm kiếm gần đây",
    searchingUsers: "Đang tìm người dùng",
    shortcutCommunity: "Cộng đồng",
    shortcutStock: "Cổ phiếu",
    shortcuts: "Lối tắt",
    shortcutTopic: "Chủ đề",
    slowPostsSearch:
      "Tìm bài viết với từ phổ biến có thể mất một chút thời gian…",
    stockDocumentDescription:
      "Đọc bài Hey về {symbol} ({name}), cổ phiếu token trên Base. Giao dịch và theo dõi bài viết trên Hey.",
    stockDocumentTitle: "{symbol} bài viết cổ phiếu token trên Hey",
    topicDocumentDescription:
      "Đọc các bài đăng và cuộc trò chuyện mới nhất về #{tag} trên Hey và cùng tham gia.",
    topicDocumentTitle: "Bài đăng và thảo luận về #{tag} trên Hey",
    validation: {
      queryMax: "Truy vấn không được vượt quá 100 ký tự",
      queryMin: "Nhập nội dung để tìm kiếm",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Phân tích",
    appearance: "Appearance",
    appearanceAutomatic: "Tự động",
    appearanceDark: "Tối",
    appearanceLight: "Sáng",
    blocked: {
      empty: "Bạn không chặn tài khoản nào!",
      failedToLoad: "Không tải được tài khoản bị chặn",
      pageTitle: "Tài khoản bị chặn",
      title: "Tài khoản bị chặn",
      unblock: "Bỏ chặn"
    },
    blockedAccounts: "Tài khoản bị chặn",
    common: {
      cancel: "Hủy",
      copied: "Đã sao chép vào clipboard",
      link: "Liên kết",
      manage: "Quản lý",
      remove: "Xóa",
      revoke: "Thu hồi",
      save: "Lưu",
      unlink: "Hủy liên kết",
      unmanage: "Bỏ quản lý",
      update: "Cập nhật"
    },
    developer: "Nhà phát triển",
    developerPage: {
      accessToken: "Mã truy cập tạm thời của bạn",
      builderToken: "Mã builder tạm thời của bạn",
      clickToCopy: "Sao chép",
      generateBuilderToken: "Tạo mã builder",
      pageTitle: "Cài đặt nhà phát triển",
      refreshToken: "Mã làm mới tạm thời của bạn",
      securityWarning:
        "Giữ bí mật các token này. Bất kỳ ai có chúng đều có thể thao tác trên tài khoản của bạn.",
      title: "Mã truy cập tạm thời của bạn"
    },
    language: "Ngôn ngữ",
    manager: "Quản lý",
    managerPage: {
      accountNowManaged: "Tài khoản đã hiện trong trình chuyển tài khoản",
      accountNowUnmanaged: "Tài khoản đã ẩn khỏi trình chuyển tài khoản",
      activeSignlessKeyRotationDue:
        "Khóa phiên đăng bài im lặng của bạn đã hơn 30 ngày. Xóa tại đây, sau đó làm mới khi ứng dụng nhắc bạn.",
      addingManager: "Đang thêm quản lý…",
      addManager: "Thêm quản lý",
      addManagerModal: "Thêm quản lý tài khoản",
      addressPlaceholder: "{address} hoặc wagmi",
      canSpendFunds: "Có thể chi tiền",
      docsLink: "Cách quản lý tài khoản hoạt động",
      emptyManaged: "Bạn không quản lý tài khoản nào!",
      emptyManagers: "Chưa thêm quản lý tài khoản!",
      emptyUnmanaged: "Bạn chưa ẩn tài khoản nào",
      failedLoadManaged: "Không tải được tài khoản đang quản lý",
      failedLoadManagers: "Không tải được quản lý tài khoản",
      failedLoadUnmanaged: "Không tải được tài khoản đã ẩn",
      hideAccount: "Ẩn",
      lensManagerBadge: "Quản lý Lens",
      managedIntro: "Tài khoản Lens được quản lý bởi cùng một chủ sở hữu.",
      managerAccessRotationDue:
        "Quản lý này chưa được sử dụng trong 7 ngày. Hãy xóa nếu bạn không còn cần.",
      managerAdded: "Đã thêm quản lý thành công",
      managerRemoved: "Đã xóa quản lý thành công",
      managersIntro:
        "Quản lý dùng cho các thao tác như đăng bài và bình luận thay bạn. Vui lòng không cấp quyền chi tiêu.",
      managersRemoved: "Đã xóa {count} quản lý",
      pageTitle: "Cài đặt quản lý",
      removeSelected: "Xóa đã chọn ({count})",
      selectAllManagers: "Chọn tất cả",
      showAccount: "Hiện",
      staleSignlessKeyRotationDue:
        "Khóa phiên đăng bài im lặng này đã hơn 30 ngày và có thể không còn được dùng. Hãy xóa để giảm rủi ro.",
      tabManaged: "Tài khoản",
      tabManagers: "Quản lý",
      tabUnmanaged: "Đã ẩn",
      title: "Cài đặt quản lý",
      unmanagedIntro:
        "Tài khoản dưới sự giám sát của bạn nhưng không do bạn quản lý.",
      wrongWalletDescription:
        "Bạn cần chuyển sang ví đúng để quản lý tài khoản này. Vui lòng chuyển sang ví đúng để tiếp tục.",
      wrongWalletTitle: "Chuyển sang ví đúng"
    },
    monetize: "Theo dõi đặc biệt",
    monetizePage: {
      amount: "Số tiền",
      enterValidAmount: "Nhập số tiền hợp lệ",
      pageTitle: "Cài đặt kiếm tiền",
      payableIn: "Thanh toán bằng {symbol}",
      superFollow: "Theo dõi đặc biệt",
      superFollowDescription:
        "Thu phí {symbol} một lần đối với người theo dõi mới.",
      superFollowRemoved: "Đã tắt Theo dõi đặc biệt",
      superFollowUpdated: "Đã cập nhật Super Follow"
    },
    mutedWords: {
      add: "Thêm",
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
        "Nhận thông báo khi biên an toàn của khoản vay USDC thu hẹp.",
      loanAlertsFailed: "Không thể lưu cài đặt này. Hãy thử lại.",
      loanAlertsTitle: "Cảnh báo khoản vay",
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
    personalize: "Cá nhân hóa",
    personalizePage: {
      accountAddress: "Địa chỉ tài khoản",
      accountUpdated: "Đã cập nhật tài khoản",
      apply: "Áp dụng",
      avatar: "Ảnh đại diện",
      bio: "Tiểu sử",
      bioPlaceholder: "Hãy kể về bạn!",
      cancel: "Hủy",
      changeAvatar: "Đổi ảnh đại diện",
      changeCover: "Đổi ảnh bìa",
      cover: "Ảnh bìa",
      coverOptimalSize: "Kích thước ảnh bìa tối ưu là",
      cropAvatar: "Cắt ảnh",
      cropCover: "Cắt ảnh bìa",
      cropHint: "Kéo để đổi vị trí",
      dropToUpload: "Thả để tải lên",
      imageHint:
        "PNG, JPG, GIF hoặc WEBP · tối đa 20 MB · kéo ảnh vào ảnh đại diện hoặc ảnh bìa",
      imageTooLarge: "Ảnh phải từ 20 MB trở xuống",
      imageUnsupported: "Chọn ảnh PNG, JPG, GIF hoặc WEBP",
      imageUploadFailed: "Không tải ảnh lên được. Hãy thử lại.",
      imageUploading: "Đang tải ảnh lên…",
      location: "Vị trí",
      locationPlaceholder: "Miami",
      name: "Tên",
      namePlaceholder: "Gavin",
      pageTitle: "Cài đặt cá nhân hóa",
      removeCover: "Xóa ảnh bìa",
      title: "Cá nhân hóa",
      unsavedChanges: "Bạn có thay đổi chưa lưu",
      upload: "Tải lên",
      validation: {
        bioMax: "Tiểu sử không được quá 260 ký tự",
        invalidWebsite: "Trang web không hợp lệ",
        locationMax: "Vị trí không được quá 100 ký tự",
        nameMax: "Tên không được quá 100 ký tự",
        nameSymbols: "Tên tài khoản không được chứa ký tự bị hạn chế",
        xMax: "Tên X không được quá 100 ký tự"
      },
      website: "Trang web",
      websitePlaceholder: "https://hooli.com",
      x: "X",
      xPlaceholder: "gavin",
      zoom: "Thu phóng"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Phiên đăng nhập",
    sessionsPage: {
      currentDevice: "Thiết bị này",
      empty: "Bạn không đăng nhập trên thiết bị nào khác!",
      expiresAt: "Hết hạn -",
      failedToLoad: "Không tải được phiên đăng nhập",
      lastAccessed: "Truy cập lần cuối -",
      origin: "Nguồn -",
      pageTitle: "Cài đặt phiên đăng nhập",
      registered: "Đăng ký -",
      revokeConfirmDescription:
        "Thiết bị này sẽ bị đăng xuất và cần đăng nhập lại.",
      revokeConfirmTitle: "Thu hồi phiên?",
      revokeCurrentConfirmDescription:
        "Đây là phiên hiện tại của bạn. Thu hồi sẽ đăng xuất bạn ngay lập tức.",
      revoked: "Đã thu hồi phiên",
      title: "Phiên đăng nhập"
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
    title: "Cài đặt",
    username: "Tên người dùng",
    usernamePage: {
      link: "Liên kết",
      linkConfirm: "Bạn có chắc muốn liên kết tên này với tài khoản?",
      linkDescription:
        "Liên kết tên người dùng để hiển thị công khai, giúp người khác dễ nhận biết và kết nối với bạn.",
      linkedTo: "Liên kết với",
      linkHeading: "Liên kết tên người dùng",
      linkSuccess: "Đã liên kết",
      noUsernames: "Không tìm thấy tên người dùng để liên kết!",
      pageTitle: "Cài đặt tên người dùng",
      title: "Tên người dùng",
      unlinkDefaultHeading: "Hủy liên kết tên mặc định",
      unlinkDescription:
        "Hủy liên kết tên mặc định sẽ gỡ tên khỏi tài khoản, khiến người khác khó nhận biết bạn hơn.",
      unlinkSuccess: "Đã hủy liên kết"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Không tìm thấy tài khoản"
    },
    alert: {
      block: {
        description: "Bạn có chắc muốn chặn {username}?",
        success: "Đã chặn thành công",
        title: "Chặn tài khoản"
      },
      deletePost: {
        confirm: "Xóa",
        description:
          "Không thể hoàn tác. Bài sẽ bị gỡ khỏi tài khoản, dòng thời gian người theo dõi và kết quả tìm kiếm Hey.",
        failed: "Không thể xóa bài đăng",
        success: "Đã xóa bài viết",
        title: "Xóa bài viết?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Bạn có chắc muốn tắt tiếng {username}?",
        success: "Đã tắt tiếng thành công",
        title: "Tắt tiếng tài khoản",
        unmuteDescription: "Bạn có chắc muốn bật tiếng {username}?",
        unmuteSuccess: "Đã bật tiếng thành công"
      },
      unblock: {
        success: "Đã bỏ chặn thành công"
      },
      unfollow: {
        description:
          "Bài viết của họ sẽ không còn xuất hiện trong bảng tin Following.",
        title: "Bỏ theo dõi @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Khác",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Thêm nghệ sĩ",
      addCover: "Thêm ảnh bìa",
      addTitle: "Thêm tiêu đề",
      pause: "Tạm dừng âm thanh",
      play: "Phát âm thanh",
      validation: {
        invalidArtist: "Tên nghệ sĩ không hợp lệ",
        invalidCover: "Ảnh bìa không hợp lệ",
        invalidTitle: "Tiêu đề âm thanh không hợp lệ"
      }
    },
    avatarAlt: "Ảnh đại diện",
    chooseFile: "Chọn tệp",
    error: {
      copied: "Đã sao chép",
      copyDetails: "Sao chép chi tiết lỗi",
      description: "Đã xảy ra lỗi phía chúng tôi. Hãy thử làm mới trang.",
      pageTitle: "500",
      refresh: "Làm mới",
      reportHint: "Hãy báo lỗi này cho đội ngũ Hey.",
      supportEmail: "support@hey.xyz",
      title: "Có vẻ đã xảy ra lỗi!"
    },
    feed: {
      scrollRestoreFailed: "Không thể khôi phục vị trí cuộn"
    },
    followers: {
      failedToLoad: "Không tải được người theo dõi",
      failedToLoadFollowing: "Không tải được đang theo dõi",
      failedToLoadMutual: "Không tải được người theo dõi chung"
    },
    modal: {
      actions: {
        empty: "Không có hành động.",
        failedToLoad: "Không tải được hành động"
      },
      deposit: "Nạp tiền",
      dislikes: {
        empty: "Không có không thích.",
        failedToLoad: "Không thể tải không thích"
      },
      likes: {
        empty: "Chưa có lượt thích.",
        failedToLoad: "Không tải được lượt thích"
      },
      pinPost: "Pin to profile",
      reportAccount: "Báo cáo tài khoản",
      reportPost: "Báo cáo bài viết",
      reposts: {
        empty: "Chưa có đăng lại.",
        failedToLoad: "Không tải được đăng lại"
      },
      superFollow: "Theo dõi đặc biệt"
    },
    notFound: {
      accountMessage:
        "Không có tài khoản nào dùng @{handle}. Kiểm tra lại tên người dùng và thử lại.",
      accountSearch: "Tìm tài khoản",
      accountTitle: "Chúng tôi không tìm thấy tài khoản này",
      goHome: "Về trang chủ",
      message: "Không tìm thấy trang này.",
      pageTitle: "404",
      redirecting: "Về trang chủ sau {seconds} giây",
      title: "Ối, lạc đường‽"
    },
    notLoggedIn: {
      message: "Đăng nhập để tiếp tục",
      pageTitle: "Chưa đăng nhập",
      title: "Bạn chưa đăng nhập"
    },
    post: {
      attachmentsPrepareFailed: "Đã xảy ra lỗi khi chuẩn bị tệp đính kèm!",
      attachmentsUploadPartialFailed: "Một số tệp đính kèm tải lên thất bại",
      audioSizeLimit: "Kích thước âm thanh phải nhỏ hơn {maxMb} MB",
      editedSuccess: "Đã chỉnh sửa bài viết!",
      editingFailed: "Chỉnh sửa bài thất bại",
      fileFormatNotAllowed: "Định dạng tệp không được phép.",
      imageSizeLimit: "Kích thước hình ảnh phải nhỏ hơn {maxMb} MB",
      stillProcessing: "Bài vẫn đang xử lý. Vui lòng làm mới sau giây lát.",
      uploadFailed: "Đã xảy ra lỗi khi tải lên!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Kích thước video phải nhỏ hơn {maxMb} MB"
    },
    report: {
      description: "Mô tả",
      descriptionPlaceholder: "Vui lòng cung cấp thêm chi tiết",
      failed: "Báo cáo thất bại",
      reason: {
        account: {
          impersonation: "Mạo danh",
          other: "Khác",
          repetitiveSpam: "Spam lặp lại"
        },
        post: {
          animalAbuse: "Ngược đãi động vật",
          directThreat: "Đe dọa trực tiếp",
          fakeEngagement: "Tương tác giả",
          harassment: "Quấy rối",
          hateSpeech: "Ngôn từ thù hận",
          impersonation: "Mạo danh",
          manipulationAlgo: "Thao túng thuật toán",
          misleading: "Nội dung gây hiểu lầm",
          misuseHashtags: "Lạm dụng hashtag",
          nudity: "Khỏa thân",
          offensive: "Nội dung xúc phạm",
          repetitive: "Nội dung lặp lại",
          scam: "Lừa đảo",
          selfHarm: "Tự hại bản thân",
          somethingElse: "Khác",
          unauthorizedSale: "Bán hàng trái phép",
          unrelated: "Nội dung không liên quan",
          violence: "Bạo lực"
        }
      },
      selectType: "Chọn loại",
      submit: "Báo cáo",
      successAccount: "Đã báo cáo tài khoản",
      successPost: "Đã báo cáo bài viết",
      type: "Loại",
      validation: {
        commentMax: "Bình luận bổ sung không được vượt quá 260 ký tự"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Không có người dùng phù hợp",
      searching: "Searching…"
    },
    signupTitle: "Đăng ký",
    tip: {
      balance: "Số dư:",
      enterValidAmount: "Nhập số tiền tip hợp lệ",
      loginToTip: "Đăng nhập để gửi tip",
      submit: "Gửi tip",
      submitAmount: "Gửi tip {amount}",
      submitLabeled: "Gửi tip {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Số tiền",
      bridgeBaseToLensGho: "Cầu nối sang mạng Lens",
      continueAction: "Tiếp tục",
      deposit: "Nạp {amount} {symbol}",
      depositSuccessful: "Nạp tiền thành công",
      enterValidAmount: "Nhập số tiền hợp lệ",
      insufficientWalletBalance:
        "Số dư token không đủ trong ví đã kết nối trên Lens.",
      sufficientLensBalance:
        "Tài khoản Lens của bạn có đủ {symbol} ({balance}). Bạn có thể tiếp tục.",
      topUpAccount: "Nạp tiền vào tài khoản",
      transferFailed: "Chuyển thất bại"
    },
    ui: {
      search: "Tìm kiếm"
    },
    video: {
      live: "TRỰC TIẾP",
      pause: "Tạm dừng video",
      play: "Phát video",
      streamOffline: "Luồng đang ngoại tuyến",
      streamPrivate: "Luồng đang riêng tư"
    },
    wallet: {
      connectOrSwitch: "Kết nối hoặc chuyển sang ví đúng!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Claim này cộng thêm bonus +7 HP",
        cardAria: "Mở thẻ HP hằng ngày",
        claimableBonusHint: "Claim này cộng thêm bonus +7 HP",
        claimableHint: "Còn {remaining} claim nữa để nhận bonus +7 HP",
        claimableHintOne: "Claim cuối cùng trước bonus +7 HP",
        claimableTitle: "+{hp} HP đang chờ bạn",
        claimButton: "Nhận +{hp} HP",
        claimedTitle: "+{hp} HP đã nhận!",
        claimReady: "Có thể nhận ngay",
        completedSubtitle: "Thẻ mới bắt đầu vào ngày mai",
        completedTitle: "+{hp} HP! Hoàn thành thẻ",
        composeButton: "Tạo bài viết",
        excludedSubtitle: "Tài khoản này bị loại khỏi phần thưởng HP.",
        excludedTitle: "HP hằng ngày không khả dụng",
        nextClaimIn: "Claim tiếp theo sau {hours} giờ {minutes} phút",
        nextClaimInClock: "Claim tiếp theo sau {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Claim tiếp theo sau {minutes}:{seconds}",
        nextHint: "Còn {remaining} claim nữa để nhận bonus +7 HP",
        notEligibleSubtitle:
          "Đăng bài, bình luận, đăng lại, trích dẫn và giao dịch cổ phiếu: mỗi việc +{hp} HP, tối đa {max} HP mỗi ngày",
        notEligibleTitle: "Hoàn thành một nhiệm vụ hôm nay",
        progress: "{progress}/7",
        stampBonus: "Bonus claim 7",
        stampEmpty: "Claim {step} trống",
        stampFilled: "Claim {step} hoàn tất",
        stampNext: "Claim {step} tiếp theo",
        summary: "{progress}/7 claim, +{hp} HP kiếm được trên thẻ này",
        todayTitle: "Đã nhận HP hôm nay",
        tomorrowBonus: "Mai +{hp} HP bonus",
        tomorrowReward: "Mai +{hp} HP",
        topUpHint: "Đã xong nhiệm vụ mới. Cộng vào phần nhận hôm nay",
        topUpSubtitle: "Đã cộng vào phần nhận hôm nay",
        unavailableSubtitle:
          "Chúng tôi sẽ tự động thử lại. Hãy thử lại sau giây lát.",
        unavailableTitle: "HP hằng ngày hiện không khả dụng"
      },
      claimedTitle: "Đã nhận +{hp} HP hằng ngày",
      claiming: "Đang nhận...",
      cta: "Nhận +{hp} HP",
      description:
        "Nhiệm vụ hôm nay đã mang lại +{hp} HP. Nhận trước 00:00 UTC.",
      error: "Không thể nhận HP",
      excludedDescription:
        "Tài khoản này bị loại khỏi phần thưởng HP nên HP hằng ngày không khả dụng.",
      ineligibleDescription:
        "Mỗi nhiệm vụ cho +{hp} HP: đăng bài, bình luận, đăng lại, trích dẫn và giao dịch cổ phiếu. Tối đa {max} HP mỗi ngày.",
      maxedTitle: "Hoàn thành mọi nhiệm vụ: +{hp} HP hôm nay",
      moreTasksHint: "Hoàn thành các nhiệm vụ còn lại để nhận thêm +{hp} HP",
      resetAt: "Đặt lại lúc {time}",
      success: "+{hp} HP đã được thêm vào tài khoản của bạn",
      tasks: {
        aria: "Nhiệm vụ HP hôm nay",
        claimed: "Đã nhận",
        comment: "Bình luận",
        heading: "Nhiệm vụ hôm nay",
        post: "Đăng bài",
        quote: "Trích dẫn",
        ready: "Sẵn sàng nhận",
        repost: "Đăng lại",
        reward: "+{hp} HP",
        stockTrade: "Giao dịch cổ phiếu",
        todo: "Chưa làm"
      },
      title: "Hey Points hằng ngày",
      todayTotal: "Hôm nay {hp}/{max} HP",
      topUpDescription:
        "Nhiệm vụ mới mang lại thêm +{hp} HP. Cộng vào phần nhận hôm nay.",
      ultraNudge: "Lên Ultra: 2 HP mỗi nhiệm vụ, tối đa 10 HP mỗi ngày",
      unavailableDescription:
        "Chưa thể kiểm tra HP hằng ngày. Hệ thống sẽ tự thử lại."
    },
    julyLeaderboard: {
      cta: "Xem bảng xếp hạng",
      description:
        "20 nhà sáng tạo Basic, Pro và Ultra đang hoạt động kiếm được nhiều phần chia tác giả nhất nhận phần thưởng GHO hàng tháng. Xem bảng xếp hạng.",
      prize: "Phần thưởng GHO hàng tháng",
      title: "Giải thưởng nhà sáng tạo"
    },
    platformStats: {
      posts: "Bài viết được xem",
      title: "Hey toàn thời gian",
      views: "Lượt xem"
    },
    popularCommunities: {
      memberPlural: "{count} thành viên",
      memberSingular: "{count} thành viên",
      showMore: "Xem tất cả",
      title: "Cộng đồng phổ biến"
    },
    postAuthor: {
      title: "Tác giả"
    },
    premium: {
      description:
        "Được nhận ra nhờ huy hiệu, và bài viết được thấy nhiều hơn.",
      featureBadge:
        "Huy hiệu xác minh màu trên hồ sơ, bài viết và lượt nhắc đến",
      featureSupport: "Ủng hộ Hey và nổi bật trong mọi cuộc trò chuyện",
      learnMore: "Xem gói",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Nâng cấp lên Ultra",
        description:
          "Vị trí trên cùng, gấp đôi HP hằng ngày, và huy hiệu Ultra.",
        featureBadge:
          "Huy hiệu Ultra màu trên hồ sơ, bài viết và lượt nhắc đến",
        featureEnterprise: "Lý tưởng cho đội nhóm và doanh nghiệp",
        title: "Nâng cấp lên Ultra"
      },
      upgradeLabel: "Nâng cấp",
      upgradePro: {
        cta: "Nâng cấp lên Pro",
        description: "Xuất hiện sớm hơn trong Nên theo dõi.",
        featureBadge: "Huy hiệu Pro màu trên hồ sơ, bài viết và lượt nhắc đến",
        title: "Nâng cấp lên Pro"
      }
    },
    searchPlaceholder: "Tìm kiếm…",
    socialPayment: {
      description:
        "Với Hey Social Payment, bình luận, đăng lại và trích dẫn trên bài viết của bạn được tính phí bằng GHO; một phần mỗi khoản phí được ghi có cho bạn.",
      eyebrow: "Chia sẻ doanh thu",
      featureComments: "Chia sẻ doanh thu từ bình luận, đăng lại và trích dẫn",
      featureOnChain:
        "Phí được thực thi on-chain theo quy tắc Hey Social Payment",
      featureReposts: "Kiếm từ đăng lại và trích dẫn bài viết của bạn",
      learnMore: "Thanh toán xã hội",
      title: "Kiếm tiền từ nội dung của bạn"
    },
    stockMovers: {
      seeAll: "Tất cả cổ phiếu",
      title: "Biến động mạnh nhất hôm nay"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Hiện chưa có gợi ý.",
      loadRecommendationsFailed: "Không tải được đề xuất",
      loadSuggestionsFailed: "Không tải được gợi ý",
      showMore: "Xem tất cả",
      suggestedForYou: "Gợi ý cho bạn",
      title: "Nên theo dõi"
    }
  },
  stock: {
    actions: {
      announced: "Đã công bố",
      applied: "Đã áp dụng",
      dividend: "Cổ tức tiền mặt",
      effectiveDate: "Hiệu lực {date}",
      exDate: "Ngày GDKHQ {date}",
      holderGainDividend:
        "Cổ tức gần nhất đã được tái đầu tư và thêm {amount} cổ phiếu vào vị thế của bạn.",
      holderGainSplit:
        "Đợt chia tách đã thêm {amount} cổ phiếu vào vị thế của bạn.",
      note: "Cổ tức được tự động tái đầu tư sau thuế và phí. Số dư token không đổi; mỗi token giờ đại diện cho nhiều cổ phiếu hơn.",
      other: "Sự kiện doanh nghiệp",
      paymentDate: "Đã trả {date}",
      perShare: "{value} mỗi cổ phiếu",
      reverseSplit: "Gộp cổ phiếu {to}:{from}",
      shareGrowth: "{value} cổ phiếu mỗi token",
      showAll: "Xem tất cả",
      showLess: "Thu gọn",
      split: "Chia tách cổ phiếu {to}:{from}",
      title: "Cổ tức & chia tách",
      txAria: "Xem giao dịch trên BaseScan (mở trong tab mới)"
    },
    browse: {
      amount: "{amount} cổ phiếu",
      assetClassStocks: "Cổ phiếu",
      avgCost: "Giá vốn TB {value}",
      avgCostShort: "TB",
      balancesLoading: "Đang đọc số dư của bạn trên Base…",
      breakdownByAssetClass: "Theo loại tài sản",
      breakdownByStock: "Theo cổ phiếu",
      chartNoData: "Không có dữ liệu biểu đồ",
      contract: "Hợp đồng",
      costBasis: "Giá vốn {value}",
      csvExported: "Đã tải CSV",
      dayChange: "24 giờ",
      etfCategoryAll: "Tất cả ETF",
      etfCategoryAria: "Danh mục ETF",
      etfCategoryCommodities: "Hàng hóa",
      etfCategoryCrypto: "Crypto",
      etfCategoryEquities: "Cổ phiếu",
      etfCategoryTreasuries: "Trái phiếu",
      etfEmpty: "Chưa có ETF token hóa nào phù hợp bộ lọc này.",
      exportCsv: "Xuất CSV",
      hideAmounts: "Ẩn số tiền",
      howItWorks: "Cách hoạt động thế nào?",
      introAddFunds: "Thêm USDC trên Base",
      introCompliance: "Không dành cho người Mỹ.",
      introPointPrice:
        "Mỗi token theo giá của một cổ phiếu thật, gồm cả chia tách và cổ tức.",
      introPointTrade: "Mua bán bằng USDC trong vài giây, ngay trên Hey.",
      introPointWallet:
        "Token nằm trong ví của chính bạn; Hey không giữ chúng.",
      ledgerTitle: "Vị thế & CSV",
      marketClosed: "Thị trường Mỹ đóng cửa",
      marketOpen: "Thị trường Mỹ mở cửa",
      othersList: "Khác · {count} cổ phiếu",
      pnlDownload: "Tải xuống",
      pnlNet: "Tổng lãi/lỗ",
      pnlPartial:
        "Một số cổ phiếu không rõ giá mua (được chuyển đến hoặc mua ngoài lịch sử) nên không được tính.",
      pnlRealized: "Từ lệnh bán",
      pnlShare: "Chia sẻ thẻ lãi/lỗ",
      pnlShareDialogTitle: "Thẻ lãi/lỗ",
      pnlShowAmounts: "Hiển thị số tiền",
      pnlSyncing: "Đang đọc lịch sử giao dịch…",
      pnlUntracked: "Không rõ giá vốn ở {count}",
      portfolio7d: "7N",
      positionTitle: "Vị thế của bạn",
      rowPnlLabel: "Tổng",
      sectorAi: "AI & Chip",
      sectorCrypto: "Crypto",
      sectorEnergy: "Năng lượng",
      sectorFinance: "Tài chính",
      sectorHealthcare: "Y tế",
      sectorTech: "Công nghệ",
      sortAria: "Sắp xếp",
      sortAToZ: "A đến Z",
      sortChange: "Thay đổi 24 giờ",
      sortHighFirst: "cao đến thấp",
      sortLowFirst: "thấp đến cao",
      sortName: "A–Z",
      sortPnl: "Lãi/Lỗ",
      sortPopular: "Phổ biến",
      sortPrice: "Giá",
      sortValue: "Giá trị",
      sortZToA: "Z đến A",
      tabAll: "Tất cả cổ phiếu",
      tabEtfs: "ETF",
      tabPositions: "Vị thế của tôi",
      tabsAria: "Danh sách cổ phiếu",
      tabTradable: "Mua được trên Hey",
      tabWatchlist: "Danh sách theo dõi",
      tokenInfo: "Thông tin token",
      tradableEmpty:
        "Danh sách này vẫn đang được chuẩn bị. Quay lại sau một phút.",
      unpricedHint:
        "Các cổ phiếu này chưa có giá nên không được tính vào tổng.",
      watchlistAdd: "Thêm vào danh sách theo dõi",
      watchlistEmpty:
        "Danh sách theo dõi trống. Chạm vào ngôi sao trên trang cổ phiếu để thêm.",
      watchlistRemove: "Xóa khỏi danh sách theo dõi"
    },
    detailTitle: "Giá và biểu đồ {name} ({symbol})",
    empty: "Hiện chưa có cổ phiếu token hóa nào trên Base để hiển thị.",
    error: "Không thể tải số dư cổ phiếu của bạn. Hãy thử lại sau.",
    holdings: "Số dư cổ phiếu của bạn (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Đang tải số dư cổ phiếu…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} chưa có giá",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Trên Base đang giao dịch cao hơn giá trị cổ phiếu {percent}",
      below: "Trên Base đang giao dịch thấp hơn giá trị cổ phiếu {percent}",
      hint: "So sánh giá giao dịch của token trên Base với giá của chính cổ phiếu.",
      inLine: "Trên Base đang giao dịch ngang giá trị cổ phiếu"
    },
    pricing: "Đang chờ giá…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Biên độ trong ngày",
      liquidity: "Thanh khoản pool trên Base",
      previousClose: "Giá đóng cửa trước",
      source: "Dữ liệu cổ phiếu: Yahoo Finance. Dữ liệu pool: GeckoTerminal.",
      title: "Chỉ số chính",
      volume: "Khối lượng 24 giờ trên Base",
      yearRange: "Biên độ 52 tuần"
    },

    whatIf: {
      amountAria: "Số tiền",
      note: "Dựa trên giá quá khứ. Không hứa hẹn tương lai.",
      pickAria: "Chọn công ty",
      sentence: "Nếu bạn bỏ {amount} vào {name} {period}, hôm nay bạn có",
      share: "Chia sẻ",
      title: "Nếu hồi đó bạn mua?"
    }
  },
  stockLoan: {
    add: "Thêm",
    addAmount: "Thêm {amount} {symbol}",
    addHint: "Thêm vào sẽ nới rộng biên an toàn của bạn",
    borrowNeedsMore: "Thêm thế chấp trước",
    borrowTab: "Vay",
    cardFigure: "Với cổ phiếu của bạn, tối đa",
    cardInvite:
      "Thế chấp một trong các cổ phiếu này và nhận tối đa {percent} giá trị bằng USDC. Cổ phiếu vẫn là của bạn.",
    cardRate: "Lãi {percent} mỗi năm",
    changed: "Giá hoặc điều khoản vừa thay đổi. Hãy kiểm tra lại số tiền.",
    collateral: "Tài sản thế chấp của bạn",
    collateralAdded: "Đã thêm tài sản thế chấp",
    collateralKept:
      "Cổ phiếu thế chấp không thể bán, nhưng vẫn được tính trong danh mục của bạn.",
    collateralNote: "{amount} đang thế chấp",
    collateralRemoved: "Cổ phiếu đã về lại ví của bạn",
    collateralTab: "Thế chấp",
    collateralTag: "đang thế chấp",
    connect: "Kết nối ví để tiếp tục.",
    done: "Xong",
    filter: "Thế chấp được",
    freeInPool: "Còn trống trong quỹ",
    getUsdc: "Nhận {amount} USDC",
    getUsdcIdle: "Nhận USDC",
    howCollateral:
      "Bạn thế chấp cổ phiếu. Cổ phiếu vẫn là của bạn và vẫn được tính trong danh mục.",
    howRepay:
      "Trả lúc nào cũng được, không có hạn. Khi trả hết nợ, cổ phiếu trở về ví của bạn.",
    howRisk:
      "Hey giữ bạn trong giới hạn an toàn: không bán gì cho đến khi cổ phiếu mất khoảng một phần ba giá trị. Thấp hơn nữa, một phần sẽ được bán để trả nợ.",
    howUsdc:
      "USDC vào ví của bạn trong vài giây. Lãi suất {percent} mỗi năm và có thể thay đổi.",
    inWallet: "{amount} trong ví của bạn",
    keepsShares: "Vẫn là của bạn",
    lendAmount: "Gửi {amount} USDC",
    lendBalance: "USDC bạn cho vay",
    lendDone: "Đã gửi USDC",
    lendNote:
      "USDC của bạn được cho những người thế chấp cổ phiếu vay. Để rút lại, trong quỹ phải còn USDC trống.",
    lendOffer: "Sinh lời từ USDC của bạn",
    lendPowered: "USDC của bạn được gửi vào Aave V4.",
    lendRate: "{percent} mỗi năm",
    lendTab: "Gửi",
    loan: "Khoản vay USDC của bạn",
    loanLeft: "Nợ còn lại",
    lockedEmpty: "Hiện không còn USDC để vay",
    lockedFull: "Hạn mức thế chấp đã đầy",
    lockedPaused: "Đang tạm dừng",
    manageCollateral: "Quản lý thế chấp",
    marketUnavailable: "Không tải được điều khoản vay.",
    needBody:
      "Khi đã có, hãy thế chấp tại đây và nhận tối đa {percent} giá trị bằng USDC. Cổ phiếu vẫn là của bạn.",
    needMore: "Bạn cần thêm một chút {symbol}",
    needOne: "Trước tiên bạn cần một trong các cổ phiếu này",
    needStock: "Trước tiên bạn cần có {symbol}",
    netValue: "Sau khi trừ khoản vay {value}",
    noDebt: "Không có nợ",
    noDueDate: "Không kỳ hạn",
    notCollateral: "Không dùng làm thế chấp",
    noteBody: "Tối đa {percent} giá trị bằng USDC, không cần bán",
    noteTitle: "Thế chấp được",
    nothingToAdd: "Bạn không có cổ phiếu nào khác thế chấp được.",
    offer: "Nhận USDC mà không cần bán",
    overLimit: "Giới hạn an toàn là {value} USDC.",
    payAmount: "Trả {amount} USDC",
    payIdle: "Trả nợ",
    payOff: "Trả hết khoản vay",
    penalty: "Phí phạt nếu bị bán",
    pickAmount: "Chọn số tiền",
    pickHint:
      "Khi bạn chọn số tiền, tại đây sẽ hiện giá có thể giảm bao nhiêu.",
    powered: "Khoản vay do Aave V4 cung cấp.",
    priceFrozen:
      "Thị trường đang đóng cửa và mở lại vào {time}. Giá có thể nhảy vọt lúc đó, hãy chừa khoảng an toàn.",
    putUp: "Thế chấp",
    readError:
      "Không đọc được cổ phiếu thế chấp của bạn nên chúng không có ở đây.",
    receivedTitle: "USDC đã vào ví của bạn",
    removable: "Có thể rút tối đa {amount}",
    remove: "Rút",
    removeAmount: "Rút {amount} {symbol}",
    repaid: "Đã nhận thanh toán",
    repaidAll: "Khoản vay của bạn đã trả hết",
    repayTab: "Trả nợ",
    returned: "Đã về ví của bạn",
    safety: "Biên an toàn",
    safetyFixAdd:
      "Trả {usdc} USDC hoặc thêm {amount} {symbol} để an toàn trở lại.",
    safetyFixPay: "Trả {usdc} USDC để an toàn trở lại.",
    salePrice: "Giá bị bán",
    saleValue: "Giá trị bị bán",
    sellLocked:
      "{amount} cổ phiếu của bạn đang được thế chấp. Hãy rút khỏi thế chấp trước khi bán.",
    stateRisk: "Rủi ro",
    stateSafe: "An toàn",
    stateWarn: "Chú ý",
    stepApprove: "Cấp quyền",
    stepBorrow: "Nhận USDC",
    stepCollateral: "Thế chấp cổ phiếu",
    stepDone: "Hoàn tất",
    stepFailed: "Bước này chưa thành công. Bạn có thể thử lại an toàn.",
    stepLend: "Gửi USDC",
    stepRepay: "Trả nợ",
    stepUnlend: "Rút USDC",
    stepWithdraw: "Lấy lại cổ phiếu",
    tabsAria: "Thao tác khoản vay",
    takeBack: "Lấy lại cổ phiếu của tôi",
    takeBackHint: "Toàn bộ thế chấp, khi khoản vay được trả hết",
    today: "Hôm nay",
    unlendAmount: "Rút {amount} USDC",
    unlendDone: "USDC đã về lại ví của bạn",
    unlendTab: "Rút",
    upTo: "Tối đa {value}",
    useOther: "Dùng {symbol} thay thế",
    willSell:
      "Nếu {symbol} giảm {percent}, một phần cổ phiếu của bạn sẽ bị bán để bù khoản vay.",
    willSellAll:
      "Nếu tổng giá trị thế chấp giảm {percent}, một phần sẽ bị bán để bù khoản vay.",
    yearlyInterest: "Lãi suất năm",
    yearlyInterestVariable: "Lãi suất năm (thay đổi)",
    yearlyYield: "Lợi suất năm (thay đổi)",
    youDeposit: "Bạn gửi",
    youPay: "Bạn trả",
    youWithdraw: "Bạn rút"
  },
  tokenizedStock: {
    buy: "Mua {symbol}",
    cardAria: "Thẻ cổ phiếu được token hóa {symbol}",
    cardsLabel: "Thẻ cổ phiếu trong bài viết này",
    chartLoading: "Đang tải biểu đồ giá.",
    chartSummary: "Biểu đồ giá {symbol} trong {range}, từ {from} đến {to}",
    chartUnavailable: "Cổ phiếu này chưa có lịch sử giá.",
    complianceLink: "Tìm hiểu thêm",
    disclaimer: "Không dành cho người ở Hoa Kỳ (Regulation S).",
    lastClose: "Thị trường đóng cửa · giá đóng cửa gần nhất {time}",
    priceUnavailable: "Chưa có giá",
    priceUnavailableBody:
      "Chưa có giá nào được công bố cho {name}. Giá sẽ hiện ở đây ngay khi có.",
    range: {
      "1D": "1 ngày",
      "1M": "1 tháng",
      "1Y": "1 năm",
      "5D": "5 ngày",
      "5Y": "5 năm",
      "6M": "6 tháng",
      MAX: "Tối đa",
      YTD: "Từ đầu năm"
    },
    rangeAria: "Khoảng biểu đồ",
    sell: "Bán",
    staleNotice: "Giá này có thể chưa được cập nhật.",
    totalSupply: "Tổng nguồn cung {value}",
    trade: {
      addFunds: "Nạp {symbol}",
      approvalDoneSwapFailed:
        "Đã phê duyệt nhưng giao dịch chưa thực hiện. Bạn có thể thử lại an toàn.",
      balanceLabel: "Số dư {value} {symbol}",
      balanceUnavailable: "Không có số dư",
      bestQuoteLabel: "Báo giá tốt nhất",
      buyAria: "Mua {symbol} trong Hey trên Base",
      buyTab: "Mua",
      cashAssetAria: "Tài sản dùng để thanh toán hoặc nhận",
      confirmInWallet:
        "Xác nhận trong ví của bạn. Việc này có thể mất một lúc.",
      connectWallet: "Kết nối ví",
      fundingLink: "Nạp tiền trên Base",
      insufficientGas: "Giữ một ít ETH trên Base để trả phí mạng.",
      insufficientToken: "Không đủ {symbol} trên Base.",
      maxButton: "Tối đa",
      noPriceShort: "Đang chờ giá",
      priceImpactLabel: "Tác động giá",
      progressLabel: "Tiến trình giao dịch",
      quickAmountsAria: "Số tiền nhanh",
      quoteFailed: "Không có giá cho số tiền này. Hãy thử số tiền nhỏ hơn.",
      quoteNoLiquidity: "Cổ phiếu này chưa thể mua bán trên Base.",
      receiptTitle: "Giao dịch đã xác nhận",
      receiveValueUsd: "≈ {value}",
      sellAria: "Bán {symbol} trong Hey trên Base",
      sellTab: "Bán",
      shallowPoolNotice:
        "Cổ phiếu này ít được giao dịch trên Base nên giao dịch này lệch {percent} so với giá thị trường. Bạn nhận được số tiền hiển thị ở trên.",
      shareTrade: "Chia sẻ",
      sideAria: "Chiều giao dịch",
      tradingUnavailable: "Giao dịch hiện không khả dụng.",
      tradingUnavailableShort: "Không khả dụng",
      transfersPaused: "Giao dịch cổ phiếu này đang tạm dừng.",
      transfersPausedShort: "Tạm dừng",
      unitPriceLabel: "Giá",
      viewTransaction: "Xem giao dịch",
      waitingForPrice: "Mua và bán sẽ tự động mở ngay khi giá được công bố.",
      youPay: "Bạn trả",
      youReceive: "Bạn nhận"
    },
    updatedAt: "Cập nhật lần cuối {time}"
  },
  wallet: {
    activity: {
      empty: "Chưa có khoản nào. Bài viết đầu tiên có thể thay đổi điều đó.",
      loadError: "Không thể tải thu nhập. Thử lại sau.",
      loadMore: "Xem các ngày trước",
      retry: "Thử lại",
      viewOnExplorer: "Xem trên explorer"
    },
    addressCopied: "Đã sao chép địa chỉ tài khoản Lens",
    addressCopyFailed: "Không thể sao chép địa chỉ",
    balance: "Số dư",
    bridge: "Cầu nối",
    bridgeNote: "Mạng khác",
    copyAddressLabel: "Sao chép địa chỉ tài khoản Lens",
    deposit: {
      title: "Nạp tiền"
    },
    depositNote: "Thêm tiền",
    earnings: "Thu nhập của bạn",
    earningsNote: "Bạn kiếm tiền khi bài viết được thích, trả lời và đăng lại.",
    lastWeek: "7 ngày qua",
    lensAccount: "Tài khoản Lens",
    lensOnly: "Chỉ gửi tới địa chỉ này trên mạng Lens.",
    notLoggedIn: {
      pageTitle: "Ví"
    },
    paymentCount: "{count} khoản",
    paymentCountOne: "{count} khoản",
    payments: "Khoản nhận",
    showAllPayments: "Xem tất cả {count}",
    stocksNote: "Mua, bán và vay thế chấp",
    title: "Ví",
    withdraw: {
      amountExceedsBalance: "Số tiền vượt quá số dư",
      available: "Khả dụng: {amount} {symbol}",
      connectOwnerHint: "Kết nối ví sở hữu tài khoản Lens này",
      insufficientFunds: "Không đủ số dư",
      kept: "Giữ lại cho phí mạng",
      title: "Rút",
      withdrawalFailed: "Rút tiền thất bại",
      withdrawalSuccessful: "Rút tiền thành công"
    },
    withdrawNote: "Về ví của bạn"
  },
  webPush: {
    dismiss: "Dismiss",
    enable: "Enable notifications",
    enabling: "Enabling…",
    notNow: "Not now",
    promptBody:
      "Bạn có muốn nhận thông báo về lượt thích, bình luận, theo dõi và tip khi Hey đã đóng không?",
    promptTitle: "Turn on notifications?"
  }
};

export default vi;
