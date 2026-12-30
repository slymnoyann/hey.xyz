import { CheckIcon } from "@heroicons/react/24/solid";
import { memo } from "react";
import {
  resolveCommunityCoverUrl,
  resolveCommunityDisplayName
} from "@/components/Shared/Group/CommunityCoverListItem";
import GroupLink, {
  useGroupLinkViewTransitionSource
} from "@/components/Shared/Group/GroupLink";
import JoinWithRulesCheck from "@/components/Shared/Group/JoinWithRulesCheck";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { useHomeKeepAliveVisibleWhen } from "@/context/HomeKeepAliveContext";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { groupViewTransitionName } from "@/helpers/navigation/groupFeedViewTransition";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { GroupFragment } from "@/indexer/generated";

interface SuggestedGroupCardProps {
  address: string;
  className?: string;
  group: GroupFragment | null;
  onJoined: () => void;
}

const SuggestedGroupCardIcon = ({
  address,
  group
}: Pick<SuggestedGroupCardProps, "address" | "group">) => {
  const isViewTransitionSource = useGroupLinkViewTransitionSource();
  const isHomeVisible = useHomeKeepAliveVisibleWhen(isViewTransitionSource);
  const canShareIcon = isViewTransitionSource && isHomeVisible;

  if (!group) {
    return (
      <div
        aria-hidden
        className={`absolute bottom-2 left-2 z-raised flex size-11 items-center justify-center rounded-full font-semibold text-text-primary text-xs shadow-elevated ring-2 ring-black/25 dark:ring-black/50 ${GROUP_ICON_SURFACE_CLASS}`}
        style={
          canShareIcon
            ? { viewTransitionName: groupViewTransitionName(address) }
            : undefined
        }
      >
        {address.slice(2, 4).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={`absolute bottom-2 left-2 z-raised flex size-11 items-center justify-center overflow-hidden rounded-full p-1 shadow-elevated ring-2 ring-black/25 dark:ring-black/50 ${GROUP_ICON_SURFACE_CLASS}`}
      style={
        canShareIcon
          ? { viewTransitionName: groupViewTransitionName(address) }
          : undefined
      }
    >
      <AvatarImage
        alt=""
        className="size-full object-contain"
        height={36}
        loading="lazy"
        src={getAvatar(group, TRANSFORMS.AVATAR_SMALL)}
        width={36}
      />
    </div>
  );
};

const SuggestedGroupCard = ({
  address,
  className = "",
  group,
  onJoined
}: SuggestedGroupCardProps) => {
  const { locale, t } = useLocale();
  const name = resolveCommunityDisplayName(address, group, undefined, locale);
  const coverUrl = resolveCommunityCoverUrl(group);
  const isMember = Boolean(group?.operations?.isMember);
  const hasRequestedMembership = Boolean(
    group?.operations?.hasRequestedMembership
  );
  const statusLabel = isMember
    ? t("group.join.joined")
    : hasRequestedMembership
      ? t("group.join.requestSent")
      : null;

  const renderAction = () => {
    if (statusLabel) {
      return null;
    }

    if (!group) {
      return (
        <GroupLink
          address={address}
          className={cn(
            "inline-flex min-h-9 w-full items-center justify-center rounded-full border border-brand-600 sm:min-h-11",
            "bg-brand-600 px-3 font-semibold text-sm text-white",
            "transition-colors duration-150 ease-standard hover:border-brand-700 hover:bg-brand-700",
            "active:scale-[0.97] motion-reduce:active:scale-100",
            "duration-150 ease-standard"
          )}
        >
          {t("group.join.label")}
        </GroupLink>
      );
    }

    return (
      <JoinWithRulesCheck
        className="w-full"
        group={group}
        onSuccess={onJoined}
        outline={false}
        small
        title={t("group.join.label")}
      />
    );
  };

  return (
    <li
      className={cn(
        "flex w-[140px] shrink-0 snap-start list-none flex-col md:w-[156px] lg:w-[168px]",
        className
      )}
    >
      <GroupLink
        address={address}
        className={cn(
          "flex min-w-0 flex-col rounded-control",
          FOCUS_RING_CLASS
        )}
        group={group}
      >
        <div
          className={cn(
            "relative aspect-square w-full overflow-hidden",
            SURFACE_WELL_CLASS
          )}
        >
          <img
            alt=""
            aria-hidden
            className="size-full object-cover dark:brightness-90"
            loading="lazy"
            src={coverUrl}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent"
          />
          <SuggestedGroupCardIcon address={address} group={group} />
        </div>
        <div className="mt-2 truncate text-left font-bold text-base text-text-primary leading-snug">
          {name}
        </div>
        {statusLabel ? (
          <p className="mt-0.5 flex items-center gap-1 text-sm text-text-secondary">
            {isMember ? (
              <CheckIcon aria-hidden className="size-icon-xs shrink-0" />
            ) : null}
            {statusLabel}
          </p>
        ) : null}
      </GroupLink>
      {statusLabel ? null : (
        <div className="mt-1.5 w-full" onClick={stopEventPropagation}>
          {renderAction()}
        </div>
      )}
    </li>
  );
};

export default memo(SuggestedGroupCard);
