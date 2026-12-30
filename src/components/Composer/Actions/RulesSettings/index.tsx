import LeaveStill from "@/components/Shared/UI/LeaveStill";
import Modal from "@/components/Shared/UI/Modal";
import { useLocale } from "@/hooks/useLocale";
import Rules from "./Rules";

interface RulesSettingsProps {
  onClose: () => void;
  show: boolean;
}

const RulesSettings = ({ onClose, show }: RulesSettingsProps) => {
  const { t } = useLocale();

  return (
    <Modal onClose={onClose} show={show} title={t("home.composer.rules.title")}>
      <LeaveStill>
        <Rules setShowModal={onClose} />
      </LeaveStill>
    </Modal>
  );
};

export default RulesSettings;
