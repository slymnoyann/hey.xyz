import { memo } from "react";
import cn from "@/helpers/cn";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import LinkPreviewCard from "./LinkPreviewCard";

interface MintPreviewCardProps {
  className?: string;
  url: string;
}

const MintPreviewCard = ({ className, url }: MintPreviewCardProps) => {
  const { t } = useLocale();
  const raw = String(url).trim();
  if (!raw) {
    return null;
  }

  const href = sanitizeHttpUrl(raw.includes("://") ? raw : `https://${raw}`);
  if (!href) {
    return null;
  }
  const resolvedUrl = injectReferrerToUrl(href);
  const parts = getExternalLinkDisplayParts(href);
  if (!parts) {
    return <LinkPreviewCard className={className} url={url} />;
  }

  const pathShown = parts.pathQueryHash;

  return (
    <a
      aria-label={`${t("post.mintPreview.label")}: ${parts.hostname}${pathShown || ""}`}
      className={cn(
        "mt-3 flex items-start gap-3 rounded-card border border-border-default bg-surface-canvas px-3 py-2.5 transition-colors hover:border-brand-500/40 hover:bg-surface-hover focus-visible:bg-surface-hover dark:hover:border-brand-400/35",
        className
      )}
      href={resolvedUrl}
      onClick={stopEventPropagation}
      rel="ugc nofollow noopener noreferrer"
      target="_blank"
      title={resolvedUrl}
    >
      <div
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-control bg-warning-500/15 font-semibold text-sm text-warning-text"
      >
        NFT
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-medium text-text-secondary text-xs">
          {t("post.mintPreview.label")}
        </div>
        <div className="truncate font-semibold text-sm text-text-primary">
          {parts.hostname}
          {pathShown}
        </div>
      </div>
    </a>
  );
};

export default memo(MintPreviewCard);
