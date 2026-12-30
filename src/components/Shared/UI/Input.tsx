import type { ComponentProps, ReactNode, Ref } from "react";
import { memo, useId } from "react";
import cn from "@/helpers/cn";
import { FIELD_EMPHASIS_BORDER_CLASS } from "@/helpers/designSystem";
import {
  FIELD_FOCUS_WITHIN_RING_CLASS,
  FORM_CONTROL_FONT_CLASS
} from "@/helpers/interactionStyles";
import { resolveInputAutocomplete } from "@/helpers/resolveInputAutocomplete";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";
import { FieldError, useFieldErrorMessage } from "./FieldError";
import HelpTooltip from "./HelpTooltip";

interface InputProps extends Omit<ComponentProps<"input">, "prefix"> {
  className?: string;
  error?: boolean;
  errorMessage?: string;
  helper?: ReactNode;
  hideError?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  label?: ReactNode;
  prefix?: ReactNode | string;
  ref?: Ref<HTMLInputElement>;
  wrapperClassName?: string;
}

const Input = ({
  className = "",
  error,
  errorMessage,
  helper,
  hideError = false,
  iconLeft,
  iconRight,
  label,
  prefix,
  ref,
  wrapperClassName,
  type = "text",
  autoComplete,
  spellCheck,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputProps) => {
  const id = useId();
  const resolvedAutoComplete = resolveInputAutocomplete(type, autoComplete);
  const errorId = `${id}-error`;
  const resolvedError = useFieldErrorMessage(props.name, errorMessage);
  const isInvalid = Boolean(error || resolvedError);
  const describedBy =
    [ariaDescribedBy, !hideError && resolvedError ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  const iconStyles = [
    "text-text-secondary transition-colors duration-150 ease-standard group-focus-within/field:text-text-primary [&_svg]:size-icon-lg",
    {
      "!text-danger-text group-focus-within/field:!text-danger-text": isInvalid
    }
  ];

  const fieldControlClassName =
    "min-w-0 flex-1 border-0 bg-transparent caret-brand-500 shadow-none ring-0 outline-hidden disabled:cursor-not-allowed focus:border-0 focus:shadow-none focus:ring-0 focus-visible:border-0 focus-visible:shadow-none focus-visible:ring-0 focus-visible:outline-none";

  return (
    <label className="w-full" htmlFor={id}>
      {label ? (
        <div className="mb-1 flex items-center space-x-1.5">
          <div className="font-medium text-text-primary tracking-tight">
            {label}
          </div>
          <HelpTooltip>{helper}</HelpTooltip>
        </div>
      ) : null}
      <div
        className={cn(
          { "!bg-text-secondary/20 opacity-50": props.disabled },
          { "!border-danger-500": isInvalid },
          "group/field flex w-full items-center rounded-control border border-border-default transition-[border-color,box-shadow] duration-150 ease-standard dark:border-border-default",
          FIELD_EMPHASIS_BORDER_CLASS,
          FIELD_FOCUS_WITHIN_RING_CLASS,
          SURFACE_CANVAS_CLASS,
          wrapperClassName
        )}
      >
        {/*
          The prefix belongs inside the box: at the edge it was a second
          control with its own border, so the focus halo ringed only the input
          and the handle looked detached from what the reader typed.
        */}
        {prefix ? (
          <span className="inline-flex shrink-0 items-center self-stretch border-border-default border-r pr-2 pl-3 text-text-secondary">
            {prefix}
          </span>
        ) : null}
        {iconLeft ? (
          <span className={cn("shrink-0 pl-3", iconStyles)} tabIndex={-1}>
            {iconLeft}
          </span>
        ) : null}
        <input
          aria-describedby={describedBy}
          aria-invalid={isInvalid ? "true" : "false"}
          autoComplete={resolvedAutoComplete}
          className={cn(
            "peer",
            fieldControlClassName,
            type === "search" &&
              "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none",
            className,
            FORM_CONTROL_FONT_CLASS
          )}
          id={id}
          ref={ref}
          spellCheck={spellCheck}
          type={type}
          {...props}
        />
        {iconRight ? (
          <span className={cn("shrink-0 pr-3", iconStyles)} tabIndex={-1}>
            {iconRight}
          </span>
        ) : null}
      </div>
      {!hideError && (props.name || errorMessage) ? (
        <FieldError id={errorId} message={errorMessage} name={props.name} />
      ) : null}
    </label>
  );
};

export default memo(Input);
