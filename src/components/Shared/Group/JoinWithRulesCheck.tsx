import Button from "@/components/Shared/UI/Button";
import { hapticSelection } from "@/helpers/haptics";
import { resolveGroupJoinAction } from "@/helpers/resolveGroupJoinAction";
import { useLocale } from "@/hooks/useLocale";
import type { GroupFragment } from "@/indexer/generated";
import { useSuperJoinModalStore } from "@/store/non-persisted/modal/useSuperJoinModalStore";
import Join from "./Join";

interface JoinWithRulesCheckProps {
  className?: string;
  group: GroupFragment;
  onSuccess?: () => void;
  outline?: boolean;
  small: boolean;
  title?: string;
}

const JoinWithRulesCheck = ({
  className,
  group,
  onSuccess,
  outline = false,
  small,
  title
}: JoinWithRulesCheckProps) => {
  const { t } = useLocale();
  const { setShowSuperJoinModal } = useSuperJoinModalStore();
  const action = resolveGroupJoinAction(group);

  if (action.kind === "blocked") {
    const label =
      action.reason === "tokenGated"
        ? t("group.join.tokenGated")
        : t("group.join.cannotJoin");

    return (
      <Button
        aria-label={label}
        className={className}
        disabled
        outline={outline}
        size={small ? "sm" : "md"}
      >
        {label}
      </Button>
    );
  }

  if (action.kind === "superJoin") {
    return (
      <Button
        aria-label={t("group.join.superJoin")}
        className={className}
        onClick={() => {
          hapticSelection();
          setShowSuperJoinModal(true, group);
        }}
        outline={outline}
        size={small ? "sm" : "md"}
      >
        {title ?? t("group.join.superJoin")}
      </Button>
    );
  }

  return (
    <Join
      className={className}
      group={group}
      onSuccess={onSuccess}
      outline={outline}
      small={small}
      title={
        title ??
        (action.kind === "request"
          ? t("group.join.requestToJoin")
          : t("group.join.label"))
      }
    />
  );
};

export default JoinWithRulesCheck;
