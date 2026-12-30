import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router";
import { profileActionMenuClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";

interface MessageButtonProps {
  address: string;
}

/** Opens the DM thread with this profile's Lens account. */
const MessageButton = ({ address }: MessageButtonProps) => {
  const { t } = useLocale();

  return (
    <Link
      aria-label={t("messages.message")}
      className={profileActionMenuClassName}
      title={t("messages.message")}
      to={`/messages/${address.toLowerCase()}`}
    >
      <ChatBubbleLeftRightIcon
        aria-hidden
        className="size-icon-lg text-text-secondary"
      />
    </Link>
  );
};

export default MessageButton;
