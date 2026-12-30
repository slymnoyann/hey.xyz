import type { PrivacyPageContent } from "./en";

export const privacyPageFr: PrivacyPageContent = {
  links: {
    allAboutDnt: "https://allaboutdnt.com",
    gaOptOut: "https://tools.google.com/dlpage/gaoptout",
    googleAnalyticsInfo: "https://support.google.com/analytics/answer/6004245",
    googlePrivacy: "https://policies.google.com/privacy"
  },
  pageTitle: "Politique de confidentialité",
  sections: {
    analytics: {
      googleBold: "Google Analytics",
      heading: "5. Analyses",
      p1AfterGoogle:
        ", un service d'analyse web fourni par Google LLC (« Google »), pour mesurer le trafic, l'utilisation et les tendances, et améliorer le Site. Google Analytics utilise des cookies et des technologies similaires pour collecter des informations telles que la fréquence des visites, les pages consultées et les autres sites utilisés avant la visite du Site. Nous pouvons également envoyer des événements personnalisés à Google Analytics lorsque vous interagissez avec des fonctionnalités du Site (par exemple, pour comprendre quelles parties du produit sont utilisées). Ces informations sont agrégées ou autrement traitées par Google conformément aux politiques de Google, et non aux nôtres.",
      p1BeforeGoogle: "Nous utilisons ",
      p2AfterAnalyticsLink:
        ". Google peut traiter des informations sur des serveurs situés aux États-Unis ou dans d'autres pays.",
      p2BeforeAnalyticsLink: "",
      p2BeforeGooglePrivacy:
        "Pour en savoir plus sur la collecte et le traitement des données par Google, consultez la politique de confidentialité de Google à",
      p2Middle: "et les informations de Google sur Google Analytics à",
      p3: "Nous pouvons ajouter ou remplacer des outils d'analyse de temps à autre. Le cas échéant, nous mettrons à jour cette politique de confidentialité en conséquence. La politique de confidentialité de chaque fournisseur régit ses pratiques en matière de données ; consultez ces politiques avant d'utiliser le Site."
    },
    changesToPolicy: {
      heading: "9. Modifications de la politique",
      paragraph:
        "Nous nous réservons le droit de réviser et de republier cette politique de confidentialité à tout moment. Toute modification prend effet immédiatement dès la publication de la politique révisée. Pour éviter toute ambiguïté, votre utilisation continue du Site indique votre consentement à la politique de confidentialité révisée alors publiée."
    },
    children: {
      heading: "8. Enfants",
      paragraph:
        "Le Site s'adresse au grand public et n'est pas destiné aux enfants. Pour utiliser le Site, vous devez être légalement en mesure de conclure l'Accord. Nous ne collectons pas sciemment d'informations personnelles auprès d'enfants."
    },
    contact: {
      email: "support@hey.xyz",
      heading: "10. Contact",
      text: "Si vous avez des questions ou des commentaires sur cette politique de confidentialité, nos pratiques en matière de données ou notre conformité aux lois applicables, veuillez nous contacter à"
    },
    dataSecurity: {
      heading: "7. Sécurité des données",
      paragraph:
        "Nous mettons en œuvre et maintenons des mesures de sécurité administratives, physiques et techniques raisonnables pour aider à protéger les informations vous concernant contre la perte, le vol, l'utilisation abusive, l'accès non autorisé, la divulgation, l'altération et la destruction. Néanmoins, la transmission via Internet n'est pas totalement sécurisée et nous ne pouvons garantir la sécurité des informations vous concernant."
    },
    informationCollection: {
      heading: "2. Collecte d'informations",
      intro:
        "Nous pouvons collecter les informations suivantes vous concernant lorsque vous utilisez le Site :",
      optionalInfo:
        "Vous pouvez choisir de nous fournir volontairement d'autres informations que nous n'avons pas sollicitées ; dans ce cas, vous êtes seul responsable de ces informations.",
      providedInfo:
        "Les informations que vous fournissez, telles que les commentaires, questions et signalements de problèmes.",
      trackingIntro:
        "Nous pouvons utiliser des technologies de suivi pour collecter automatiquement des informations, notamment :",
      trackingItems: [
        {
          bold: "Fichiers journaux",
          text: ", pour enregistrer les événements ou erreurs survenant lors de l'utilisation du Site."
        },
        {
          bold: "Cookies et technologies similaires",
          text: ", y compris ceux utilisés pour les fonctionnalités essentielles du Site et pour les analyses décrites dans la section Analyses ci-dessous."
        },
        {
          bold: "Informations publiques",
          text: ", des données d'activité publiquement visibles et/ou accessibles sur les blockchains. Cela peut inclure des adresses blockchain et des informations concernant les NFT dans les portefeuilles."
        }
      ]
    },
    overview: {
      afterTerms:
        "et tout autre accord écrit pour l'utilisation du Site. Vous acceptez également notre collecte et notre utilisation de toute donnée personnelle (tel que décrit ici) ainsi que les caractéristiques de la technologie blockchain publique/sans permission.",
      beforeTerms:
        "En accédant au Site, vous acceptez non seulement cette politique de confidentialité, mais aussi nos",
      heading: "1. Aperçu",
      p2: "Cette politique de confidentialité (la « politique de confidentialité ») décrit de manière complète comment Hey (« nous », « notre » ou « nos ») collecte, utilise et partage des informations vous concernant en lien avec le site web « hey.xyz », ainsi que vos droits et choix concernant ces informations.",
      p3: "En accédant ou en utilisant le Site, vous acceptez et assumez certaines caractéristiques inhérentes liées à l'enregistrement de données sur la blockchain. Les interactions avec Lens reposent sur des contrats intelligents stockés sur une blockchain publiquement disponible, des jetons cryptographiques générés par ces contrats intelligents et d'autres logiciels, applications et systèmes émergents qui interagissent avec des réseaux basés sur la blockchain. L'une des caractéristiques définissantes de la technologie blockchain est que ses entrées sont immuables, ce qui signifie, en principe technique, qu'elles ne peuvent généralement être supprimées ou modifiées par personne. Si vous n'êtes pas à l'aise avec la nature intrinsèquement immuable et publique de toutes les entrées sur la blockchain, vous ne devez pas utiliser notre Site."
    },
    rightsAndChoices: {
      cookiesAnalytics: {
        afterOptOutLink: ".",
        beforeOptOutLink: "",
        bold: "Cookies et analyses",
        text: ". Nous utilisons des cookies et des technologies similaires nécessaires au fonctionnement du Site, ainsi que ceux utilisés par Google Analytics comme décrit ci-dessus. Vous pouvez contrôler les cookies via les paramètres de votre navigateur (la désactivation des cookies peut affecter le fonctionnement du Site). Vous pouvez en savoir plus sur les options de désinscription des analyses de Google via"
      },
      doNotTrack: {
        afterDntLink: ".",
        beforeDntLink: "",
        bold: "Do Not Track",
        text: ". Les paramètres de votre navigateur peuvent vous permettre de transmettre automatiquement un signal « Do Not Track » aux services en ligne que vous visitez. Notez toutefois qu'il n'existe pas de consensus sectoriel sur ce que les opérateurs de sites et d'applications doivent faire concernant ces signaux. En conséquence, sauf si la loi est interprétée comme nous l'imposant, nous ne surveillons pas et n'agissons pas concernant les signaux « Do Not Track ». Pour en savoir plus sur « Do Not Track », consultez"
      },
      heading: "6. Vos droits et choix",
      intro:
        "Selon votre lieu de résidence, vous pouvez disposer de droits concernant les données personnelles. De plus, vous pouvez faire certains choix via votre navigateur ou appareil :"
    },
    thirdParties: {
      heading: "4. Tiers",
      paragraph:
        "Cette politique de confidentialité ne s'applique pas aux sites web, applications, produits ou services que nous ne possédons pas ou ne contrôlons pas. Par exemple, vos interactions avec un portefeuille EVM sont régies par les politiques de confidentialité applicables de ce portefeuille."
    },
    useOfInformation: {
      heading: "3. Utilisation des informations",
      paragraph:
        "Nous pouvons avoir besoin de les utiliser pour exploiter et gérer les services sur ce Site (ou ailleurs), vous fournir une assistance, nous assurer de respecter les lois et réglementations, et renforcer la sécurité du Site ou apporter d'autres améliorations - y compris comprendre comment le Site est utilisé via les analyses décrites ci-dessous."
    }
  },
  termsConditions: "Conditions générales",
  title: "Politique de confidentialité",
  updatedAt: "15 mai 2026",
  updatedLabel: "Mis à jour"
};
