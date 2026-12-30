import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageFr: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "La collecte quotidienne des données a commencé le {date}.",
    emptyBody:
      "Nous collectons encore les vues quotidiennes : rien à afficher pour cette période pour l’instant. Ton total global n’est pas affecté.",
    emptyTitle: "Pas encore assez de données",
    legendNoData: "Pas encore collecté",
    scaleLabel: "Vues quotidiennes",
    tooltipViews: "{count} vues",
    weeklyLabel: "Vues hebdomadaires"
  },
  empty: {
    body: "Tu n’as rien publié sur la période choisie. Essaie une période plus longue.",
    title: "Aucune publication sur cette période"
  },
  engagement: {
    note: "Sur les publications de cette période",
    title: "Engagement"
  },
  error: "Impossible de charger tes statistiques. Réessaie.",
  errorRetry: "Réessayer",
  formats: {
    labels: {
      article: "Article",
      audio: "Audio",
      image: "Photo",
      link: "Lien",
      other: "Autre",
      text: "Texte",
      video: "Vidéo"
    },
    title: "Ce qui marche le mieux"
  },
  hours: {
    title: "Quand publier"
  },
  lifetimeNote:
    "Les vues globales incluent aussi celles d’avant le comptage quotidien. Les jours suivent l’UTC ; les heures de publication, ton horloge. Le taux d’engagement correspond aux interactions divisées par les vues.",
  pageTitle: "Statistiques • Hey",
  perPostNote: "Vues moyennes par publication",
  posts: {
    empty: "Aucune publication sur cette période.",
    engagements: "{count} interactions",
    rangeViews: "{count} vues",
    rate: "Taux {rate}",
    showLess: "Afficher moins",
    showMoreWithCount: "Afficher {count} de plus",
    sortLabel: "Trier les publications par",
    sorts: {
      engagements: "Engagement",
      rate: "Taux",
      views: "Vues"
    },
    title: "Tes publications"
  },
  range: {
    label: "Période",
    options: {
      "1y": "1A",
      "2w": "2S",
      "3m": "3M",
      "4w": "4S",
      "7d": "7J"
    }
  },
  share: {
    button: "Partager la carte",
    copyImage: "Copier l’image",
    copyText: "Copier le texte",
    dialogTitle: "Partager la carte de statistiques",
    download: "Télécharger",
    imageCopied: "Image copiée",
    postTextLabel: "Texte à partager",
    shareOnHey: "Partager sur Hey",
    textCopied: "Texte copié"
  },
  stats: {
    averagePerPost: "Vues par publication",
    ceilingNote:
      "Seules tes {count} publications les plus récentes ont été comptées.",
    change: "vs période précédente",
    dailyAverage: "Moyenne quotidienne",
    engagements: "Interactions",
    lifetimeViews: "Vues globales",
    peakDay: "Meilleur jour",
    postsPublished: "Publications",
    rangeViews: "Vues",
    rate: "Taux d’engagement",
    scanning: "Lecture de tes publications…"
  },
  subtitle: "Les performances de tes publications sur Hey.",
  title: "Statistiques",
  upgradePrompt: {
    afterLink: " pour voir combien de vues obtiennent tes publications.",
    beforeLink: "Les statistiques sont réservées aux membres Premium actifs. ",
    linkLabel: "Abonne-toi à Premium"
  },
  weekdays: {
    note: "Vues moyennes par jour",
    title: "Jours les plus actifs"
  }
};
