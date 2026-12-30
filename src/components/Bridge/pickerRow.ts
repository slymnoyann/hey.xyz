import type { KeyboardEvent } from "react";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

export const PICKER_ROW_CLASS = cn(
  "flex min-h-14 w-full items-center gap-3 rounded-control px-3 py-2 text-left",
  "transition-[background-color,transform] duration-150 ease-standard active:scale-[0.99] motion-reduce:active:scale-100",
  FOCUS_RING_CLASS
);

export const pickerRowTone = (isSelected: boolean): string =>
  isSelected ? "bg-surface-selected" : "hover:bg-surface-hover";

/**
 * The arrow keys go from the search to the rows under it and through them, and a
 * letter typed on a row goes on searching. Everything to stop at is marked so.
 */
export const movePickerFocus = (event: KeyboardEvent<HTMLElement>) => {
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-stop]")
  ];
  const place = stops.indexOf(event.target as HTMLElement);

  if (place === -1) {
    return;
  }

  const next =
    event.key === "ArrowDown"
      ? stops[place + 1]
      : event.key === "ArrowUp"
        ? stops[place - 1]
        : null;

  if (next) {
    event.preventDefault();
    next.focus();
  } else if (
    place > 0 &&
    event.key.length === 1 &&
    event.key !== " " &&
    !(event.altKey || event.ctrlKey || event.metaKey)
  ) {
    stops[0].focus();
  }
};
