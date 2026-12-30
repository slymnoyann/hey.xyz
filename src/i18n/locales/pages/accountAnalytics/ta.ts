import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageTa: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "தினசரி தரவு சேகரிப்பு {date} அன்று தொடங்கியது.",
    emptyBody:
      "தினசரி பார்வைத் தரவு இன்னும் சேகரிக்கப்படுகிறது, எனவே இந்த வரம்பிற்குக் காட்ட இன்னும் எதுவும் இல்லை. உங்கள் மொத்த எண்ணிக்கை பாதிக்கப்படாது.",
    emptyTitle: "இன்னும் போதுமான தரவு இல்லை",
    legendNoData: "இன்னும் சேகரிக்கப்படவில்லை",
    scaleLabel: "தினசரி பார்வைகள்",
    tooltipViews: "{count} பார்வைகள்",
    weeklyLabel: "வாராந்திர பார்வைகள்"
  },
  empty: {
    body: "தேர்ந்தெடுத்த காலத்தில் நீங்கள் எதையும் பதிவிடவில்லை. நீண்ட வரம்பை முயலவும்.",
    title: "இந்த வரம்பில் இடுகைகள் இல்லை"
  },
  engagement: {
    note: "இந்தக் காலத்தில் நீங்கள் வெளியிட்ட இடுகைகளில்",
    title: "ஈடுபாடு"
  },
  error: "உங்கள் பகுப்பாய்வை ஏற்ற முடியவில்லை. மீண்டும் முயலவும்.",
  errorRetry: "மீண்டும் முயல்",
  formats: {
    labels: {
      article: "கட்டுரை",
      audio: "ஒலி",
      image: "படம்",
      link: "இணைப்பு",
      other: "மற்றவை",
      text: "உரை",
      video: "வீடியோ"
    },
    title: "எது சிறப்பாகச் செயல்படுகிறது"
  },
  hours: {
    title: "எப்போது பதிவிடுவது"
  },
  lifetimeNote:
    "எல்லா நேரப் பார்வைகளில் தினசரி எண்ணிக்கை தொடங்கும் முன் வந்தவையும் அடங்கும். நாட்கள் UTC-ஐப் பின்பற்றுகின்றன; பதிவிடும் நேரம் உங்கள் கடிகாரத்தைப் பின்பற்றுகிறது. ஈடுபாட்டு விகிதம் = ஈடுபாடுகள் ÷ பார்வைகள்.",
  pageTitle: "பகுப்பாய்வு • Hey",
  perPostNote: "ஒரு இடுகைக்கான சராசரி பார்வைகள்",
  posts: {
    empty: "இந்த வரம்பில் இடுகைகள் இல்லை.",
    engagements: "{count} ஈடுபாடுகள்",
    rangeViews: "{count} பார்வைகள்",
    rate: "விகிதம் {rate}",
    showLess: "குறைவாகக் காட்டு",
    showMoreWithCount: "மேலும் {count} காட்டு",
    sortLabel: "இடுகைகளை வரிசைப்படுத்து",
    sorts: {
      engagements: "ஈடுபாடு",
      rate: "விகிதம்",
      views: "பார்வைகள்"
    },
    title: "உங்கள் இடுகைகள்"
  },
  range: {
    label: "தேதி வரம்பு",
    options: {
      "1y": "1ஆ",
      "2w": "2வா",
      "3m": "3மா",
      "4w": "4வா",
      "7d": "7நா"
    }
  },
  share: {
    button: "அட்டையைப் பகிர்",
    copyImage: "படத்தை நகலெடு",
    copyText: "உரையை நகலெடு",
    dialogTitle: "பகுப்பாய்வு அட்டையைப் பகிர்",
    download: "பதிவிறக்கு",
    imageCopied: "அட்டைப் படம் நகலெடுக்கப்பட்டது",
    postTextLabel: "பகிர்வதற்கான உரை",
    shareOnHey: "Hey-இல் பகிர்",
    textCopied: "உரை நகலெடுக்கப்பட்டது"
  },
  stats: {
    averagePerPost: "இடுகைக்கான பார்வைகள்",
    ceilingNote: "உங்கள் சமீபத்திய {count} இடுகைகள் மட்டுமே கணக்கிடப்பட்டன.",
    change: "முந்தைய காலத்துடன் ஒப்பிட",
    dailyAverage: "தினசரி சராசரி",
    engagements: "ஈடுபாடுகள்",
    lifetimeViews: "எல்லா நேரப் பார்வைகள்",
    peakDay: "சிறந்த நாள்",
    postsPublished: "வெளியிட்ட இடுகைகள்",
    rangeViews: "பார்வைகள்",
    rate: "ஈடுபாட்டு விகிதம்",
    scanning: "உங்கள் இடுகைகளைப் படிக்கிறது…"
  },
  subtitle: "Hey-இல் உங்கள் இடுகைகள் எப்படிச் செயல்படுகின்றன.",
  title: "பகுப்பாய்வு",
  upgradePrompt: {
    afterLink: " உங்கள் இடுகைகளின் பார்வைகளைப் பாருங்கள்.",
    beforeLink: "பகுப்பாய்வு செயலில் உள்ள Premium உறுப்பினர்களுக்குக் கிடைக்கும். ",
    linkLabel: "Premium-இல் சேர்ந்து"
  },
  weekdays: {
    note: "ஒரு நாளுக்கான சராசரி பார்வைகள்",
    title: "அதிக செயல்பாடுள்ள நாட்கள்"
  }
};
