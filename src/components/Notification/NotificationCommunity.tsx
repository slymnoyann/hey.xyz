import GroupLink from "@/components/Shared/Group/GroupLink";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import formatAddress from "@/helpers/formatAddress";
import getAvatar from "@/helpers/getAvatar";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { GroupLiteFragment } from "@/indexer/generated";

interface NotificationCommunityProps {
  group: GroupLiteFragment;
}

/** A community where a row has a face. */
const NotificationCommunity = ({ group }: NotificationCommunityProps) => (
  <GroupLink
    address={group.address}
    aria-hidden
    className="flex rounded-control outline-none"
    group={group}
    onClick={stopEventPropagation}
    tabIndex={-1}
  >
    <AvatarImage
      alt=""
      className={cn(
        "size-8 rounded-icon border border-border-default object-contain",
        GROUP_ICON_SURFACE_CLASS
      )}
      height={32}
      loading="lazy"
      src={getAvatar(group, TRANSFORMS.AVATAR_BIG)}
      width={32}
    />
  </GroupLink>
);

/** Its name after the sentence, as this reader's language knows it. */
export const NotificationCommunityName = ({
  group
}: NotificationCommunityProps) => {
  const { locale } = useLocale();
  const name =
    resolveSuggestedGroupCopy(group.address, locale)?.name ||
    group.metadata?.name ||
    formatAddress(group.address);

  return (
    <>
      {" · "}
      <GroupLink
        address={group.address}
        className="font-bold text-text-primary outline-hidden hover:underline focus-visible:underline"
        group={group}
        onClick={stopEventPropagation}
      >
        {name}
      </GroupLink>
    </>
  );
};

export default NotificationCommunity;
