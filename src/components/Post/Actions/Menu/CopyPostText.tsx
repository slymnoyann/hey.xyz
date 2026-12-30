import { MenuItem } from "@headlessui/react";
import { ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import getPostData from "@/helpers/getPostData";
import { markdownToReadableText } from "@/helpers/markdownToPlainText";
import { normalizeMentionsForShare } from "@/helpers/normalizeMentionsForShare";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";

interface CopyPostTextProps {
  post: PostFragment;
}

const CopyPostText = ({ post }: CopyPostTextProps) => {
  const { t } = useLocale();
  const rawContent = getPostData(post.metadata)?.content || "";
  const filteredContent = normalizeMentionsForShare(
    markdownToReadableText(rawContent),
    post.mentions
  );

  const copyContent = useCopyToClipboard(
    filteredContent || "",
    t("post.menu.textCopied")
  );

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        umami.track("copy_post_text");
        copyContent();
      }}
    >
      <ClipboardDocumentIcon className="size-icon-sm shrink-0" />
      <div>
        {post.commentOn
          ? t("post.menu.copyCommentText")
          : t("post.menu.copyPostText")}
      </div>
    </MenuItem>
  );
};

export default CopyPostText;
