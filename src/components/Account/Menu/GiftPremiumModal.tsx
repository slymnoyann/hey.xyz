import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useAccount } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import PremiumConnectOwnerModal from "@/components/Premium/PremiumConnectOwnerModal";
import PremiumGiftForm from "@/components/Premium/PremiumGiftForm";
import Skeleton from "@/components/Shared/Skeleton";
import type { PremiumTierValue } from "@/data/premium";
import { tokens as lensErc20Tokens } from "@/data/tokens";
import { sumLensAccountGhoBalanceFromBulk } from "@/helpers/lensAccountGhoBalance";
import usePremiumPrices from "@/hooks/usePremiumPrices";
import usePremiumTier from "@/hooks/usePremiumTier";
import {
  type AccountFragment,
  useBalancesBulkQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface GiftPremiumModalProps {
  account: AccountFragment;
  initialSelectedTier?: PremiumTierValue;
  onClose: () => void;
}

const GiftPremiumModalFallback = () => (
  <div className="space-y-4 p-5">
    <Skeleton className="h-4 w-3/4 rounded-control" />
    <Skeleton className="h-20 w-full rounded-control" />
    <div className="grid grid-cols-3 gap-2">
      <Skeleton className="h-24 w-full rounded-control" />
      <Skeleton className="h-24 w-full rounded-control" />
      <Skeleton className="h-24 w-full rounded-control" />
    </div>
    <Skeleton className="h-11 w-full rounded-control" />
  </div>
);

const GiftPremiumModalReady = ({
  account,
  initialSelectedTier,
  onClose
}: GiftPremiumModalProps) => {
  const { currentAccount } = useAccountStore();
  const { address: walletAddress, isConnected } = useAccount();
  const {
    isLoading: pricesLoading,
    prices,
    refetch: refetchPrices
  } = usePremiumPrices();
  const [showConnectOwnerModal, setShowConnectOwnerModal] = useState(false);

  const accountAddress = currentAccount?.address;
  const {
    expiry,
    isLoading: tierLoading,
    refetch: refetchTier,
    tier
  } = usePremiumTier(accountAddress, { onChain: true });

  const ownerMatches = useMemo(() => {
    if (!isConnected || !walletAddress || !currentAccount?.owner) {
      return false;
    }

    return (
      walletAddress.toLowerCase() === String(currentAccount.owner).toLowerCase()
    );
  }, [currentAccount?.owner, isConnected, walletAddress]);

  const lensTokenContracts = useMemo(
    () => lensErc20Tokens.map((token) => token.contractAddress),
    []
  );

  const { data: balanceData, refetch: refetchBalance } = useBalancesBulkQuery({
    fetchPolicy: "cache-and-network",
    skip: !accountAddress,
    variables: {
      request: {
        address: accountAddress,
        includeNative: true,
        tokens: lensTokenContracts
      }
    }
  });

  const nativeBalance = useMemo(
    () => sumLensAccountGhoBalanceFromBulk(balanceData?.balancesBulk),
    [balanceData?.balancesBulk]
  );

  const handleSuccess = useCallback(() => {
    void refetchBalance();
    void refetchPrices();
    void refetchTier();
    onClose();
  }, [onClose, refetchBalance, refetchPrices, refetchTier]);

  const handleRequireOwner = useCallback(() => {
    setShowConnectOwnerModal(true);
  }, []);

  const handleCloseConnectOwnerModal = useCallback(() => {
    setShowConnectOwnerModal(false);
  }, []);

  useEffect(() => {
    if (ownerMatches && showConnectOwnerModal) {
      setShowConnectOwnerModal(false);
    }
  }, [ownerMatches, showConnectOwnerModal]);

  if (!accountAddress || pricesLoading || tierLoading) {
    return <GiftPremiumModalFallback />;
  }

  return (
    <>
      <PremiumGiftForm
        className="border-0 bg-transparent p-5 pt-1 shadow-none"
        currentAccountAddress={accountAddress}
        currentTier={tier}
        initialRecipient={account}
        initialSelectedTier={initialSelectedTier}
        lockRecipient
        nativeBalance={nativeBalance}
        onRequireOwner={handleRequireOwner}
        onSuccess={handleSuccess}
        ownerMatches={ownerMatches}
        prices={prices}
        subscriptionExpiryUnix={expiry}
      />
      <PremiumConnectOwnerModal
        onClose={handleCloseConnectOwnerModal}
        show={showConnectOwnerModal}
      />
    </>
  );
};

const GiftPremiumModal = (props: GiftPremiumModalProps) => (
  <Web3Gate fallback={<GiftPremiumModalFallback />}>
    <GiftPremiumModalReady {...props} />
  </Web3Gate>
);

export default memo(GiftPremiumModal);
