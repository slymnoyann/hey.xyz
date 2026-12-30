import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions
} from "@headlessui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { CheckCircleIcon, ChevronDownIcon } from "@heroicons/react/24/solid";
import { memo, type ReactNode, type SyntheticEvent, useState } from "react";
import Input from "@/components/Shared/UI/Input";
import cn from "@/helpers/cn";
import { FIELD_EMPHASIS_BORDER_CLASS } from "@/helpers/designSystem";
import {
  DROPDOWN_FOCUS_RING_CLASS,
  DROPDOWN_FOCUS_WITHIN_RING_CLASS,
  FIELD_FOCUS_RING_CLASS
} from "@/helpers/interactionStyles";
import {
  SURFACE_CANVAS_CLASS,
  SURFACE_FLOAT_DROPDOWN_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";

interface SelectIconProps {
  alt: string;
  iconClassName?: string;
  iconWrapperClassName?: string;
  src: string;
}

interface SelectProps {
  /** Anchor edge for the floating list; only used with buttonClassName triggers. */
  anchorTo?: "bottom start" | "bottom end";
  ariaLabel?: string;
  buttonClassName?: string;
  chevronClassName?: string;
  className?: string;
  defaultValue?: string;
  iconClassName?: string;
  iconWrapperClassName?: string;
  onChange: (value: any) => any;
  options?: {
    action?: ReactNode;
    disabled?: boolean;
    helper?: string;
    icon?: string;
    label: string;
    htmlLabel?: ReactNode;
    searchTerms?: string[];
    selected?: boolean;
    subtitle?: string;
    subtitleNoTranslate?: boolean;
    value: number | string;
  }[];
  optionsClassName?: string;
  placeholder?: string;
  placeholderIcon?: ReactNode;
  selectedIcon?: ReactNode;
  showSearch?: boolean;
  onSearchChange?: (value: string) => void;
  emptySearchMessage?: string;
  searchLoading?: boolean;
}

const defaultIconWrapperClassName =
  "flex size-7 shrink-0 items-center justify-center border border-border-default bg-surface-inset p-1 dark:border-border-default dark:bg-surface-inset";

const defaultIconClassName = "size-full object-contain scale-125";

const handleStopOptionSelect = (event: SyntheticEvent<HTMLElement>): void => {
  event.preventDefault();
  event.stopPropagation();
};

const SelectIcon = ({
  alt,
  iconClassName,
  iconWrapperClassName,
  src
}: SelectIconProps) => (
  <span
    className={cn(
      defaultIconWrapperClassName,
      iconWrapperClassName ?? "rounded-full"
    )}
  >
    <img
      alt={alt}
      className={cn(defaultIconClassName, iconClassName ?? "rounded-full")}
      height={28}
      src={src}
      width={28}
    />
  </span>
);

const Select = ({
  anchorTo = "bottom start",
  ariaLabel,
  buttonClassName,
  chevronClassName,
  className,
  defaultValue,
  iconClassName,
  iconWrapperClassName,
  onChange,
  options,
  optionsClassName,
  placeholder,
  placeholderIcon,
  selectedIcon,
  showSearch = false,
  onSearchChange,
  emptySearchMessage,
  searchLoading = false
}: SelectProps) => {
  const { t } = useLocale();
  const [searchValue, setSearchValue] = useState("");
  const selected =
    options?.find((option) => option.selected) ??
    (placeholder || buttonClassName ? undefined : options?.[0]);
  const listboxValue = defaultValue ?? selected?.value ?? null;
  const triggerIcon =
    selectedIcon ??
    (selected?.icon ? (
      <SelectIcon
        alt=""
        iconClassName={iconClassName}
        iconWrapperClassName={iconWrapperClassName}
        src={selected.icon}
      />
    ) : (
      placeholderIcon
    ));

  const filteredOptions =
    options?.filter((option) => {
      const query = searchValue.trim().toLowerCase();
      if (!query) {
        return true;
      }

      return (
        option.label.toLowerCase().includes(query) ||
        (option.searchTerms?.some((term) =>
          term.toLowerCase().includes(query)
        ) ??
          false) ||
        (option.subtitle?.toLowerCase().includes(query) ?? false) ||
        (option.helper?.toLowerCase().includes(query) ?? false) ||
        String(option.value).toLowerCase().includes(query)
      );
    }) ?? [];

  const optionsContent = (
    <>
      {showSearch ? (
        <div className="mx-4 mt-4">
          <Input
            autoComplete="off"
            className="w-full"
            iconLeft={<MagnifyingGlassIcon aria-hidden />}
            name="select-search"
            onChange={(event) => {
              const nextValue = event.target.value;
              setSearchValue(nextValue);
              onSearchChange?.(nextValue);
            }}
            placeholder={t("shared.ui.search")}
            type="search"
            value={searchValue}
            wrapperClassName={DROPDOWN_FOCUS_WITHIN_RING_CLASS}
          />
        </div>
      ) : null}
      {filteredOptions.length === 0 ? (
        <div className="m-4 px-1 py-3 text-center text-sm text-text-secondary">
          {searchLoading
            ? t("shared.search.searching")
            : (emptySearchMessage ?? t("shared.search.noMatchingResults"))}
        </div>
      ) : null}
      {filteredOptions.map((option, id) => (
        <ListboxOption
          className={({
            disabled,
            focus
          }: {
            disabled: boolean;
            focus: boolean;
          }) =>
            cn(
              "m-2 rounded-control",
              disabled
                ? "cursor-default data-disabled:opacity-100"
                : cn("cursor-pointer", { "dropdown-active": focus })
            )
          }
          disabled={option.disabled}
          key={id}
          value={option.value}
        >
          {({ selected }) => (
            <div className="mx-2 flex flex-col space-y-0 py-1.5">
              <span className="flex w-full min-w-0 items-center justify-between gap-3 text-text-primary">
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  {option.icon ? (
                    <SelectIcon
                      alt=""
                      iconClassName={iconClassName}
                      iconWrapperClassName={iconWrapperClassName}
                      src={option.icon}
                    />
                  ) : null}
                  {option.subtitle ? (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate leading-tight">
                        {option.htmlLabel || option.label}
                      </span>
                      <span
                        className="block truncate text-text-secondary text-xs leading-tight"
                        translate={
                          option.subtitleNoTranslate ? "no" : undefined
                        }
                      >
                        {option.subtitle}
                      </span>
                    </span>
                  ) : (
                    <span className="truncate">
                      {option.htmlLabel || option.label}
                    </span>
                  )}
                </span>
                {selected && !option.disabled ? (
                  <CheckCircleIcon className="size-icon-lg shrink-0" />
                ) : null}
              </span>
              {option.helper || option.action ? (
                <span className="mt-1 flex items-center justify-between gap-2">
                  {option.helper ? (
                    <span className="min-w-0 flex-1 text-pretty text-text-secondary text-xs leading-snug">
                      {option.helper}
                    </span>
                  ) : null}
                  {option.action ? (
                    <span
                      className="pointer-events-auto relative z-local shrink-0"
                      onClick={handleStopOptionSelect}
                      onKeyDown={handleStopOptionSelect}
                      onMouseDown={handleStopOptionSelect}
                      onPointerDown={handleStopOptionSelect}
                    >
                      {option.action}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </div>
          )}
        </ListboxOption>
      ))}
    </>
  );

  return (
    <Listbox onChange={onChange} value={listboxValue}>
      {({ open }) => (
        <div
          className={cn("relative", buttonClassName ? "self-start" : undefined)}
        >
          <ListboxButton
            aria-label={ariaLabel}
            className={
              buttonClassName
                ? cn(buttonClassName, className)
                : cn(
                    "flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-control border border-border-default px-3 py-2 text-left outline-hidden transition-[border-color,box-shadow] duration-150 ease-standard dark:border-border-default",
                    FIELD_EMPHASIS_BORDER_CLASS,
                    FIELD_FOCUS_RING_CLASS,
                    "data-open:border-border-strong data-open:ring-4 data-open:ring-brand-500/12",
                    SURFACE_CANVAS_CLASS,
                    className
                  )
            }
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {triggerIcon}
              <span
                className={cn(
                  "truncate",
                  !selected && placeholder && !buttonClassName
                    ? "text-text-secondary"
                    : undefined
                )}
              >
                {selected?.htmlLabel || selected?.label || placeholder}
              </span>
            </span>
            <ChevronDownIcon
              aria-hidden
              className={
                chevronClassName ?? "size-icon-lg shrink-0 text-text-secondary"
              }
            />
          </ListboxButton>
          <ListboxOptions
            anchor={{ gap: 8, to: anchorTo }}
            className={cn(
              "t-dropdown no-scrollbar z-menu-modal max-h-60 overflow-auto rounded-control border border-border-default focus:outline-hidden",
              buttonClassName ? "w-72" : "w-[var(--button-width)]",
              open ? "is-open" : "is-closing",
              SURFACE_FLOAT_DROPDOWN_CLASS,
              DROPDOWN_FOCUS_RING_CLASS,
              optionsClassName
            )}
            data-origin={anchorTo === "bottom end" ? "top-right" : "top-left"}
            modal={false}
            transition
          >
            {optionsContent}
          </ListboxOptions>
        </div>
      )}
    </Listbox>
  );
};

export default memo(Select);
