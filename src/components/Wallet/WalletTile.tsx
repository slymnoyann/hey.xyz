import type { ComponentType, ReactNode, SVGProps } from "react";
import { Link } from "react-router";
import { ACTION_TILE } from "@/components/Shared/MoneySheet/actionTile";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";

interface WalletTileProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  isBusy?: boolean;
  /** The one that is wanted most. */
  isMain?: boolean;
  label: string;
  /** What it does, in two or three words. */
  note: string;
  /** Before the tap: a chance to fetch what it opens. */
  onIntent?: () => void;
  onSelect?: () => void;
  /** Where it leads, if it is a page of its own. */
  to?: string;
}

const MAIN_CLASS =
  "border-brand-600 bg-brand-600 text-white transition-[background-color,border-color,transform] duration-150 ease-standard hover:border-brand-700 hover:bg-brand-700 hover:text-white focus-visible:border-brand-700 focus-visible:bg-brand-700 active:text-white dark:border-brand-600 dark:text-white dark:active:text-white dark:hover:border-brand-700 dark:hover:bg-brand-700";

/** One thing to do with the money, as a button one cannot miss. */
const WalletTile = ({
  icon: Icon,
  isBusy = false,
  isMain = false,
  label,
  note,
  onIntent,
  onSelect,
  to
}: WalletTileProps) => {
  const className = cn(
    ACTION_TILE.root,
    isMain ? MAIN_CLASS : "bg-surface-raised"
  );
  const select = () => {
    hapticSelection();
    onSelect?.();
  };
  const content: ReactNode = (
    <>
      <span
        aria-hidden
        className={cn(
          ACTION_TILE.sign,
          isMain ? "bg-white/20" : "bg-brand-500/10 text-brand-text"
        )}
      >
        {isBusy ? <Spinner size="xs" /> : <Icon className="size-icon-lg" />}
      </span>
      <span className={ACTION_TILE.label}>{label}</span>
      <span className={cn(ACTION_TILE.note, !isMain && "text-text-secondary")}>
        {note}
      </span>
    </>
  );

  return to ? (
    <Link className={className} onClick={select} to={to}>
      {content}
    </Link>
  ) : (
    <button
      aria-busy={isBusy || undefined}
      className={className}
      onClick={select}
      onFocus={onIntent}
      onPointerEnter={onIntent}
      type="button"
    >
      {content}
    </button>
  );
};

export default WalletTile;
