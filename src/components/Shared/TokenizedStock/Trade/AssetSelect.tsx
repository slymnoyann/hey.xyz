import Select from "@/components/Shared/UI/Select";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

/**
 * The asset pill of `TradeSheetParts` where there is a choice: the caret is the
 * only addition, so the two rows of a sheet still read as one pair rather than as
 * a pill and a form control. In a file of its own, because the list behind it is
 * heavy and the plain pill is not.
 */
const ASSET_SELECT_CLASS = cn(
  // Not `inline-flex`: on a line of text it hung 3px of empty line below itself.
  "relative flex h-8 shrink-0 items-center gap-1 rounded-full bg-surface-raised pr-2 pl-1 font-semibold text-sm text-text-primary shadow-card ring-1 ring-border-subtle ring-inset dark:bg-fill-control dark:shadow-none",
  // 32px to look at, 44px to touch.
  "before:absolute before:-inset-x-1 before:-inset-y-1.5 before:content-['']",
  "transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100 dark:hover:bg-surface-hover",
  FOCUS_RING_CLASS
);

const AssetSelect = ({
  ariaLabel,
  onChange,
  options,
  optionsClassName
}: {
  ariaLabel: string;
  onChange: (value: string) => void;
  options: {
    icon: string;
    label: string;
    selected: boolean;
    subtitle?: string;
    value: string;
  }[];
  optionsClassName?: string;
}) => (
  /**
   * The wrapper is a block box on purpose. `Select` sets `self-start` on its own
   * root, which is right when it sits under a form label but wrong here: the
   * amount row centres its items, and the pill came out about five pixels high
   * of the number it prices. A block-level parent makes that `align-self` inert,
   * so the pill follows the row's centring like the plain one does.
   */
  <div className="shrink-0">
    <Select
      anchorTo="bottom end"
      ariaLabel={ariaLabel}
      buttonClassName={ASSET_SELECT_CLASS}
      chevronClassName="size-3.5 shrink-0 text-text-tertiary"
      iconClassName="size-6 scale-100 rounded-full object-contain"
      // `Select` plates its icons in a bordered circle, which would draw a ring
      // inside the pill; the `dark:` pair is there because it sets both themes.
      iconWrapperClassName="size-6 shrink-0 rounded-control border-0 bg-transparent p-0 dark:border-0 dark:bg-transparent"
      onChange={onChange}
      options={options}
      optionsClassName={optionsClassName}
    />
  </div>
);

export default AssetSelect;
