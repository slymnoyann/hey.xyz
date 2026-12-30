import AccountBioTranslatedMarkup from "@/components/Account/AccountBioTranslatedMarkup";
import cn from "@/helpers/cn";
import { useAccountRowContext } from "./context";

interface BioProps {
  className?: string;
  /** Words only: no links, no line breaks, no translate control. */
  isPlain?: boolean;
  size?: "md" | "lg";
}

const Bio = ({ className, isPlain = false, size = "md" }: BioProps) => {
  const { account } = useAccountRowContext();

  const accountBio =
    account.metadata && "bio" in account.metadata ? account.metadata.bio : null;

  if (!accountBio) {
    return null;
  }

  if (isPlain) {
    return (
      <AccountBioTranslatedMarkup
        address={account.address}
        bio={accountBio}
        className={className}
        isPlain
      />
    );
  }

  return (
    <AccountBioTranslatedMarkup
      address={account.address}
      bio={accountBio}
      className={cn(
        size === "lg" ? "text-sm sm:text-base" : "text-sm",
        "mt-2",
        "linkify break-words leading-tight sm:leading-snug"
      )}
    />
  );
};

export default Bio;
