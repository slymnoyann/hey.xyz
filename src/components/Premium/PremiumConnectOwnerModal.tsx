import { memo } from "react";
import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import Modal from "@/components/Shared/UI/Modal";
import { useLocale } from "@/hooks/useLocale";

interface PremiumConnectOwnerModalProps {
  onClose: () => void;
  show: boolean;
}

const PremiumConnectOwnerModal = ({
  onClose,
  show
}: PremiumConnectOwnerModalProps) => {
  const { t } = useLocale();

  return (
    <Modal
      onClose={onClose}
      show={show}
      title={t("settings.managerPage.wrongWalletTitle")}
    >
      <div className="space-y-4 p-5">
        <p className="text-sm text-text-secondary">
          {t("premium.connectOwner")}
        </p>
        <WalletSelector />
      </div>
    </Modal>
  );
};

export default memo(PremiumConnectOwnerModal);
