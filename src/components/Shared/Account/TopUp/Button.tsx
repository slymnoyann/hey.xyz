import Button from "@/components/Shared/UI/Button";
import { useLocale } from "@/hooks/useLocale";
import {
  type FundingToken,
  useFundModalStore
} from "@/store/non-persisted/modal/useFundModalStore";

interface TopUpButtonProps {
  size?: "sm" | "md";
  outline?: boolean;
  className?: string;
  token?: FundingToken;
  label?: string;
  amountToTopUp?: number;
  requiredLensBalance?: number;
  onBeforeOpen?: () => void;
}

const TopUpButton = ({
  size = "md",
  outline = false,
  className = "",
  token,
  label,
  amountToTopUp,
  requiredLensBalance,
  onBeforeOpen
}: TopUpButtonProps) => {
  const { t } = useLocale();
  const { setShowFundModal } = useFundModalStore();
  const resolvedLabel = label ?? t("shared.topUp.topUpAccount");

  return (
    <Button
      aria-label={resolvedLabel}
      className={className}
      onClick={() => {
        onBeforeOpen?.();
        umami.track("open_top_up");
        setShowFundModal({
          amountToTopUp,
          requiredLensBalance,
          showFundModal: true,
          token
        });
      }}
      outline={outline}
      size={size}
      type="button"
    >
      {resolvedLabel}
    </Button>
  );
};

export default TopUpButton;
