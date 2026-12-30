import { CurrencyDollarIcon } from "@heroicons/react/24/outline";
import { type Address, isAddressEqual } from "viem";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import LoginButton from "@/components/Shared/LoginButton";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import { H3, H5 } from "@/components/Shared/UI/Typography";
import { CONTRACTS } from "@/data/contracts";
import { tokens } from "@/data/tokens";
import getAccount from "@/helpers/getAccount";
import getTokenImage from "@/helpers/getTokenImage";
import { getSimplePaymentDetails } from "@/helpers/rules";
import { usePollWhileShortOfFunds } from "@/hooks/useBalancePollInterval";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFollowRules,
  type AccountFragment,
  useBalancesBulkQuery
} from "@/indexer/generated";
import { useSuperFollowModalStore } from "@/store/non-persisted/modal/useSuperFollowModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Follow from "./Follow";

const isNativePaymentToken = (assetAddress: string): boolean => {
  try {
    const address = assetAddress as Address;
    return (
      isAddressEqual(address, CONTRACTS.nativeToken) ||
      isAddressEqual(address, CONTRACTS.defaultToken as Address)
    );
  } catch {
    return false;
  }
};

/**
 * Super Follow payment modal — balance check matches Palus:
 * query native + token, then match `asset.contract.address` for NativeAmount or Erc20Amount.
 * @see https://github.com/ipaulpro/palus
 */
const SuperFollow = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { superFollowingAccount, setShowSuperFollowModal } =
    useSuperFollowModalStore();
  const { assetAddress, assetSymbol, amount } = getSimplePaymentDetails(
    superFollowingAccount?.rules as AccountFollowRules
  );
  const enabledTokens = tokens.map((token) => token.symbol);
  const isTokenEnabled = enabledTokens.includes(assetSymbol || "");
  const usesNativeLensBalance = assetAddress
    ? isNativePaymentToken(assetAddress)
    : false;

  const balanceQuery = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    skip: !assetAddress || !currentAccount?.address,
    variables: {
      request: {
        address: currentAccount?.address as string,
        includeNative: true,
        tokens: [assetAddress as string]
      }
    }
  });
  const { data: balances, loading: balanceLoading } = balanceQuery;
  const balance =
    balances?.balancesBulk?.find(
      (token) =>
        (token.__typename === "NativeAmount" ||
          token.__typename === "Erc20Amount") &&
        token.asset.contract.address === assetAddress
    ) ??
    (usesNativeLensBalance
      ? balances?.balancesBulk?.find(
          (token) => token.__typename === "NativeAmount"
        )
      : undefined);
  const tokenBalance =
    balance?.__typename === "NativeAmount" ||
    balance?.__typename === "Erc20Amount"
      ? balance.value
      : 0;

  const hasEnoughBalance = Number(tokenBalance) >= Number(amount || 0);
  usePollWhileShortOfFunds(
    balanceQuery,
    Boolean(balances) && !hasEnoughBalance
  );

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
        <span className="sr-only">{t("common.loader.loadingSuperFollow")}</span>
      </div>
    );
  }

  return (
    <div className="p-5">
      <div className="space-y-1.5 pb-2">
        <H5>
          Pay to follow{" "}
          <Slug prefix="@" slug={getAccount(superFollowingAccount).username} />
        </H5>
        <div className="text-text-secondary">
          Support your favorite people on Hey.
        </div>
      </div>
      <div className="flex items-center gap-x-1.5 py-2">
        {isTokenEnabled ? (
          <img
            alt={assetSymbol}
            className="size-7 rounded-avatar"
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
            <Follow
              account={superFollowingAccount as AccountFragment}
              buttonClassName="w-full"
              onFollow={() =>
                setShowSuperFollowModal(false, superFollowingAccount)
              }
              small={false}
              title={t("shared.modal.superFollow")}
            />
          ) : (
            <TopUpButton
              amountToTopUp={
                Math.ceil((amount - Number(tokenBalance)) * 20) / 20
              }
              className="w-full"
              token={
                usesNativeLensBalance
                  ? undefined
                  : { contractAddress: assetAddress, symbol: assetSymbol }
              }
            />
          )
        ) : (
          <LoginButton
            className="w-full"
            surface="super_follow"
            title={t("navbar.login")}
          />
        )}
      </div>
    </div>
  );
};

export default SuperFollow;
