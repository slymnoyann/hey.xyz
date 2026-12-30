import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router";
import type { Address } from "viem";
import { useEnsName } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import Slug from "@/components/Shared/Slug";
import Image from "@/components/Shared/UI/Image";
import { BLOCK_EXPLORER_URL, DEFAULT_AVATAR } from "@/data/constants";
import formatAddress from "@/helpers//formatAddress";

interface WalletAccountProps {
  address: Address;
}

const WalletAccountReady = ({ address }: WalletAccountProps) => {
  const { data, isLoading } = useEnsName({ address });

  const displayName = isLoading
    ? formatAddress(address)
    : data || formatAddress(address);

  return (
    <div className="flex items-center gap-x-3">
      <Image
        alt=""
        className="size-10 rounded-avatar border bg-surface-inset"
        height={40}
        src={DEFAULT_AVATAR}
        width={40}
      />
      <Link
        rel="noreferrer noopener"
        target="_blank"
        to={`${BLOCK_EXPLORER_URL}/address/${address}`}
      >
        <div className="flex items-center gap-1.5">
          <div className="font-bold" translate="no">
            {displayName}
          </div>
          <ArrowTopRightOnSquareIcon aria-hidden className="size-icon-sm" />
        </div>
        <Slug className="text-sm" slug={formatAddress(address)} />
      </Link>
    </div>
  );
};

const WalletAccountFallback = ({ address }: WalletAccountProps) => (
  <div className="flex items-center gap-x-3">
    <Image
      alt=""
      className="size-10 rounded-avatar border bg-surface-inset"
      height={40}
      src={DEFAULT_AVATAR}
      width={40}
    />
    <Link
      rel="noreferrer noopener"
      target="_blank"
      to={`${BLOCK_EXPLORER_URL}/address/${address}`}
    >
      <div className="flex items-center gap-1.5">
        <div translate="no">{formatAddress(address)}</div>
        <ArrowTopRightOnSquareIcon aria-hidden className="size-icon-sm" />
      </div>
      <Slug className="text-sm" slug={formatAddress(address)} />
    </Link>
  </div>
);

const WalletAccount = ({ address }: WalletAccountProps) => (
  <Web3Gate fallback={<WalletAccountFallback address={address} />}>
    <WalletAccountReady address={address} />
  </Web3Gate>
);

export default WalletAccount;
