import type { SocialPaymentPageContent } from "./en";

export const socialPaymentPageVi: SocialPaymentPageContent = {
  metaDescription:
    "Trên Hey, tương tác thật trả tiền cho người sáng tạo. Bình luận, repost và trích dẫn tự động gửi giá trị cho tác giả bài gốc.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "Bạn viết bài. Người khác trả một khoản phí nhỏ để bình luận, repost hoặc trích dẫn.",
        "Phần của bạn vào ví khi giao dịch của họ hoàn tất. Không nút claim, không phòng chờ.",
        "Phản hồi sâu hơn trong luồng vẫn trả cho bạn với tư cách tác giả bài gốc.",
        "Like vẫn miễn phí. Các hành động trả phí mới là thứ nuôi người sáng tạo.",
        "Cùng một quy tắc cho mọi người. Không ngưỡng người theo dõi, không hạng đặc biệt."
      ],
      heading: "Vì sao người sáng tạo thích",
      paragraph:
        "Bài hay xứng đáng nhiều hơn likes. Trên Hey, khi ai đó thực hiện một hành động thật trên bài của bạn, một phần số tiền họ trả sẽ đến với bạn. Nó được tích hợp trong ứng dụng, thanh toán on-chain, và đủ đơn giản để bạn quên phần kỹ thuật rồi tiếp tục sáng tạo."
    },
    fees: {
      example:
        "Hình dung thế này: bạn đăng bài, ai đó trả phí để để lại bình luận. Đây là nơi {symbol} của họ đi tới (trước gas mạng).",
      heading: "Chi phí bao nhiêu",
      note: "Mọi thứ được thanh toán trong một lần xác nhận. Bạn không phải đuổi theo khoản thanh toán sau đó.",
      tableIntro: "Số tiền hiện tại trên Hey (bằng {symbol}, trước gas):"
    },
    intro: {
      heading: "Đăng bài. Được trả khi mọi người xuất hiện.",
      paragraph:
        "Hey Social Payment biến bình luận, repost và trích dẫn thành hỗ trợ thật cho người sáng tạo. Người thực hiện hành động trả một khoản phí {symbol} nhỏ. Một phần đến tác giả bài gốc. Một phần hỗ trợ mạng. Số tiền được cố định on-chain, và ví luôn hiện tổng trước khi bạn xác nhận."
    },
    more: {
      heading: "Bước tiếp theo",
      items: {
        changes: {
          afterLink:
            " để xem Hey gắn kết thế nào. Nếu phí bao giờ khác đi, hãy tin số tiền trong ví của bạn.",
          beforeLink: "Phí có thể thay đổi theo cập nhật. Đọc ",
          linkLabel: "Cách Hey hoạt động"
        },
        leaderboard: {
          afterLink: " để xem ai đang kiếm nhiều nhất trong giai đoạn này.",
          beforeLink: "Xem ",
          linkLabel: "bảng xếp hạng giải thưởng nhà sáng tạo"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "Mới ở đây? Bắt đầu với ",
          linkLabel: "Cách Hey hoạt động"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Kiểm tra số dư trong ",
          betweenLinks: ". Chi tiết pháp lý nằm trong ",
          termsLabel: "Điều khoản & Điều kiện",
          walletLabel: "Ví tài khoản"
        }
      }
    },
    pay: {
      heading: "Khi bạn tương tác với người khác",
      paragraph:
        "Bình luận, repost hoặc trích dẫn mở một xác nhận ví ngắn sau khi bạn đăng. Khoản phí đó là cách bạn hỗ trợ người sáng tạo mà bài viết của họ bạn đang xây tiếp. Gas mạng là riêng. Nếu bạn tương tác với bài gốc của chính mình, bạn vẫn trả phí, nhưng phần tác giả đi vào kho bạc để bạn không thể thổi phồng thu nhập của mình."
    },
    scenarios: {
      heading: "Cảm giác hàng ngày thế nào",
      intro:
        "Vài khoảnh khắc thường ngày. Không thuật ngữ, chỉ việc gì xảy ra.",
      items: [
        {
          answer:
            "Họ xác nhận một khoản phí nhỏ. Phần của bạn đến tự động. Bạn tiếp tục sáng tạo; khoản thanh toán tự lo lấy.",
          question: "Ai đó bình luận bài của bạn."
        },
        {
          answer:
            "Bạn vẫn được trả. Phản hồi lồng nhau hỗ trợ tác giả bài gốc (bạn), không chỉ người nói cuối cùng.",
          question: "Cuộc trò chuyện tiếp tục dưới bài của bạn."
        },
        {
          answer:
            "Trích dẫn và repost cùng một ý tưởng: họ đã trả để khuếch đại bài của bạn, và phần tác giả của bạn đi theo.",
          question: "Ai đó trích dẫn hoặc repost bạn."
        },
        {
          answer:
            "Bạn trả một khoản phí nhỏ để hỗ trợ bài gốc của họ. Nếu bạn trả lời dưới một bình luận, phần đó vẫn đến người bắt đầu luồng, không phải người bình luận ở giữa.",
          question: "Bạn tham gia bài của người khác."
        },
        {
          answer:
            "Bạn có thể. Phí vẫn áp dụng, nhưng phần tác giả đi vào kho bạc. Tương tác trung thực, không chiêu tự đẩy.",
          question: "Bạn bình luận bài của chính mình."
        },
        {
          answer:
            "Đăng bài mới cũng dùng Social Payment để cấu hình phí vẫn gắn kèm. Với bài mới, lịch hiện tại gửi toàn bộ số tiền vào kho bạc giao thức. Xem bảng bên dưới.",
          question: "Bạn đăng một thứ gì đó mới."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "30 tháng 8, 2026",
  updatedLabel: "Cập nhật"
};
