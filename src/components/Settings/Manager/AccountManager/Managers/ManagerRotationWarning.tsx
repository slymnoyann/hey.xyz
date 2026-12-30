import { isAccountManagerInactiveForRotation } from "@/helpers/signless/signlessRotationPolicy";
import { useLocale } from "@/hooks/useLocale";
import type { AccountManagerFragment } from "@/indexer/generated";
import { useAccountManagerUsageStore } from "@/store/persisted/useAccountManagerUsageStore";

interface ManagerRotationWarningProps {
  manager: AccountManagerFragment;
}

const ManagerRotationWarning = ({ manager }: ManagerRotationWarningProps) => {
  const { t } = useLocale();
  const { usage } = useAccountManagerUsageStore();
  const activity = usage[manager.manager.toLowerCase()];

  if (!isAccountManagerInactiveForRotation(activity)) {
    return null;
  }

  return (
    <p
      className="max-w-md text-pretty text-warning-text text-xs leading-relaxed"
      role="alert"
    >
      {t("settings.managerPage.managerAccessRotationDue")}
    </p>
  );
};

export default ManagerRotationWarning;
