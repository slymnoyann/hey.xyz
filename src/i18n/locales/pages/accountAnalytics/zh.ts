import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageZh: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "每日数据收集始于 {date}。",
    emptyBody:
      "我们仍在收集每日浏览数据，因此该时间范围暂无图表。你的累计总数不受影响。",
    emptyTitle: "数据还不够",
    legendNoData: "尚未收集",
    scaleLabel: "每日浏览",
    tooltipViews: "{count} 次浏览",
    weeklyLabel: "每周浏览"
  },
  empty: {
    body: "你在所选时间段内没有发布帖子。试试更长的范围。",
    title: "此范围内没有帖子"
  },
  engagement: {
    note: "基于你在此期间发布的帖子",
    title: "互动"
  },
  error: "无法加载你的数据分析，请重试。",
  errorRetry: "重试",
  formats: {
    labels: {
      article: "文章",
      audio: "音频",
      image: "图片",
      link: "链接",
      other: "其他",
      text: "文字",
      video: "视频"
    },
    title: "效果最好的形式"
  },
  hours: {
    title: "何时发布"
  },
  lifetimeNote:
    "累计浏览也包含开始按日统计之前的浏览。日期按 UTC 计算，发布时间按你自己的时钟。互动率 = 互动数 ÷ 浏览数。",
  pageTitle: "数据分析 • Hey",
  perPostNote: "每帖平均浏览",
  posts: {
    empty: "此范围内没有帖子。",
    engagements: "{count} 次互动",
    rangeViews: "{count} 次浏览",
    rate: "互动率 {rate}",
    showLess: "收起",
    showMoreWithCount: "再显示 {count} 条",
    sortLabel: "帖子排序方式",
    sorts: {
      engagements: "互动",
      rate: "互动率",
      views: "浏览"
    },
    title: "你的帖子"
  },
  range: {
    label: "日期范围",
    options: {
      "1y": "1年",
      "2w": "2周",
      "3m": "3月",
      "4w": "4周",
      "7d": "7天"
    }
  },
  share: {
    button: "分享卡片",
    copyImage: "复制图片",
    copyText: "复制文字",
    dialogTitle: "分享数据卡片",
    download: "下载",
    imageCopied: "卡片图片已复制",
    postTextLabel: "分享文字",
    shareOnHey: "分享到 Hey",
    textCopied: "文字已复制"
  },
  stats: {
    averagePerPost: "每帖浏览",
    ceilingNote: "仅统计了你最新的 {count} 条帖子。",
    change: "较上一周期",
    dailyAverage: "日均",
    engagements: "互动",
    lifetimeViews: "累计浏览",
    peakDay: "最佳一天",
    postsPublished: "已发布帖子",
    rangeViews: "浏览",
    rate: "互动率",
    scanning: "正在读取你的帖子…"
  },
  subtitle: "你的帖子在 Hey 上的表现。",
  title: "数据分析",
  upgradePrompt: {
    afterLink: "，即可查看你的帖子获得了多少浏览。",
    beforeLink: "数据分析仅向有效的 Premium 会员开放。",
    linkLabel: "订阅 Premium"
  },
  weekdays: {
    note: "每日平均浏览",
    title: "最活跃的日子"
  }
};
