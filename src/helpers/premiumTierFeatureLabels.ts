import {
  PREMIUM_TIER_KEYS,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import type { TranslationKey } from "@/i18n/createTranslator";

type Translator = (key: TranslationKey) => string;

/**
 * Three short lines per plan card. The full list (every perk as a sentence)
 * wrapped to four or five lines per item in a third of the column and turned
 * the cards into a wall of text under the price; the comparison table below
 * the cards now carries the detail.
 */
export const buildPremiumTierHighlights = (
  t: Translator,
  tier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>
): string[] => {
  const tierKey = PREMIUM_TIER_KEYS[tier];
  const tierName = t(`premium.tiers.${tierKey}` as TranslationKey);
  const badge = t("premium.highlights.badge").replace("{tier}", tierName);

  if (tier === PremiumTier.BASIC) {
    return [
      badge,
      t("premium.highlights.allPosts"),
      t("premium.highlights.rewards")
    ];
  }

  if (tier === PremiumTier.PRO) {
    return [
      badge,
      t("premium.highlights.includesBasic"),
      t("premium.highlights.followPriority")
    ];
  }

  return [
    badge,
    t("premium.highlights.includesPro"),
    t("premium.highlights.doubleHp")
  ];
};
