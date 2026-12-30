import { memo, type ReactNode } from "react";
import Tooltip from "@/components/Shared/UI/Tooltip";

interface StaticTooltipProps {
  children: ReactNode;
  className?: string;
  collapsedOnly?: boolean;
  content: ReactNode;
  placement?: "bottom" | "left" | "right" | "top";
  withDelay?: boolean;
}

const StaticTooltip = ({
  children,
  className = "",
  collapsedOnly = false,
  content,
  placement = "right",
  withDelay = false
}: StaticTooltipProps) => (
  <Tooltip
    className={className}
    collapsedOnly={collapsedOnly}
    content={content}
    placement={placement}
    withDelay={withDelay}
  >
    {children}
  </Tooltip>
);

export default memo(StaticTooltip);
