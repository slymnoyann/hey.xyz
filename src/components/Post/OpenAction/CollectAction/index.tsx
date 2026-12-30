import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import humanize from "@/helpers/humanize";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { ICON_TOUCH_TARGET_CLASS } from "@/helpers/touchTargetStyles";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import CollectActionBody from "./CollectActionBody";

interface CollectActionProps {
  post: PostFragment;
}

const CollectAction = ({ post }: CollectActionProps) => {
  const { t } = useLocale();
  const [showCollectModal, setShowCollectModal] = useState(false);
  const collects = sanitizePostStatCount(post.stats?.collects);

  return (
    <div className="flex items-center space-x-1 text-text-secondary">
      <button
        aria-label={t("post.collect.title")}
        className={cn(ICON_TOUCH_TARGET_CLASS, ICON_MUTED_HOVER_CLASS)}
        onClick={() => {
          umami.track("open_collect_modal");
          setShowCollectModal(true);
        }}
        type="button"
      >
        <Tooltip
          content={t("post.collect.count").replace(
            "{count}",
            humanize(collects)
          )}
          placement="top"
          withDelay
        >
          <ShoppingBagIcon className="size-icon-xs sm:size-icon-md" />
        </Tooltip>
      </button>
      {collects > 0 ? (
        <span className="text-sm tabular-nums sm:text-xs">
          {humanize(collects)}
        </span>
      ) : null}
      <Modal
        onClose={() => setShowCollectModal(false)}
        show={showCollectModal}
        title={t("post.collect.title")}
      >
        <CollectActionBody
          post={post}
          setShowCollectModal={setShowCollectModal}
        />
      </Modal>
    </div>
  );
};

export default CollectAction;
