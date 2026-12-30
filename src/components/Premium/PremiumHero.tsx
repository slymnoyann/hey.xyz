import { memo } from "react";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import { PremiumTier } from "@/data/premium";
import cn from "@/helpers/cn";
import { WATERMARK_ON_BRAND_CLASS } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";

interface SealSpec {
  delayClass: string;
  labelKey: "basic" | "pro" | "enterprise";
  sizeClass: string;
  tier:
    | typeof PremiumTier.BASIC
    | typeof PremiumTier.PRO
    | typeof PremiumTier.ENTERPRISE;
  glowClass: string;
}

const SEALS: SealSpec[] = [
  {
    delayClass: "[animation-delay:120ms]",
    glowClass: "bg-brand-300/50",
    labelKey: "basic",
    sizeClass: "size-8 md:size-9",
    tier: PremiumTier.BASIC
  },
  {
    delayClass: "[animation-delay:200ms]",
    glowClass: "bg-brand-500/60",
    labelKey: "pro",
    sizeClass: "size-9 md:size-10",
    tier: PremiumTier.PRO
  },
  {
    delayClass: "[animation-delay:280ms]",
    glowClass: "bg-warning-200/60",
    labelKey: "enterprise",
    sizeClass: "size-11 md:size-12",
    tier: PremiumTier.ENTERPRISE
  }
];

/**
 * Premium-specific brand hero: the shared Hey brand surface (gradient, dot
 * texture, ghost watermark) with the three tier seals on display. The badge
 * is the product, so it leads.
 */
const PremiumHero = () => {
  const { t } = useLocale();

  return (
    <div className="relative w-full overflow-hidden rounded-none bg-black">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(130%_160%_at_0%_0%,var(--color-brand-600)_0%,var(--color-brand-700)_45%,var(--color-brand-950)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-15 [background-image:radial-gradient(circle,rgba(255,255,255,0.7)_1px,transparent_1px)] [background-size:22px_22px]"
      />
      <span
        aria-hidden
        className={cn(WATERMARK_ON_BRAND_CLASS, "hidden sm:block")}
      >
        Hey
      </span>
      <div
        aria-hidden
        className="absolute inset-0 ring-1 ring-white/10 ring-inset"
      />

      <div className="relative flex flex-col items-center px-4 py-5 text-center sm:px-5 md:py-6">
        <div className="mb-2 flex items-end gap-x-2.5">
          {SEALS.map(({ delayClass, glowClass, sizeClass, tier }) => (
            <span
              className={cn("page-enter relative inline-flex", delayClass)}
              key={tier}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-0 scale-125 rounded-full blur-xl",
                  glowClass
                )}
              />
              <PremiumSealIcon
                className={cn("relative drop-shadow-lg", sizeClass)}
                tier={tier}
              />
            </span>
          ))}
        </div>
        <h2 className="page-enter text-balance font-semibold text-lg text-white tracking-tight [animation-delay:360ms] md:text-2xl">
          {t("premium.hero.title")}
        </h2>
        <p className="page-enter mt-1.5 max-w-md text-pretty text-white/85 text-xs leading-snug [animation-delay:440ms] md:text-sm">
          {t("premium.hero.subtitle")}
        </p>
      </div>
    </div>
  );
};

export default memo(PremiumHero);
