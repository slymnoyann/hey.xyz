import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageEs: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "La recopilación diaria de datos empezó el {date}.",
    emptyBody:
      "Aún estamos recopilando datos diarios de vistas, así que todavía no hay nada que mostrar en este rango. Tu total histórico no se ve afectado.",
    emptyTitle: "Aún no hay suficientes datos",
    legendNoData: "Aún no se recopilaba",
    scaleLabel: "Vistas diarias",
    tooltipViews: "{count} vistas",
    weeklyLabel: "Vistas semanales"
  },
  empty: {
    body: "No publicaste nada en el periodo seleccionado. Prueba con un rango más largo.",
    title: "No hay publicaciones en este rango"
  },
  engagement: {
    note: "En las publicaciones que hiciste en este periodo",
    title: "Interacción"
  },
  error: "No pudimos cargar tus estadísticas. Inténtalo de nuevo.",
  errorRetry: "Intentar de nuevo",
  formats: {
    labels: {
      article: "Artículo",
      audio: "Audio",
      image: "Foto",
      link: "Enlace",
      other: "Otro",
      text: "Texto",
      video: "Vídeo"
    },
    title: "Lo que mejor funciona"
  },
  hours: {
    title: "Cuándo publicar"
  },
  lifetimeNote:
    "Las vistas históricas incluyen también las anteriores al conteo diario. Los días siguen UTC; las horas de publicación, tu propio reloj. La tasa de interacción es interacciones divididas entre vistas.",
  pageTitle: "Estadísticas • Hey",
  perPostNote: "Vistas medias por publicación",
  posts: {
    empty: "No hay publicaciones en este rango.",
    engagements: "{count} interacciones",
    rangeViews: "{count} vistas",
    rate: "Tasa {rate}",
    showLess: "Mostrar menos",
    showMoreWithCount: "Mostrar {count} más",
    sortLabel: "Ordenar publicaciones por",
    sorts: {
      engagements: "Interacción",
      rate: "Tasa",
      views: "Vistas"
    },
    title: "Tus publicaciones"
  },
  range: {
    label: "Rango de fechas",
    options: {
      "1y": "1A",
      "2w": "2S",
      "3m": "3M",
      "4w": "4S",
      "7d": "7D"
    }
  },
  share: {
    button: "Compartir tarjeta",
    copyImage: "Copiar imagen",
    copyText: "Copiar texto",
    dialogTitle: "Compartir tarjeta de estadísticas",
    download: "Descargar",
    imageCopied: "Imagen copiada",
    postTextLabel: "Texto para compartir",
    shareOnHey: "Compartir en Hey",
    textCopied: "Texto copiado"
  },
  stats: {
    averagePerPost: "Vistas por publicación",
    ceilingNote: "Solo se contaron tus {count} publicaciones más recientes.",
    change: "vs. periodo anterior",
    dailyAverage: "Media diaria",
    engagements: "Interacciones",
    lifetimeViews: "Vistas históricas",
    peakDay: "Mejor día",
    postsPublished: "Publicaciones",
    rangeViews: "Vistas",
    rate: "Tasa de interacción",
    scanning: "Leyendo tus publicaciones…"
  },
  subtitle: "Cómo rinden tus publicaciones en Hey.",
  title: "Estadísticas",
  upgradePrompt: {
    afterLink: " para ver cuántas vistas reciben tus publicaciones.",
    beforeLink:
      "Las estadísticas están disponibles para miembros Premium activos. ",
    linkLabel: "Suscríbete a Premium"
  },
  weekdays: {
    note: "Vistas medias por día",
    title: "Días con más actividad"
  }
};
