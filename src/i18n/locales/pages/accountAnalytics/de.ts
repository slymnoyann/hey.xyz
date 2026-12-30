import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageDe: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Die tägliche Datenerfassung begann am {date}.",
    emptyBody:
      "Wir sammeln noch tägliche Aufrufdaten, daher gibt es für diesen Zeitraum noch nichts darzustellen. Deine Gesamtzahl ist davon nicht betroffen.",
    emptyTitle: "Noch nicht genug Daten",
    legendNoData: "Noch nicht erfasst",
    scaleLabel: "Tägliche Aufrufe",
    tooltipViews: "{count} Aufrufe",
    weeklyLabel: "Wöchentliche Aufrufe"
  },
  empty: {
    body: "Du hast im gewählten Zeitraum keine Beiträge veröffentlicht. Versuch einen längeren Zeitraum.",
    title: "Keine Beiträge in diesem Zeitraum"
  },
  engagement: {
    note: "Bei Beiträgen, die du in diesem Zeitraum veröffentlicht hast",
    title: "Interaktion"
  },
  error:
    "Deine Statistiken konnten nicht geladen werden. Bitte versuch es erneut.",
  errorRetry: "Erneut versuchen",
  formats: {
    labels: {
      article: "Artikel",
      audio: "Audio",
      image: "Foto",
      link: "Link",
      other: "Sonstiges",
      text: "Text",
      video: "Video"
    },
    title: "Was am besten funktioniert"
  },
  hours: {
    title: "Wann posten"
  },
  lifetimeNote:
    "Aufrufe insgesamt enthalten auch Aufrufe aus der Zeit vor der täglichen Zählung. Tage folgen UTC, Posting-Stunden deiner eigenen Uhr. Die Interaktionsrate ist Interaktionen geteilt durch Aufrufe.",
  pageTitle: "Statistiken • Hey",
  perPostNote: "Durchschnittliche Aufrufe pro Beitrag",
  posts: {
    empty: "Keine Beiträge in diesem Zeitraum.",
    engagements: "{count} Interaktionen",
    rangeViews: "{count} Aufrufe",
    rate: "{rate} Rate",
    showLess: "Weniger anzeigen",
    showMoreWithCount: "{count} weitere anzeigen",
    sortLabel: "Beiträge sortieren nach",
    sorts: {
      engagements: "Interaktion",
      rate: "Rate",
      views: "Aufrufe"
    },
    title: "Deine Beiträge"
  },
  range: {
    label: "Zeitraum",
    options: {
      "1y": "1J",
      "2w": "2W",
      "3m": "3M",
      "4w": "4W",
      "7d": "7T"
    }
  },
  share: {
    button: "Karte teilen",
    copyImage: "Bild kopieren",
    copyText: "Text kopieren",
    dialogTitle: "Statistikkarte teilen",
    download: "Herunterladen",
    imageCopied: "Kartenbild kopiert",
    postTextLabel: "Text zum Teilen",
    shareOnHey: "Auf Hey teilen",
    textCopied: "Text kopiert"
  },
  stats: {
    averagePerPost: "Aufrufe pro Beitrag",
    ceilingNote: "Nur deine neuesten {count} Beiträge wurden gezählt.",
    change: "ggü. vorherigem Zeitraum",
    dailyAverage: "Tagesdurchschnitt",
    engagements: "Interaktionen",
    lifetimeViews: "Aufrufe insgesamt",
    peakDay: "Bester Tag",
    postsPublished: "Veröffentlichte Beiträge",
    rangeViews: "Aufrufe",
    rate: "Interaktionsrate",
    scanning: "Deine Beiträge werden gelesen…"
  },
  subtitle: "So schneiden deine Beiträge auf Hey ab.",
  title: "Statistiken",
  upgradePrompt: {
    afterLink: ", um zu sehen, wie viele Aufrufe deine Beiträge bekommen.",
    beforeLink: "Statistiken sind für aktive Premium-Mitglieder verfügbar. ",
    linkLabel: "Abonniere Premium"
  },
  weekdays: {
    note: "Durchschnittliche Aufrufe pro Tag",
    title: "Stärkste Tage"
  }
};
