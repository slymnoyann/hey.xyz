import { ArrowDownLeftIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import WalletTile from "@/components/Wallet/WalletTile";
import { useLocale } from "@/hooks/useLocale";
import { useFundModalStore } from "@/store/non-persisted/modal/useFundModalStore";

const preloadDepositModal = () =>
  Promise.all([
    import("@/components/Shared/GlobalModals"),
    import("@/components/Shared/Account/TopUp")
  ]);

/** Money in: opens the sheet that every top-up on the site goes through. */
const WalletDeposit = () => {
  const { t } = useLocale();
  const { setShowFundModal, showFundModal } = useFundModalStore();
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    void preloadDepositModal().catch(() => {});
  }, []);

  useEffect(() => {
    if (showFundModal) {
      setIsOpening(false);
    }
  }, [showFundModal]);

  const open = () => {
    if (isOpening || showFundModal) {
      return;
    }

    setIsOpening(true);
    umami.track("wallet_deposit");
    void preloadDepositModal()
      .then(() => {
        setShowFundModal({ showFundModal: true });
      })
      .catch(() => {
        setIsOpening(false);
      });
  };

  return (
    <WalletTile
      icon={ArrowDownLeftIcon}
      isBusy={isOpening}
      isMain
      label={t("wallet.deposit.title")}
      note={t("wallet.depositNote")}
      onSelect={open}
    />
  );
};

export default WalletDeposit;
