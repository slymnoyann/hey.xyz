import { MenuItem } from "@headlessui/react";
import { FlagIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useReportPostModalStore } from "@/store/non-persisted/modal/useReportPostModalStore";

interface ReportProps {
  post: PostFragment;
}

const Report = ({ post }: ReportProps) => {
  const { t } = useLocale();
  const { setShowReportPostModal } = useReportPostModalStore();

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
        umami.track("open_report_post");
        setShowReportPostModal(true, post.id);
      }}
    >
      <FlagIcon className="size-icon-sm shrink-0" />
      <div>{t("post.menu.report")}</div>
    </MenuItem>
  );
};

export default Report;
