import { ArrowUpOnSquareIcon, ClockIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { createMenuLoader, useLazyMenu } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { BridgeShareMenuProps } from "./BridgeShareMenu";

const shareLoader = createMenuLoader<BridgeShareMenuProps>(
  () => import("./BridgeShareMenu")
);

const HEADER_BUTTON_CLASS = cn(
  "relative inline-flex size-11 items-center justify-center rounded-full text-text-secondary transition-[background-color,color,transform] duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary active:scale-90 motion-reduce:active:scale-100",
  FOCUS_RING_CLASS
);

/** Past transfers and the way to pass the form on, in the page's header. */
const BridgePageActions = ({
  link,
  onOpenHistory,
  requestLink,
  text,
  underWay
}: Pick<BridgeShareMenuProps, "link" | "requestLink" | "text"> & {
  onOpenHistory: () => void;
  /** Transfers on their way right now. */
  underWay: number;
}) => {
  const { t } = useLocale();
  const { buttonProps, Menu, open, preload } = useLazyMenu(shareLoader);

  return (
    <div className="flex items-center">
      <button
        aria-label={t("lifi.history")}
        className={HEADER_BUTTON_CLASS}
        onClick={onOpenHistory}
        title={t("lifi.history")}
        type="button"
      >
        <ClockIcon aria-hidden className="size-icon-xl" />
        {underWay > 0 ? (
          <span
            aria-hidden
            className="bridge-live absolute top-2 right-2 size-2.5 rounded-full bg-brand-500 ring-2 ring-surface-canvas"
          />
        ) : null}
      </button>
      {Menu ? (
        <Menu
          autoOpen
          buttonClassName={HEADER_BUTTON_CLASS}
          link={link}
          requestLink={requestLink}
          text={text}
        />
      ) : (
        <button
          {...buttonProps}
          aria-label={t("stock.whatIf.share")}
          className={HEADER_BUTTON_CLASS}
          onClick={open}
          onPointerDown={preload}
          title={t("stock.whatIf.share")}
          type="button"
        >
          <ArrowUpOnSquareIcon aria-hidden className="size-icon-xl" />
        </button>
      )}
    </div>
  );
};

export default BridgePageActions;
