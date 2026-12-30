import type { ComponentType, MouseEvent, SVGProps } from "react";
import { memo } from "react";
import cn from "@/helpers/cn";
import {
  EMOJI_PICKER_CATEGORIES,
  type EmojiPickerCategory
} from "@/helpers/emojis/emojiCategories";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";

interface EmojiCategoryTabsProps {
  activeCategory: EmojiPickerCategory;
  onCategoryChange: (category: EmojiPickerCategory) => void;
}

const EmojiCategoryTabs = ({
  activeCategory,
  onCategoryChange
}: EmojiCategoryTabsProps) => {
  const { t } = useLocale();

  const handleCategoryClick =
    (category: EmojiPickerCategory) =>
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      stopEventPropagation(event);
      onCategoryChange(category);
    };

  return (
    <div className="grid grid-cols-9 border-border-default border-t">
      {EMOJI_PICKER_CATEGORIES.map((category) => {
        const Icon = category.icon as ComponentType<SVGProps<SVGSVGElement>>;
        const isActive = activeCategory === category.id;

        return (
          <button
            aria-current={isActive ? "true" : undefined}
            aria-label={t(category.labelKey)}
            className={cn(
              "relative flex h-9 min-w-0 items-center justify-center text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
              isActive && "text-brand-text"
            )}
            key={category.id}
            onClick={handleCategoryClick(category.id)}
            type="button"
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {isActive ? (
              <span
                aria-hidden
                className="absolute inset-x-1.5 bottom-0 h-0.5 rounded-full bg-brand-500"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
};

export default memo(EmojiCategoryTabs);
