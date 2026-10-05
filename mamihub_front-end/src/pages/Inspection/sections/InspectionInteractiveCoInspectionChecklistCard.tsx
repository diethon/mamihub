import type { InspectionInteractiveCoInspectionChecklistCardData } from "../../../types/screens";
import type { InspectionCriterionData } from "../../../types/content";
import { Icon } from "../../../components/common/Icon";
import { InspectionCriterion } from "../../../components/common/InspectionCriterion";
import { useDemo } from "../../../context/DemoContext";
export function InspectionInteractiveCoInspectionChecklistCard({
  data,
  inspectionCriteria,
}: {
  data: InspectionInteractiveCoInspectionChecklistCardData;
  inspectionCriteria: InspectionCriterionData[];
}) {
  const { state, preference } = useDemo();
  const checked = (
    state.preferences["inspection-checklist"] ??
    inspectionCriteria.map((item) => item.id).join(",")
  )
    .split(",")
    .filter(Boolean);
  return (
    <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_16px_rgba(241,120,153,0.08)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-headline-lg text-headline-lg text-on-surface font-bold">
              {"Biên bản Đồng kiểm thực tế tại chỗ"}
            </h3>
            <Icon name="fact_check" className="text-primary text-[22px]" />
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            {" Mẹ và Shipper cùng kiểm tra " +
              String(data.criteriaCountDescription) +
              " tiêu chí an toàn trước khi bấm nút hài lòng giải ngân "}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span
            className="inline-block px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-md text-label-md"
            id="progress-badge"
          >
            {checked.length + " / " + inspectionCriteria.length + " tiêu chí"}
          </span>
        </div>
      </div>
      <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-primary-container transition-all duration-300"
          id="progress-bar"
          style={{
            width: `${inspectionCriteria.length ? (checked.length / inspectionCriteria.length) * 100 : 0}%`,
          }}
        ></div>
      </div>
      <div className="flex flex-col gap-3.5">
        {inspectionCriteria.map((data) => (
          <InspectionCriterion
            key={data.id}
            data={data}
            checked={checked.includes(data.id)}
            onChange={() =>
              preference(
                "inspection-checklist",
                (checked.includes(data.id)
                  ? checked.filter((id) => id !== data.id)
                  : [...checked, data.id]
                ).join(","),
              )
            }
          />
        ))}
      </div>
    </div>
  );
}
