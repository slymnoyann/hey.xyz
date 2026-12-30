import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, Ref } from "react";
import { memo, useId } from "react";
import cn from "@/helpers/cn";
import { FIELD_EMPHASIS_BORDER_CLASS } from "@/helpers/designSystem";
import {
  DISABLED_CONTROL_CLASS,
  FIELD_FOCUS_RING_CLASS,
  FORM_CONTROL_FONT_CLASS
} from "@/helpers/interactionStyles";
import { resolveInputAutocomplete } from "@/helpers/resolveInputAutocomplete";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";
import { FieldError, useFieldErrorMessage } from "./FieldError";

const textAreaVariants = cva(
  [
    "w-full rounded-control border px-4 py-2 shadow-none caret-brand-500",
    SURFACE_CANVAS_CLASS,
    "outline-hidden transition-[border-color,box-shadow] duration-150 ease-standard",
    "focus:shadow-none focus-visible:shadow-none",
    FIELD_EMPHASIS_BORDER_CLASS,
    FIELD_FOCUS_RING_CLASS,
    DISABLED_CONTROL_CLASS,
    "disabled:bg-text-secondary/20"
  ],
  {
    defaultVariants: { error: false },
    variants: {
      error: {
        false: "border-border-default dark:border-border-default",
        true: "border-danger-500"
      }
    }
  }
);

interface TextAreaProps
  extends ComponentProps<"textarea">,
    VariantProps<typeof textAreaVariants> {
  errorMessage?: string;
  label?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

const TextArea = ({
  className,
  error,
  errorMessage,
  label,
  ref,
  autoComplete,
  spellCheck,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextAreaProps) => {
  const id = useId();
  const resolvedAutoComplete = resolveInputAutocomplete("text", autoComplete);
  const errorId = `${id}-error`;
  const resolvedError = useFieldErrorMessage(props.name, errorMessage);
  const isInvalid = Boolean(error || resolvedError);
  const describedBy =
    [ariaDescribedBy, resolvedError ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <label className="w-full" htmlFor={id}>
      {label ? <div className="label">{label}</div> : null}
      <textarea
        aria-describedby={describedBy}
        aria-invalid={isInvalid ? "true" : "false"}
        autoComplete={resolvedAutoComplete}
        className={cn(
          textAreaVariants({ className, error: isInvalid }),
          FORM_CONTROL_FONT_CLASS
        )}
        id={id}
        ref={ref}
        spellCheck={spellCheck}
        {...props}
      />
      {props.name || errorMessage ? (
        <FieldError id={errorId} message={errorMessage} name={props.name} />
      ) : null}
    </label>
  );
};

export default memo(TextArea);
