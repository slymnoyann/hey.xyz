import { memo } from "react";
import { CONTEXT_ROW_ICON_CLASS } from "@/components/Post/Type/contextRowStyles";
import GroupLink, {
  useGroupLinkViewTransitionSource
} from "@/components/Shared/Group/GroupLink";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { useHomeKeepAliveVisibleWhen } from "@/context/HomeKeepAliveContext";
import { useProfileKeepAliveVisibleWhen } from "@/context/ProfileKeepAliveContext";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { groupViewTransitionName } from "@/helpers/navigation/groupFeedViewTransition";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { PostGroupInfoFragment } from "@/indexer/generated";

interface PostedInGroupProps {
  group: PostGroupInfoFragment;
}

const PostedInGroupIcon = ({ group }: PostedInGroupProps) => {
  const isViewTransitionSource = useGroupLinkViewTransitionSource();
  const isHomeVisible = useHomeKeepAliveVisibleWhen(isViewTransitionSource);
  const isProfileVisible = useProfileKeepAliveVisibleWhen(
    isViewTransitionSource
  );
  const canShareIcon =
    isViewTransitionSource && isHomeVisible && isProfileVisible;

  return (
    <AvatarImage
      alt=""
      className={cn(
        CONTEXT_ROW_ICON_CLASS,
        "rounded-avatar object-contain",
        GROUP_ICON_SURFACE_CLASS
      )}
      height={14}
      src={getAvatar(group, TRANSFORMS.AVATAR_TINY)}
      style={
        canShareIcon
          ? { viewTransitionName: groupViewTransitionName(group.address) }
          : undefined
      }
      width={14}
    />
  );
};

const PostedInGroup = ({ group }: PostedInGroupProps) => {
  const { locale, t } = useLocale();
  const name =
    resolveSuggestedGroupCopy(group.address, locale)?.name ||
    group.metadata?.name?.trim();

  if (!name) {
    return null;
  }

  const [prefix = "", suffix = ""] = t("post.feed.postedInGroup").split(
    "{name}"
  );
  const prefixText = prefix.trim();
  const suffixText = suffix.trim();
  const ariaLabel = formatTranslation(t("post.feed.postedInGroup"), { name });

  return (
    <GroupLink
      address={group.address}
      aria-label={ariaLabel}
      className="relative inline-flex min-w-0 shrink items-center gap-1.5 leading-tight no-underline outline-hidden before:absolute before:inset-x-0 before:-top-1 before:-bottom-2.5 before:content-[''] hover:[&_b]:underline focus-visible:[&_b]:underline"
      group={group}
      title={name}
    >
      <PostedInGroupIcon group={group} />
      <span className="min-w-0 truncate">
        {prefixText ? `${prefixText} ` : null}
        <b>{name}</b>
        {suffixText ? ` ${suffixText}` : null}
      </span>
    </GroupLink>
  );
};

export default memo(PostedInGroup);
