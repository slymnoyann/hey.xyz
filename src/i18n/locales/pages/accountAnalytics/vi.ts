import type { AccountAnalyticsPageContent } from "./en";

export const accountAnalyticsPageVi: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Việc thu thập dữ liệu hằng ngày bắt đầu từ {date}.",
    emptyBody:
      "Chúng tôi vẫn đang thu thập dữ liệu lượt xem hằng ngày nên chưa có gì để hiển thị cho khoảng này. Tổng lượt xem của bạn không bị ảnh hưởng.",
    emptyTitle: "Chưa đủ dữ liệu",
    legendNoData: "Chưa thu thập",
    scaleLabel: "Lượt xem mỗi ngày",
    tooltipViews: "{count} lượt xem",
    weeklyLabel: "Lượt xem mỗi tuần"
  },
  empty: {
    body: "Bạn chưa đăng bài nào trong khoảng thời gian đã chọn. Hãy thử khoảng dài hơn.",
    title: "Không có bài viết trong khoảng này"
  },
  engagement: {
    note: "Trên các bài bạn đăng trong khoảng này",
    title: "Tương tác"
  },
  error: "Không thể tải phân tích của bạn. Vui lòng thử lại.",
  errorRetry: "Thử lại",
  formats: {
    labels: {
      article: "Bài viết dài",
      audio: "Âm thanh",
      image: "Ảnh",
      link: "Liên kết",
      other: "Khác",
      text: "Văn bản",
      video: "Video"
    },
    title: "Định dạng hiệu quả nhất"
  },
  hours: {
    title: "Khi nào nên đăng"
  },
  lifetimeNote:
    "Tổng lượt xem cũng gồm lượt xem trước khi bắt đầu đếm hằng ngày. Ngày theo giờ UTC; giờ đăng theo đồng hồ của bạn. Tỷ lệ tương tác là số tương tác chia cho lượt xem.",
  pageTitle: "Phân tích • Hey",
  perPostNote: "Lượt xem trung bình mỗi bài",
  posts: {
    empty: "Không có bài viết trong khoảng này.",
    engagements: "{count} tương tác",
    rangeViews: "{count} lượt xem",
    rate: "Tỷ lệ {rate}",
    showLess: "Thu gọn",
    showMoreWithCount: "Xem thêm {count}",
    sortLabel: "Sắp xếp bài viết theo",
    sorts: {
      engagements: "Tương tác",
      rate: "Tỷ lệ",
      views: "Lượt xem"
    },
    title: "Bài viết của bạn"
  },
  range: {
    label: "Khoảng thời gian",
    options: {
      "1y": "1 năm",
      "2w": "2 tuần",
      "3m": "3 tháng",
      "4w": "4 tuần",
      "7d": "7 ngày"
    }
  },
  share: {
    button: "Chia sẻ thẻ",
    copyImage: "Sao chép ảnh",
    copyText: "Sao chép văn bản",
    dialogTitle: "Chia sẻ thẻ phân tích",
    download: "Tải xuống",
    imageCopied: "Đã sao chép ảnh thẻ",
    postTextLabel: "Văn bản chia sẻ",
    shareOnHey: "Chia sẻ trên Hey",
    textCopied: "Đã sao chép văn bản"
  },
  stats: {
    averagePerPost: "Lượt xem mỗi bài",
    ceilingNote: "Chỉ {count} bài mới nhất của bạn được tính.",
    change: "so với kỳ trước",
    dailyAverage: "Trung bình mỗi ngày",
    engagements: "Tương tác",
    lifetimeViews: "Tổng lượt xem",
    peakDay: "Ngày tốt nhất",
    postsPublished: "Bài đã đăng",
    rangeViews: "Lượt xem",
    rate: "Tỷ lệ tương tác",
    scanning: "Đang đọc bài viết của bạn…"
  },
  subtitle: "Hiệu quả bài viết của bạn trên Hey.",
  title: "Phân tích",
  upgradePrompt: {
    afterLink: " để xem bài viết của bạn nhận được bao nhiêu lượt xem.",
    beforeLink: "Phân tích dành cho thành viên Premium đang hoạt động. ",
    linkLabel: "Đăng ký Premium"
  },
  weekdays: {
    note: "Lượt xem trung bình theo ngày",
    title: "Những ngày sôi động nhất"
  }
};
