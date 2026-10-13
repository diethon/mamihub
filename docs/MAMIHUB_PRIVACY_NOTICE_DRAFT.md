# Mamihub — Dự thảo thông báo quyền riêng tư

**DRAFT — CHƯA ĐƯỢC DUYỆT, CHƯA XUẤT BẢN.** Ngày12/10/2026; version đề xuất `mamihub-privacy-notice-draft-v1`. Đây là bản chuẩn bị cho phạm vi Production MVP Model B, không phải tuyên bố tính năng hoặc biện pháp dưới đây đã được triển khai. Version này **khác** `mamihub-transaction-contact-v1` của ba nội dung consent đã được chủ dự án duyệt; không sửa hoặc thay các nội dung đó.

**Điều kiện trước xuất bản:** [CẦN XÁC NHẬN] đơn vị/cá nhân vận hành và thông tin liên hệ hợp lệ; căn cứ và mục đích xử lý; nhà cung cấp, nơi xử lý dữ liệu; chính sách lưu/xóa; quy trình quyền dữ liệu; kênh hỗ trợ thật; URL công khai; legal/privacy review và kiểm thử các biện pháp được mô tả. Không đưa các ghi chú nội bộ hoặc placeholder này lên trang Production. [Review kỹ thuật](PRIVACY_01_REVIEW.md), [quyết định cần duyệt](PRIVACY_01_OWNER_DECISIONS.md).

## 1. Ai xử lý dữ liệu của bạn?

Mamihub là nền tảng mua bán và cho tặng đồ dùng cho mẹ và bé. [CẦN XÁC NHẬN: tên và tư cách đơn vị/cá nhân vận hành, địa chỉ liên hệ và người phụ trách quyền riêng tư]. Bạn cần được biết đơn vị chịu trách nhiệm trước khi cung cấp dữ liệu.

## 2. Những thông tin Mamihub có thể thu thập

- Thông tin tài khoản bạn cung cấp: tên, email, ảnh đại diện và khu vực hồ sơ. Khi đăng nhập Google, thông tin cần thiết từ tài khoản Google gồm định danh tài khoản, email và thông tin hồ sơ được nhà cung cấp cho phép.
- Thông tin bảo vệ tài khoản: mật khẩu được xử lý thành dạng băm, phiên đăng nhập, dữ liệu xác minh email và đặt lại mật khẩu. Bạn không nên cung cấp mật khẩu hoặc mã xác minh cho người khác, kể cả qua hỗ trợ.
- Thông tin giao nhận do bạn cung cấp: tên, số điện thoại, khu vực và địa chỉ khi cần giao tận nơi; chỉ dẫn giao nhận cần thiết. Mamihub MVP chỉ hỗ trợ bạn là người nhận hàng của chính giao dịch đó.
- Tin đăng: mô tả sản phẩm, giá, số lượng, khu vực và ảnh bạn đăng. Các trường được công khai cần được hiển thị rõ tại màn hình đăng tin. Không đưa số điện thoại, địa chỉ nhà, giấy tờ tùy thân, thông tin sức khỏe hoặc thông tin riêng tư của trẻ em vào nội dung hoặc hình ảnh công khai.
- Dữ liệu mua bán/cho tặng: yêu cầu, sản phẩm, số lượng, điều kiện đã xác nhận, phí giao nhận, đơn hàng, trạng thái và lịch sử cần thiết để xử lý giao dịch. Dữ liệu lịch sử có thể phản ánh nghiệp vụ trước phạm vi MVP hiện tại.
- Nội dung báo cáo, yêu cầu hỗ trợ và thông tin cần thiết để giải quyết vấn đề; dữ liệu vận hành/bảo mật tối thiểu để phát hiện lỗi hoặc truy cập trái phép. [CẦN XÁC NHẬN: các trường và phạm vi nhật ký thực tế sau remediation].

Thông tin tài khoản, mã tham chiếu người dùng/địa chỉ và lịch sử giao dịch cũng có thể là dữ liệu cá nhân dù không chứa số điện thoại trực tiếp. Không yêu cầu thông tin người nhận khác, OTP/SMS hoặc tạo tài khoản người nhận mới trong MVP.

## 3. Mục đích sử dụng

Mamihub sử dụng dữ liệu cần thiết để tạo và bảo vệ tài khoản; xác minh và khôi phục đăng nhập; hiển thị hồ sơ/tin đăng trong phạm vi bạn đã được thông báo; xử lý yêu cầu mua hoặc nhận đồ; xác nhận giao nhận; gửi thông báo giao dịch; tiếp nhận báo cáo, hỗ trợ và thực hiện nghĩa vụ áp dụng.

[CẦN XÁC NHẬN: bản đồ mục đích/căn cứ xử lý, loại dữ liệu bắt buộc và tùy chọn, thời gian xử lý, các bên nhận dữ liệu]. Nội dung consent cho giao dịch không được dùng như sự đồng ý chung cho quảng cáo, theo dõi hoặc chia sẻ ngoài mục đích đó. Mamihub không có Chat giữa người mua và người bán trong MVP.

## 4. Khi nào hai bên được xem thông tin giao nhận?

**Phần này mô tả hợp đồng Model B đã được duyệt, chỉ được công bố như tính năng đang hoạt động sau khi backend và legacy responses đã được kiểm thử phù hợp.**

Trước khi yêu cầu được chấp nhận cuối cùng, người bán chỉ xem thông tin sản phẩm, số lượng, khu vực giao nhận chung và điều kiện giao dịch cần thiết. Hai bên không được xem số điện thoại hoặc địa chỉ riêng tư của bên còn lại.

Sau khi người bán chấp nhận cuối cùng và đơn hàng được tạo thành công, đúng người mua và người bán của giao dịch mới được xem phần contact cần thiết:

- Người mua xem tên và số điện thoại bàn giao mà người bán đã chọn và đồng ý chia sẻ.
- Người bán xem tên, số điện thoại người nhận và địa chỉ chi tiết nếu giao tận nơi, cùng chỉ dẫn giao hàng cần thiết.
- Khi hẹn nhận trực tiếp, không bắt buộc địa chỉ nhà; chỉ chia sẻ điểm/khu vực bàn giao đã được đồng ý.

Thông tin có nút gọi điện và sao chép số. Mamihub không tạo inbox, email relay hoặc kết nối ứng dụng nhắn tin để thay Chat. Việc gọi hoặc sao chép có thể tạo bản sao trên thiết bị bên nhận; hết quyền xem trong Mamihub không thể tự thu hồi bản sao đó. Bên nhận chỉ được sử dụng thông tin cho giao dịch và phải tôn trọng quyền riêng tư của người cung cấp. [CẦN LEGAL REVIEW: trách nhiệm và thỏa thuận với người bán/bên nhận].

Trong quá trình giao nhận, quyền xem chỉ dành cho người có quyền trong giao dịch. Sau khi hoàn tất, quyền xem contact thông thường tối đa7 ngày tính từ thời điểm hoàn tất được ghi nhận; khi hủy, quyền xem contact của bên còn lại theo luồng thông thường kết thúc. Nếu đang có hoàn trả hoặc hỗ trợ, chỉ người được phân quyền đúng trường hợp, mục đích và phạm vi mới được truy cập thông tin cần thiết, có lý do và ghi nhận audit. Không tự mở lại contact cho tất cả các bên chỉ vì có khiếu nại.

## 5. Ai khác có thể nhận thông tin?

Nhà cung cấp hạ tầng/lưu trữ, ảnh, email và đăng nhập có thể xử lý thông tin cần thiết để cung cấp dịch vụ. Source hiện có tích hợp PostgreSQL/Supabase, Cloudinary, Google và SMTP; phương án vận hành đã được duyệt là Gmail cho email tự động và hỗ trợ, admin phản hồi thủ công. Công cụ tìm địa điểm có thể nhận nội dung địa điểm bạn nhập. AI/tìm kiếm ngoài chỉ được sử dụng khi các điều kiện chi phí, fallback và quyền riêng tư được đáp ứng; không gửi contact giao nhận làm dữ liệu đầu vào.

[CẦN XÁC NHẬN TRƯỚC LIVE: danh sách nhà cung cấp thực tế, pháp nhân nhận dữ liệu, mục đích/loại dữ liệu, nơi lưu/xử lý, đơn vị xử lý tiếp theo, thỏa thuận bảo vệ dữ liệu và điều kiện chuyển dữ liệu ra nước ngoài nếu áp dụng]. Không suy ra dữ liệu đều được giữ tại Việt Nam chỉ vì server Mamihub ở Việt Nam, cũng không khẳng định tất cả dịch vụ trong source đã được bật.

Người bán có thể tổ chức giao hàng bằng đơn vị bên ngoài theo điều kiện đã xác nhận. Chỉ cung cấp phần giao nhận cần thiết và được phép; Mamihub không tích hợp carrier API hoặc xác minh khoản thu hộ tự động. [CẦN XÁC NHẬN: thông báo và trách nhiệm người bán khi cung cấp dữ liệu cho carrier]. Cơ quan có thẩm quyền có thể nhận dữ liệu khi có yêu cầu hợp pháp theo phạm vi áp dụng, được kiểm tra bởi người phụ trách.

## 6. Đăng nhập và lưu trữ trên trình duyệt

Ứng dụng hiện dùng token đăng nhập và refresh token lưu trong sessionStorage của trình duyệt. Luồng login hiện còn serialize thông tin hồ sơ đi kèm auth response vào storage, cần thu hẹp trước release. Dữ liệu API được giữ trong bộ nhớ để phục vụ màn hình. Source cũng có ghi nhớ khu vực/địa chỉ nhập tin trong localStorage, cần review và hạn chế trước khi public chính sách này. [CẦN XÁC NHẬN: inventory sau khi sửa cache/logout/session projection và lựa chọn ghi nhớ địa chỉ].

Chưa xác minh cookie và dữ liệu thu thập của Google/provider trên môi trường live. Không khẳng định Mamihub dùng HttpOnly authentication cookie hoặc không có cookie bên thứ ba chỉ dựa trên source API. [CẦN XÁC NHẬN: cookie/provider notice theo cấu hình thực].

## 7. Lưu, hạn chế truy cập và xóa dữ liệu

Thời hạn xem contact khác với thời hạn lưu trong cơ sở dữ liệu. Kết thúc quyền xem không tự xóa ngay lịch sử đơn hàng hoặc chứng cứ cần thiết. Dữ liệu chỉ được giữ trong phạm vi và thời gian phục vụ mục đích hợp lệ, nghĩa vụ áp dụng và các trường hợp lưu giữ đã được review.

[CẦN OWNER/LEGAL APPROVAL: thời hạn cụ thể cho contact, yêu cầu mua, dữ liệu tài khoản, consent, support, logs, đơn hàng và bản sao lưu; cách thực hiện yêu cầu xóa; ngoại lệ và legal hold]. Không công bố90 ngày lưu contact,30 ngày backup hoặc xóa tự động là chính sách đã được duyệt.

Xóa địa chỉ khỏi danh sách tài khoản hiện không đồng nghĩa mọi bản sao lịch sử giao dịch đã được xóa. Chính sách cho dữ liệu cũ và quy trình redaction cần được duyệt riêng; không tự thay nội dung tài chính/lịch sử giao dịch. Khi khôi phục bản sao lưu, các hạn chế và yêu cầu dữ liệu phải được áp dụng lại trước khi mở quyền truy cập. [CẦN OPERATIONS VERIFICATION: quy trình và khả năng thực hiện].

## 8. Quyền và cách gửi yêu cầu

Bạn có thể yêu cầu được biết, xem, chỉnh sửa, cung cấp, xóa, hạn chế hoặc phản đối xử lý, rút sự đồng ý và thực hiện các quyền khác theo pháp luật áp dụng. Việc xử lý yêu cầu phải xét phạm vi, căn cứ và ngoại lệ hợp pháp; không tự hủy đơn hoặc hoàn kho chỉ vì rút consent sau khi đơn đã được tạo.

[CẦN XÁC NHẬN: inbox/URL công khai thật, người phụ trách và giờ tiếp nhận]. Kênh này phải truy cập được cả khi bạn chưa đăng nhập hoặc tài khoản bị khóa. Hãy mô tả yêu cầu và thông tin tham chiếu tối thiểu; không gửi mật khẩu, OTP, reset token hay giấy tờ/ảnh riêng tư không cần thiết. Mamihub cần xác minh phù hợp trước khi cung cấp hoặc thay đổi dữ liệu; không mặc định yêu cầu bạn gửi bản sao căn cước qua email.

[CẦN LEGAL/OPERATIONS REVIEW: thủ tục, biểu mẫu, thời hạn luật áp dụng tại NĐ356 Điều5, các ngoại lệ và gia hạn hợp lệ]. Mục tiêu tiếp nhận hỗ trợ giao dịch không thay thế thời hạn thực hiện quyền dữ liệu. Khuyến nghị báo sự cố giao dịch trong72 giờ không phải hạn cuối từ chối yêu cầu quyền riêng tư hoặc khiếu nại muộn.

## 9. Bảo vệ dữ liệu và thay đổi thông báo

Mamihub cần áp dụng biện pháp bảo mật phù hợp, kiểm soát quyền truy cập và phối hợp với nhà cung cấp khi có sự cố. [CẦN XÁC NHẬN: các biện pháp thực tế, TLS, mã hóa, quản lý khóa, logs, backup và quy trình thông báo sự cố]. Không coi bản dự thảo này là bằng chứng đã đáp ứng pháp luật hoặc cam kết an toàn tuyệt đối.

Thông báo được công bố với version/ngày và URL đã xác minh. Nếu mục đích, bên nhận hoặc điều kiện xử lý thay đổi, phải review thông báo và consent liên quan; không âm thầm sửa ba exact consent copies đã được duyệt. [CẦN XÁC NHẬN: URL policy công khai và cơ chế thông báo revision]. Không có email/domain/tổ chức pháp lý giả trong bản thảo.
