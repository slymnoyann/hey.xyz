import { cva } from "class-variance-authority";
import { memo, type ReactNode } from "react";
import Card from "@/components/Shared/UI/Card";
import cn from "@/helpers/cn";

interface EmptyStateProps {
  hideCard?: boolean;
  icon: ReactNode;
  message: ReactNode;
  className?: string;
}

const emptyStateVariants = cva("", {
  defaultVariants: { hideCard: false },
  variants: {
    hideCard: {
      false: "",
      true: "!bg-transparent !shadow-none !border-0 !ring-0"
    }
  }
});

const EmptyState = ({
  hideCard = false,
  icon,
  message,
  className = ""
}: EmptyStateProps) => {
  return (
    <Card className={cn(emptyStateVariants({ hideCard }), className)}>
      <div className="grid justify-items-center gap-3.5 px-6 py-14">
        <div className="flex size-14 items-center justify-center rounded-full bg-surface-inset text-text-secondary ring-1 ring-border-subtle [&_svg]:size-icon-xl">
          {icon}
        </div>
        <div className="max-w-sm text-pretty text-center text-sm text-text-secondary leading-relaxed sm:text-base">
          {message}
        </div>
      </div>
    </Card>
  );
};

export default memo(EmptyState);
