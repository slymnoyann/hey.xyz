import {
  ChartBarIcon,
  ShoppingBagIcon,
  UserGroupIcon,
  UserPlusIcon
} from "@heroicons/react/24/solid";
import type { ReactNode } from "react";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { TipIcon } from "@/components/Shared/Icons/TipIcon";
import cn from "@/helpers/cn";

export type NotificationKind =
  | "collect"
  | "follow"
  | "like"
  | "membership"
  | "refusal"
  | "repost"
  | "tip"
  | "vote";

const ICON_CLASS = "size-icon-xl md:size-icon-2xl";

/** Drawn as on the post's own buttons, and in their colours. */
const SIGNS: Record<NotificationKind, { icon: ReactNode; tone: string }> = {
  collect: {
    icon: <ShoppingBagIcon className={ICON_CLASS} />,
    tone: "text-action-bookmark"
  },
  follow: {
    icon: <UserPlusIcon className={ICON_CLASS} />,
    tone: "text-action-comment"
  },
  like: {
    icon: <LikeIcon className={ICON_CLASS} solid />,
    tone: "text-action-like"
  },
  membership: {
    icon: <UserGroupIcon className={ICON_CLASS} />,
    tone: "text-action-repost"
  },
  refusal: {
    icon: <UserGroupIcon className={ICON_CLASS} />,
    tone: "text-text-tertiary"
  },
  repost: {
    icon: <RepostIcon className={ICON_CLASS} />,
    tone: "text-action-repost"
  },
  tip: {
    // A coin.
    icon: (
      <span className="flex size-icon-lg items-center justify-center rounded-full bg-hp-gold md:size-icon-xl">
        <TipIcon className="size-icon-xs md:size-icon-sm" />
      </span>
    ),
    tone: "text-warning-900"
  },
  vote: {
    icon: <ChartBarIcon className={ICON_CLASS} />,
    tone: "text-action-share"
  }
};

/**
 * What was done, in the column where a post has its face: a list can be read by
 * these alone. The sentence says the same, so nobody has to know them.
 */
const NotificationSign = ({ kind }: { kind: NotificationKind }) => {
  const { icon, tone } = SIGNS[kind];

  return (
    <span
      aria-hidden
      className={cn("flex h-8 items-center justify-center", tone)}
    >
      {icon}
    </span>
  );
};

export default NotificationSign;
