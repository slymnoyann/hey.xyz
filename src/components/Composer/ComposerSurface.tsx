import ComposerCollapsedTrigger from "@/components/Composer/ComposerCollapsedTrigger";
import ComposerPreviews from "@/components/Composer/ComposerPreviews";
import ComposerReplyThread from "@/components/Composer/ComposerReplyThread";
import ComposerToolbar from "@/components/Composer/ComposerToolbar";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import PremiumLensAccountBalanceAlert from "@/components/Premium/PremiumLensAccountBalanceAlert";
import Card from "@/components/Shared/UI/Card";
import cn from "@/helpers/cn";
import { ComposerEditorProvider, Editor } from "./Editor";

const ComposerSurface = () => {
  const { actions, meta, state } = useComposerContext();
  const isModal = meta.layout === "modal";

  return (
    <div
      className={cn("min-w-0", isModal && "flex min-h-0 flex-1 flex-col")}
      onBlur={
        state.supportsCollapsedComposer ? actions.handleComposerBlur : undefined
      }
      onFocusCapture={
        state.supportsCollapsedComposer
          ? actions.handleComposerFocus
          : undefined
      }
      ref={meta.composerSurfaceRef}
    >
      <Card
        className={cn(
          "relative z-base min-w-0",
          isModal
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : "border-border-default border-b bg-surface-raised dark:border-border-strong",
          meta.className
        )}
      >
        <ComposerEditorProvider
          autoFocus={meta.shouldAutoFocusComposer}
          composerKey={meta.draftKey}
          key={
            state.editingPost ? `edit:${state.editingPost.id}` : meta.draftKey
          }
        >
          <div
            className={cn(
              isModal && "flex min-h-0 flex-1 flex-col overflow-hidden"
            )}
          >
            <ComposerCollapsedTrigger />
            <div
              className={cn(
                state.supportsCollapsedComposer &&
                  !state.isComposerExpanded &&
                  "hidden",
                isModal &&
                  "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 [overflow-anchor:none]"
              )}
              onClick={actions.handleDismissEmojiPicker}
            >
              {state.isComment && state.commentOn ? (
                <ComposerReplyThread post={state.commentOn}>
                  <Editor
                    hideAvatar
                    layout={meta.layout}
                    omitHorizontalPadding
                  />
                </ComposerReplyThread>
              ) : (
                <Editor layout={meta.layout} />
              )}
              <ComposerPreviews />
              {state.showPublishFeeBalanceAlert &&
              state.publishFeeRequiredWei != null ? (
                <PremiumLensAccountBalanceAlert
                  className="mx-4 mb-3 sm:mx-5"
                  nativeBalance={state.nativeBalance}
                  requiredAmountWei={state.publishFeeRequiredWei}
                />
              ) : null}
            </div>
            <ComposerToolbar />
          </div>
        </ComposerEditorProvider>
      </Card>
    </div>
  );
};

export default ComposerSurface;
