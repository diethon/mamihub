import type { ComponentProps } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { Icon, type IconName } from "./Icon";

export function HeaderIconButton({
  icon,
  label,
  ...props
}: Omit<ComponentProps<"button">, "children"> & {
  icon: IconName;
  label: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors flex items-center justify-center"
          aria-label={label}
          type="button"
          {...props}
        >
          <Icon name={icon} className="text-[22px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  );
}
