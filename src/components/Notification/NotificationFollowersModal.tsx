import { UserPlusIcon } from "@heroicons/react/24/outline";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { AccountLike } from "@/types/lensFragments";

interface NotificationFollowersModalProps {
  accounts: AccountLike[];
  onClose: () => void;
  show: boolean;
}

const NotificationFollowersModal = ({
  accounts,
  onClose,
  show
}: NotificationFollowersModalProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  return (
    <Modal
      onClose={onClose}
      show={show}
      size="sm"
      title={t("notifications.followersModal.title")}
    >
      {accounts.length ? (
        <div className="max-h-[min(80vh,32rem)] overflow-y-auto">
          {accounts.map((account, index) => {
            const isSelf = currentAccount?.address === account.address;

            return (
              <div
                className={cn(
                  "divider min-h-9 px-5 py-3 sm:min-h-11 sm:py-4 [&_button]:min-h-9 sm:[&_button]:min-h-11",
                  index === accounts.length - 1 && "border-b-0"
                )}
                key={account.address}
              >
                <SingleAccount
                  account={account}
                  hideFollowButton={isSelf}
                  hideUnfollowButton={isSelf}
                  showBio
                  showUserPreview={false}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 px-5 py-8 text-center text-sm text-text-secondary">
          <UserPlusIcon className="size-icon-3xl opacity-60" />
          <span>{t("notifications.followersModal.empty")}</span>
        </div>
      )}
    </Modal>
  );
};

export default NotificationFollowersModal;
