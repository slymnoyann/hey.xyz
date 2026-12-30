import Button from "@/components/Shared/UI/Button";
import type { BridgeAsset } from "@/helpers/bridge/assets";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import type { LifiToken } from "@/helpers/lifi/types";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { TokenOnNetwork } from "./BridgeAssets";
import { shortAddress } from "./RecipientChip";

/** The last look at a token nobody vouches for, before it is used. */
const TokenWarning = ({
  chain,
  onBack,
  onUse,
  token
}: {
  chain: BridgeAsset["chain"];
  onBack: () => void;
  onUse: () => void;
  token: LifiToken;
}) => {
  const { t } = useLocale();
  const isFlagged = token.trust === "flagged";
  const explorer = chain.blockExplorerUrl?.replace(/\/$/, "");

  return (
    <div className="flex min-h-[calc(92dvh-74px)] flex-col items-center px-6 pt-10 pb-6 text-center sm:min-h-[min(70dvh,34rem)] sm:justify-center">
      <TokenOnNetwork
        badgeClassName="ring-surface-float-modal"
        chain={chain}
        size="lg"
        token={token}
      />
      <p className="mt-4 max-w-full truncate font-semibold text-lg text-text-primary">
        {token.symbol}
      </p>
      <p className="max-w-full truncate text-sm text-text-secondary">
        {token.name}
      </p>
      {explorer ? (
        <a
          className={cn(
            "relative mt-1 rounded font-medium text-brand-text text-sm transition-opacity duration-150 ease-standard before:absolute before:-inset-x-3 before:-inset-y-3 before:content-[''] hover:opacity-80",
            FOCUS_RING_CLASS
          )}
          href={`${explorer}/token/${token.address}`}
          rel="noopener noreferrer"
          target="_blank"
        >
          {shortAddress(token.address)}
        </a>
      ) : (
        <p className="mt-1 text-sm text-text-secondary">
          {shortAddress(token.address)}
        </p>
      )}
      <p
        className={cn(
          "mt-6 max-w-sm text-pretty rounded-control px-4 py-3 text-sm ring-1",
          isFlagged
            ? "bg-danger-600/8 text-danger-text ring-danger-600/15 dark:ring-danger-600/20"
            : "bg-warning-500/10 text-warning-text ring-warning-500/30"
        )}
      >
        {formatTranslation(
          t(isFlagged ? "lifi.tokenFlagged" : "lifi.tokenUnverified"),
          { symbol: token.symbol }
        )}
      </p>
      <div className="mt-6 flex w-full max-w-sm gap-2.5">
        <Button className="min-w-0 flex-1" onClick={onBack} size="lg">
          {t("lifi.tokenBack")}
        </Button>
        <Button className="min-w-0 flex-1" onClick={onUse} outline size="lg">
          {t("lifi.tokenUse")}
        </Button>
      </div>
    </div>
  );
};

export default TokenWarning;
