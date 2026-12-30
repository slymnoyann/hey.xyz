import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageTr: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Günlük veri toplama {date} tarihinde başladı.",
    emptyBody:
      "Günlük görüntülenme verisi hâlâ birikiyor; bu aralık için çizilecek veri yok. Tüm zamanlar toplamın etkilenmez.",
    emptyTitle: "Henüz yeterli veri yok",
    legendNoData: "Henüz sayılmıyordu",
    scaleLabel: "Günlük görüntülenme",
    tooltipViews: "{count} görüntülenme",
    weeklyLabel: "Haftalık görüntülenme"
  },
  empty: {
    body: "Seçilen dönemde hiç gönderi yayınlamadın. Daha uzun bir aralık dene.",
    title: "Bu aralıkta gönderi yok"
  },
  engagement: {
    note: "Bu dönemde yayınladığın gönderilerde",
    title: "Etkileşim"
  },
  error: "Analitik verilerin yüklenemedi. Lütfen tekrar dene.",
  errorRetry: "Tekrar dene",
  formats: {
    labels: {
      article: "Makale",
      audio: "Ses",
      image: "Fotoğraf",
      link: "Bağlantı",
      other: "Diğer",
      text: "Metin",
      video: "Video"
    },
    title: "En çok ne ilgi görüyor"
  },
  hours: {
    title: "Ne zaman paylaşmalı"
  },
  lifetimeNote:
    "Tüm zamanlar toplamı, günlük sayım başlamadan önceki görüntülenmeleri de içerir. Günler UTC saatine, paylaşım saatleri kendi saatine göredir. Etkileşim oranı, etkileşimin görüntülenmeye bölünmesidir.",
  pageTitle: "Analitik • Hey",
  perPostNote: "Gönderi başına ortalama görüntülenme",
  posts: {
    empty: "Bu aralıkta gönderi yok.",
    engagements: "{count} etkileşim",
    rangeViews: "{count} görüntülenme",
    rate: "{rate} oran",
    showLess: "Daha az göster",
    showMoreWithCount: "{count} tane daha göster",
    sortLabel: "Gönderileri sırala",
    sorts: {
      engagements: "Etkileşim",
      rate: "Oran",
      views: "Görüntülenme"
    },
    title: "Gönderilerin"
  },
  range: {
    label: "Tarih aralığı",
    options: {
      "1y": "1Y",
      "2w": "2H",
      "3m": "3A",
      "4w": "4H",
      "7d": "7G"
    }
  },
  share: {
    button: "Kartı paylaş",
    copyImage: "Görseli kopyala",
    copyText: "Metni kopyala",
    dialogTitle: "Analitik kartını paylaş",
    download: "İndir",
    imageCopied: "Kart görseli kopyalandı",
    postTextLabel: "Paylaşım metni",
    shareOnHey: "Hey'de paylaş",
    textCopied: "Paylaşım metni kopyalandı"
  },
  stats: {
    averagePerPost: "Gönderi başına",
    ceilingNote: "Yalnızca en yeni {count} gönderin sayıldı.",
    change: "önceki döneme göre",
    dailyAverage: "Günlük ort.",
    engagements: "Etkileşim",
    lifetimeViews: "Tüm zamanlar",
    peakDay: "En iyi gün",
    postsPublished: "Yayınlanan gönderi",
    rangeViews: "Görüntülenme",
    rate: "Etkileşim oranı",
    scanning: "Gönderilerin okunuyor…"
  },
  subtitle: "Gönderilerinin Hey'deki performansı.",
  title: "Analitik",
  upgradePrompt: {
    afterLink: " ve gönderilerinin kaç görüntülenme aldığını gör.",
    beforeLink: "Analitik, aktif Premium üyeler için kullanılabilir. ",
    linkLabel: "Premium'a abone ol"
  },
  weekdays: {
    note: "Günlük ortalama görüntülenme",
    title: "En yoğun günler"
  }
};
