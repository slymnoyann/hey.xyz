import type { ReferralPageContent } from "./en";

export const referralPageFr: ReferralPageContent = {
  pageTitle: "Programme de parrainage • Hey",
  sections: {
    eligibility: {
      heading: "Qui peut participer",
      paragraph:
        "Les membres Basic, Pro et Ultra actifs peuvent générer des liens de parrainage et gagner des HP de parrainage. Votre lien utilise votre nom d'utilisateur Hey et ressemble à hey.xyz/?ref=votrenom."
    },
    howItWorks: {
      bullets: [
        "Partagez votre lien de parrainage personnel avec quelqu'un de nouveau sur Hey.",
        "La personne s'inscrit sur Hey et termine l'onboarding.",
        "Lors de son premier commentaire, repost ou citation payé, vous recevez 5 HP (Hey Points).",
        "Chaque filleul ne peut déclencher cette récompense qu'une fois. L'auto-parrainage n'est pas autorisé."
      ],
      heading: "Comment ça marche"
    },
    intro: {
      heading: "Invitez des amis, gagnez des Hey Points",
      paragraph:
        "Le programme de parrainage Hey récompense les membres Premium actifs lorsque de nouveaux utilisateurs rejoignent via leur lien et effectuent leur première action sociale payante sur la plateforme."
    },
    more: {
      heading: "En savoir plus",
      leaderboard: {
        afterLink:
          " pour les classements de tous les temps incluant les HP de parrainage.",
        beforeLink: "Consultez le ",
        linkLabel: "classement"
      },
      settings: {
        afterLink: " pour copier votre lien personnel.",
        beforeLink: "Allez dans ",
        linkLabel: "Paramètres → Parrainage"
      },
      socialPayment: {
        afterLink: " pour comprendre le fonctionnement des actions payantes.",
        beforeLink: "Lisez la page ",
        linkLabel: "Social payment"
      }
    },
    rewards: {
      heading: "Ce que vous gagnez",
      paragraph:
        "Les HP de parrainage s'ajoutent à votre total Hey Points de tous les temps sur le classement. Ils ne modifient pas les gains on-chain en GHO affichés sur votre profil. Le classement de la campagne de juin est séparé et n'est pas affecté par les HP de parrainage."
    }
  },
  title: "Programme de parrainage",
  updatedAt: "20 juin 2026",
  updatedLabel: "Mis à jour"
};
