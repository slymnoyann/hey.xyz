import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageMs: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Pengumpulan data harian bermula pada {date}.",
    emptyBody:
      "Kami masih mengumpul data tontonan harian, jadi belum ada apa-apa untuk dipaparkan bagi julat ini. Jumlah sepanjang masa anda tidak terjejas.",
    emptyTitle: "Data belum mencukupi",
    legendNoData: "Belum dikumpul",
    scaleLabel: "Tontonan harian",
    tooltipViews: "{count} tontonan",
    weeklyLabel: "Tontonan mingguan"
  },
  empty: {
    body: "Anda tidak menerbitkan sebarang siaran dalam tempoh ini. Cuba julat yang lebih panjang.",
    title: "Tiada siaran dalam julat ini"
  },
  engagement: {
    note: "Pada siaran yang anda terbitkan dalam tempoh ini",
    title: "Penglibatan"
  },
  error: "Kami tidak dapat memuatkan analitik anda. Sila cuba lagi.",
  errorRetry: "Cuba lagi",
  formats: {
    labels: {
      article: "Artikel",
      audio: "Audio",
      image: "Foto",
      link: "Pautan",
      other: "Lain-lain",
      text: "Teks",
      video: "Video"
    },
    title: "Apa yang paling berkesan"
  },
  hours: {
    title: "Bila hendak menyiar"
  },
  lifetimeNote:
    "Tontonan sepanjang masa turut merangkumi tontonan sebelum kiraan harian bermula. Hari mengikut UTC; jam siaran mengikut jam anda sendiri. Kadar penglibatan ialah penglibatan dibahagi tontonan.",
  pageTitle: "Analitik • Hey",
  perPostNote: "Purata tontonan setiap siaran",
  posts: {
    empty: "Tiada siaran dalam julat ini.",
    engagements: "{count} penglibatan",
    rangeViews: "{count} tontonan",
    rate: "Kadar {rate}",
    showLess: "Tunjukkan kurang",
    showMoreWithCount: "Tunjukkan {count} lagi",
    sortLabel: "Susun siaran mengikut",
    sorts: {
      engagements: "Penglibatan",
      rate: "Kadar",
      views: "Tontonan"
    },
    title: "Siaran anda"
  },
  range: {
    label: "Julat tarikh",
    options: {
      "1y": "1T",
      "2w": "2M",
      "3m": "3B",
      "4w": "4M",
      "7d": "7H"
    }
  },
  share: {
    button: "Kongsi kad",
    copyImage: "Salin imej",
    copyText: "Salin teks",
    dialogTitle: "Kongsi kad analitik",
    download: "Muat turun",
    imageCopied: "Imej kad disalin",
    postTextLabel: "Teks untuk dikongsi",
    shareOnHey: "Kongsi di Hey",
    textCopied: "Teks disalin"
  },
  stats: {
    averagePerPost: "Tontonan setiap siaran",
    ceilingNote: "Hanya {count} siaran terbaharu anda dikira.",
    change: "berbanding tempoh sebelum",
    dailyAverage: "Purata harian",
    engagements: "Penglibatan",
    lifetimeViews: "Tontonan sepanjang masa",
    peakDay: "Hari terbaik",
    postsPublished: "Siaran diterbitkan",
    rangeViews: "Tontonan",
    rate: "Kadar penglibatan",
    scanning: "Membaca siaran anda…"
  },
  subtitle: "Prestasi siaran anda di Hey.",
  title: "Analitik",
  upgradePrompt: {
    afterLink: " untuk melihat berapa banyak tontonan siaran anda.",
    beforeLink: "Analitik tersedia untuk ahli Premium aktif. ",
    linkLabel: "Langgan Premium"
  },
  weekdays: {
    note: "Purata tontonan sehari",
    title: "Hari paling sibuk"
  }
};
