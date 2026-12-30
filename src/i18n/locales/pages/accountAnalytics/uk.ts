import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageUk: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Щоденний збір даних почався {date}.",
    emptyBody:
      "Ми ще збираємо щоденні дані про перегляди, тож для цього періоду графіка поки немає. Загальний підсумок не змінюється.",
    emptyTitle: "Поки недостатньо даних",
    legendNoData: "Ще не збиралося",
    scaleLabel: "Перегляди за день",
    tooltipViews: "Переглядів: {count}",
    weeklyLabel: "Перегляди за тиждень"
  },
  empty: {
    body: "У вибраний період ви нічого не публікували. Спробуйте довший період.",
    title: "Немає дописів за цей період"
  },
  engagement: {
    note: "За дописами, опублікованими в цей період",
    title: "Залученість"
  },
  error: "Не вдалося завантажити статистику. Спробуйте ще раз.",
  errorRetry: "Спробувати ще раз",
  formats: {
    labels: {
      article: "Стаття",
      audio: "Аудіо",
      image: "Фото",
      link: "Посилання",
      other: "Інше",
      text: "Текст",
      video: "Відео"
    },
    title: "Що працює найкраще"
  },
  hours: {
    title: "Коли публікувати"
  },
  lifetimeNote:
    "Перегляди за весь час включають і ті, що були до початку щоденного підрахунку. Дні рахуються за UTC, години публікацій — за вашим годинником. Залученість — це реакції, поділені на перегляди.",
  pageTitle: "Статистика • Hey",
  perPostNote: "Середні перегляди на допис",
  posts: {
    empty: "Немає дописів за цей період.",
    engagements: "Реакцій: {count}",
    rangeViews: "Переглядів: {count}",
    rate: "Залученість {rate}",
    showLess: "Згорнути",
    showMoreWithCount: "Показати ще {count}",
    sortLabel: "Сортувати дописи за",
    sorts: {
      engagements: "Реакції",
      rate: "Залученість",
      views: "Перегляди"
    },
    title: "Ваші дописи"
  },
  range: {
    label: "Період",
    options: {
      "1y": "1Р",
      "2w": "2Т",
      "3m": "3М",
      "4w": "4Т",
      "7d": "7Д"
    }
  },
  share: {
    button: "Поділитися карткою",
    copyImage: "Копіювати зображення",
    copyText: "Копіювати текст",
    dialogTitle: "Поділитися карткою статистики",
    download: "Завантажити",
    imageCopied: "Зображення скопійовано",
    postTextLabel: "Текст для публікації",
    shareOnHey: "Поділитися в Hey",
    textCopied: "Текст скопійовано"
  },
  stats: {
    averagePerPost: "Перегляди на допис",
    ceilingNote: "Враховано лише {count} останніх дописів.",
    change: "порівняно з минулим періодом",
    dailyAverage: "У середньому за день",
    engagements: "Реакції",
    lifetimeViews: "Перегляди за весь час",
    peakDay: "Найкращий день",
    postsPublished: "Опубліковано",
    rangeViews: "Перегляди",
    rate: "Залученість",
    scanning: "Читаємо ваші дописи…"
  },
  subtitle: "Як ваші дописи працюють у Hey.",
  title: "Статистика",
  upgradePrompt: {
    afterLink: ", щоб бачити, скільки переглядів мають ваші дописи.",
    beforeLink: "Статистика доступна активним учасникам Premium. ",
    linkLabel: "Оформіть Premium"
  },
  weekdays: {
    note: "Середні перегляди за днями",
    title: "Найактивніші дні"
  }
};
