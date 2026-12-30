import { memo, useMemo, useState } from "react";
import cn from "@/helpers/cn";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { isAllowedEmbedFrameUrl } from "@/helpers/isAllowedEmbedFrameUrl";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface EmbedPreviewCardProps {
  className?: string;
  url: string;
}

const EmbedPreviewCard = ({ className, url }: EmbedPreviewCardProps) => {
  const { t } = useLocale();
  const [hasFrameError, setHasFrameError] = useState(false);
  const raw = String(url).trim();

  const href = useMemo(() => {
    if (!raw) {
      return null;
    }

    return sanitizeHttpUrl(raw.includes("://") ? raw : `https://${raw}`);
  }, [raw]);

  const canFrame = Boolean(href && isAllowedEmbedFrameUrl(href));

  if (!href) {
    return null;
  }

  const resolvedUrl = injectReferrerToUrl(href);
  const parts = getExternalLinkDisplayParts(href);

  const handleFrameError = () => {
    setHasFrameError(true);
  };

  return (
    <div
      className={cn(
        "mt-3 overflow-hidden rounded-card border border-border-default bg-surface-canvas",
        className
      )}
    >
      <a
        aria-label={`${t("post.embedPreview.label")}: ${parts?.hostname ?? href}`}
        className="flex items-center gap-2 border-border-default border-b px-3 py-2 transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover"
        href={resolvedUrl}
        onClick={stopEventPropagation}
        rel="ugc nofollow noopener noreferrer"
        target="_blank"
      >
        <span className="font-medium text-text-secondary text-xs">
          {t("post.embedPreview.label")}
        </span>
        <span className="min-w-0 truncate font-semibold text-sm text-text-primary">
          {parts?.hostname ?? href}
        </span>
      </a>
      {hasFrameError || !canFrame ? null : (
        <div className="relative aspect-video min-h-[12.5rem] w-full bg-surface-inset">
          <iframe
            className="absolute inset-0 size-full border-0"
            loading="lazy"
            onError={handleFrameError}
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-popups allow-forms"
            src={href}
            title={t("post.embedPreview.frameTitle")}
          />
        </div>
      )}
    </div>
  );
};

export default memo(EmbedPreviewCard);
