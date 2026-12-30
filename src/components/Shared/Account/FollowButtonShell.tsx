import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import type { FollowableAccount } from "@/types/lensFragments";
import { FOLLOW_BUTTON_SHAPE_CLASS } from "./followButtonShape";

export interface FollowProps {
  onFollow?: () => void;
  buttonClassName: string;
  account: FollowableAccount;
  small: boolean;
  title?: string;
  /** @deprecated Full labels are always used. */
  useFullLabels?: boolean;
  variant?: "primary" | "secondary";
}

interface FollowButtonShellProps {
  buttonClassName: string;
  disabled?: boolean;
  label: string;
  onClick?: () => void;
  small: boolean;
  variant?: "primary" | "secondary";
}

const FollowButtonShell = ({
  buttonClassName,
  disabled = false,
  label,
  onClick,
  small,
  variant = "secondary"
}: FollowButtonShellProps) => (
  <Button
    aria-label={label}
    className={cn(FOLLOW_BUTTON_SHAPE_CLASS, buttonClassName)}
    disabled={disabled}
    onClick={onClick}
    size={small ? "sm" : "md"}
    variant={variant}
  >
    {label}
  </Button>
);

export default FollowButtonShell;
