import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import { Navigate, useParams } from "react-router";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import ChatPeerTitle from "./ChatPeerTitle";
import ChatThreadView from "./ChatThreadView";
import { normalizeChatAddress } from "./chatClient";
import NewChatButton from "./NewChatButton";
import ThreadList from "./ThreadList";

const ADDRESS_PATTERN = /^0x[a-f0-9]{40}$/;

const Messages = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { address } = useParams<{ address?: string }>();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<ChatBubbleLeftRightIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="messages.title"
        pointsKey="messages.guestPoints"
        titleKey="messages.guestTitle"
      />
    );
  }

  const owner = normalizeChatAddress(currentAccount.address);
  const peer = address ? normalizeChatAddress(address) : null;
  const isValidPeer = peer !== null && ADDRESS_PATTERN.test(peer);

  // There is no conversation with yourself; send the reader to the inbox.
  if (isValidPeer && peer === owner) {
    return <Navigate replace to="/messages" />;
  }

  return (
    <PageLayoutFeed noIndex title={t("messages.title")}>
      {isValidPeer ? (
        <MobileScrollLinkedPageHeader
          flatTop
          icon={<BackButton path="/messages" />}
          title={<ChatPeerTitle peer={peer} />}
          titleAs="h1"
        />
      ) : (
        <MobileScrollLinkedPageHeader
          endSlot={<NewChatButton />}
          flatTop
          icon={<BackButton />}
          onTitleClick={handleTitleClick}
          title={t("messages.title")}
          titleAs="h1"
          titleClickAriaLabel={t("post.page.scrollToTop")}
        />
      )}
      {/* The conversation's footer is sticky, which a clipping shell would stop. */}
      <div
        className={cn(PROFILE_SHELL_CLASS, isValidPeer && "overflow-visible")}
      >
        {isValidPeer ? (
          // Keyed so another account or conversation starts from clean state.
          <ChatThreadView key={`${owner}:${peer}`} owner={owner} peer={peer} />
        ) : (
          <ThreadList key={owner} owner={owner} />
        )}
      </div>
    </PageLayoutFeed>
  );
};

export default Messages;
