import { CalendarIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo, useState } from "react";
import MetaDetails from "@/components/Account/MetaDetails";
import { PROFILE_DETAILS_CLASS } from "@/components/Account/profileLayout";
import JoinLeaveButton from "@/components/Shared/Group/JoinLeaveButton";
import Markup from "@/components/Shared/Markup";
import { AvatarImage } from "@/components/Shared/UI/Image";
import LightBox from "@/components/Shared/UI/LightBox";
import { H3 } from "@/components/Shared/UI/Typography";
import { TRANSFORMS } from "@/data/constants";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import getMentions from "@/helpers/getMentions";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import isSameAddress from "@/helpers/isSameAddress";
import { groupViewTransitionName } from "@/helpers/navigation/groupFeedViewTransition";
import { profileActionPillClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { GroupFragment } from "@/indexer/generated";
import { PageSize, useAdminsForQuery } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useGroupLinkStore } from "@/store/non-persisted/navigation/useGroupLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import AdminCount from "./Admins";
import MembersCount from "./MembersCount";
import GroupMenu from "./Menu";
import OwnerCount from "./OwnerCount";
import RequestsCount from "./Requests";
import GroupShare from "./Share";

interface DetailsProps {
  group: GroupFragment;
}

const Details = ({ group }: DetailsProps) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { openComposeModal } = useNewPostModalStore();
  const viewTransitionGroupAddress =
    useGroupLinkStore().viewTransitionGroupAddress;
  const [showLightBox, setShowLightBox] = useState<boolean>(false);
  const groupAvatarTransitionName =
    viewTransitionGroupAddress === group.address.toLowerCase()
      ? groupViewTransitionName(group.address)
      : undefined;
  const localizedCopy = resolveSuggestedGroupCopy(group.address, locale);
  const displayName =
    localizedCopy?.name || group.metadata?.name || group.address;
  const displayDescription =
    localizedCopy?.description || group.metadata?.description || "";
  const createdLabel = group.timestamp
    ? t("group.created").replace(
        "{date}",
        formatLocalizedDateTime(group.timestamp, "accountJoined")
      )
    : null;

  const { data: admins } = useAdminsForQuery({
    skip: !currentAccount?.address || !group.address,
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  const { isOwner, canManageMembers } = useMemo(() => {
    const owner = isSameAddress(group.owner, currentAccount?.address);
    const isGroupAdmin = Boolean(
      admins?.adminsFor.items.some((item) =>
        isSameAddress(item.account.address, currentAccount?.address)
      )
    );

    return {
      canManageMembers: owner || isGroupAdmin,
      isOwner: owner
    };
  }, [admins?.adminsFor.items, currentAccount?.address, group.owner]);

  const canCompose = Boolean(
    currentAccount &&
      group.feed?.address &&
      !group.operations?.isBanned &&
      group.operations?.isMember
  );

  const handleCompose = useCallback(() => {
    const feed = group.feed?.address;

    if (!feed) {
      return;
    }

    umami.track("open_composer");
    hapticSelection();
    openComposeModal({ feed, group: group.address });
  }, [group.address, group.feed?.address, openComposeModal]);

  const handleShowLightBox = useCallback(() => {
    hapticSelection();
    setShowLightBox(true);
  }, []);

  const handleCloseLightBox = useCallback(() => {
    setShowLightBox(false);
  }, []);

  return (
    <div className={`${PROFILE_DETAILS_CLASS} space-y-3`}>
      <div className="flex items-end justify-between gap-3">
        <div className="relative -mt-24 size-32 shrink-0 sm:-mt-24 sm:size-36">
          <button
            aria-label={displayName}
            className="rounded-control outline-none focus-visible:bg-surface-hover"
            onClick={handleShowLightBox}
            type="button"
          >
            <AvatarImage
              alt=""
              className="size-32 rounded-control border border-border-default bg-surface-group-icon object-contain p-2 ring-3 ring-surface-raised sm:size-36 dark:ring-surface-canvas"
              height={128}
              src={getAvatar(group, TRANSFORMS.AVATAR_BIG)}
              style={
                groupAvatarTransitionName
                  ? { viewTransitionName: groupAvatarTransitionName }
                  : undefined
              }
              width={128}
            />
          </button>
          <LightBox
            images={[getAvatar(group, TRANSFORMS.EXPANDED_AVATAR)]}
            onClose={handleCloseLightBox}
            show={showLightBox}
          />
        </div>
        <div className="mt-4 mb-0.5 flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {canCompose ? (
            <button
              aria-label={t("navbar.createPost")}
              className={cn(
                profileActionPillClassName,
                FOCUS_RING_CLASS,
                "inline-flex items-center gap-1.5 border border-transparent bg-brand-600 font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-700"
              )}
              onClick={handleCompose}
              type="button"
            >
              <PencilSquareIcon aria-hidden className="size-icon-sm shrink-0" />
              {/*
                Icon only on the narrowest phones: beside the 128px logo the
                label pushed the share button onto a line of its own.
              */}
              <span className="max-[400px]:sr-only">
                {t("navbar.createPost")}
              </span>
            </button>
          ) : null}
          {canManageMembers ? <GroupMenu group={group} /> : null}
          <JoinLeaveButton
            className={profileActionPillClassName}
            group={group}
          />
          <GroupShare group={group} />
        </div>
      </div>
      <H3 as="h1" className="truncate font-bold leading-tight">
        {displayName}
      </H3>
      {displayDescription ? (
        <div className="markup linkify mr-0 break-words text-text-primary sm:mr-10">
          <Markup mentions={getMentions(displayDescription)}>
            {displayDescription}
          </Markup>
        </div>
      ) : null}
      {createdLabel ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <MetaDetails icon={<CalendarIcon aria-hidden />}>
            {createdLabel}
          </MetaDetails>
        </div>
      ) : null}
      {/* The links' own padding, as in Followerings: the numbers line up with
          the text above them. */}
      <div className="-mx-0.5 flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1.5">
        <span className="shrink-0">
          <MembersCount group={group} />
        </span>
        <span className="shrink-0">
          <AdminCount group={group} />
        </span>
        <span className="min-w-0">
          <OwnerCount group={group} />
        </span>
        {isOwner ? (
          <span className="shrink-0">
            <RequestsCount groupAddress={group.address} />
          </span>
        ) : null}
      </div>
    </div>
  );
};

export default Details;
