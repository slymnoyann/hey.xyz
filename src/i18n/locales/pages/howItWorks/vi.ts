export const howItWorksPageVi = {
  lensDocsUrl: "https://docs.lens.xyz/docs/what-is-lens",
  lensUrl: "https://www.lens.xyz",
  pageTitle: "Cách Hey hoạt động",
  sections: {
    costs: {
      heading: "6. Chi phí, phí và tính chất cuối cùng",
      p1: "Ngoài các tổng Hey Social Payment ở trên, phí và gas tuân theo tình trạng mạng và thị trường chứ không do Hey đặt. Số có thể thay đổi; ví của bạn là nơi nhìn được chính xác nhất số bạn sẽ trả. Bạn vẫn có thể phát sinh phí dù hành động sau đó thất bại vì lý do ngoài tầm kiểm soát của Hey.",
      p2After: " (kể cả khoản 10).",
      p2Before:
        "Giao dịch blockchain đã thành công thì không thể đảo chiều. Về điều kiện hoàn tiền và tính cuối cùng on-chain, xem ",
      termsLink: "Điều khoản & Điều kiện"
    },
    creating: {
      heading: "3. Tạo bài đăng, bình luận, trích dẫn và đăng lại",
      p1: "Khi bạn đăng bài hay tương tác nội dung qua Hey, ứng dụng chuẩn bị các yêu cầu sẽ được xác nhận trên blockchain. Tùy hành động, điều đó có thể gồm tạo hay cập nhật dữ liệu on-chain, gắn module giao thức, hoặc trả phí bằng token gốc mạng mong đợi (ví dụ {symbol} gốc trên Lens Chain nếu áp dụng). Phần lớn văn bản và media được tải lên lưu trữ phi tập trung qua Stack Lens; trang web chỉ hiển thị nội dung đó trong giao diện.",
      p2After:
        " và không thể hoàn tác chỉ nhờ Hey. Nội dung bạn sửa hoặc xoá trong sản phẩm có thể vẫn còn vết trên chuỗi hoặc trong chỉ mục theo quy của Lens và mạng.",
      p2Before: "Bạn nên coi các bước on-chain thành công là ",
      p2Bold: "vĩnh viễn"
    },
    learnMore: {
      heading: "8. Tìm hiểu thêm",
      lensDocs: "Tài liệu Lens",
      privacy: "Chính sách quyền riêng tư",
      support: "Hỗ trợ",
      terms: "Điều khoản & Điều kiện"
    },
    networkFees: {
      heading: "5. Phí mạng trên publication ({symbol} gốc)",
      p1: "Với nhiều hành động, sau khi nội dung của bạn lên chain và được lập chỉ mục, Hey dẫn bạn qua bước Hey Social Payment: gắn module phí vào publication, rồi gửi {symbol} gốc cần thiết trong một giao dịch riêng. Khoản thanh toán chia on-chain giữa kho bạc giao thức và - với một số loại thao tác - ",
      p1After:
        " (tài khoản của bài mà bạn bình luận, đăng lại hoặc trích dẫn). Tỷ lệ chia do module của giao thức mà Hey sử dụng quy định, không phải do Hey xuất hoá đơn thủ công.",
      p1Bold: "tác giả của bài bạn đang tương tác",
      p2: "Mức tổng hiện cấu hình trong Hey trước gas mạng (mọi số dưới đây bằng {symbol}):",
      p3After:
        " cho giao dịch của publication và cho từng bước phí. Gas tách hẳn khỏi các khoản trên. Số có thể đổi khi Lens giao thức hay app này cập nhật; ví của bạn luôn hiển thị đúng {symbol} gốc mà bạn sắp gửi.",
      p3Before: "Ngoài ra bạn còn phải trả ",
      p3Bold: "gas"
    },
    storage: {
      afterPrivacy:
        " của chúng tôi mô tả cách Hey xử lý thông tin trên trang (kể cả phân tích).",
      beforePrivacy:
        "Media và metadata có thể được lưu hoặc định tuyến qua các nhà lưu trữ và hạ tầng gắn với Lens. Khi dùng Hey bạn cũng phụ thuộc nhà cung cấp ví, nhà RPC và các blockchain công khai - mỗi bên có điều khoản và chính sách riêng. ",
      heading: "7. Lưu trữ nội dung và bên thứ ba",
      privacyLink: "Chính sách quyền riêng tư"
    },
    wallet: {
      heading: "2. Ví và tài khoản của bạn",
      paragraph:
        "Bạn đăng nhập bằng ví EVM tương thích. Ví chứa khoá kiểm soát tài khoản Lens on-chain của bạn. Hey không giữ khoá riêng của bạn, không kiểm soát tiền trong ví và không là bên trong giao dịch giữa bạn, mạng lưới và hợp đồng thông minh. Bạn tự chịu trách nhiệm bảo vệ ví và cụm từ khôi phục, và cần đọc kỹ mọi lần ví yêu cầu bạn duyệt hay ký."
    },
    walletPrompts: {
      afterBold:
        " lần xác nhận trong ví khác nhau. Ví dụ: một lần để đăng ký hoặc gắn module phí của giao thức lên publication, lần khác để trả phí mạng. Mỗi bước là một giao dịch. Hãy giữ tab trình duyệt đến khi xong toàn bộ luồng và đọc kỹ từng thông báo trước khi nhấn xác nhận.",
      beforeBold: "Một số luồng cần tới ",
      bold: "nhiều",
      heading: "4. Vì sao ví có thể hỏi bạn nhiều lần"
    },
    whatHeyIs: {
      afterLink:
        " - đồ thị xã hội phi tập trung trên các blockchain công khai. Trang này giúp bạn đọc, tạo và tương tác với nội dung (bài đăng, đăng lại, trích dẫn, bình luận…) neo trên chuỗi và lưu qua hạ tầng gắn giao thức chứ không dựa cơ sở dữ liệu khép kín của Hey làm nguồn sự thật.",
      beforeLink: "Hey là client cho ",
      heading: "1. Hey là gì"
    }
  },
  title: "Cách Hey hoạt động",
  updatedAt: "15 tháng 5, 2026",
  updatedLabel: "Cập nhật"
};
