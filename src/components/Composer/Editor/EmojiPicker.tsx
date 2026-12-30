import { useEditor } from "prosekit/react";
import {
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopover
} from "prosekit/react/autocomplete";
import { useState } from "react";
import { EditorRegex } from "@/data/regex";
import cn from "@/helpers/cn";
import { EMOJI_FONT_CLASSNAME } from "@/helpers/emojis/emojiConstants";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import useEmojis, {
  EMOJI_COMPOSER_AUTOCOMPLETE_LIMIT
} from "@/hooks/prosekit/useEmojis";
import type { Emoji } from "@/types/misc";

interface EmojiItemProps {
  emoji: Emoji;
  onSelect: VoidFunction;
}

const EmojiItem = ({ emoji, onSelect }: EmojiItemProps) => {
  return (
    <AutocompleteItem
      className="focusable-dropdown-item m-1 block cursor-pointer rounded-control p-2 outline-hidden"
      onSelect={onSelect}
    >
      <div className="flex items-center space-x-2">
        {emoji.url ? (
          <img
            alt={emoji.description}
            className="size-5 object-contain"
            draggable={false}
            height={20}
            src={emoji.url}
            width={20}
          />
        ) : (
          <span className={cn("text-lg", EMOJI_FONT_CLASSNAME)}>
            {emoji.emoji}
          </span>
        )}
        <span className="text-sm">{emoji.description}</span>
      </div>
    </AutocompleteItem>
  );
};

const EmojiPicker = () => {
  const editor = useEditor<EditorExtension>();
  const [query, setQuery] = useState("");
  const shouldLoadEmojis = query.length > 0;
  const { emojis } = useEmojis({
    enabled: shouldLoadEmojis,
    limit: EMOJI_COMPOSER_AUTOCOMPLETE_LIMIT,
    query,
    source: "shortcodes"
  });

  const handleInsert = (emoji: Emoji) => {
    if (emoji.url) {
      editor.commands.insertCustomEmoji({
        alias: emoji.aliases[0] ?? emoji.emoji.replace(/^:|:$/g, ""),
        alt: emoji.description,
        src: emoji.url
      });
      return;
    }

    editor.commands.insertText({ text: emoji.emoji });
  };

  return (
    <AutocompletePopover
      className={cn(
        "z-local w-52 select-none rounded-control border border-border-default",
        SURFACE_FLOAT_DROPDOWN_CLASS,
        !emojis.length && "hidden"
      )}
      offset={10}
      onQueryChange={setQuery}
      regex={EditorRegex.emoji}
    >
      <AutocompleteList filter={null}>
        {emojis.map((emoji) => (
          <EmojiItem
            emoji={emoji}
            key={emoji.emoji}
            onSelect={() => handleInsert(emoji)}
          />
        ))}
      </AutocompleteList>
    </AutocompletePopover>
  );
};

export default EmojiPicker;
