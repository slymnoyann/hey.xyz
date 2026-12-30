import type { CSSProperties } from "react";
import {
  LENS_WRAPPED_CLOUD_ANIMATED,
  LENS_WRAPPED_CLOUD_STILL
} from "@/data/lensWrapped";
import cn from "@/helpers/cn";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import type {
  LensWrappedCardData,
  LensWrappedSection
} from "@/helpers/lensWrapped/lensWrappedCardData";

/**
 * Lens forest with a lime bloom top right and a faint Hey rose bloom bottom
 * left. The PNG export (renderLensWrappedCard) paints the same three layers.
 */
export const LENS_WRAPPED_CARD_BACKGROUND: CSSProperties = {
  backgroundImage: [
    "radial-gradient(120% 70% at 100% 0%, color-mix(in srgb, var(--color-lens-lime) 22%, transparent), transparent 60%)",
    "radial-gradient(90% 60% at 0% 100%, color-mix(in srgb, var(--color-brand-500) 18%, transparent), transparent 65%)",
    "linear-gradient(160deg, var(--color-lens-forest), var(--color-lens-night) 55%)"
  ].join(", ")
};

/** Hey's flower and the Lens cloud side by side: who made the card, for whom. */
export const LensWrappedLockup = ({ className }: { className?: string }) => (
  <div className={cn("flex shrink-0 items-center gap-1.5", className)}>
    <img
      alt="Hey"
      className="size-6"
      height={24}
      src="/logo-nav.png"
      width={24}
    />
    <span aria-hidden className="font-bold text-white/40 text-xs">
      ×
    </span>
    <picture>
      <source
        media="(prefers-reduced-motion: reduce)"
        srcSet={LENS_WRAPPED_CLOUD_STILL}
      />
      <img
        alt="Lens"
        className="h-6 w-9 object-contain"
        height={24}
        src={LENS_WRAPPED_CLOUD_ANIMATED}
        width={36}
      />
    </picture>
  </div>
);

const Section = ({ section }: { section: LensWrappedSection }) => {
  const isPrimary = section.emphasis === "primary";

  return (
    <section aria-label={section.title} className="space-y-2.5">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 font-semibold text-xs",
            isPrimary
              ? "bg-lens-lime text-lens-night"
              : "text-lens-lime ring-1 ring-lens-lime/60"
          )}
        >
          {section.title}
        </span>
        <span aria-hidden className="h-px flex-1 bg-white/20" />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
        {section.tiles.map((tile) => (
          <div className="min-w-0" key={tile.label}>
            <dt className="truncate font-semibold text-white/55 text-xs">
              {tile.label}
            </dt>
            <dd className="mt-0.5 min-w-0">
              <span
                className={cn(
                  "inline-block max-w-full truncate align-top font-bold text-base leading-snug sm:text-lg sm:leading-tight",
                  NUMERIC_CLASS,
                  tile.highlight
                    ? "rounded-icon bg-lens-lime px-1.5 text-lens-night"
                    : "text-white"
                )}
                title={tile.value}
              >
                {tile.value}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

interface LensWrappedCardProps {
  card: LensWrappedCardData;
}

const LensWrappedCard = ({ card }: LensWrappedCardProps) => (
  <article
    aria-label={`${card.name} · Lens Wrapped ${card.year}`}
    className="relative overflow-hidden rounded-panel border border-white/10 bg-lens-night p-5 text-white sm:p-6"
    // Always English (it is shared to every feed); keeps `uppercase` from
    // applying the reader's locale casing, e.g. Turkish dotted İ.
    lang="en"
    style={LENS_WRAPPED_CARD_BACKGROUND}
  >
    <header className="flex items-start gap-3">
      {card.avatarUrl ? (
        <img
          alt=""
          className="size-12 shrink-0 rounded-avatar bg-white/10 object-cover ring-2 ring-lens-lime/70"
          height={48}
          src={card.avatarUrl}
          width={48}
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-bold text-base text-white">
            {card.name}
          </span>
          {card.badgeUrl ? (
            <img
              alt="Hey Premium"
              className="size-4 shrink-0"
              height={16}
              src={card.badgeUrl}
              width={16}
            />
          ) : null}
        </p>
        {card.handle ? (
          <p className="truncate text-sm text-white/60">@{card.handle}</p>
        ) : null}
        {/* Narrow cards: under the name, so the name keeps its width. */}
        <p className="mt-0.5 font-semibold text-lens-lime text-xs sm:hidden">
          Lens Wrapped {card.year}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <LensWrappedLockup />
        <p className="hidden font-semibold text-lens-lime text-xs sm:block">
          Lens Wrapped {card.year}
        </p>
      </div>
    </header>

    <div className="mt-4 space-y-4">
      {card.sections.map((section) => (
        <Section key={section.title} section={section} />
      ))}
    </div>

    <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-white/20 border-t pt-3 text-xs">
      <span className="text-white/60">
        Get yours at{" "}
        <span className="font-semibold text-brand-300">{card.shareLabel}</span>
      </span>
      <span className="font-semibold text-white/60">
        Made with Hey · Built on Lens
      </span>
    </footer>
  </article>
);

export default LensWrappedCard;
