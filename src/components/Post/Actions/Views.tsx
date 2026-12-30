import { lazy, Suspense, useState } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  type PostActionChrome,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import { ViewsIcon } from "@/components/Shared/Icons/ViewsIcon";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticPress } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { usePostViewChipState } from "@/hooks/usePostViewCount";
import type { PostFragment } from "@/indexer/generated";

const PostViewsDialog = lazy(() =>
  optionalImport(() => import("@/components/Post/PostViewsDialog"))
);

interface ViewsGlyphProps {
  chrome: PostActionChrome;
  iconClassName: string;
}

const ViewsGlyph = ({ chrome, iconClassName }: ViewsGlyphProps) => (
  <span className={getPostActionChipGlyphFrameClassName(chrome, "neutral")}>
    <ViewsIcon className={iconClassName} />
  </span>
);

interface ViewsProps {
  chrome?: PostActionChrome;
  post: PostFragment;
  showCount: boolean;
}

const Views = ({ chrome = "default", post, showCount }: ViewsProps) => {
  const { t } = useLocale();
  const { count } = usePostViewChipState(post.id);
  const iconClassName = resolvePostActionIconClassName(chrome, showCount);
  const [showDialog, setShowDialog] = useState(false);

  if (showCount) {
    return null;
  }

  return (
    <PostActionControl
      chrome={chrome}
      className={getPostActionChromeToneClassName(chrome, "neutral", false)}
      count={count}
      showInlineCount
    >
      {(countNode) => (
        <>
          <Tooltip content={t("post.actions.views")} placement="top" withDelay>
            <button
              aria-haspopup="dialog"
              aria-label={t("post.actions.views")}
              className={cn(getPostActionChipPillClassName(chrome, count > 0))}
              onClick={(event) => {
                stopEventPropagation(event);
                hapticPress();
                setShowDialog(true);
              }}
              type="button"
            >
              <ViewsGlyph chrome={chrome} iconClassName={iconClassName} />
              {countNode}
            </button>
          </Tooltip>
          <DialogPresence>
            {showDialog ? (
              <Suspense fallback={null}>
                <PostViewsDialog
                  initialViews={count}
                  onClose={() => setShowDialog(false)}
                  post={post}
                  show={showDialog}
                />
              </Suspense>
            ) : null}
          </DialogPresence>
        </>
      )}
    </PostActionControl>
  );
};

export default Views;
