import { MenuItem } from "@headlessui/react";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import getPostData from "@/helpers//getPostData";
import { toComposerAttachment } from "@/helpers/attachmentUtils";
import cn from "@/helpers/cn";
import { getComposerDraftKey } from "@/helpers/composerDraftStorage";
import { getMetadataContentWarning } from "@/helpers/contentWarning";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";
import { usePostSpecialMetadataStore } from "@/store/non-persisted/post/usePostSpecialMetadataStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import type { NewAttachment } from "@/types/misc";

interface EditProps {
  post: PostFragment;
}

const Edit = ({ post }: EditProps) => {
  const { t } = useLocale();
  const { openComposeModal } = useNewPostModalStore();
  const {
    requestComposerReset,
    setPostContent,
    setEditingPost,
    setQuotedPost
  } = usePostStore();
  const { setAttachments } = usePostAttachmentStore();
  const { setContentWarning } = usePostContentWarningStore();
  const { clearSpecialMetadata, setArticle } = usePostSpecialMetadataStore();

  const handleEdit = () => {
    const draftKey = getComposerDraftKey({});
    const data = getPostData(post.metadata);
    requestComposerReset(draftKey);
    setPostContent(data?.content || "", draftKey);
    setEditingPost(post);
    setQuotedPost(post.quoteOf ?? undefined);
    setContentWarning(getMetadataContentWarning(post.metadata));

    // Article title lives in metadata.title, not content — hydrate it for edit.
    if (post.metadata.__typename === "ArticleMetadata") {
      setArticle(data?.title || "");
    } else {
      clearSpecialMetadata();
    }

    const attachments: NewAttachment[] = [];
    if (data?.asset) {
      attachments.push(toComposerAttachment(data.asset));
    }

    if (data?.attachments) {
      for (const attachment of data.attachments) {
        attachments.push(toComposerAttachment(attachment));
      }
    }
    setAttachments(attachments);
    // Defer so the Headless UI menu closes before the composer dialog mounts.
    window.setTimeout(() => {
      openComposeModal();
    }, 0);
  };

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        umami.track("open_edit_post");
        handleEdit();
      }}
    >
      <PencilSquareIcon className="size-icon-sm shrink-0" />
      <div>{t("post.menu.edit")}</div>
    </MenuItem>
  );
};

export default Edit;
