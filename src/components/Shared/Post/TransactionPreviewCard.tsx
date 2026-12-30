import { memo } from "react";
import cn from "@/helpers/cn";
import getTransactionExplorerUrl from "@/helpers/getTransactionExplorerUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { TransactionType } from "@/indexer/generated";

interface TransactionPreviewCardProps {
  chainId: number;
  className?: string;
  txHash: string;
  type?: TransactionType | string | null;
}

const shortenHash = (hash: string): string => {
  if (hash.length < 14) {
    return hash;
  }
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
};

const resolveTypeLabel = (
  type: TransactionType | string | null | undefined
): "erc20" | "erc721" | "other" => {
  if (
    type === TransactionType.Erc_20 ||
    type === "ERC_20" ||
    type === "ERC20"
  ) {
    return "erc20";
  }
  if (
    type === TransactionType.Erc_721 ||
    type === "ERC_721" ||
    type === "ERC721"
  ) {
    return "erc721";
  }
  return "other";
};

const TransactionPreviewCard = ({
  chainId,
  className,
  txHash,
  type
}: TransactionPreviewCardProps) => {
  const { t } = useLocale();
  const hash = String(txHash).trim();
  if (!hash) {
    return null;
  }

  const explorerUrl = getTransactionExplorerUrl(hash, chainId);
  const typeKind = resolveTypeLabel(type);
  const label =
    typeKind === "erc20"
      ? t("post.transactionPreview.typeErc20")
      : typeKind === "erc721"
        ? t("post.transactionPreview.typeErc721")
        : t("post.transactionPreview.typeOther");
  const content = (
    <>
      <div
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-control bg-success-500/15 font-semibold text-success-text text-xs"
      >
        TX
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-medium text-text-secondary text-xs">
          {t("post.transactionPreview.label")} · {label} · chain {chainId}
        </div>
        <div className="truncate font-semibold text-sm text-text-primary">
          {shortenHash(hash)}
        </div>
      </div>
    </>
  );

  const shellClass = cn(
    "mt-3 flex items-start gap-3 rounded-card border border-border-default bg-surface-canvas px-3 py-2.5",
    explorerUrl &&
      "transition-colors hover:border-brand-500/40 hover:bg-surface-hover focus-visible:bg-surface-hover dark:hover:border-brand-400/35",
    className
  );

  if (!explorerUrl) {
    return (
      <div className={shellClass} title={hash}>
        {content}
      </div>
    );
  }

  return (
    <a
      aria-label={`${t("post.transactionPreview.label")}: ${hash}`}
      className={shellClass}
      href={explorerUrl}
      onClick={stopEventPropagation}
      rel="noopener noreferrer"
      target="_blank"
      title={hash}
    >
      {content}
    </a>
  );
};

export default memo(TransactionPreviewCard);
