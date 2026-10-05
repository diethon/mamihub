import type { ReviewCardData } from "../../types/content";
import { Icon } from "./Icon";
export function ReviewCard({ data }: { data: ReviewCardData }) {
  return (
    <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-xs flex flex-col justify-between stitch-space-y-4">
      <div className="stitch-space-y-3">
        <div className="flex items-center gap-1 text-primary">
          <Icon
            name="star"
            className="text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <Icon
            name="star"
            className="text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <Icon
            name="star"
            className="text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <Icon
            name="star"
            className="text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <Icon
            name="star"
            className="text-[18px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
        </div>
        <p className="font-body-md text-body-md text-on-surface italic">
          {data.quote}
        </p>
      </div>
      <div className="flex items-center gap-3 pt-3 border-t border-surface-container">
        <img
          className="w-10 h-10 rounded-full object-cover"
          data-alt={data.avatarDescription}
          src={data.avatar}
          alt={data.avatarAlt}
        />
        <div>
          <p className="font-label-md text-label-md text-on-surface font-semibold">
            {data.author}
          </p>
          <p className="font-body-sm text-body-sm text-secondary">
            {data.detail}
          </p>
        </div>
      </div>
    </div>
  );
}
