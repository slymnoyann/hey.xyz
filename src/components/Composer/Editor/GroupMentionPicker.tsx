import { UserGroupIcon, UsersIcon } from "@heroicons/react/24/solid";
import { useEditor } from "prosekit/react";
import {
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopover
} from "prosekit/react/autocomplete";
import { useState } from "react";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { EditorRegex } from "@/data/regex";
import sanitizeDStorageUrl from "@/helpers//sanitizeDStorageUrl";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import type { MentionGroup } from "@/hooks/prosekit/useGroupMentionQuery";
import useGroupMentionQuery from "@/hooks/prosekit/useGroupMentionQuery";
import { useLocale } from "@/hooks/useLocale";

interface MentionGroupItemProps {
  onSelect: VoidFunction;
  group: MentionGroup;
}

const MentionGroupItem = ({ onSelect, group }: MentionGroupItemProps) => {
  const { t } = useLocale();

  return (
    <div className="m-0 p-0">
      <AutocompleteItem
        className="focusable-dropdown-item m-1.5 flex cursor-pointer items-center space-x-2 rounded-control px-3 py-1 text-text-primary"
        onSelect={onSelect}
        value={group.address}
      >
        {group.icon ? (
          <AvatarImage
            alt=""
            className={cn(
              "aspect-square size-7 rounded-control border border-border-default object-contain",
              GROUP_ICON_SURFACE_CLASS
            )}
            height="28"
            src={sanitizeDStorageUrl(group.icon)}
            width="28"
          />
        ) : (
          <div className="flex aspect-square h-7 items-center justify-center rounded-full border border-border-default bg-surface-inset text-text-primary">
            <UserGroupIcon className="size-icon-lg" />
          </div>
        )}
        <div className="flex w-full flex-col truncate">
          <div className="flex items-center justify-between gap-1">
            <div className="font-bold">
              {group.name || t("home.composer.unnamedGroup")}
            </div>
            {group.member && (
              <UsersIcon className="size-icon-sm text-text-secondary" />
            )}
          </div>
        </div>
      </AutocompleteItem>
    </div>
  );
};

const GroupMentionPicker = () => {
  const editor = useEditor<EditorExtension>();
  const [queryString, setQueryString] = useState<string>("");
  const results = useGroupMentionQuery(queryString);

  const handleGroupInsert = (group: MentionGroup) => {
    editor.commands.insertMention({
      id: group.address,
      kind: "group",
      value: group.name || group.address
    });
    editor.commands.insertText({ text: " " });
  };

  return (
    <AutocompletePopover
      className={cn(
        "z-local block w-52 rounded-control border border-border-default p-0",
        SURFACE_FLOAT_DROPDOWN_CLASS,
        !results.length && "hidden"
      )}
      offset={10}
      onQueryChange={setQueryString}
      regex={EditorRegex.groupMention}
    >
      <AutocompleteList
        className="divide-y divide-border-default"
        filter={null}
      >
        {results.map((group) => (
          <MentionGroupItem
            group={group}
            key={group.address}
            onSelect={() => handleGroupInsert(group)}
          />
        ))}
      </AutocompleteList>
    </AutocompletePopover>
  );
};

export default GroupMentionPicker;
