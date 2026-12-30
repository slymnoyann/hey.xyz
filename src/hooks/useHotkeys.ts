// Minimal local replacement for `useHotkeys` from react-hotkeys-hook@5.2.1,
// covering how Hey uses it: one key, no modifiers, keydown on `document`.
// Defaults match the library: keys match `event.code`, events from form
// fields / text-like ARIA roles / contentEditable are ignored, and a press
// with Alt, Ctrl, Meta or Shift held does not fire.
import { useEffect, useLayoutEffect, useRef } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const FORM_TAGS_AND_ROLES = [
  "input",
  "textarea",
  "select",
  "searchbox",
  "slider",
  "spinbutton",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "textbox"
];

const normalizeCode = (code: string) =>
  code
    .trim()
    .toLowerCase()
    .replace(/key|digit|numpad/, "");

const isCustomElement = (target: HTMLElement) =>
  Boolean(target.tagName) &&
  !target.tagName.startsWith("-") &&
  target.tagName.includes("-");

const isFromFormField = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null;
  const source =
    target && isCustomElement(target) && event.composed
      ? (event.composedPath()[0] as HTMLElement | undefined)
      : target;
  const tagName = source?.tagName;
  const role = source?.role;

  return Boolean(
    tagName &&
      FORM_TAGS_AND_ROLES.some(
        (entry) => entry === tagName.toLowerCase() || entry === role
      )
  );
};

interface HotkeyOptions {
  enabled?: boolean;
}

export const useHotkeys = (
  key: string,
  callback: (event: KeyboardEvent) => void,
  { enabled = true }: HotkeyOptions = {}
): void => {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  const hotkey = key.toLowerCase();

  useIsomorphicLayoutEffect(() => {
    if (!enabled) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === undefined) {
        return;
      }

      if (isFromFormField(event)) {
        return;
      }

      if ((event.target as HTMLElement | null)?.isContentEditable) {
        return;
      }

      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        normalizeCode(event.code) !== hotkey
      ) {
        return;
      }

      callbackRef.current(event);
    };

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled, hotkey]);
};
