import { memo } from "react";
import GroupLink, {
  useGroupLinkViewTransitionSource
} from "@/components/Shared/Group/GroupLink";
import Markup from "@/components/Shared/Markup";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import getMentions from "@/helpers/getMentions";
import { groupViewTransitionName } from "@/helpers/navigation/groupFeedViewTransition";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { GroupFragment } from "@/indexer/generated";
import JoinLeaveButton from "./JoinLeaveButton";

interface SingleGroupProps {
  hideJoinButton?: boolean;
  hideLeaveButton?: boolean;
  isBig?: boolean;
  linkToGroup?: boolean;
  showDescription?: boolean;
  group: GroupFragment;
}

const SingleGroupAvatar = ({
  group,
  isBig
}: {
  group: GroupFragment;
  isBig: boolean;
}) => {
  const isViewTransitionSource = useGroupLinkViewTransitionSource();

  return (
    <AvatarImage
      alt=""
      className={cn(
        isBig ? "size-14" : "size-11",
        "rounded-control border border-border-default object-contain",
        GROUP_ICON_SURFACE_CLASS
      )}
      height={isBig ? 56 : 44}
      loading="lazy"
      src={getAvatar(group, TRANSFORMS.AVATAR_BIG)}
      style={
        isViewTransitionSource
          ? { viewTransitionName: groupViewTransitionName(group.address) }
          : undefined
      }
      width={isBig ? 56 : 44}
    />
  );
};

const SingleGroup = ({
  hideJoinButton = false,
  hideLeaveButton = false,
  isBig = false,
  linkToGroup = true,
  showDescription = false,
  group
}: SingleGroupProps) => {
  // Catalog communities read in the viewer's language, matching the group
  // page header ("Kripto" rather than the on-chain "Crypto").
  const { locale } = useLocale();
  const localizedCopy = resolveSuggestedGroupCopy(group.address, locale);
  const displayName = localizedCopy?.name || group.metadata?.name;
  const displayDescription =
    localizedCopy?.description || group.metadata?.description;
  const avatar = linkToGroup ? (
    <SingleGroupAvatar group={group} isBig={isBig} />
  ) : (
    <AvatarImage
      alt=""
      className={cn(
        isBig ? "size-14" : "size-11",
        "rounded-control border border-border-default object-contain",
        GROUP_ICON_SURFACE_CLASS
      )}
      height={isBig ? 56 : 44}
      loading="lazy"
      src={getAvatar(group, TRANSFORMS.AVATAR_BIG)}
      width={isBig ? 56 : 44}
    />
  );
  const heading = (
    <span className="block truncate font-bold text-text-primary">
      {displayName}
    </span>
  );
  const linkProps = {
    address: group.address,
    className: "min-w-0 outline-none",
    group
  };

  return (
    <div
      className={cn(
        "flex min-h-11 gap-3",
        showDescription && displayDescription ? "items-start" : "items-center"
      )}
    >
      {linkToGroup ? (
        // The name beside it is the link a keyboard or screen reader meets.
        <GroupLink
          {...linkProps}
          aria-hidden
          className="shrink-0 outline-none"
          tabIndex={-1}
        >
          {avatar}
        </GroupLink>
      ) : (
        <div className="shrink-0">{avatar}</div>
      )}
      {/* The description stays outside the link: it can hold links itself. */}
      <div className="min-w-0 flex-1">
        {linkToGroup ? (
          <GroupLink
            {...linkProps}
            aria-label={displayName ?? group.address}
            className="block min-w-0 outline-none"
          >
            {heading}
          </GroupLink>
        ) : (
          heading
        )}
        {showDescription && displayDescription ? (
          <div className="linkify mt-1 line-clamp-3 break-words text-sm text-text-secondary leading-relaxed">
            <Markup mentions={getMentions(displayDescription)}>
              {displayDescription}
            </Markup>
          </div>
        ) : null}
      </div>
      <div className="shrink-0 self-center empty:hidden">
        <JoinLeaveButton
          group={group}
          hideJoinButton={hideJoinButton}
          hideLeaveButton={hideLeaveButton}
          small
        />
      </div>
    </div>
  );
};

export default memo(SingleGroup);
