import Button from "@/components/Shared/UI/Button";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import type { GroupFragment } from "@/indexer/generated";
import { useLeaveGroupAlertStore } from "@/store/non-persisted/alert/useLeaveGroupAlertStore";

interface LeaveProps {
  className?: string;
  group: GroupFragment;
  small: boolean;
}

const Leave = ({ className = "", group, small }: LeaveProps) => {
  const { t } = useLocale();
  const { setShowLeaveGroupAlert } = useLeaveGroupAlertStore();

  const handleOpenLeaveAlert = () => {
    hapticSelection();
    umami.track("open_leave_group");
    setShowLeaveGroupAlert(true, group);
  };

  return (
    <Button
      aria-label={t("group.leave.label")}
      className={className}
      onClick={handleOpenLeaveAlert}
      outline
      size={small ? "sm" : "md"}
    >
      {t("group.leave.label")}
    </Button>
  );
};

export default Leave;
