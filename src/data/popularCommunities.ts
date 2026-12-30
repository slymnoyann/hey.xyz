import { getSuggestedGroupSlug } from "@/data/suggestedGroupCatalog";
import { SUGGESTED_GROUP_COPY_BY_LOCALE } from "@/i18n/suggestedGroupCatalog";

export const POPULAR_COMMUNITY_ADDRESSES = [
  "0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F", // Crypto
  "0xD69e73E666934024007bF1aA87596b9fac259368", // News
  "0xA5b052F2Fc081a86D0988D29067d770bCD485055", // AI
  "0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd", // Photography
  "0x0bc7819d1dD35e0b3009B9896B6f1Da7Be62D50a", // Bitcoin
  "0x3583A213cc428a52567BE1938fa6C023c6E14913", // Ethereum
  "0x347FF7aDEd47e7E13fFA2Fce58f547b90D4806cf", // Finance
  "0x8d9019B0c59a07A28aee7663AdCEec01aA50a6A0", // Music
  "0xF6AD97b97512c3bbFEf1Fc100Db967161c5E939A", // Animals
  "0xCf2deC898C51BbCDA0137d469A8E56Dceb39299b" // GMGN
] as const;

/** Display names when group metadata has not loaded yet. */
export const POPULAR_COMMUNITY_FALLBACK_NAMES: Record<string, string> =
  Object.fromEntries(
    POPULAR_COMMUNITY_ADDRESSES.flatMap((address) => {
      const slug = getSuggestedGroupSlug(address);

      if (!slug) {
        return [];
      }

      return [
        [address.toLowerCase(), SUGGESTED_GROUP_COPY_BY_LOCALE.en[slug].name]
      ];
    })
  );
