interface LikeIconProps {
  className?: string;
  solid?: boolean;
  /** The 192px logo, for icons larger than about 36px. */
  large?: boolean;
}

/** The Hey logo traced from logo-app-512.png, notches included. */
const BLOSSOM_PATH =
  "M166 94C166 45 207 15 256 15S346 45 346 94C362 80 382 73 404 73C455 73 497 115 497 166C497 205 466 230 436 255C466 280 497 305 497 346C497 397 455 438 404 438C382 438 362 431 346 418C346 467 305 497 256 497S166 467 166 418C150 431 130 438 108 438C57 438 15 397 15 346C15 305 46 280 76 255C46 230 15 205 15 166C15 115 57 73 108 73C130 73 150 80 166 94Z";

/**
 * Outline before the like; filled vector blossom after it so both states inherit
 * `currentColor` (`--color-action-like` / `--color-brand-on-media`) and share
 * the exact optical footprint without CSS `scale-90` thinning the stroke.
 */
export const LikeIcon = ({ className, solid = false }: LikeIconProps) =>
  solid ? (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="-42 -42 596 596"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={BLOSSOM_PATH} />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth={38}
      viewBox="-42 -42 596 596"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d={BLOSSOM_PATH} />
    </svg>
  );
