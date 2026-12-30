import { Link } from "react-router";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { AvatarImage } from "@/components/Shared/UI";
import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useAccountQuery } from "@/indexer/generated";
import { shortChatAddress } from "./chatPresentation";

/** Page-header title inside a conversation: who it is with, linking to them. */
const ChatPeerTitle = ({ peer }: { peer: string }) => {
  const { data } = useAccountQuery({
    fetchPolicy: "cache-first",
    variables: { request: { address: peer } }
  });
  const account = data?.account ?? null;
  const info = account ? getAccount(account) : null;
  // Accounts without a Lens handle get a `#0x…` stand-in; show none.
  const handle = account?.username ? info?.username : null;

  return (
    <Link
      className={cn(
        "-my-1 flex min-h-11 min-w-0 items-center gap-2.5 rounded-control pr-2",
        FOCUS_RING_CLASS
      )}
      to={info?.link || `/account/${peer}`}
    >
      <AvatarImage
        alt=""
        className="size-8 shrink-0 rounded-avatar"
        height={32}
        src={
          account ? getAvatar(account, TRANSFORMS.AVATAR_TINY) : DEFAULT_AVATAR
        }
        width={32}
      />
      <span className="flex min-w-0 flex-col leading-tight">
        <AccountNameWithPremiumBadge
          address={peer}
          className="text-base text-text-primary"
          name={info?.name || shortChatAddress(peer)}
        />
        {handle ? (
          <span className="truncate font-normal text-text-tertiary text-xs">
            @{handle}
          </span>
        ) : null}
      </span>
    </Link>
  );
};

export default ChatPeerTitle;
