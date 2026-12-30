import { MenuItem } from "@headlessui/react";
import { TrashIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useDeletePostAlertStore } from "@/store/non-persisted/alert/useDeletePostAlertStore";

interface DeleteProps {
  post: PostFragment;
}

const Delete = ({ post }: DeleteProps) => {
  const { t } = useLocale();
  const { setShowPostDeleteAlert } = useDeletePostAlertStore();

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn(
          { "dropdown-active": focus },
          profileOverflowMenuItemClassName,
          "text-danger-text"
        )
      }
      onClick={(event) => {
        stopEventPropagation(event);
        umami.track("delete_post");
        setShowPostDeleteAlert(true, post);
      }}
    >
      <TrashIcon className="size-icon-sm shrink-0" />
      <div>{t("post.menu.delete")}</div>
    </MenuItem>
  );
};

export default Delete;
