import { ArrowUpRight, Store, Leaf, ShoppingBag } from "lucide-react";
export function BrandStory() {
  return (
    <section id="story" className="section-space story-section">
      <div className="landing-container story-grid">
        <div>
          <span className="eyebrow">CHUYỆN NHỎ CỦA MAMIHUB</span>
          <h2>
            Món đồ rồi sẽ cũ.
            <br />
            <span>Yêu thương thì không.</span>
          </h2>
        </div>
        <div className="story-copy">
          <p>
            Chiếc xe đẩy của những chuyến đi đầu tiên. Bộ áo bé chỉ vừa mặc vài
            lần. Bé lớn nhanh, nhưng những món đồ ấy vẫn còn nhiều hành trình
            phía trước.
          </p>
          <p>
            Mamihub kết nối các gia đình để đồ còn tốt được dùng tiếp, mẹ tiết
            kiệm hơn và những điều tử tế được sẻ chia.
          </p>
          <a className="text-link" href="#how-it-works">
            Một khởi đầu thật đơn giản <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
      <div className="landing-container values-strip">
        <div>
          <ShoppingBag />
          <span>
            <strong>Nhẹ chi phí</strong>
            <small>Tìm đồ phù hợp với ngân sách</small>
          </span>
        </div>
        <div>
          <Store />
          <span>
            <strong>Thêm kết nối</strong>
            <small>Kết nối gia đình với gia đình</small>
          </span>
        </div>
        <div>
          <Leaf />
          <span>
            <strong>Thêm vòng đời</strong>
            <small>Dùng tiếp đồ tốt, bớt lãng phí</small>
          </span>
        </div>
      </div>
    </section>
  );
}
