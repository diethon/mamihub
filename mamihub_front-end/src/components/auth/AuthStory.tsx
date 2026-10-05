import { Heart, HandHeart, ShoppingBag } from "lucide-react";

export function AuthStory() {
  return (
    <aside className="relative hidden overflow-hidden rounded-3xl bg-surface-container-low p-9 lg:order-first lg:flex lg:flex-col lg:justify-between">
      <div
        className="pointer-events-none absolute -top-20 -left-20 size-64 rounded-full border-[36px] border-accent/50"
        aria-hidden="true"
      />
      <div className="relative">
        <p className="mb-5 flex items-center gap-2 text-sm font-medium text-primary">
          <Heart className="size-4" strokeWidth={1.8} aria-hidden="true" />
          Cộng đồng Mẹ & Bé
        </p>
        <h2 className="max-w-[330px] font-display text-[42px] leading-[1.12] font-semibold tracking-tight text-on-surface">
          Một nơi nhỏ,
          <br />
          <span className="text-primary">yêu thương lớn.</span>
        </h2>
        <p className="mt-4 max-w-[310px] text-sm leading-6 text-on-surface-variant">
          Mua bán và trao lại những món đồ cho hành trình lớn khôn của bé.
        </p>
      </div>
      <div className="relative mt-8">
        <div className="relative h-[320px] overflow-hidden rounded-3xl bg-accent xl:h-[350px]">
          <img
            src="/assets/images/4604650b11d370ba.jpg"
            alt="Mẹ ôm bé và cùng cười trong căn phòng ngập nắng"
            width={512}
            height={279}
            className="absolute inset-0 h-full w-full scale-[1.16] object-cover object-[43%_center]"
          />
          <span
            className="absolute right-4 bottom-4 flex size-12 rotate-[-10deg] items-center justify-center rounded-2xl bg-background/95 text-primary shadow-sm"
            aria-hidden="true"
          >
            <Heart className="size-6" strokeWidth={1.5} />
          </span>
        </div>
        <div className="mt-6 flex items-center gap-5 text-sm text-on-surface-variant">
          <span className="flex items-center gap-2">
            <ShoppingBag className="size-4 text-primary" aria-hidden="true" />{" "}
            Mua bán
          </span>
          <span className="h-4 w-px bg-primary/20" aria-hidden="true" />
          <span className="flex items-center gap-2">
            <HandHeart className="size-4 text-primary" aria-hidden="true" />{" "}
            Trao tặng
          </span>
        </div>
      </div>
    </aside>
  );
}
