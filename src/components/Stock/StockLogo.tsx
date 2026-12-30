import { type CSSProperties, type SyntheticEvent, useState } from "react";
import cn from "@/helpers/cn";

/**
 * A company's logo over its first letter.
 *
 * The logos come one by one from another host, up to a second each. A row of
 * empty squares until then looked broken, so the letter holds the place and the
 * logo eases in over it; one already in the browser's cache shows at once.
 */
const StockLogo = ({
  className,
  iconUrl,
  isEager = false,
  isPageLogo = false,
  name,
  pixels,
  style
}: {
  /** Size and corner. */
  className: string;
  iconUrl: string | null;
  /** On the first screen: ask for it right away. */
  isEager?: boolean;
  /** The one on the stock's own page, which a list's logo travels to. */
  isPageLogo?: boolean;
  name: string;
  pixels: number;
  style?: CSSProperties;
}) => {
  const [hasFailed, setHasFailed] = useState(false);

  const show = (event: SyntheticEvent<HTMLImageElement>) => {
    event.currentTarget.dataset.ready = "";
  };

  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden bg-surface-inset font-semibold text-sm text-text-tertiary",
        className
      )}
      data-stock-page-logo={isPageLogo || undefined}
      style={style}
    >
      {name.slice(0, 1).toUpperCase()}
      {iconUrl && !hasFailed ? (
        <img
          alt=""
          className="absolute inset-0 size-full bg-surface-raised object-cover opacity-0 transition-opacity duration-200 ease-standard data-ready:opacity-100"
          decoding="async"
          height={pixels}
          loading={isEager ? "eager" : "lazy"}
          onError={() => setHasFailed(true)}
          onLoad={show}
          ref={(image) => {
            if (image?.complete && image.naturalWidth > 0) {
              image.dataset.ready = "";
            }
          }}
          src={iconUrl}
          width={pixels}
        />
      ) : null}
    </span>
  );
};

export default StockLogo;
