import { MenuItem } from "@headlessui/react";
import { SpeakerWaveIcon, SpeakerXMarkIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import { useMuteAlertStore } from "@/store/non-persisted/alert/useMuteAlertStore";

interface MuteProps {
  account: AccountFragment;
}

const Mute = ({ account }: MuteProps) => {
  const { locale, t } = useLocale();
  const { setShowMuteOrUnmuteAlert } = useMuteAlertStore();
  const isMutedByMe = account.operations?.isMutedByMe;
  const username = getAccount(account).username;
  const handle =
    username.startsWith("@") || username.startsWith("#")
      ? username
      : `@${username}`;
  const label =
    locale === "tr"
      ? isMutedByMe
        ? `${handle} sessizini kaldır`
        : `${handle} hesabını sessize al`
      : `${isMutedByMe ? t("account.menu.unmute") : t("account.menu.mute")} ${handle}`;

  return (
    <MenuItem
      as="div"
      className={({ focus }) =>
        cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
      }
      onClick={(event) => {
        stopEventPropagation(event);
        hapticSelection();
        umami.track(isMutedByMe ? "open_unmute" : "open_mute");
        setShowMuteOrUnmuteAlert(true, account);
      }}
    >
      {isMutedByMe ? (
        <SpeakerWaveIcon className="size-icon-sm shrink-0" />
      ) : (
        <SpeakerXMarkIcon className="size-icon-sm shrink-0" />
      )}
      <div className="truncate">{label}</div>
    </MenuItem>
  );
};

export default Mute;
