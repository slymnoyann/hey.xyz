import { CurrencyDollarIcon } from "@heroicons/react/24/outline";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import LoginButton from "@/components/Shared/LoginButton";
import Skeleton from "@/components/Shared/Skeleton";
import { H3, H5 } from "@/components/Shared/UI/Typography";
import { tokens } from "@/data/tokens";
import getTokenImage from "@/helpers/getTokenImage";
import { getSimplePaymentDetails } from "@/helpers/rules";
import { usePollWhileShortOfFunds } from "@/hooks/useBalancePollInterval";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  type GroupRules,
  useBalancesBulkQuery
} from "@/indexer/generated";
import { useSuperJoinModalStore } from "@/store/non-persisted/modal/useSuperJoinModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Join from "./Join";

const SuperJoin = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { superJoiningGroup, setShowSuperJoinModal } = useSuperJoinModalStore();
  const { assetAddress, assetSymbol, amount } = getSimplePaymentDetails(
    superJoiningGroup?.rules as GroupRules
  );
  const enabledTokens = tokens.map((t) => t.symbol);
  const isTokenEnabled = enabledTokens?.includes(assetSymbol || "");

  const balanceQuery = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    skip: !assetAddress || !currentAccount?.address,
    variables: {
      request: { address: currentAccount?.address, tokens: [assetAddress] }
    }
  });
  const { data: balance, loading: balanceLoading } = balanceQuery;
  const tokenBalance =
    balance?.balancesBulk[0].__typename === "Erc20Amount"
      ? balance.balancesBulk[0].value
      : 0;
  const hasEnoughBalance = Number(tokenBalance) >= Number(amount || 0);
  usePollWhileShortOfFunds(balanceQuery, Boolean(balance) && !hasEnoughBalance);

  if (!assetAddress || !assetSymbol || !amount) {
    return null;
  }

  if (balanceLoading) {
    return (
      <div aria-busy="true" className="space-y-4 p-5">
        <div className="space-y-2">
          <Skeleton className="h-5 w-32 rounded" />
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-4/5 rounded" />
        </div>
        <div className="flex items-center gap-2 py-1">
          <Skeleton className="size-7 shrink-0 rounded-full" />
          <Skeleton className="h-7 w-24 rounded" />
        </div>
        <Skeleton className="h-10 w-full rounded-full" />
        <span className="sr-only">{t("group.join.loading")}</span>
      </div>
    );
  }

  return (
    <div className="p-5">
      <div className="space-y-1.5 pb-2">
        <H5>{t("group.join.superJoin")}</H5>
        <div className="text-text-secondary">
          {t("group.join.superJoinDescription")}
        </div>
      </div>
      <div className="flex items-center space-x-1.5 py-2">
        {isTokenEnabled ? (
          <img
            alt={assetSymbol}
            className="size-7 rounded-full"
            height={28}
            src={getTokenImage(assetSymbol)}
            title={assetSymbol}
            width={28}
          />
        ) : (
          <CurrencyDollarIcon className="size-icon-2xl" />
        )}
        <span className="space-x-1">
          <H3 as="span">{amount}</H3>
          <span className="text-xs">{assetSymbol}</span>
        </span>
      </div>
      <div className="mt-5">
        {currentAccount?.address ? (
          hasEnoughBalance ? (
            <Join
              className="w-full"
              group={superJoiningGroup as GroupFragment}
              onSuccess={() => setShowSuperJoinModal(false, superJoiningGroup)}
              small={false}
              title={
                superJoiningGroup?.membershipApprovalEnabled
                  ? t("group.join.requestToJoin")
                  : t("group.join.superJoin")
              }
            />
          ) : (
            <TopUpButton
              amountToTopUp={
                Math.ceil((amount - Number(tokenBalance)) * 20) / 20
              }
              className="w-full"
              token={{ contractAddress: assetAddress, symbol: assetSymbol }}
            />
          )
        ) : (
          <LoginButton
            className="w-full"
            surface="super_join"
            title={t("group.join.loginToJoin")}
          />
        )}
      </div>
    </div>
  );
};

export default SuperJoin;
