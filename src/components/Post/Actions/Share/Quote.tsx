import { MenuItem } from "@headlessui/react";
import { ChatBubbleBottomCenterTextIcon } from "@heroicons/react/24/outline";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import { openLoginModal } from "@/helpers/openLoginModal";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface QuoteProps {
  post: PostFragment;
}

const Quote = ({ post }: QuoteProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setEditingPost, setQuotedPost } = usePostStore();

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={() => {
        if (!currentAccount) {
          openLoginModal(buildPostAuthIntent(post, "quote"));
          return;
        }
        umami.track("open_quote_composer");
        setEditingPost(undefined);
        setQuotedPost(post);
        openComposeModal();
      }}
    >
      <ChatBubbleBottomCenterTextIcon className="size-icon-sm shrink-0" />
      <div>
        {post.commentOn ? t("post.quote.comment") : t("post.quote.post")}
      </div>
    </MenuItem>
  );
};

export default Quote;
