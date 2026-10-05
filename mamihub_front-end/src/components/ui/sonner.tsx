"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  const style: CSSProperties & Record<`--${string}`, string> = {
    "--normal-bg": "var(--popover)",
    "--normal-text": "var(--popover-foreground)",
    "--normal-border": "var(--border)",
    "--border-radius": "var(--radius)",
    fontFamily: "var(--font-ui)",
  };

  return (
    <Sonner
      theme="light"
      position="bottom-right"
      closeButton
      containerAriaLabel="Thông báo"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4 text-success" aria-hidden="true" />
        ),
        info: <InfoIcon className="size-4 text-info" aria-hidden="true" />,
        warning: (
          <TriangleAlertIcon
            className="size-4 text-warning"
            aria-hidden="true"
          />
        ),
        error: (
          <OctagonXIcon
            className="size-4 text-destructive"
            aria-hidden="true"
          />
        ),
        loading: (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ),
      }}
      style={style}
      {...props}
    />
  );
};

export { Toaster };
