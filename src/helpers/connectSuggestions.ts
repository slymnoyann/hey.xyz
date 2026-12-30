import { PremiumTier } from "@/data/premium";
import type { ConnectPremiumMember } from "@/helpers/fetchConnectPremiumAccounts";
import { requiresSimplePayment } from "@/helpers/rules";
import { resolveIsFollowedByMe } from "@/hooks/useBulkFollowStatusMap";
import type { AccountFollowRules, AccountFragment } from "@/indexer/generated";

const notViewer = (address: string, viewerAddress?: string | null): boolean =>
  !viewerAddress || address.toLowerCase() !== viewerAddress.toLowerCase();

/**
 * A row earns its place only when the reader may act on it: not themselves, not
 * blocked either way, not already followed, and free to follow. That third one
 * is why the pinned profiles disappear once followed instead of sitting there as
 * dead buttons; the last keeps Super Follow (paid follow) accounts out of a list
 * that promises a one-tap follow.
 */
export const isEligibleConnectAccount = (
  account: AccountFragment,
  viewerAddress?: string | null,
  followStatusMap?: ReadonlyMap<string, boolean>
): boolean => {
  const isFollowed = resolveIsFollowedByMe(
    followStatusMap,
    account.address,
    account.operations?.isFollowedByMe
  );

  return (
    notViewer(account.address, viewerAddress) &&
    !account.operations?.isBlockedByMe &&
    !isFollowed &&
    !account.operations?.hasBlockedMe &&
    !requiresSimplePayment(account.rules as AccountFollowRules | undefined)
  );
};

/**
 * Prepends the pinned profiles to an already-ordered account list, dropping
 * rows the reader may not act on and de-duplicating by address so a profile
 * that is also a suggestion appears once, in the slot the page promises.
 *
 * This is the flat-list form of the pinned promise: the search suggestion panel
 * has no tiers to reason about, only a list it must not silently reorder.
 */
export const prependConnectPinnedAccounts = (
  accounts: readonly AccountFragment[],
  pinned: readonly AccountFragment[],
  viewerAddress?: string | null,
  followStatusMap?: ReadonlyMap<string, boolean>
): AccountFragment[] => {
  const seen = new Set<string>();
  const ordered: AccountFragment[] = [];

  const claim = (account: AccountFragment): boolean => {
    const address = account.address.toLowerCase();

    if (seen.has(address)) {
      return false;
    }

    seen.add(address);

    return true;
  };

  for (const account of [...pinned, ...accounts]) {
    if (
      isEligibleConnectAccount(account, viewerAddress, followStatusMap) &&
      claim(account)
    ) {
      ordered.push(account);
    }
  }

  return ordered;
};

export const CONNECT_TIER_ORDER = [
  PremiumTier.ENTERPRISE,
  PremiumTier.PRO,
  PremiumTier.BASIC
] as const;

/**
 * Ultra, then Pro, then Basic. Inside a tier, more followers come first.
 * Equal counts keep the order the rows arrived in.
 *
 * The pinned profiles are prepended in their declared order and removed from
 * the tier list, so an account that is also a member appears once, in the slot
 * the page promises it.
 */
const orderConnectMembers = (
  members: readonly ConnectPremiumMember[]
): AccountFragment[] => {
  const grouped = new Map<
    ConnectPremiumMember["tier"],
    ConnectPremiumMember[]
  >();

  for (const member of members) {
    const group = grouped.get(member.tier);

    if (group) {
      group.push(member);
      continue;
    }

    grouped.set(member.tier, [member]);
  }

  const ordered: AccountFragment[] = [];

  for (const tier of CONNECT_TIER_ORDER) {
    const group = grouped.get(tier);

    if (!group) {
      continue;
    }

    const ranked = group.toSorted(
      (left, right) => right.followerCount - left.followerCount
    );

    for (const member of ranked) {
      ordered.push(member.account);
    }
  }

  return ordered;
};

export const resolveConnectSuggestions = (
  members: readonly ConnectPremiumMember[],
  pinned: readonly AccountFragment[],
  viewerAddress: string | undefined,
  followStatusMap: ReadonlyMap<string, boolean> | undefined
): AccountFragment[] =>
  prependConnectPinnedAccounts(
    orderConnectMembers(members),
    pinned,
    viewerAddress,
    followStatusMap
  );
