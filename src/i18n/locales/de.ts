import type en from "./en";

const de: typeof en = {
  account: {
    accountOfAria: "Konto von {name}",
    blockedByMe: "Du hast {username} blockiert",
    blockedMe: "{username} hat dich blockiert",
    deleted: "Konto gelöscht",
    deletedAccountName: "Gelöschtes Konto",
    editAccount: "Konto bearbeiten",
    editAccountShort: "Konto bearbeiten",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Tritt Hey bei, um @{name} zu folgen",
        message: "Folge, um ihre neuen Beiträge im Feed zu sehen.",
        title: "Beiträge"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Beiträge dieses Kontos durchsuchen",
      searchEmpty: "Keine Beiträge gefunden für",
      searchPlaceholder: "Beiträge suchen"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} und {count} weitere",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Gefolgt",
    followShort: "Folgen",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Gegründete Communities"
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
    otherLensAccounts: "Andere Lens-Konten",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Upgrade",
    sendGiftUltra: "Ultra schenken",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "und",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Schließen",
      comments: "Kommentare",
      detailsIntro:
        "Diese Guthaben sammeln sich on-chain an, wenn andere kostenpflichtige Aktionen für diesen Inhalt verwenden, wie z. B.",
      detailsOutro:
        ", wie von der App konfiguriert. Die Zahlen werden aus dem Protokoll gelesen und dienen nur zu Informationszwecken; sie stellen keine Mittel in Ihrer verbundenen Wallet dar.",
      openEarningsAria: "Erklärung der Social-Payment-Einnahmen öffnen",
      openPostEarningsAria:
        "Erklärung der Social-Payment-Einnahmen für diesen Beitrag öffnen",
      postSummaryOther:
        "Der Autor dieses Beitrags hat {amount} aus Social-Payment-Gebühren für diese Publikation auf Hey angesammelt.",
      postSummaryOwner:
        "Sie haben {amount} für diesen Beitrag aus Social-Payment-Gebühren auf Hey verdient.",
      quotes: "Zitatbeiträge",
      reposts: "Reposts (Mirrors)",
      summaryOther:
        "Dieses Konto hat insgesamt {amount} auf Hey aus Social-Payment-Gebühren für seine Publikationen verdient.",
      summaryOwner:
        "Sie haben insgesamt {amount} auf Hey aus Social-Payment-Gebühren für Ihre Publikationen verdient.",
      title: "Social-Payment-Einnahmen",
      tooltip:
        "Gesamt {symbol} aus Social-Payment-Gebühren ({amount}). Für Details klicken."
    },
    superFollowShort: "Super-Follow",
    unfollow: "Entfolgen",
    unfollowShort: "Entfolgen",
    viewCover: "Titelbild ansehen"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "Du kannst später im Profilmenü das Konto wechseln.",
    chooseAccountTitle: "Mit welchem Konto möchtest du dich anmelden?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Tritt Hey bei, um diesen Beitrag zu speichern",
      commentTitle: "Tritt Hey bei, um auf diesen Beitrag zu antworten",
      followTitle: "Tritt Hey bei, um @{name} zu folgen",
      likeTitle: "Tritt Hey bei, um diesen Beitrag zu liken",
      postTitle: "Tritt Hey bei, um zu posten",
      quoteTitle: "Tritt Hey bei, um diesen Beitrag zu zitieren",
      repostTitle: "Tritt Hey bei, um dies zu reposten",
      tipTitle: "Tritt Hey bei, um ein Trinkgeld zu senden",
      willFinish: "Melde dich an, und wir erledigen es für dich."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Du hast bereits ein Konto? Anmelden",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} kann deins sein",
      backToUsername: "Back to username",
      checking: "Wird geprüft…",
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
      requirements: "Kostenlos · Wallet nötig · Etwa eine Minute",
      stepDone: "Fertig",
      stepUsername: "Benutzername",
      stepWallet: "Wallet",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Versuche stattdessen einen davon:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} Zeichen, Kleinbuchstaben, Zahlen und Unterstriche",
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
      cancelRequest: "Abbrechen",
      confirmBody:
        "Kehre nach der Bestätigung zu Hey zurück. Der Rest geschieht automatisch.",
      confirmTitle: "In {name} bestätigen",
      metaMaskBrowser: "Im MetaMask-Browser öffnen",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "{name} öffnen",
      sendingTitle: "Anfrage wird an deine Wallet gesendet…",
      walletApp: "Wallet",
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
      breadcrumb: "Brotkrumen",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Öffnet den Beitragseditor",
      dismiss: "Schließen",
      imageCredit: "Bildnachweis",
      imagePosition: "{current} von {total}",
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
      superFollow: "Super-Follow",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable: "Zwischenablage in diesem Browser nicht verfügbar",
    conjunction: {
      and: "and"
    },
    copyFailed: "Kopieren fehlgeschlagen",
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
        "Auf dieser Seite ist ein Fehler aufgetreten. Lade sie neu, um fortzufahren.",
      chainSerializerUnavailable:
        "Chain-Transaktionsserialisierer nicht verfügbar",
      checkConnection: "Prüfe deine Verbindung und versuche es erneut.",
      gmNotSupportedOnNetwork: "GM wird in diesem Netzwerk nicht unterstützt.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Gib eine gültige Wallet-Adresse ein.",
      invalidSessionSigner: "Ungültige Session-Signer-Adresse",
      signlessSessionMissing:
        "Der Schlüssel für stilles Posten fehlt. Richte ihn ein, um fortzufahren.",
      signlessSessionNotRegistered:
        "Der Schlüssel für stilles Posten ist nicht als Konto-Manager registriert.",
      signlessSessionUnhealthy:
        "Stilles Posten ist nicht vollständig eingerichtet. Richte es ein, um fortzufahren.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Der Dienst ist vorübergehend nicht verfügbar. Bitte versuche es gleich noch einmal.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Nicht unterstützte Chain",
      uploadToIpfsFailed: "Upload zu IPFS fehlgeschlagen",
      walletAccountRequired: "Wallet-Konto erforderlich",
      walletNotConnected: "Wallet nicht verbunden"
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
        "Hey ist eine dezentralisierte Social-Media-App, in der Nutzer auf einem erlaubnisfreien Onchain-Sozialgraphen posten, interagieren und über Social Payments verdienen.",
      defaultTitle: "Hey - Dezentralisierte soziale Medien"
    },
    network: {
      backOnline: "Wieder online. Wird aktualisiert…",
      offline:
        "Du bist offline. Feeds werden aktualisiert, sobald die Verbindung zurück ist."
    },
    reels: {
      backToStart: "Zum Anfang",
      commentsTitle: "Kommentare",
      hideControls: "Steuerelemente ausblenden",
      loadingMore: "Weitere werden geladen…",
      loadMoreComments: "Mehr Kommentare laden",
      open: "Reels öffnen",
      playbackSpeed: "Wiedergabegeschwindigkeit",
      resetZoom: "Zurücksetzen",
      showControls: "Steuerelemente einblenden",
      swipeUpHint: "Nach oben wischen für nächstes",
      title: "Reels",
      unmute: "Ton einschalten",
      videoLoadFailed: "Video konnte nicht geladen werden",
      writeReply: "Antwort schreiben…"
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
        "Lassen Sie diesen Tab geöffnet. Warten Sie kurz und tippen Sie dann auf Erneut versuchen.",
      noActiveConnection: "Keine aktive Wallet-Verbindung gefunden.",
      socialPaymentDisconnected:
        "Der Gebührenschritt konnte nicht abgeschlossen werden. Bitte erneut versuchen."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Entdecke Mitglieder, denen du folgen kannst.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Embed-Code kopiert!",
    codeHeading: "Embed-Code",
    copyCode: "Code kopieren",
    intro:
      "Bette öffentliche Hey-Beiträge mit einem leichten Widget auf deiner Website ein. Füge unten einen Beitragslink ein, um eine Vorschau zu sehen, oder kopiere den Embed-Code über das Teilen-Menü eines Beitrags.",
    linkDefaultHint:
      "Noch kein Link, deshalb wird der Standard-Beispielbeitrag angezeigt.",
    linkHeading: "Beitragslink",
    linkInvalid: "Füge einen gültigen hey.xyz-Beitragslink ein.",
    linkLabel: "Hey-Beitrags-URL",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Nur öffentliche, nicht eingeschränkte Beiträge können eingebettet werden. Gelöschte oder nur-für-Follower-Beiträge zeigen einen Nicht-verfügbar-Status.",
    pageTitle: "Beiträge einbetten",
    previewHeading: "Vorschau",
    title: "Beiträge einbetten"
  },
  experience: {
    authors: "Autoren in 7 Tagen",
    checkStatus: "Status prüfen",
    dailyIncluded:
      "Täglich abgeholte HP zählen mit. Der siebte Stempel bringt einmalig 7 HP, auch für Ultra.",
    discuss: "Entdecken",
    eligible:
      "Die besten {rank} aktiven Mitglieder ({tiers}) nach HP erhalten GHO.",
    finished: "Abgeschlossen",
    hpSplit:
      "Aufgaben +{earned} HP · Erhalten {taskHp} HP · Verfügbar {claimable} HP",
    interests: "Bis zu 3 Interessen wählen",
    invalidSlippage: "Über 0 und unter 100 % eingeben (max. 2 Dezimalstellen)",
    joinHint: "Anmelden, Regeln prüfen und Beitritt bestätigen.",
    latest: "Letzte Aktivität",
    skip: "Überspringen",
    today: "Heute +{total} HP",
    tomorrowCap: "Morgen bis zu {max} HP aus Aufgaben",
    unconfirmed: "Noch nicht bestätigt. Vor erneutem Senden Status prüfen."
  },
  footer: {
    developer: "Entwickler",
    embed: "Einbetten",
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
      changePhoto: "Community-Bild ändern",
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
      dismiss: "Schließen",
      title: "Mach bei Hey mit"
    },
    composer: {
      cta: "Mach bei Hey mit",
      description: "Teile, was du denkst, like und antworte.",
      title: "Was passiert gerade?"
    },
    connectPrompt:
      "Sieh dir an, wem du folgen kannst. Tippe auf Folgen, um Hey beizutreten und deinen Feed aufzubauen.",
    followProfile: "Tritt Hey bei, um @{name} zu folgen",
    join: {
      description: "Like, antworte und verdiene GHO mit deinen Beiträgen.",
      login: "Anmelden",
      signup: "Konto erstellen",
      title: "Mach bei Hey mit"
    },
    loggedOut: "Du bist abgemeldet.",
    replyPrompt: "Melde dich an, um zu antworten",
    walls: {
      analytics: {
        points:
          "Sieh, wie oft deine Beiträge gesehen werden · Finde deinen besten Tag und deine beste Uhrzeit · Verfolge dein Engagement",
        title: "Tritt Hey bei, um deine Statistiken zu sehen"
      },
      bookmarks: {
        points:
          "Beiträge für später speichern · Privat halten · Auf jedem Gerät lesen",
        title: "Tritt Hey bei, um deine Lesezeichen zu sehen"
      },
      groups: {
        points:
          "Communitys an einem Ort · Beiträge für Mitglieder · Deine Gruppe verwalten",
        title: "Tritt Hey bei, um deine Communitys zu sehen"
      },
      notifications: {
        points:
          "Sieh, wer geliked und geantwortet hat · Folg neuen Followern zurück · Verpasse kein Trinkgeld",
        title: "Tritt Hey bei, um deine Benachrichtigungen zu sehen"
      },
      settings: {
        points:
          "Lege fest, wer antworten kann · Stummschalte Wörter und Konten · Verwalte deine Wallet",
        title: "Tritt Hey bei, um deine Einstellungen zu öffnen"
      },
      wallet: {
        points:
          "Sieh dein GHO-Guthaben · Verfolge deine Einnahmen · Einzahlen und auszahlen",
        title: "Tritt Hey bei, um deine Wallet zu öffnen"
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
        none: "Keine Warnung",
        noneDescription: "Diesen Beitrag in Feeds normal anzeigen",
        nsfw: "NSFW",
        nsfwDescription:
          "Nicht jugendfreier oder für die Arbeit ungeeigneter Inhalt",
        sensitive: "Sensibel",
        sensitiveDescription: "Belastendes oder sensibles Material",
        spoiler: "Spoiler",
        spoilerDescription: "Verrät Handlungs- oder Überraschungsdetails",
        title: "Inhaltswarnung",
        toolbar: "Inhaltswarnung"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Entwurf gespeichert",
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
        toggle: "Textformatierung"
      },
      gif: "GIF",
      gifEmpty: "Keine GIFs gefunden",
      gifError: "GIFs konnten nicht geladen werden",
      gifPopular: "Beliebt",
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
        confirming: "Wird bestätigt…",
        countdownHoursMinutes: "{hours} Std. {minutes} Min.",
        countdownMinutes: "{minutes} Min.",
        deploy: "Deployen",
        deployConfirmed: "Deploy-Transaktion bestätigt.",
        deployOnly: "Nur Deploy",
        deployOnNetwork: "Auf {network} deployen",
        deployOnNetworkAria: "Auf {network} deployen",
        empty: "No networks found",
        gmConfirmed: "GM-Transaktion bestätigt.",
        gmInCountdown: "GM in {countdown}",
        gmOnNetwork: "GM auf {network}",
        menuLabel: "GM-Karte",
        networkLogoAlt: "{network}-Logo",
        nextGmIn: "Nächster GM in {countdown}",
        notSupportedOnNetwork: "GM wird in diesem Netzwerk nicht unterstützt.",
        poweredBy: "Powered by OnchainGM",
        ready: "Bereit",
        sayGm: "GM",
        sayGmOnNetworkAria: "GM auf {network} sagen",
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
        toolbar: "Beitragsoptionen"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Stattdessen zitieren",
      quoteInsteadHint: "Ein Kommentar kann keinen Beitrag zitieren",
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
      saveDraft: "Entwurf speichern",
      saveDraftFailed:
        "Entwurf konnte nicht gespeichert werden. Kopiere deinen Text vor dem Schließen.",
      saveDraftMediaMessage:
        "Dein Text ist hier, wenn du zurückkommst. Fotos, Videos und andere Extras werden nicht gespeichert.",
      saveDraftMessage:
        "Dein Text ist hier, wenn du zurückkommst. Extras wie Umfragen werden nicht gespeichert.",
      saveDraftTitle: "Entwurf speichern?",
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
        empty: "Keine passenden Aktien",
        error: "Aktien konnten nicht geladen werden",
        hint: "Wähle eine Aktie, um ihre Karte zum Beitrag hinzuzufügen",
        search: "Aktien suchen…",
        title: "Aktie hinzufügen",
        toolbar: "Aktie hinzufügen"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Beitrags-Werkzeugleiste",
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
      allPostsShort: "Alle Beiträge",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Andere Konten anzeigen, die dasselbe Update geteilt haben",
      duplicateContentShared: "haben dasselbe Update geteilt",
      duplicateContentShowLess: "Weniger anzeigen",
      duplicateContentShowMore: "+{count} weitere",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Noch keine Beiträge.",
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
      highlightsShort: "Entdecken",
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
      pinnedAllPosts: "Alle Beiträge",
      pinnedAllPostsAria: "Alle Hey-Beiträge in der Start-Feed-Leiste anzeigen",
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
        title:
          "Tritt einer Community bei, die dich interessiert, und baue deinen eigenen Feed",
        titleJoined: "Communitys, denen du beigetreten bist"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Foto hinzufügen",
      allDone: "Alles bereit",
      allDoneBody: "Dein Home-Feed ist bereit. Viel Spaß mit Hey!",
      continue: "Weiter",
      dismiss: "Erste Schritte ausblenden",
      done: "Erledigt",
      firstPost: "Deinen ersten Beitrag teilen",
      follow: "3 Personen folgen",
      goToFeed: "Zu meinem Feed",
      joinGroup: "Einer Community beitreten",
      profile: "Profilbild und Bio hinzufügen",
      subtitle: "Ein paar Schritte, damit dein Feed zu dir passt.",
      title: "Erste Schritte auf Hey"
    },
    guestFeed: {
      message: "Like, antworte und verdiene mit.",
      title: "Mach bei Hey mit"
    },
    hero: {
      subtitle:
        "Hey ist eine dezentrale und permissionlose Social-Media-Plattform.",
      subtitleSecond: "Verdienen Sie sofort mit Ihren Inhalten.",
      title: "Willkommen bei Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Neue Beiträge werden geladen",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ neue Beiträge",
    newPostsPlural: "{count} neue Beiträge",
    newPostsShowAria: "{label} anzeigen",
    newPostsSingular: "1 neuer Beitrag",
    noPostsFound: "Keine Beiträge gefunden!",
    noPostsYet: "Noch keine Beiträge!",
    pullToRefresh: {
      pull: "Zum Aktualisieren ziehen",
      refreshing: "Wird aktualisiert…"
    },
    socialPaymentFeeCheckUnavailable:
      "Social-Payment-Gebührenprüfung ist vorübergehend nicht verfügbar. Versuche es gleich erneut.",
    socialPaymentFeeFilterUnavailable:
      "Social-Payment-Gebühren konnten on-chain nicht verifiziert werden. Beiträge und Kommentare bleiben ausgeblendet, bis eine Chain-Verbindung verfügbar ist.",
    suggested: {
      empty: "Nichts vorzuschlagen"
    }
  },
  installApp: {
    action: "App installieren",
    gotIt: "Verstanden",
    stepAdd: "Wähle „Zum Home-Bildschirm“ und öffne Hey dann von dort",
    stepMenu: "Öffne das Browsermenü",
    stepShare: "Tippe im Browser auf das Teilen-Symbol",
    stepsSubtitle: "Zweimal tippen, und Hey liegt neben deinen anderen Apps.",
    stepsTitle: "Zum Home-Bildschirm",
    subtitle: "Schneller und flüssiger, direkt vom Startbildschirm.",
    title: "Installiere Hey auf deinem Handy"
  },
  language: {
    chinese: "Chinesisch",
    description: "Wähle die Sprache, die du in Hey nutzen möchtest.",
    english: "Englisch",
    french: "Französisch",
    german: "Deutsch",
    indonesian: "Indonesisch",
    japanese: "Japanisch",
    malay: "Malaiisch",
    russian: "Russisch",
    spanish: "Spanisch",
    tamil: "Tamilisch",
    title: "Sprache",
    translation: {
      autoTranslate: "Beiträge automatisch übersetzen",
      autoTranslateHint:
        "Beiträge in anderen Sprachen automatisch im Feed übersetzen.",
      neverTranslateFrom: "Nie übersetzen aus",
      neverTranslateFromHint:
        "Beiträge in der gewählten Sprache immer unübersetzt lassen.",
      off: "Aus",
      skipKnownLanguages: "Browsersprachen überspringen",
      skipKnownLanguagesHint:
        "Automatische Übersetzung für bekannte Browsersprachen überspringen.",
      title: "Beitragsübersetzung"
    },
    turkish: "Türkisch",
    ukrainian: "Ukrainisch",
    vietnamese: "Vietnamesisch"
  },
  lifi: {
    allChains: "Alle Netzwerke",
    approving:
      "Erlaube dieser Route, dein {symbol} zu nutzen. Noch geht nichts raus.",
    arrivedNotice: "Dein Transfer ist angekommen",
    back: "Zurück",
    balance: "Guthaben {amount}",
    balanceFailed: "Guthaben nicht verfügbar",
    basePageDescription:
      "Base: Bridge und Tausch wechselt ETH auf Base in USDC, mit einem Live-Angebot von Hey vor der Bestätigung.",
    bestOf: "beste von {count}",
    carriers: "Wer wird gefragt?",
    carriersHint:
      "Wen du ausschaltest, der wird nicht nach einem Preis gefragt. Je mehr gefragt werden, desto besser der Preis.",
    checkAmount: "Betrag prüfen",
    checkRecipient: "Empfänger prüfen",
    checkWallet: "Es geht los, sobald du bestätigst.",
    completedNote: "Dein Geld ist da.",
    connectWallet: "Wallet verbinden",
    cost: "Kosten",
    costCarrier: "Transportgebühr",
    costMixed: "Transport und Preis",
    costNetwork: "Netzwerkgebühr",
    costPrice: "Preisunterschied",
    custom: "Eigene",
    declined: "In der Wallet nicht bestätigt. Es wurde nichts gesendet.",
    duration: "Ankunft in",
    dustHidden: "{count} kleine Guthaben ausgeblendet",
    elsewhere: "In anderen Netzwerken",
    emptySearch: "Kein Token passt zu dieser Suche.",
    enterAmount: "Betrag eingeben",
    exchangeFrom: "Was sendest du?",
    exchangeTab: "Bridge & Tausch",
    exchangeTo: "Was möchtest du erhalten?",
    factFeeBody:
      "Du zahlst nur die Netzwerke und den Anbieter der Route. Wie viel das ist, siehst du vor dem Senden.",
    factFeeTitle: "Hey nimmt keine Gebühr",
    factFriendBody:
      "Auf Lens genügt der Hey-Name. In anderen Netzwerken füg die Wallet-Adresse ein.",
    factFriendTitle: "Auch für Freunde",
    factPriceBody:
      "LI.FI, Relay, Across und Gas.zip werden gleichzeitig gefragt. Wer dir am meisten lässt, steht oben.",
    factPriceTitle: "Der beste Preis von selbst",
    factWalletBody:
      "Hey hat keinen Zugriff auf deine Wallet. Nichts geht raus, bevor du es dort bestätigst.",
    factWalletTitle: "Nur du bewegst dein Geld",
    failedNote:
      "Die Transaktion kam nicht durch. Prüfe dein Guthaben, bevor du es erneut versuchst.",
    feeFree: "Keine",
    from: "Du sendest",
    gasEach: "Pro Netzwerk",
    gasEmpty: "leer",
    gasForEach: "je {amount}",
    gasIntro:
      "Schick mehreren Netzwerken auf einmal das, womit dort Gebühren bezahlt werden.",
    gasOut: "gerade nicht",
    gasReserveRequired:
      "Behalte etwas {symbol} für die Netzwerkgebühr. Du kannst höchstens {amount} senden.",
    gasTab: "Gas",
    gasWhere: "Welche Netzwerke?",
    heyFee: "Hey-Gebühr",
    hideBalances: "Guthaben ausblenden",
    hideDust: "Kleine Guthaben ausblenden",
    highImpact: "Das kostet mich {amount} ({percent}). Einverstanden.",
    history: "Deine Transfers",
    historyClear: "Verlauf löschen",
    historyEmpty: "Noch keine Transfers",
    historyEmptyHint:
      "Dein erster erscheint hier. Du kannst ihm auch folgen, wenn du die Seite geschlossen hast.",
    historyNote: "Nur auf diesem Gerät gespeichert.",
    howItWorks: "So funktioniert es",
    indexPageDescription:
      "Bridge und Tausch auf Hey sendet Base-ETH an das Gas-Token eines Netzwerks, einschließlich GHO auf Lens, nach einer Live-Route.",
    indexPageTitle: "Bridge und Tausch über Hey",
    insufficientCta: "Nicht genug {symbol}",
    inYourWallet: "In deiner Wallet",
    lensBridgeLink: "Lens Bridge öffnen",
    max: "Max",
    minimum: "Mindestens",
    modeLabel: "Bridge-Modus",
    mostTraded: "Am meisten gehandelt",
    networkCount: "{count} Netzwerke",
    networkHeading: "{name}-Bridge",
    networkNotFound: "Kein Netzwerk mit diesem Namen.",
    networkNotFoundDescription:
      "Dieses Bridge-Netzwerk gibt es auf Hey nicht. Öffne die Übersicht und wähle ein unterstütztes EVM-Netzwerk.",
    networkNotFoundTitle: "Bridge-Netzwerk nicht gefunden | Hey",
    networkPageDescription:
      "{name}: Bridge und Tausch sendet Base-ETH an {symbol}, das Gas-Token von {name}, über eine Live-Route auf Hey.",
    networkPageTitle: "{name}: Bridge und Tausch auf Hey",
    networks: "Netzwerke",
    networksFailed:
      "Die Netzwerke wurden nicht geladen. Prüf deine Verbindung und versuch es noch einmal.",
    newTransfer: "Neuer Transfer",
    noGas:
      "Du hast auf {network} kein {symbol} für die Netzwerkgebühr. Wenn deine Wallet sie nicht übernimmt, geht das nicht durch.",
    noRouteHint:
      "Dafür gibt es gerade keine Route. Versuche einen anderen Betrag oder Token.",
    noRouteMuted:
      "Von den eingeschalteten macht das keiner. Schalte in den Einstellungen auch die anderen ein.",
    nothingSent:
      "Anscheinend hat nichts deine Wallet verlassen. Schau dort nach, bevor du es erneut versuchst.",
    notListed: "Nicht dabei? Gib den Namen oder die Adresse ein.",
    otherRecipient:
      "Das geht an eine andere Wallet: {address}. Prüfe sie, es gibt kein Zurück.",
    ownerRequired:
      "Verbinde die Wallet, die dieses Lens-Konto besitzt, um zu bridgen.",
    ownerRequiredTitle: "Zum Wallet des Kontoinhabers wechseln",
    pageTitle: "Bridge",
    paste: "Einfügen",
    personReceived: "{name} hat das Geld.",
    personReceives:
      "Das geht an {address}. Einmal gesendet, lässt es sich nicht zurückholen.",
    pin: "Netzwerk anheften",
    priceMoved: "Der Preis hat sich bewegt. Vorher waren es {amount}.",
    pricesFailed:
      "Die Preise kamen nicht an. Prüf deine Verbindung und versuch es noch einmal.",
    quoteAria: "Live-Preis, erneuert sich von selbst",
    quoting: "Bester Preis wird gesucht…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Du erhältst",
    recentlyUsed: "Zuletzt verwendet",
    recipient: "Empfänger",
    recipientAddress: "Wallet-Adresse",
    recipientAddressPlaceholder: "Wallet-Adresse, beginnt mit 0x",
    recipientFollowed: "Denen du folgst",
    recipientForget: "{name} aus der Liste entfernen",
    recipientHint:
      "Für Freunde: Such den Hey-Namen oder füg eine Wallet-Adresse ein.",
    recipientHintAddress:
      "Um einem Freund etwas zu senden, füg seine Wallet-Adresse ein. Hey-Namen funktionieren nur auf Lens.",
    recipientInvalid: "Gib eine gültige Adresse ein.",
    recipientIsBurn: "Diese Adresse gehört niemandem. Geld dorthin ist weg.",
    recipientIsContract:
      "{address} ist auf {network} ein Vertrag. Sende nur, wenn du sicher bist, dass das Geld dort wieder herauskommt.",
    recipientIsToken: "Das ist die Adresse eines Tokens, keine Wallet.",
    recipientLensOnly:
      "{address} kann nur auf Lens empfangen. Gib für {network} eine Wallet-Adresse ein.",
    recipientOnConnect: "Steht fest, sobald du eine Wallet verbindest",
    recipientOwnAccount: "Dein Hey-Konto · {name}",
    recipientOwnAccountHint: "Zum Ausgeben auf Hey",
    recipientPlaceholder: "Hey-Name oder 0x-Adresse",
    recipientRecent: "Zuletzt gesendet an",
    recipientTitle: "Wer bekommt es?",
    recipientUnused:
      "{address} wurde auf {network} noch nie benutzt. Prüf, ob sie stimmt, es lässt sich nicht rückgängig machen.",
    recipientUse: "An diese Adresse auf {network} senden",
    refreshPrice: "Preis aktualisieren",
    refunded: "Dein Geld ist zurück",
    refundNote:
      "Es konnte nicht zugestellt werden und ging zurück an die sendende Wallet.",
    repeat: "Wiederholen",
    requestCopied: "Link kopiert. Wer ihn öffnet, sendet an dich.",
    requestLink: "Zahllink für mich",
    resetSettings: "Auf Standard zurücksetzen",
    review: "Prüfen",
    reviewOnce: "Deine Wallet bittet dich gleich um Bestätigung.",
    reviewTwice:
      "Deine Wallet fragt eventuell zweimal: erst {symbol} erlauben, dann bestätigen.",
    route: "Route",
    routeBest: "Ausgewogen",
    routeBestHint:
      "Vorn steht, was dir am meisten lässt, ohne langes Warten für ein paar Cent.",
    routeCheap: "Bester Preis",
    routeCheapHint: "Die Route, die dir am meisten lässt, steht oben.",
    routeFast: "Schnellste",
    routeFastHint:
      "Die schnellste Route steht oben. Sie kann etwas mehr kosten.",
    routeLimit: "Diese Route trägt höchstens etwa {amount} auf einmal.",
    routeTitle: "Was ist dir wichtiger?",
    search: "Suchen",
    searchEverywhere: "In allen Netzwerken suchen",
    searchNetworkPlaceholder: "Netzwerke suchen",
    searchTokenPlaceholder: "Nach Name oder Adresse suchen",
    selectChain: "Netzwerk wählen",
    sendToSelf: "Deine Wallet",
    settings: "Einstellungen",
    shareTitle: "Transfer teilen",
    showAllNetworks: "Alle {count} Netzwerke",
    showFewerNetworks: "Weniger zeigen",
    slippage: "Erlaubte Preisbewegung",
    slippageAuto: "Auto",
    slippageHigh:
      "Das ist viel. Am Ende bekommst du vielleicht deutlich weniger.",
    slippageHint:
      "Bewegt sich der Preis unterwegs um mehr als {percent} gegen dich, wird abgebrochen.",
    slippageLow: "Das ist sehr eng. Es klappt vielleicht nicht.",
    staleNote:
      "Seit über einem Tag keine Neuigkeiten. Der Transaktionslink zeigt den Stand.",
    stalledHint: "Deine Wallet wartet noch. Öffne sie und suche die Anfrage.",
    startBridge: "{amount} {symbol} senden",
    startSwap: "Jetzt tauschen",
    stateFailed: "Fehlgeschlagen",
    stateRefunded: "Zurück bei dir",
    stateStale: "Keine Nachricht",
    statusCompleted: "Angekommen",
    statusFailed: "Hat nicht geklappt",
    statusPending: "Unterwegs",
    statusPendingHint:
      "Du kannst die Seite verlassen. Der Transfer läuft weiter.",
    stepSign: "In der Wallet bestätigen",
    supportedNetworks: "Wohin?",
    swapCompleted: "Getauscht",
    swapDirection: "Richtung wechseln",
    switchAccount: "Konto wechseln",
    switching: "Stelle deine Wallet zuerst auf {network} um.",
    tagCheapest: "Günstigste",
    tokenBack: "Andere wählen",
    tokenDoubt: "Nicht geprüft",
    tokenFlagged:
      "Eine Sicherheitsprüfung stuft {symbol} als riskant ein. Vielleicht kannst du es nicht wieder verkaufen und verlierst dein Geld.",
    tokenFlaggedTitle: "Riskanter Token",
    tokenUnverified:
      "Den Namen {symbol} kann jeder benutzen, und niemand hat diesen Token geprüft. Achte darauf, dass die Adresse zu dem gehört, den du suchst.",
    tokenUnverifiedTitle: "Nicht geprüfter Token",
    tokenUse: "Trotzdem nutzen",
    topUp: "{amount} {symbol} dazulegen",
    topUpHint: "Dort fehlt {symbol} für Gebühren.",
    topUpMissing: "Auf dieser Route nicht möglich.",
    topUpRow: "Kommt dazu",
    transaction: "Transaktion",
    tryAgain: "Erneut versuchen",
    unknownToken: "Diese Adresse steht nicht in der Tokenliste.",
    unpin: "Loslösen",
    useAmount: "Weiter mit {amount}",
    viewTransfer: "Anzeigen",
    walletMissing:
      "Diese Adresse ist eine Smart Wallet, die es auf {network} nicht gibt. An dorthin gesendetes Geld kommt man womöglich nicht heran.",
    walletMissingConsent: "Ich weiß. Trotzdem senden.",
    writeCoins: "Betrag in Token schreiben",
    writeDollars: "Betrag in Dollar schreiben",
    yourPick: "deine Wahl"
  },
  messages: {
    accept: "Annehmen",
    attach: "Foto oder Datei anhängen",
    attachmentAfterAccept: "Zum Ansehen annehmen",
    attachmentEmpty: "Diese Datei ist leer. Wähle eine andere.",
    attachmentOpen: "Anhang öffnen",
    attachmentPreparing: "Wird vorbereitet…",
    attachmentTapToReceive: "Zum Herunterladen tippen",
    attachmentTooLarge: "Dateien dürfen bis zu 25 MB groß sein.",
    block: "Blockieren",
    blockedByMe:
      "Du hast {name} blockiert. Hebe die Blockierung im Profil auf, um Nachrichten zu sehen und zu senden.",
    blockedMe: "Du kannst {name} keine Nachrichten senden.",
    cannotSend:
      "Du kannst in dieser Unterhaltung gerade keine Nachrichten senden.",
    conversations: "Unterhaltungen",
    delivered: "Zugestellt",
    deliveryConnecting:
      "Verbindung zum Posteingang von {name} wird hergestellt…",
    deliveryWaiting: "Wird zugestellt, sobald {name} Hey öffnet.",
    discard: "Entfernen",
    emptyBody:
      "Starte eine Unterhaltung mit allen auf Lens. Deine Nachrichten bleiben bei deinem Konto.",
    emptyTitle: "Noch keine Nachrichten",
    failed: "Nicht zugestellt",
    firstMessageHint:
      "Hier beginnt eure Unterhaltung. Deine erste Nachricht erreicht {name} als Nachrichtenanfrage.",
    guestPoints:
      "Schreib jedem auf Lens · Nachrichtenanfragen annehmen · Dein Posteingang folgt deinem Konto",
    guestTitle: "Tritt Hey bei, um deine Nachrichten zu sehen",
    ignore: "Ignorieren",
    loadEarlier: "Ältere Nachrichten laden",
    loadFailed: "Nachrichten konnten nicht geladen werden",
    loading: "Nachrichten werden geladen",
    message: "Nachricht",
    newChat: "Neue Nachricht",
    newChatPlaceholder: "Personen auf Lens suchen",
    newMessagesBelow: "Neue Nachrichten",
    noConversations: "Noch keine Unterhaltungen.",
    noPreview: "Noch keine Nachrichten",
    noRequests: "Keine Nachrichtenanfragen.",
    notSentRetry: "Nicht gesendet · Tippe für einen neuen Versuch",
    placeholderTo: "Nachricht an {name}",
    queued: "In Warteschlange",
    removeAttachment: "Anhang entfernen",
    request: "Anfrage",
    requestBody: "{name} möchte dir schreiben. Nimm an, um zu antworten.",
    requests: "Anfragen",
    requestsHint:
      "Hier erscheinen Personen, die dir zum ersten Mal schreiben. Nimm an, um zu antworten, oder ignoriere die Anfrage, um sie zu entfernen.",
    requestTitle: "Nachrichtenanfrage",
    send: "Senden",
    sending: "Wird gesendet",
    sent: "Gesendet",
    signInAgain: "Melde dich erneut an, um deine Nachrichten zu öffnen.",
    title: "Nachrichten",
    tooLong: "Nachrichten können bis zu 4.000 Zeichen lang sein.",
    unread: "Ungelesen",
    unreadCount: "{count} ungelesen",
    viewProfile: "Profil ansehen"
  },
  navbar: {
    accountMenu: "Kontomenü",
    bookmarks: "Lesezeichen",
    bridge: "Brücke",
    closeMenu: "Menü schließen",
    connect: "Connect",
    createPost: "Beitrag erstellen",
    darkMode: "Dunkelmodus",
    groups: "Communitys",
    home: "Start",
    leaderboard: "Rangliste",
    lightMode: "Hellmodus",
    login: "Anmelden",
    logout: "Abmelden",
    menu: "Menü",
    notifications: "Benachrichtigungen",
    premium: "Premium",
    profile: "Profil",
    search: "Suche",
    settings: "Einstellungen",
    stock: "Aktien",
    support: "Hilfe",
    switchAccount: "Konto wechseln",
    switchAccountConnectWallet: "Verbinde deine Wallet, um Konten zu wechseln",
    switchAccountFailedToLoad: "Konten konnten nicht geladen werden",
    switchAccountLoading: "Konten werden geladen",
    switchAccountNoWalletTitle: "Keine Wallet verbunden",
    wallet: "Wallet",
    yourAccount: "Dein Konto",
    yourProfile: "Dein Profil"
  },
  notifications: {
    andName: "und {name}",
    andOthers: "und {count} weitere",
    approvedJoinRequest: "hat deine Beitrittsanfrage genehmigt",
    collectedYour: "hat deinen Beitrag gesammelt",
    collectedYourMany: "haben deinen Beitrag gesammelt",
    commentedOnComment: "hat auf deinen Kommentar geantwortet",
    commentedOnPost: "hat deinen Beitrag kommentiert",
    emptyActions: "Noch keine Beitragsaktivität",
    emptyComments: "Noch keine Kommentare",
    emptyDislikes: "Noch keine Dislikes",
    emptyInbox: "Posteingang leer!",
    emptyInboxHint:
      "Likes, Antworten, neue Follower und Trinkgelder erscheinen hier.",
    emptyLikes: "Noch keine Likes",
    emptyMentions: "Noch keine Erwähnungen",
    emptyTips: "Noch keine Trinkgelder",
    failedToLoad: "Benachrichtigungen konnten nicht geladen werden",
    feed: {
      actions: "Aktionen",
      all: "Alle",
      allShort: "Alle",
      comments: "Kommentare",
      commentsShort: "Kommentare",
      dislikes: "Dislikes",
      dislikesShort: "Mag ich nicht",
      likes: "Likes",
      likesShort: "Gefällt mir",
      mentions: "Erwähnungen",
      mentionsShort: "Erwähnungen",
      tips: "Trinkgelder",
      tipsShort: "Trinkgelder"
    },
    followed: "folgt dir",
    followedMany: "folgen dir",
    followersModal: {
      empty: "Keine Follower anzuzeigen",
      title: "Neue Follower"
    },
    likedComment: "mag deinen Kommentar",
    likedCommentMany: "mögen deinen Kommentar",
    likedYour: "mag deinen Beitrag",
    likedYourMany: "mögen deinen Beitrag",
    markAllRead: "Alle als gelesen markieren",
    markRead: "Gelesen",
    mentionedInComment: "hat dich in einem Kommentar erwähnt",
    mentionedInPost: "hat dich in einem Beitrag erwähnt",
    openNotification: "Benachrichtigung öffnen",
    postDeleted: "Dieser Beitrag wurde gelöscht.",
    quotedPost: "hat deinen Beitrag zitiert",
    rejectedJoinRequest: "hat deine Beitrittsanfrage abgelehnt",
    repostedYour: "hat deinen Beitrag repostet",
    repostedYourMany: "haben deinen Beitrag repostet",
    selectToPreview: "Wähle eine Benachrichtigung zur Vorschau",
    tippedYou: "hat dir ein Trinkgeld gegeben",
    tippedYour: "hat deinem Beitrag ein Trinkgeld gegeben",
    tippedYourWithAmount:
      "hat deinem Beitrag {amount} {symbol} Trinkgeld gegeben",
    tippedYouWithAmount: "hat dir {amount} {symbol} Trinkgeld gegeben",
    today: "Heute",
    tokenReceived: "Du hast {amount} {symbol} erhalten",
    votedInYourPoll: "hat an deiner Umfrage teilgenommen",
    votedInYourPollMany: "haben an deiner Umfrage teilgenommen",
    yesterday: "Gestern",
    you: "du"
  },
  post: {
    actions: {
      comment: "Kommentar",
      commentsCount: "{count} Kommentare",
      dislike: "Mag ich nicht",
      like: "Gefällt mir",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Repost",
      repostOrQuote: "Repost oder Zitat",
      repostsAndQuotesCount: "{count} Reposts und Zitate",
      undislike: "Mag ich nicht zurücknehmen",
      unlike: "Gefällt mir nicht mehr",
      views: "Hey-Aufrufe"
    },
    collect: {
      available: "{count} verfügbar",
      collected: "Gesammelt",
      collectNow: "Jetzt sammeln",
      collectors: "{count} Sammler",
      collectorsTitle: "Sammler",
      count: "{count} Sammelvorgang/Sammelvorgänge",
      ended: "Diese Sammlung ist beendet",
      feeRecipients: "Gebührenempfänger",
      loginToCollect: "Anmelden zum Sammeln",
      percentCollected: "{percent} % gesammelt",
      platformFeeAmount: "~{fee} {currency} (2,5 %)",
      revenue: "Einnahmen:",
      saleEndedOn: "Verkauf endete am:",
      saleEnds: "Verkauf endet:",
      soldOut: "Diese Sammlung ist ausverkauft",
      success: "Erfolgreich gesammelt",
      title: "Sammeln",
      token: "Token:",
      unavailable: "Sammeln ist nicht verfügbar"
    },
    contentWarning: {
      hidden: "Dieser Beitrag ist als {label} markiert",
      hide: "Ausblenden",
      nsfw: "NSFW",
      sensitive: "Sensibel",
      show: "Anzeigen",
      spoiler: "Spoiler"
    },
    edited: " · Bearbeitet",
    editedLabel: "Bearbeitet",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Auf Hey öffnen",
      unavailable: "Dieser Beitrag kann nicht eingebettet werden."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "Geteilt in {name}",
      reposted: "hat repostet"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Die Veröffentlichung der Beitragsaktion ist fehlgeschlagen und der Beitrag konnte nicht automatisch entfernt werden.",
      configureFailed: "Konfiguration der Beitragsaktion fehlgeschlagen",
      configureModuleFailed:
        "Die Veröffentlichung konnte das Gebührenmodul nicht registrieren und wurde daher verworfen. Bitte versuche es erneut.",
      executeDeleteFailed:
        "Gebührenzahlung fehlgeschlagen – die Veröffentlichung konnte nicht automatisch entfernt werden. Entferne den Beitrag im Profil oder versuche es erneut, sobald dir GHO zur Verfügung steht.",
      feeNotPaid:
        "Beitrag nicht gespeichert: Die GHO-Netzwerkgebühr wurde nicht bezahlt. Zahle native GHO auf dein Lens-Konto ein und versuche es erneut.",
      feeStillPending:
        "Die Netzwerkgebühr steht noch aus. Dein Beitrag bleibt gespeichert; lade GHO auf und versuche es erneut.",
      feeUnpayable:
        "Diese Netzwerkgebühr kann nicht mehr bezahlt werden: Der Ursprungsbeitrag des Threads wurde on-chain gelöscht. Es ist nichts offen.",
      gasBalanceRequired:
        "Für diese Aktion wird GHO für Netzwerk-Gas in deiner verbundenen Wallet benötigt. Sponsoring ist nicht verfügbar und dein Lens-Konto kann das Gas nicht direkt bezahlen.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Netzwerkgebühr wird von Ihrem Lens-Konto bezahlt. Lassen Sie diesen Tab geöffnet.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid:
        "Die Netzwerkgebühr für diese Veröffentlichung wurde bereits bezahlt.",
      resumeFailed:
        "Die ausstehende Netzwerkgebühr konnte nicht abgeschlossen werden. Bitte erneut versuchen.",
      resumeInProgress: "Ausstehende Netzwerkgebühr wird fortgesetzt…",
      resumeSuccess: "Ausstehende Netzwerkgebühr abgeschlossen.",
      retryFeeStep: "Gebührenschritt erneut versuchen",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "Die Veröffentlichung wurde entfernt, weil die Netzwerkgebühr nicht rechtzeitig abgeschlossen wurde.",
      socialPaymentFailed: "Social Payment fehlgeschlagen",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Ausstehende Gebühren anzeigen"
    },
    hiddenByAuthor: "{type} wurde vom Autor ausgeblendet",
    hiddenComments: {
      hide: "Ausgeblendete Kommentare verbergen",
      show: "Ausgeblendete Kommentare anzeigen",
      toggleAria: "Ausgeblendete Kommentare umschalten"
    },
    linkPreview: {
      sharedLink: "Geteilter Link"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Lesezeichen",
      bookmarkSuccess: "Beitrag als Lesezeichen gespeichert!",
      copyCommentText: "Kommentartext kopieren",
      copyEmbedCode: "Embed-Code kopieren",
      copyLink: "Link kopieren",
      copyLinkAria: "Link zum Beitrag kopieren",
      copyPostText: "Beitragstext kopieren",
      delete: "Löschen",
      edit: "Bearbeiten",
      embedCodeCopied: "Embed-Code in die Zwischenablage kopiert!",
      hideComment: "Kommentar ausblenden",
      hideCommentSuccess: "Kommentar ausgeblendet",
      linkCopied: "In die Zwischenablage kopiert!",
      more: "Mehr",
      notInterested: "Nicht interessiert",
      notInterestedSuccess: "Als nicht interessiert markiert",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Lesezeichen entfernen",
      report: "Beitrag melden",
      share: "Teilen",
      shareAria: "Beitrag teilen",
      shareViaEmail: "Per E-Mail teilen",
      shareViaTelegram: "Auf Telegram teilen",
      shareViaWhatsapp: "Auf WhatsApp teilen",
      shareViaX: "Auf X teilen",
      showTranslation: "Übersetzung anzeigen",
      textCopied: "Inhalt in die Zwischenablage kopiert!",
      translate: "Übersetzen",
      translateFailed: "Beitrag konnte nicht übersetzt werden",
      translateSuccess: "Übersetzung bereit",
      translateUnchanged: "Dieser Beitrag ist bereits in Ihrer Sprache",
      unbookmarkSuccess: "Lesezeichen entfernt!",
      undoNotInterested: "Nicht interessiert rückgängig",
      undoNotInterestedSuccess: "Nicht interessiert rückgängig gemacht",
      unhideComment: "Kommentar wieder anzeigen",
      unhideCommentSuccess: "Kommentar wieder sichtbar",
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
    openPost: "Beitrag öffnen",
    page: {
      cannotCommentMessage:
        "Du hast keine Berechtigung, diesen Beitrag zu kommentieren.",
      cannotCommentTitle: "Du kannst diesen Beitrag nicht kommentieren",
      documentTitle: "{type} von {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Nach oben scrollen",
      title: "Beitrag"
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
      comment: "Kommentar",
      post: "Beitrag",
      quote: "Zitat",
      repost: "Repost"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "{type} erfolgreich erstellt!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "Die Lens-Indexierung hängt etwa {minutes} Min. hinterher. Dein Beitrag ist on-chain und erscheint, sobald sie aufholt.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Wird gesendet…",
      postNotIndexedYet: "Beitrag noch nicht indexiert",
      processingFailed: "{type}-Verarbeitung fehlgeschlagen",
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
      tipped: "{amount} {symbol} Trinkgeld gegeben",
      view: "Ansehen"
    },
    quote: {
      comment: "Zitat-Kommentar",
      post: "Zitat-Beitrag",
      removeAria: "Zitat entfernen"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Sei der Erste, der zitiert!",
      failedToLoad: "Zitate konnten nicht geladen werden",
      title: "Zitate"
    },
    relevantPeople: {
      failedToLoad: "Relevante Personen konnten nicht geladen werden",
      showMore: "Mehr anzeigen",
      title: "Relevante Personen"
    },
    repost: {
      again: "Erneut reposten",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Repost",
      processingFailed: "Repost-Verarbeitung fehlgeschlagen",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Repost wird noch verarbeitet. Bitte aktualisiere in einem Moment.",
      success: "Beitrag wurde repostet!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Repost rückgängig",
      undoSuccess: "Repost rückgängig gemacht"
    },
    showLess: "Weniger anzeigen",
    showMore: "Mehr anzeigen",
    stats: {
      bookmark: "Lesezeichen",
      bookmarksTitle: "Lesezeichen",
      collect: "Sammlung",
      collectorsTitle: "Sammler",
      collectsTitle: "Sammlungen",
      comment: "Kommentar",
      commentsTitle: "Kommentare",
      dislike: "Mag ich nicht",
      dislikesTitle: "Mag ich nicht",
      earnings: "Einnahmen",
      like: "Gefällt mir",
      likesTitle: "Likes",
      quote: "Zitat",
      quotesTitle: "Zitate",
      repost: "Repost",
      repostsTitle: "Reposts",
      tip: "Trinkgeld",
      tippersTitle: "Trinkgeldgeber",
      tipsTitle: "Trinkgelder",
      view: "Aufruf",
      viewsTitle: "Aufrufe"
    },
    thread: {
      openRootAria: "Wurzelbeitrag oben im Thread öffnen",
      rootPost: "Wurzelbeitrag"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Dieser Inhalt ist in Ihrer Sprache",
      button: "Übersetzen",
      buttonAria: "Beitrag in deine Sprache übersetzen",
      failed: "Übersetzung fehlgeschlagen",
      failedOffline: "Offline – konnte nicht übersetzt werden",
      failedRateLimited: "Übersetzung ausgelastet – gleich erneut",
      failedTimeout: "Zeitüberschreitung bei der Übersetzung",
      loading: "Wird übersetzt…",
      retry: "Erneut übersetzen",
      showOriginal: "Original anzeigen",
      showOriginalAria: "Originaltext des Beitrags anzeigen",
      showTranslated: "Übersetzung anzeigen",
      showTranslatedAria: "Übersetzten Beitragstext anzeigen",
      toggleOriginal: "Original",
      toggleTranslation: "Übersetzung",
      translatedFrom: "Aus {language} übersetzt",
      translationReady: "Übersetzung bereit",
      unknownSourceLanguage: "einer anderen Sprache"
    },
    viewInfo: {
      body: "Wie oft dieser Beitrag gesehen wurde.",
      dismiss: "Verstanden",
      learnMore: "So funktioniert es",
      ownStats: "Eigene Aufrufstatistik ansehen",
      title: "Hey-Aufrufe"
    },
    viewStats: {
      earningsHint: "Social Payments, die dir dieser Beitrag eingebracht hat",
      engagements: "Interaktionen",
      engagementsHint:
        "Alle Hey-Aktionen zu diesem Beitrag: Likes, Dislikes, Antworten, Reposts, Zitate, Lesezeichen, Trinkgelder und Sammlungen.",
      openAnalytics: "Deine Analysen öffnen",
      rate: "Interaktionsrate",
      rateHint: "Interaktionen geteilt durch Aufrufe.",
      title: "Beitragsstatistik",
      views: "Hey-Aufrufe",
      viewsHint: "Wie oft dieser Beitrag gesehen wurde."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "So wird dein Name angezeigt",
    checkout: {
      amountDue: "Heute fälliger Betrag",
      annualPrice: "Jahrespreis des Plans",
      cancel: "Abbrechen",
      confirmPay: "Bestätigen und bezahlen",
      lensAccountBalance: "Lens-Kontoguthaben: {balance} {symbol}",
      newExpiryDate: "Neues Ablaufdatum",
      quoteFailed:
        "Preis konnte nicht geladen werden. Bitte später erneut versuchen.",
      renewExtensionNote:
        "Die Verlängerung fügt ein Jahr ab deinem aktuellen Ablaufdatum hinzu. Dein Abonnement wird bis zum {date} verlängert.",
      titleRenew: "{tier} verlängern",
      titleSubscribe: "{tier}-Abo kaufen",
      titleUpgrade: "Auf {tier} hochstufen",
      upgradeCreditNote:
        "Anteilige Gutschrift aus deinem aktuellen Plan wird auf die heutige Zahlung angerechnet."
    },
    compare: {
      allPosts: "Sichtbarer in Alle Beiträge",
      badge: "Abzeichen neben deinem Namen",
      dailyHp: "HP je Aufgabe",
      discussions: "Weiter oben in Diskussionen",
      feature: "Funktion",
      included: "Enthalten",
      notIncluded: "Nicht enthalten",
      referral: "Hey Points durch Einladungen",
      rewards: "Nutzerprämien und Rangliste",
      title: "Pläne vergleichen",
      whoToFollow: "Vorrang bei Wem folgen",
      whoToFollowTop: "Ganz oben",
      youMightLike: "Vorrang bei Könnte dir gefallen"
    },
    connectOwner: "Verbinde die Wallet, die dieses Lens-Konto besitzt",
    footerNote:
      "Abonnements werden in nativen Tokens ({symbol}) über deine Lens-Konto-Wallet eingezogen. Jeder Tarif gilt ein Jahr; wenn du erneut abonnierst, verlängert sich die Laufzeit ab deinem bestehenden Ablaufdatum.",
    gift: {
      balance: "Guthaben {amount} {symbol}",
      cannotGiftSelf: "Du kannst dir selbst kein Premium schenken",
      description:
        "Schenke einem Hey-Mitglied ein Jahr Abzeichen, Sichtbarkeit und Prämien.",
      loadingRecipient: "Abonnementstatus des Empfängers wird geprüft…",
      notEnough: "Nicht genug {symbol} · Einzahlen",
      recipient: "Empfänger",
      recipientPlaceholder: "Nach @Benutzername suchen",
      recipientRequired: "Wähle einen Empfänger für das Premium-Geschenk",
      submit: "Geschenk senden",
      success:
        "Dein Premium-Geschenk ist unterwegs. Das Abzeichen erscheint sofort im Profil.",
      tier: "Plan",
      tierRenew: "Verlängern",
      tierSubscribe: "Neues Abonnement",
      tierUpgrade: "Hochstufen",
      title: "Premium verschenken"
    },
    guestCta: "Registriere dich und hol dir {tier}",
    hero: {
      subtitle:
        "Heb dich mit einem farbigen Abzeichen ab, lass deine Beiträge öfter sehen und nimm an Hey Points und Nutzerprämien teil.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Sichtbarer in Alle Beiträge",
      badge: "{tier}-Abzeichen",
      doubleHp: "2 HP je Aufgabe, bis zu 10 HP täglich",
      followPriority: "Vorrang bei Vorschlägen",
      includesBasic: "Alles aus Basic",
      includesPro: "Alles aus Pro",
      rewards: "Nutzerprämien und Rangliste"
    },
    insufficientBalance: "Unzureichendes GHO-Guthaben in deinem Lens-Konto",
    insufficientLensAccountBalance:
      "Unzureichendes GHO in deinem Lens-Konto. Lade Guthaben auf, um fortzufahren.",
    lensAccountBalanceDetails:
      "Lens-Kontoguthaben: {balance} {symbol}. Erforderlich: {required} {symbol}.",
    lowerTierUnavailable: "Inaktiv",
    lowerTierUnavailableHint:
      "Ein Downgrade ist während Ihres aktiven Abonnements nicht möglich.",
    mostPopular: "Am beliebtesten",
    noActiveSubscription:
      "Dein Premium-Abonnement ist nicht mehr aktiv. Abonniere erneut, anstatt ein Upgrade durchzuführen.",
    notLoggedIn: {
      message:
        "Melde dich an, um Pläne anzuzeigen, dein Abonnement zu verwalten und Premium zu verschenken.",
      pageTitle: "Premium",
      title: "Melde dich an, um auf Premium zuzugreifen"
    },
    pageTitle: "Premium",
    perYear: "pro Jahr",
    plans: {
      title: "Ein Jahr lang auffallen"
    },
    renew: "Verlängern",
    renewSuccess: "Premium erfolgreich verlängert",
    status: {
      activeUntil: "Aktiv bis {date}",
      loading: "Abonnement wird geladen…",
      none: "Kein aktives Premium-Abonnement",
      title: "Dein Abonnement"
    },
    subscribe: "Abonnieren",
    subscribeSuccess: "Premium-Abonnement aktiviert",
    tierDescription:
      "Ein {tier}-Abzeichen neben deinem Namen, im Profil, in Beiträgen und Erwähnungen",
    tierDescriptionAllPostsVisibility:
      "Deine Beiträge sind unter Alle Beiträge sichtbarer",
    tierDescriptionDiscussionsExtraVisibility:
      "Deine Stimme steht in Diskussionen weiter oben",
    tierDescriptionDoubleHp: "2 HP je Aufgabe, bis zu 10 HP täglich",
    tierDescriptionEnterprise:
      "Der höchste Plan für Unternehmen und Einzelnutzer",
    tierDescriptionIncludesBasicBenefits:
      "Alles aus Basic, plus das Pro-Abzeichen",
    tierDescriptionIncludesProBenefits:
      "Alles aus Pro, plus das Ultra-Abzeichen",
    tierDescriptionReferralLink: "Lade jemanden ein und verdiene Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Gehöre zu den ersten Konten bei „Das könnte dir gefallen“",
    tierDescriptionUserRewardsEligibility:
      "Nimm an Nutzerprämien teil und komm in die Rangliste",
    tierDescriptionWhoToFollowPriority:
      "Werde bei „Wem folgen“ früher vorgeschlagen",
    tierDescriptionWhoToFollowTopPriority: "Steh bei „Wem folgen“ ganz oben",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Lens-Konto aufladen",
    upgrade: "Auf {tier} hochstufen",
    upgradeButton: "Hochstufen",
    upgradeDueToday: "heute fällig",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium erfolgreich hochgestuft"
  },
  search: {
    accounts: "Konten",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Alle löschen",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Versuche, nach Personen oder Stichwörtern zu suchen",
    failedLoadAccounts: "Konten konnten nicht geladen werden",
    failedLoadGroups: "Communitys konnten nicht geladen werden",
    failedLoadPosts: "Beiträge konnten nicht geladen werden",
    fieldPlaceholder: "Personen, Beiträge, Communitys",
    groups: "Communitys",
    guestPosts: {
      message:
        "Melden Sie sich mit einem Lens-Konto an, um Beiträge auf Hey zu suchen.",
      title: "Melden Sie sich an, um Beiträge zu suchen"
    },
    lookElsewhere: "Vielleicht steht es nebenan.",
    noAccounts: "Keine Konten für „{query}“",
    noGroups: "Keine Communitys für „{query}“",
    noPosts: "Keine Beiträge für „{query}“",
    posts: "Beiträge",
    recentTitle: "Letzte Suchen",
    removeRecent: "{name} aus den letzten Suchen entfernen",
    searchingUsers: "Nutzer werden gesucht",
    shortcutCommunity: "Community",
    shortcutStock: "Aktie",
    shortcuts: "Direkt dorthin",
    shortcutTopic: "Thema",
    slowPostsSearch:
      "Die Beitragssuche nach einem häufigen Wort kann etwas dauern…",
    stockDocumentDescription:
      "Lies Hey-Beiträge zu {symbol} ({name}), einer tokenisierten Aktie auf Base. Handle sie und folge den Beiträgen auf Hey.",
    stockDocumentTitle: "{symbol} tokenisierte Aktienbeiträge auf Hey",
    topicDocumentDescription:
      "Lies die neuesten Beiträge und Gespräche zu #{tag} auf Hey und mach mit.",
    topicDocumentTitle: "#{tag}: Beiträge und Diskussionen auf Hey",
    validation: {
      queryMax: "Suchanfrage darf höchstens 100 Zeichen haben",
      queryMin: "Gib etwas zum Suchen ein",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Analysen",
    appearance: "Appearance",
    appearanceAutomatic: "Automatisch",
    appearanceDark: "Dunkel",
    appearanceLight: "Hell",
    blocked: {
      empty: "Du blockierst keine Konten!",
      failedToLoad: "Blockierte Konten konnten nicht geladen werden",
      pageTitle: "Blockierte Konten",
      title: "Blockierte Konten",
      unblock: "Blockierung aufheben"
    },
    blockedAccounts: "Blockierte Konten",
    common: {
      cancel: "Abbrechen",
      copied: "In die Zwischenablage kopiert",
      link: "Verknüpfen",
      manage: "Verwalten",
      remove: "Entfernen",
      revoke: "Widerrufen",
      save: "Speichern",
      unlink: "Verknüpfung aufheben",
      unmanage: "Verwaltung beenden",
      update: "Aktualisieren"
    },
    developer: "Entwickler",
    developerPage: {
      accessToken: "Dein temporäres Zugriffstoken",
      builderToken: "Dein temporäres Builder-Token",
      clickToCopy: "Kopieren",
      generateBuilderToken: "Builder-Token erzeugen",
      pageTitle: "Entwickler-Einstellungen",
      refreshToken: "Dein temporäres Refresh-Token",
      securityWarning:
        "Halte diese Token geheim. Jeder damit kann in deinem Namen handeln.",
      title: "Dein temporäres Zugriffstoken"
    },
    language: "Sprache",
    manager: "Manager",
    managerPage: {
      accountNowManaged: "Konto wird im Kontowechsler angezeigt",
      accountNowUnmanaged: "Konto im Kontowechsler ausgeblendet",
      activeSignlessKeyRotationDue:
        "Ihr Session-Schlüssel für stille Beiträge ist älter als 30 Tage. Entfernen Sie ihn hier und erneuern Sie stille Beiträge, wenn die App Sie dazu auffordert.",
      addingManager: "Manager wird hinzugefügt…",
      addManager: "Manager hinzufügen",
      addManagerModal: "Kontomanager hinzufügen",
      addressPlaceholder: "{address} oder wagmi",
      canSpendFunds: "Darf Guthaben ausgeben",
      docsLink: "So funktionieren Kontomanager",
      emptyManaged: "Du verwaltest keine Konten!",
      emptyManagers: "Keine Kontomanager hinzugefügt!",
      emptyUnmanaged: "Du hast keine Konten ausgeblendet",
      failedLoadManaged: "Verwaltete Konten konnten nicht geladen werden",
      failedLoadManagers: "Kontomanager konnten nicht geladen werden",
      failedLoadUnmanaged: "Ausgeblendete Konten konnten nicht geladen werden",
      hideAccount: "Ausblenden",
      lensManagerBadge: "Lens-Manager",
      managedIntro: "Lens-Konten, die vom selben Owner verwaltet werden.",
      managerAccessRotationDue:
        "Dieser Manager wurde 7 Tage lang nicht verwendet. Entferne ihn, wenn du ihn nicht mehr brauchst.",
      managerAdded: "Manager erfolgreich hinzugefügt",
      managerRemoved: "Manager erfolgreich entfernt",
      managersIntro:
        "Manager werden für Aktionen wie Posts und Kommentare in deinem Namen verwendet. Bitte vergebe keine Ausgabeberechtigungen.",
      managersRemoved: "{count} Manager entfernt",
      pageTitle: "Manager-Einstellungen",
      removeSelected: "Auswahl entfernen ({count})",
      selectAllManagers: "Alle auswählen",
      showAccount: "Anzeigen",
      staleSignlessKeyRotationDue:
        "Dieser Session-Schlüssel für stille Beiträge ist älter als 30 Tage und wird möglicherweise nicht mehr genutzt. Entfernen Sie ihn, um das Risiko zu verringern.",
      tabManaged: "Konten",
      tabManagers: "Manager",
      tabUnmanaged: "Ausgeblendet",
      title: "Manager-Einstellungen",
      unmanagedIntro:
        "Konten unter deiner Aufsicht, aber nicht unter deiner Verwaltung.",
      wrongWalletDescription:
        "Du musst zur richtigen Wallet wechseln, um dieses Konto zu verwalten. Bitte wechsle zur richtigen Wallet.",
      wrongWalletTitle: "Zur richtigen Wallet wechseln"
    },
    monetize: "Super-Follow",
    monetizePage: {
      amount: "Betrag",
      enterValidAmount: "Gib einen gültigen Betrag ein",
      pageTitle: "Monetarisierungs-Einstellungen",
      payableIn: "Zahlbar in {symbol}",
      superFollow: "Super-Follow",
      superFollowDescription:
        "Erhebe eine einmalige {symbol}-Gebühr für neue Follower.",
      superFollowRemoved: "Super-Follow entfernt",
      superFollowUpdated: "Super-Follow aktualisiert"
    },
    mutedWords: {
      add: "Hinzufügen",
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
    notifications: "Benachrichtigungen",
    notificationsPage: {
      enableFailed:
        "Browser-Benachrichtigungen konnten nicht aktiviert werden. Bitte erneut versuchen.",
      loanAlertsDescription:
        "Erhalte eine Nachricht, wenn der Sicherheitsabstand deines USDC-Kredits schrumpft.",
      loanAlertsFailed:
        "Diese Einstellung konnte nicht gespeichert werden. Versuche es erneut.",
      loanAlertsTitle: "Kreditwarnungen",
      notConfigured:
        "Push-Benachrichtigungen sind für diesen Build nicht konfiguriert.",
      pageTitle: "Benachrichtigungseinstellungen",
      permissionDenied:
        "Benachrichtigungen sind in deinem Browser blockiert. Aktiviere sie in den Website-Einstellungen und versuche es erneut.",
      pushDescription:
        "Erhalte Likes, Kommentare, Follows und Tips, auch wenn Hey geschlossen ist.",
      pushTitle: "Browser-Push-Benachrichtigungen",
      title: "Benachrichtigungen",
      unsupported: "Dieser Browser unterstützt keine Push-Benachrichtigungen."
    },
    personalize: "Personalisieren",
    personalizePage: {
      accountAddress: "Kontoadresse",
      accountUpdated: "Konto aktualisiert",
      apply: "Übernehmen",
      avatar: "Avatar",
      bio: "Bio",
      bioPlaceholder: "Erzähl uns etwas über dich!",
      cancel: "Abbrechen",
      changeAvatar: "Profilbild ändern",
      changeCover: "Titelbild ändern",
      cover: "Titelbild",
      coverOptimalSize: "Optimale Titelbildgröße ist",
      cropAvatar: "Bild zuschneiden",
      cropCover: "Titelbild zuschneiden",
      cropHint: "Zum Verschieben ziehen",
      dropToUpload: "Zum Hochladen loslassen",
      imageHint:
        "PNG, JPG, GIF oder WEBP · bis 20 MB · Bild auf Foto oder Titelbild ziehen",
      imageTooLarge: "Bilder dürfen höchstens 20 MB groß sein",
      imageUnsupported: "Wähle ein PNG-, JPG-, GIF- oder WEBP-Bild",
      imageUploadFailed:
        "Das Bild konnte nicht hochgeladen werden. Versuche es erneut.",
      imageUploading: "Bild wird hochgeladen…",
      location: "Ort",
      locationPlaceholder: "Miami",
      name: "Name",
      namePlaceholder: "Gavin",
      pageTitle: "Personalisierungs-Einstellungen",
      removeCover: "Titelbild entfernen",
      title: "Personalisieren",
      unsavedChanges: "Du hast ungespeicherte Änderungen",
      upload: "Hochladen",
      validation: {
        bioMax: "Bio darf höchstens 260 Zeichen haben",
        invalidWebsite: "Ungültige Website",
        locationMax: "Ort darf höchstens 100 Zeichen haben",
        nameMax: "Name darf höchstens 100 Zeichen haben",
        nameSymbols: "Kontoname darf keine eingeschränkten Symbole enthalten",
        xMax: "X-Handle darf höchstens 100 Zeichen haben"
      },
      website: "Website",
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
    sessions: "Sitzungen",
    sessionsPage: {
      currentDevice: "Dieses Gerät",
      empty: "Du bist auf keinen anderen Geräten angemeldet!",
      expiresAt: "Läuft ab am –",
      failedToLoad: "Sitzungen konnten nicht geladen werden",
      lastAccessed: "Zuletzt genutzt –",
      origin: "Herkunft –",
      pageTitle: "Sitzungs-Einstellungen",
      registered: "Registriert –",
      revokeConfirmDescription:
        "Dieses Gerät wird abgemeldet und muss sich erneut anmelden.",
      revokeConfirmTitle: "Sitzung widerrufen?",
      revokeCurrentConfirmDescription:
        "Dies ist deine aktuelle Sitzung. Beim Widerrufen wirst du sofort abgemeldet.",
      revoked: "Sitzung widerrufen",
      title: "Sitzungen"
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
    title: "Einstellungen",
    username: "Benutzername",
    usernamePage: {
      link: "Verknüpfen",
      linkConfirm:
        "Möchtest du diesen Benutzernamen wirklich mit deinem Konto verknüpfen?",
      linkDescription:
        "Verknüpfe einen Benutzernamen mit deinem Konto, um ihn öffentlich anzuzeigen, damit andere dich leichter finden und kontaktieren können.",
      linkedTo: "Verknüpft mit",
      linkHeading: "Benutzername verknüpfen",
      linkSuccess: "Verknüpft",
      noUsernames: "Keine Benutzernamen zum Verknüpfen gefunden!",
      pageTitle: "Benutzername-Einstellungen",
      title: "Benutzername",
      unlinkDefaultHeading: "Standard-Benutzername trennen",
      unlinkDescription:
        "Wenn du deinen Standard-Benutzernamen trennst, wird er von deinem Konto entfernt und andere können dich darüber nicht mehr leicht finden.",
      unlinkSuccess: "Verknüpfung aufgehoben"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Kein Konto gefunden"
    },
    alert: {
      block: {
        description: "Möchtest du {username} wirklich blockieren?",
        success: "Erfolgreich blockiert",
        title: "Konto blockieren"
      },
      deletePost: {
        confirm: "Löschen",
        description:
          "Das kann nicht rückgängig gemacht werden. Der Beitrag wird von deinem Konto, aus den Timelines deiner Follower und aus den Hey-Suchergebnissen entfernt.",
        failed: "Beitrag konnte nicht gelöscht werden",
        success: "Beitrag gelöscht",
        title: "Beitrag löschen?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "Möchtest du {username} wirklich stummschalten?",
        success: "Erfolgreich stummgeschaltet",
        title: "Konto stummschalten",
        unmuteDescription:
          "Möchtest du die Stummschaltung von {username} wirklich aufheben?",
        unmuteSuccess: "Stummschaltung erfolgreich aufgehoben"
      },
      unblock: {
        success: "Blockierung erfolgreich aufgehoben"
      },
      unfollow: {
        description:
          "Beiträge dieses Kontos erscheinen nicht mehr in deinem „Following“-Feed.",
        title: "@{username} entfolgen?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Andere",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Künstler hinzufügen",
      addCover: "Cover hinzufügen",
      addTitle: "Titel hinzufügen",
      pause: "Audio pausieren",
      play: "Audio abspielen",
      validation: {
        invalidArtist: "Ungültiger Künstlername",
        invalidCover: "Ungültiges Coverbild",
        invalidTitle: "Ungültiger Audiotitel"
      }
    },
    avatarAlt: "Avatar",
    chooseFile: "Datei wählen",
    error: {
      copied: "Kopiert",
      copyDetails: "Fehlerdetails kopieren",
      description:
        "Bei uns ist etwas schiefgelaufen. Bitte lade die Seite neu.",
      pageTitle: "500",
      refresh: "Aktualisieren",
      reportHint: "Melde diesen Fehler dem Hey-Team.",
      supportEmail: "support@hey.xyz",
      title: "Etwas ist schiefgelaufen!"
    },
    feed: {
      scrollRestoreFailed:
        "Scrollposition konnte nicht wiederhergestellt werden"
    },
    followers: {
      failedToLoad: "Follower konnten nicht geladen werden",
      failedToLoadFollowing: "Folge-ich-Liste konnte nicht geladen werden",
      failedToLoadMutual: "Gemeinsame Follower konnten nicht geladen werden"
    },
    modal: {
      actions: {
        empty: "Keine Aktionen.",
        failedToLoad: "Aktionen konnten nicht geladen werden"
      },
      deposit: "Einzahlen",
      dislikes: {
        empty: "Keine Mag ich nicht.",
        failedToLoad: "Mag ich nicht konnte nicht geladen werden"
      },
      likes: {
        empty: "Keine Likes.",
        failedToLoad: "Likes konnten nicht geladen werden"
      },
      pinPost: "Pin to profile",
      reportAccount: "Konto melden",
      reportPost: "Beitrag melden",
      reposts: {
        empty: "Keine Reposts.",
        failedToLoad: "Reposts konnten nicht geladen werden"
      },
      superFollow: "Super-Follow"
    },
    notFound: {
      accountMessage:
        "Kein Konto verwendet @{handle}. Prüfe den Benutzernamen und versuche es erneut.",
      accountSearch: "Konten finden",
      accountTitle: "Dieses Konto haben wir nicht gefunden",
      goHome: "Zur Startseite",
      message: "Diese Seite wurde nicht gefunden.",
      pageTitle: "404",
      redirecting: "Weiter zur Startseite in {seconds} Sek.",
      title: "Ups, verloren‽"
    },
    notLoggedIn: {
      message: "Melde dich an, um fortzufahren",
      pageTitle: "Nicht angemeldet",
      title: "Du bist nicht angemeldet"
    },
    post: {
      attachmentsPrepareFailed:
        "Beim Vorbereiten der Anhänge ist etwas schiefgelaufen!",
      attachmentsUploadPartialFailed:
        "Einige Anhänge konnten nicht hochgeladen werden",
      audioSizeLimit: "Audiodatei muss kleiner als {maxMb} MB sein",
      editedSuccess: "Beitrag erfolgreich bearbeitet!",
      editingFailed: "Beitrag konnte nicht bearbeitet werden",
      fileFormatNotAllowed: "Dateiformat nicht erlaubt.",
      imageSizeLimit: "Bildgröße muss kleiner als {maxMb} MB sein",
      stillProcessing:
        "Beitrag wird noch verarbeitet. Bitte aktualisiere in einem Moment.",
      uploadFailed: "Beim Hochladen ist etwas schiefgelaufen!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "Videogröße muss kleiner als {maxMb} MB sein"
    },
    report: {
      description: "Beschreibung",
      descriptionPlaceholder: "Bitte gib weitere Details an",
      failed: "Meldung fehlgeschlagen",
      reason: {
        account: {
          impersonation: "Identitätsdiebstahl",
          other: "Sonstiges",
          repetitiveSpam: "Wiederholter Spam"
        },
        post: {
          animalAbuse: "Tiermisshandlung",
          directThreat: "Direkte Bedrohung",
          fakeEngagement: "Gefälschte Interaktion",
          harassment: "Belästigung",
          hateSpeech: "Hassrede",
          impersonation: "Identitätsdiebstahl",
          manipulationAlgo: "Algorithmus-Manipulation",
          misleading: "Irreführend",
          misuseHashtags: "Missbrauch von Hashtags",
          nudity: "Nacktheit",
          offensive: "Anstößig",
          repetitive: "Wiederholend",
          scam: "Betrug",
          selfHarm: "Selbstverletzung",
          somethingElse: "Etwas anderes",
          unauthorizedSale: "Unautorisierter Verkauf",
          unrelated: "Unzusammenhängend",
          violence: "Gewalt"
        }
      },
      selectType: "Typ auswählen",
      submit: "Melden",
      successAccount: "Konto gemeldet",
      successPost: "Beitrag gemeldet",
      type: "Typ",
      validation: {
        commentMax: "Zusätzliche Kommentare dürfen höchstens 260 Zeichen haben"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Keine passenden Nutzer",
      searching: "Searching…"
    },
    signupTitle: "Registrieren",
    tip: {
      balance: "Guthaben:",
      enterValidAmount: "Gib einen gültigen Trinkgeldbetrag ein",
      loginToTip: "Anmelden zum Trinkgeld geben",
      submit: "Trinkgeld",
      submitAmount: "{amount} Trinkgeld geben",
      submitLabeled: "Trinkgeld {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Betrag",
      bridgeBaseToLensGho: "Zum Lens-Netzwerk bridgen",
      continueAction: "Weiter",
      deposit: "{amount} {symbol} einzahlen",
      depositSuccessful: "Einzahlung erfolgreich",
      enterValidAmount: "Gib einen gültigen Betrag ein",
      insufficientWalletBalance:
        "Unzureichendes Token-Guthaben in deiner verbundenen Wallet auf Lens.",
      sufficientLensBalance:
        "Dein Lens-Konto hat genug {symbol} ({balance}). Du kannst fortfahren.",
      topUpAccount: "Konto aufladen",
      transferFailed: "Überweisung fehlgeschlagen"
    },
    ui: {
      search: "Suche"
    },
    video: {
      live: "LIVE",
      pause: "Video pausieren",
      play: "Video abspielen",
      streamOffline: "Stream ist offline",
      streamPrivate: "Stream ist privat"
    },
    wallet: {
      connectOrSwitch: "Verbinde oder wechsle zur richtigen Wallet!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Dieser Claim bringt den +7-HP-Bonus",
        cardAria: "Tägliche HP-Karte öffnen",
        claimableBonusHint: "Dieser Claim bringt den +7-HP-Bonus",
        claimableHint: "Noch {remaining} Claims bis zum +7-HP-Bonus",
        claimableHintOne: "Letzter Claim vor dem +7-HP-Bonus",
        claimableTitle: "+{hp} HP warten auf dich",
        claimButton: "Claim +{hp} HP",
        claimedTitle: "+{hp} HP verdient!",
        claimReady: "Jetzt abholbar",
        completedSubtitle: "Eine neue Karte startet morgen",
        completedTitle: "+{hp} HP! Karte vollständig",
        composeButton: "Beitrag erstellen",
        excludedSubtitle: "Dieses Konto ist von HP-Belohnungen ausgeschlossen.",
        excludedTitle: "Tägliche HP sind nicht verfügbar",
        nextClaimIn: "Nächster Claim in {hours} Std. {minutes} Min.",
        nextClaimInClock: "Nächster Claim in {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Nächster Claim in {minutes}:{seconds}",
        nextHint: "Noch {remaining} Claims bis zum +7-HP-Bonus",
        notEligibleSubtitle:
          "Beitrag, Kommentar, Repost, Zitat und Aktienhandel: jeweils +{hp} HP, bis zu {max} HP pro Tag",
        notEligibleTitle: "Erledige heute eine Aufgabe",
        progress: "{progress}/7",
        stampBonus: "Claim-7-Bonus",
        stampEmpty: "Claim {step} leer",
        stampFilled: "Claim {step} abgeschlossen",
        stampNext: "Claim {step} als Nächstes",
        summary: "{progress}/7 Claims, +{hp} HP auf dieser Karte verdient",
        todayTitle: "Die heutigen HP sind abgeholt",
        tomorrowBonus: "Morgen +{hp} HP Bonus",
        tomorrowReward: "Morgen +{hp} HP",
        topUpHint:
          "Neue Aufgaben erledigt. Füge sie der heutigen Abholung hinzu",
        topUpSubtitle: "Zur heutigen Abholung hinzugefügt",
        unavailableSubtitle:
          "Wir versuchen es automatisch erneut. Versuch es gleich noch einmal.",
        unavailableTitle: "Tägliche HP sind gerade nicht verfügbar"
      },
      claimedTitle: "Tägliche +{hp} HP abgeholt",
      claiming: "Wird abgeholt...",
      cta: "+{hp} HP abholen",
      description:
        "Deine Aufgaben haben heute +{hp} HP gebracht. Hol sie vor 00:00 UTC ab.",
      error: "HP konnte nicht abgeholt werden",
      excludedDescription:
        "Dieses Konto ist von HP-Prämien ausgeschlossen, daher ist tägliche HP nicht verfügbar.",
      ineligibleDescription:
        "Jede Aufgabe bringt +{hp} HP: Beitrag, Kommentar, Repost, Zitat und Aktienhandel. Bis zu {max} HP pro Tag.",
      maxedTitle: "Alle Aufgaben erledigt: heute +{hp} HP",
      moreTasksHint: "Erledige die offenen Aufgaben für +{hp} HP mehr",
      resetAt: "Zurücksetzung um {time}",
      success: "+{hp} HP deinem Konto gutgeschrieben",
      tasks: {
        aria: "Heutige HP-Aufgaben",
        claimed: "Abgeholt",
        comment: "Kommentar",
        heading: "Heutige Aufgaben",
        post: "Beitrag",
        quote: "Zitat",
        ready: "Bereit zum Abholen",
        repost: "Repost",
        reward: "+{hp} HP",
        stockTrade: "Aktie handeln",
        todo: "Noch offen"
      },
      title: "Tägliche Hey Points",
      todayTotal: "Heute {hp}/{max} HP",
      topUpDescription:
        "Neue Aufgaben bringen +{hp} HP mehr. Füge sie der heutigen Abholung hinzu.",
      ultraNudge: "Hol dir Ultra: 2 HP pro Aufgabe, bis zu 10 HP pro Tag",
      unavailableDescription:
        "Deine tägliche HP konnte gerade nicht geprüft werden. Es wird automatisch erneut versucht."
    },
    julyLeaderboard: {
      cta: "Bestenliste ansehen",
      description:
        "Die Top-20 aktiven Basic-, Pro- und Ultra-Ersteller mit den meisten Autorenanteilen erhalten monatliche GHO-Prämien. Schau dir die Bestenliste an.",
      prize: "Monatliche GHO-Prämien",
      title: "Inhalteersteller-Prämien"
    },
    platformStats: {
      posts: "Aufgerufene Beiträge",
      title: "Hey insgesamt",
      views: "Aufrufe"
    },
    popularCommunities: {
      memberPlural: "{count} Mitglieder",
      memberSingular: "{count} Mitglied",
      showMore: "Alle anzeigen",
      title: "Beliebte Communities"
    },
    postAuthor: {
      title: "Autor"
    },
    premium: {
      description:
        "Werde mit deinem Abzeichen bemerkt und lass deine Beiträge öfter sehen.",
      featureBadge:
        "Farbiges Verifizierungsabzeichen auf Profil, Beiträgen und Erwähnungen",
      featureSupport: "Unterstütze Hey und stich in jedem Gespräch hervor",
      learnMore: "Pläne ansehen",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Auf Ultra upgraden",
        description:
          "Oberste Platzierung, 2× tägliche HP und das Ultra-Abzeichen.",
        featureBadge:
          "Farbiges Ultra-Abzeichen auf Profil, Beiträgen und Erwähnungen",
        featureEnterprise: "Ideal für Teams und Unternehmen",
        title: "Auf Ultra upgraden"
      },
      upgradeLabel: "Upgrade",
      upgradePro: {
        cta: "Auf Pro upgraden",
        description: "Werde bei „Wem folgen“ früher vorgeschlagen.",
        featureBadge:
          "Farbiges Pro-Abzeichen auf Profil, Beiträgen und Erwähnungen",
        title: "Auf Pro upgraden"
      }
    },
    searchPlaceholder: "Suchen…",
    socialPayment: {
      description:
        "Mit Hey Social Payment werden Kommentare, Reposts und Zitate zu deinen Beiträgen in GHO berechnet; ein Anteil jeder Gebühr wird dir gutgeschrieben.",
      eyebrow: "Umsatzbeteiligung",
      featureComments: "Umsatzanteil aus Kommentaren, Reposts und Zitaten",
      featureOnChain:
        "Gebühren werden on-chain gemäß den Hey-Social-Payment-Regeln erhoben",
      featureReposts: "Anteil an Reposts und Zitaten deiner Beiträge",
      learnMore: "Hey Social Payment",
      title: "Verdiene mit deinen Inhalten"
    },
    stockMovers: {
      seeAll: "Alle Aktien",
      title: "Größte Bewegungen heute"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Gerade keine Vorschläge.",
      loadRecommendationsFailed: "Empfehlungen konnten nicht geladen werden",
      loadSuggestionsFailed: "Vorschläge konnten nicht geladen werden",
      showMore: "Alle anzeigen",
      suggestedForYou: "Für dich vorgeschlagen",
      title: "Wem folgen"
    }
  },
  stock: {
    actions: {
      announced: "Angekündigt",
      applied: "Angewendet",
      dividend: "Bardividende",
      effectiveDate: "Wirksam ab {date}",
      exDate: "Ex-Tag {date}",
      holderGainDividend:
        "Die letzte Dividende wurde reinvestiert und hat deiner Position {amount} Aktien hinzugefügt.",
      holderGainSplit:
        "Der Split hat deiner Position {amount} Aktien hinzugefügt.",
      note: "Dividenden werden nach Quellensteuer und Gebühren automatisch reinvestiert. Dein Token-Guthaben bleibt gleich; jeder Token steht nun für mehr Aktien.",
      other: "Kapitalmaßnahme",
      paymentDate: "Ausgezahlt {date}",
      perShare: "{value} je Aktie",
      reverseSplit: "{from}:{to} Reverse-Split",
      shareGrowth: "{value} Aktien je Token",
      showAll: "Alle anzeigen",
      showLess: "Weniger anzeigen",
      split: "{to}:{from} Aktiensplit",
      title: "Dividenden & Splits",
      txAria: "Transaktion auf BaseScan ansehen (öffnet in neuem Tab)"
    },
    browse: {
      amount: "{amount} Anteile",
      assetClassStocks: "Aktien",
      avgCost: "Ø-Kosten {value}",
      avgCostShort: "Ø",
      balancesLoading: "Deine Guthaben auf Base werden gelesen…",
      breakdownByAssetClass: "Nach Anlageklasse",
      breakdownByStock: "Nach Aktie",
      chartNoData: "Keine Chartdaten",
      contract: "Vertrag",
      costBasis: "Kosten {value}",
      csvExported: "CSV heruntergeladen",
      dayChange: "24 Std.",
      etfCategoryAll: "Alle ETFs",
      etfCategoryAria: "ETF-Kategorie",
      etfCategoryCommodities: "Rohstoffe",
      etfCategoryCrypto: "Krypto",
      etfCategoryEquities: "Aktien",
      etfCategoryTreasuries: "Anleihen",
      etfEmpty: "Keine tokenisierten ETFs für diesen Filter gefunden.",
      exportCsv: "CSV exportieren",
      hideAmounts: "Beträge ausblenden",
      howItWorks: "Wie funktioniert das?",
      introAddFunds: "USDC auf Base hinzufügen",
      introCompliance: "Nicht für US-Personen verfügbar.",
      introPointPrice:
        "Jeder Token folgt dem Kurs einer echten Aktie, inklusive Splits und Dividenden.",
      introPointTrade:
        "Mit USDC in Sekunden kaufen und verkaufen, direkt in Hey.",
      introPointWallet:
        "Die Token liegen in deiner eigenen Wallet; Hey verwahrt sie nicht.",
      ledgerTitle: "Positionen & CSV",
      marketClosed: "US-Markt geschlossen",
      marketOpen: "US-Markt geöffnet",
      othersList: "Weitere · {count} Aktien",
      pnlDownload: "Herunterladen",
      pnlNet: "Gesamt-G/V",
      pnlPartial:
        "Für einige Anteile ist kein Kaufpreis bekannt (erhalten oder außerhalb des erfassten Verlaufs gekauft); sie sind nicht enthalten.",
      pnlRealized: "Aus Verkäufen",
      pnlShare: "G/V-Karte teilen",
      pnlShareDialogTitle: "G/V-Karte",
      pnlShowAmounts: "Beträge zeigen",
      pnlSyncing: "Dein Handelsverlauf wird gelesen…",
      pnlUntracked: "Kosten unbekannt bei {count}",
      portfolio7d: "7T",
      positionTitle: "Deine Position",
      rowPnlLabel: "Gesamt",
      sectorAi: "KI & Chips",
      sectorCrypto: "Krypto",
      sectorEnergy: "Energie",
      sectorFinance: "Finanzen",
      sectorHealthcare: "Gesundheit",
      sectorTech: "Tech",
      sortAria: "Sortieren",
      sortAToZ: "A bis Z",
      sortChange: "24-Std.-Änderung",
      sortHighFirst: "höchste zuerst",
      sortLowFirst: "niedrigste zuerst",
      sortName: "A–Z",
      sortPnl: "GuV",
      sortPopular: "Beliebt",
      sortPrice: "Preis",
      sortValue: "Wert",
      sortZToA: "Z bis A",
      tabAll: "Alle Aktien",
      tabEtfs: "ETFs",
      tabPositions: "Meine Positionen",
      tabsAria: "Aktienliste",
      tabTradable: "Auf Hey kaufbar",
      tabWatchlist: "Merkliste",
      tokenInfo: "Token-Details",
      tradableEmpty:
        "Diese Liste wird noch vorbereitet. Schau in einer Minute wieder vorbei.",
      unpricedHint:
        "Für diese Aktien gibt es noch keinen Preis, daher fehlen sie in der Summe.",
      watchlistAdd: "Zur Merkliste hinzufügen",
      watchlistEmpty:
        "Deine Merkliste ist leer. Tippe auf der Seite einer Aktie auf den Stern, um sie hinzuzufügen.",
      watchlistRemove: "Von der Merkliste entfernen"
    },
    detailTitle: "{name} ({symbol}) Kurs und Chart",
    empty: "Derzeit sind keine tokenisierten Aktien auf Base verfügbar.",
    error:
      "Deine Aktienbestände konnten nicht geladen werden. Versuche es später erneut.",
    holdings: "Deine Aktienbestände (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Aktienbestände werden geladen…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} ohne Kurs",
    portfolioValue: "Portfolio value",
    premium: {
      above: "Auf Base {percent} über dem Wert der Aktie gehandelt",
      below: "Auf Base {percent} unter dem Wert der Aktie gehandelt",
      hint: "Vergleicht den Preis, zu dem der Token auf Base gehandelt wird, mit dem Preis der Aktie selbst.",
      inLine: "Auf Base zum Wert der Aktie gehandelt"
    },
    pricing: "Preis folgt…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Tagesspanne",
      liquidity: "Pool-Liquidität auf Base",
      previousClose: "Vortagesschluss",
      source: "Aktiendaten: Yahoo Finance. Pooldaten: GeckoTerminal.",
      title: "Kennzahlen",
      volume: "24-h-Volumen auf Base",
      yearRange: "52-Wochen-Spanne"
    },

    whatIf: {
      amountAria: "Betrag",
      note: "Nach früheren Kursen. Kein Versprechen für die Zukunft.",
      pickAria: "Unternehmen wählen",
      sentence:
        "Hättest du {period} {amount} in {name} gesteckt, hättest du heute",
      share: "Teilen",
      title: "Was wäre, wenn?"
    }
  },
  stockLoan: {
    add: "Hinzufügen",
    addAmount: "{amount} {symbol} hinzufügen",
    addHint: "Das vergrößert deinen Sicherheitsabstand",
    borrowNeedsMore: "Erst Sicherheit erhöhen",
    borrowTab: "Leihen",
    cardFigure: "Gegen deine Aktien, bis zu",
    cardInvite:
      "Hinterlege eine dieser Aktien als Sicherheit und erhalte bis zu {percent} ihres Werts in USDC. Die Aktie bleibt deine.",
    cardRate: "{percent} Zinsen im Jahr",
    changed:
      "Preise oder Konditionen haben sich gerade geändert. Prüfe den Betrag noch einmal.",
    collateral: "Deine Sicherheit",
    collateralAdded: "Sicherheit hinzugefügt",
    collateralKept:
      "Hinterlegte Aktien lassen sich nicht verkaufen, zählen aber weiter zu deinem Portfolio.",
    collateralNote: "{amount} als Sicherheit",
    collateralRemoved: "Die Aktien sind zurück in deiner Wallet",
    collateralTab: "Sicherheit",
    collateralTag: "Sicherheit",
    connect: "Verbinde eine Wallet, um fortzufahren.",
    done: "Fertig",
    filter: "Als Sicherheit",
    freeInPool: "Frei im Pool",
    getUsdc: "{amount} USDC leihen",
    getUsdcIdle: "USDC leihen",
    howCollateral:
      "Du hinterlegst deine Aktie als Sicherheit. Sie bleibt deine und zählt weiter in deinem Portfolio.",
    howRepay:
      "Zahl zurück, wann du willst, es gibt keine Frist. Ist der Kredit beglichen, kommt deine Aktie zurück.",
    howRisk:
      "Hey hält dich in einem sicheren Rahmen: Verkauft wird erst, wenn deine Aktie rund ein Drittel verloren hat. Darunter wird ein Teil verkauft, um den Kredit zu decken.",
    howUsdc:
      "USDC ist in Sekunden in deiner Wallet. Die Zinsen betragen {percent} im Jahr und können sich ändern.",
    inWallet: "{amount} in deiner Wallet",
    keepsShares: "Bleibt deine",
    lendAmount: "{amount} USDC einzahlen",
    lendBalance: "Deine verliehenen USDC",
    lendDone: "USDC eingezahlt",
    lendNote:
      "Deine USDC werden an Leute verliehen, die Aktien als Sicherheit hinterlegen. Für die Rückzahlung müssen im Pool USDC frei sein.",
    lendOffer: "Mit deinen USDC verdienen",
    lendPowered: "Deine USDC gehen an Aave V4.",
    lendRate: "{percent} pro Jahr",
    lendTab: "Einzahlen",
    loan: "Dein USDC-Kredit",
    loanLeft: "Restschuld",
    lockedEmpty: "Zurzeit sind keine USDC zum Leihen übrig",
    lockedFull: "Das Sicherheitenlimit ist erreicht",
    lockedPaused: "Derzeit pausiert",
    manageCollateral: "Sicherheit verwalten",
    marketUnavailable: "Die Kreditkonditionen konnten nicht geladen werden.",
    needBody:
      "Sobald du sie hast, hinterlege sie hier und erhalte bis zu {percent} ihres Werts in USDC. Die Aktie bleibt deine.",
    needMore: "Du brauchst etwas mehr {symbol}",
    needOne: "Zuerst brauchst du eine dieser Aktien",
    needStock: "Zuerst brauchst du {symbol}",
    netValue: "Nach Abzug deines Kredits {value}",
    noDebt: "Nichts offen",
    noDueDate: "Keine Frist",
    notCollateral: "Nicht als Sicherheit genutzt",
    noteBody: "Bis zu {percent} des Werts in USDC, ohne Verkauf",
    noteTitle: "Gilt als Sicherheit",
    nothingToAdd: "Du hast keine weitere Aktie, die als Sicherheit gilt.",
    offer: "USDC leihen, ohne zu verkaufen",
    overLimit: "Die sichere Grenze liegt bei {value} USDC.",
    payAmount: "{amount} USDC zahlen",
    payIdle: "Zurückzahlen",
    payOff: "Kredit ganz zurückzahlen",
    penalty: "Strafe bei Verkauf",
    pickAmount: "Betrag wählen",
    pickHint:
      "Sobald du einen Betrag wählst, siehst du hier, wie weit der Kurs fallen darf.",
    powered: "Der Kredit kommt von Aave V4.",
    priceFrozen:
      "Die Börse ist geschlossen und öffnet {time}. Der Kurs kann dann springen, lass also etwas Spielraum.",
    putUp: "Sicherheit geben",
    readError:
      "Deine hinterlegten Aktien konnten nicht gelesen werden und fehlen deshalb hier.",
    receivedTitle: "USDC sind in deiner Wallet",
    removable: "Bis zu {amount} entnehmbar",
    remove: "Entfernen",
    removeAmount: "{amount} {symbol} entfernen",
    repaid: "Zahlung eingegangen",
    repaidAll: "Dein Kredit ist abbezahlt",
    repayTab: "Tilgen",
    returned: "Zurück in deiner Wallet",
    safety: "Sicherheitsabstand",
    safetyFixAdd:
      "Zahle {usdc} USDC oder füge {amount} {symbol} hinzu, um wieder sicher zu sein.",
    safetyFixPay: "Zahle {usdc} USDC, um wieder sicher zu sein.",
    salePrice: "Verkaufskurs",
    saleValue: "Verkaufswert",
    sellLocked:
      "{amount} deiner Anteile liegen als Sicherheit. Nimm sie erst heraus, um sie zu verkaufen.",
    stateRisk: "Gefährdet",
    stateSafe: "Sicher",
    stateWarn: "Achtung",
    stepApprove: "Erlauben",
    stepBorrow: "USDC leihen",
    stepCollateral: "Sicherheit hinterlegen",
    stepDone: "Fertig",
    stepFailed:
      "Dieser Schritt hat nicht geklappt. Du kannst es gefahrlos noch einmal versuchen.",
    stepLend: "USDC einzahlen",
    stepRepay: "Zurückzahlen",
    stepUnlend: "USDC abheben",
    stepWithdraw: "Aktien zurückholen",
    tabsAria: "Kreditaktion",
    takeBack: "Meine Aktien zurückholen",
    takeBackHint: "Die gesamte Sicherheit, sobald der Kredit abbezahlt ist",
    today: "Heute",
    unlendAmount: "{amount} USDC abheben",
    unlendDone: "USDC sind zurück in deiner Wallet",
    unlendTab: "Abheben",
    upTo: "Bis zu {value}",
    useOther: "Stattdessen {symbol} nutzen",
    willSell:
      "Fällt {symbol} um {percent}, wird ein Teil deiner Aktien verkauft, um den Kredit zu decken.",
    willSellAll:
      "Verliert deine Sicherheit insgesamt {percent}, wird ein Teil davon verkauft, um den Kredit zu decken.",
    yearlyInterest: "Jahreszins",
    yearlyInterestVariable: "Jahreszins (variabel)",
    yearlyYield: "Jahresertrag (variabel)",
    youDeposit: "Du zahlst ein",
    youPay: "Du zahlst",
    youWithdraw: "Du hebst ab"
  },
  tokenizedStock: {
    buy: "{symbol} kaufen",
    cardAria: "Karte für tokenisierte Aktie {symbol}",
    cardsLabel: "Aktienkarten in diesem Beitrag",
    chartLoading: "Preischart wird geladen.",
    chartSummary: "Preisdiagramm für {symbol} über {range}, {from} bis {to}",
    chartUnavailable: "Für diese Aktie gibt es noch keinen Kursverlauf.",
    complianceLink: "Mehr erfahren",
    disclaimer: "Wird Personen in den USA nicht angeboten (Regulation S).",
    lastClose: "Markt geschlossen · letzter Schluss {time}",
    priceUnavailable: "Noch kein Preis",
    priceUnavailableBody:
      "Für {name} wurde noch kein Preis veröffentlicht. Sobald es einen gibt, steht er hier.",
    range: {
      "1D": "1 Tag",
      "1M": "1 Monat",
      "1Y": "1 Jahr",
      "5D": "5 Tage",
      "5Y": "5 Jahre",
      "6M": "6 Monate",
      MAX: "Maximal",
      YTD: "Seit Jahresbeginn"
    },
    rangeAria: "Diagrammbereich",
    sell: "Verkaufen",
    staleNotice: "Dieser Preis ist möglicherweise nicht aktuell.",
    totalSupply: "Gesamtangebot {value}",
    trade: {
      addFunds: "{symbol} hinzufügen",
      approvalDoneSwapFailed:
        "Die Freigabe hat geklappt, der Handel aber nicht. Du kannst es gefahrlos erneut versuchen.",
      balanceLabel: "Guthaben {value} {symbol}",
      balanceUnavailable: "Guthaben nicht verfügbar",
      bestQuoteLabel: "Bestes Angebot",
      buyAria: "{symbol} in Hey auf Base kaufen",
      buyTab: "Kaufen",
      cashAssetAria: "Asset zum Bezahlen oder Erhalten",
      confirmInWallet:
        "Bestätige in deiner Wallet. Das kann einen Moment dauern.",
      connectWallet: "Wallet verbinden",
      fundingLink: "Auf Base einzahlen",
      insufficientGas:
        "Halte etwas ETH auf Base, um die Netzwerkgebühr zu bezahlen.",
      insufficientToken: "Nicht genug {symbol} auf Base.",
      maxButton: "Max",
      noPriceShort: "Preis ausstehend",
      priceImpactLabel: "Preisimpact",
      progressLabel: "Handelsfortschritt",
      quickAmountsAria: "Schnellbeträge",
      quoteFailed:
        "Für diesen Betrag ist kein Preis verfügbar. Versuche einen kleineren Betrag.",
      quoteNoLiquidity:
        "Diese Aktie kann auf Base noch nicht gehandelt werden.",
      receiptTitle: "Handel bestätigt",
      receiveValueUsd: "≈ {value}",
      sellAria: "{symbol} in Hey auf Base verkaufen",
      sellTab: "Verkaufen",
      shallowPoolNotice:
        "Diese Aktie wird auf Base wenig gehandelt, daher weicht dieser Handel um {percent} vom Marktpreis ab. Du bekommst den Betrag, der oben steht.",
      shareTrade: "Teilen",
      sideAria: "Handelsrichtung",
      tradingUnavailable: "Der Handel ist derzeit nicht verfügbar.",
      tradingUnavailableShort: "Nicht verfügbar",
      transfersPaused: "Der Handel mit dieser Aktie ist pausiert.",
      transfersPausedShort: "Pausiert",
      unitPriceLabel: "Preis",
      viewTransaction: "Transaktion",
      waitingForPrice:
        "Kaufen und Verkaufen werden automatisch freigeschaltet, sobald ein Preis veröffentlicht wird.",
      youPay: "Du zahlst",
      youReceive: "Du erhältst"
    },
    updatedAt: "Zuletzt aktualisiert {time}"
  },
  wallet: {
    activity: {
      empty: "Noch keine Zahlungen. Dein erster Beitrag kann das ändern.",
      loadError:
        "Zahlungen konnten nicht geladen werden. Versuche es später erneut.",
      loadMore: "Frühere Tage zeigen",
      retry: "Erneut versuchen",
      viewOnExplorer: "Im Explorer anzeigen"
    },
    addressCopied: "Lens-Kontoadresse kopiert",
    addressCopyFailed: "Adresse konnte nicht kopiert werden",
    balance: "Guthaben",
    bridge: "Bridge",
    bridgeNote: "Andere Netzwerke",
    copyAddressLabel: "Lens-Kontoadresse kopieren",
    deposit: {
      title: "Einzahlen"
    },
    depositNote: "Geld hinzufügen",
    earnings: "Deine Einnahmen",
    earningsNote:
      "Du verdienst, wenn deine Beiträge geliked, beantwortet und geteilt werden.",
    lastWeek: "Letzte 7 Tage",
    lensAccount: "Lens-Konto",
    lensOnly: "Sende nur über das Lens-Netzwerk dorthin.",
    notLoggedIn: {
      pageTitle: "Wallet"
    },
    paymentCount: "{count} Zahlungen",
    paymentCountOne: "{count} Zahlung",
    payments: "Zahlungen",
    showAllPayments: "Alle {count} zeigen",
    stocksNote: "Kaufen, verkaufen und beleihen",
    title: "Wallet",
    withdraw: {
      amountExceedsBalance: "Betrag übersteigt Guthaben",
      available: "Verfügbar: {amount} {symbol}",
      connectOwnerHint: "Verbinde die Wallet, die dieses Lens-Konto besitzt",
      insufficientFunds: "Unzureichendes Guthaben",
      kept: "Bleibt für Netzwerkgebühren",
      title: "Abheben",
      withdrawalFailed: "Abhebung fehlgeschlagen",
      withdrawalSuccessful: "Abhebung erfolgreich"
    },
    withdrawNote: "In deine Wallet"
  },
  webPush: {
    dismiss: "Schließen",
    enable: "Benachrichtigungen aktivieren",
    enabling: "Wird aktiviert…",
    notNow: "Nicht jetzt",
    promptBody:
      "Möchtest du Benachrichtigungen für Likes, Kommentare, Follows und Tips erhalten, auch wenn Hey geschlossen ist?",
    promptTitle: "Benachrichtigungen aktivieren?"
  }
};

export default de;
