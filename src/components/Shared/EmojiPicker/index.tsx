import { FaceSmileIcon } from "@heroicons/react/24/outline";
import type { Dispatch, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName
} from "@/components/Composer/composerToolbarStyles";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import List from "./List";

interface EmojiPickerProps {
  emoji?: null | string;
  setEmoji: (emoji: string) => void;
  setShowEmojiPicker: Dispatch<SetStateAction<boolean>>;
  showEmojiPicker: boolean;
}

interface PickerPosition {
  left: number;
  maxHeight?: number;
  top: number;
  width: number;
}

const MAX_PICKER_WIDTH = 320;
const PICKER_ESTIMATED_HEIGHT = 300;
const MIN_BELOW_SPACE_PX = 220;
const VIEWPORT_PADDING = 8;
const GAP = 6;

const getPickerPosition = (
  trigger: HTMLElement,
  pickerHeight = PICKER_ESTIMATED_HEIGHT
): PickerPosition => {
  const rect = trigger.getBoundingClientRect();
  const width = Math.min(
    MAX_PICKER_WIDTH,
    window.innerWidth - VIEWPORT_PADDING * 2
  );
  const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING - GAP;
  const spaceAbove = rect.top - VIEWPORT_PADDING - GAP;

  // Prefer opening below the toolbar so the editor draft text stays visible.
  const openBelow =
    spaceBelow >= MIN_BELOW_SPACE_PX || spaceBelow >= spaceAbove;
  const availableHeight = openBelow ? spaceBelow : spaceAbove;
  const effectiveHeight = Math.min(
    pickerHeight,
    Math.max(availableHeight, 180)
  );

  const top = openBelow
    ? rect.bottom + GAP
    : Math.max(VIEWPORT_PADDING, rect.top - effectiveHeight - GAP);

  const left = Math.min(
    Math.max(VIEWPORT_PADDING, rect.left),
    window.innerWidth - width - VIEWPORT_PADDING
  );

  return {
    left,
    maxHeight: Math.max(availableHeight, 180),
    top,
    width
  };
};

const EmojiPicker = ({
  emoji,
  setEmoji,
  setShowEmojiPicker,
  showEmojiPicker
}: EmojiPickerProps) => {
  const { t } = useLocale();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pickerPosition, setPickerPosition] = useState<PickerPosition | null>(
    null
  );

  useEffect(() => {
    if (!showEmojiPicker) {
      return;
    }

    const handlePointerDown = (event: Event) => {
      const target = event.target as Node;

      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }

      setShowEmojiPicker(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setShowEmojiPicker(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [setShowEmojiPicker, showEmojiPicker]);

  useEffect(() => {
    if (!showEmojiPicker) {
      setPickerPosition(null);
      return;
    }

    const updatePosition = () => {
      if (!triggerRef.current) {
        return;
      }

      const pickerHeight =
        popoverRef.current?.offsetHeight ?? PICKER_ESTIMATED_HEIGHT;

      setPickerPosition(getPickerPosition(triggerRef.current, pickerHeight));
    };

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [showEmojiPicker]);

  return (
    <>
      <Tooltip content={t("home.composer.emoji")} placement="top" withDelay>
        <button
          aria-expanded={showEmojiPicker}
          aria-haspopup="dialog"
          aria-label={t("home.composer.emoji")}
          className={cn(
            composerToolbarActionClassName,
            showEmojiPicker && composerToolbarActionActiveClassName
          )}
          onClick={(e) => {
            e.preventDefault();
            stopEventPropagation(e);
            hapticSelection();
            if (!showEmojiPicker) {
              umami.track("open_emoji_picker");
            }
            setShowEmojiPicker(!showEmojiPicker);
          }}
          ref={triggerRef}
          type="button"
        >
          {emoji ? (
            <span className="text-lg">{emoji}</span>
          ) : (
            <FaceSmileIcon className="size-icon-lg" />
          )}
        </button>
      </Tooltip>
      {showEmojiPicker && pickerPosition
        ? createPortal(
            <div
              aria-label={t("home.composer.emoji")}
              className={cn(
                "fixed z-toast overflow-hidden focus:outline-hidden",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              ref={popoverRef}
              role="dialog"
              style={{
                left: pickerPosition.left,
                maxHeight: pickerPosition.maxHeight,
                top: pickerPosition.top,
                width: pickerPosition.width
              }}
            >
              <List setEmoji={setEmoji} />
            </div>,
            document.body
          )
        : null}
    </>
  );
};

export default EmojiPicker;
