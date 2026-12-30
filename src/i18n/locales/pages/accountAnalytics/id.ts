import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageId: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Pengumpulan data harian dimulai pada {date}.",
    emptyBody:
      "Kami masih mengumpulkan data tayangan harian, jadi belum ada yang bisa ditampilkan untuk rentang ini. Total sepanjang masa tidak terpengaruh.",
    emptyTitle: "Data belum cukup",
    legendNoData: "Belum dikumpulkan",
    scaleLabel: "Tayangan harian",
    tooltipViews: "{count} tayangan",
    weeklyLabel: "Tayangan mingguan"
  },
  empty: {
    body: "Kamu tidak memposting apa pun pada periode ini. Coba rentang yang lebih panjang.",
    title: "Tidak ada postingan di rentang ini"
  },
  engagement: {
    note: "Pada postingan yang kamu terbitkan di periode ini",
    title: "Interaksi"
  },
  error: "Gagal memuat analitikmu. Coba lagi.",
  errorRetry: "Coba lagi",
  formats: {
    labels: {
      article: "Artikel",
      audio: "Audio",
      image: "Foto",
      link: "Tautan",
      other: "Lainnya",
      text: "Teks",
      video: "Video"
    },
    title: "Yang paling berhasil"
  },
  hours: {
    title: "Kapan memposting"
  },
  lifetimeNote:
    "Tayangan sepanjang masa juga mencakup tayangan sebelum penghitungan harian dimulai. Hari mengikuti UTC; jam posting mengikuti jammu sendiri. Tingkat interaksi adalah interaksi dibagi tayangan.",
  pageTitle: "Analitik • Hey",
  perPostNote: "Rata-rata tayangan per postingan",
  posts: {
    empty: "Tidak ada postingan di rentang ini.",
    engagements: "{count} interaksi",
    rangeViews: "{count} tayangan",
    rate: "Tingkat {rate}",
    showLess: "Tampilkan lebih sedikit",
    showMoreWithCount: "Tampilkan {count} lagi",
    sortLabel: "Urutkan postingan menurut",
    sorts: {
      engagements: "Interaksi",
      rate: "Tingkat",
      views: "Tayangan"
    },
    title: "Postinganmu"
  },
  range: {
    label: "Rentang tanggal",
    options: {
      "1y": "1T",
      "2w": "2M",
      "3m": "3B",
      "4w": "4M",
      "7d": "7H"
    }
  },
  share: {
    button: "Bagikan kartu",
    copyImage: "Salin gambar",
    copyText: "Salin teks",
    dialogTitle: "Bagikan kartu analitik",
    download: "Unduh",
    imageCopied: "Gambar kartu disalin",
    postTextLabel: "Teks untuk dibagikan",
    shareOnHey: "Bagikan di Hey",
    textCopied: "Teks disalin"
  },
  stats: {
    averagePerPost: "Tayangan per postingan",
    ceilingNote: "Hanya {count} postingan terbarumu yang dihitung.",
    change: "vs. periode sebelumnya",
    dailyAverage: "Rata-rata harian",
    engagements: "Interaksi",
    lifetimeViews: "Tayangan sepanjang masa",
    peakDay: "Hari terbaik",
    postsPublished: "Postingan diterbitkan",
    rangeViews: "Tayangan",
    rate: "Tingkat interaksi",
    scanning: "Membaca postinganmu…"
  },
  subtitle: "Performa postinganmu di Hey.",
  title: "Analitik",
  upgradePrompt: {
    afterLink: " untuk melihat berapa banyak tayangan postinganmu.",
    beforeLink: "Analitik tersedia untuk anggota Premium aktif. ",
    linkLabel: "Berlangganan Premium"
  },
  weekdays: {
    note: "Rata-rata tayangan per hari",
    title: "Hari tersibuk"
  }
};
