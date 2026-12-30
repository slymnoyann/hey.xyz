import type en from "./en";

const es: typeof en = {
  account: {
    accountOfAria: "Cuenta de {name}",
    blockedByMe: "Has bloqueado a {username}",
    blockedMe: "{username} te ha bloqueado",
    deleted: "Cuenta eliminada",
    deletedAccountName: "Cuenta eliminada",
    editAccount: "Editar cuenta",
    editAccountShort: "Editar cuenta",
    feed: {
      collected: "Collected",
      emptyCollected: "hasn't collected anything yet!",
      emptyFeed: "has nothing in their feed yet!",
      emptyMedia: "has no media yet!",
      emptyReplies: "hasn't replied yet!",
      failedToLoad: "Failed to load account feed",
      feed: "Feed",
      guestFeed: {
        followTitle: "Únete a Hey para seguir a @{name}",
        message: "Síguela para ver sus nuevas publicaciones en tu feed.",
        title: "Publicaciones"
      },
      media: "Media",
      pinned: "Pinned",
      replies: "Replies",
      searchAria: "Buscar publicaciones de esta cuenta",
      searchEmpty: "No hay publicaciones que coincidan con",
      searchPlaceholder: "Buscar publicaciones"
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
      threeNamesWithMore: "{name0}, {name1}, {name2} y {count} más",
      twoNames: "{name0} and {name1}"
    },
    following: "Following",
    followingShort: "Siguiendo",
    followShort: "Seguir",
    followsYou: "Follows you",
    foundedCommunities: {
      title: "Comunidades fundadas"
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
    otherLensAccounts: "Otras cuentas de Lens",
    pageTitle: "{name} ({username}) • Hey",
    post: "Post",
    posts: "Posts",
    premiumUpgrade: "Mejorar",
    sendGiftUltra: "Enviar Ultra de regalo",
    shortcutsTitle: "Account",
    socialPayment: {
      and: "y",
      breakdownActionHub: "Action Hub",
      breakdownHeading: "On-chain breakdown",
      breakdownNote:
        "Total is Action Hub plus Post Rule. Each paid interaction should settle through one path; if both rows are non-zero, compare them against visible comments, reposts, and quotes.",
      breakdownPostRule: "Post Rule",
      breakdownTotal: "Total",
      close: "Cerrar",
      comments: "comentarios",
      detailsIntro:
        "Estos saldos se acumulan en la blockchain cuando otros usan acciones pagadas en ese contenido, como",
      detailsOutro:
        ", según la configuración de la aplicación. Las cifras se leen del protocolo y son informativas; no representan fondos en tu billetera conectada.",
      openEarningsAria: "Abrir explicación de ganancias de pago social",
      openPostEarningsAria:
        "Abrir explicación de ganancias de pago social para esta publicación",
      postSummaryOther:
        "El autor de esta publicación ha acumulado {amount} de tarifas de pago social por esta publicación en Hey.",
      postSummaryOwner:
        "Has ganado {amount} en esta publicación por tarifas de pago social en Hey.",
      quotes: "publicaciones citadas",
      reposts: "republicaciones (mirrors)",
      summaryOther:
        "Esta cuenta ha ganado un total de {amount} en Hey por tarifas de pago social vinculadas a sus publicaciones.",
      summaryOwner:
        "Has ganado un total de {amount} en Hey por tarifas de pago social vinculadas a tus publicaciones.",
      title: "Ganancias de pago social",
      tooltip:
        "Total {symbol} de tarifas de pago social ({amount}). Haz clic para más detalles."
    },
    superFollowShort: "Super seguir",
    unfollow: "Dejar de seguir",
    unfollowShort: "Dejar de seguir",
    viewCover: "Ver foto de portada"
  },
  auth: {
    changeWallet: "Change wallet",
    chooseAccountDescription:
      "Puedes cambiar de cuenta más tarde desde el menú del perfil.",
    chooseAccountTitle: "¿Con qué cuenta quieres iniciar sesión?",
    connectWalletDescription:
      "Connect with our wallet provider to access your account.",
    errorBoundaryClose: "Close",
    errorBoundaryTitle: "Login hit a snag",
    guestIntent: {
      bookmarkTitle: "Únete a Hey para guardar esta publicación",
      commentTitle: "Únete a Hey para responder a esta publicación",
      followTitle: "Únete a Hey para seguir a @{name}",
      likeTitle: "Únete a Hey para dar me gusta a esta publicación",
      postTitle: "Únete a Hey para publicar",
      quoteTitle: "Únete a Hey para citar esta publicación",
      repostTitle: "Únete a Hey para repostear esto",
      tipTitle: "Únete a Hey para enviar una propina",
      willFinish: "Inicia sesión y lo terminamos por ti."
    },
    loadingAccounts: "Loading accounts managed by you…",
    loginTitle: "Login to Hey.",
    signMessageDescription:
      "Hey uses this signature to verify that you're the owner of this address.",
    signMessageTitle: "Please sign the message.",
    signup: {
      alreadyHaveAccount: "¿Ya tienes una cuenta? Inicia sesión",
      available: "You're in luck - it's available!",
      availableHandle: "@lens/{handle} puede ser tuyo",
      backToUsername: "Back to username",
      checking: "Comprobando…",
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
      requirements:
        "Gratis · Necesitas una billetera · Aproximadamente un minuto",
      stepDone: "Listo",
      stepUsername: "Nombre de usuario",
      stepWallet: "Billetera",
      submit: "Signup",
      successDescription:
        "Welcome to Hey! Start sharing posts and connecting with others.",
      successEmojiAlt: "Dizzy emoji",
      successTitle: "Waaa-hey! You got your account!",
      suggestionsTitle: "Prueba uno de estos:",
      unavailable: "Username not available!",
      usernameLabel: "Username",
      usernamePlaceholder: "username",
      usernameRules:
        "{min}–{max} caracteres, minúsculas, números y guiones bajos",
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
      cancelRequest: "Cancelar",
      confirmBody:
        "Después de aprobar, vuelve a Hey. El resto se completa solo.",
      confirmTitle: "Confirma en {name}",
      metaMaskBrowser: "Abrir en el navegador de MetaMask",
      mobileGuide: "Approve in your wallet app, then return here.",
      openApp: "Abrir {name}",
      sendingTitle: "Enviando la solicitud a tu cartera…",
      walletApp: "cartera",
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
      breadcrumb: "Ruta de navegación",
      clearSearch: "Clear search",
      close: "Close",
      createPostHint: "Abre el editor de publicaciones",
      dismiss: "Descartar",
      imageCredit: "Crédito de la imagen",
      imagePosition: "{current} de {total}",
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
      superFollow: "Super seguir",

      tip: "Tip",
      toggle: "Toggle",
      unmute: "Unmute",
      volume: "Volume"
    },
    attachmentAlt: "Post attachment",
    brandLogoAlt: "Logo",
    clipboardUnavailable:
      "El portapapeles no está disponible en este navegador",
    conjunction: {
      and: "and"
    },
    copyFailed: "No se pudo copiar",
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
      appNeedsRefresh: "Algo falló en esta página. Actualiza para continuar.",
      chainSerializerUnavailable:
        "Serializador de transacciones de cadena no disponible",
      checkConnection: "Comprueba tu conexión e inténtalo de nuevo.",
      gmNotSupportedOnNetwork: "GM no está disponible en esta red.",
      insufficientFunds: "Insufficient funds",
      invalidAddress: "Introduce una dirección de cartera válida.",
      invalidSessionSigner: "Dirección de firmante de sesión no válida",
      signlessSessionMissing:
        "Falta la clave de publicación silenciosa. Completa la configuración para continuar.",
      signlessSessionNotRegistered:
        "La clave de publicación silenciosa no está registrada como administrador de cuenta.",
      signlessSessionUnhealthy:
        "La publicación silenciosa no está completamente configurada. Completa la configuración para continuar.",
      signWallet: "Please sign in your wallet.",
      somethingWentWrong: "Something went wrong!",
      temporaryServerError:
        "El servicio no está disponible temporalmente. Inténtalo de nuevo en un momento.",
      transactionFailed: "Transaction failed",
      unsupportedChain: "Cadena no compatible",
      uploadToIpfsFailed: "Error al subir a IPFS",
      walletAccountRequired: "Se requiere cuenta de wallet",
      walletNotConnected: "Wallet no conectada"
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
        "Hey es una app de redes sociales descentralizada donde los usuarios publican, interactúan y ganan con pagos sociales en un grafo social onchain sin permisos.",
      defaultTitle: "Hey - Redes sociales descentralizadas"
    },
    network: {
      backOnline: "De nuevo en línea. Actualizando…",
      offline:
        "Estás sin conexión. Los feeds se actualizarán cuando vuelva la conexión."
    },
    reels: {
      backToStart: "Volver al inicio",
      commentsTitle: "Comentarios",
      hideControls: "Ocultar controles",
      loadingMore: "Cargando más…",
      loadMoreComments: "Cargar más comentarios",
      open: "Abrir reels",
      playbackSpeed: "Velocidad de reproducción",
      resetZoom: "Restablecer",
      showControls: "Mostrar controles",
      swipeUpHint: "Desliza hacia arriba para el siguiente",
      title: "Reels",
      unmute: "Activar sonido",
      videoLoadFailed: "No se pudo cargar el vídeo",
      writeReply: "Escribe una respuesta…"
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
        "Mantén esta pestaña abierta. Espera un momento y toca Reintentar.",
      noActiveConnection: "No se encontró una conexión de billetera activa.",
      socialPaymentDisconnected:
        "No se pudo completar el paso de la tarifa. Inténtalo de nuevo."
    },
    websiteAlt: "Website",
    xLogoAlt: "X Logo"
  },
  connect: {
    description: "Descubre miembros a los que seguir.",
    empty:
      "You are already following everyone we recommend, or no suggestions are available right now.",
    loadFailed: "Failed to load connect suggestions",
    sectionEnterprise: "Enterprise members",
    sectionPro: "Pro members"
  },
  embedPage: {
    codeCopied: "¡Código de inserción copiado!",
    codeHeading: "Código de inserción",
    copyCode: "Copiar código",
    intro:
      "Inserta publicaciones públicas de Hey en tu sitio con un widget ligero. Pega un enlace de publicación abajo para previsualizarla, o copia el código desde el menú Compartir de cualquier publicación.",
    linkDefaultHint:
      "Aún no hay enlace: se muestra la publicación de ejemplo predeterminada.",
    linkHeading: "Enlace de la publicación",
    linkInvalid: "Pega un enlace válido de publicación de hey.xyz.",
    linkLabel: "URL de publicación de Hey",
    linkPlaceholder: "https://hey.xyz/posts/…",
    note: "Solo se pueden insertar publicaciones públicas y sin restricciones. Las eliminadas o solo para seguidores muestran un estado no disponible.",
    pageTitle: "Insertar publicaciones",
    previewHeading: "Vista previa",
    title: "Insertar publicaciones"
  },
  experience: {
    authors: "Autores en 7 días",
    checkStatus: "Consultar estado",
    dailyIncluded:
      "Los HP diarios cobrados cuentan. El séptimo sello añade 7 HP una vez, también para Ultra.",
    discuss: "Explorar",
    eligible:
      "Los {rank} mejores miembros activos ({tiers}) por HP reciben GHO.",
    finished: "Finalizado",
    hpSplit:
      "Tareas +{earned} HP · Cobrados {taskHp} HP · Disponibles {claimable} HP",
    interests: "Elige hasta 3 intereses",
    invalidSlippage: "Introduce más del 0 y menos del 100 % (máx. 2 decimales)",
    joinHint: "Inicia sesión, revisa las reglas y confirma tu participación.",
    latest: "Última actividad",
    skip: "Omitir",
    today: "Hoy +{total} HP",
    tomorrowCap: "Mañana hasta {max} HP en tareas",
    unconfirmed: "Sin confirmar. Comprueba el estado antes de volver a enviar."
  },
  footer: {
    developer: "Desarrollador",
    embed: "Insertar",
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
      changePhoto: "Cambiar foto de la comunidad",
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
      dismiss: "Descartar",
      title: "Únete a Hey"
    },
    composer: {
      cta: "Únete a Hey",
      description: "Comparte lo que piensas, da me gusta y responde.",
      title: "¿Qué está pasando?"
    },
    connectPrompt:
      "Descubre a quién seguir. Toca Seguir para unirte a Hey y empezar tu feed.",
    followProfile: "Únete a Hey para seguir a @{name}",
    join: {
      description: "Da me gusta, responde y gana GHO con tus publicaciones.",
      login: "Iniciar sesión",
      signup: "Crear cuenta",
      title: "Únete a Hey"
    },
    loggedOut: "Has cerrado sesión.",
    replyPrompt: "Inicia sesión para responder",
    walls: {
      analytics: {
        points:
          "Mira cuántas veces se ven tus publicaciones · Encuentra tu mejor día y hora · Sigue tu interacción",
        title: "Únete a Hey para ver tus estadísticas"
      },
      bookmarks: {
        points:
          "Guarda publicaciones para después · Mantenlas privadas · Léelas en cualquier dispositivo",
        title: "Únete a Hey para ver tus guardados"
      },
      groups: {
        points:
          "Ten tus comunidades juntas · Publica para los miembros · Gestiona tu grupo",
        title: "Únete a Hey para ver tus comunidades"
      },
      notifications: {
        points:
          "Mira quién dio me gusta y respondió · Sigue de vuelta a nuevos seguidores · No te pierdas ninguna propina",
        title: "Únete a Hey para ver tus notificaciones"
      },
      settings: {
        points:
          "Controla quién puede responder · Silencia palabras y cuentas · Gestiona tu billetera",
        title: "Únete a Hey para abrir tus ajustes"
      },
      wallet: {
        points:
          "Consulta tu saldo GHO · Sigue tus ganancias · Deposita y retira",
        title: "Únete a Hey para abrir tu billetera"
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
        none: "Sin aviso",
        noneDescription: "Mostrar esta publicación con normalidad en los feeds",
        nsfw: "NSFW",
        nsfwDescription: "Contenido para adultos o no apto para el trabajo",
        sensitive: "Sensible",
        sensitiveDescription: "Material angustioso o sensible",
        spoiler: "Spoiler",
        spoilerDescription: "Revela detalles de la trama o sorpresas",
        title: "Aviso de contenido",
        toolbar: "Aviso de contenido"
      },
      createPost: "Create post",
      discard: "Discard",
      discardMessage: "Your draft will be lost.",
      discardTitle: "Discard post?",
      draftSaved: "Borrador guardado",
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
        toggle: "Formato de texto"
      },
      gif: "GIF",
      gifEmpty: "No se encontraron GIF",
      gifError: "No se pudieron cargar los GIF",
      gifPopular: "Populares",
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
        thread: "Hilo",
        title: "Mention someone"
      },
      myProfile: "My profile",
      noMatchingCommunities: "No matching communities",
      onchainGm: {
        confirming: "Confirmando…",
        countdownHoursMinutes: "{hours} h {minutes} min",
        countdownMinutes: "{minutes} min",
        deploy: "Desplegar",
        deployConfirmed: "Transacción de deploy confirmada.",
        deployOnly: "Solo desplegar",
        deployOnNetwork: "Desplegar en {network}",
        deployOnNetworkAria: "Desplegar en {network}",
        empty: "No networks found",
        gmConfirmed: "Transacción GM confirmada.",
        gmInCountdown: "GM en {countdown}",
        gmOnNetwork: "GM en {network}",
        menuLabel: "Tarjeta GM",
        networkLogoAlt: "Logo de {network}",
        nextGmIn: "Próximo GM en {countdown}",
        notSupportedOnNetwork: "GM no está disponible en esta red.",
        poweredBy: "Con tecnología de OnchainGM",
        ready: "Listo",
        sayGm: "GM",
        sayGmOnNetworkAria: "Decir GM en {network}",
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
        toolbar: "Opciones de la publicación"
      },
      postTo: "Post to",
      postToHint: "Choose a community or your profile before posting.",
      quote: "Quote",
      quoteInsteadAction: "Citar en su lugar",
      quoteInsteadHint: "Un comentario no puede citar una publicación",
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
      saveDraft: "Guardar borrador",
      saveDraftFailed:
        "No se pudo guardar el borrador. Copia tu texto antes de cerrar.",
      saveDraftMediaMessage:
        "Tu texto estará aquí cuando vuelvas. Las fotos, los vídeos y otros extras no se guardan.",
      saveDraftMessage:
        "Tu texto estará aquí cuando vuelvas. Los extras, como las encuestas, no se guardan.",
      saveDraftTitle: "¿Guardar borrador?",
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
        empty: "No hay acciones coincidentes",
        error: "No se pudieron cargar las acciones",
        hint: "Elige una acción para añadir su tarjeta a tu publicación",
        search: "Buscar acciones…",
        title: "Añadir una acción",
        toolbar: "Añadir acción"
      },
      thumbnail: {
        emptyHint: "Upload a thumbnail to continue.",
        generateFailed: "Failed to generate video thumbnails",
        title: "Choose Thumbnail",
        upload: "Upload",
        uploadFailed: "Failed to upload thumbnail"
      },
      toolbarAria: "Barra de herramientas de publicación",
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
      allPostsShort: "Todas las publicaciones",
      caughtUpDiscoverAccounts: "Discover accounts",
      caughtUpExploreHighlights: "Explore highlights",
      caughtUpGroupSuggestions: "Community suggestions",
      caughtUpSubtitle: "Check back later for more",
      caughtUpTitle: "You're all caught up",
      commentBurstLabel: "{name} made {count} comments",
      commentOwnThreadLabel: "{name} commented {count} times on their post",
      commentReplyContext: "Replied to {name}",
      duplicateContentExpandAria:
        "Mostrar otras cuentas que compartieron la misma actualización",
      duplicateContentShared: "compartieron la misma actualización",
      duplicateContentShowLess: "Mostrar menos",
      duplicateContentShowMore: "+{count} más",
      emptyAllPostsMessage: "No posts from your communities yet.",
      emptyFollowingCta: "Discover accounts",
      emptyFollowingMessage: "Follow people to see their posts in your feed.",
      emptyHighlightsMessage: "No trending posts right now.",
      emptyNoJoinedGroupsCta: "Browse communities",
      emptyPinnedAllPostsMessage: "Aún no hay publicaciones.",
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
      highlightsShort: "Descubrir",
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
      pinnedAllPosts: "Todas las publicaciones",
      pinnedAllPostsAria:
        "Mostrar todas las publicaciones de Hey en la barra del feed de inicio",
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
        title: "Únete a una comunidad que te interese y crea tu propio feed",
        titleJoined: "Comunidades a las que te uniste"
      },
      swipeTabsHint: "Swipe left or right to switch tabs",
      tabsAriaLabel: "Home feed filters",
      viewAllComments: "View all comments"
    },
    firstSteps: {
      addPhoto: "Añadir foto",
      allDone: "¡Todo listo!",
      allDoneBody: "Tu feed de inicio está listo. ¡Disfruta Hey!",
      continue: "Continuar",
      dismiss: "Ocultar primeros pasos",
      done: "Hecho",
      firstPost: "Comparte tu primera publicación",
      follow: "Sigue a 3 personas",
      goToFeed: "Ir a mi feed",
      joinGroup: "Únete a una comunidad",
      profile: "Añade una foto de perfil y una bio",
      subtitle: "Unos pasos para que tu inicio sea tuyo.",
      title: "Primeros pasos en Hey"
    },
    guestFeed: {
      message: "Da me gusta, responde y empieza a ganar.",
      title: "Únete a Hey"
    },
    hero: {
      subtitle:
        "Hey es una plataforma de redes sociales descentralizada y sin permisos.",
      subtitleSecond: "Empieza a ganar con tu contenido de inmediato.",
      title: "Bienvenido a Hey"
    },
    highlightsListUpdated: "List updated",
    highlightsListUpdatedShowAria: "Show updated highlights",
    loadingNewPosts: "Cargando nuevas publicaciones",
    newPostsCapped: "50+ new posts",
    newPostsMax: "99+ publicaciones nuevas",
    newPostsPlural: "{count} publicaciones nuevas",
    newPostsShowAria: "Mostrar {label}",
    newPostsSingular: "1 publicación nueva",
    noPostsFound: "¡No se encontraron publicaciones!",
    noPostsYet: "¡Aún no hay publicaciones!",
    pullToRefresh: {
      pull: "Desliza para actualizar",
      refreshing: "Actualizando…"
    },
    socialPaymentFeeCheckUnavailable:
      "La verificación de comisiones de pago social no está disponible temporalmente. Inténtalo de nuevo en un momento.",
    socialPaymentFeeFilterUnavailable:
      "No pudimos verificar las comisiones de pago social en cadena. Las publicaciones y comentarios permanecen ocultos hasta que haya conexión con la cadena.",
    suggested: {
      empty: "Nada que sugerir"
    }
  },
  installApp: {
    action: "Instalar app",
    gotIt: "Entendido",
    stepAdd: "Elige «Añadir a pantalla de inicio» y abre Hey desde ahí",
    stepMenu: "Abre el menú del navegador",
    stepShare: "Toca el icono Compartir del navegador",
    stepsSubtitle: "Dos toques y Hey estará junto a tus otras apps.",
    stepsTitle: "Añadir a pantalla de inicio",
    subtitle: "Más rápido y fluido, desde tu pantalla de inicio.",
    title: "Instala Hey en tu teléfono"
  },
  language: {
    chinese: "Chino",
    description: "Elige el idioma que quieres usar en Hey.",
    english: "Inglés",
    french: "Francés",
    german: "Alemán",
    indonesian: "Indonesio",
    japanese: "Japonés",
    malay: "Malayo",
    russian: "Ruso",
    spanish: "Español",
    tamil: "Tamil",
    title: "Idioma",
    translation: {
      autoTranslate: "Traducir publicaciones automáticamente",
      autoTranslateHint:
        "Traduce automáticamente las publicaciones en otros idiomas en tu feed.",
      neverTranslateFrom: "Nunca traducir desde",
      neverTranslateFromHint:
        "Mantén siempre sin traducir las publicaciones del idioma seleccionado.",
      off: "Desactivado",
      skipKnownLanguages: "Omitir los idiomas de mi navegador",
      skipKnownLanguagesHint:
        "Omite la traducción automática para los idiomas de tu navegador.",
      title: "Traducción de publicaciones"
    },
    turkish: "Turco",
    ukrainian: "Ucraniano",
    vietnamese: "Vietnamita"
  },
  lifi: {
    allChains: "Todas las redes",
    approving: "Permite que esta ruta use tu {symbol}. Todavía no sale nada.",
    arrivedNotice: "Tu transferencia ha llegado",
    back: "Atrás",
    balance: "Saldo {amount}",
    balanceFailed: "Saldo no disponible",
    basePageDescription:
      "Base: el puente y el intercambio cambian ETH por USDC en Base, con una cotización en vivo de Hey antes de confirmar.",
    bestOf: "la mejor de {count}",
    carriers: "¿A quién se pregunta?",
    carriersHint:
      "A los que apagues no se les pide precio. Cuantos más haya, mejor será el precio.",
    checkAmount: "Revisa el importe",
    checkRecipient: "Revisa el destinatario",
    checkWallet: "Sale en cuanto lo confirmes.",
    completedNote: "Tu dinero ya está ahí.",
    connectWallet: "Conectar billetera",
    cost: "Coste",
    costCarrier: "Comisión del puente",
    costMixed: "Puente y precio",
    costNetwork: "Comisión de red",
    costPrice: "Diferencia de precio",
    custom: "Otro",
    declined: "No se aprobó en la cartera. No se envió nada.",
    duration: "Llega en",
    dustHidden: "{count} saldos pequeños ocultos",
    elsewhere: "En otras redes",
    emptySearch: "Ningún token coincide con esa búsqueda.",
    enterAmount: "Introduce una cantidad",
    exchangeFrom: "¿Qué envías?",
    exchangeTab: "Puente y canje",
    exchangeTo: "¿Qué quieres recibir?",
    factFeeBody:
      "Solo pagas a las redes y a quien lleva el dinero. Ves cuánto es antes de enviar.",
    factFeeTitle: "Hey no cobra comisión",
    factFriendBody:
      "En Lens basta con su nombre de Hey. En otras redes, pega la dirección de su cartera.",
    factFriendTitle: "También para tus amigos",
    factPriceBody:
      "Se pregunta a la vez a LI.FI, Relay, Across y Gas.zip. Primero va quien te deja más.",
    factPriceTitle: "El mejor precio, sin buscarlo",
    factWalletBody:
      "Hey no puede entrar en tu cartera. Nada sale hasta que lo confirmas allí.",
    factWalletTitle: "Solo tú mueves tu dinero",
    failedNote:
      "La transacción no se completó. Mira tu saldo antes de volver a intentarlo.",
    feeFree: "Ninguna",
    from: "Envías",
    gasEach: "Por red",
    gasEmpty: "vacío",
    gasForEach: "{amount} cada una",
    gasIntro:
      "Envía a varias redes a la vez lo que se usa para pagar sus comisiones.",
    gasOut: "ahora no",
    gasReserveRequired:
      "Deja algo de {symbol} para la comisión de red. Puedes enviar hasta {amount}.",
    gasTab: "Gas",
    gasWhere: "¿A qué redes?",
    heyFee: "Comisión de Hey",
    hideBalances: "Ocultar saldos",
    hideDust: "Ocultar saldos pequeños",
    highImpact: "Pierdo {amount} ({percent}) en el camino. Lo acepto.",
    history: "Tus transferencias",
    historyClear: "Borrar historial",
    historyEmpty: "Aún no hay transferencias",
    historyEmptyHint:
      "La primera aparecerá aquí. Podrás seguirla aunque cierres la página.",
    historyNote: "Solo se guarda en este dispositivo.",
    howItWorks: "Cómo funciona",
    indexPageDescription:
      "El puente y el intercambio en Hey envían ETH de Base al token de gas de otra red, incluido GHO en Lens, tras una ruta en vivo.",
    indexPageTitle: "Puente e intercambio de tokens en Hey",
    insufficientCta: "No tienes suficiente {symbol}",
    inYourWallet: "En tu cartera",
    lensBridgeLink: "Abrir el puente de Lens",
    max: "Máx.",
    minimum: "Como mínimo",
    modeLabel: "Modo puente",
    mostTraded: "Los más negociados",
    networkCount: "{count} redes",
    networkHeading: "Puente a {name}",
    networkNotFound: "No hay ninguna red con ese nombre.",
    networkNotFoundDescription:
      "Esta red de puente no está en Hey. Abre el índice y elige una red EVM compatible.",
    networkNotFoundTitle: "Red de puente no encontrada | Hey",
    networkPageDescription:
      "{name}: el puente y el intercambio envían ETH de Base a {symbol}, el token de gas de {name}, por una ruta en vivo de Hey.",
    networkPageTitle: "{name}: puente e intercambio en Hey",
    networks: "Redes",
    networksFailed:
      "No se cargaron las redes. Revisa tu conexión e inténtalo de nuevo.",
    newTransfer: "Nueva transferencia",
    noGas:
      "No tienes {symbol} en {network} para la comisión de red. Si tu cartera no la cubre, no se completará.",
    noRouteHint:
      "Ahora no hay ruta para esto. Prueba otro importe u otro token.",
    noRouteMuted:
      "Ninguno de los activos lo hace. Activa los demás en los ajustes.",
    nothingSent:
      "Parece que nada salió de tu cartera. Échale un vistazo antes de volver a intentarlo.",
    notListed: "¿No está aquí? Escribe su nombre o dirección.",
    otherRecipient:
      "Esto va a otra cartera: {address}. Revísala, no se puede deshacer.",
    ownerRequired:
      "Conecta la billetera dueña de esta cuenta de Lens para usar el puente.",
    ownerRequiredTitle: "Cambia a la cartera del titular",
    pageTitle: "Puente",
    paste: "Pegar",
    personReceived: "{name} ya tiene el dinero.",
    personReceives:
      "Esto va a {address}. Una vez enviado, no se puede recuperar.",
    pin: "Fijar red",
    priceMoved: "El precio cambió. Antes eran {amount}.",
    pricesFailed:
      "No llegaron los precios. Revisa tu conexión e inténtalo de nuevo.",
    quoteAria: "Precio en vivo, se renueva solo",
    quoting: "Buscando el mejor precio…",
    rateLine: "1 {from} = {rate} {to}",
    receive: "Recibes",
    recentlyUsed: "Usados hace poco",
    recipient: "Destinatario",
    recipientAddress: "Dirección de cartera",
    recipientAddressPlaceholder: "Dirección de cartera, empieza por 0x",
    recipientFollowed: "A quienes sigues",
    recipientForget: "Quitar a {name} de la lista",
    recipientHint:
      "Para enviar a un amigo, busca su nombre en Hey o pega una dirección de cartera.",
    recipientHintAddress:
      "Para enviar a un amigo, pega la dirección de su cartera. Los nombres de Hey solo funcionan en Lens.",
    recipientInvalid: "Introduce una dirección válida.",
    recipientIsBurn:
      "Esta dirección no es de nadie. El dinero enviado allí se pierde.",
    recipientIsContract:
      "{address} es un contrato en {network}. No envíes si no sabes que el dinero podrá salir de ahí.",
    recipientIsToken: "Es la dirección de un token, no una cartera.",
    recipientLensOnly:
      "{address} solo puede recibir en Lens. Para {network}, introduce una dirección de cartera.",
    recipientOnConnect: "Se sabrá al conectar tu cartera",
    recipientOwnAccount: "Tu cuenta de Hey · {name}",
    recipientOwnAccountHint: "Para gastar en Hey",
    recipientPlaceholder: "Nombre de Hey o dirección 0x",
    recipientRecent: "Envíos recientes",
    recipientTitle: "¿Quién lo recibe?",
    recipientUnused:
      "{address} nunca se ha usado en {network}. Comprueba que sea la correcta, no se puede deshacer.",
    recipientUse: "Enviar a esta dirección en {network}",
    refreshPrice: "Actualizar el precio",
    refunded: "Tu dinero volvió",
    refundNote: "No se pudo entregar, así que volvió a la cartera de origen.",
    repeat: "Repetir",
    requestCopied: "Enlace copiado. Quien lo abra te enviará a ti.",
    requestLink: "Enlace para que me paguen",
    resetSettings: "Restablecer valores",
    review: "Revisar",
    reviewOnce: "Tu cartera te pedirá que lo confirmes.",
    reviewTwice:
      "Tu cartera puede preguntar dos veces: primero permitir {symbol}, luego confirmar.",
    route: "Ruta",
    routeBest: "Equilibrado",
    routeBestHint:
      "Primero la que más te deja, sin esperas largas por unos céntimos.",
    routeCheap: "Mejor precio",
    routeCheapHint: "Primero va la ruta que te deja más.",
    routeFast: "Más rápido",
    routeFastHint: "Primero va la ruta más rápida. Puede costar un poco más.",
    routeLimit: "Esta ruta lleva como máximo unos {amount} por vez.",
    routeTitle: "¿Qué te importa más?",
    search: "Buscar",
    searchEverywhere: "Buscar en todas las redes",
    searchNetworkPlaceholder: "Buscar redes",
    searchTokenPlaceholder: "Buscar por nombre o dirección",
    selectChain: "Elegir red",
    sendToSelf: "Tu cartera",
    settings: "Ajustes",
    shareTitle: "Comparte tu transferencia",
    showAllNetworks: "Las {count} redes",
    showFewerNetworks: "Mostrar menos",
    slippage: "Cambio de precio permitido",
    slippageAuto: "Auto",
    slippageHigh: "Es mucho. Podrías recibir bastante menos.",
    slippageHint:
      "Si el precio se mueve más de {percent} en tu contra, se cancela.",
    slippageLow: "Es muy ajustado. Puede que no se complete.",
    staleNote:
      "Más de un día sin noticias. El enlace de la transacción muestra su estado.",
    stalledHint: "Tu cartera sigue esperando. Ábrela y busca la solicitud.",
    startBridge: "Enviar {amount} {symbol}",
    startSwap: "Intercambiar",
    stateFailed: "Fallida",
    stateRefunded: "Devuelta",
    stateStale: "Sin noticias",
    statusCompleted: "Ha llegado",
    statusFailed: "No funcionó",
    statusPending: "En camino",
    statusPendingHint: "Puedes salir de esta página. La transferencia sigue.",
    stepSign: "Confirma en tu cartera",
    supportedNetworks: "¿A dónde?",
    swapCompleted: "Intercambio hecho",
    swapDirection: "Cambiar dirección",
    switchAccount: "Cambiar de cuenta",
    switching: "Primero cambia tu cartera a {network}.",
    tagCheapest: "Más barata",
    tokenBack: "Elegir otro",
    tokenDoubt: "Sin verificar",
    tokenFlagged:
      "Una revisión de seguridad considera arriesgado {symbol}. Quizá no puedas volver a venderlo y pierdas tu dinero.",
    tokenFlaggedTitle: "Token arriesgado",
    tokenUnverified:
      "Cualquiera puede usar el nombre {symbol}, y nadie ha verificado este token. Asegúrate de que la dirección sea la del que buscas.",
    tokenUnverifiedTitle: "Token sin verificar",
    tokenUse: "Usar igualmente",
    topUp: "Añadir {amount} de {symbol}",
    topUpHint: "Sin {symbol} allí para comisiones.",
    topUpMissing: "No es posible en esta ruta.",
    topUpRow: "Llega también",
    transaction: "Transacción",
    tryAgain: "Intentar de nuevo",
    unknownToken: "Esta dirección no está en la lista de tokens.",
    unpin: "Quitar fijación",
    useAmount: "Continuar con {amount}",
    viewTransfer: "Ver",
    walletMissing:
      "Esta dirección es una cartera inteligente que no existe en {network}. El dinero enviado allí podría quedar fuera de alcance.",
    walletMissingConsent: "Lo sé. Enviar igualmente.",
    writeCoins: "Escribir la cantidad en tokens",
    writeDollars: "Escribir la cantidad en dólares",
    yourPick: "tu elección"
  },
  messages: {
    accept: "Aceptar",
    attach: "Adjuntar foto o archivo",
    attachmentAfterAccept: "Acepta para verlo",
    attachmentEmpty: "Este archivo está vacío. Elige otro.",
    attachmentOpen: "Abrir adjunto",
    attachmentPreparing: "Preparando…",
    attachmentTapToReceive: "Toca para descargar",
    attachmentTooLarge: "Los archivos pueden pesar hasta 25 MB.",
    block: "Bloquear",
    blockedByMe:
      "Has bloqueado a {name}. Desbloquéalo en su perfil para ver y enviar mensajes.",
    blockedMe: "No puedes enviar mensajes a {name}.",
    cannotSend: "No puedes enviar mensajes en esta conversación por ahora.",
    conversations: "Conversaciones",
    delivered: "Entregado",
    deliveryConnecting: "Conectando con la bandeja de {name}…",
    deliveryWaiting: "Se entregará cuando {name} abra Hey.",
    discard: "Quitar",
    emptyBody:
      "Empieza una conversación con cualquiera en Lens. Tus mensajes van con tu cuenta.",
    emptyTitle: "Aún no hay mensajes",
    failed: "No entregado",
    firstMessageHint:
      "Este es el inicio de vuestra conversación. Tu primer mensaje llega a {name} como solicitud de mensaje.",
    guestPoints:
      "Escribe a cualquiera en Lens · Acepta solicitudes de mensajes · Tu bandeja sigue a tu cuenta",
    guestTitle: "Únete a Hey para ver tus mensajes",
    ignore: "Ignorar",
    loadEarlier: "Cargar mensajes anteriores",
    loadFailed: "No se pudieron cargar los mensajes",
    loading: "Cargando mensajes",
    message: "Mensaje",
    newChat: "Nuevo mensaje",
    newChatPlaceholder: "Busca personas en Lens",
    newMessagesBelow: "Mensajes nuevos",
    noConversations: "Aún no hay conversaciones.",
    noPreview: "Aún no hay mensajes",
    noRequests: "No hay solicitudes de mensajes.",
    notSentRetry: "No enviado · Toca para reintentar",
    placeholderTo: "Escribe a {name}",
    queued: "En cola",
    removeAttachment: "Quitar adjunto",
    request: "Solicitud",
    requestBody: "{name} quiere enviarte mensajes. Acepta para responder.",
    requests: "Solicitudes",
    requestsHint:
      "Aquí aparecen quienes te escriben por primera vez. Acepta para responder o ignora para quitar la solicitud.",
    requestTitle: "Solicitud de mensaje",
    send: "Enviar",
    sending: "Enviando",
    sent: "Enviado",
    signInAgain: "Vuelve a iniciar sesión para abrir tus mensajes.",
    title: "Mensajes",
    tooLong: "Los mensajes pueden tener hasta 4000 caracteres.",
    unread: "No leído",
    unreadCount: "{count} sin leer",
    viewProfile: "Ver perfil"
  },
  navbar: {
    accountMenu: "Menú de cuenta",
    bookmarks: "Marcadores",
    bridge: "Puente",
    closeMenu: "Cerrar menú",
    connect: "Connect",
    createPost: "Crear publicación",
    darkMode: "Modo oscuro",
    groups: "Comunidades",
    home: "Inicio",
    leaderboard: "Clasificación",
    lightMode: "Modo claro",
    login: "Iniciar sesión",
    logout: "Cerrar sesión",
    menu: "Menú",
    notifications: "Notificaciones",
    premium: "Premium",
    profile: "Perfil",
    search: "Buscar",
    settings: "Configuración",
    stock: "Acciones",
    support: "Soporte",
    switchAccount: "Cambiar cuenta",
    switchAccountConnectWallet: "Conecta tu billetera para cambiar de cuenta",
    switchAccountFailedToLoad: "No se pudieron cargar las cuentas",
    switchAccountLoading: "Cargando cuentas",
    switchAccountNoWalletTitle: "No hay billetera conectada",
    wallet: "Billetera",
    yourAccount: "Tu cuenta",
    yourProfile: "Tu perfil"
  },
  notifications: {
    andName: "y {name}",
    andOthers: "y {count} personas más",
    approvedJoinRequest: "aprobó tu solicitud para unirte",
    collectedYour: "coleccionó tu publicación",
    collectedYourMany: "coleccionaron tu publicación",
    commentedOnComment: "comentó tu comentario",
    commentedOnPost: "comentó tu publicación",
    emptyActions: "Aún no hay acciones",
    emptyComments: "Aún no hay comentarios",
    emptyDislikes: "Aún no hay no me gusta",
    emptyInbox: "No tienes notificaciones",
    emptyInboxHint:
      "Aquí aparecerán los me gusta, las respuestas, los nuevos seguidores y las propinas.",
    emptyLikes: "Aún no hay me gusta",
    emptyMentions: "Aún no hay menciones",
    emptyTips: "Aún no hay propinas",
    failedToLoad: "No se pudieron cargar las notificaciones",
    feed: {
      actions: "Acciones",
      all: "Todas",
      allShort: "Todas",
      comments: "Comentarios",
      commentsShort: "Comentarios",
      dislikes: "No me gusta",
      dislikesShort: "No me gusta",
      likes: "Me gusta",
      likesShort: "Me gusta",
      mentions: "Menciones",
      mentionsShort: "Menciones",
      tips: "Propinas",
      tipsShort: "Propinas"
    },
    followed: "te siguió",
    followedMany: "te siguieron",
    followersModal: {
      empty: "No hay seguidores para mostrar",
      title: "Nuevos seguidores"
    },
    likedComment: "dio me gusta a tu comentario",
    likedCommentMany: "dieron me gusta a tu comentario",
    likedYour: "dio me gusta a tu publicación",
    likedYourMany: "dieron me gusta a tu publicación",
    markAllRead: "Marcar todo como leído",
    markRead: "Leído",
    mentionedInComment: "te mencionó en un comentario",
    mentionedInPost: "te mencionó en una publicación",
    openNotification: "Abrir notificación",
    postDeleted: "Esta publicación ha sido eliminada.",
    quotedPost: "citó tu publicación",
    rejectedJoinRequest: "rechazó tu solicitud para unirte",
    repostedYour: "republicó tu publicación",
    repostedYourMany: "republicaron tu publicación",
    selectToPreview: "Selecciona una notificación para previsualizar",
    tippedYou: "te dio propina",
    tippedYour: "dejó propina en tu publicación",
    tippedYourWithAmount:
      "dejó una propina de {amount} {symbol} en tu publicación",
    tippedYouWithAmount: "te envió una propina de {amount} {symbol}",
    today: "Hoy",
    tokenReceived: "Has recibido {amount} {symbol}",
    votedInYourPoll: "votó en tu encuesta",
    votedInYourPollMany: "votaron en tu encuesta",
    yesterday: "Ayer",
    you: "tú"
  },
  post: {
    actions: {
      comment: "Comentar",
      commentsCount: "{count} comentarios",
      dislike: "No me gusta",
      like: "Me gusta",
      likeHint: "Likes this post",
      reactionAddFailed: "Add reaction failed",
      reactionUndoFailed: "Undo reaction failed",
      repost: "Republicar",
      repostOrQuote: "Republicar o citar",
      repostsAndQuotesCount: "{count} republicaciones y citas",
      undislike: "Quitar no me gusta",
      unlike: "Quitar me gusta",
      views: "Visualizaciones de Hey"
    },
    collect: {
      available: "{count} disponibles",
      collected: "Coleccionado",
      collectNow: "Coleccionar ahora",
      collectors: "{count} coleccionista(s)",
      collectorsTitle: "Coleccionistas",
      count: "{count} colección(es)",
      ended: "Esta colección ha terminado",
      feeRecipients: "Destinatarios de comisiones",
      loginToCollect: "Inicia sesión para coleccionar",
      percentCollected: "{percent}% coleccionado",
      platformFeeAmount: "~{fee} {currency} (2,5 %)",
      revenue: "Ingresos:",
      saleEndedOn: "La venta terminó el:",
      saleEnds: "La venta termina:",
      soldOut: "Esta colección se ha agotado",
      success: "Coleccionado correctamente",
      title: "Coleccionar",
      token: "Token:",
      unavailable: "La acción de coleccionar no está disponible"
    },
    contentWarning: {
      hidden: "Esta publicación está marcada como {label}",
      hide: "Ocultar",
      nsfw: "NSFW",
      sensitive: "Sensible",
      show: "Mostrar",
      spoiler: "Spoiler"
    },
    edited: " · Editado",
    editedLabel: "Editado",
    editHistory: {
      empty: "No edit history available.",
      failedToLoad: "Failed to load edit history",
      noContent: "No text content in this version.",
      title: "Edit history"
    },
    embed: {
      openOnHey: "Abrir en Hey",
      unavailable: "Esta publicación no se puede insertar."
    },
    embedPreview: {
      frameTitle: "Embedded content",
      label: "Embed"
    },
    feed: {
      postedInGroup: "publicado en {name}",
      reposted: "republicó una publicación"
    },
    feePipeline: {
      bannerInsufficientBalance:
        "This post is live but your Lens account needs more GHO for the network fee.",
      bannerPending:
        "This post is live but the network fee is still pending. Complete payment to finish publishing.",
      bannerSignless:
        "This post is live but the network fee needs silent posting to be repaired first.",
      configureDeleteFailed:
        "Falló el registro de la acción de la publicación y no se pudo eliminar la publicación automáticamente.",
      configureFailed: "Falló la configuración de la acción de la publicación",
      configureModuleFailed:
        "La publicación no pudo registrar el módulo de comisión de red. Se eliminó; inténtalo de nuevo.",
      executeDeleteFailed:
        "Falló el pago de la comisión y no se pudo eliminar la publicación automáticamente. Elimínala de tu perfil o reintenta cuando tengas GHO.",
      feeNotPaid:
        "La publicación no se guardó: no se pagó la comisión de red GHO. Añade GHO nativo en Lens a tu billetera e inténtalo de nuevo.",
      feeStillPending:
        "La comisión de red sigue pendiente. Tu publicación permanece guardada; añade GHO e inténtalo de nuevo.",
      feeUnpayable:
        "Esta comisión de red ya no se puede pagar: la publicación raíz del hilo se eliminó on-chain. No se debe nada.",
      gasBalanceRequired:
        "Esta acción necesita GHO para el gas de la red en tu cartera conectada. El patrocinio no está disponible y tu cuenta de Lens no puede pagar el gas directamente.",
      indexerNotReady:
        "Your post is saved on-chain. The indexer has not caught up yet - try again shortly.",
      loading:
        "Se está pagando la tarifa de red desde tu cuenta Lens. Mantén esta pestaña abierta.",
      payNow: "Pay network fee",
      pendingFeesDescription:
        "These posts are saved on-chain. Complete the network fee for each one below.",
      pendingFeesGateHint:
        "A published post is waiting for its network fee. Repair silent posting to complete it automatically.",
      pendingFeesTitle: "Pending network fees",
      pendingSignlessRepair:
        "Repair silent posting to complete the pending network fee.",
      repairSignless: "Repair silent posting",
      resumeAlreadyPaid: "La tarifa de red de esta publicación ya fue pagada.",
      resumeFailed:
        "No se pudo completar la tarifa de red pendiente. Inténtalo de nuevo.",
      resumeInProgress: "Reanudando tarifa de red pendiente…",
      resumeSuccess: "Tarifa de red pendiente completada.",
      retryFeeStep: "Reintentar paso de comisión",
      retryNow: "Try again",
      returnReminder:
        "You have a post with an incomplete network fee. Your post is saved - complete payment when ready.",
      rolledBackAfterTimeout:
        "La publicación se eliminó porque la comisión de red no se completó a tiempo.",
      socialPaymentFailed: "Falló el pago social",
      viewPendingFees: "View pending fees",
      viewPendingFeesShort: "Ver tarifas pendientes"
    },
    hiddenByAuthor: "{type} fue ocultado por el autor",
    hiddenComments: {
      hide: "Ocultar comentarios ocultos",
      show: "Mostrar comentarios ocultos",
      toggleAria: "Alternar comentarios ocultos"
    },
    linkPreview: {
      sharedLink: "Enlace compartido"
    },
    media: {
      loadFailed: "Media could not be loaded"
    },
    menu: {
      bookmark: "Marcar",
      bookmarkSuccess: "¡Publicación marcada!",
      copyCommentText: "Copiar texto del comentario",
      copyEmbedCode: "Copiar código de inserción",
      copyLink: "Copiar enlace",
      copyLinkAria: "Copiar enlace de la publicación",
      copyPostText: "Copiar texto de la publicación",
      delete: "Eliminar",
      edit: "Editar",
      embedCodeCopied: "¡Código de inserción copiado al portapapeles!",
      hideComment: "Ocultar comentario",
      hideCommentSuccess: "Comentario ocultado",
      linkCopied: "¡Copiado al portapapeles!",
      more: "Más",
      notInterested: "No me interesa",
      notInterestedSuccess: "Marcado como no me interesa",
      pin: "Pin to profile",
      pinSuccess: "Post pinned",
      removeBookmark: "Quitar marcador",
      report: "Reportar publicación",
      share: "Compartir",
      shareAria: "Compartir publicación",
      shareViaEmail: "Compartir por correo",
      shareViaTelegram: "Compartir en Telegram",
      shareViaWhatsapp: "Compartir en WhatsApp",
      shareViaX: "Compartir en X",
      showTranslation: "Mostrar traducción",
      textCopied: "¡Contenido copiado al portapapeles!",
      translate: "Traducir",
      translateFailed: "No se pudo traducir la publicación",
      translateSuccess: "Traducción lista",
      translateUnchanged: "Esta publicación ya está en tu idioma",
      unbookmarkSuccess: "¡Marcador de publicación eliminado!",
      undoNotInterested: "Deshacer no me interesa",
      undoNotInterestedSuccess: "Deshacer no me interesa",
      unhideComment: "Mostrar comentario",
      unhideCommentSuccess: "Comentario visible de nuevo",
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
    openPost: "Abrir publicación",
    page: {
      cannotCommentMessage:
        "No tienes permiso para comentar en esta publicación.",
      cannotCommentTitle: "No puedes comentar en esta publicación",
      documentTitle: "{type} de {username} • Hey",
      failedToLoad: "Failed to load post",
      scrollToTop: "Ir al inicio",
      title: "Publicación"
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
      comment: "Comentario",
      post: "Publicación",
      quote: "Cita",
      repost: "Republicación"
    },
    publish: {
      actionsPending: "This post is still publishing.",
      createdSuccess: "¡{type} creado correctamente!",
      draftBusy: "Finish or close the open draft first. This one is saved.",
      indexerDelayed:
        "La indexación de Lens va unos {minutes} min con retraso. Tu publicación está en la cadena y aparecerá cuando se ponga al día.",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your post. Please try again.",
      mediaMissing: "You'll need to add the images again.",
      openDraft: "Open draft",
      pendingSending: "Enviando…",
      postNotIndexedYet: "La publicación aún no está indexada",
      processingFailed: "Falló el procesamiento de {type}",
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
      tipped: "Propina de {amount} {symbol}",
      view: "Ver"
    },
    quote: {
      comment: "Comentario citado",
      post: "Publicación citada",
      removeAria: "Quitar cita"
    },
    quotes: {
      documentTitle: "Quotes on post by {username} • Hey",
      empty: "¡Sé el primero en citar!",
      failedToLoad: "No se pudieron cargar las citas",
      title: "Citas"
    },
    relevantPeople: {
      failedToLoad: "No se pudieron cargar personas relevantes",
      showMore: "Mostrar más",
      title: "Personas relevantes"
    },
    repost: {
      again: "Republicar de nuevo",
      indexerTimedOut: "Indexing timed out. Please refresh in a moment.",
      indexingFailed: "Couldn't process your repost. Please try again.",
      label: "Republicar",
      processingFailed: "Falló el procesamiento de la republicación",
      publishedMayTakeAMoment:
        "Your repost is live. It may take a moment to show up.",
      stageSubmitting: "Reposting…",
      stillProcessing:
        "La republicación sigue procesándose. Actualiza en un momento.",
      success: "¡La publicación ha sido republicada!",
      successPendingFee: "Repost saved - network fee is still due.",
      undo: "Deshacer republicación",
      undoSuccess: "Republicación deshecha"
    },
    showLess: "Mostrar menos",
    showMore: "Mostrar más",
    stats: {
      bookmark: "Marcador",
      bookmarksTitle: "Marcadores",
      collect: "Colección",
      collectorsTitle: "Coleccionistas",
      collectsTitle: "Colecciones",
      comment: "Comentario",
      commentsTitle: "Comentarios",
      dislike: "No me gusta",
      dislikesTitle: "No me gusta",
      earnings: "Ganancias",
      like: "Me gusta",
      likesTitle: "Me gusta",
      quote: "Cita",
      quotesTitle: "Citas",
      repost: "Republicar",
      repostsTitle: "Republicaciones",
      tip: "Propina",
      tippersTitle: "Quienes dieron propina",
      tipsTitle: "Propinas",
      view: "Visualización",
      viewsTitle: "Visualizaciones"
    },
    thread: {
      openRootAria: "Abrir publicación raíz al inicio del hilo",
      rootPost: "Publicación raíz"
    },
    transactionPreview: {
      label: "Transaction",
      typeErc20: "ERC-20",
      typeErc721: "ERC-721",
      typeOther: "Other"
    },
    translate: {
      alreadyInYourLanguage: "Este contenido está en tu idioma",
      button: "Traducir",
      buttonAria: "Traducir la publicación a tu idioma",
      failed: "Error al traducir",
      failedOffline: "Sin conexión: no se pudo traducir",
      failedRateLimited: "Traducción ocupada: reintentando pronto",
      failedTimeout: "La traducción agotó el tiempo",
      loading: "Traduciendo…",
      retry: "Traducir de nuevo",
      showOriginal: "Mostrar original",
      showOriginalAria: "Mostrar el texto original de la publicación",
      showTranslated: "Mostrar traducción",
      showTranslatedAria: "Mostrar el texto traducido de la publicación",
      toggleOriginal: "Original",
      toggleTranslation: "Traducción",
      translatedFrom: "Traducido del {language}",
      translationReady: "Traducción lista",
      unknownSourceLanguage: "otro idioma"
    },
    viewInfo: {
      body: "Cuántas veces se vio esta publicación.",
      dismiss: "Entendido",
      learnMore: "Cómo funciona",
      ownStats: "Ver tus propias estadísticas",
      title: "Vistas en Hey"
    },
    viewStats: {
      earningsHint: "Pagos sociales que te ha generado esta publicación",
      engagements: "Interacciones",
      engagementsHint:
        "Todas las acciones de Hey en esta publicación: me gusta, no me gusta, respuestas, reposts, citas, guardados, propinas y colecciones.",
      openAnalytics: "Abrir tus analíticas",
      rate: "Tasa de interacción",
      rateHint: "Interacciones divididas entre visualizaciones.",
      title: "Estadísticas de la publicación",
      views: "Vistas en Hey",
      viewsHint: "Cuántas veces se vio esta publicación."
    }
  },
  premium: {
    badge: {
      basic: "Hey Premium Basic",
      enterprise: "Hey Premium Ultra",
      pro: "Hey Premium Pro"
    },
    badgePreviewLabel: "Así se verá tu nombre",
    checkout: {
      amountDue: "Importe a pagar hoy",
      annualPrice: "Precio del plan anual",
      cancel: "Cancelar",
      confirmPay: "Confirmar y pagar",
      lensAccountBalance: "Saldo de la cuenta Lens: {balance} {symbol}",
      newExpiryDate: "Nueva fecha de vencimiento",
      quoteFailed: "No se pudo cargar el precio de pago. Inténtalo de nuevo.",
      renewExtensionNote:
        "La renovación añade un año desde tu vencimiento actual. Tu suscripción se extenderá hasta el {date}.",
      titleRenew: "Renovar {tier}",
      titleSubscribe: "Suscribirse a {tier}",
      titleUpgrade: "Mejorar a {tier}",
      upgradeCreditNote:
        "El crédito prorrateado de tu plan actual se aplica al cargo de hoy."
    },
    compare: {
      allPosts: "Más visible en Todas las publicaciones",
      badge: "Insignia junto a tu nombre",
      dailyHp: "HP por tarea",
      discussions: "Más arriba en Debates",
      feature: "Función",
      included: "Incluido",
      notIncluded: "No incluido",
      referral: "Gana Hey Points invitando",
      rewards: "Recompensas y clasificación",
      title: "Comparar planes",
      whoToFollow: "Prioridad en A quién seguir",
      whoToFollowTop: "Primer puesto",
      youMightLike: "Prioridad en Te podría gustar"
    },
    connectOwner: "Conecta la billetera que posee esta cuenta Lens",
    footerNote:
      "Las suscripciones se facturan en {symbol} nativo desde la billetera de tu cuenta Lens. Cada plan es válido por un año y se renueva o extiende desde tu vencimiento actual al volver a suscribirte.",
    gift: {
      balance: "Saldo {amount} {symbol}",
      cannotGiftSelf: "No puedes regalarte Premium a ti mismo",
      description:
        "Regala un año de insignia, visibilidad y recompensas a otro miembro de Hey.",
      loadingRecipient: "Comprobando la suscripción del destinatario…",
      notEnough: "{symbol} insuficiente · Depositar",
      recipient: "Destinatario",
      recipientPlaceholder: "Buscar por @usuario",
      recipientRequired: "Selecciona un destinatario para regalar Premium",
      submit: "Enviar regalo",
      success:
        "Tu regalo Premium ya va en camino. La insignia aparece al momento en su perfil.",
      tier: "Plan",
      tierRenew: "Renovar",
      tierSubscribe: "Nueva suscripción",
      tierUpgrade: "Mejorar plan",
      title: "Regalar Premium"
    },
    guestCta: "Regístrate y consigue {tier}",
    hero: {
      subtitle:
        "Destaca con una insignia de color, haz que tus publicaciones se vean más y únete a Hey Points y a las recompensas de usuario.",
      title: "Hey Premium"
    },
    highlights: {
      allPosts: "Más visible en Todas las publicaciones",
      badge: "Insignia {tier}",
      doubleHp: "2 HP por tarea, hasta 10 HP al día",
      followPriority: "Prioridad en sugerencias",
      includesBasic: "Todo lo de Basic",
      includesPro: "Todo lo de Pro",
      rewards: "Recompensas y clasificación"
    },
    insufficientBalance: "Saldo GHO insuficiente en tu cuenta Lens",
    insufficientLensAccountBalance:
      "GHO insuficiente en tu cuenta Lens. Recarga para continuar.",
    lensAccountBalanceDetails:
      "Saldo de la cuenta Lens: {balance} {symbol}. Requerido: {required} {symbol}.",
    lowerTierUnavailable: "Inactivo",
    lowerTierUnavailableHint:
      "No se puede cambiar a un plan inferior mientras la suscripción esté activa.",
    mostPopular: "Más popular",
    noActiveSubscription:
      "Tu suscripción Premium ya no está activa. Vuelve a suscribirte en lugar de mejorar el plan.",
    notLoggedIn: {
      message:
        "Inicia sesión para ver planes, gestionar tu suscripción y regalar Premium.",
      pageTitle: "Premium",
      title: "Inicia sesión para acceder a Premium"
    },
    pageTitle: "Premium",
    perYear: "al año",
    plans: {
      title: "Destaca durante un año"
    },
    renew: "Renovar",
    renewSuccess: "Premium renovado correctamente",
    status: {
      activeUntil: "Activo hasta el {date}",
      loading: "Cargando suscripción…",
      none: "No hay suscripción Premium activa",
      title: "Tu suscripción"
    },
    subscribe: "Suscribirse",
    subscribeSuccess: "Suscripción Premium activada",
    tierDescription:
      "Una insignia {tier} junto a tu nombre, en tu perfil, publicaciones y menciones",
    tierDescriptionAllPostsVisibility:
      "Tus publicaciones se ven más en Todas las publicaciones",
    tierDescriptionDiscussionsExtraVisibility:
      "Tu voz queda más arriba en Discusiones",
    tierDescriptionDoubleHp: "2 HP por tarea, hasta 10 HP al día",
    tierDescriptionEnterprise:
      "El plan más alto para empresas y usuarios individuales",
    tierDescriptionIncludesBasicBenefits:
      "Todo lo de Basic, y además la insignia Pro",
    tierDescriptionIncludesProBenefits:
      "Todo lo de Pro, y además la insignia Ultra",
    tierDescriptionReferralLink: "Invita a alguien y gana Hey Points",
    tierDescriptionSearchYouMightLikePriority:
      "Sé de las primeras cuentas en Te puede interesar",
    tierDescriptionUserRewardsEligibility:
      "Únete a las recompensas de usuario y entra en la clasificación",
    tierDescriptionWhoToFollowPriority: "Aparece antes en A quién seguir",
    tierDescriptionWhoToFollowTopPriority:
      "Sé de los primeros en A quién seguir",
    tiers: {
      basic: "Basic",
      enterprise: "Ultra",
      pro: "Pro"
    },
    topUpLensAccount: "Recargar cuenta Lens",
    upgrade: "Mejorar a {tier}",
    upgradeButton: "Mejorar",
    upgradeDueToday: "a pagar hoy",
    upgradeListPrice: "{amount} {symbol} · {period}",
    upgradeSuccess: "Premium mejorado correctamente"
  },
  search: {
    accounts: "Cuentas",
    cancel: "Cancel",
    clearQuery: "Clear search",
    clearRecents: "Borrar todo",
    documentTitle: "“{query}” on Hey",
    dropdownEmptyHint: "Intenta buscar personas o palabras clave",
    failedLoadAccounts: "No se pudieron cargar las cuentas",
    failedLoadGroups: "No se pudieron cargar las comunidades",
    failedLoadPosts: "No se pudieron cargar las publicaciones",
    fieldPlaceholder: "Personas, publicaciones, comunidades",
    groups: "Comunidades",
    guestPosts: {
      message:
        "Inicia sesión con una cuenta Lens para buscar publicaciones en Hey.",
      title: "Inicia sesión para buscar publicaciones"
    },
    lookElsewhere: "Quizá esté en otra pestaña.",
    noAccounts: "No hay cuentas para «{query}»",
    noGroups: "No hay comunidades para «{query}»",
    noPosts: "No hay publicaciones para «{query}»",
    posts: "Publicaciones",
    recentTitle: "Búsquedas recientes",
    removeRecent: "Quitar {name} de las búsquedas recientes",
    searchingUsers: "Buscando usuarios",
    shortcutCommunity: "Comunidad",
    shortcutStock: "Acción",
    shortcuts: "Accesos directos",
    shortcutTopic: "Tema",
    slowPostsSearch:
      "Buscar publicaciones con una palabra común puede tardar un poco…",
    stockDocumentDescription:
      "Lee publicaciones de Hey sobre {symbol} ({name}), una acción tokenizada en Base. Opérala y sigue las publicaciones en Hey.",
    stockDocumentTitle: "{symbol} publicaciones de acción tokenizada en Hey",
    topicDocumentDescription:
      "Lee las últimas publicaciones y conversaciones sobre #{tag} en Hey y participa.",
    topicDocumentTitle: "#{tag}: publicaciones y conversación en Hey",
    validation: {
      queryMax: "La búsqueda no debe superar los 100 caracteres",
      queryMin: "Escribe algo para buscar",
      queryMinLength: "Enter at least 3 characters to search"
    }
  },
  settings: {
    analytics: "Analíticas",
    appearance: "Appearance",
    appearanceAutomatic: "Automático",
    appearanceDark: "Oscuro",
    appearanceLight: "Claro",
    blocked: {
      empty: "¡No estás bloqueando ninguna cuenta!",
      failedToLoad: "No se pudieron cargar las cuentas bloqueadas",
      pageTitle: "Cuentas bloqueadas",
      title: "Cuentas bloqueadas",
      unblock: "Desbloquear"
    },
    blockedAccounts: "Cuentas bloqueadas",
    common: {
      cancel: "Cancelar",
      copied: "Copiado al portapapeles",
      link: "Enlazar",
      manage: "Gestionar",
      remove: "Eliminar",
      revoke: "Revocar",
      save: "Guardar",
      unlink: "Desenlazar",
      unmanage: "Dejar de gestionar",
      update: "Actualizar"
    },
    developer: "Desarrollador",
    developerPage: {
      accessToken: "Tu token de acceso temporal",
      builderToken: "Tu token de builder temporal",
      clickToCopy: "Copiar",
      generateBuilderToken: "Generar token de builder",
      pageTitle: "Configuración de desarrollador",
      refreshToken: "Tu token de actualización temporal",
      securityWarning:
        "Mantén estos tokens en privado. Cualquiera con ellos puede actuar en tu cuenta.",
      title: "Tu token de acceso temporal"
    },
    language: "Idioma",
    manager: "Gestor",
    managerPage: {
      accountNowManaged: "Cuenta mostrada en el selector de cuentas",
      accountNowUnmanaged: "Cuenta oculta del selector de cuentas",
      activeSignlessKeyRotationDue:
        "Tu clave de sesión de publicación silenciosa tiene más de 30 días. Elimínala aquí y renueva cuando la app te lo indique.",
      addingManager: "Añadiendo gestor…",
      addManager: "Añadir gestor",
      addManagerModal: "Añadir gestor de cuenta",
      addressPlaceholder: "{address} o wagmi",
      canSpendFunds: "Puede gastar fondos",
      docsLink: "Cómo funcionan los gestores de cuenta",
      emptyManaged: "¡No estás gestionando ninguna cuenta!",
      emptyManagers: "¡No hay gestores de cuenta añadidos!",
      emptyUnmanaged: "No has ocultado ninguna cuenta",
      failedLoadManaged: "No se pudieron cargar las cuentas gestionadas",
      failedLoadManagers: "No se pudieron cargar los gestores de cuenta",
      failedLoadUnmanaged: "No se pudieron cargar las cuentas ocultas",
      hideAccount: "Ocultar",
      lensManagerBadge: "Manager de Lens",
      managedIntro: "Cuentas de Lens gestionadas por el mismo propietario.",
      managerAccessRotationDue:
        "Este gestor no se ha usado durante 7 días. Elimínalo si ya no lo necesitas.",
      managerAdded: "Gestor añadido correctamente",
      managerRemoved: "Gestor eliminado correctamente",
      managersIntro:
        "Los managers se usan para acciones como publicar y comentar en tu nombre. Por favor, no otorgues permisos de gasto.",
      managersRemoved: "Se eliminaron {count} managers",
      pageTitle: "Configuración de gestor",
      removeSelected: "Eliminar seleccionados ({count})",
      selectAllManagers: "Seleccionar todo",
      showAccount: "Mostrar",
      staleSignlessKeyRotationDue:
        "Esta clave de sesión de publicación silenciosa tiene más de 30 días y puede que ya no se use. Elimínala para reducir el riesgo.",
      tabManaged: "Cuentas",
      tabManagers: "Gestores",
      tabUnmanaged: "Ocultas",
      title: "Configuración de gestor",
      unmanagedIntro: "Cuentas bajo tu supervisión pero no bajo tu gestión.",
      wrongWalletDescription:
        "Debes cambiar a la billetera correcta para gestionar esta cuenta. Cambia a la billetera correcta para gestionar esta cuenta.",
      wrongWalletTitle: "Cambia a la billetera correcta"
    },
    monetize: "Super seguir",
    monetizePage: {
      amount: "Cantidad",
      enterValidAmount: "Introduce una cantidad válida",
      pageTitle: "Configuración de monetización",
      payableIn: "Pagadero en {symbol}",
      superFollow: "Super seguir",
      superFollowDescription:
        "Cobra una tarifa única en {symbol} para que nuevos seguidores te sigan.",
      superFollowRemoved: "Super Follow eliminado",
      superFollowUpdated: "Super Follow actualizado"
    },
    mutedWords: {
      add: "Añadir",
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
    notifications: "Notificaciones",
    notificationsPage: {
      enableFailed:
        "No se pudieron activar las notificaciones del navegador. Inténtalo de nuevo.",
      loanAlertsDescription:
        "Recibe un aviso cuando se reduzca el margen de seguridad de tu préstamo en USDC.",
      loanAlertsFailed: "No se pudo guardar este ajuste. Inténtalo de nuevo.",
      loanAlertsTitle: "Avisos del préstamo",
      notConfigured:
        "Las notificaciones push no están configuradas en esta compilación.",
      pageTitle: "Ajustes de notificaciones",
      permissionDenied:
        "Las notificaciones están bloqueadas en tu navegador. Actívalas en la configuración del sitio e inténtalo de nuevo.",
      pushDescription:
        "Recibe me gusta, comentarios, seguidores y propinas aunque Hey esté cerrado.",
      pushTitle: "Notificaciones push del navegador",
      title: "Notificaciones",
      unsupported: "Este navegador no admite notificaciones push."
    },
    personalize: "Personalizar",
    personalizePage: {
      accountAddress: "Dirección de la cuenta",
      accountUpdated: "Cuenta actualizada",
      apply: "Aplicar",
      avatar: "Avatar",
      bio: "Biografía",
      bioPlaceholder: "¡Cuéntanos algo sobre ti!",
      cancel: "Cancelar",
      changeAvatar: "Cambiar foto de perfil",
      changeCover: "Cambiar portada",
      cover: "Portada",
      coverOptimalSize: "El tamaño óptimo de la foto de portada es",
      cropAvatar: "Recortar foto",
      cropCover: "Recortar foto de portada",
      cropHint: "Arrastra para recolocar",
      dropToUpload: "Suelta para subir",
      imageHint:
        "PNG, JPG, GIF o WEBP · hasta 20 MB · arrastra una imagen sobre la foto o la portada",
      imageTooLarge: "Las imágenes deben pesar 20 MB o menos",
      imageUnsupported: "Elige una imagen PNG, JPG, GIF o WEBP",
      imageUploadFailed: "No se pudo subir la imagen. Inténtalo de nuevo.",
      imageUploading: "Subiendo imagen…",
      location: "Ubicación",
      locationPlaceholder: "Miami",
      name: "Nombre",
      namePlaceholder: "Gavin",
      pageTitle: "Configuración de personalización",
      removeCover: "Quitar portada",
      title: "Personalizar",
      unsavedChanges: "Tienes cambios sin guardar",
      upload: "Subir",
      validation: {
        bioMax: "La biografía no debe superar los 260 caracteres",
        invalidWebsite: "Sitio web no válido",
        locationMax: "La ubicación no debe superar los 100 caracteres",
        nameMax: "El nombre no debe superar los 100 caracteres",
        nameSymbols:
          "El nombre de la cuenta no debe contener símbolos restringidos",
        xMax: "El usuario de X no debe superar los 100 caracteres"
      },
      website: "Sitio web",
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
    sessions: "Sesiones",
    sessionsPage: {
      currentDevice: "Este dispositivo",
      empty: "¡No has iniciado sesión en ningún otro dispositivo!",
      expiresAt: "Expira el -",
      failedToLoad: "No se pudieron cargar las sesiones",
      lastAccessed: "Último acceso -",
      origin: "Origen -",
      pageTitle: "Configuración de sesiones",
      registered: "Registrado -",
      revokeConfirmDescription:
        "Se cerrará la sesión en este dispositivo y deberá volver a iniciar sesión.",
      revokeConfirmTitle: "¿Revocar sesión?",
      revokeCurrentConfirmDescription:
        "Esta es tu sesión activa. Revocarla cerrará tu sesión de inmediato.",
      revoked: "Sesión revocada",
      title: "Sesiones"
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
    title: "Configuración",
    username: "Nombre de usuario",
    usernamePage: {
      link: "Enlazar",
      linkConfirm:
        "¿Seguro que quieres enlazar este nombre de usuario a tu cuenta?",
      linkDescription:
        "Enlaza un nombre de usuario a tu cuenta para mostrarlo públicamente y que otros puedan identificarte y conectar contigo según tu identidad en línea.",
      linkedTo: "Enlazado a",
      linkHeading: "Enlazar un nombre de usuario",
      linkSuccess: "Enlazado",
      noUsernames: "¡No se encontraron nombres de usuario para enlazar!",
      pageTitle: "Configuración de nombre de usuario",
      title: "Nombre de usuario",
      unlinkDefaultHeading: "Desenlazar nombre de usuario predeterminado",
      unlinkDescription:
        "Desenlazar tu nombre de usuario predeterminado lo quitará de tu cuenta e impedirá que otros te identifiquen y conecten contigo según tu identidad en línea.",
      unlinkSuccess: "Desenlazado"
    }
  },
  shared: {
    accountPreview: {
      notFound: "No se encontró la cuenta"
    },
    alert: {
      block: {
        description: "¿Seguro que quieres bloquear a {username}?",
        success: "Bloqueado correctamente",
        title: "Bloquear cuenta"
      },
      deletePost: {
        confirm: "Eliminar",
        description:
          "Esto no se puede deshacer y se eliminará de tu cuenta, de la línea de tiempo de quienes te siguen y de los resultados de búsqueda de Hey.",
        failed: "No se pudo eliminar la publicación",
        success: "Publicación eliminada",
        title: "¿Eliminar publicación?"
      },
      leaveGroup: {
        description:
          "You will lose access to this community's feed until you join again.",
        title: "Leave {group}?"
      },
      mute: {
        description: "¿Seguro que quieres silenciar a {username}?",
        success: "Silenciado correctamente",
        title: "Silenciar cuenta",
        unmuteDescription:
          "¿Seguro que quieres dejar de silenciar a {username}?",
        unmuteSuccess: "Dejaste de silenciar correctamente"
      },
      unblock: {
        success: "Desbloqueado correctamente"
      },
      unfollow: {
        description:
          "Sus publicaciones ya no aparecerán en tu feed de Siguiendo.",
        title: "¿Dejar de seguir a @{username}?"
      }
    },
    amount: {
      customPlaceholder: "300",
      other: "Otro",
      preset1: "$0.1",
      preset2: "$0.5",
      preset3: "$1",
      preset5: "$5"
    },
    audio: {
      addArtist: "Añadir artista",
      addCover: "Añadir portada",
      addTitle: "Añadir título",
      pause: "Pausar audio",
      play: "Reproducir audio",
      validation: {
        invalidArtist: "Nombre de artista no válido",
        invalidCover: "Imagen de portada no válida",
        invalidTitle: "Título de audio no válido"
      }
    },
    avatarAlt: "Avatar",
    chooseFile: "Elegir archivo",
    error: {
      copied: "Copiado",
      copyDetails: "Copiar detalles del error",
      description:
        "Algo salió mal de nuestro lado. Intenta actualizar la página.",
      pageTitle: "500",
      refresh: "Actualizar",
      reportHint: "Informa de este error al equipo de Hey.",
      supportEmail: "support@hey.xyz",
      title: "¡Parece que algo salió mal!"
    },
    feed: {
      scrollRestoreFailed: "No se pudo restaurar la posición del scroll"
    },
    followers: {
      failedToLoad: "No se pudieron cargar los seguidores",
      failedToLoadFollowing: "No se pudo cargar a quién sigue",
      failedToLoadMutual: "No se pudieron cargar los seguidores en común"
    },
    modal: {
      actions: {
        empty: "Sin acciones.",
        failedToLoad: "No se pudieron cargar las acciones"
      },
      deposit: "Depositar",
      dislikes: {
        empty: "Sin no me gusta.",
        failedToLoad: "No se pudieron cargar los no me gusta"
      },
      likes: {
        empty: "Sin me gusta.",
        failedToLoad: "No se pudieron cargar los me gusta"
      },
      pinPost: "Pin to profile",
      reportAccount: "Reportar cuenta",
      reportPost: "Reportar publicación",
      reposts: {
        empty: "Sin republicaciones.",
        failedToLoad: "No se pudieron cargar las republicaciones"
      },
      superFollow: "Super seguir"
    },
    notFound: {
      accountMessage:
        "Ninguna cuenta usa @{handle}. Revisa el nombre de usuario e inténtalo de nuevo.",
      accountSearch: "Buscar cuentas",
      accountTitle: "No encontramos esta cuenta",
      goHome: "Ir al inicio",
      message: "No se pudo encontrar esta página.",
      pageTitle: "404",
      redirecting: "Te llevamos al inicio en {seconds} s",
      title: "Ups, ¿perdido‽"
    },
    notLoggedIn: {
      message: "Inicia sesión para continuar",
      pageTitle: "No has iniciado sesión",
      title: "No has iniciado sesión"
    },
    post: {
      attachmentsPrepareFailed: "¡Algo salió mal al preparar los adjuntos!",
      attachmentsUploadPartialFailed: "Algunos adjuntos no se subieron",
      audioSizeLimit: "El audio debe pesar menos de {maxMb} MB",
      editedSuccess: "¡Publicación editada correctamente!",
      editingFailed: "Falló la edición de la publicación",
      fileFormatNotAllowed: "Formato de archivo no permitido.",
      imageSizeLimit: "La imagen debe pesar menos de {maxMb} MB",
      stillProcessing:
        "La publicación sigue procesándose. Actualiza en un momento.",
      uploadFailed: "¡Algo salió mal al subir!",
      uploadTimedOut:
        "Upload timed out. Check your connection and try again with a smaller file.",
      videoSizeLimit: "El video debe pesar menos de {maxMb} MB"
    },
    report: {
      description: "Descripción",
      descriptionPlaceholder: "Proporciona detalles adicionales",
      failed: "No se pudo reportar",
      reason: {
        account: {
          impersonation: "Suplantación de identidad",
          other: "Otro",
          repetitiveSpam: "Spam repetitivo"
        },
        post: {
          animalAbuse: "Maltrato animal",
          directThreat: "Amenaza directa",
          fakeEngagement: "Interacción falsa",
          harassment: "Acoso",
          hateSpeech: "Discurso de odio",
          impersonation: "Suplantación de identidad",
          manipulationAlgo: "Manipulación del algoritmo",
          misleading: "Contenido engañoso",
          misuseHashtags: "Uso indebido de hashtags",
          nudity: "Desnudez",
          offensive: "Contenido ofensivo",
          repetitive: "Contenido repetitivo",
          scam: "Estafa",
          selfHarm: "Autolesión",
          somethingElse: "Otra cosa",
          unauthorizedSale: "Venta no autorizada",
          unrelated: "Contenido no relacionado",
          violence: "Violencia"
        }
      },
      selectType: "Seleccionar tipo",
      submit: "Reportar",
      successAccount: "Cuenta reportada",
      successPost: "Publicación reportada",
      type: "Tipo",
      validation: {
        commentMax:
          "Los comentarios adicionales no deben superar los 260 caracteres"
      }
    },
    search: {
      noMatchingResults: "No matching results",
      noMatchingUsers: "No hay usuarios coincidentes",
      searching: "Searching…"
    },
    signupTitle: "Registrarse",
    tip: {
      balance: "Saldo:",
      enterValidAmount: "Introduce una cantidad de propina válida",
      loginToTip: "Inicia sesión para dar propina",
      submit: "Propina",
      submitAmount: "Propina de {amount}",
      submitLabeled: "Propina {fiat} · {amount} {symbol}"
    },
    topUp: {
      amountLabel: "Cantidad",
      bridgeBaseToLensGho: "Puentear a la red Lens",
      continueAction: "Continuar",
      deposit: "Depositar {amount} {symbol}",
      depositSuccessful: "Depósito realizado correctamente",
      enterValidAmount: "Introduce una cantidad válida",
      insufficientWalletBalance:
        "Saldo insuficiente en tu billetera conectada en Lens.",
      sufficientLensBalance:
        "Tu cuenta Lens tiene suficiente {symbol} ({balance}). Puedes continuar.",
      topUpAccount: "Recargar tu cuenta",
      transferFailed: "La transferencia falló"
    },
    ui: {
      search: "Buscar"
    },
    video: {
      live: "EN VIVO",
      pause: "Pausar vídeo",
      play: "Reproducir vídeo",
      streamOffline: "La transmisión está fuera de línea",
      streamPrivate: "La transmisión es privada"
    },
    wallet: {
      connectOrSwitch: "¡Conecta o cambia a la billetera correcta!"
    }
  },
  sidebar: {
    dailyHpClaim: {
      card: {
        bonusHint: "Este claim añade el bonus de +7 HP",
        cardAria: "Abrir la tarjeta diaria de HP",
        claimableBonusHint: "Este claim añade el bonus de +7 HP",
        claimableHint: "Faltan {remaining} claims para el bonus de +7 HP",
        claimableHintOne: "Último claim antes del bonus de +7 HP",
        claimableTitle: "+{hp} HP te esperan",
        claimButton: "Reclamar +{hp} HP",
        claimedTitle: "¡+{hp} HP ganados!",
        claimReady: "Ya puedes reclamar",
        completedSubtitle: "Una nueva tarjeta empieza mañana",
        completedTitle: "¡+{hp} HP! Tarjeta completada",
        composeButton: "Crear publicación",
        excludedSubtitle: "Esta cuenta está excluida de las recompensas de HP.",
        excludedTitle: "Los HP diarios no están disponibles",
        nextClaimIn: "Próximo claim en {hours} h {minutes} min",
        nextClaimInClock: "Próximo claim en {hours}:{minutes}:{seconds}",
        nextClaimInSeconds: "Próximo claim en {minutes}:{seconds}",
        nextHint: "Faltan {remaining} claims para el bonus de +7 HP",
        notEligibleSubtitle:
          "Publicación, comentario, repost, cita y operación de acciones: cada una da +{hp} HP, hasta {max} HP al día",
        notEligibleTitle: "Completa una tarea hoy",
        progress: "{progress}/7",
        stampBonus: "Bonus del claim 7",
        stampEmpty: "Claim {step} vacío",
        stampFilled: "Claim {step} completado",
        stampNext: "Claim {step} siguiente",
        summary: "{progress}/7 claims, +{hp} HP ganados en esta tarjeta",
        todayTitle: "Los HP de hoy están reclamados",
        tomorrowBonus: "Mañana +{hp} HP de bonus",
        tomorrowReward: "Mañana +{hp} HP",
        topUpHint: "Nuevas tareas hechas. Añádelas a tu reclamo de hoy",
        topUpSubtitle: "Añadido a tu reclamo de hoy",
        unavailableSubtitle:
          "Lo reintentaremos automáticamente. Vuelve a intentarlo en un momento.",
        unavailableTitle: "Los HP diarios no están disponibles ahora"
      },
      claimedTitle: "+{hp} HP diario reclamado",
      claiming: "Reclamando...",
      cta: "Reclamar +{hp} HP",
      description:
        "Tus tareas ganaron +{hp} HP hoy. Reclámalos antes de las 00:00 UTC.",
      error: "No se pudo reclamar tu HP",
      excludedDescription:
        "Esta cuenta está excluida de las recompensas de HP, así que el HP diario no está disponible.",
      ineligibleDescription:
        "Cada tarea da +{hp} HP: publicación, comentario, repost, cita y operación de acciones. Hasta {max} HP al día.",
      maxedTitle: "Todas las tareas hechas: +{hp} HP hoy",
      moreTasksHint: "Completa las tareas pendientes para +{hp} HP más",
      resetAt: "Se renueva a las {time}",
      success: "+{hp} HP añadido a tu cuenta",
      tasks: {
        aria: "Tareas de HP de hoy",
        claimed: "Reclamado",
        comment: "Comentario",
        heading: "Tareas de hoy",
        post: "Publicación",
        quote: "Cita",
        ready: "Listo para reclamar",
        repost: "Repost",
        reward: "+{hp} HP",
        stockTrade: "Operar una acción",
        todo: "Aún pendiente"
      },
      title: "Hey Points diarios",
      todayTotal: "Hoy {hp}/{max} HP",
      topUpDescription:
        "Las nuevas tareas suman +{hp} HP más. Añádelos a tu reclamo de hoy.",
      ultraNudge: "Hazte Ultra: 2 HP por tarea, hasta 10 HP al día",
      unavailableDescription:
        "No se pudo comprobar tu HP diario ahora. Se reintentará automáticamente."
    },
    julyLeaderboard: {
      cta: "Ver clasificación",
      description:
        "Los 20 primeros creadores activos Basic, Pro y Ultra con más participaciones de autor reciben premios mensuales en GHO. Consulta la clasificación.",
      prize: "Premios mensuales en GHO",
      title: "Premios a creadores"
    },
    platformStats: {
      posts: "Publicaciones vistas",
      title: "Hey en total",
      views: "Visualizaciones"
    },
    popularCommunities: {
      memberPlural: "{count} miembros",
      memberSingular: "{count} miembro",
      showMore: "Ver todo",
      title: "Comunidades populares"
    },
    postAuthor: {
      title: "Autor"
    },
    premium: {
      description:
        "Que te noten con tu insignia y que tus publicaciones se vean más.",
      featureBadge:
        "Insignia de verificación de color en perfil, publicaciones y menciones",
      featureSupport: "Apoya a Hey y destaca en cada conversación",
      learnMore: "Ver planes",
      title: "Hey Premium",
      upgradeEnterprise: {
        cta: "Actualizar a Ultra",
        description:
          "El primer puesto, el doble de HP diario y la insignia Ultra.",
        featureBadge:
          "Insignia Ultra de color en perfil, publicaciones y menciones",
        featureEnterprise: "Ideal para equipos y empresas",
        title: "Actualizar a Ultra"
      },
      upgradeLabel: "Mejorar",
      upgradePro: {
        cta: "Actualizar a Pro",
        description: "Aparece antes en A quién seguir.",
        featureBadge:
          "Insignia Pro de color en perfil, publicaciones y menciones",
        title: "Actualizar a Pro"
      }
    },
    searchPlaceholder: "Buscar…",
    socialPayment: {
      description:
        "Con Hey Social Payment, los comentarios, republicaciones y citas en tus publicaciones se cobran en GHO; una parte de cada tarifa se te acredita.",
      eyebrow: "Reparto de ingresos",
      featureComments:
        "Participación en ingresos por comentarios, republicaciones y citas",
      featureOnChain:
        "Las tarifas se aplican en cadena según las reglas de Hey Social Payment",
      featureReposts: "Gana con republicaciones y citas de tus publicaciones",
      learnMore: "Pago social",
      title: "Gana con tu contenido"
    },
    stockMovers: {
      seeAll: "Todas las acciones",
      title: "Mayores movimientos de hoy"
    },
    userRewards: {
      cta: "View ranking",
      description:
        "Top 10 active Basic, Pro, and Ultra members by all HP earned in November win GHO rewards.",
      title: "Hey User Rewards"
    },
    whoToFollow: {
      empty: "No hay sugerencias por ahora.",
      loadRecommendationsFailed: "No se pudieron cargar las recomendaciones",
      loadSuggestionsFailed: "No se pudieron cargar las sugerencias",
      showMore: "Ver todo",
      suggestedForYou: "Sugerido para ti",
      title: "A quién seguir"
    }
  },
  stock: {
    actions: {
      announced: "Anunciado",
      applied: "Aplicado",
      dividend: "Dividendo en efectivo",
      effectiveDate: "Efectivo el {date}",
      exDate: "Fecha ex {date}",
      holderGainDividend:
        "El último dividendo se reinvirtió y añadió {amount} acciones a tu posición.",
      holderGainSplit: "El split añadió {amount} acciones a tu posición.",
      note: "Los dividendos se reinvierten automáticamente tras retenciones y comisiones. Tu saldo de tokens no cambia; cada token representa ahora más acciones.",
      other: "Evento corporativo",
      paymentDate: "Pagado el {date}",
      perShare: "{value} por acción",
      reverseSplit: "Contrasplit {to} por {from}",
      shareGrowth: "{value} acciones por token",
      showAll: "Ver todo",
      showLess: "Ver menos",
      split: "Split {to} por {from}",
      title: "Dividendos y splits",
      txAria: "Ver la transacción en BaseScan (se abre en una pestaña nueva)"
    },
    browse: {
      amount: "{amount} acciones",
      assetClassStocks: "Acciones",
      avgCost: "Coste medio {value}",
      avgCostShort: "Prom.",
      balancesLoading: "Leyendo tus saldos en Base…",
      breakdownByAssetClass: "Por clase de activo",
      breakdownByStock: "Por acción",
      chartNoData: "Sin datos de gráfico",
      contract: "Contrato",
      costBasis: "Coste {value}",
      csvExported: "CSV descargado",
      dayChange: "24 h",
      etfCategoryAll: "Todos los ETF",
      etfCategoryAria: "Categoría de ETF",
      etfCategoryCommodities: "Materias primas",
      etfCategoryCrypto: "Cripto",
      etfCategoryEquities: "Renta variable",
      etfCategoryTreasuries: "Bonos",
      etfEmpty: "No hay ETF tokenizados para este filtro.",
      exportCsv: "Exportar CSV",
      hideAmounts: "Ocultar importes",
      howItWorks: "¿Cómo funciona?",
      introAddFunds: "Añadir USDC en Base",
      introCompliance: "No disponible para personas de EE. UU.",
      introPointPrice:
        "Cada token sigue el precio de una acción real, con splits y dividendos incluidos.",
      introPointTrade:
        "Compra y vende con USDC en segundos, directamente desde Hey.",
      introPointWallet:
        "Los tokens están en tu propia billetera; Hey no los custodia.",
      ledgerTitle: "Posiciones y CSV",
      marketClosed: "Mercado de EE. UU. cerrado",
      marketOpen: "Mercado de EE. UU. abierto",
      othersList: "Otros · {count} acciones",
      pnlDownload: "Descargar",
      pnlNet: "PyG total",
      pnlPartial:
        "Algunas acciones no tienen precio de compra conocido (recibidas o compradas fuera del historial), así que no se incluyen.",
      pnlRealized: "De ventas",
      pnlShare: "Compartir tarjeta de PyG",
      pnlShareDialogTitle: "Tarjeta de PyG",
      pnlShowAmounts: "Mostrar importes",
      pnlSyncing: "Leyendo tu historial de operaciones…",
      pnlUntracked: "Coste desconocido en {count}",
      portfolio7d: "7D",
      positionTitle: "Tu posición",
      rowPnlLabel: "Total",
      sectorAi: "IA y Chips",
      sectorCrypto: "Cripto",
      sectorEnergy: "Energía",
      sectorFinance: "Finanzas",
      sectorHealthcare: "Salud",
      sectorTech: "Tecnología",
      sortAria: "Ordenar",
      sortAToZ: "de la A a la Z",
      sortChange: "Cambio 24 h",
      sortHighFirst: "de mayor a menor",
      sortLowFirst: "de menor a mayor",
      sortName: "A–Z",
      sortPnl: "PyG",
      sortPopular: "Populares",
      sortPrice: "Precio",
      sortValue: "Valor",
      sortZToA: "de la Z a la A",
      tabAll: "Todas las acciones",
      tabEtfs: "ETF",
      tabPositions: "Mis posiciones",
      tabsAria: "Lista de acciones",
      tabTradable: "Comprables en Hey",
      tabWatchlist: "Lista de seguimiento",
      tokenInfo: "Detalles del token",
      tradableEmpty: "Esta lista aún se está preparando. Vuelve en un minuto.",
      unpricedHint:
        "Estas acciones todavía no tienen precio, así que no se suman al total.",
      watchlistAdd: "Añadir a la lista de seguimiento",
      watchlistEmpty:
        "Tu lista de seguimiento está vacía. Toca la estrella en la página de una acción para añadirla.",
      watchlistRemove: "Quitar de la lista de seguimiento"
    },
    detailTitle: "Precio y gráfico de {name} ({symbol})",
    empty: "Ahora mismo no hay acciones tokenizadas disponibles en Base.",
    error: "No se pudieron cargar tus saldos de acciones. Inténtalo más tarde.",
    holdings: "Tus saldos de acciones (Base)",
    holdingsListed: "{count} stocks are listed",
    ownerRequired:
      "Connect the wallet that owns this Lens account to view stock balances.",
    pageTitle: "Stocks",
    pending: "Cargando saldos de acciones…",
    portfolioAria: "Stock portfolio summary",
    portfolioBreakdownOpen: "Open the portfolio breakdown",
    portfolioBreakdownTitle: "Stock portfolio",
    portfolioCopyImage: "Copy image",
    portfolioImageCopied: "Portfolio image copied",
    portfolioOthers: "Others",
    portfolioUnpriced: "{count} sin precio",
    portfolioValue: "Portfolio value",
    premium: {
      above: "En Base cotiza un {percent} por encima del valor de la acción",
      below: "En Base cotiza un {percent} por debajo del valor de la acción",
      hint: "Compara el precio al que se negocia el token en Base con el precio de la propia acción.",
      inLine: "En Base cotiza en línea con el valor de la acción"
    },
    pricing: "Esperando precio…",
    shareOnHey: "Share on Hey",
    shareOnX: "Share on X",
    sharePortfolio: "Share portfolio",
    stats: {
      dayRange: "Rango del día",
      liquidity: "Liquidez del pool en Base",
      previousClose: "Cierre anterior",
      source:
        "Datos de la acción: Yahoo Finance. Datos del pool: GeckoTerminal.",
      title: "Datos clave",
      volume: "Volumen 24 h en Base",
      yearRange: "Rango de 52 semanas"
    },

    whatIf: {
      amountAria: "Importe",
      note: "Según precios pasados. No garantiza el futuro.",
      pickAria: "Elige una empresa",
      sentence: "Si hubieras puesto {amount} en {name} {period}, hoy tendrías",
      share: "Compartir",
      title: "¿Y si hubieras comprado?"
    }
  },
  stockLoan: {
    add: "Añadir",
    addAmount: "Añadir {amount} {symbol}",
    addHint: "Añadirlo amplía tu margen de seguridad",
    borrowNeedsMore: "Añade garantía antes",
    borrowTab: "Pedir",
    cardFigure: "Con tus acciones, hasta",
    cardInvite:
      "Deja una de estas acciones como garantía y recibe hasta el {percent} de su valor en USDC. La acción sigue siendo tuya.",
    cardRate: "{percent} de interés al año",
    changed:
      "Los precios o las condiciones acaban de cambiar. Revisa el importe otra vez.",
    collateral: "Tu garantía",
    collateralAdded: "Garantía añadida",
    collateralKept:
      "La garantía no se puede vender, pero sigue contando en tu cartera.",
    collateralNote: "{amount} como garantía",
    collateralRemoved: "Las acciones están de vuelta en tu billetera",
    collateralTab: "Garantía",
    collateralTag: "en garantía",
    connect: "Conecta una billetera para continuar.",
    done: "Listo",
    filter: "Sirven de garantía",
    freeInPool: "Libre en el fondo",
    getUsdc: "Obtener {amount} USDC",
    getUsdcIdle: "Obtener USDC",
    howCollateral:
      "Dejas tu acción como garantía. Sigue siendo tuya y sigue contando en tu cartera.",
    howRepay:
      "Devuélvelo cuando quieras, no hay fecha límite. Tu acción vuelve cuando el préstamo queda saldado.",
    howRisk:
      "Hey te mantiene en un límite seguro: no se vende nada hasta que tu acción pierda cerca de un tercio de su valor. Por debajo, se vende una parte para cubrir el préstamo.",
    howUsdc:
      "Los USDC llegan a tu cartera en segundos. El interés es del {percent} al año y puede cambiar.",
    inWallet: "{amount} en tu billetera",
    keepsShares: "Sigue siendo tuya",
    lendAmount: "Depositar {amount} USDC",
    lendBalance: "Tus USDC prestados",
    lendDone: "USDC depositados",
    lendNote:
      "Tus USDC se prestan a quienes dejan acciones como garantía. Para retirarlos tiene que haber USDC libres en el fondo.",
    lendOffer: "Gana con tus USDC",
    lendPowered: "Tus USDC van a Aave V4.",
    lendRate: "{percent} al año",
    lendTab: "Depositar",
    loan: "Tu préstamo en USDC",
    loanLeft: "Deuda restante",
    lockedEmpty: "Ahora mismo no quedan USDC para prestar",
    lockedFull: "El límite de garantía está lleno",
    lockedPaused: "En pausa por ahora",
    manageCollateral: "Gestionar garantía",
    marketUnavailable: "No se pudieron cargar las condiciones del préstamo.",
    needBody:
      "Cuando la tengas, déjala aquí como garantía y recibe hasta el {percent} de su valor en USDC. La acción sigue siendo tuya.",
    needMore: "Necesitas un poco más de {symbol}",
    needOne: "Primero necesitas una de estas acciones",
    needStock: "Primero necesitas algo de {symbol}",
    netValue: "Descontando tu préstamo {value}",
    noDebt: "Sin deuda",
    noDueDate: "Sin vencimiento",
    notCollateral: "No se usa como garantía",
    noteBody: "Hasta el {percent} de su valor en USDC, sin vender",
    noteTitle: "Sirve de garantía",
    nothingToAdd: "No tienes otra acción que sirva de garantía.",
    offer: "Consigue USDC sin vender",
    overLimit: "El límite seguro es de {value} USDC.",
    payAmount: "Pagar {amount} USDC",
    payIdle: "Devolver",
    payOff: "Pagar todo el préstamo",
    penalty: "Penalización si se vende",
    pickAmount: "Elige un importe",
    pickHint:
      "Cuando elijas un importe, aquí verás cuánto puede bajar el precio.",
    powered: "El préstamo viene de Aave V4.",
    priceFrozen:
      "La bolsa está cerrada y abre el {time}. El precio puede saltar en ese momento, así que deja margen.",
    putUp: "Dejar garantía",
    readError:
      "No se pudieron leer tus acciones en garantía, por eso faltan aquí.",
    receivedTitle: "Los USDC están en tu billetera",
    removable: "Se pueden retirar hasta {amount}",
    remove: "Retirar",
    removeAmount: "Retirar {amount} {symbol}",
    repaid: "Pago recibido",
    repaidAll: "Tu préstamo está pagado",
    repayTab: "Devolver",
    returned: "De vuelta en tu billetera",
    safety: "Margen de seguridad",
    safetyFixAdd:
      "Paga {usdc} USDC o añade {amount} {symbol} para volver a estar a salvo.",
    safetyFixPay: "Paga {usdc} USDC para volver a estar a salvo.",
    salePrice: "Precio de venta",
    saleValue: "Valor de venta",
    sellLocked:
      "{amount} de tus acciones están en garantía. Retíralas primero para venderlas.",
    stateRisk: "En riesgo",
    stateSafe: "Seguro",
    stateWarn: "Atención",
    stepApprove: "Dar permiso",
    stepBorrow: "Obtener USDC",
    stepCollateral: "Dejar la garantía",
    stepDone: "Listo",
    stepFailed:
      "Este paso no se completó. Puedes intentarlo de nuevo sin riesgo.",
    stepLend: "Depositar USDC",
    stepRepay: "Devolver",
    stepUnlend: "Retirar USDC",
    stepWithdraw: "Recuperar las acciones",
    tabsAria: "Acción del préstamo",
    takeBack: "Recuperar mis acciones",
    takeBackHint: "Toda la garantía, cuando se cierre el préstamo",
    today: "Hoy",
    unlendAmount: "Retirar {amount} USDC",
    unlendDone: "Los USDC están de vuelta en tu billetera",
    unlendTab: "Retirar",
    upTo: "Hasta {value}",
    useOther: "Usar {symbol} en su lugar",
    willSell:
      "Si {symbol} baja un {percent}, se vende parte de tus acciones para cubrir el préstamo.",
    willSellAll:
      "Si tu garantía pierde un {percent} en total, se vende una parte para cubrir el préstamo.",
    yearlyInterest: "Interés anual",
    yearlyInterestVariable: "Interés anual (variable)",
    yearlyYield: "Rendimiento anual (variable)",
    youDeposit: "Depositas",
    youPay: "Pagas",
    youWithdraw: "Retiras"
  },
  tokenizedStock: {
    buy: "Comprar {symbol}",
    cardAria: "Tarjeta de acción tokenizada {symbol}",
    cardsLabel: "Tarjetas de acciones en esta publicación",
    chartLoading: "Cargando el gráfico de precios.",
    chartSummary: "Gráfico de precio de {symbol} en {range}, de {from} a {to}",
    chartUnavailable: "Todavía no hay historial de precios de esta acción.",
    complianceLink: "Más información",
    disclaimer: "No se ofrece a personas de EE. UU. (Regulation S).",
    lastClose: "Mercado cerrado · último cierre {time}",
    priceUnavailable: "Todavía sin precio",
    priceUnavailableBody:
      "Todavía no se ha publicado un precio para {name}. Aparecerá aquí en cuanto lo haya.",
    range: {
      "1D": "1 día",
      "1M": "1 mes",
      "1Y": "1 año",
      "5D": "5 días",
      "5Y": "5 años",
      "6M": "6 meses",
      MAX: "Máximo",
      YTD: "En lo que va de año"
    },
    rangeAria: "Rango del gráfico",
    sell: "Vender",
    staleNotice: "Puede que este precio no esté actualizado.",
    totalSupply: "Oferta total {value}",
    trade: {
      addFunds: "Añadir {symbol}",
      approvalDoneSwapFailed:
        "La aprobación se completó, pero la operación no. Puedes volver a intentarlo con seguridad.",
      balanceLabel: "Saldo {value} {symbol}",
      balanceUnavailable: "Saldo no disponible",
      bestQuoteLabel: "Mejor cotización",
      buyAria: "Comprar {symbol} en Hey sobre Base",
      buyTab: "Comprar",
      cashAssetAria: "Activo para pagar o recibir",
      confirmInWallet: "Confirma en tu cartera. Esto puede tardar un momento.",
      connectWallet: "Conectar cartera",
      fundingLink: "Añadir fondos en Base",
      insufficientGas:
        "Mantén algo de ETH en Base para pagar la comisión de red.",
      insufficientToken: "No hay suficiente {symbol} en Base.",
      maxButton: "Máx.",
      noPriceShort: "Precio pendiente",
      priceImpactLabel: "Impacto en el precio",
      progressLabel: "Progreso de la operación",
      quickAmountsAria: "Importes rápidos",
      quoteFailed:
        "No hay precio disponible para este importe. Prueba con un importe menor.",
      quoteNoLiquidity:
        "Esta acción todavía no se puede comprar ni vender en Base.",
      receiptTitle: "Operación confirmada",
      receiveValueUsd: "≈ {value}",
      sellAria: "Vender {symbol} en Hey sobre Base",
      sellTab: "Vender",
      shallowPoolNotice:
        "Esta acción se negocia poco en Base, así que la operación se ejecuta a {percent} del precio de mercado. Recibes la cantidad que ves arriba.",
      shareTrade: "Compartir",
      sideAria: "Dirección de la operación",
      tradingUnavailable: "El trading no está disponible en este momento.",
      tradingUnavailableShort: "No disponible",
      transfersPaused: "El trading de esta acción está en pausa.",
      transfersPausedShort: "En pausa",
      unitPriceLabel: "Precio",
      viewTransaction: "Ver transacción",
      waitingForPrice:
        "La compra y la venta se activan automáticamente en cuanto se publique un precio.",
      youPay: "Pagas",
      youReceive: "Recibes"
    },
    updatedAt: "Última actualización {time}"
  },
  wallet: {
    activity: {
      empty: "Aún no hay pagos. Tu primera publicación puede cambiarlo.",
      loadError: "No se pudieron cargar los ingresos. Inténtalo más tarde.",
      loadMore: "Ver días anteriores",
      retry: "Reintentar",
      viewOnExplorer: "Ver en el explorador"
    },
    addressCopied: "Dirección de cuenta Lens copiada",
    addressCopyFailed: "No se pudo copiar la dirección",
    balance: "Saldo",
    bridge: "Puente",
    bridgeNote: "Otras redes",
    copyAddressLabel: "Copiar dirección de cuenta Lens",
    deposit: {
      title: "Depositar"
    },
    depositNote: "Añade dinero",
    earnings: "Tus ganancias",
    earningsNote:
      "Ganas cuando dan me gusta, responden o comparten tus publicaciones.",
    lastWeek: "Últimos 7 días",
    lensAccount: "Cuenta Lens",
    lensOnly: "Envía a ella solo en la red Lens.",
    notLoggedIn: {
      pageTitle: "Billetera"
    },
    paymentCount: "{count} pagos",
    paymentCountOne: "{count} pago",
    payments: "Pagos",
    showAllPayments: "Ver los {count}",
    stocksNote: "Compra, vende y pide prestado con ellas",
    title: "Billetera",
    withdraw: {
      amountExceedsBalance: "La cantidad supera el saldo",
      available: "Disponible: {amount} {symbol}",
      connectOwnerHint: "Conecta la billetera que posee esta cuenta Lens",
      insufficientFunds: "Fondos insuficientes",
      kept: "Queda para comisiones de red",
      title: "Retirar",
      withdrawalFailed: "La retirada falló",
      withdrawalSuccessful: "Retirada realizada correctamente"
    },
    withdrawNote: "A tu cartera"
  },
  webPush: {
    dismiss: "Cerrar",
    enable: "Activar notificaciones",
    enabling: "Activando…",
    notNow: "Ahora no",
    promptBody:
      "¿Quieres recibir notificaciones de me gusta, comentarios, seguidos y propinas cuando Hey esté cerrado?",
    promptTitle: "¿Activar notificaciones?"
  }
};

export default es;
