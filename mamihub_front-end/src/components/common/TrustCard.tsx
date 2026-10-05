import type { TrustCardData } from "../../types/content";
import { Icon } from "./Icon";
export function TrustCard({ data }: { data: TrustCardData }) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-xs flex flex-col gap-space-sm items-start relative hover:-translate-y-1 transition-all duration-300">
      <div className="w-12 h-12 rounded-2xl bg-secondary-container text-primary flex items-center justify-center shadow-xs">
        <Icon name={data.icon} className="text-[28px]" />
      </div>
      <div className="flex items-center gap-2">
        <span className="font-label-sm text-label-sm font-bold text-primary px-2 py-0.5 rounded-full bg-primary-fixed/40">
          {data.step}
        </span>
        <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
          {data.title}
        </h3>
      </div>
      <p className="font-body-md text-body-md text-on-surface-variant">
        {data.description}
      </p>
    </div>
  );
}
