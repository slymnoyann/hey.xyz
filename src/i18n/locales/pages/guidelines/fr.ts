import type { GuidelinesPageContent } from "./en";

export const guidelinesPageFr: GuidelinesPageContent = {
  intro:
    "Afin de protéger l'ensemble des personnes utilisant Hey et de prévenir le spam, nous avons défini des règles. Veuillez les lire attentivement et vous y reporter à chaque fois que vous publiez sur Hey ou que vous modifiez votre compte.",
  pageTitle: "Règles de la communauté",
  sections: {
    copyright: {
      heading: "Droits d'auteur et marques",
      text: "Il vous est interdit de porter atteinte aux droits de propriété intellectuelle d'autrui, y compris au droit d'auteur et aux droits sur les marques."
    },
    feedback: {
      beforeLink:
        "Si vous souhaitez nous faire part de vos observations sur ces règles ou si vous avez des questions, veuillez ",
      contactUs: "nous contacter",
      heading: "Commentaires"
    },
    impersonation: {
      heading: "Usurpation d'identité",
      p1: "Il vous est interdit d'usurper l'identité d'autrui sur Hey.",
      p2: "Nous comprenons que certaines personnes souhaitent créer des comptes reprenant le nom de personnalités connues à titre parodique. Si vous le faites, veuillez utiliser la section « À propos de moi » de votre compte pour indiquer clairement aux autres utilisateurs et utilisatrices qu'il s'agit d'un compte parodique. Cette mention doit être aisément visible et compréhensible.",
      suspension: {
        bold: "Il s'agit d'une décision ou d'une fonctionnalité propre à Hey, et non d'une décision ou d'une fonctionnalité adoptée au niveau du protocole.",
        heading: "Suspension",
        p1: "La suspension d'un compte ne vise que l'accès à Hey et non l'accès au réseau Lens. Les décisions de suspension sont prises par l'équipe Hey et ne résultent pas d'un processus entièrement automatisé.",
        p2: "Nous nous réservons le droit de supprimer tout compte contrevenant à ces règles, avec ou sans préavis."
      }
    },
    nudity: {
      heading: "Nudité",
      intro:
        "Hey n'est pas un espace pour afficher, partager ou promouvoir les types de contenus suivants :",
      listItems: ["Nudité", "Contenu à caractère sexuel"],
      outro:
        "Veuillez veiller à ce que Hey demeure convenable pour tous les publics (notamment en ce qui concerne les images, vidéos, fichiers audio et liens)."
    },
    safety: {
      heading: "Sécurité",
      intro:
        "Il vous est interdit d'afficher, de partager ou de promouvoir les éléments suivants :",
      listItems: [
        "Violence",
        "Maltraitance",
        "Harcèlement",
        "Discours haineux",
        "Contenu nuisible (y compris l'automutilation et le contenu faisant référence au suicide)",
        "Contenu illicite ou contraire au droit"
      ]
    },
    spam: {
      heading: "Spam",
      intro: "Il vous est interdit d'utiliser Hey comme plateforme visant à :",
      listItems: [
        "Manipuler d'autres utilisateurs ou utilisatrices",
        "Créer un très grand nombre de comptes",
        "Diffuser de manière excessive des contenus de toute nature (« spam »)",
        "Pratiquer le farming d'airdrops de façon abusive"
      ],
      outro:
        "Si votre compte est suspendu, il vous est interdit de créer de nouveaux comptes."
    }
  },
  title: "Règles de la communauté"
};
