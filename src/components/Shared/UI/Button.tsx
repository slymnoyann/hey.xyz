import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { memo } from "react";
import Spinner, { useSpinnerVisibility } from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";

/** For a link that should look like a button (never a button inside a link). */
export const buttonVariants = cva(
  cn(
    "rounded-full font-semibold inline-flex items-center justify-center relative overflow-hidden",
    "transition-[background-color,border-color,color,transform,opacity,box-shadow] duration-150 ease-standard",
    "active:scale-[0.97] motion-reduce:active:scale-100",
    // pointer-events-none (not cursor-not-allowed) so hover styles cannot paint
    // over a disabled button.
    "disabled:pointer-events-none disabled:opacity-50"
  ),
  {
    compoundVariants: [
      {
        class: cn(
          "text-white hover:text-white active:text-white",
          // brand-600 (#e0234c) meets WCAG AA 4.5:1 with white; brand-500 does not
          "bg-brand-600 hover:bg-brand-700 active:bg-brand-700",
          "shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]",
          "border border-brand-600 hover:border-brand-700 active:border-brand-700",
          "focus-visible:bg-brand-700 focus-visible:border-brand-700"
        ),
        outline: false,
        variant: "primary"
      },
      {
        class: cn(
          "text-white dark:text-surface-canvas",
          "bg-text-primary hover:bg-text-primary/85 active:bg-text-primary/80",
          "border border-text-primary hover:border-text-primary/85 active:border-text-primary/80",
          "focus-visible:bg-text-primary/85 focus-visible:border-text-primary/85"
        ),
        outline: false,
        variant: "secondary"
      },
      {
        class: cn(
          "text-text-primary active:text-text-secondary",
          "bg-transparent",
          "border border-border-default hover:border-border-strong hover:bg-surface-hover focus-visible:bg-surface-hover",
          "dark:text-text-primary dark:active:text-text-secondary",
          "dark:border-border-strong dark:hover:border-text-tertiary dark:hover:bg-surface-hover",
          "focus-visible:border-border-strong"
        ),
        outline: true,
        variant: "primary"
      },
      {
        class: cn(
          "text-text-primary active:text-text-secondary",
          "bg-transparent",
          "border border-border-default hover:border-border-strong hover:bg-surface-hover focus-visible:bg-surface-hover",
          "dark:text-text-primary dark:active:text-text-secondary",
          "dark:border-border-strong dark:hover:border-text-tertiary dark:hover:bg-surface-hover",
          "focus-visible:border-border-strong"
        ),
        outline: true,
        variant: "secondary"
      }
    ],
    defaultVariants: {
      glow: false,
      outline: false,
      size: "md",
      variant: "primary"
    },
    variants: {
      /** Kept for API compatibility; primary actions stay crisp without colored glow shadows. */
      glow: { false: "", true: "" },
      outline: { false: "", true: "" },
      size: {
        lg: "min-h-11 px-4 py-2 text-sm sm:min-h-12 sm:px-5",
        md: "min-h-11 px-2.5 py-1.5 text-sm sm:px-4",
        sm: "min-h-9 px-2.5 py-1 text-sm sm:min-h-11 sm:px-3"
      },
      variant: { primary: "", secondary: "" }
    }
  }
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  children?: ReactNode;
  icon?: ReactNode;
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const Button = ({
  children,
  className,
  disabled,
  glow,
  icon,
  onClick,
  outline,
  ref,
  size,
  variant,
  loading = false,
  type = "button",
  ...rest
}: ButtonProps) => {
  const showSpinner = useSpinnerVisibility(loading);
  const isBusy = loading || showSpinner;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isBusy) {
      event.preventDefault();
      return;
    }

    onClick?.(event);
  };

  return (
    <button
      aria-busy={isBusy || undefined}
      className={cn(
        buttonVariants({ glow, outline, size, variant }),
        className
      )}
      disabled={disabled}
      onClick={handleClick}
      ref={ref}
      type={type}
      {...rest}
    >
      <span
        className={cn(
          "inline-flex items-center gap-x-1.5",
          // Not `invisible`: that also takes the button's name from screen readers.
          showSpinner && "opacity-0"
        )}
      >
        {icon}
        {children}
      </span>
      {showSpinner ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner
            className={
              outline
                ? "text-brand-text"
                : variant === "secondary"
                  ? "text-white dark:text-surface-canvas"
                  : "text-white"
            }
            size="xs"
          />
        </span>
      ) : null}
    </button>
  );
};

export default memo(Button);
