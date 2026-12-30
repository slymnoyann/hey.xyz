import Web3Gate from "@/components/Common/Providers/Web3Gate";
import MoneyFormSkeleton from "@/components/Shared/MoneySheet/MoneyFormSkeleton";
import { parseLensTokenAmount } from "@/helpers/walletAmountFormat";
import useBalancePollInterval from "@/hooks/useBalancePollInterval";
import { useBalancesBulkQuery } from "@/indexer/generated";
import { useFundModalStore } from "@/store/non-persisted/modal/useFundModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Transfer from "./Transfer";

const TopUp = () => {
  const balancePollInterval = useBalancePollInterval();
  const { currentAccount } = useAccountStore();
  const { token } = useFundModalStore();
  const { data, loading } = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    pollInterval: balancePollInterval,
    skip: !currentAccount?.address,
    variables: {
      request: {
        address: currentAccount?.address,
        ...(token
          ? { tokens: [token?.contractAddress] }
          : { includeNative: true })
      }
    }
  });
  const balance = data?.balancesBulk[0];

  if (loading && !data) {
    return <MoneyFormSkeleton />;
  }

  return (
    <Web3Gate fallback={<MoneyFormSkeleton />}>
      <Transfer
        lensAccountBalance={
          balance?.__typename === "Erc20Amount" ||
          balance?.__typename === "NativeAmount"
            ? parseLensTokenAmount(balance.value, balance.asset.decimals)
            : 0
        }
        token={token}
      />
    </Web3Gate>
  );
};

export default TopUp;
