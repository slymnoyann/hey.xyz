import { UsersIcon } from "@heroicons/react/24/outline";
import type { MouseEvent } from "react";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useSwitchAccountModalStore } from "@/store/non-persisted/modal/useSwitchAccountModalStore";

interface SwitchAccountProps {
  className?: string;
}

const preloadSwitchAccountsChunk = (): void => {
  void import("@/components/Shared/Account/SwitchAccounts");
};

const SwitchAccount = ({ className = "" }: SwitchAccountProps) => {
  const { t } = useLocale();
  const { setShow: setShowSwitchAccountModal } = useSwitchAccountModalStore();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (typeof umami !== "undefined") {
      umami.track("open_switch_account");
    }
    setShowSwitchAccountModal(true);
  };

  return (
    <button
      className={cn(
        "flex min-h-10 w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-text-primary",
        className
      )}
      onClick={handleClick}
      onFocus={preloadSwitchAccountsChunk}
      onMouseEnter={preloadSwitchAccountsChunk}
      type="button"
    >
      <UsersIcon
        aria-hidden
        className="size-icon-sm shrink-0 text-text-secondary"
      />
      <span className="truncate">{t("navbar.switchAccount")}</span>
    </button>
  );
};

export default SwitchAccount;
