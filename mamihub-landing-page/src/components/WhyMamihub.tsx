import { HeartHandshake, ShieldCheck, UserRound } from "lucide-react";
export function WhyMamihub() {
  return (
    <section className="section-space why-section">
      <div className="landing-container why-grid">
        <div>
          <span className="eyebrow">AN TÂM TỪ NHỮNG ĐIỀU NHỎ</span>
          <h2>
            Mẹ cần tiện lợi.
            <br />
            <span>Mamihub chọn tử tế.</span>
          </h2>
          <p>
            Một không gian mua bán lại đồ mẹ và bé được xây dựng dành cho các
            gia đình có con nhỏ.
          </p>
        </div>
        <div className="why-list">
          {[
            {
              icon: ShieldCheck,
              title: "Tin đăng có kiểm duyệt",
              text: "Tin được quản trị viên xem xét trước khi hiển thị công khai. Mẹ vẫn nên đọc kỹ mô tả và kiểm tra sản phẩm khi nhận.",
            },
            {
              icon: UserRound,
              title: "Một tài khoản, nhiều kết nối",
              text: "Vừa tìm đồ cho con, vừa đăng bán những món đồ gia đình không còn dùng.",
            },
            {
              icon: HeartHandshake,
              title: "Đồ còn tốt, dùng thêm lâu",
              text: "Món đồ không còn vừa với bé có thể tiếp tục đồng hành cùng một gia đình khác, thay vì nằm quên trong tủ.",
            },
          ].map((item) => (
            <article key={item.title}>
              <span className="why-icon">
                <item.icon size={23} />
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
