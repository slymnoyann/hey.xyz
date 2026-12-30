import { ChevronDownIcon, WalletIcon } from "@heroicons/react/24/outline";
import { AvatarImage } from "@/components/Shared/UI/Image";
import type { BridgeContact } from "@/helpers/bridge/contact";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";

export const shortAddress = (address: string): string =>
  `${address.slice(0, 6)}…${address.slice(-4)}`;

export const contactName = (
  { person, wallet }: BridgeContact,
  address: string | null
): string => person?.name ?? shortAddress(address ?? wallet ?? "");

/** Whose wallet it lands in, on the well it lands in. A tap picks another. */
const RecipientChip = ({
  address,
  contact,
  onClick
}: {
  /** Where the money goes on this network. */
  address: string | null;
  /** Null for the sender's own wallet. */
  contact: BridgeContact | null;
  onClick: () => void;
}) => {
  const { t } = useLocale();
  const name = contact ? contactName(contact, address) : t("lifi.sendToSelf");

  return (
    <button
      aria-label={`${t("lifi.recipient")}: ${name}`}
      className={cn(
        "group relative flex min-w-0 items-center gap-1 rounded text-xs transition-colors duration-150 ease-standard before:absolute before:-inset-x-2 before:-top-5 before:-bottom-2 before:content-['']",
        contact
          ? "font-semibold text-brand-text"
          : "text-text-secondary hover:text-text-primary",
        FOCUS_RING_CLASS
      )}
      onClick={onClick}
      type="button"
    >
      {contact?.person?.avatar ? (
        <AvatarImage
          alt=""
          className="size-4 shrink-0 rounded-avatar bg-surface-inset"
          height={16}
          src={contact.person.avatar}
          width={16}
        />
      ) : (
        <WalletIcon aria-hidden className="size-icon-xs shrink-0" />
      )}
      <span className="motion-fade-in truncate" key={name}>
        {name}
      </span>
      <ChevronDownIcon aria-hidden className="size-icon-2xs shrink-0" />
    </button>
  );
};

export default RecipientChip;
