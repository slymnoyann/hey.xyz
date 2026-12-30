import { Link } from "react-router";
import DeferredPremiumBadge from "@/components/Premium/DeferredPremiumBadge";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import { AvatarImage } from "@/components/Shared/UI/Image";
import formatAddress from "@/helpers/formatAddress";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { profileStatLinkClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import { type GroupFragment, useAccountQuery } from "@/indexer/generated";

interface OwnerCountProps {
  group: GroupFragment;
}

/** `getAccount` reads as "#0x12…abcd" for address-only accounts; keep that form. */
const resolveOwnerUsername = (username: string): string => {
  if (username.startsWith("#")) {
    return username;
  }

  return username.startsWith("0x") ? `#${username}` : `@${username}`;
};

const OwnerCount = ({ group }: OwnerCountProps) => {
  const { t } = useLocale();
  const ownerAddress = group.owner;

  const { data, loading } = useAccountQuery({
    skip: !ownerAddress,
    variables: { request: { address: ownerAddress } }
  });

  if (!ownerAddress) {
    return null;
  }

  if (loading) {
    return <GraphStatsShimmer count={1} />;
  }

  const accountInfo = data?.account
    ? getAccount(data.account)
    : {
        link: `/account/${ownerAddress}`,
        username: formatAddress(ownerAddress)
      };
  const ownerLabel = t("group.owner.label");
  const ownerUsername = resolveOwnerUsername(accountInfo.username);
  const founderText = (
    <>
      <span className="shrink-0 text-text-secondary max-[359px]:hidden">
        {ownerLabel}:
      </span>
      <span className="inline-flex min-w-0 items-center gap-0.5">
        {data?.account ? (
          <AvatarImage
            alt=""
            className="size-4 shrink-0 rounded-avatar min-[360px]:hidden"
            height={16}
            src={getAvatar(data.account)}
            width={16}
          />
        ) : null}
        <span
          className="min-w-0 truncate font-bold text-text-primary"
          translate="no"
        >
          {ownerUsername}
        </span>
        <DeferredPremiumBadge
          address={ownerAddress}
          className="shrink-0 self-center"
          size="sm"
        />
      </span>
    </>
  );

  if (!accountInfo.link) {
    return (
      <span className={`${profileStatLinkClassName} min-w-0 max-w-full`}>
        {founderText}
      </span>
    );
  }

  return (
    <Link
      aria-label={`${ownerLabel}: ${ownerUsername}`}
      className={`${profileStatLinkClassName} min-w-0 max-w-full`}
      onClick={() => {
        hapticSelection();
      }}
      to={accountInfo.link}
    >
      {founderText}
    </Link>
  );
};

export default OwnerCount;
