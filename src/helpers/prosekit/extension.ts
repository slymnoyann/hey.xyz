import {
  defineBaseCommands,
  defineBaseKeymap,
  defineCommands,
  defineDOMEventHandler,
  defineHistory,
  defineKeymap,
  defineNodeSpec,
  union
} from "prosekit/core";
import { defineBold } from "prosekit/extensions/bold";
import { defineDoc } from "prosekit/extensions/doc";
import { defineHardBreak } from "prosekit/extensions/hard-break";
import { defineItalic } from "prosekit/extensions/italic";
import { defineLinkMarkRule, defineLinkSpec } from "prosekit/extensions/link";
import type { MentionAttrs } from "prosekit/extensions/mention";
import { defineMentionCommands } from "prosekit/extensions/mention";
import { defineModClickPrevention } from "prosekit/extensions/mod-click-prevention";
import { defineParagraph } from "prosekit/extensions/paragraph";
import { definePlaceholder } from "prosekit/extensions/placeholder";
import { defineStrike } from "prosekit/extensions/strike";
import { defineText } from "prosekit/extensions/text";
import { defineVirtualSelection } from "prosekit/extensions/virtual-selection";
import { AllSelection } from "prosekit/pm/state";
import { LENS_NAMESPACE } from "@/data/constants";
import { defineTopicTag } from "@/helpers/prosekit/topicTag";

interface CustomEmojiAttrs {
  alias: string;
  alt: string;
  src: string;
}

const defineAutoLink = () => {
  return union([defineLinkSpec(), defineLinkMarkRule()]);
};

const defineMentionSpec = () => {
  return defineNodeSpec({
    atom: true,
    attrs: { id: {}, kind: { default: "" }, value: {} },
    group: "inline",
    inline: true,
    name: "mention",
    parseDOM: [
      {
        getAttrs: (dom): MentionAttrs => {
          const el = dom as HTMLElement;
          const id = el.getAttribute("data-id") || "";
          const kind = el.getAttribute("data-mention") || "";
          const value =
            el.getAttribute("data-value") ||
            el.textContent?.replace(/^@(?:lens\/)?/g, "") ||
            "";
          return { id, kind, value };
        },
        tag: "span[data-mention]"
      }
    ],
    toDOM(node) {
      const attrs = node.attrs as MentionAttrs;
      const value = attrs.value.toString();

      const children =
        attrs.kind === "group"
          ? [
              ["span", "#"],
              ["span", value]
            ]
          : attrs.kind === "account"
            ? [
                ["span", "@"],
                ["span", { class: "hidden" }, LENS_NAMESPACE],
                ["span", value]
              ]
            : [["span", value]];

      return [
        "span",
        {
          "data-id": attrs.id.toString(),
          "data-mention": attrs.kind.toString(),
          "data-value": value
        },
        ...children
      ];
    }
  });
};

const defineMention = () => {
  return union([defineMentionSpec(), defineMentionCommands()]);
};

const defineCustomEmojiSpec = () => {
  return defineNodeSpec({
    atom: true,
    attrs: {
      alias: {},
      alt: { default: "" },
      src: {}
    },
    group: "inline",
    inline: true,
    leafText: (node) => `:${String(node.attrs.alias)}:`,
    name: "customEmoji",
    parseDOM: [
      {
        getAttrs: (dom): CustomEmojiAttrs => {
          const el = dom as HTMLElement;
          const img = el.tagName === "IMG" ? el : el.querySelector("img");

          return {
            alias:
              el.getAttribute("data-custom-emoji") ||
              img?.getAttribute("data-custom-emoji") ||
              "",
            alt: img?.getAttribute("alt") || el.getAttribute("alt") || "",
            src: img?.getAttribute("src") || el.getAttribute("src") || ""
          };
        },
        // Prefer span wrapper; keep bare img for older drafts.
        tag: "span[data-custom-emoji]"
      },
      {
        getAttrs: (dom): CustomEmojiAttrs => {
          const el = dom as HTMLElement;
          return {
            alias: el.getAttribute("data-custom-emoji") || "",
            alt: el.getAttribute("alt") || "",
            src: el.getAttribute("src") || ""
          };
        },
        tag: "img[data-custom-emoji]"
      }
    ],
    toDOM(node) {
      const attrs = node.attrs as CustomEmojiAttrs;
      const alias = String(attrs.alias);
      const alt = String(attrs.alt || alias);
      const src = String(attrs.src);

      return [
        "span",
        {
          class: "inline-flex align-middle",
          contenteditable: "false",
          "data-custom-emoji": alias
        },
        [
          "img",
          {
            alt,
            class:
              "inline-block size-[1.25em] max-w-none align-[-0.2em] object-contain",
            draggable: "false",
            src
          }
        ]
      ];
    }
  });
};

const defineCustomEmojiCommands = () => {
  return defineCommands({
    insertCustomEmoji: (attrs: CustomEmojiAttrs) => {
      return (state, dispatch, view) => {
        const type = state.schema.nodes.customEmoji;

        if (!type) {
          return false;
        }

        const node = type.create({
          alias: attrs.alias,
          alt: attrs.alt || attrs.alias,
          src: attrs.src
        });
        const tr = state.tr.replaceSelectionWith(node, false).scrollIntoView();

        dispatch?.(tr);
        view?.focus();
        return true;
      };
    }
  });
};

const defineCustomEmoji = () => {
  return union([defineCustomEmojiSpec(), defineCustomEmojiCommands()]);
};

/** Cmd/Ctrl+A selects the whole document, not only the current paragraph. */
const defineSelectAllShortcut = () =>
  defineDOMEventHandler("keydown", (view, event) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "a") {
      return false;
    }

    if (event.altKey || event.shiftKey) {
      return false;
    }

    event.preventDefault();
    const { dispatch, state } = view;
    dispatch(
      state.tr.setSelection(new AllSelection(state.doc)).scrollIntoView()
    );
    return true;
  });

/**
 * ProseMirror claims every Escape, so the dialog around the editor never saw
 * it. An open suggestion list still closes first (its keymap runs earlier);
 * otherwise the key is passed on to the page.
 */
const defineEscapePassthrough = () =>
  defineKeymap({
    Escape: (_state, _dispatch, view) => {
      const parent = view?.dom.parentElement;

      if (!parent || view?.composing) {
        return false;
      }

      queueMicrotask(() => {
        parent.dispatchEvent(
          new KeyboardEvent("keydown", {
            bubbles: true,
            cancelable: true,
            code: "Escape",
            key: "Escape"
          })
        );
      });
      return true;
    }
  });

export const defineEditorExtension = (placeholder = "What's new?") => {
  return union([
    defineDoc(),
    defineText(),
    defineParagraph(),
    defineHardBreak(),
    defineHistory(),
    defineBaseKeymap(),
    defineSelectAllShortcut(),
    defineEscapePassthrough(),
    defineBaseCommands(),
    defineItalic(),
    defineBold(),
    defineStrike(),
    defineAutoLink(),
    defineVirtualSelection(),
    defineMention(),
    defineTopicTag(),
    defineCustomEmoji(),
    defineModClickPrevention(),
    definePlaceholder({ placeholder, strategy: "doc" })
  ]);
};

export type EditorExtension = ReturnType<typeof defineEditorExtension>;
