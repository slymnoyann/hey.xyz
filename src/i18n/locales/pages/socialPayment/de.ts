import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageDe: SocialPaymentPageContent = {
  metaDescription:
    "Auf Hey zahlt echtes Engagement Creator. Kommentare, Reposts und Zitate senden Wert automatisch an den Autor des Originalbeitrags.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Du schreibst den Beitrag. Andere zahlen eine kleine Gebühr, um zu kommentieren, zu reposten oder zu zitieren.",
        "Dein Anteil landet in deiner Wallet, sobald ihre Transaktion abgeschlossen ist. Kein Claim-Button, kein Warteraum.",
        "Antworten tiefer im Thread zahlen dich weiterhin als Autor des Originalbeitrags.",
        "Likes bleiben kostenlos. Bezahlte Aktionen sind es, die Creator finanzieren.",
        "Gleiche Regeln für alle. Keine Follower-Mindestzahlen, keine Sonderstufen."
      ],
      heading: "Warum Creator das mögen",
      paragraph:
        "Gute Beiträge verdienen mehr als Likes. Auf Hey geht, wenn jemand eine echte Aktion unter deinem Beitrag macht, ein Teil dessen, was er zahlt, an dich. Es steckt in der App, wird on-chain abgerechnet und ist so einfach, dass du die Technik vergessen und weiter erstellen kannst."
    },
    fees: {
      example:
        "Stell dir vor: Du veröffentlichst einen Beitrag, jemand zahlt für einen Kommentar. Hier geht sein {symbol} hin (vor Netzwerk-Gas).",
      heading: "Was es kostet",
      note: "Alles wird in einer Bestätigung abgerechnet. Du musst danach keine Zahlungen hinterherlaufen.",
      tableIntro: "Aktuelle Beträge auf Hey (in {symbol}, vor Gas):"
    },
    intro: {
      heading: "Posten. Bezahlt werden, wenn Leute kommen.",
      paragraph:
        "Hey Social Payment macht aus Kommentaren, Reposts und Zitaten echte Unterstützung für Creator. Eine kleine {symbol}-Gebühr zahlt die Person, die die Aktion ausführt. Ein Teil geht an den Autor des Originalbeitrags. Ein Teil unterstützt das Netzwerk. Beträge sind on-chain festgelegt, und deine Wallet zeigt dir vor der Bestätigung immer die Gesamtsumme."
    },
    more: {
      heading: "Nächste Schritte",
      items: {
        changes: {
          afterLink:
            ", um zu sehen, wie Hey zusammenhängt. Weicht eine Gebühr jemals ab, gilt der Betrag in deiner Wallet.",
          beforeLink: "Gebühren können sich mit Updates ändern. Lies ",
          linkLabel: "So funktioniert Hey"
        },
        leaderboard: {
          afterLink:
            ", um zu sehen, wer in diesem Zeitraum am meisten verdient.",
          beforeLink: "Schau dir die ",
          linkLabel: "Creator-Awards-Rangliste"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Neu hier? Starte mit ",
          linkLabel: "So funktioniert Hey"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Prüfe dein Guthaben in ",
          betweenLinks: ". Rechtliche Details stehen in den ",
          termsLabel: "Nutzungsbedingungen",
          walletLabel: "Konto-Wallet"
        }
      }
    },
    pay: {
      heading: "Wenn du mit anderen interagierst",
      paragraph:
        "Kommentieren, Reposten oder Zitieren öffnet nach dem Veröffentlichen eine kurze Wallet-Bestätigung. Diese Gebühr ist deine Unterstützung für den Creator, auf dessen Beitrag du aufbaust. Netzwerk-Gas kommt extra. Interagierst du mit deinem eigenen Originalbeitrag, zahlst du die Gebühr trotzdem, aber der Autorenanteil geht in die Treasury, damit du deine eigenen Einnahmen nicht aufblasen kannst."
    },
    scenarios: {
      heading: "So fühlt es sich im Alltag an",
      intro: "Ein paar alltägliche Momente. Kein Jargon, nur was passiert.",
      items: [
        {
          answer:
            "Sie bestätigen eine kleine Gebühr. Dein Anteil kommt automatisch. Du erstellst weiter; die Zahlung erledigt sich von selbst.",
          question: "Jemand kommentiert deinen Beitrag."
        },
        {
          answer:
            "Du wirst trotzdem bezahlt. Verschachtelte Antworten unterstützen den Autor des Originalbeitrags (dich), nicht nur die letzte Person, die gesprochen hat.",
          question: "Das Gespräch unter deinem Beitrag geht weiter."
        },
        {
          answer:
            "Zitate und Reposts folgen derselben Idee: Sie haben gezahlt, um deinen Beitrag zu verstärken, und dein Autorenanteil folgt.",
          question: "Jemand zitiert oder repostet dich."
        },
        {
          answer:
            "Du zahlst eine kleine Gebühr, um ihren Originalbeitrag zu unterstützen. Antwortest du unter einem Kommentar, geht dieser Anteil trotzdem an die Person, die den Thread gestartet hat, nicht an den Kommentierenden dazwischen.",
          question: "Du trittst dem Beitrag von jemand anderem bei."
        },
        {
          answer:
            "Das kannst du. Die Gebühr gilt trotzdem, aber der Autorenanteil geht in die Treasury. Ehrliches Engagement, keine Selbstboost-Tricks.",
          question: "Du kommentierst deinen eigenen Beitrag."
        },
        {
          answer:
            "Auch das Veröffentlichen eines neuen Beitrags nutzt Social Payment, damit die Gebührenlogik angehängt bleibt. Bei neuen Beiträgen geht der volle Betrag laut heutigem Plan an die Protokoll-Treasury. Siehe die Tabelle unten.",
          question: "Du veröffentlichst etwas Neues."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30. August 2026",
  updatedLabel: "Aktualisiert"
};
