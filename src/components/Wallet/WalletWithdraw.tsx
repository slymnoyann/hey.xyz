import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { lazy, Suspense, useCallback, useState } from "react";
import type { Hex } from "viem";
import MoneyFormSkeleton from "@/components/Shared/MoneySheet/MoneyFormSkeleton";
import Modal from "@/components/Shared/UI/Modal";
import WalletTile from "@/components/Wallet/WalletTile";
import { useLocale } from "@/hooks/useLocale";

const loadSheet = () => import("@/components/Wallet/WithdrawSheet");
const WithdrawSheet = lazy(loadSheet);
const WithdrawWatch = lazy(() => import("@/components/Wallet/WithdrawWatch"));

interface WalletWithdrawProps {
  balanceWei: bigint;
  /** The money has left; the balance is worth reading again. */
  onDone: () => void;
}

/**
 * Money out, to the wallet that owns the account. The sheet and the wallet code
 * behind it arrive with the first tap; the button is there from the start.
 */
const WalletWithdraw = ({ balanceWei, onDone }: WalletWithdrawProps) => {
  const { t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  /** On its way. Kept here, so that closing the sheet does not forget it. */
  const [hash, setHash] = useState<Hex | null>(null);

  const settle = useCallback(
    (isPaid: boolean) => {
      setHash(null);

      if (isPaid) {
        setIsOpen(false);
        onDone();
      }
    },
    [onDone]
  );

  return (
    <>
      <WalletTile
        icon={ArrowUpRightIcon}
        label={t("wallet.withdraw.title")}
        note={t("wallet.withdrawNote")}
        onIntent={() => void loadSheet().catch(() => {})}
        onSelect={() => setIsOpen(true)}
      />
      <Modal
        onClose={() => setIsOpen(false)}
        show={isOpen}
        size="xs"
        title={t("wallet.withdraw.title")}
      >
        <Suspense fallback={<MoneyFormSkeleton />}>
          <WithdrawSheet balanceWei={balanceWei} hash={hash} onSent={setHash} />
        </Suspense>
      </Modal>
      {hash ? (
        <Suspense fallback={null}>
          <WithdrawWatch hash={hash} onSettled={settle} />
        </Suspense>
      ) : null}
    </>
  );
};

export default WalletWithdraw;
