import {
  lazy,
  memo,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import FollowersYouKnowShimmer from "@/components/Shared/Shimmer/FollowersYouKnowShimmer";
import Modal from "@/components/Shared/UI/Modal";
import StackedAvatars from "@/components/Shared/UI/StackedAvatars";
import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { PageSize, useFollowersYouKnowQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface FollowersYouKnowOverviewProps {
  address: string;
  username: string;
}

const FOLLOWERS_YOU_KNOW_PAGE_SIZE = PageSize.Ten;

/**
 * The mutual-followers sheet imports `motion/react`, which drags framer-motion
 * into the profile header's static graph. It only ever renders inside a modal
 * that mounts on open, so it is lazy here exactly like `Followers`/`Following`
 * in `GraphListPage` — the sheet's chunk stays off the profile critical path.
 */
const FollowersYouKnow = lazy(() =>
  optionalImport(() => import("@/components/Shared/Modal/FollowersYouKnow"))
);

const formatMutualFollowerNames = (
  names: string[],
  totalCount: number,
  t: (key: TranslationKey) => string
): string | null => {
  if (!names.length || totalCount <= 0) {
    return null;
  }

  if (totalCount === 1) {
    return names[0];
  }

  if (totalCount === 2) {
    return t("account.followersYouKnow.twoNames")
      .replace("{name0}", names[0])
      .replace("{name1}", names[1] ?? names[0]);
  }

  if (totalCount === 3) {
    return t("account.followersYouKnow.threeNames")
      .replace("{name0}", names[0])
      .replace("{name1}", names[1] ?? names[0])
      .replace("{name2}", names[2] ?? names[0]);
  }

  return t("account.followersYouKnow.threeNamesWithMore")
    .replace("{name0}", names[0])
    .replace("{name1}", names[1] ?? names[0])
    .replace("{name2}", names[2] ?? names[0])
    .replace("{count}", String(totalCount - 3));
};

const FollowersYouKnowOverview = ({
  address,
  username
}: FollowersYouKnowOverviewProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [showMutualFollowersModal, setShowMutualFollowersModal] =
    useState(false);
  const [canQuery, setCanQuery] = useState(false);
  const stableAvatarUrlsRef = useRef(new Map<string, string>());

  const observerAddress = currentAccount?.address;
  const request = useMemo(
    () =>
      observerAddress
        ? {
            observer: observerAddress,
            pageSize: FOLLOWERS_YOU_KNOW_PAGE_SIZE,
            target: address
          }
        : null,
    [address, observerAddress]
  );

  useEffect(() => {
    setShowMutualFollowersModal(false);
    stableAvatarUrlsRef.current.clear();
    setCanQuery(false);

    return scheduleIdle(() => setCanQuery(true), { timeoutMs: 1800 });
  }, [address]);

  const { data, error, loading } = useFollowersYouKnowQuery({
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: false,
    skip: !canQuery || !request,
    ...(request ? { variables: { request } } : {})
  });

  const accounts = data?.followersYouKnow?.items ?? [];
  const hasMoreMutuals = Boolean(data?.followersYouKnow?.pageInfo?.next);
  const totalCount = accounts.length;

  const avatarItems = useMemo(
    () =>
      accounts.slice(0, 3).map((account) => {
        const followerAddress = account.follower.address;
        const nextAvatarUrl = getAvatar(
          account.follower,
          TRANSFORMS.AVATAR_TINY
        );
        const previousAvatarUrl =
          stableAvatarUrlsRef.current.get(followerAddress);
        const avatarUrl =
          nextAvatarUrl === DEFAULT_AVATAR && previousAvatarUrl
            ? previousAvatarUrl
            : nextAvatarUrl;

        if (avatarUrl !== DEFAULT_AVATAR) {
          stableAvatarUrlsRef.current.set(followerAddress, avatarUrl);
        }

        return {
          key: followerAddress,
          src: avatarUrl
        };
      }),
    [accounts]
  );

  const accountNames = useMemo(() => {
    const names = accounts
      .slice(0, 3)
      .map((account) => getAccount(account.follower).name);

    if (!names.length) {
      return null;
    }

    if (hasMoreMutuals && names.length >= 3) {
      return t("account.followersYouKnow.fourPlus")
        .replace("{name0}", names[0] ?? "")
        .replace("{name1}", names[1] ?? "")
        .replace("{name2}", names[2] ?? "");
    }

    return formatMutualFollowerNames(names, totalCount, t);
  }, [accounts, hasMoreMutuals, t, totalCount]);

  if (!canQuery) {
    return null;
  }

  if (loading && !data) {
    return <FollowersYouKnowShimmer />;
  }

  if (!accounts.length || error || !accountNames) {
    return null;
  }

  const handleOpenMutuals = () => {
    hapticSelection();
    setShowMutualFollowersModal(true);
  };

  const followedBy = t("account.followersYouKnow.followedBy");
  const mutualLabelText = followedBy.includes("{names}")
    ? followedBy.replace("{names}", accountNames)
    : `${followedBy} ${accountNames}`;

  const mutualLabel = (
    <div className="min-w-0 text-left text-sm text-text-secondary">
      {mutualLabelText}
    </div>
  );

  return (
    <>
      <button
        aria-label={t("account.followersYouKnow.mutualTitle")}
        className="relative flex cursor-pointer items-center gap-x-2 rounded-control py-1 text-left text-sm text-text-secondary leading-tight transition-opacity before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:opacity-80"
        onClick={handleOpenMutuals}
        type="button"
      >
        <StackedAvatars items={avatarItems} limit={3} />
        {mutualLabel}
      </button>
      <Modal
        onClose={() => setShowMutualFollowersModal(false)}
        show={showMutualFollowersModal}
        title={t("account.followersYouKnow.mutualTitle")}
      >
        <Suspense fallback={<AccountListShimmer />}>
          <FollowersYouKnow address={address} username={username} />
        </Suspense>
      </Modal>
    </>
  );
};

export default memo(FollowersYouKnowOverview);
