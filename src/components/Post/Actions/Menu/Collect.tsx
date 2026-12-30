import { MenuItem } from "@headlessui/react";
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLivePostActionState } from "@/hooks/useLivePostActionState";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useCollectPostModalStore } from "@/store/non-persisted/modal/useCollectPostModalStore";

interface CollectProps {
  post: PostFragment;
}

const Collect = ({ post }: CollectProps) => {
  const { t } = useLocale();
  const { setShowCollectPostModal } = useCollectPostModalStore();
  const livePost = useLivePostActionState(post);
  const hasSimpleCollected = livePost.operations?.hasSimpleCollected;

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        umami.track("open_collect_modal");
        setShowCollectPostModal(true, post.slug);
      }}
    >
      <ShoppingBagIcon className="size-icon-sm shrink-0" />
      <div>
        {hasSimpleCollected
          ? t("post.collect.collected")
          : t("post.collect.title")}
      </div>
    </MenuItem>
  );
};

export default Collect;
