import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { H2, H4 } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import { WATERMARK_ON_BRAND_CLASS } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { getPagesShared } from "@/i18n/locales/pages/shared";

interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  updatedAt?: string;
  updatedLabel?: string;
  backgroundImageUrl?: string;
  backgroundPosition?: string;
  backgroundSize?: string;
  className?: string;
  hideOverlay?: boolean;
  hideTitle?: boolean;
  /**
   * `document`: a calm, left-aligned title block for long-form pages (terms,
   * guides, support). `banner` (default): the brand cover used by the
   * leaderboards.
   */
  variant?: "banner" | "document";
}

/**
 * Long-form pages open on their words, not a slab of colour: a small Hey
 * mark, the title, an optional line under it and when the page last changed.
 * A faint brand glow keeps it on-brand without competing with the text.
 */
const DocumentHeader = ({
  subtitle,
  title,
  updatedAt,
  updatedLabel
}: {
  subtitle?: string;
  title?: string;
  updatedAt?: string;
  updatedLabel: string;
}) => (
  <header className="relative overflow-hidden border-border-default border-b px-6 pt-9 pb-7 md:px-8">
    <div className="relative mx-auto max-w-[42rem]">
      <p className="flex items-center gap-2 font-semibold text-brand-text text-xs">
        <img
          alt=""
          className="size-4"
          decoding="async"
          height={16}
          src="/logo-nav.png"
          width={16}
        />
        Hey
      </p>
      {title ? (
        <H2 as="h1" className="mt-3 text-balance text-text-primary">
          {title}
        </H2>
      ) : null}
      {subtitle ? (
        <p className="mt-2 text-pretty text-base text-text-secondary leading-relaxed">
          {subtitle}
        </p>
      ) : null}
      {updatedAt ? (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-surface-inset px-3 py-1 text-text-secondary text-xs">
          <CalendarDaysIcon aria-hidden className="size-icon-xs" />
          {updatedLabel} {updatedAt}
        </p>
      ) : null}
    </div>
  </header>
);

/**
 * Brand surface treatment shared with Home Hero and the 404/500 pages:
 * radial brand gradient, dot texture, ghost watermark, inset ring.
 * Passing backgroundImageUrl opts into a custom image header instead.
 */
const BrandBackdrop = () => (
  <>
    <div
      aria-hidden
      className="absolute inset-0 bg-[radial-gradient(130%_160%_at_0%_0%,var(--color-brand-600)_0%,var(--color-brand-700)_45%,var(--color-brand-950)_100%)]"
    />
    <div
      aria-hidden
      className="absolute inset-0 opacity-15 [background-image:radial-gradient(circle,rgba(255,255,255,0.7)_1px,transparent_1px)] [background-size:22px_22px]"
    />
    <span aria-hidden className={WATERMARK_ON_BRAND_CLASS}>
      Hey
    </span>
    <div
      aria-hidden
      className="absolute inset-0 ring-1 ring-white/10 ring-inset md:rounded-control"
    />
  </>
);

const PageHeader = ({
  backgroundImageUrl,
  backgroundPosition = "center",
  backgroundSize = "cover",
  className,
  hideOverlay = false,
  hideTitle = false,
  subtitle,
  title,
  updatedAt,
  updatedLabel,
  variant = "banner"
}: PageHeaderProps) => {
  const { locale } = useLocale();
  const resolvedUpdatedLabel =
    updatedLabel ?? getPagesShared(locale).updatedLabel;
  const hasCustomImage = Boolean(backgroundImageUrl);

  if (variant === "document" && !hasCustomImage) {
    return (
      <DocumentHeader
        subtitle={subtitle}
        title={title}
        updatedAt={updatedAt}
        updatedLabel={resolvedUpdatedLabel}
      />
    );
  }

  return (
    <div
      className={cn(
        "relative flex h-48 w-full items-center justify-center overflow-hidden rounded-none md:rounded-control",
        !hasCustomImage && "bg-black",
        className
      )}
      style={
        hasCustomImage
          ? {
              backgroundImage: `url(${backgroundImageUrl})`,
              backgroundPosition,
              backgroundSize
            }
          : undefined
      }
    >
      {hasCustomImage ? (
        !hideOverlay && (
          <div aria-hidden className="absolute inset-0 bg-black/50" />
        )
      ) : (
        <BrandBackdrop />
      )}
      {!hideTitle && (title || subtitle || updatedAt) ? (
        <div className="relative z-raised px-6 text-center">
          {title ? (
            <H2 as="h1" className="text-white">
              {title}
            </H2>
          ) : null}
          {subtitle ? <H4 className="mt-2 text-white/90">{subtitle}</H4> : null}
          {updatedAt ? (
            <div className="mt-4 flex justify-center">
              <div className="rounded-full bg-white/10 px-3 py-1 text-white/90 text-xs ring-1 ring-white/15 backdrop-blur-sm">
                {resolvedUpdatedLabel} {updatedAt}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default memo(PageHeader);
