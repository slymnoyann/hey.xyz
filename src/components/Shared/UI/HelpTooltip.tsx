import { InformationCircleIcon } from "@heroicons/react/24/outline";
import { isValidElement, memo, type ReactNode } from "react";

interface HelpTooltipProps {
  children: ReactNode;
}

const nodeToTitle = (node: ReactNode): string => {
  if (node == null || typeof node === "boolean") {
    return "";
  }

  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(nodeToTitle).filter(Boolean).join(" ");
  }

  if (isValidElement<{ children?: ReactNode }>(node)) {
    return nodeToTitle(node.props.children);
  }

  return "";
};

const HelpTooltip = ({ children }: HelpTooltipProps) => {
  if (!children) {
    return null;
  }

  const title = nodeToTitle(children).replace(/\s+/g, " ").trim();

  return (
    <span className="cursor-pointer" title={title || undefined}>
      <InformationCircleIcon className="size-icon-xs text-text-secondary" />
    </span>
  );
};

export default memo(HelpTooltip);
