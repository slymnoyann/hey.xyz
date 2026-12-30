import {
  CakeIcon,
  ClockIcon,
  FaceSmileIcon,
  FlagIcon,
  GlobeAmericasIcon,
  HashtagIcon,
  LightBulbIcon,
  TrophyIcon,
  TruckIcon
} from "@heroicons/react/24/outline";
import type { ComponentType, SVGProps } from "react";
import { POPULAR_EMOJI_CHARS } from "@/helpers/emojis/emojiConstants";
import {
  normalizeEmojiChar,
  pickPopularEmojis
} from "@/helpers/emojis/emojiSearch";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { Emoji } from "@/types/misc";

type EmojiCategoryKey =
  | "activities"
  | "animalsNature"
  | "flags"
  | "foodDrink"
  | "objects"
  | "peopleBody"
  | "smileysEmotion"
  | "symbols"
  | "travelPlaces";

export type EmojiPickerCategory =
  | "activities"
  | "animalsNature"
  | "flags"
  | "foodDrink"
  | "objects"
  | "recent"
  | "smileysPeople"
  | "symbols"
  | "travelPlaces";

interface EmojiPickerCategoryConfig {
  categoryKeys: EmojiCategoryKey[] | null;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  id: EmojiPickerCategory;
  labelKey: TranslationKey;
}

export const EMOJI_PICKER_CATEGORIES: EmojiPickerCategoryConfig[] = [
  {
    categoryKeys: null,
    icon: ClockIcon,
    id: "recent",
    labelKey: "home.composer.emojiCategories.recent"
  },
  {
    categoryKeys: ["smileysEmotion", "peopleBody"],
    icon: FaceSmileIcon,
    id: "smileysPeople",
    labelKey: "home.composer.emojiCategories.smileysPeople"
  },
  {
    categoryKeys: ["animalsNature"],
    icon: GlobeAmericasIcon,
    id: "animalsNature",
    labelKey: "home.composer.emojiCategories.animalsNature"
  },
  {
    categoryKeys: ["foodDrink"],
    icon: CakeIcon,
    id: "foodDrink",
    labelKey: "home.composer.emojiCategories.foodDrink"
  },
  {
    categoryKeys: ["activities"],
    icon: TrophyIcon,
    id: "activities",
    labelKey: "home.composer.emojiCategories.activities"
  },
  {
    categoryKeys: ["travelPlaces"],
    icon: TruckIcon,
    id: "travelPlaces",
    labelKey: "home.composer.emojiCategories.travelPlaces"
  },
  {
    categoryKeys: ["objects"],
    icon: LightBulbIcon,
    id: "objects",
    labelKey: "home.composer.emojiCategories.objects"
  },
  {
    categoryKeys: ["symbols"],
    icon: HashtagIcon,
    id: "symbols",
    labelKey: "home.composer.emojiCategories.symbols"
  },
  {
    categoryKeys: ["flags"],
    icon: FlagIcon,
    id: "flags",
    labelKey: "home.composer.emojiCategories.flags"
  }
];

const appendUniqueEmoji = (
  result: Emoji[],
  seen: Set<string>,
  emoji: Emoji | undefined
) => {
  if (!emoji || seen.has(emoji.emoji)) {
    return;
  }

  seen.add(emoji.emoji);
  result.push(emoji);
};

export const getEmojisForPickerCategory = (
  allEmojis: Emoji[],
  category: EmojiPickerCategory,
  recentEmojiChars: readonly string[]
): Emoji[] => {
  if (category === "recent") {
    const emojiByChar = new Map<string, Emoji>();

    for (const emoji of allEmojis) {
      emojiByChar.set(emoji.emoji, emoji);
      emojiByChar.set(normalizeEmojiChar(emoji.emoji), emoji);
    }

    const seen = new Set<string>();
    const result: Emoji[] = [];

    for (const char of recentEmojiChars) {
      appendUniqueEmoji(
        result,
        seen,
        emojiByChar.get(char) ?? emojiByChar.get(normalizeEmojiChar(char))
      );
    }

    for (const emoji of pickPopularEmojis(
      allEmojis,
      POPULAR_EMOJI_CHARS,
      POPULAR_EMOJI_CHARS.length
    )) {
      appendUniqueEmoji(result, seen, emoji);
    }

    for (const emoji of allEmojis) {
      appendUniqueEmoji(result, seen, emoji);
    }

    return result;
  }

  const config = EMOJI_PICKER_CATEGORIES.find((item) => item.id === category);

  if (!config?.categoryKeys) {
    return allEmojis;
  }

  const allowedKeys = new Set(config.categoryKeys);

  return allEmojis.filter((emoji) => {
    if (!emoji.categoryKey) {
      return false;
    }

    return allowedKeys.has(emoji.categoryKey as EmojiCategoryKey);
  });
};
