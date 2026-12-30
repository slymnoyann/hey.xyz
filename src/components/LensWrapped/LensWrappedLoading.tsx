import { LENS_WRAPPED_CARD_BACKGROUND } from "@/components/LensWrapped/LensWrappedCard";
import {
  LENS_WRAPPED_CLOUD_ANIMATED,
  LENS_WRAPPED_CLOUD_STILL
} from "@/data/lensWrapped";
import { NUMERIC_CLASS } from "@/helpers/designSystem";

interface LensWrappedLoadingProps {
  /** 0–1, an estimate until the last page is in. */
  progress: number;
  status: string;
  title: string;
}

/**
 * Stands in for the card until every number is final: no half-counted card is
 * ever painted. Same surface as the card so the swap does not jump.
 */
const LensWrappedLoading = ({
  progress,
  status,
  title
}: LensWrappedLoadingProps) => (
  <div
    aria-busy="true"
    className="flex min-h-96 flex-col items-center justify-center gap-4 overflow-hidden rounded-panel border border-white/10 bg-lens-night p-6 text-center text-white"
    style={LENS_WRAPPED_CARD_BACKGROUND}
  >
    <picture>
      <source
        media="(prefers-reduced-motion: reduce)"
        srcSet={LENS_WRAPPED_CLOUD_STILL}
      />
      <img
        alt=""
        className="h-16 w-24 object-contain"
        height={64}
        src={LENS_WRAPPED_CLOUD_ANIMATED}
        width={96}
      />
    </picture>
    <p className="font-bold text-lg text-white">{title}</p>
    <div
      aria-label={title}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(progress * 100)}
      className="h-1.5 w-full max-w-64 overflow-hidden rounded-full bg-white/20"
      role="progressbar"
    >
      <div
        className="h-full rounded-full bg-lens-lime transition-[width] duration-300 ease-standard"
        style={{ width: `${Math.max(4, progress * 100)}%` }}
      />
    </div>
    <p aria-live="polite" className={`text-sm text-white/60 ${NUMERIC_CLASS}`}>
      {status}
    </p>
  </div>
);

export default LensWrappedLoading;
