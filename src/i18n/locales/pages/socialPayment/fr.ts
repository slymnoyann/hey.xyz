import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageFr: SocialPaymentPageContent = {
  metaDescription:
    "Sur Hey, l'engagement réel rémunère les créateurs. Commentaires, reposts et citations envoient automatiquement de la valeur à l'auteur de la publication d'origine.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Vous écrivez la publication. Les autres paient de petits frais pour commenter, reposter ou citer.",
        "Votre part arrive dans votre portefeuille dès que leur transaction est confirmée. Pas de bouton de réclamation, pas de salle d'attente.",
        "Les réponses plus bas dans le fil vous paient toujours en tant qu'auteur de la publication d'origine.",
        "Les likes restent gratuits. Ce sont les actions payantes qui financent les créateurs.",
        "Les mêmes règles pour tous. Pas de seuil de followers, pas de niveaux spéciaux."
      ],
      heading: "Pourquoi les créateurs aiment ça",
      paragraph:
        "Les bonnes publications méritent plus que des likes. Sur Hey, quand quelqu'un agit vraiment sur votre post, une partie de ce qu'il paie vous revient. C'est intégré à l'app, réglé on-chain, et assez simple pour que vous oubliiez la technique et continuiez à créer."
    },
    fees: {
      example:
        "Imaginez : vous publiez un post, quelqu'un paie pour laisser un commentaire. Voici où va son {symbol} (hors gas réseau).",
      heading: "Ce que ça coûte",
      note: "Tout est réglé en une seule confirmation. Vous n'avez pas à courir après les paiements ensuite.",
      tableIntro: "Montants actuels sur Hey (en {symbol}, hors gas) :"
    },
    intro: {
      heading: "Publiez. Soyez payé quand les gens arrivent.",
      paragraph:
        "Hey Social Payment transforme commentaires, reposts et citations en vrai soutien pour les créateurs. Une petite commission en {symbol} est payée par la personne qui agit. Une part va à l'auteur de la publication d'origine. Une part soutient le réseau. Les montants sont fixés on-chain, et votre portefeuille affiche toujours le total avant confirmation."
    },
    more: {
      heading: "Prochaines étapes",
      items: {
        changes: {
          afterLink:
            " pour voir comment Hey s'articule. Si des frais diffèrent un jour, faites confiance au montant dans votre portefeuille.",
          beforeLink: "Les frais peuvent évoluer avec les mises à jour. Lisez ",
          linkLabel: "Comment fonctionne Hey"
        },
        leaderboard: {
          afterLink: " pour voir qui gagne le plus sur cette période.",
          beforeLink: "Parcourez le ",
          linkLabel: "classement des récompenses créateurs"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Nouveau ici ? Commencez par ",
          linkLabel: "Comment fonctionne Hey"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Vérifiez votre solde dans ",
          betweenLinks: ". Les détails juridiques sont dans les ",
          termsLabel: "Conditions générales",
          walletLabel: "Portefeuille du compte"
        }
      }
    },
    pay: {
      heading: "Quand vous interagissez avec les autres",
      paragraph:
        "Commenter, reposter ou citer ouvre une courte confirmation de portefeuille après publication. Ces frais sont votre façon de soutenir le créateur dont vous enrichissez le post. Le gas réseau est à part. Si vous interagissez avec votre propre publication d'origine, vous payez quand même les frais, mais la part auteur va à la trésorerie pour que vous ne puissiez pas gonfler vos propres gains."
    },
    scenarios: {
      heading: "Ce que ça donne au quotidien",
      intro:
        "Quelques moments du quotidien. Sans jargon, juste ce qui se passe.",
      items: [
        {
          answer:
            "Ils confirment de petits frais. Votre part arrive automatiquement. Vous continuez à créer ; le paiement se gère tout seul.",
          question: "Quelqu'un commente votre publication."
        },
        {
          answer:
            "Vous êtes quand même payé. Les réponses imbriquées soutiennent l'auteur de la publication d'origine (vous), pas seulement la dernière personne qui a parlé.",
          question: "La conversation continue sous votre publication."
        },
        {
          answer:
            "Citations et reposts suivent la même logique : ils ont payé pour amplifier votre post, et votre part auteur suit.",
          question: "Quelqu'un vous cite ou vous reposte."
        },
        {
          answer:
            "Vous payez de petits frais pour soutenir leur publication d'origine. Si vous répondez sous un commentaire, cette part va toujours à la personne qui a lancé le fil, pas au commentateur au milieu.",
          question: "Vous rejoignez la publication de quelqu'un d'autre."
        },
        {
          answer:
            "Vous pouvez. Les frais s'appliquent toujours, mais la part auteur va à la trésorerie. Engagement honnête, pas de truc pour s'auto-booster.",
          question: "Vous commentez votre propre publication."
        },
        {
          answer:
            "Publier un nouveau post utilise aussi Social Payment pour que la logique des frais reste attachée. Sur les nouveaux posts, le barème actuel envoie le montant intégral à la trésorerie du protocole. Voir le tableau ci-dessous.",
          question: "Vous publiez quelque chose de nouveau."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30 août 2026",
  updatedLabel: "Mis à jour"
};
