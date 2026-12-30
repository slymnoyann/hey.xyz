import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageJa: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "日次データの収集は{date}に始まりました。",
    emptyBody:
      "日次の閲覧データを収集中のため、この期間に表示できるデータはまだありません。累計には影響しません。",
    emptyTitle: "まだデータが足りません",
    legendNoData: "未収集",
    scaleLabel: "日次閲覧数",
    tooltipViews: "{count}回閲覧",
    weeklyLabel: "週次閲覧数"
  },
  empty: {
    body: "選択した期間に投稿はありません。期間を長くしてみてください。",
    title: "この期間の投稿はありません"
  },
  engagement: {
    note: "この期間に公開した投稿",
    title: "エンゲージメント"
  },
  error: "アナリティクスを読み込めませんでした。もう一度お試しください。",
  errorRetry: "再試行",
  formats: {
    labels: {
      article: "記事",
      audio: "音声",
      image: "写真",
      link: "リンク",
      other: "その他",
      text: "テキスト",
      video: "動画"
    },
    title: "反応が良い形式"
  },
  hours: {
    title: "投稿のベストタイム"
  },
  lifetimeNote:
    "累計閲覧数には日次集計開始前の閲覧も含まれます。日付はUTC、投稿時間はあなたの時計に基づきます。エンゲージメント率はエンゲージメント数÷閲覧数です。",
  pageTitle: "アナリティクス • Hey",
  perPostNote: "投稿あたりの平均閲覧数",
  posts: {
    empty: "この期間の投稿はありません。",
    engagements: "エンゲージメント{count}件",
    rangeViews: "{count}回閲覧",
    rate: "率 {rate}",
    showLess: "表示を減らす",
    showMoreWithCount: "さらに{count}件表示",
    sortLabel: "投稿の並べ替え",
    sorts: {
      engagements: "エンゲージメント",
      rate: "率",
      views: "閲覧数"
    },
    title: "あなたの投稿"
  },
  range: {
    label: "期間",
    options: {
      "1y": "1年",
      "2w": "2週",
      "3m": "3か月",
      "4w": "4週",
      "7d": "7日"
    }
  },
  share: {
    button: "カードをシェア",
    copyImage: "画像をコピー",
    copyText: "テキストをコピー",
    dialogTitle: "アナリティクスカードをシェア",
    download: "ダウンロード",
    imageCopied: "カード画像をコピーしました",
    postTextLabel: "シェア用テキスト",
    shareOnHey: "Heyでシェア",
    textCopied: "テキストをコピーしました"
  },
  stats: {
    averagePerPost: "投稿あたり閲覧数",
    ceilingNote: "最新の{count}件の投稿のみ集計しました。",
    change: "前期間比",
    dailyAverage: "1日平均",
    engagements: "エンゲージメント",
    lifetimeViews: "累計閲覧数",
    peakDay: "ベストな日",
    postsPublished: "公開した投稿",
    rangeViews: "閲覧数",
    rate: "エンゲージメント率",
    scanning: "投稿を読み込んでいます…"
  },
  subtitle: "Heyでのあなたの投稿のパフォーマンス。",
  title: "アナリティクス",
  upgradePrompt: {
    afterLink: "して、投稿の閲覧数を確認しましょう。",
    beforeLink: "アナリティクスはアクティブなPremiumメンバーが利用できます。",
    linkLabel: "Premiumに登録"
  },
  weekdays: {
    note: "1日あたりの平均閲覧数",
    title: "よく見られる曜日"
  }
};
