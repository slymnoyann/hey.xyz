import { memo } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import formatAddress from "@/helpers/formatAddress";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import type { AccountFragment } from "@/indexer/generated";

export interface LeaderboardPodiumEntry {
  account: AccountFragment | null;
  address: string;
  points: string;
  rank: number;
}

/**
 * Winner first in the DOM (screen readers read 1, 2, 3); painted 2 · 1 · 3 so
 * the leader stands in the middle on the tallest step.
 */
const PLACE_STYLES: Record<
  number,
  { avatar: string; order: string; step: string }
> = {
  1: {
    avatar: "size-16 sm:size-20",
    order: "order-2",
    step: "h-20 sm:h-24"
  },
  2: {
    avatar: "size-12 sm:size-16",
    order: "order-1",
    step: "h-14 sm:h-16"
  },
  3: {
    avatar: "size-12 sm:size-16",
    order: "order-3",
    step: "h-10 sm:h-12"
  }
};

const PodiumPlace = ({ entry }: { entry: LeaderboardPodiumEntry }) => {
  const style = PLACE_STYLES[entry.rank] ?? PLACE_STYLES[3];
  const profile = entry.account ? getAccount(entry.account) : null;
  const label = profile?.name || formatAddress(entry.address);

  return (
    <li className={cn("flex min-w-0 flex-col items-center", style.order)}>
      <Link
        className="flex min-w-0 max-w-full flex-col items-center gap-1.5 px-1 outline-none"
        to={profile?.link ?? `/account/${entry.address}`}
      >
        {entry.account ? (
          <AvatarImage
            alt=""
            className={cn(
              "shrink-0 rounded-avatar border border-border-default bg-surface-inset",
              style.avatar
            )}
            height={80}
            src={getAvatar(entry.account)}
            width={80}
          />
        ) : (
          <span
            aria-hidden
            className={cn(
              "shrink-0 rounded-avatar border border-border-default",
              SURFACE_INSET_CLASS,
              style.avatar
            )}
          />
        )}
        <span className="max-w-full truncate font-bold text-text-primary text-xs sm:text-sm">
          {label}
        </span>
        <span className="font-semibold text-sm text-text-primary tabular-nums">
          {entry.points}
        </span>
      </Link>
      <div
        aria-hidden
        className={cn(
          "mt-2 flex w-full justify-center rounded-t-control pt-2 font-semibold text-lg text-text-tertiary tabular-nums sm:text-2xl",
          SURFACE_INSET_CLASS,
          style.step
        )}
      >
        {entry.rank}
      </div>
    </li>
  );
};

/** Top three of a leaderboard on a stepped podium, above the full table. */
const LeaderboardPodium = ({
  entries,
  label
}: {
  entries: LeaderboardPodiumEntry[];
  label: string;
}) => {
  if (entries.length < 3) {
    return null;
  }

  return (
    <ol
      aria-label={label}
      className="grid grid-cols-3 items-end gap-2 px-2 pt-2 sm:gap-3 sm:px-6"
    >
      {entries.slice(0, 3).map((entry) => (
        <PodiumPlace entry={entry} key={entry.address} />
      ))}
    </ol>
  );
};

/**
 * Same grid, avatar sizes, text line boxes and steps as the live podium, so
 * the swap to real rows does not move the table below it.
 */
export const LeaderboardPodiumSkeleton = () => (
  <ol
    aria-busy="true"
    aria-hidden
    className="grid grid-cols-3 items-end gap-2 px-2 pt-2 sm:gap-3 sm:px-6"
  >
    {[1, 2, 3].map((rank) => {
      const style = PLACE_STYLES[rank];

      return (
        <li
          className={cn("flex min-w-0 flex-col items-center", style.order)}
          key={`podium-skeleton-${rank}`}
        >
          <div className="flex min-w-0 max-w-full flex-col items-center gap-1.5 px-1">
            <Skeleton className={cn("shrink-0 rounded-avatar", style.avatar)} />
            <span className="text-xs sm:text-sm">
              <Skeleton className="inline-block h-[1em] w-16 rounded align-middle" />
            </span>
            <span className="text-sm">
              <Skeleton className="inline-block h-[1em] w-12 rounded align-middle" />
            </span>
          </div>
          <div
            className={cn(
              "mt-2 w-full rounded-t-control",
              SURFACE_INSET_CLASS,
              style.step
            )}
          />
        </li>
      );
    })}
  </ol>
);

export default memo(LeaderboardPodium);
