import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, Ref } from "react";
import { memo, useId } from "react";
import cn from "@/helpers/cn";
import { FIELD_FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

const checkboxVariants = cva(
  cn(
    "size-5 cursor-pointer rounded border-border-default text-brand-500 transition duration-200",
    " outline-hidden",
    FIELD_FOCUS_RING_CLASS
  ),
  {
    defaultVariants: { disabled: false },
    variants: {
      disabled: {
        false: "",
        true: "cursor-not-allowed opacity-50"
      }
    }
  }
);

interface CheckboxProps
  extends Omit<ComponentProps<"input">, "prefix" | "disabled">,
    VariantProps<typeof checkboxVariants> {
  className?: string;
  label?: string;
  ref?: Ref<HTMLInputElement>;
}

const Checkbox = ({
  className = "",
  label,
  disabled,
  ref,
  ...props
}: CheckboxProps) => {
  const id = useId();

  return (
    <label
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-3 whitespace-nowrap",
        disabled && "cursor-not-allowed opacity-50"
      )}
      htmlFor={id}
    >
      <input
        className={checkboxVariants({ className, disabled })}
        disabled={Boolean(disabled)}
        id={id}
        ref={ref}
        type="checkbox"
        {...props}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
};

export default memo(Checkbox);
