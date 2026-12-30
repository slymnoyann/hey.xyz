import GroupFeedSelector from "@/components/Composer/Actions/GroupFeedSelector";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import { AvatarImage } from "@/components/Shared/UI/Image";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { defineEditorExtension } from "@/helpers/prosekit/extension";
import { htmlFromComposerMarkdown } from "@/helpers/prosekit/markdown";
import { applyTopicTagMarks } from "@/helpers/prosekit/topicTag";
import useComposerReset from "@/hooks/prosekit/useComposerReset";
import useContentChange from "@/hooks/prosekit/useContentChange";
import useFocus from "@/hooks/prosekit/useFocus";
import { usePaste } from "@/hooks/prosekit/usePaste";
import { useLocale } from "@/hooks/useLocale";
import {
  DEFAULT_COMPOSER_KEY,
  usePostStore
} from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import "prosekit/basic/style.css";
import { createEditor } from "prosekit/core";
import { ProseKit, useEditor } from "prosekit/react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef } from "react";
import { useEditorHandle } from "./EditorHandle";
import EditorMenus from "./EditorMenus";

interface ComposerEditorProviderProps {
  autoFocus?: boolean;
  children: ReactNode;
  composerKey: string;
}

export const ComposerEditorProvider = ({
  autoFocus = false,
  children,
  composerKey
}: ComposerEditorProviderProps) => {
  const { contentByComposerKey, postContent } = usePostStore();
  const { t } = useLocale();
  const defaultMarkdownRef = useRef(
    contentByComposerKey[composerKey] ??
      (composerKey === DEFAULT_COMPOSER_KEY ? postContent : "")
  );
  const { state } = useComposerContext();
  const placeholder = state.isComment
    ? t("home.composer.replyPlaceholder")
    : t("home.composer.placeholder");

  const defaultContent = useMemo(() => {
    const markdown = defaultMarkdownRef.current;
    return markdown ? htmlFromComposerMarkdown(markdown) : undefined;
  }, []);

  const editor = useMemo(() => {
    const extension = defineEditorExtension(placeholder);
    return createEditor({ defaultContent, extension });
  }, [defaultContent, placeholder]);

  useFocus(editor, autoFocus);
  useContentChange(editor, composerKey);
  useComposerReset(editor, composerKey);
  usePaste(editor);
  useEditorHandle(editor);

  useEffect(() => {
    if (!defaultContent) {
      return;
    }

    // Restored drafts skip the mark rules: highlight them on mount.
    applyTopicTagMarks(editor);
  }, [defaultContent, editor]);

  return <ProseKit editor={editor}>{children}</ProseKit>;
};

type EditorLayout = "inline" | "modal";

interface EditorProps {
  hideAvatar?: boolean;
  layout?: EditorLayout;
  omitHorizontalPadding?: boolean;
  /** @deprecated Use layout="modal" instead */
  compact?: boolean;
  /** @deprecated Use layout="modal" instead */
  scrollWithPreviews?: boolean;
}

const resolveEditorLayout = ({
  compact = false,
  layout,
  scrollWithPreviews = false
}: EditorProps): EditorLayout => {
  if (layout) {
    return layout;
  }

  if (compact && scrollWithPreviews) {
    return "modal";
  }

  return "inline";
};

const Editor = ({
  compact = false,
  hideAvatar = false,
  layout,
  omitHorizontalPadding = false,
  scrollWithPreviews = false
}: EditorProps) => {
  const { t } = useLocale();
  const editor = useEditor<EditorExtension>();
  const { currentAccount } = useAccountStore();
  const { actions, meta, state } = useComposerContext();
  const resolvedLayout = resolveEditorLayout({
    compact,
    layout,
    scrollWithPreviews
  });
  const isModal = resolvedLayout === "modal";
  const showFeedSelector =
    !state.isComment && !state.quotedPost && !state.editingPost;
  const editorRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editable =
      editorRootRef.current?.querySelector<HTMLElement>("[contenteditable]");
    editable?.setAttribute("enterkeyhint", "send");
  }, [editor]);

  return (
    <div
      className={cn(
        "box-border flex justify-stretch overflow-x-hidden",
        omitHorizontalPadding ? "px-0" : "px-4 sm:px-5",
        isModal
          ? hideAvatar
            ? "min-h-0 shrink-0 pt-0 pb-0"
            : "min-h-[7.5rem] shrink-0 pt-4 pb-0"
          : "size-full overflow-y-auto py-4"
      )}
      ref={editorRootRef}
    >
      {hideAvatar ? null : (
        <AvatarImage
          alt={t("shared.avatarAlt")}
          className="mr-3 size-11 shrink-0 rounded-avatar border border-border-default bg-surface-inset"
          height={44}
          src={getAvatar(currentAccount)}
          width={44}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {showFeedSelector ? (
          <GroupFeedSelector
            onChange={actions.setSelectedFeed}
            selected={meta.selectedFeed}
          />
        ) : null}
        {state.articleTitle ? (
          <h2
            className={cn(
              "font-semibold text-lg text-text-primary leading-snug",
              showFeedSelector ? "mt-2" : "mt-[8.5px]"
            )}
          >
            {state.articleTitle}
          </h2>
        ) : null}
        <EditorMenus />
        <div
          className={cn(
            "relative box-border max-h-[min(40dvh,40vh)] overflow-y-auto overflow-x-hidden text-lg leading-snug outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&_.ProseMirror]:outline-none",
            isModal ? "min-h-[1.25em]" : "min-h-[80px] flex-1",
            state.articleTitle || showFeedSelector ? "mt-1" : "mt-[8.5px]"
          )}
          ref={editor.mount}
        />
      </div>
    </div>
  );
};

export default Editor;
