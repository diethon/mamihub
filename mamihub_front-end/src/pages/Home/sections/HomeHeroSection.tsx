import { FREE_EXCHANGE_ENABLED } from '../../../lib/features';
import { ArrowRight, Baby, Flame, Gift, Heart, PackageCheck, Plus, ShieldCheck, Shirt, ToyBrick } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../../../components/ui/button";
import { ListingImage } from "../../../components/common/ListingImage";
import type { Product } from "../../../types/product";
import type { CategoryCardData } from "../../../types/content";
import { formatCurrency } from "../../../utils/formatCurrency";
import "./HomeHeroSection.css";

const quickCategories = [
  { name: "Đồ chơi", icon: ToyBrick },
  { name: "Quần áo bé", icon: Shirt },
  { name: "Đồ sơ sinh", icon: Baby },
];

const trustItems = [
  { label: "Tin đăng được kiểm duyệt", icon: PackageCheck },
  { label: "Đăng bán dễ dàng", icon: Plus },
  { label: "Cho tặng 0đ", icon: Gift },
  { label: "Cộng đồng mẹ & bé", icon: ShieldCheck },
];

function HeroProductCard({ product }: { product: Product }) {
  return (
    <Link className="hero-product-card group" to={`/products/${encodeURIComponent(product.id)}`}>
      <div className="hero-product-image">
        <ListingImage src={product.images[0]} alt={product.name} width={200} height={200} decoding="async" className="size-full object-cover transition-transform duration-[225ms] motion-safe:group-hover:scale-[1.02] motion-reduce:transition-none" />
        <span className="hero-product-condition">{product.conditionDescription}</span>
      </div>
      <h2 className="hero-product-name">{product.name}</h2>
      {product.listingType === "FREE_EXCHANGE" ? (
        <span className="hero-product-exchange"><Gift className="size-3.5" aria-hidden="true" />Cho tặng 0đ</span>
      ) : (
        <p className="hero-product-price">{formatCurrency(product.price, "đ")}</p>
      )}
    </Link>
  );
}

export function HomeHeroSection({ products, categories }: { products: Product[]; categories: CategoryCardData[] }) {
  return (
    <section aria-labelledby="home-hero-title" className="home-shopping-hero">
      <div className="home-hero-panel">
        <div className="home-hero-copy">
          <p className="home-hero-eyebrow">ĐỒ TỐT CHO BÉ <span aria-hidden="true">·</span> GIÁ NHẸ CHO MẸ</p>
          <h1 id="home-hero-title">Bé lớn thật nhanh,<br /><span className="text-primary">đồ tốt</span> đừng để phí.</h1>
          <p className="home-hero-description">Mua đồ mẹ & bé chất lượng với giá dễ chịu, bán lại những món bé không còn dùng cùng cộng đồng.</p>
          <div className="home-hero-actions">
            <Button asChild size="lg" className="font-semibold"><Link to="/products">Khám phá sản phẩm<ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
            {FREE_EXCHANGE_ENABLED && <Button asChild size="lg" variant="secondary" className="font-semibold"><Link to="/giveaway"><Gift className="size-4" aria-hidden="true" />Cho tặng 0đ</Link></Button>}
          </div>
          <nav aria-label="Khám phá nhanh sản phẩm" className="home-hero-quick-links">
            <Link to="/products?sort=newest"><Flame aria-hidden="true" />Mới đăng</Link>
            {quickCategories.map(({ name, icon: QuickIcon }) => {
              const category = categories.find(item => item.name === name);
              return category ? <Link key={name} to={category.href}><QuickIcon aria-hidden="true" />{name}</Link> : null;
            })}
          </nav>
        </div>
        <div className="home-hero-visual">
          <div className="home-hero-mascot">
            <svg viewBox="240 380 1620 1390" role="img" aria-label="Thỏ hồng MamiHub chào đón mẹ và bé">
              <image href="/assets/images/Tho.png" width="2000" height="2000" />
            </svg>
            <span className="home-hero-mascot-note">Cùng mẹ, lớn khôn cùng bé <Heart className="size-4" aria-hidden="true" /></span>
          </div>
          {products.length > 0 ? (
            <div className="home-hero-collage" role="group" aria-label="Gợi ý từ tin đăng mới, cuộn ngang để xem thêm trên điện thoại">
              {products.map(product => <HeroProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <div className="home-hero-empty"><p>Chưa có tin đăng để gợi ý.</p><p className="text-sm text-on-surface-variant">Các món đồ mới sẽ xuất hiện tại đây.</p></div>
          )}
        </div>
      </div>
      <ul className="home-hero-trust" aria-label="Mua sắm cùng MamiHub">
        {trustItems.filter(item => FREE_EXCHANGE_ENABLED || item.icon !== Gift).map(({ label, icon: TrustIcon }) => <li key={label}><TrustIcon aria-hidden="true" /><span>{label}</span></li>)}
      </ul>
    </section>
  );
}
