import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import { requiresSimplePayment } from "@/helpers/rules";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFollowRules,
  type AccountFragment,
  useAccountQuery
} from "@/indexer/generated";
import { useSuperFollowModalStore } from "@/store/non-persisted/modal/useSuperFollowModalStore";
import type { FollowableAccount } from "@/types/lensFragments";
import Follow from "./Follow";
import { FOLLOW_BUTTON_SHAPE_CLASS } from "./followButtonShape";

interface FollowWithRulesCheckProps {
  buttonClassName: string;
  account: FollowableAccount;
  onFollow?: () => void;
  small: boolean;
  /** @deprecated Full labels are always used. */
  useFullLabels?: boolean;
  variant?: "primary" | "secondary";
}

const hasAccountFollowRules = (
  account: FollowableAccount
): account is AccountFragment => "rules" in account;

const FollowWithRulesCheck = ({
  buttonClassName,
  account,
  onFollow,
  small,
  useFullLabels,
  variant = "secondary"
}: FollowWithRulesCheckProps) => {
  const { t } = useLocale();
  const { setShowSuperFollowModal } = useSuperFollowModalStore();
  const needsRulesFetch = !hasAccountFollowRules(account);

  const { data, loading } = useAccountQuery({
    fetchPolicy: "cache-first",
    skip: !needsRulesFetch,
    variables: { request: { address: account.address } }
  });

  const accountWithRules = hasAccountFollowRules(account)
    ? account
    : (data?.account ?? null);

  // Block follow until rules resolve — free follow must not race Super Follow.
  if (needsRulesFetch && !accountWithRules) {
    const followLabel = t("account.follow");

    return (
      <Button
        aria-busy={loading || undefined}
        aria-label={followLabel}
        className={cn(FOLLOW_BUTTON_SHAPE_CLASS, buttonClassName)}
        disabled
        size={small ? "sm" : "md"}
        variant={variant}
      >
        {followLabel}
      </Button>
    );
  }

  const requiresPayment = requiresSimplePayment(
    accountWithRules?.rules as AccountFollowRules | undefined
  );

  if (requiresPayment && accountWithRules) {
    const superFollowLabel = t("shared.modal.superFollow");

    return (
      <Button
        aria-label={t("common.accessibility.superFollow")}
        className={cn(FOLLOW_BUTTON_SHAPE_CLASS, buttonClassName)}
        onClick={() => setShowSuperFollowModal(true, accountWithRules)}
        size={small ? "sm" : "md"}
        variant={variant}
      >
        {superFollowLabel}
      </Button>
    );
  }

  return (
    <Follow
      account={account}
      buttonClassName={buttonClassName}
      onFollow={onFollow}
      small={small}
      useFullLabels={useFullLabels}
      variant={variant}
    />
  );
};

export default FollowWithRulesCheck;
