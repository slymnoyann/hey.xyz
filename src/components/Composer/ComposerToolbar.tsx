import type { KeyboardEvent } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Attachment from "@/components/Composer/Actions/Attachment";
import Gif from "@/components/Composer/Actions/Gif";
import PollSettings from "@/components/Composer/Actions/PollSettings";
import PostOptionsPicker from "@/components/Composer/Actions/PostOptionsPicker";
import StockPicker from "@/components/Composer/Actions/StockPicker";
import ComposerCharacterCount from "@/components/Composer/ComposerCharacterCount";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName,
  composerToolbarDividerClassName,
  composerToolbarRowClassName,
  composerToolbarShellClassName,
  composerToolbarSubmitClassName
} from "@/components/Composer/composerToolbarStyles";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import EmojiPicker from "@/components/Shared/EmojiPicker";
import Button from "@/components/Shared/UI/Button";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import {
  isOnchainGmComposerDestination,
  ONCHAIN_GM_ALLOWED_GROUP_ADDRESS
} from "@/helpers/composerFeedDestination";
import { getCustomEmojiByShortcode } from "@/helpers/emojis/customEmojis";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { useGroupQuery } from "@/indexer/generated";
import {
  type ComposerInitialTool,
  useNewPostModalStore
} from "@/store/non-persisted/modal/useNewPostModalStore";
import { useEditorContext } from "./Editor";
import FormatToolbar from "./Editor/FormatToolbar";

const ComposerToolbar = () => {
  const { t } = useLocale();
  const editor = useEditorContext();
  const { actions, meta, state } = useComposerContext();
  const { consumeInitialTool, initialTool } = useNewPostModalStore();
  const [pendingTool, setPendingTool] = useState<ComposerInitialTool | null>(
    null
  );
  const [showMobileFormat, setShowMobileFormat] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const destinationHintId = useId();

  // Consume one-shot tool handoff when launched from HomeComposePrompt icons.
  useEffect(() => {
    if (!initialTool) {
      return;
    }

    const tool = consumeInitialTool();

    if (!tool) {
      return;
    }

    if (tool === "emoji") {
      actions.setShowEmojiPicker(true);
      return;
    }

    setPendingTool(tool);
  }, [actions, consumeInitialTool, initialTool]);

  const clearPendingTool = useCallback(() => {
    setPendingTool(null);
  }, []);

  // Rules stay create-only; article/special metadata stays editable on update.
  const showPostOptions = !state.editingPost;
  const showPostTypeActions = !state.isComment;
  const showSpecialMetadata = showPostTypeActions;
  const showPoll = showPostOptions && !state.isComment;
  const showStock = !state.isComment;
  const destinationFeed = meta.selectedFeed || meta.feed;

  const { data: onchainGmGroupData } = useGroupQuery({
    skip: !showPostTypeActions || Boolean(state.editingPost),
    variables: { request: { group: ONCHAIN_GM_ALLOWED_GROUP_ADDRESS } }
  });

  const showOnchainGm =
    showPostOptions &&
    showPostTypeActions &&
    isOnchainGmComposerDestination({
      allowedGroupFeedAddress: onchainGmGroupData?.group?.feed?.address,
      destinationFeed
    });

  // WAI-ARIA toolbar roving keyboard navigation (ArrowLeft / ArrowRight / Home / End).
  const handleToolbarKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (
        event.key !== "ArrowLeft" &&
        event.key !== "ArrowRight" &&
        event.key !== "Home" &&
        event.key !== "End"
      ) {
        return;
      }

      const container = toolbarRef.current;

      if (!container) {
        return;
      }

      const buttons = Array.from(
        container.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")
      ).filter((button) => button.offsetParent !== null);

      const currentIndex = buttons.indexOf(
        document.activeElement as HTMLButtonElement
      );

      if (currentIndex === -1 || buttons.length === 0) {
        return;
      }

      event.preventDefault();

      if (event.key === "Home") {
        buttons[0]?.focus();
        return;
      }

      if (event.key === "End") {
        buttons[buttons.length - 1]?.focus();
        return;
      }

      const delta = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex =
        (currentIndex + delta + buttons.length) % buttons.length;
      buttons[nextIndex]?.focus();
    },
    []
  );

  const showInlineDestinationHint =
    state.needsFeedDestination && state.characterCount > 0;

  return (
    <div
      className={composerToolbarShellClassName}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={actions.handleToolbarPointerDown}
    >
      {showMobileFormat ? (
        <div className="mb-1.5 flex items-center justify-between border-border-default border-b pb-1.5 sm:hidden">
          <FormatToolbar />
        </div>
      ) : null}

      {showInlineDestinationHint ? (
        <p
          className="mb-1.5 text-text-secondary text-xs"
          id={destinationHintId}
        >
          {t("home.composer.postToHint")}
        </p>
      ) : null}

      <div className="flex w-full min-w-0 items-center gap-1 sm:gap-2">
        <div
          aria-label={t("home.composer.toolbarAria")}
          className={cn(
            composerToolbarRowClassName,
            state.isComment && "sm:pl-0"
          )}
          onKeyDown={handleToolbarKeyDown}
          ref={toolbarRef}
          role="toolbar"
        >
          <Attachment
            autoOpen={pendingTool === "media"}
            onAutoOpenHandled={clearPendingTool}
          />
          <EmojiPicker
            setEmoji={(emoji: string) => {
              const customEmoji = getCustomEmojiByShortcode(emoji);

              if (customEmoji?.url) {
                editor?.insertCustomEmoji({
                  alias: customEmoji.aliases[0] ?? "emoji",
                  alt: customEmoji.description,
                  src: customEmoji.url
                });
                return;
              }

              editor?.insertText(emoji);
            }}
            setShowEmojiPicker={actions.setShowEmojiPicker}
            showEmojiPicker={state.showEmojiPicker}
          />
          <Gif
            autoOpen={pendingTool === "gif"}
            onAutoOpenHandled={clearPendingTool}
            setGifAttachment={actions.setGifAttachment}
          />
          <div aria-hidden className={composerToolbarDividerClassName} />
          <PostOptionsPicker
            autoOpen={pendingTool === "options"}
            onAutoOpenHandled={clearPendingTool}
            showOnchainGm={showOnchainGm}
            showRules={showPostOptions}
            showSpecialMetadata={showSpecialMetadata}
          />
          {showPoll ? (
            <PollSettings
              autoOpen={pendingTool === "poll"}
              onAutoOpenHandled={clearPendingTool}
            />
          ) : null}
          {showStock ? (
            <StockPicker
              autoOpen={pendingTool === "stock"}
              onAutoOpenHandled={clearPendingTool}
            />
          ) : null}

          <Tooltip
            content={t("home.composer.format.toggle")}
            placement="top"
            withDelay
          >
            <button
              aria-expanded={showMobileFormat}
              aria-label={t("home.composer.format.toggle")}
              className={cn(
                composerToolbarActionClassName,
                "font-semibold text-sm sm:hidden",
                showMobileFormat && composerToolbarActionActiveClassName
              )}
              onClick={() => {
                hapticSelection();
                setShowMobileFormat((value) => !value);
              }}
              onMouseDown={(event) => event.preventDefault()}
              type="button"
            >
              Aa
            </button>
          </Tooltip>

          <div
            aria-hidden
            className={cn(composerToolbarDividerClassName, "hidden sm:block")}
          />
          <div className="hidden shrink-0 sm:flex">
            <FormatToolbar />
          </div>
        </div>
        <div className={composerToolbarSubmitClassName}>
          <ComposerCharacterCount count={state.characterCount} />
          <Tooltip
            content={
              state.needsFeedDestination ? t("home.composer.postToHint") : null
            }
            placement="top"
          >
            <span className="inline-flex">
              <Button
                aria-describedby={
                  showInlineDestinationHint ? destinationHintId : undefined
                }
                aria-label={
                  state.isSubmitting
                    ? state.editingPost
                      ? t("home.composer.update")
                      : state.isComment
                        ? t("post.publish.stagePublishingComment")
                        : state.quotedPost
                          ? t("post.publish.stagePublishingQuote")
                          : t("post.publish.stagePublishing")
                    : undefined
                }
                className={cn(
                  "min-h-10 min-w-[4.75rem] justify-center sm:min-w-[5.5rem]",
                  "disabled:border-border-default disabled:bg-surface-inset disabled:text-text-secondary disabled:opacity-100"
                )}
                disabled={state.isPostDisabled}
                loading={state.isSubmitting}
                onClick={() => {
                  hapticSuccess();
                  actions.handleCreatePost();
                }}
              >
                {state.editingPost
                  ? t("home.composer.update")
                  : state.isComment
                    ? t("home.composer.reply")
                    : state.quotedPost
                      ? t("home.composer.quote")
                      : t("home.composer.post")}
              </Button>
            </span>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default ComposerToolbar;
