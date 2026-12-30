import { PlusIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import SearchAccounts from "@/components/Shared/Account/SearchAccounts";
import { Modal, Tooltip } from "@/components/Shared/UI";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { normalizeChatAddress } from "./chatClient";
import { setShowNewChat, useChatInboxStore } from "./chatInboxState";

/** Header action: pick a Lens account and open a conversation with it. */
const NewChatButton = () => {
  const { t } = useLocale();
  const navigate = useNavigate();
  // Shared with the empty inbox, whose call to action opens the same picker.
  const { showNewChat: show } = useChatInboxStore();
  const [query, setQuery] = useState("");

  const handleClose = useCallback(() => {
    setShowNewChat(false);
    setQuery("");
  }, []);

  const handleSelect = useCallback(
    (account: AccountFragment) => {
      handleClose();
      void navigate(`/messages/${normalizeChatAddress(account.address)}`);
    },
    [handleClose, navigate]
  );

  return (
    <>
      <Tooltip content={t("messages.newChat")} placement="bottom" withDelay>
        <button
          aria-label={t("messages.newChat")}
          className={cn(
            "inline-flex size-10 items-center justify-center rounded-full border border-border-default bg-surface-raised text-brand-text transition-colors duration-150 ease-standard sm:size-11",
            "hover:border-border-strong hover:bg-surface-hover focus-visible:bg-surface-hover dark:border-border-strong"
          )}
          onClick={() => setShowNewChat(true)}
          type="button"
        >
          <PlusIcon aria-hidden className="size-icon-lg" />
        </button>
      </Tooltip>
      <Modal onClose={handleClose} show={show} title={t("messages.newChat")}>
        <div className="p-4 sm:p-5">
          <SearchAccounts
            onAccountSelected={handleSelect}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("messages.newChatPlaceholder")}
            value={query}
          />
        </div>
      </Modal>
    </>
  );
};

export default NewChatButton;
