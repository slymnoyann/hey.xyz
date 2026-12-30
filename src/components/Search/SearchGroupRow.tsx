import { memo, useId } from "react";
import GroupActivity from "@/components/Search/GroupActivity";
import {
  SEARCH_ROW_BODY_CLASS,
  SEARCH_ROW_CLASS,
  SEARCH_ROW_HEAD_CLASS,
  SEARCH_ROW_NAME_CLASS,
  SEARCH_ROW_TARGET_CLASS,
  SEARCH_ROW_TEXT_CLASS
} from "@/components/Search/searchRow";
import GroupLink from "@/components/Shared/Group/GroupLink";
import JoinLeaveButton from "@/components/Shared/Group/JoinLeaveButton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { GroupFragment } from "@/indexer/generated";

interface SearchGroupRowProps {
  group: GroupFragment;
  /** Its figures are read once it is on screen. */
  isActive: boolean;
  onOpen: () => void;
}

/** One community: its name, how many are in it and how lately they wrote. */
const SearchGroupRow = ({ group, isActive, onOpen }: SearchGroupRowProps) => {
  const { locale, t } = useLocale();
  const nameId = useId();
  // Communities of the catalog read in the reader's own language, as on their page.
  const copy = resolveSuggestedGroupCopy(group.address, locale);
  const name = copy?.name || group.metadata?.name || group.address;
  const description = copy?.description || group.metadata?.description;

  return (
    <li className={SEARCH_ROW_CLASS}>
      <GroupLink
        address={group.address}
        aria-labelledby={nameId}
        className={SEARCH_ROW_TARGET_CLASS}
        data-row-target=""
        draggable={false}
        group={group}
        onClick={() => {
          hapticSelection();
          onOpen();
        }}
      >
        {null}
      </GroupLink>
      <div className={SEARCH_ROW_BODY_CLASS}>
        <AvatarImage
          alt=""
          className={cn(
            "size-11 shrink-0 rounded-control border border-border-default object-contain",
            GROUP_ICON_SURFACE_CLASS
          )}
          height={44}
          loading="lazy"
          src={getAvatar(group, TRANSFORMS.AVATAR_BIG)}
          width={44}
        />
        <div className="min-w-0 flex-1">
          <div className={SEARCH_ROW_HEAD_CLASS}>
            <div className="min-w-0 flex-1" id={nameId}>
              <span
                className={cn(SEARCH_ROW_NAME_CLASS, "block truncate")}
                translate={copy ? undefined : "no"}
              >
                {name}
              </span>
              <GroupActivity group={group} isActive={isActive} />
            </div>
            <JoinLeaveButton
              // As tall as "Follow" on the rows of people.
              className="min-h-9 shrink-0 px-3.5 sm:min-h-10 sm:px-4"
              group={group}
              joinTitle={t("group.join.label")}
              small
            />
          </div>
          {description ? (
            <p className={SEARCH_ROW_TEXT_CLASS}>
              {markdownToPlainText(description)}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
};

export default memo(SearchGroupRow);
