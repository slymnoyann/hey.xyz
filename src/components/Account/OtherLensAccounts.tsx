import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { ChevronDownIcon, UsersIcon } from "@heroicons/react/24/outline";
import { memo, useMemo } from "react";
import { PROFILE_META_ITEM_CLASS } from "@/components/Account/MetaDetails";
import DeferredPremiumBadge from "@/components/Premium/DeferredPremiumBadge";
import AccountLink from "@/components/Shared/Account/AccountLink";
import MenuTransition from "@/components/Shared/MenuTransition";
import { AvatarImage } from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { mergeSiblingLensAccounts } from "@/helpers/mergeSiblingLensAccounts";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import useWeb3BioLensIdentities from "@/hooks/useWeb3BioLensIdentities";
import {
  type AccountFragment,
  useAccountsBulkQuery
} from "@/indexer/generated";

interface OtherLensAccountsProps {
  account: AccountFragment;
  enabled?: boolean;
}

// One 20px text line; the pseudo-element gives it a ~36px tap target without
// moving anything (same technique as the name links in post rows).
const chipClassName = cn(
  PROFILE_META_ITEM_CLASS,
  "relative -mx-1 rounded-control px-1 after:absolute after:-inset-x-1 after:-inset-y-3",
  "transition-colors duration-150 ease-standard hover:text-text-primary",
  "outline-hidden focus-visible:text-text-primary focus-visible:underline"
);

const OtherLensAccounts = ({
  account,
  enabled = true
}: OtherLensAccountsProps) => {
  const { t } = useLocale();
  const owner = account.owner?.trim() ?? "";
  const currentAddress = account.address.toLowerCase();

  const { data: web3BioLens, isPending: isWeb3BioPending } =
    useWeb3BioLensIdentities(enabled ? owner || null : null);

  const {
    data: ownedByData,
    error: ownedByError,
    loading: isOwnedByLoading
  } = useAccountsBulkQuery({
    skip: !enabled || !owner,
    variables: {
      request: {
        ownedBy: [owner]
      }
    }
  });

  const web3BioAddresses = useMemo(() => {
    if (!web3BioLens?.length) {
      return [] as string[];
    }

    const ownedAddresses = new Set(
      (ownedByData?.accountsBulk ?? []).map((entry) =>
        entry.address.toLowerCase()
      )
    );

    const unique: string[] = [];
    const seen = new Set<string>();

    for (const entry of web3BioLens) {
      const address = entry.address.toLowerCase();

      if (
        address === currentAddress ||
        ownedAddresses.has(address) ||
        seen.has(address)
      ) {
        continue;
      }

      seen.add(address);
      unique.push(address);
    }

    return unique;
  }, [currentAddress, ownedByData?.accountsBulk, web3BioLens]);

  const { data: web3BioResolvedData, loading: isWeb3BioResolvedLoading } =
    useAccountsBulkQuery({
      skip: web3BioAddresses.length === 0,
      variables: {
        request: {
          addresses: web3BioAddresses
        }
      }
    });

  const siblingAccounts = useMemo(
    () =>
      mergeSiblingLensAccounts(
        account.address,
        ownedByData?.accountsBulk ?? [],
        web3BioResolvedData?.accountsBulk ?? []
      ),
    [
      account.address,
      ownedByData?.accountsBulk,
      web3BioResolvedData?.accountsBulk
    ]
  );

  const isLoading =
    (!!owner && isOwnedByLoading) ||
    isWeb3BioPending ||
    (web3BioAddresses.length > 0 && isWeb3BioResolvedLoading);

  if (!enabled || !owner) {
    return null;
  }

  if (ownedByError && siblingAccounts.length === 0 && !isLoading) {
    return null;
  }

  if (isLoading && siblingAccounts.length === 0) {
    return null;
  }

  if (siblingAccounts.length === 0) {
    return null;
  }

  return (
    <Menu as="div" className="relative flex max-w-full">
      {({ open }) => (
        <>
          <MenuButton
            aria-expanded={open}
            aria-haspopup="menu"
            aria-label={t("account.otherLensAccounts")}
            className={chipClassName}
            onClick={() => {
              hapticSelection();
            }}
            type="button"
          >
            <UsersIcon aria-hidden className="size-icon-sm shrink-0" />
            <span className="min-w-0 truncate">
              {t("account.otherLensAccounts")}
            </span>
            <ChevronDownIcon
              aria-hidden
              className={cn(
                "-ml-0.5 size-icon-2xs shrink-0 transition-transform duration-150 ease-standard",
                open && "rotate-180"
              )}
            />
          </MenuButton>
          <MenuTransition origin="top-left" show={open}>
            <MenuItems
              anchor="bottom start"
              className={cn(
                "z-menu mt-1.5 min-w-44 max-w-64 origin-top-left p-1.5",
                "focus:outline-hidden",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              modal={false}
              static
            >
              {siblingAccounts.map((sibling) => {
                const { username } = getAccount(sibling);

                return (
                  <MenuItem key={sibling.address}>
                    {({ close, focus }) => (
                      <AccountLink
                        account={sibling}
                        className={cn(
                          "flex min-h-11 items-center gap-2 rounded-control px-2.5 py-1.5 md:min-h-9",
                          "text-sm text-text-primary outline-none transition-colors duration-150 ease-standard",
                          focus && "bg-surface-hover"
                        )}
                        onClick={() => {
                          hapticSelection();
                          close();
                        }}
                      >
                        <AvatarImage
                          alt=""
                          className="size-5 shrink-0 rounded-avatar border border-border-default bg-surface-inset"
                          height={20}
                          loading="lazy"
                          src={getAvatar(sibling)}
                          width={20}
                        />
                        <span className="inline-flex min-w-0 max-w-full items-end gap-0.5">
                          <span className="min-w-0 truncate" translate="no">
                            @{username}
                          </span>
                          <DeferredPremiumBadge
                            address={sibling.address}
                            className="relative z-local shrink-0"
                            size="sm"
                          />
                        </span>
                      </AccountLink>
                    )}
                  </MenuItem>
                );
              })}
            </MenuItems>
          </MenuTransition>
        </>
      )}
    </Menu>
  );
};

export default memo(OtherLensAccounts);
