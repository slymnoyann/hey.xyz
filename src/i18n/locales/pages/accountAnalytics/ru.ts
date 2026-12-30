import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageRu: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Ежедневный сбор данных начался {date}.",
    emptyBody:
      "Мы ещё собираем ежедневные данные о просмотрах, поэтому для этого периода графика пока нет. Общий итог не меняется.",
    emptyTitle: "Пока недостаточно данных",
    legendNoData: "Ещё не собиралось",
    scaleLabel: "Просмотры в день",
    tooltipViews: "Просмотров: {count}",
    weeklyLabel: "Просмотры в неделю"
  },
  empty: {
    body: "В выбранный период вы ничего не публиковали. Попробуйте период подлиннее.",
    title: "Нет публикаций за этот период"
  },
  engagement: {
    note: "По публикациям за этот период",
    title: "Вовлечённость"
  },
  error: "Не удалось загрузить статистику. Попробуйте ещё раз.",
  errorRetry: "Повторить",
  formats: {
    labels: {
      article: "Статья",
      audio: "Аудио",
      image: "Фото",
      link: "Ссылка",
      other: "Другое",
      text: "Текст",
      video: "Видео"
    },
    title: "Что работает лучше"
  },
  hours: {
    title: "Когда публиковать"
  },
  lifetimeNote:
    "Просмотры за всё время включают и те, что были до начала ежедневного подсчёта. Дни считаются по UTC, часы публикаций — по вашим часам. Вовлечённость — это реакции, делённые на просмотры.",
  pageTitle: "Статистика • Hey",
  perPostNote: "Средние просмотры на публикацию",
  posts: {
    empty: "Нет публикаций за этот период.",
    engagements: "Реакций: {count}",
    rangeViews: "Просмотров: {count}",
    rate: "Вовлечённость {rate}",
    showLess: "Свернуть",
    showMoreWithCount: "Показать ещё {count}",
    sortLabel: "Сортировать публикации",
    sorts: {
      engagements: "Реакции",
      rate: "Вовлечённость",
      views: "Просмотры"
    },
    title: "Ваши публикации"
  },
  range: {
    label: "Период",
    options: {
      "1y": "1Г",
      "2w": "2Н",
      "3m": "3М",
      "4w": "4Н",
      "7d": "7Д"
    }
  },
  share: {
    button: "Поделиться карточкой",
    copyImage: "Скопировать изображение",
    copyText: "Скопировать текст",
    dialogTitle: "Поделиться карточкой статистики",
    download: "Скачать",
    imageCopied: "Изображение скопировано",
    postTextLabel: "Текст для публикации",
    shareOnHey: "Поделиться в Hey",
    textCopied: "Текст скопирован"
  },
  stats: {
    averagePerPost: "Просмотры на публикацию",
    ceilingNote: "Учтены только {count} последних публикаций.",
    change: "к прошлому периоду",
    dailyAverage: "В среднем за день",
    engagements: "Реакции",
    lifetimeViews: "Просмотры за всё время",
    peakDay: "Лучший день",
    postsPublished: "Опубликовано",
    rangeViews: "Просмотры",
    rate: "Вовлечённость",
    scanning: "Читаем ваши публикации…"
  },
  subtitle: "Как ваши публикации работают в Hey.",
  title: "Статистика",
  upgradePrompt: {
    afterLink: ", чтобы видеть, сколько просмотров у ваших публикаций.",
    beforeLink: "Статистика доступна активным участникам Premium. ",
    linkLabel: "Оформите Premium"
  },
  weekdays: {
    note: "Средние просмотры по дням",
    title: "Самые активные дни"
  }
};
