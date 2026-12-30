import { CheckIcon, ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import { AvatarImage } from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import formatAddress from "@/helpers/formatAddress";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import type { AccountLike } from "@/types/lensFragments";

/** Long enough to be seen, short enough to copy again. */
const COPIED_MS = 1800;

/**
 * Whose wallet this is, and its address to copy. The whole row is the button:
 * it was a line of 18 pixels with an icon at its end.
 */
const WalletAddressRow = ({ account }: { account: AccountLike }) => {
  const { t } = useLocale();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }

    const timer = window.setTimeout(() => setIsCopied(false), COPIED_MS);

    return () => window.clearTimeout(timer);
  }, [isCopied]);

  const copy = () => {
    hapticSelection();
    void navigator.clipboard
      .writeText(account.address)
      .then(() => {
        setIsCopied(true);
        // The same address on another network belongs to nobody.
        toast.success(t("wallet.addressCopied"), {
          description: t("wallet.lensOnly")
        });
      })
      .catch(() => {
        toast.error(t("wallet.addressCopyFailed"));
      });
  };

  return (
    <button
      className="flex w-full items-center gap-3 border-border-subtle border-t bg-surface-raised px-4 py-3 text-left outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-hover sm:px-5"
      onClick={copy}
      type="button"
    >
      <AvatarImage
        alt=""
        className="size-10 shrink-0 rounded-avatar border border-border-default object-cover"
        height={40}
        src={getAvatar(account)}
        width={40}
      />
      <span className="min-w-0 flex-1">
        <AccountNameWithPremiumBadge
          address={account.address}
          className="flex text-base text-text-primary leading-snug"
          name={getAccount(account).name}
          nameOverflow="fade"
        />
        <span className="block truncate text-sm text-text-secondary leading-snug">
          {t("wallet.lensAccount")} · {formatAddress(account.address)}
        </span>
      </span>
      <span className="sr-only">{t("wallet.copyAddressLabel")}</span>
      <IconSwap
        a={<ClipboardDocumentIcon aria-hidden className="size-icon-lg" />}
        b={<CheckIcon aria-hidden className="size-icon-lg" />}
        className={cn(
          "shrink-0 transition-colors duration-150 ease-standard",
          isCopied ? "text-success-text" : "text-text-secondary"
        )}
        isB={isCopied}
      />
    </button>
  );
};

export default WalletAddressRow;
