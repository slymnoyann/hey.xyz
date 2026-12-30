/**
 * Build-time export of the localized community names PostedInGroup shows
 * (resolveSuggestedGroupCopy), so PHP names a group the way React does.
 * Bundled with esbuild by captureServerViewTemplates.mjs.
 */
import { HIDDEN_GROUP_ADDRESSES } from "@/data/hiddenGroups";
import { listSuggestedGroupCatalogAddresses } from "@/data/suggestedGroupCatalog";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import {
  loadSuggestedGroupCopy,
  resolveSuggestedGroupCopy
} from "@/i18n/suggestedGroupCatalog";
import type { Locale } from "@/i18n/types";

export const exportGroupNames = async (
  locales: Locale[]
): Promise<Record<string, Record<string, string>>> => {
  const out: Record<string, Record<string, string>> = {};

  for (const locale of locales) {
    await loadSuggestedGroupCopy(locale);
    const names: Record<string, string> = {};

    for (const address of listSuggestedGroupCatalogAddresses()) {
      const name = resolveSuggestedGroupCopy(address, locale)?.name;

      if (name) {
        names[address] = name;
      }
    }

    out[locale] = names;
  }

  return out;
};

/** helpers/hiddenGroups: communities no list shows. */
export const hiddenGroupAddresses = (): string[] =>
  HIDDEN_GROUP_ADDRESSES.map((address) => address.toLowerCase());

interface ServerViewLabels {
  counts: {
    follower: string;
    followers: string;
    post: string;
    posts: string;
  };
  /** A community page's header (heySvGroup). */
  group: {
    created: string;
    /** The catalog's own texts, by lowercased address. */
    descriptions: Record<string, string>;
    join: string;
    member: string;
    members: string;
    /** Group/FeedType.tsx, in order. */
    tabs: [feed: string, replies: string, media: string];
  };
  premium: {
    alt: Record<number, string>;
    title: Record<number, string>;
  };
  showMore: string;
  /** getLocalizedMonthName for January … December. */
  months: string[];
  platformStats: { posts: string; title: string; views: string };
  video: { mute: string; play: string; reels: string; seek: string };
}

/** Strings the server view runtime needs, per language. */
export const exportLabels = async (
  locales: Locale[]
): Promise<Record<string, ServerViewLabels>> => {
  const out: Record<string, ServerViewLabels> = {};

  for (const locale of locales) {
    await loadSuggestedGroupCopy(locale);
    const messages = (await import(`../../src/i18n/locales/${locale}.ts`))
      .default as {
      account: {
        feed: { feed: string; media: string; replies: string };
        follower: string;
        followers: string;
        post: string;
        posts: string;
      };
      common: {
        accessibility: { mute: string; seek: string };
        reels: { open: string };
      };
      group: {
        created: string;
        join: { label: string };
        members: { member: string; members: string };
      };
      post: { showMore: string };
      sidebar: {
        platformStats: { posts: string; title: string; views: string };
      };
      shared: { video: { play: string } };
      premium: {
        badge: { basic: string; enterprise: string; pro: string };
        tiers: { basic: string; enterprise: string; pro: string };
      };
    };
    out[locale] = {
      counts: {
        follower: messages.account.follower,
        followers: messages.account.followers,
        post: messages.account.post,
        posts: messages.account.posts
      },
      group: {
        created: messages.group.created,
        descriptions: Object.fromEntries(
          listSuggestedGroupCatalogAddresses().flatMap((address) => {
            const text = resolveSuggestedGroupCopy(
              address,
              locale
            )?.description;

            return text ? [[address.toLowerCase(), text]] : [];
          })
        ),
        join: messages.group.join.label,
        member: messages.group.members.member,
        members: messages.group.members.members,
        tabs: [
          messages.account.feed.feed,
          messages.account.feed.replies,
          messages.account.feed.media
        ]
      },
      months: Array.from({ length: 12 }, (_, month) =>
        getLocalizedMonthName(locale, new Date(2026, month, 15))
      ),
      // Sidebar/PlatformStatsCard.tsx
      platformStats: messages.sidebar.platformStats,
      premium: {
        alt: {
          1: messages.premium.tiers.basic,
          2: messages.premium.tiers.pro,
          3: messages.premium.tiers.enterprise
        },
        title: {
          1: messages.premium.badge.basic,
          2: messages.premium.badge.pro,
          3: messages.premium.badge.enterprise
        }
      },
      showMore: messages.post.showMore,
      // Video.tsx: the mounted player's control labels.
      video: {
        mute: messages.common.accessibility.mute,
        play: messages.shared.video.play,
        reels: messages.common.reels.open,
        seek: messages.common.accessibility.seek
      }
    };
  }

  return out;
};
