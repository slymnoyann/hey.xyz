import type { ReactNode } from "react";
import Toggle from "@/components/Shared/UI/Toggle";
import { H6 } from "@/components/Shared/UI/Typography";

interface ToggleWithHelperProps {
  description?: ReactNode;
  disabled?: boolean;
  heading?: ReactNode;
  icon?: ReactNode;
  on: boolean;
  setOn: (on: boolean) => void;
}

const ToggleWithHelper = ({
  description,
  disabled = false,
  heading,
  icon,
  on,
  setOn
}: ToggleWithHelperProps) => {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-start space-x-3">
        {icon && <span className="mt-1">{icon}</span>}
        <div>
          {heading && <b>{heading}</b>}
          {description && (
            <H6 className="font-normal text-text-secondary">{description}</H6>
          )}
        </div>
      </div>
      <Toggle
        ariaLabel={typeof heading === "string" ? heading : undefined}
        disabled={disabled}
        on={on}
        setOn={setOn}
      />
    </div>
  );
};

export default ToggleWithHelper;
