import type { InspectionCriterionData } from "../../types/content";
import { Icon } from "./Icon";
export function InspectionCriterion({
  data,
  checked,
  onChange,
}: {
  data: InspectionCriterionData;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="group cursor-pointer p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-all flex items-start gap-4">
      <input
        checked={checked}
        onChange={onChange}
        className="sr-only"
        id={`criterion-${data.id}`}
        type="checkbox"
      />
      <div
        className="w-6 h-6 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0 mt-0.5 transition-colors"
        id={`box-${data.id}`}
      >
        <Icon
          name="check"
          className={`text-[18px] transition-opacity ${checked ? "opacity-100" : "opacity-0"}`}
          id={`icon-${data.id}`}
        />
      </div>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="font-headline-md text-headline-md text-on-surface font-semibold group-hover:text-primary transition-colors">
            {data.title}
          </h4>
          <span className={data.className}>{data.badge}</span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          {data.description}
        </p>
      </div>
      <Icon
        name={data.icon}
        className="text-outline text-[20px] shrink-0 self-center"
      />
    </label>
  );
}
