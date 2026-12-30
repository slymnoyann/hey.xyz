import type en from "./en";

const fr: typeof en = {
  account: {
    accountOfAria: "Compte de {name}",
    blockedByMe: "Vous avez bloqué {username}",
    blockedMe: "{username} vous a bloqué",
    deleted: "Compte supprimé",
    deletedAccountName: "Compte supprimé",
    editAccount: "Modifier le compte",
    editAccountShort: "Modifier le compte",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Rejoins Hey pour suivre @{name}",
        message:
          "Abonne-toi pour voir ses nouvelles publications dans ton fil.",
        title: "Publications"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Rechercher les publications de ce compte",
      searchEmpty: "Aucune publication ne correspond à",
      searchPlaceholder: "Rechercher des publications"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} et {count} de plus",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Abonnements",
    followShort: "Suivre",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Communautés fondées"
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
    otherLensAccounts: "Autres comptes Lens",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Améliorer",
    sendGiftUltra: "Offrir Ultra",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "et",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Fermer",
      comments: "commentaires",
      detailsIntro:
        "Ces soldes s'accumulent sur la blockchain lorsque d'autres utilisent des actions payantes sur ce contenu, telles que",
      detailsOutro:
        ", tel que configuré par l'application. Les chiffres sont lus du protocole et sont informatifs ; ils ne représentent pas des fonds dans votre portefeuille connecté.",
      openEarningsAria: "Ouvrir l'explication des gains de paiement social",
      openPostEarningsAria:
        "Ouvrir l'explication des gains de paiement social pour cette publication",
      postSummaryOther:
        "L'auteur de cette publication a accumulé {amount} provenant des frais de paiement social pour cette publication sur Hey.",
      postSummaryOwner:
        "Vous avez gagné {amount} sur cette publication grâce aux frais de paiement social sur Hey.",
      quotes: "publications citées",
      reposts: "republications (miroirs)",
      summaryOther:
        "Ce compte a gagné un total de {amount} sur Hey grâce aux frais de paiement social liés à ses publications.",
      summaryOwner:
        "Vous avez gagné un total de {amount} sur Hey grâce aux frais de paiement social liés à vos publications.",
      title: "Gains de paiement social",
      tooltip:
        "Total {symbol} des frais de paiement social ({amount}). Cliquez pour plus de détails."
    },
    superFollowShort: "Super abonnement",
    unfollow: "Ne plus suivre",
    unfollowShort: "Ne plus suivre",
    viewCover: "Voir la photo de couverture"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "Tu pourras changer de compte plus tard depuis le menu du profil.",
    chooseAccountTitle: "Avec quel compte veux-tu te connecter ?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Rejoins Hey pour enregistrer cette publication",
      commentTitle: "Rejoins Hey pour répondre à cette publication",
      followTitle: "Rejoins Hey pour suivre @{name}",
      likeTitle: "Rejoins Hey pour aimer cette publication",
      postTitle: "Rejoins Hey pour publier",
      quoteTitle: "Rejoins Hey pour citer cette publication",
      repostTitle: "Rejoins Hey pour republier ceci",
      tipTitle: "Rejoins Hey pour envoyer un pourboire",
      willFinish: "Connecte-toi et on s'en occupe pour toi."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "Vous avez déjà un compte ? Connexion",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} peut être le vôtre",
      backToUsername: "Back to username",
      checking: "Vérification…",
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
      requirements: "Gratuit · Portefeuille requis · Environ une minute",
      stepDone: "Terminé",
      stepUsername: "Nom d'utilisateur",
      stepWallet: "Portefeuille",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Essayez plutôt l'un de ceux-ci :",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} caractères, minuscules, chiffres et tirets bas",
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
      cancelRequest: "Annuler",
      confirmBody:
        "Après l’approbation, revenez sur Hey. Le reste se fait automatiquement.",
      confirmTitle: "Confirmez dans {name}",
      metaMaskBrowser: "Ouvrir dans le navigateur MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Ouvrir {name}",
      sendingTitle: "Envoi de la demande à votre portefeuille…",
      walletApp: "portefeuille",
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
      breadcrumb: "Fil d'Ariane",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Ouvre l'éditeur de publication",
      dismiss: "Fermer",
      imageCredit: "Crédit de l'image",
      imagePosition: "{current} sur {total}",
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
      superFollow: "Super abonnement",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable:
      "Le presse-papiers n'est pas disponible dans ce navigateur",
    conjunction: {
      and: "and"
    },
    copyFailed: "Échec de la copie",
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
        "Un problème est survenu sur cette page. Actualise pour continuer.",
      chainSerializerUnavailable:
        "Sérialiseur de transaction de chaîne indisponible",
      checkConnection: "Vérifie ta connexion et réessaie.",
      gmNotSupportedOnNetwork: "GM n'est pas pris en charge sur ce réseau.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Saisis une adresse de portefeuille valide.",
      invalidSessionSigner: "Adresse de signataire de session invalide",
      signlessSessionMissing:
        "La clé de publication silencieuse est manquante. Terminez la configuration pour continuer.",
      signlessSessionNotRegistered:
        "La clé de publication silencieuse n’est pas enregistrée comme gestionnaire de compte.",
      signlessSessionUnhealthy:
        "La publication silencieuse n’est pas entièrement configurée. Terminez la configuration pour continuer.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "Le service est temporairement indisponible. Veuillez réessayer dans un instant.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Chaîne non prise en charge",
      uploadToIpfsFailed: "Échec du téléversement vers IPFS",
      walletAccountRequired: "Compte wallet requis",
      walletNotConnected: "Wallet non connecté"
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
        "Hey est une application de réseau social décentralisée où les utilisateurs publient, interagissent et gagnent grâce aux paiements sociaux sur un graphe social onchain sans permission.",
      defaultTitle: "Hey - Réseau social décentralisé"
    },
    network: {
      backOnline: "De nouveau en ligne. Actualisation…",
      offline:
        "Tu es hors ligne. Les fils se mettront à jour au retour de la connexion."
    },
    reels: {
      backToStart: "Retour au début",
      commentsTitle: "Commentaires",
      hideControls: "Masquer les commandes",
      loadingMore: "Chargement…",
      loadMoreComments: "Charger plus de commentaires",
      open: "Ouvrir les reels",
      playbackSpeed: "Vitesse de lecture",
      resetZoom: "Réinitialiser",
      showControls: "Afficher les commandes",
      swipeUpHint: "Balayez vers le haut pour le suivant",
      title: "Reels",
      unmute: "Activer le son",
      videoLoadFailed: "Impossible de charger la vidéo",
      writeReply: "Écrire une réponse…"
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
        "Gardez cet onglet ouvert. Attendez un instant, puis appuyez sur Réessayer.",
      noActiveConnection: "Aucune connexion de portefeuille active trouvée.",
      socialPaymentDisconnected:
        "L'étape des frais n'a pas pu être terminée. Réessayez."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Découvrez des membres à suivre.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "Code d’intégration copié !",
    codeHeading: "Code d’intégration",
    copyCode: "Copier le code",
    intro:
      "Intégrez des publications Hey publiques sur votre site avec un widget léger. Collez un lien de publication ci-dessous pour l’aperçu, ou copiez le code depuis le menu Partager d’une publication.",
    linkDefaultHint:
      "Pas encore de lien, la publication d’exemple par défaut est affichée.",
    linkHeading: "Lien de la publication",
    linkInvalid: "Collez un lien de publication hey.xyz valide.",
    linkLabel: "URL de publication Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Seules les publications publiques et non restreintes peuvent être intégrées. Les publications supprimées ou réservées aux abonnés affichent un état indisponible.",
    pageTitle: "Intégrer des publications",
    previewHeading: "Aperçu",
    title: "Intégrer des publications"
  },
  experience: {
    authors: "Auteurs sur 7 jours",
    checkStatus: "Vérifier le statut",
    dailyIncluded:
      "Les HP quotidiens réclamés comptent. Le septième tampon ajoute 7 HP une fois, même pour Ultra.",
    discuss: "Explorer",
    eligible:
      "Les {rank} meilleurs membres actifs ({tiers}) selon les HP reçoivent des GHO.",
    finished: "Terminé",
    hpSplit:
      "Tâches +{earned} HP · Reçus {taskHp} HP · Disponibles {claimable} HP",
    interests: "Choisissez jusqu’à 3 centres d’intérêt",
    invalidSlippage: "Entre 0 et 100 % exclus (2 décimales maximum)",
    joinHint: "Connectez-vous, lisez les règles et confirmez votre adhésion.",
    latest: "Dernière activité",
    skip: "Passer",
    today: "Aujourd’hui +{total} HP",
    tomorrowCap: "Demain jusqu’à {max} HP de tâches",
    unconfirmed:
      "Confirmation en attente. Vérifiez le statut avant de renvoyer."
  },
  footer: {
    developer: "Développeur",
    embed: "Intégrer",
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
      changePhoto: "Changer la photo de la communauté",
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
      dismiss: "Fermer",
      title: "Rejoins Hey"
    },
    composer: {
      cta: "Rejoins Hey",
      description: "Partage ce que tu penses, aime et réponds.",
      title: "Quoi de neuf ?"
    },
    connectPrompt:
      "Découvre qui suivre. Appuie sur Suivre pour rejoindre Hey et commencer ton fil.",
    followProfile: "Rejoins Hey pour suivre @{name}",
    join: {
      description: "Aime, réponds et gagne des GHO grâce à tes publications.",
      login: "Se connecter",
      signup: "Créer un compte",
      title: "Rejoins Hey"
    },
    loggedOut: "Tu es déconnecté.",
    replyPrompt: "Connecte-toi pour répondre",
    walls: {
      analytics: {
        points:
          "Vois combien de fois tes publications sont vues · Trouve ton meilleur jour et ta meilleure heure · Suis ton engagement",
        title: "Rejoins Hey pour voir tes statistiques"
      },
      bookmarks: {
        points:
          "Enregistre des publications pour plus tard · Garde-les privées · Lis-les sur tous tes appareils",
        title: "Rejoins Hey pour voir tes favoris"
      },
      groups: {
        points:
          "Gardez vos communautés ensemble · Publiez pour les membres · Gérez votre groupe",
        title: "Rejoignez Hey pour voir vos communautés"
      },
      notifications: {
        points:
          "Vois qui a aimé et répondu · Suis tes nouveaux abonnés en retour · Ne rate aucun pourboire",
        title: "Rejoins Hey pour voir tes notifications"
      },
      settings: {
        points:
          "Contrôle qui peut répondre · Masque des mots et des comptes · Gère ton portefeuille",
        title: "Rejoins Hey pour ouvrir tes réglages"
      },
      wallet: {
        points: "Consulte ton solde GHO · Suis tes gains · Dépose et retire",
        title: "Rejoins Hey pour ouvrir ton portefeuille"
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
        none: "Aucun avertissement",
        noneDescription: "Afficher cette publication normalement dans les fils",
        nsfw: "NSFW",
        nsfwDescription: "Contenu adulte ou inapproprié au travail",
        sensitive: "Sensible",
        sensitiveDescription: "Contenu choquant ou sensible",
        spoiler: "Spoiler",
        spoilerDescription: "Révèle des détails de l'intrigue ou des surprises",
        title: "Avertissement de contenu",
        toolbar: "Avertissement de contenu"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Brouillon enregistré",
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
        toggle: "Mise en forme"
      },
      gif: "GIF",
      gifEmpty: "Aucun GIF trouvé",
      gifError: "Impossible de charger les GIF",
      gifPopular: "Populaire",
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
        thread: "Fil",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Confirmation…",
        countdownHoursMinutes: "{hours} h {minutes} min",
        countdownMinutes: "{minutes} min",
        deploy: "Déployer",
        deployConfirmed: "Transaction deploy confirmée.",
        deployOnly: "Déployer uniquement",
        deployOnNetwork: "Déployer sur {network}",
        deployOnNetworkAria: "Déployer sur {network}",
        empty: "No networks found",
        gmConfirmed: "Transaction GM confirmée.",
        gmInCountdown: "GM dans {countdown}",
        gmOnNetwork: "GM sur {network}",
        menuLabel: "Carte GM",
        networkLogoAlt: "Logo {network}",
        nextGmIn: "Prochain GM dans {countdown}",
        notSupportedOnNetwork: "GM n'est pas pris en charge sur ce réseau.",
        poweredBy: "Propulsé par OnchainGM",
        ready: "Prêt",
        sayGm: "GM",
        sayGmOnNetworkAria: "Dire GM sur {network}",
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
        toolbar: "Options de la publication"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Citer à la place",
      quoteInsteadHint: "Un commentaire ne peut pas citer une publication",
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
      saveDraft: "Enregistrer",
      saveDraftFailed:
        "Impossible d’enregistrer le brouillon. Copiez votre texte avant de fermer.",
      saveDraftMediaMessage:
        "Vous retrouverez votre texte ici. Les photos, vidéos et autres ajouts ne sont pas enregistrés.",
      saveDraftMessage:
        "Vous retrouverez votre texte ici. Les ajouts comme les sondages ne sont pas enregistrés.",
      saveDraftTitle: "Enregistrer le brouillon ?",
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
        empty: "Aucune action correspondante",
        error: "Impossible de charger les actions",
        hint: "Choisissez une action pour ajouter sa carte à votre publication",
        search: "Rechercher des actions…",
        title: "Ajouter une action",
        toolbar: "Ajouter une action"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Barre d’outils de publication",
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
      allPostsShort: "Toutes les publications",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Afficher les autres comptes ayant partagé la même mise à jour",
      duplicateContentShared: "ont partagé la même mise à jour",
      duplicateContentShowLess: "Afficher moins",
      duplicateContentShowMore: "+{count} de plus",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Aucune publication pour le moment.",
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
      highlightsShort: "Découvrir",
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
      pinnedAllPosts: "Toutes les publications",
      pinnedAllPostsAria:
        "Afficher toutes les publications Hey dans la barre du fil d’accueil",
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
        title: "Rejoins une communauté qui t’intéresse et crée ton propre fil",
        titleJoined: "Communautés que tu as rejointes"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Ajouter une photo",
      allDone: "Tout est prêt",
      allDoneBody: "Ton fil d'accueil est prêt. Profite de Hey !",
      continue: "Continuer",
      dismiss: "Masquer les premiers pas",
      done: "Fait",
      firstPost: "Partage ta première publication",
      follow: "Suis 3 personnes",
      goToFeed: "Aller à mon fil",
      joinGroup: "Rejoins une communauté",
      profile: "Ajoute une photo de profil et une bio",
      subtitle: "Quelques étapes pour personnaliser ton fil.",
      title: "Premiers pas sur Hey"
    },
    guestFeed: {
      message: "Aime, réponds et commence à gagner.",
      title: "Rejoins Hey"
    },
    hero: {
      subtitle:
        "Hey est une plateforme de médias sociaux décentralisée et sans permission.",
      subtitleSecond: "Commencez à gagner avec votre contenu immédiatement.",
      title: "Bienvenue sur Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Chargement des nouvelles publications…",
    newPostsCapped: "50+ new posts",
    newPostsMax: "Plus de 99 nouvelles publications",
    newPostsPlural: "{count} nouvelles publications",
    newPostsShowAria: "Afficher {label}",
    newPostsSingular: "1 nouvelle publication",
    noPostsFound: "Aucune publication trouvée !",
    noPostsYet: "Pas encore de publications.",
    pullToRefresh: {
      pull: "Tirez pour actualiser",
      refreshing: "Actualisation…"
    },
    socialPaymentFeeCheckUnavailable:
      "La vérification des frais de paiement social est momentanément indisponible. Réessayez dans un instant.",
    socialPaymentFeeFilterUnavailable:
      "Impossible de vérifier les frais de paiement social sur la chaîne. Les publications et commentaires restent masqués tant que la connexion n'est pas rétablie.",
    suggested: {
      empty: "Rien à proposer pour l'instant"
    }
  },
  installApp: {
    action: "Installer l’app",
    gotIt: "Compris",
    stepAdd: "Choisis « Sur l’écran d’accueil », puis ouvre Hey de là",
    stepMenu: "Ouvre le menu de ton navigateur",
    stepShare: "Touche l’icône Partager de ton navigateur",
    stepsSubtitle: "En deux gestes, Hey rejoint tes autres apps.",
    stepsTitle: "Sur l’écran d’accueil",
    subtitle: "Plus rapide et plus fluide, depuis ton écran d’accueil.",
    title: "Installe Hey sur ton téléphone"
  },
  language: {
    chinese: "Chinois",
    description: "Choisissez la langue utilisée dans Hey.",
    english: "Anglais",
    french: "Français",
    german: "Allemand",
    indonesian: "Indonésien",
    japanese: "Japonais",
    malay: "Malais",
    russian: "Russe",
    spanish: "Espagnol",
    tamil: "Tamoul",
    title: "Langue",
    translation: {
      autoTranslate: "Traduire les posts automatiquement",
      autoTranslateHint:
        "Traduit automatiquement les publications dans d’autres langues dans votre fil.",
      neverTranslateFrom: "Ne jamais traduire depuis",
      neverTranslateFromHint:
        "Conserve toujours les publications de la langue choisie sans traduction.",
      off: "Désactivé",
      skipKnownLanguages: "Ignorer les langues de mon navigateur",
      skipKnownLanguagesHint:
        "Ignore la traduction automatique pour les langues de votre navigateur.",
      title: "Traduction des posts"
    },
    turkish: "Turc",
    ukrainian: "Ukrainien",
    vietnamese: "Vietnamien"
  },
  lifi: {
    allChains: "Tous les réseaux",
    approving:
      "Autorisez cette route à utiliser vos {symbol}. Rien ne part encore.",
    arrivedNotice: "Votre transfert est arrivé",
    back: "Retour",
    balance: "Solde {amount}",
    balanceFailed: "Solde indisponible",
    basePageDescription:
      "Base : le pont et l’échange convertit l’ETH en USDC sur Base, avec un devis Hey en direct avant confirmation.",
    bestOf: "la meilleure sur {count}",
    carriers: "Qui est interrogé ?",
    carriersHint:
      "Ceux que vous désactivez ne donnent pas de prix. Plus ils sont nombreux, meilleur est le prix.",
    checkAmount: "Vérifiez le montant",
    checkRecipient: "Vérifiez le destinataire",
    checkWallet: "Le départ se fait dès votre confirmation.",
    completedNote: "Votre argent est arrivé.",
    connectWallet: "Connecter le portefeuille",
    cost: "Coût",
    costCarrier: "Frais de transport",
    costMixed: "Transport et prix",
    costNetwork: "Frais de réseau",
    costPrice: "Écart de prix",
    custom: "Autre",
    declined: "Non confirmé dans le portefeuille. Rien n'a été envoyé.",
    duration: "Arrive en",
    dustHidden: "{count} petits soldes masqués",
    elsewhere: "Sur d’autres réseaux",
    emptySearch: "Aucun jeton ne correspond à cette recherche.",
    enterAmount: "Saisir un montant",
    exchangeFrom: "Qu'envoyez-vous ?",
    exchangeTab: "Pont et échange",
    exchangeTo: "Que voulez-vous recevoir ?",
    factFeeBody:
      "Vous ne payez que les réseaux et le service qui transporte l'argent. Le montant s'affiche avant l'envoi.",
    factFeeTitle: "Hey ne prend aucune commission",
    factFriendBody:
      "Sur Lens, son nom Hey suffit. Sur les autres réseaux, collez l’adresse de son portefeuille.",
    factFriendTitle: "Pour vos amis aussi",
    factPriceBody:
      "LI.FI, Relay, Across et Gas.zip sont interrogés en même temps. Celui qui vous laisse le plus passe en premier.",
    factPriceTitle: "Le meilleur prix, sans chercher",
    factWalletBody:
      "Hey n'a pas accès à votre portefeuille. Rien ne part avant votre confirmation.",
    factWalletTitle: "Vous seul déplacez votre argent",
    failedNote:
      "La transaction n'a pas abouti. Vérifiez votre solde avant de réessayer.",
    feeFree: "Aucune",
    from: "Vous envoyez",
    gasEach: "Par réseau",
    gasEmpty: "vide",
    gasForEach: "{amount} chacun",
    gasIntro:
      "Envoyez à plusieurs réseaux à la fois de quoi payer leurs frais.",
    gasOut: "pas maintenant",
    gasReserveRequired:
      "Gardez un peu de {symbol} pour les frais de réseau. Vous pouvez envoyer jusqu'à {amount}.",
    gasTab: "Gas",
    gasWhere: "Quels réseaux ?",
    heyFee: "Commission de Hey",
    hideBalances: "Masquer les soldes",
    hideDust: "Masquer les petits soldes",
    highImpact: "Je perds {amount} ({percent}) en chemin. J'accepte.",
    history: "Vos transferts",
    historyClear: "Effacer l'historique",
    historyEmpty: "Aucun transfert pour l'instant",
    historyEmptyHint:
      "Le premier apparaîtra ici. Vous pourrez le suivre même après avoir fermé la page.",
    historyNote: "Conservé uniquement sur cet appareil.",
    howItWorks: "Comment ça marche",
    indexPageDescription:
      "Le pont et l’échange sur Hey envoie l’ETH de Base vers le jeton de gas d’un réseau, dont le GHO sur Lens, après une route en direct.",
    indexPageTitle: "Pont et échange de jetons sur Hey",
    insufficientCta: "Pas assez de {symbol}",
    inYourWallet: "Dans votre portefeuille",
    lensBridgeLink: "Ouvrir le pont Lens",
    max: "Max",
    minimum: "Au moins",
    modeLabel: "Mode pont",
    mostTraded: "Les plus échangés",
    networkCount: "{count} réseaux",
    networkHeading: "Pont vers {name}",
    networkNotFound: "Aucun réseau de ce nom.",
    networkNotFoundDescription:
      "Ce réseau de pont n’est pas disponible sur Hey. Ouvrez l’index et choisissez un réseau EVM pris en charge.",
    networkNotFoundTitle: "Réseau de pont introuvable | Hey",
    networkPageDescription:
      "{name} : le pont et l’échange envoie l’ETH de Base vers {symbol}, le jeton de gas de {name}, via une route Hey en direct.",
    networkPageTitle: "{name} : pont et échange sur Hey",
    networks: "Réseaux",
    networksFailed:
      "Les réseaux n'ont pas été chargés. Vérifiez votre connexion et réessayez.",
    newTransfer: "Nouveau transfert",
    noGas:
      "Vous n'avez pas de {symbol} sur {network} pour les frais de réseau. Si votre portefeuille ne les prend pas en charge, cela n'aboutira pas.",
    noRouteHint:
      "Aucune route pour le moment. Essayez un autre montant ou un autre token.",
    noRouteMuted:
      "Aucun de ceux qui sont activés ne le propose. Activez les autres dans les réglages.",
    nothingSent:
      "Rien ne semble avoir quitté votre portefeuille. Vérifiez-le avant de réessayer.",
    notListed: "Il n’est pas là ? Saisissez son nom ou son adresse.",
    otherRecipient:
      "L'envoi part vers un autre portefeuille : {address}. Vérifiez-le, c'est irréversible.",
    ownerRequired:
      "Connectez le portefeuille propriétaire de ce compte Lens pour utiliser le pont.",
    ownerRequiredTitle: "Passez au portefeuille du propriétaire",
    pageTitle: "Pont",
    paste: "Coller",
    personReceived: "{name} a reçu l'argent.",
    personReceives: "Ceci va à {address}. Une fois envoyé, c'est irréversible.",
    pin: "Épingler le réseau",
    priceMoved: "Le prix a bougé. C'était {amount} avant.",
    pricesFailed:
      "Les prix ne sont pas arrivés. Vérifiez votre connexion et réessayez.",
    quoteAria: "Prix en direct, renouvelé tout seul",
    quoting: "Recherche du meilleur prix…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Vous recevez",
    recentlyUsed: "Utilisés récemment",
    recipient: "Destinataire",
    recipientAddress: "Adresse de portefeuille",
    recipientAddressPlaceholder: "Adresse de portefeuille en 0x",
    recipientFollowed: "Vos abonnements",
    recipientForget: "Retirer {name} de la liste",
    recipientHint:
      "Pour un ami, cherchez son nom sur Hey ou collez une adresse de portefeuille.",
    recipientHintAddress:
      "Pour envoyer à un ami, collez l’adresse de son portefeuille. Les noms Hey ne fonctionnent que sur Lens.",
    recipientInvalid: "Saisissez une adresse valide.",
    recipientIsBurn:
      "Cette adresse n'appartient à personne. L'argent envoyé là est perdu.",
    recipientIsContract:
      "{address} est un contrat sur {network}. N'envoyez que si vous êtes sûr de pouvoir en retirer l'argent.",
    recipientIsToken: "C'est l'adresse d'un token, pas un portefeuille.",
    recipientLensOnly:
      "{address} ne peut recevoir que sur Lens. Pour {network}, saisissez une adresse de portefeuille.",
    recipientOnConnect: "Connue dès que vous connectez un portefeuille",
    recipientOwnAccount: "Votre compte Hey · {name}",
    recipientOwnAccountHint: "Pour dépenser sur Hey",
    recipientPlaceholder: "Nom Hey ou adresse 0x",
    recipientRecent: "Envois récents",
    recipientTitle: "Qui le reçoit ?",
    recipientUnused:
      "{address} n'a jamais servi sur {network}. Vérifiez que c'est la bonne, c'est irréversible.",
    recipientUse: "Envoyer à cette adresse sur {network}",
    refreshPrice: "Actualiser le prix",
    refunded: "Votre argent est revenu",
    refundNote:
      "La livraison a échoué, l'argent est retourné au portefeuille d'origine.",
    repeat: "Refaire",
    requestCopied: "Lien copié. Qui l'ouvre vous envoie l'argent.",
    requestLink: "Lien pour me payer",
    resetSettings: "Réinitialiser",
    review: "Vérifier",
    reviewOnce: "Votre portefeuille vous demandera de confirmer.",
    reviewTwice:
      "Deux demandes possibles : d'abord autoriser {symbol}, puis confirmer.",
    route: "Route",
    routeBest: "Équilibré",
    routeBestHint:
      "D'abord celle qui vous laisse le plus, sans longue attente pour quelques centimes.",
    routeCheap: "Meilleur prix",
    routeCheapHint: "La route qui vous laisse le plus passe en premier.",
    routeFast: "Le plus rapide",
    routeFastHint:
      "La route la plus rapide passe en premier. Elle peut coûter un peu plus.",
    routeLimit: "Cette route transporte au plus environ {amount} à la fois.",
    routeTitle: "Qu'est-ce qui compte le plus ?",
    search: "Rechercher",
    searchEverywhere: "Chercher sur tous les réseaux",
    searchNetworkPlaceholder: "Rechercher des réseaux",
    searchTokenPlaceholder: "Rechercher par nom ou adresse",
    selectChain: "Choisir le réseau",
    sendToSelf: "Votre portefeuille",
    settings: "Réglages",
    shareTitle: "Partager votre transfert",
    showAllNetworks: "Les {count} réseaux",
    showFewerNetworks: "Voir moins",
    slippage: "Variation de prix acceptée",
    slippageAuto: "Auto",
    slippageHigh: "C'est beaucoup. Vous pourriez recevoir nettement moins.",
    slippageHint:
      "Si le prix évolue de plus de {percent} contre vous, l'opération est annulée.",
    slippageLow: "C'est très serré. L'opération peut échouer.",
    staleNote:
      "Pas de nouvelles depuis plus d'un jour. Le lien de la transaction indique où elle en est.",
    stalledHint:
      "Votre portefeuille attend toujours. Ouvrez-le et cherchez la demande.",
    startBridge: "Envoyer {amount} {symbol}",
    startSwap: "Échanger",
    stateFailed: "Échoué",
    stateRefunded: "Remboursé",
    stateStale: "Sans nouvelles",
    statusCompleted: "Arrivé",
    statusFailed: "Le transfert a échoué",
    statusPending: "En route",
    statusPendingHint: "Vous pouvez quitter la page. Le transfert continue.",
    stepSign: "Confirmez dans votre portefeuille",
    supportedNetworks: "Vers où ?",
    swapCompleted: "Échange terminé",
    swapDirection: "Inverser le sens",
    switchAccount: "Changer de compte",
    switching: "Passez d'abord votre portefeuille sur {network}.",
    tagCheapest: "Moins chère",
    tokenBack: "En choisir un autre",
    tokenDoubt: "Non vérifié",
    tokenFlagged:
      "Un contrôle de sécurité juge {symbol} risqué. Vous pourriez ne pas pouvoir le revendre et perdre votre argent.",
    tokenFlaggedTitle: "Token risqué",
    tokenUnverified:
      "N'importe qui peut utiliser le nom {symbol}, et personne n'a vérifié ce token. Assurez-vous que l'adresse est celle que vous cherchez.",
    tokenUnverifiedTitle: "Token non vérifié",
    tokenUse: "L'utiliser quand même",
    topUp: "Ajouter {amount} de {symbol}",
    topUpHint: "Pas de {symbol} là-bas pour les frais.",
    topUpMissing: "Impossible sur cette route.",
    topUpRow: "Arrive avec",
    transaction: "Transaction",
    tryAgain: "Réessayer",
    unknownToken: "Cette adresse n’est pas dans la liste des jetons.",
    unpin: "Retirer l’épingle",
    useAmount: "Continuer avec {amount}",
    viewTransfer: "Voir",
    walletMissing:
      "Cette adresse est un portefeuille intelligent qui n'existe pas sur {network}. L'argent envoyé là pourrait être inaccessible.",
    walletMissingConsent: "Je sais. Envoyer quand même.",
    writeCoins: "Écrire le montant en tokens",
    writeDollars: "Écrire le montant en dollars",
    yourPick: "votre choix"
  },
  messages: {
    accept: "Accepter",
    attach: "Joindre une photo ou un fichier",
    attachmentAfterAccept: "Accepte pour voir",
    attachmentEmpty: "Ce fichier est vide. Choisis-en un autre.",
    attachmentOpen: "Ouvrir la pièce jointe",
    attachmentPreparing: "Préparation…",
    attachmentTapToReceive: "Touche pour télécharger",
    attachmentTooLarge: "Les fichiers peuvent faire jusqu'à 25 Mo.",
    block: "Bloquer",
    blockedByMe:
      "Tu as bloqué {name}. Débloque ce compte depuis son profil pour voir et envoyer des messages.",
    blockedMe: "Tu ne peux pas envoyer de message à {name}.",
    cannotSend:
      "Tu ne peux pas envoyer de messages dans cette conversation pour le moment.",
    conversations: "Conversations",
    delivered: "Distribué",
    deliveryConnecting: "Connexion à la boîte de réception de {name}…",
    deliveryWaiting: "Sera distribué quand {name} ouvrira Hey.",
    discard: "Retirer",
    emptyBody:
      "Lance une conversation avec n'importe qui sur Lens. Tes messages suivent ton compte.",
    emptyTitle: "Aucun message pour l'instant",
    failed: "Non distribué",
    firstMessageHint:
      "C'est le début de votre conversation. Ton premier message arrive chez {name} comme demande de message.",
    guestPoints:
      "Écrivez à n'importe qui sur Lens · Acceptez les demandes · Votre boîte suit votre compte",
    guestTitle: "Rejoignez Hey pour voir vos messages",
    ignore: "Ignorer",
    loadEarlier: "Charger les messages précédents",
    loadFailed: "Impossible de charger les messages",
    loading: "Chargement des messages",
    message: "Message",
    newChat: "Nouveau message",
    newChatPlaceholder: "Rechercher des personnes sur Lens",
    newMessagesBelow: "Nouveaux messages",
    noConversations: "Aucune conversation pour l'instant.",
    noPreview: "Aucun message pour l'instant",
    noRequests: "Aucune demande de message.",
    notSentRetry: "Non envoyé · Touche pour réessayer",
    placeholderTo: "Écrire à {name}",
    queued: "En attente",
    removeAttachment: "Retirer la pièce jointe",
    request: "Demande",
    requestBody: "{name} souhaite vous écrire. Acceptez pour répondre.",
    requests: "Demandes",
    requestsHint:
      "Les personnes qui t'écrivent pour la première fois apparaissent ici. Accepte pour répondre, ou ignore pour retirer la demande.",
    requestTitle: "Demande de message",
    send: "Envoyer",
    sending: "Envoi",
    sent: "Envoyé",
    signInAgain: "Reconnectez-vous pour ouvrir vos messages.",
    title: "Messages",
    tooLong: "Les messages peuvent compter jusqu'à 4 000 caractères.",
    unread: "Non lu",
    unreadCount: "{count} non lus",
    viewProfile: "Voir le profil"
  },
  navbar: {
    accountMenu: "Menu du compte",
    bookmarks: "Signets",
    bridge: "Pont",
    closeMenu: "Fermer le menu",
    connect: "Connect",
    createPost: "Nouvelle publication",
    darkMode: "Mode sombre",
    groups: "Communautés",
    home: "Accueil",
    leaderboard: "Classement",
    lightMode: "Mode clair",
    login: "Connexion",
    logout: "Déconnexion",
    menu: "Menu",
    notifications: "Notifications",
    premium: "Premium",
    profile: "Profil",
    search: "Recherche",
    settings: "Paramètres",
    stock: "Actions",
    support: "Aide",
    switchAccount: "Changer de compte",
    switchAccountConnectWallet:
      "Connectez un portefeuille pour changer de compte",
    switchAccountFailedToLoad: "Impossible de charger les comptes",
    switchAccountLoading: "Chargement des comptes…",
    switchAccountNoWalletTitle: "Aucun portefeuille connecté",
    wallet: "Portefeuille",
    yourAccount: "Votre compte",
    yourProfile: "Votre profil"
  },
  notifications: {
    andName: "et {name}",
    andOthers: "et {count} autres",
    approvedJoinRequest: "a accepté votre demande d'adhésion",
    collectedYour: "a collecté votre publication",
    collectedYourMany: "ont collecté votre publication",
    commentedOnComment: "a commenté votre commentaire",
    commentedOnPost: "a commenté votre publication",
    emptyActions: "Aucune activité sur vos publications pour l'instant",
    emptyComments: "Aucun commentaire pour l'instant",
    emptyDislikes: "Aucun dislike pour l'instant",
    emptyInbox: "Boîte de réception vide !",
    emptyInboxHint:
      "Les j’aime, réponses, nouveaux abonnés et pourboires s’afficheront ici.",
    emptyLikes: "Aucun j'aime pour l'instant",
    emptyMentions: "Aucune mention pour l'instant",
    emptyTips: "Aucun pourboire pour l'instant",
    failedToLoad: "Impossible de charger les notifications",
    feed: {
      actions: "Activité",
      all: "Tout",
      allShort: "Tout",
      comments: "Commentaires",
      commentsShort: "Commentaires",
      dislikes: "Dislikes",
      dislikesShort: "Je n'aime pas",
      likes: "J'aime",
      likesShort: "J'aime",
      mentions: "Mentions",
      mentionsShort: "Mentions dans les publications",
      tips: "Pourboires",
      tipsShort: "Pourboires"
    },
    followed: "vous suit",
    followedMany: "vous suivent",
    followersModal: {
      empty: "Aucun abonné à afficher",
      title: "Nouveaux abonnés"
    },
    likedComment: "a aimé votre commentaire",
    likedCommentMany: "ont aimé votre commentaire",
    likedYour: "a aimé votre publication",
    likedYourMany: "ont aimé votre publication",
    markAllRead: "Tout marquer comme lu",
    markRead: "Lu",
    mentionedInComment: "vous a mentionné dans un commentaire",
    mentionedInPost: "vous a mentionné dans une publication",
    openNotification: "Ouvrir la notification",
    postDeleted: "Cette publication a été supprimée.",
    quotedPost: "a cité votre publication",
    rejectedJoinRequest: "a refusé votre demande d'adhésion",
    repostedYour: "a republié votre publication",
    repostedYourMany: "ont republié votre publication",
    selectToPreview: "Sélectionnez une notification pour l'aperçu",
    tippedYou: "vous a donné un pourboire",
    tippedYour: "a laissé un pourboire sur votre publication",
    tippedYourWithAmount:
      "a laissé un pourboire de {amount} {symbol} sur votre publication",
    tippedYouWithAmount: "vous a envoyé un pourboire de {amount} {symbol}",
    today: "Aujourd'hui",
    tokenReceived: "Vous avez reçu {amount} {symbol}",
    votedInYourPoll: "a voté à votre sondage",
    votedInYourPollMany: "ont voté à votre sondage",
    yesterday: "Hier",
    you: "vous"
  },
  post: {
    actions: {
      comment: "Commentaire",
      commentsCount: "{count} commentaires",
      dislike: "Je n'aime pas",
      like: "J'aime",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Republication",
      repostOrQuote: "Republier ou citer",
      repostsAndQuotesCount: "{count} republications et citations",
      undislike: "Retirer je n'aime pas",
      unlike: "Retirer le j'aime",
      views: "Vues Hey"
    },
    collect: {
      available: "{count} disponible(s)",
      collected: "Collecté",
      collectNow: "Collecter maintenant",
      collectors: "{count} collectionneur·rice·s",
      collectorsTitle: "Collectionneurs",
      count: "{count} collecte(s)",
      ended: "Cette collecte est terminée",
      feeRecipients: "Bénéficiaires des frais",
      loginToCollect: "Connectez-vous pour collecter",
      percentCollected: "{percent} % collecté",
      platformFeeAmount: "~{fee} {currency} (2,5 %)",
      revenue: "Recettes :",
      saleEndedOn: "Fin de vente :",
      saleEnds: "Fin prévue :",
      soldOut: "Épuisé",
      success: "Collecte réussie",
      title: "Collecte",
      token: "Jeton :",
      unavailable: "Action de collecte indisponible"
    },
    contentWarning: {
      hidden: "Cette publication est marquée comme {label}",
      hide: "Masquer",
      nsfw: "NSFW",
      sensitive: "Sensible",
      show: "Afficher",
      spoiler: "Spoiler"
    },
    edited: " · Modifiée",
    editedLabel: "Modifiée",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Ouvrir sur Hey",
      unavailable: "Cette publication ne peut pas être intégrée."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "publié dans {name}",
      reposted: "a republié"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "L'enregistrement de l'action sur la publication a échoué et la suppression automatique n'a pas pu avoir lieu.",
      configureFailed:
        "Échec de la configuration de l'action sur la publication",
      configureModuleFailed:
        "Impossible d'enregistrer le module de frais réseau sur la publication. Elle a été retirée : réessayez.",
      executeDeleteFailed:
        "Le paiement des frais a échoué et la suppression automatique n'a pas pu avoir lieu. Supprimez la publication depuis votre profil ou réessayez quand votre compte sera crédité en GHO.",
      feeNotPaid:
        "Publication non publiée : les frais réseau GHO n'ont pas été acquittés. Créditez votre compte Lens en GHO et réessayez.",
      feeStillPending:
        "Les frais réseau sont toujours en attente. Votre publication est enregistrée ; créditez en GHO et réessayez.",
      feeUnpayable:
        "Ces frais de réseau ne peuvent plus être payés : la publication racine du fil a été supprimée on-chain. Rien n'est dû.",
      gasBalanceRequired:
        "Cette action nécessite du GHO pour le gas réseau dans votre portefeuille connecté. Le parrainage est indisponible et votre compte Lens ne peut pas payer le gas directement.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Frais réseau en cours de paiement depuis votre compte Lens. Gardez cet onglet ouvert.",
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
        "Les frais réseau de cette publication ont déjà été payés.",
      resumeFailed:
        "Impossible de terminer les frais réseau en attente. Réessayez.",
      resumeInProgress: "Reprise des frais réseau en attente…",
      resumeSuccess: "Frais réseau en attente terminés.",
      retryFeeStep: "Réessayer l'étape des frais",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "La publication a été supprimée car les frais réseau n'ont pas été finalisés à temps.",
      socialPaymentFailed: "Échec du paiement social",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Voir les frais en attente"
    },
    hiddenByAuthor: "{type} masqué(e) par l'auteur·rice",
    hiddenComments: {
      hide: "Masquer les commentaires masqués",
      show: "Afficher les commentaires masqués",
      toggleAria: "Afficher ou masquer les commentaires masqués"
    },
    linkPreview: {
      sharedLink: "Lien partagé"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Ajouter aux signets",
      bookmarkSuccess: "Publication ajoutée aux signets.",
      copyCommentText: "Copier le commentaire",
      copyEmbedCode: "Copier le code d’intégration",
      copyLink: "Copier le lien",
      copyLinkAria: "Copier le lien de la publication",
      copyPostText: "Copier le texte",
      delete: "Supprimer",
      edit: "Modifier",
      embedCodeCopied: "Code d’intégration copié dans le presse-papiers !",
      hideComment: "Masquer le commentaire",
      hideCommentSuccess: "Commentaire masqué",
      linkCopied: "Lien copié dans le presse-papiers !",
      more: "Plus",
      notInterested: "Pas intéressé",
      notInterestedSuccess: "Marqué comme pas intéressé",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Retirer des signets",
      report: "Signaler la publication",
      share: "Partager",
      shareAria: "Partager la publication",
      shareViaEmail: "Partager par e-mail",
      shareViaTelegram: "Partager sur Telegram",
      shareViaWhatsapp: "Partager sur WhatsApp",
      shareViaX: "Partager sur X",
      showTranslation: "Afficher la traduction",
      textCopied: "Contenu copié dans le presse-papiers !",
      translate: "Traduire",
      translateFailed: "Impossible de traduire la publication",
      translateSuccess: "Traduction prête",
      translateUnchanged: "Cette publication est déjà dans votre langue",
      unbookmarkSuccess: "Publication retirée des signets.",
      undoNotInterested: "Annuler « Pas intéressé »",
      undoNotInterestedSuccess: "Préférence réinitialisée",
      unhideComment: "Réafficher le commentaire",
      unhideCommentSuccess: "Commentaire à nouveau visible",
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
    openPost: "Ouvrir le post",
    page: {
      cannotCommentMessage:
        "Vous n'avez pas l'autorisation de commenter cette publication.",
      cannotCommentTitle: "Commentaire impossible",
      documentTitle: "{type} par {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Retour en haut",
      title: "Publication"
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
      comment: "Commentaire",
      post: "Publication",
      quote: "Citation",
      repost: "Republication"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "Votre {type} est en ligne.",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "L'indexation de Lens a environ {minutes} min de retard. Ta publication est on-chain et apparaîtra dès qu'elle aura rattrapé son retard.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Envoi…",
      postNotIndexedYet: "Publication pas encore indexée",
      processingFailed: "Impossible de mettre votre {type} en ligne.",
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
      tipped: "Pourboire de {amount} {symbol}",
      view: "Voir"
    },
    quote: {
      comment: "Citer un commentaire",
      post: "Citer une publication",
      removeAria: "Retirer la citation"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "Soyez le premier ou la première à citer cette publication !",
      failedToLoad: "Impossible de charger les citations",
      title: "Citations"
    },
    relevantPeople: {
      failedToLoad: "Impossible de charger les suggestions",
      showMore: "Voir plus",
      title: "Comptes liés"
    },
    repost: {
      again: "Republier",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Republier",
      processingFailed: "Échec de la republication",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "Republication en cours de traitement. Actualisez la page dans un instant.",
      success: "Publication repartagée.",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Annuler la republication",
      undoSuccess: "Republication annulée"
    },
    showLess: "Voir moins",
    showMore: "Voir plus",
    stats: {
      bookmark: "Signet",
      bookmarksTitle: "Signets",
      collect: "Collecte",
      collectorsTitle: "Collectionneurs",
      collectsTitle: "Collectes",
      comment: "Commentaire",
      commentsTitle: "Commentaires",
      dislike: "Je n'aime pas",
      dislikesTitle: "Je n'aime pas",
      earnings: "Gains",
      like: "J'aime",
      likesTitle: "J'aime",
      quote: "Citation",
      quotesTitle: "Citations",
      repost: "Republication",
      repostsTitle: "Republications",
      tip: "Pourboire",
      tippersTitle: "Donateur·rice·s",
      tipsTitle: "Pourboires",
      view: "Vue",
      viewsTitle: "Vues"
    },
    thread: {
      openRootAria: "Ouvrir la publication racine du fil",
      rootPost: "Publication racine"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Ce contenu est dans votre langue",
      button: "Traduire",
      buttonAria: "Traduire la publication dans votre langue",
      failed: "Échec de la traduction",
      failedOffline: "Hors ligne — traduction impossible",
      failedRateLimited: "Traduction saturée — nouvel essai bientôt",
      failedTimeout: "Délai de traduction dépassé",
      loading: "Traduction…",
      retry: "Retraduire",
      showOriginal: "Afficher l'original",
      showOriginalAria: "Afficher le texte original de la publication",
      showTranslated: "Afficher la traduction",
      showTranslatedAria: "Afficher le texte traduit de la publication",
      toggleOriginal: "Original",
      toggleTranslation: "Traduction",
      translatedFrom: "Traduit depuis {language}",
      translationReady: "Traduction prête",
      unknownSourceLanguage: "une autre langue"
    },
    viewInfo: {
      body: "Nombre de fois où cette publication a été vue.",
      dismiss: "Compris",
      learnMore: "Comment ça marche",
      ownStats: "Voir vos propres statistiques",
      title: "Vues Hey"
    },
    viewStats: {
      earningsHint: "Paiements sociaux rapportés par cette publication",
      engagements: "Interactions",
      engagementsHint:
        "Toutes les actions Hey sur cette publication : j'aime, je n'aime pas, réponses, republications, citations, signets, pourboires et collectes.",
      openAnalytics: "Ouvrir vos analyses",
      rate: "Taux d'interaction",
      rateHint: "Interactions divisées par les vues.",
      title: "Statistiques de la publication",
      views: "Vues Hey",
      viewsHint: "Nombre de fois où cette publication a été vue."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Voici comment votre nom apparaîtra",
    checkout: {
      amountDue: "Montant à payer aujourd'hui",
      annualPrice: "Prix annuel de l'offre",
      cancel: "Annuler",
      confirmPay: "Confirmer et payer",
      lensAccountBalance: "Solde du compte Lens : {balance} {symbol}",
      newExpiryDate: "Nouvelle date d'expiration",
      quoteFailed: "Impossible d'afficher le tarif. Réessayez.",
      renewExtensionNote:
        "Le renouvellement ajoute un an à partir de votre date d'expiration actuelle. Votre abonnement sera prolongé jusqu'au {date}.",
      titleRenew: "Renouveler {tier}",
      titleSubscribe: "S'abonner à {tier}",
      titleUpgrade: "Passer à {tier}",
      upgradeCreditNote:
        "Une déduction au prorata de votre formule actuelle est appliquée au paiement du jour."
    },
    compare: {
      allPosts: "Plus visible dans Toutes les publications",
      badge: "Badge à côté de ton nom",
      dailyHp: "HP par tâche",
      discussions: "Plus haut dans les Discussions",
      feature: "Fonctionnalité",
      included: "Inclus",
      notIncluded: "Non inclus",
      referral: "Gagne des Hey Points en invitant",
      rewards: "Récompenses et classement",
      title: "Comparer les offres",
      whoToFollow: "Priorité dans Qui suivre",
      whoToFollowTop: "En tête",
      youMightLike: "Priorité dans Ça pourrait te plaire"
    },
    connectOwner: "Connectez le portefeuille propriétaire de ce compte Lens",
    footerNote:
      "Les abonnements sont facturés en {symbol} natif depuis le portefeuille associé à votre compte Lens. Chaque offre est valable un an et se prolonge à partir de votre date d'expiration lors d'un nouvel achat.",
    gift: {
      balance: "Solde {amount} {symbol}",
      cannotGiftSelf: "Vous ne pouvez pas vous offrir Premium vous-même",
      description:
        "Offrez un an de badge, de visibilité et de récompenses à un autre membre de Hey.",
      loadingRecipient:
        "Vérification de l'abonnement du ou de la destinataire…",
      notEnough: "Pas assez de {symbol} · Déposer",
      recipient: "Destinataire",
      recipientPlaceholder: "Rechercher par @pseudo",
      recipientRequired:
        "Choisissez un ou une destinataire pour offrir Premium",
      submit: "Envoyer le cadeau",
      success:
        "Ton cadeau Premium est en route. Le badge apparaît tout de suite sur son profil.",
      tier: "Formule",
      tierRenew: "Renouveler",
      tierSubscribe: "Nouvel abonnement",
      tierUpgrade: "Passer au palier supérieur",
      title: "Offrir Premium"
    },
    guestCta: "Inscrivez-vous et obtenez {tier}",
    hero: {
      subtitle:
        "Démarque-toi avec un badge coloré, fais voir tes publications plus souvent et rejoins les Hey Points et les récompenses.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Plus visible dans Toutes les publications",
      badge: "Badge {tier}",
      doubleHp: "2 HP par tâche, jusqu’à 10 HP par jour",
      followPriority: "Priorité dans les suggestions",
      includesBasic: "Tout Basic",
      includesPro: "Tout Pro",
      rewards: "Récompenses et classement"
    },
    insufficientBalance: "Solde GHO insuffisant sur votre compte Lens",
    insufficientLensAccountBalance:
      "GHO insuffisant sur votre compte Lens. Rechargez pour continuer.",
    lensAccountBalanceDetails:
      "Solde du compte Lens : {balance} {symbol}. Requis : {required} {symbol}.",
    lowerTierUnavailable: "Inactif",
    lowerTierUnavailableHint:
      "Le passage à un forfait inférieur n'est pas possible tant que votre abonnement est actif.",
    mostPopular: "Le plus populaire",
    noActiveSubscription:
      "Votre abonnement Premium n'est plus actif : souscrivez de nouveau au lieu de changer d'offre.",
    notLoggedIn: {
      message:
        "Connectez-vous pour voir les offres, gérer votre abonnement et offrir Premium.",
      pageTitle: "Premium",
      title: "Connectez-vous pour accéder à Premium"
    },
    pageTitle: "Premium",
    perYear: "par an",
    plans: {
      title: "Sors du lot pendant un an"
    },
    renew: "Renouveler",
    renewSuccess: "Premium renouvelé",
    status: {
      activeUntil: "Actif jusqu'au {date}",
      loading: "Chargement de l'abonnement…",
      none: "Aucun abonnement Premium en cours",
      title: "Votre abonnement"
    },
    subscribe: "S'abonner",
    subscribeSuccess: "Abonnement Premium activé",
    tierDescription:
      "Un badge {tier} à côté de ton nom, sur ton profil, tes publications et tes mentions",
    tierDescriptionAllPostsVisibility:
      "Tes publications se voient plus dans Toutes les publications",
    tierDescriptionDiscussionsExtraVisibility:
      "Ta voix remonte dans Discussions",
    tierDescriptionDoubleHp: "2 HP par tâche, jusqu’à 10 HP par jour",
    tierDescriptionEnterprise:
      "L'offre la plus élevée pour les entreprises et les utilisateurs individuels",
    tierDescriptionIncludesBasicBenefits: "Tout Basic, plus le badge Pro",
    tierDescriptionIncludesProBenefits: "Tout Pro, plus le badge Ultra",
    tierDescriptionReferralLink: "Invite quelqu'un et gagne des Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Sois parmi les premiers comptes dans Cela pourrait vous intéresser",
    tierDescriptionUserRewardsEligibility:
      "Rejoins les récompenses et entre au classement",
    tierDescriptionWhoToFollowPriority:
      "Apparais plus tôt dans Comptes suggérés",
    tierDescriptionWhoToFollowTopPriority:
      "Sois suggéré en premier dans Comptes suggérés",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Créditer le compte Lens",
    upgrade: "Passer à {tier}",
    upgradeButton: "Améliorer",
    upgradeDueToday: "à payer aujourd’hui",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Passage à l'offre supérieure effectué"
  },
  search: {
    accounts: "Comptes",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Effacer tout",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Essayez un nom, un @ ou un mot-clé",
    failedLoadAccounts: "Impossible de charger les comptes",
    failedLoadGroups: "Impossible de charger les communautés",
    failedLoadPosts: "Impossible de charger les publications",
    fieldPlaceholder: "Personnes, publications, communautés",
    groups: "Communautés",
    guestPosts: {
      message:
        "Connectez-vous avec un compte Lens pour rechercher des publications sur Hey.",
      title: "Connectez-vous pour rechercher des publications"
    },
    lookElsewhere: "C’est peut-être dans un autre onglet.",
    noAccounts: "Aucun compte pour « {query} »",
    noGroups: "Aucune communauté pour « {query} »",
    noPosts: "Aucune publication pour « {query} »",
    posts: "Publications",
    recentTitle: "Recherches récentes",
    removeRecent: "Retirer {name} des recherches récentes",
    searchingUsers: "Recherche de comptes…",
    shortcutCommunity: "Communauté",
    shortcutStock: "Action",
    shortcuts: "Raccourcis",
    shortcutTopic: "Sujet",
    slowPostsSearch:
      "La recherche de publications sur un mot courant peut prendre un moment…",
    stockDocumentDescription:
      "Lisez les publications Hey sur {symbol} ({name}), une action tokenisée sur Base. Échangez-la et suivez les publications sur Hey.",
    stockDocumentTitle: "{symbol} publications d'action tokenisée sur Hey",
    topicDocumentDescription:
      "Lisez les dernières publications et discussions sur #{tag} sur Hey, et participez.",
    topicDocumentTitle: "#{tag} : publications et discussions sur Hey",
    validation: {
      queryMax: "La recherche ne doit pas dépasser 100 caractères",
      queryMin: "Saisissez un terme de recherche",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Statistiques",
    appearance: "Appearance",
    appearanceAutomatic: "Automatique",
    appearanceDark: "Sombre",
    appearanceLight: "Clair",
    blocked: {
      empty: "Vous ne bloquez aucun compte.",
      failedToLoad: "Impossible de charger la liste des comptes bloqués",
      pageTitle: "Comptes bloqués",
      title: "Comptes bloqués",
      unblock: "Débloquer"
    },
    blockedAccounts: "Comptes bloqués",
    common: {
      cancel: "Annuler",
      copied: "Copié dans le presse-papiers",
      link: "Associer",
      manage: "Gérer",
      remove: "Retirer",
      revoke: "Révoquer",
      save: "Enregistrer",
      unlink: "Dissocier",
      unmanage: "Retirer la gestion",
      update: "Mettre à jour"
    },
    developer: "Développeur",
    developerPage: {
      accessToken: "Jeton d'accès temporaire",
      builderToken: "Jeton builder temporaire",
      clickToCopy: "Copier",
      generateBuilderToken: "Générer un jeton builder",
      pageTitle: "Paramètres développeur",
      refreshToken: "Jeton d'actualisation temporaire",
      securityWarning:
        "Gardez ces jetons privés. Quiconque les possède peut agir sur votre compte.",
      title: "Jeton d'accès temporaire"
    },
    language: "Langue",
    manager: "Délégation",
    managerPage: {
      accountNowManaged: "Compte affiché dans le sélecteur de comptes",
      accountNowUnmanaged: "Compte masqué du sélecteur de comptes",
      activeSignlessKeyRotationDue:
        "Votre clé de session de publication silencieuse a plus de 30 jours. Retirez-la ici, puis renouvelez lorsque l'application vous le demandera.",
      addingManager: "Ajout du ou de la gestionnaire…",
      addManager: "Ajouter une personne gestionnaire",
      addManagerModal: "Ajouter un ou une gestionnaire de compte",
      addressPlaceholder: "{address} ou wagmi",
      canSpendFunds: "Peut dépenser des fonds",
      docsLink: "Comment fonctionnent les gestionnaires de compte",
      emptyManaged: "Vous ne gérez aucun compte.",
      emptyManagers: "Aucune personne gestionnaire ajoutée.",
      emptyUnmanaged: "Vous n'avez masqué aucun compte",
      failedLoadManaged: "Impossible de charger les comptes que vous gérez",
      failedLoadManagers:
        "Impossible de charger les gestionnaires de votre compte",
      failedLoadUnmanaged: "Impossible de charger les comptes masqués",
      hideAccount: "Masquer",
      lensManagerBadge: "Manager Lens",
      managedIntro: "Comptes Lens gérés par le même propriétaire.",
      managerAccessRotationDue:
        "Ce gestionnaire n'a pas été utilisé depuis 7 jours. Retirez-le si vous n'en avez plus besoin.",
      managerAdded: "Gestionnaire ajouté avec succès",
      managerRemoved: "Gestionnaire retiré",
      managersIntro:
        "Les managers servent à des actions comme publier et commenter en votre nom. Merci de ne pas accorder de permissions de dépense.",
      managersRemoved: "{count} managers supprimés",
      pageTitle: "Gestionnaire de comptes",
      removeSelected: "Supprimer la sélection ({count})",
      selectAllManagers: "Tout sélectionner",
      showAccount: "Afficher",
      staleSignlessKeyRotationDue:
        "Cette clé de session de publication silencieuse a plus de 30 jours et n'est peut-être plus utilisée. Retirez-la pour réduire le risque.",
      tabManaged: "Comptes",
      tabManagers: "Gestionnaires",
      tabUnmanaged: "Masqués",
      title: "Paramètres de délégation",
      unmanagedIntro:
        "Comptes que vous supervisez sans en assumer la gestion opérationnelle.",
      wrongWalletDescription:
        "Passez sur le bon portefeuille pour pouvoir modifier la délégation de ce compte.",
      wrongWalletTitle: "Mauvais portefeuille connecté"
    },
    monetize: "Super abonnement",
    monetizePage: {
      amount: "Montant",
      enterValidAmount: "Saisissez un montant valide",
      pageTitle: "Paramètres de monétisation",
      payableIn: "Payable en {symbol}",
      superFollow: "Super abonnement",
      superFollowDescription:
        "Facturez des frais uniques en {symbol} aux nouveaux abonnés.",
      superFollowRemoved: "Super Follow supprimé",
      superFollowUpdated: "Super Follow mis à jour"
    },
    mutedWords: {
      add: "Ajouter",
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
      enableFailed:
        "Impossible d’activer les notifications du navigateur. Réessayez.",
      loanAlertsDescription:
        "Soyez averti quand la marge de sécurité de votre prêt en USDC diminue.",
      loanAlertsFailed: "Impossible d'enregistrer ce réglage. Réessayez.",
      loanAlertsTitle: "Alertes de prêt",
      notConfigured:
        "Les notifications push ne sont pas configurées pour cette version.",
      pageTitle: "Paramètres de notification",
      permissionDenied:
        "Les notifications sont bloquées dans votre navigateur. Activez-les dans les paramètres du site, puis réessayez.",
      pushDescription:
        "Recevez likes, commentaires, suivis et pourboires même lorsque Hey est fermé.",
      pushTitle: "Notifications push du navigateur",
      title: "Notifications",
      unsupported:
        "Ce navigateur ne prend pas en charge les notifications push."
    },
    personalize: "Personnalisation",
    personalizePage: {
      accountAddress: "Adresse du compte",
      accountUpdated: "Profil mis à jour",
      apply: "Appliquer",
      avatar: "Photo de profil",
      bio: "Bio",
      bioPlaceholder: "Parlez-nous un peu de vous !",
      cancel: "Annuler",
      changeAvatar: "Changer la photo de profil",
      changeCover: "Changer la couverture",
      cover: "Bannière",
      coverOptimalSize: "Taille idéale de la bannière : ",
      cropAvatar: "Recadrer la photo de profil",
      cropCover: "Recadrer la bannière",
      cropHint: "Faites glisser pour repositionner",
      dropToUpload: "Déposez pour importer",
      imageHint:
        "PNG, JPG, GIF ou WEBP · 20 Mo max · glissez une image sur la photo ou la couverture",
      imageTooLarge: "Les images doivent faire 20 Mo maximum",
      imageUnsupported: "Choisissez une image PNG, JPG, GIF ou WEBP",
      imageUploadFailed: "Impossible d'importer l'image. Réessayez.",
      imageUploading: "Importation de l'image…",
      location: "Localisation",
      locationPlaceholder: "Paris",
      name: "Nom affiché",
      namePlaceholder: "Camille",
      pageTitle: "Personnaliser le profil",
      removeCover: "Retirer la couverture",
      title: "Profil et apparence",
      unsavedChanges: "Vous avez des modifications non enregistrées",
      upload: "Importer",
      validation: {
        bioMax: "La bio ne doit pas dépasser 260 caractères",
        invalidWebsite: "Adresse du site invalide",
        locationMax: "La localisation ne doit pas dépasser 100 caractères",
        nameMax: "Le nom affiché ne doit pas dépasser 100 caractères",
        nameSymbols: "Le nom ne doit pas contenir de symboles non autorisés",
        xMax: "Le pseudo X ne doit pas dépasser 100 caractères"
      },
      website: "Site web",
      websitePlaceholder: "https://exemple.fr",
      x: "X",
      xPlaceholder: "pseudo",
      zoom: "Zoom"
    },
    referral: "Referral program",
    sectionAccount: "Account",
    sectionDanger: "Sign-in",
    sectionDeveloper: "Developer",
    sectionNotifications: "Notifications",
    sectionPrivacy: "Privacy",
    sessions: "Sessions actives",
    sessionsPage: {
      currentDevice: "Cet appareil",
      empty: "Aucune autre session enregistrée.",
      expiresAt: "Expire le ",
      failedToLoad: "Impossible de charger les sessions",
      lastAccessed: "Dernier accès : ",
      origin: "Origine : ",
      pageTitle: "Sessions connectées",
      registered: "Enregistrée le ",
      revokeConfirmDescription:
        "Cet appareil sera déconnecté et devra se reconnecter.",
      revokeConfirmTitle: "Révoquer la session ?",
      revokeCurrentConfirmDescription:
        "C’est votre session active. La révoquer vous déconnectera immédiatement.",
      revoked: "Session révoquée",
      title: "Sessions actives"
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
    title: "Paramètres",
    username: "Nom d'utilisateur",
    usernamePage: {
      link: "Associer",
      linkConfirm: "Associer ce nom d'utilisateur à votre compte ?",
      linkDescription:
        "Associer un pseudonyme le rend visible sur votre profil et aide les autres à vous trouver avec une identité claire.",
      linkedTo: "Associé à",
      linkHeading: "Associer un nom d'utilisateur",
      linkSuccess: "Association réussie",
      noUsernames: "Aucun nom disponible pour l'instant.",
      pageTitle: "Nom d'utilisateur",
      title: "Nom d'utilisateur",
      unlinkDefaultHeading: "Dissocier le nom principal",
      unlinkDescription:
        "Dissocier ce nom lui fera perdre son statut de nom principal sur votre compte.",
      unlinkSuccess: "Dissociation réussie"
    }
  },
  shared: {
    accountPreview: {
      notFound: "Compte introuvable"
    },
    alert: {
      block: {
        description: "Voulez-vous vraiment bloquer {username} ?",
        success: "Compte bloqué",
        title: "Bloquer ce compte"
      },
      deletePost: {
        confirm: "Supprimer",
        description:
          "Cette action est irréversible : la publication sera retirée de votre profil, des fils des comptes qui vous suivent et des résultats de recherche Hey.",
        failed: "Impossible de supprimer la publication",
        success: "Publication supprimée",
        title: "Supprimer cette publication ?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description:
          "Masquer les publications de {username} ? Vous continuerez de pouvoir ouvrir son profil.",
        success: "Compte masqué",
        title: "Masquer les publications",
        unmuteDescription:
          "Réafficher les publications de {username} dans votre fil ?",
        unmuteSuccess: "Compte visible à nouveau"
      },
      unblock: {
        success: "Compte débloqué"
      },
      unfollow: {
        description:
          "Ses publications n’apparaîtront plus dans votre fil Abonnements.",
        title: "Ne plus suivre @{username} ?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Autre",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Ajouter un artiste",
      addCover: "Ajouter une pochette",
      addTitle: "Ajouter un titre",
      pause: "Mettre l'audio en pause",
      play: "Lire l'audio",
      validation: {
        invalidArtist: "Nom d'artiste invalide",
        invalidCover: "Image de couverture invalide",
        invalidTitle: "Titre audio invalide"
      }
    },
    avatarAlt: "Photo de profil",
    chooseFile: "Choisir un fichier",
    error: {
      copied: "Copié",
      copyDetails: "Copier les détails de l'erreur",
      description:
        "Un problème est survenu de notre côté. Actualisez la page ou réessayez plus tard.",
      pageTitle: "500",
      refresh: "Actualiser",
      reportHint: "Signalez cette erreur à l'équipe Hey.",
      supportEmail: "support@hey.xyz",
      title: "Oups… une erreur s'est produite"
    },
    feed: {
      scrollRestoreFailed: "Impossible de retrouver votre position dans le fil"
    },
    followers: {
      failedToLoad: "Impossible de charger les abonnés",
      failedToLoadFollowing:
        "Impossible de charger la liste des comptes suivis",
      failedToLoadMutual: "Impossible de charger les abonnés mutuels"
    },
    modal: {
      actions: {
        empty: "Aucune action.",
        failedToLoad: "Impossible de charger les actions"
      },
      deposit: "Dépôt",
      dislikes: {
        empty: "Aucun je n'aime pas.",
        failedToLoad: "Impossible de charger les je n'aime pas"
      },
      likes: {
        empty: "Aucun j'aime.",
        failedToLoad: "Impossible de charger les j'aime"
      },
      pinPost: "Pin to profile",
      reportAccount: "Signaler ce compte",
      reportPost: "Signaler la publication",
      reposts: {
        empty: "Aucune republication.",
        failedToLoad: "Impossible de charger les republications"
      },
      superFollow: "Super abonnement"
    },
    notFound: {
      accountMessage:
        "Aucun compte n'utilise @{handle}. Vérifie le nom d'utilisateur et réessaie.",
      accountSearch: "Trouver des comptes",
      accountTitle: "Nous n'avons pas trouvé ce compte",
      goHome: "Retour à l'accueil",
      message: "Cette page n'existe pas ou a été déplacée.",
      pageTitle: "404",
      redirecting: "Retour à l'accueil dans {seconds} s",
      title: "Perdu dans les limbes ?"
    },
    notLoggedIn: {
      message: "Connectez-vous pour continuer.",
      pageTitle: "Connexion requise",
      title: "Vous n'êtes pas connecté"
    },
    post: {
      attachmentsPrepareFailed:
        "Une erreur s'est produite lors de la préparation des fichiers joints.",
      attachmentsUploadPartialFailed:
        "Certaines pièces jointes n'ont pas pu être importées.",
      audioSizeLimit: "L'audio doit peser moins de {maxMb} Mo",
      editedSuccess: "Publication mise à jour",
      editingFailed: "Impossible de modifier la publication",
      fileFormatNotAllowed: "Ce format de fichier n'est pas pris en charge.",
      imageSizeLimit: "L'image doit peser moins de {maxMb} Mo",
      stillProcessing:
        "Publication en cours de mise en ligne. Actualisez la page sous peu.",
      uploadFailed: "Un problème est survenu pendant l'import des fichiers.",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "La vidéo doit peser moins de {maxMb} Mo"
    },
    report: {
      description: "Commentaire facultatif",
      descriptionPlaceholder: "Expliquez le motif en quelques mots.",
      failed: "Le signalement n'a pas abouti",
      reason: {
        account: {
          impersonation: "Usurpation d'identité",
          other: "Autre",
          repetitiveSpam: "Spam répétitif"
        },
        post: {
          animalAbuse: "Maltraitance animale",
          directThreat: "Menace directe",
          fakeEngagement: "Engagement artificiel",
          harassment: "Harcèlement",
          hateSpeech: "Discours haineux",
          impersonation: "Usurpation d'identité",
          manipulationAlgo: "Manipulation de l'algorithme",
          misleading: "Contenu trompeur",
          misuseHashtags: "Mauvaise utilisation des hashtags",
          nudity: "Nudité",
          offensive: "Contenu offensant",
          repetitive: "Contenu répétitif",
          scam: "Arnaque",
          selfHarm: "Automutilation",
          somethingElse: "Autre chose",
          unauthorizedSale: "Vente non autorisée",
          unrelated: "Contenu sans rapport",
          violence: "Violence"
        }
      },
      selectType: "Choisir un motif",
      submit: "Signaler",
      successAccount: "Compte signalé",
      successPost: "Publication signalée",
      type: "Motif",
      validation: {
        commentMax: "Ce texte ne doit pas dépasser 260 caractères"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "Aucun compte ne correspond à cette recherche",
      searching: "Searching…"
    },
    signupTitle: "Inscription",
    tip: {
      balance: "Solde : ",
      enterValidAmount: "Saisissez un montant valide pour le pourboire",
      loginToTip: "Connectez-vous pour donner un pourboire",
      submit: "Pourboire",
      submitAmount: "Donner {amount}",
      submitLabeled: "Pourboire {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Montant",
      bridgeBaseToLensGho: "Ponter vers le réseau Lens",
      continueAction: "Continuer",
      deposit: "Déposer {amount} {symbol}",
      depositSuccessful: "Dépôt effectué",
      enterValidAmount: "Montant invalide",
      insufficientWalletBalance:
        "Solde insuffisant sur votre portefeuille connecté sur Lens.",
      sufficientLensBalance:
        "Votre compte Lens a assez de {symbol} ({balance}). Vous pouvez continuer.",
      topUpAccount: "Créditer votre compte Lens",
      transferFailed: "Le transfert a échoué"
    },
    ui: {
      search: "Rechercher"
    },
    video: {
      live: "EN DIRECT",
      pause: "Mettre la vidéo en pause",
      play: "Lire la vidéo",
      streamOffline: "Diffusion indisponible",
      streamPrivate: "Diffusion privée"
    },
    wallet: {
      connectOrSwitch: "Connectez ou passez au portefeuille approprié."
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Ce claim ajoute le bonus de +7 HP",
        cardAria: "Ouvrir la carte quotidienne de HP",
        claimableBonusHint: "Ce claim ajoute le bonus de +7 HP",
        claimableHint: "Encore {remaining} claims avant le bonus de +7 HP",
        claimableHintOne: "Dernier claim avant le bonus de +7 HP",
        claimableTitle: "+{hp} HP vous attendent",
        claimButton: "Réclamer +{hp} HP",
        claimedTitle: "+{hp} HP gagnés !",
        claimReady: "À récupérer maintenant",
        completedSubtitle: "Une nouvelle carte commence demain",
        completedTitle: "+{hp} HP ! Carte terminée",
        composeButton: "Créer une publication",
        excludedSubtitle: "Ce compte est exclu des récompenses HP.",
        excludedTitle: "Les HP quotidiens sont indisponibles",
        nextClaimIn: "Prochain claim dans {hours} h {minutes} min",
        nextClaimInClock: "Prochain claim dans {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Prochain claim dans {minutes}:{seconds}",
        nextHint: "Encore {remaining} claims avant le bonus de +7 HP",
        notEligibleSubtitle:
          "Post, commentaire, repost, citation et trade d'action : +{hp} HP chacun, jusqu'à {max} HP par jour",
        notEligibleTitle: "Termine une tâche aujourd'hui",
        progress: "{progress}/7",
        stampBonus: "Bonus du claim 7",
        stampEmpty: "Claim {step} vide",
        stampFilled: "Claim {step} terminé",
        stampNext: "Claim {step} suivant",
        summary: "{progress}/7 claims, +{hp} HP gagnés sur cette carte",
        todayTitle: "Les HP du jour sont récupérés",
        tomorrowBonus: "Demain +{hp} HP de bonus",
        tomorrowReward: "Demain +{hp} HP",
        topUpHint:
          "Nouvelles tâches faites. Ajoute-les à la récupération du jour",
        topUpSubtitle: "Ajouté à la récupération du jour",
        unavailableSubtitle:
          "Nous réessaierons automatiquement. Réessayez dans un instant.",
        unavailableTitle: "Les HP quotidiens sont indisponibles pour le moment"
      },
      claimedTitle: "+{hp} HP quotidien récupéré",
      claiming: "Récupération...",
      cta: "Récupérer +{hp} HP",
      description:
        "Tes tâches ont rapporté +{hp} HP aujourd'hui. Récupère-les avant 00:00 UTC.",
      error: "Impossible de récupérer tes HP",
      excludedDescription:
        "Ce compte est exclu des récompenses HP, les HP quotidiens ne sont donc pas disponibles.",
      ineligibleDescription:
        "Chaque tâche rapporte +{hp} HP : post, commentaire, repost, citation et trade d'action. Jusqu'à {max} HP par jour.",
      maxedTitle: "Toutes les tâches faites : +{hp} HP aujourd'hui",
      moreTasksHint: "Termine les tâches restantes pour +{hp} HP de plus",
      resetAt: "Réinitialisation à {time}",
      success: "+{hp} HP ajouté à ton compte",
      tasks: {
        aria: "Tâches HP du jour",
        claimed: "Récupéré",
        comment: "Commentaire",
        heading: "Tâches du jour",
        post: "Post",
        quote: "Citation",
        ready: "Prêt à récupérer",
        repost: "Repost",
        reward: "+{hp} HP",
        stockTrade: "Trader une action",
        todo: "Pas encore fait"
      },
      title: "Hey Points quotidiens",
      todayTotal: "Aujourd'hui {hp}/{max} HP",
      topUpDescription:
        "De nouvelles tâches rapportent +{hp} HP de plus. Ajoute-les à la récupération du jour.",
      ultraNudge: "Passe à Ultra : 2 HP par tâche, jusqu'à 10 HP par jour",
      unavailableDescription:
        "Impossible de vérifier tes HP quotidiens pour le moment. Une nouvelle tentative est automatique."
    },
    julyLeaderboard: {
      cta: "Voir le classement",
      description:
        "Les 20 premiers créateurs actifs Basic, Pro et Ultra ayant gagné le plus de parts d'auteur reçoivent des récompenses mensuelles en GHO. Consultez le classement.",
      prize: "Récompenses GHO mensuelles",
      title: "Récompenses créateurs"
    },
    platformStats: {
      posts: "Publications vues",
      title: "Hey au total",
      views: "Vues"
    },
    popularCommunities: {
      memberPlural: "{count} membres",
      memberSingular: "{count} membre",
      showMore: "Voir tout",
      title: "Communautés populaires"
    },
    postAuthor: {
      title: "Auteur"
    },
    premium: {
      description:
        "Fais-toi remarquer avec ton badge et fais voir tes publications plus souvent.",
      featureBadge:
        "Badge de vérification coloré sur profil, publications et mentions",
      featureSupport: "Soutenez Hey et démarquez-vous dans chaque conversation",
      learnMore: "Voir les offres",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Passer à Ultra",
        description: "La première place, 2× les HP du jour et le badge Ultra.",
        featureBadge: "Badge Ultra coloré sur profil, publications et mentions",
        featureEnterprise: "Idéal pour les équipes et les entreprises",
        title: "Passer à Ultra"
      },
      upgradeLabel: "Améliorer",
      upgradePro: {
        cta: "Passer à Pro",
        description: "Apparais plus tôt dans Comptes suggérés.",
        featureBadge: "Badge Pro coloré sur profil, publications et mentions",
        title: "Passer à Pro"
      }
    },
    searchPlaceholder: "Rechercher…",
    socialPayment: {
      description:
        "Avec Hey Social Payment, les commentaires, republications et citations sur vos publications sont facturés en GHO ; une part de chaque frais vous est créditée.",
      eyebrow: "Partage des revenus",
      featureComments:
        "Part des revenus sur commentaires, republications et citations",
      featureOnChain:
        "Les frais sont appliqués on-chain selon les règles Hey Social Payment",
      featureReposts:
        "Gagnez avec les republications et citations de vos publications",
      learnMore: "Paiement social",
      title: "Gagnez avec votre contenu"
    },
    stockMovers: {
      seeAll: "Toutes les actions",
      title: "Plus fortes variations du jour"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "Aucune suggestion pour le moment.",
      loadRecommendationsFailed: "Impossible de charger les recommandations",
      loadSuggestionsFailed: "Impossible de charger les suggestions",
      showMore: "Voir tout",
      suggestedForYou: "Pour vous",
      title: "Comptes suggérés"
    }
  },
  stock: {
    actions: {
      announced: "Annoncé",
      applied: "Appliqué",
      dividend: "Dividende en espèces",
      effectiveDate: "Effectif le {date}",
      exDate: "Date ex {date}",
      holderGainDividend:
        "Le dernier dividende a été réinvesti et a ajouté {amount} actions à ta position.",
      holderGainSplit: "La division a ajouté {amount} actions à ta position.",
      note: "Les dividendes sont réinvestis automatiquement après retenues et frais. Ton solde de tokens ne change pas ; chaque token représente désormais plus d'actions.",
      other: "Opération sur titres",
      paymentDate: "Versé le {date}",
      perShare: "{value} par action",
      reverseSplit: "Regroupement {to} pour {from}",
      shareGrowth: "{value} actions par token",
      showAll: "Tout afficher",
      showLess: "Afficher moins",
      split: "Division {to} pour {from}",
      title: "Dividendes et divisions",
      txAria: "Voir la transaction sur BaseScan (s'ouvre dans un nouvel onglet)"
    },
    browse: {
      amount: "{amount} parts",
      assetClassStocks: "Actions",
      avgCost: "Coût moyen {value}",
      avgCostShort: "Moy.",
      balancesLoading: "Lecture de tes soldes sur Base…",
      breakdownByAssetClass: "Par classe d’actif",
      breakdownByStock: "Par action",
      chartNoData: "Aucune donnée de graphique",
      contract: "Contrat",
      costBasis: "Coût {value}",
      csvExported: "CSV téléchargé",
      dayChange: "24 h",
      etfCategoryAll: "Tous les ETF",
      etfCategoryAria: "Catégorie d'ETF",
      etfCategoryCommodities: "Matières premières",
      etfCategoryCrypto: "Crypto",
      etfCategoryEquities: "Actions",
      etfCategoryTreasuries: "Obligations",
      etfEmpty: "Aucun ETF tokenisé ne correspond à ce filtre.",
      exportCsv: "Exporter CSV",
      hideAmounts: "Masquer les montants",
      howItWorks: "Comment ça marche ?",
      introAddFunds: "Ajouter des USDC sur Base",
      introCompliance: "Non disponible pour les personnes américaines.",
      introPointPrice:
        "Chaque token suit le cours d'une vraie action, fractionnements et dividendes compris.",
      introPointTrade:
        "Achetez et vendez en USDC en quelques secondes, directement depuis Hey.",
      introPointWallet:
        "Les tokens restent dans votre propre portefeuille ; Hey ne les conserve pas.",
      ledgerTitle: "Positions & CSV",
      marketClosed: "Marché américain fermé",
      marketOpen: "Marché américain ouvert",
      othersList: "Autres · {count} actions",
      pnlDownload: "Télécharger",
      pnlNet: "P&L total",
      pnlPartial:
        "Certaines parts n'ont pas de prix d'achat connu (reçues ou achetées hors de l'historique suivi) : elles ne sont pas comptées.",
      pnlRealized: "Sur les ventes",
      pnlShare: "Partager la carte P&L",
      pnlShareDialogTitle: "Carte P&L",
      pnlShowAmounts: "Afficher les montants",
      pnlSyncing: "Lecture de ton historique de transactions…",
      pnlUntracked: "Coût inconnu pour {count}",
      portfolio7d: "7J",
      positionTitle: "Ta position",
      rowPnlLabel: "Total",
      sectorAi: "IA & Puces",
      sectorCrypto: "Crypto",
      sectorEnergy: "Énergie",
      sectorFinance: "Finance",
      sectorHealthcare: "Santé",
      sectorTech: "Tech",
      sortAria: "Trier",
      sortAToZ: "de A à Z",
      sortChange: "Variation 24 h",
      sortHighFirst: "du plus haut au plus bas",
      sortLowFirst: "du plus bas au plus haut",
      sortName: "A–Z",
      sortPnl: "P&L",
      sortPopular: "Populaires",
      sortPrice: "Prix",
      sortValue: "Valeur",
      sortZToA: "de Z à A",
      tabAll: "Toutes les actions",
      tabEtfs: "ETF",
      tabPositions: "Mes positions",
      tabsAria: "Liste des actions",
      tabTradable: "Achetables sur Hey",
      tabWatchlist: "Liste de suivi",
      tokenInfo: "Détails du token",
      tradableEmpty:
        "Cette liste est encore en préparation. Reviens dans une minute.",
      unpricedHint:
        "Ces actions n'ont pas encore de prix : elles ne sont pas comptées dans le total.",
      watchlistAdd: "Ajouter à la liste de suivi",
      watchlistEmpty:
        "Ta liste de suivi est vide. Touche l'étoile sur la page d'une action pour l'ajouter.",
      watchlistRemove: "Retirer de la liste de suivi"
    },
    detailTitle: "Cours et graphique de {name} ({symbol})",
    empty: "Aucune action tokenisée n'est disponible sur Base pour le moment.",
    error: "Impossible de charger vos soldes d'actions. Réessayez plus tard.",
    holdings: "Vos soldes d'actions (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Chargement des soldes d'actions…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} sans cours",
    portfolioValue: "Portfolio value",
    premium: {
      above:
        "Sur Base, il s'échange {percent} au-dessus de la valeur de l'action",
      below:
        "Sur Base, il s'échange {percent} en dessous de la valeur de l'action",
      hint: "Compare le prix auquel le token s'échange sur Base avec le prix de l'action elle-même.",
      inLine: "Sur Base, il s'échange au niveau de la valeur de l'action"
    },
    pricing: "Prix en attente…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Plage du jour",
      liquidity: "Liquidité du pool sur Base",
      previousClose: "Clôture précédente",
      source:
        "Données de l'action : Yahoo Finance. Données du pool : GeckoTerminal.",
      title: "Chiffres clés",
      volume: "Volume 24 h sur Base",
      yearRange: "Plage sur 52 semaines"
    },

    whatIf: {
      amountAria: "Montant",
      note: "D'après les cours passés. Aucune promesse pour l'avenir.",
      pickAria: "Choisissez une entreprise",
      sentence:
        "Si vous aviez mis {amount} dans {name} {period}, vous auriez aujourd'hui",
      share: "Partager",
      title: "Et si vous aviez acheté ?"
    }
  },
  stockLoan: {
    add: "Ajouter",
    addAmount: "Ajouter {amount} {symbol}",
    addHint: "L'ajouter élargit votre marge de sécurité",
    borrowNeedsMore: "Ajoutez d’abord une garantie",
    borrowTab: "Emprunter",
    cardFigure: "Contre vos actions, jusqu’à",
    cardInvite:
      "Mettez l’une de ces actions en garantie et recevez jusqu’à {percent} de sa valeur en USDC. L’action reste à vous.",
    cardRate: "{percent} d’intérêts par an",
    changed:
      "Les prix ou les conditions viennent de changer. Vérifiez à nouveau le montant.",
    collateral: "Votre garantie",
    collateralAdded: "Garantie ajoutée",
    collateralKept:
      "Les actions en garantie ne peuvent pas être vendues, mais elles comptent toujours dans le portefeuille.",
    collateralNote: "{amount} en garantie",
    collateralRemoved: "Les actions sont de retour dans votre portefeuille",
    collateralTab: "Garantie",
    collateralTag: "en garantie",
    connect: "Connectez un portefeuille pour continuer.",
    done: "Terminé",
    filter: "Acceptées en garantie",
    freeInPool: "Disponible dans la réserve",
    getUsdc: "Obtenir {amount} USDC",
    getUsdcIdle: "Obtenir des USDC",
    howCollateral:
      "Vous mettez votre action en garantie. Elle reste à vous et compte toujours dans votre portefeuille.",
    howRepay:
      "Remboursez quand vous voulez, sans échéance. Votre action revient une fois le prêt soldé.",
    howRisk:
      "Hey vous garde dans une limite sûre : rien n’est vendu tant que votre action n’a pas perdu environ un tiers de sa valeur. En dessous, une partie est vendue pour couvrir le prêt.",
    howUsdc:
      "Les USDC arrivent dans votre portefeuille en quelques secondes. Le taux est de {percent} par an et peut changer.",
    inWallet: "{amount} dans votre portefeuille",
    keepsShares: "Reste à vous",
    lendAmount: "Déposer {amount} USDC",
    lendBalance: "Vos USDC prêtés",
    lendDone: "USDC déposés",
    lendNote:
      "Vos USDC sont prêtés à ceux qui déposent des actions en garantie. Pour les reprendre, il faut des USDC disponibles dans la réserve.",
    lendOffer: "Faites fructifier vos USDC",
    lendPowered: "Vos USDC sont déposés sur Aave V4.",
    lendRate: "{percent} par an",
    lendTab: "Déposer",
    loan: "Votre prêt en USDC",
    loanLeft: "Reste à payer",
    lockedEmpty: "Il ne reste plus d'USDC à emprunter pour le moment",
    lockedFull: "Le plafond de garantie est atteint",
    lockedPaused: "En pause pour le moment",
    manageCollateral: "Gérer la garantie",
    marketUnavailable: "Impossible de charger les conditions du prêt.",
    needBody:
      "Une fois l’action achetée, mettez-la en garantie ici et recevez jusqu’à {percent} de sa valeur en USDC. Elle reste à vous.",
    needMore: "Il vous faut un peu plus de {symbol}",
    needOne: "Il vous faut d’abord l’une de ces actions",
    needStock: "Il vous faut d’abord des {symbol}",
    netValue: "Une fois le prêt déduit {value}",
    noDebt: "Aucune dette",
    noDueDate: "Sans échéance",
    notCollateral: "Non utilisé en garantie",
    noteBody: "Jusqu’à {percent} de sa valeur en USDC, sans vendre",
    noteTitle: "Acceptée en garantie",
    nothingToAdd: "Vous n'avez pas d'autre action acceptée en garantie.",
    offer: "Obtenir des USDC sans vendre",
    overLimit: "La limite sûre est de {value} USDC.",
    payAmount: "Payer {amount} USDC",
    payIdle: "Rembourser",
    payOff: "Rembourser tout le prêt",
    penalty: "Pénalité en cas de vente",
    pickAmount: "Choisissez un montant",
    pickHint:
      "Une fois le montant choisi, vous verrez ici de combien le cours peut baisser.",
    powered: "Le prêt vient d'Aave V4.",
    priceFrozen:
      "La Bourse est fermée et ouvre {time}. Le cours peut bondir à ce moment-là, gardez donc de la marge.",
    putUp: "Mettre en garantie",
    readError:
      "Vos actions en garantie n'ont pas pu être lues, elles manquent donc ici.",
    receivedTitle: "Les USDC sont dans votre portefeuille",
    removable: "Jusqu'à {amount} retirables",
    remove: "Retirer",
    removeAmount: "Retirer {amount} {symbol}",
    repaid: "Paiement reçu",
    repaidAll: "Votre prêt est remboursé",
    repayTab: "Rembourser",
    returned: "De retour dans votre portefeuille",
    safety: "Marge de sécurité",
    safetyFixAdd:
      "Payez {usdc} USDC ou ajoutez {amount} {symbol} pour être de nouveau en sécurité.",
    safetyFixPay: "Payez {usdc} USDC pour être de nouveau en sécurité.",
    salePrice: "Prix de vente",
    saleValue: "Valeur de vente",
    sellLocked:
      "{amount} de vos parts sont en garantie. Retirez-les d'abord pour les vendre.",
    stateRisk: "À risque",
    stateSafe: "Sûr",
    stateWarn: "Attention",
    stepApprove: "Autoriser",
    stepBorrow: "Obtenir des USDC",
    stepCollateral: "Déposer la garantie",
    stepDone: "Terminé",
    stepFailed:
      "Cette étape n'a pas abouti. Vous pouvez réessayer sans risque.",
    stepLend: "Déposer des USDC",
    stepRepay: "Rembourser",
    stepUnlend: "Retirer des USDC",
    stepWithdraw: "Reprendre les actions",
    tabsAria: "Opération sur le prêt",
    takeBack: "Reprendre mes actions",
    takeBackHint: "Toute la garantie, une fois le prêt remboursé",
    today: "Aujourd'hui",
    unlendAmount: "Retirer {amount} USDC",
    unlendDone: "Les USDC sont de retour dans votre portefeuille",
    unlendTab: "Retirer",
    upTo: "Jusqu'à {value}",
    useOther: "Utiliser {symbol} à la place",
    willSell:
      "Si {symbol} baisse de {percent}, une partie de vos actions est vendue pour couvrir le prêt.",
    willSellAll:
      "Si votre garantie perd {percent} au total, une partie est vendue pour couvrir le prêt.",
    yearlyInterest: "Intérêt annuel",
    yearlyInterestVariable: "Intérêt annuel (variable)",
    yearlyYield: "Rendement annuel (variable)",
    youDeposit: "Vous déposez",
    youPay: "Vous payez",
    youWithdraw: "Vous retirez"
  },
  tokenizedStock: {
    buy: "Acheter {symbol}",
    cardAria: "Carte d'action tokenisée {symbol}",
    cardsLabel: "Cartes d'actions dans cette publication",
    chartLoading: "Chargement du graphique de prix.",
    chartSummary: "Graphique du prix de {symbol} sur {range}, de {from} à {to}",
    chartUnavailable:
      "Il n'y a pas encore d'historique de prix pour cette action.",
    complianceLink: "En savoir plus",
    disclaimer: "Non proposé aux personnes des États-Unis (Regulation S).",
    lastClose: "Marché fermé · dernière clôture {time}",
    priceUnavailable: "Pas encore de prix",
    priceUnavailableBody:
      "Aucun prix n'a encore été publié pour {name}. Il s'affichera ici dès qu'il y en aura un.",
    range: {
      "1D": "1 jour",
      "1M": "1 mois",
      "1Y": "1 an",
      "5D": "5 jours",
      "5Y": "5 ans",
      "6M": "6 mois",
      MAX: "Max",
      YTD: "Depuis le début de l’année"
    },
    rangeAria: "Période du graphique",
    sell: "Vendre",
    staleNotice: "Ce prix n'est peut-être pas à jour.",
    totalSupply: "Offre totale {value}",
    trade: {
      addFunds: "Ajouter des {symbol}",
      approvalDoneSwapFailed:
        "L'approbation a réussi, mais pas l'échange. Tu peux réessayer sans risque.",
      balanceLabel: "Solde {value} {symbol}",
      balanceUnavailable: "Solde indisponible",
      bestQuoteLabel: "Meilleure offre",
      buyAria: "Acheter {symbol} dans Hey sur Base",
      buyTab: "Acheter",
      cashAssetAria: "Actif pour payer ou recevoir",
      confirmInWallet:
        "Confirme dans ton portefeuille. Cela peut prendre un moment.",
      connectWallet: "Connecter le portefeuille",
      fundingLink: "Ajouter des fonds sur Base",
      insufficientGas:
        "Gardez un peu d'ETH sur Base pour payer les frais de réseau.",
      insufficientToken: "Pas assez de {symbol} sur Base.",
      maxButton: "Max",
      noPriceShort: "Prix en attente",
      priceImpactLabel: "Impact sur le prix",
      progressLabel: "Progression de l'opération",
      quickAmountsAria: "Montants rapides",
      quoteFailed:
        "Aucun prix disponible pour ce montant. Essayez un montant plus petit.",
      quoteNoLiquidity:
        "Cette action ne peut pas encore être achetée ni vendue sur Base.",
      receiptTitle: "Opération confirmée",
      receiveValueUsd: "≈ {value}",
      sellAria: "Vendre {symbol} dans Hey sur Base",
      sellTab: "Vendre",
      shallowPoolNotice:
        "Cette action s'échange peu sur Base : la transaction s'exécute à {percent} du prix du marché. Tu reçois le montant affiché ci-dessus.",
      shareTrade: "Partager",
      sideAria: "Sens de l'opération",
      tradingUnavailable: "Le trading est indisponible pour le moment.",
      tradingUnavailableShort: "Indisponible",
      transfersPaused: "Le trading de cette action est suspendu.",
      transfersPausedShort: "Suspendu",
      unitPriceLabel: "Prix",
      viewTransaction: "Transaction",
      waitingForPrice:
        "L'achat et la vente s'activent automatiquement dès qu'un prix est publié.",
      youPay: "Vous payez",
      youReceive: "Vous recevez"
    },
    updatedAt: "Dernière mise à jour {time}"
  },
  wallet: {
    activity: {
      empty:
        "Aucun paiement pour l’instant. Votre première publication peut tout changer.",
      loadError: "Impossible de charger les revenus. Réessaie plus tard.",
      loadMore: "Voir les jours précédents",
      retry: "Réessayer",
      viewOnExplorer: "Voir sur l'explorateur"
    },
    addressCopied: "Adresse Lens copiée",
    addressCopyFailed: "Impossible de copier l'adresse",
    balance: "Solde",
    bridge: "Pont",
    bridgeNote: "Autres réseaux",
    copyAddressLabel: "Copier l'adresse du compte Lens",
    deposit: {
      title: "Dépôt"
    },
    depositNote: "Ajouter des fonds",
    earnings: "Vos gains",
    earningsNote:
      "Vous gagnez quand on aime, commente et partage vos publications.",
    lastWeek: "7 derniers jours",
    lensAccount: "Compte Lens",
    lensOnly: "N’y envoyez des fonds que sur le réseau Lens.",
    notLoggedIn: {
      pageTitle: "Portefeuille"
    },
    paymentCount: "{count} paiements",
    paymentCountOne: "{count} paiement",
    payments: "Paiements",
    showAllPayments: "Voir les {count}",
    stocksNote: "Achetez, vendez, empruntez contre elles",
    title: "Portefeuille",
    withdraw: {
      amountExceedsBalance:
        "Le montant dépasse le solde disponible du compte Lens",
      available: "Disponible : {amount} {symbol}",
      connectOwnerHint: "Connectez le portefeuille propriétaire du compte Lens",
      insufficientFunds: "Solde Lens insuffisant",
      kept: "Gardé pour les frais de réseau",
      title: "Retrait",
      withdrawalFailed: "Retrait impossible",
      withdrawalSuccessful: "Retrait effectué"
    },
    withdrawNote: "Vers votre wallet"
  },
  webPush: {
    dismiss: "Fermer",
    enable: "Activer les notifications",
    enabling: "Activation…",
    notNow: "Pas maintenant",
    promptBody:
      "Souhaites-tu recevoir des notifications pour les mentions J’aime, commentaires, abonnements et pourboires quand Hey est fermé ?",
    promptTitle: "Activer les notifications ?"
  }
};

export default fr;
