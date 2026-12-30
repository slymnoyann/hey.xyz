import { CONTEXT_ROW_ICON_CLASS } from "@/components/Post/Type/contextRowStyles";
import { PinIconFilled } from "@/components/Shared/Icons/PinIconFilled";
import { useLocale } from "@/hooks/useLocale";

const PinnedBadge = () => {
  const { t } = useLocale();

  return (
    <span className="inline-flex items-center gap-x-1.5 font-medium text-text-secondary text-xs">
      <PinIconFilled className={CONTEXT_ROW_ICON_CLASS} />
      <span>{t("account.feed.pinned")}</span>
    </span>
  );
};

export default PinnedBadge;
