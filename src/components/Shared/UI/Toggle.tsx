import { Switch } from "@headlessui/react";
import { cva } from "class-variance-authority";
import { memo } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";

interface ToggleProps {
  ariaLabel?: string;
  disabled?: boolean;
  on: boolean;
  setOn: (on: boolean) => void;
}

const switchVariants = cva(
  cn(
    "group relative inline-flex h-[22px] w-[42.5px] min-w-[42.5px] cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-standard-out",
    // The 44px box around it only reserved the room: taps there did nothing.
    "after:absolute after:-inset-x-1 after:-inset-y-3 after:content-['']",
    FOCUS_RING_CLASS
  ),
  {
    defaultVariants: { checked: false, disabled: false },
    variants: {
      checked: {
        false: "bg-fill-control",
        true: "bg-brand-500"
      },
      disabled: { false: "", true: "cursor-not-allowed opacity-50" }
    }
  }
);

const thumbVariants = cva(
  "pointer-events-none inline-block size-[18px] transform rounded-full bg-white shadow-card ring-0 transition-transform duration-200 ease-standard-out group-active:scale-90 motion-reduce:group-active:scale-100",
  {
    defaultVariants: { checked: false },
    variants: { checked: { false: "translate-x-0", true: "translate-x-5" } }
  }
);

const Toggle = ({ ariaLabel, disabled = false, on, setOn }: ToggleProps) => {
  const { t } = useLocale();

  const handleChange = (next: boolean) => {
    hapticSelection();
    setOn(next);
  };

  return (
    <div className="inline-flex min-h-11 min-w-11 items-center justify-center">
      <Switch
        aria-label={ariaLabel ?? t("common.accessibility.toggle")}
        checked={on}
        className={switchVariants({ checked: on, disabled })}
        disabled={disabled}
        onChange={handleChange}
      >
        <span className={thumbVariants({ checked: on })} />
      </Switch>
    </div>
  );
};

export default memo(Toggle);
