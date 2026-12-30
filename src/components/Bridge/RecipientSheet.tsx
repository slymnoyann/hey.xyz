import {
  CheckIcon,
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  WalletIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { type ReactNode, useMemo, useState } from "react";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import {
  addressContact,
  addressProblem,
  type BridgeContact,
  contactAddress,
  contactKey,
  isAddress
} from "@/helpers/bridge/contact";
import { identiconBackground } from "@/helpers/bridge/identicon";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { LENS_CHAIN_ID } from "@/helpers/lifi/bridgePage";
import { rankAccountResults } from "@/helpers/search/rankAccountSearch";
import useAccountSearchExtras from "@/hooks/useAccountSearchExtras";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AccountFragment,
  AccountsOrderBy,
  PageSize,
  useAccountsQuery,
  useFollowingQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useBridgePeopleStore } from "@/store/persisted/useBridgePeopleStore";
import { shortAddress } from "./RecipientChip";

const SEARCH_PAUSE_MS = 200;
const RESULT_LIMIT = 12;

export const accountContact = (account: AccountFragment): BridgeContact => ({
  account: account.address,
  person: {
    avatar: getAvatar(account),
    name: `@${getAccount(account).username}`
  },
  wallet: account.owner ?? null
});

/** A round mark for an address, always the same for the same one. */
const AddressMark = ({ address }: { address: string }) => (
  <span
    aria-hidden
    className="flex size-10 shrink-0 items-center justify-center rounded-avatar text-white"
    style={{ backgroundColor: identiconBackground(address) }}
  >
    <WalletIcon className="size-icon-lg" />
  </span>
);

const Row = ({
  end,
  isPicked = false,
  mark,
  onClick,
  sub,
  title
}: {
  end?: ReactNode;
  isPicked?: boolean;
  mark: ReactNode;
  onClick: () => void;
  sub: ReactNode;
  title: ReactNode;
}) => (
  <div className="relative flex items-center">
    <button
      aria-current={isPicked || undefined}
      className={cn(
        "flex min-h-15 min-w-0 flex-1 items-center gap-3 rounded-control px-3 py-2 text-left transition-[background-color,transform] duration-150 ease-standard active:scale-[0.99] motion-reduce:active:scale-100",
        isPicked ? "bg-surface-selected" : "hover:bg-surface-hover",
        end && "pr-12",
        FOCUS_RING_CLASS
      )}
      onClick={() => {
        hapticSelection();
        onClick();
      }}
      type="button"
    >
      {mark}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-sm text-text-primary">
          {title}
        </span>
        <span className="block truncate text-text-secondary text-xs">
          {sub}
        </span>
      </span>
      {isPicked ? (
        <CheckIcon
          aria-hidden
          className="size-icon-lg shrink-0 text-brand-text"
        />
      ) : null}
    </button>
    {end}
  </div>
);

const Avatar = ({ src }: { src: string }) => (
  <AvatarImage
    alt=""
    className="size-10 shrink-0 rounded-avatar bg-surface-inset"
    height={40}
    loading="lazy"
    src={src}
    width={40}
  />
);

const RowsTitle = ({ children }: { children: ReactNode }) => (
  <h3 className="flex h-9 items-center px-3 font-semibold text-text-secondary text-xs">
    {children}
  </h3>
);

const PersonRow = ({
  account,
  isPicked,
  onPick
}: {
  account: AccountFragment;
  isPicked?: boolean;
  onPick: (contact: BridgeContact) => void;
}) => {
  const contact = accountContact(account);

  return (
    <Row
      isPicked={isPicked}
      mark={<Avatar src={getAvatar(account)} />}
      onClick={() => onPick(contact)}
      sub={contact.person?.name}
      title={
        <AccountNameWithPremiumBadge
          address={account.address}
          className="text-sm"
          name={getAccount(account).name}
        />
      }
    />
  );
};

/** Whom the reader follows, for money that goes to a friend. */
const Followed = ({
  chainId,
  known,
  onPick,
  pickedKey
}: {
  chainId: number;
  /** Already in the list above. */
  known: readonly string[];
  onPick: (contact: BridgeContact) => void;
  pickedKey: string | null;
}) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { data } = useFollowingQuery({
    skip: !currentAccount,
    variables: {
      request: { account: currentAccount?.address, pageSize: PageSize.Fifty }
    }
  });
  const people = (data?.following?.items ?? [])
    .map(({ following }) => following as AccountFragment)
    .filter((account) => {
      const contact = accountContact(account);

      return (
        contactAddress(contact, chainId) !== null &&
        !known.includes(contactKey(contact))
      );
    });

  return people.length > 0 ? (
    <div className="motion-fade-in">
      <RowsTitle>{t("lifi.recipientFollowed")}</RowsTitle>
      {people.map((account) => (
        <PersonRow
          account={account}
          isPicked={pickedKey === contactKey(accountContact(account))}
          key={account.address}
          onPick={onPick}
        />
      ))}
    </div>
  ) : null;
};

/** Hey accounts by name, as everywhere on Hey: whoever is meant comes first. */
const PeopleResults = ({
  chainId,
  onPick,
  query
}: {
  chainId: number;
  onPick: (contact: BridgeContact) => void;
  query: string;
}) => {
  const { t } = useLocale();
  const asked = useDebouncedValue(query, SEARCH_PAUSE_MS).replace(/^@+/, "");
  const { data, loading } = useAccountsQuery({
    skip: asked === "",
    variables: {
      request: {
        filter: { searchBy: { localNameQuery: asked } },
        orderBy: AccountsOrderBy.BestMatch,
        pageSize: PageSize.Fifty
      }
    }
  });
  const { extras, popularityOf, tierOf } = useAccountSearchExtras(asked);
  const found = data?.accounts?.items;
  const people = useMemo(
    () =>
      found
        ? rankAccountResults([...found, ...extras], {
            popularityOf,
            query: asked,
            tierOf
          })
            .filter(
              (account) =>
                !(
                  account.operations?.isBlockedByMe ||
                  account.operations?.hasBlockedMe
                ) && contactAddress(accountContact(account), chainId) !== null
            )
            .slice(0, RESULT_LIMIT)
        : null,
    [asked, chainId, extras, found, popularityOf, tierOf]
  );

  if (loading || people === null) {
    return (
      <div aria-busy="true">
        {[0, 1, 2, 3].map((index) => (
          <div className="flex h-15 items-center gap-3 px-3" key={index}>
            <Skeleton className="size-10 shrink-0 rounded-avatar" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (people.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-text-secondary">
        {t("shared.search.noMatchingUsers")}
      </p>
    );
  }

  return people.map((account) => (
    <PersonRow account={account} key={account.address} onPick={onPick} />
  ));
};

interface RecipientSheetProps {
  /** Null for several networks at once. */
  chainId: number | null;
  chainName: string;
  onClose: () => void;
  /** Null for the sender's own wallet. */
  onPick: (contact: BridgeContact | null) => void;
  /** The reader's own Hey account, where it can receive. */
  ownAccount: BridgeContact | null;
  ownWallet: string | null;
  picked: BridgeContact | null;
  /** Contracts of the two coins, which are no place to send to. */
  tokens: readonly (string | undefined)[];
}

/**
 * Whose wallet the money lands in. Someone on Hey is found by name; an address
 * from anywhere else is typed or pasted.
 */
const RecipientSheet = ({
  chainId,
  chainName,
  onClose,
  onPick,
  ownAccount,
  ownWallet,
  picked,
  tokens
}: RecipientSheetProps) => {
  const { t } = useLocale();
  // Hey names stand for accounts on Lens, which exist on no other network.
  const isByName = chainId === LENS_CHAIN_ID;
  const placeholder = t(
    isByName ? "lifi.recipientPlaceholder" : "lifi.recipientAddressPlaceholder"
  );
  const { forget, people } = useBridgePeopleStore();
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const looksLikeAddress = /^0x[a-f0-9]*$/i.test(typed);
  const problem = isAddress(typed) ? addressProblem(typed, tokens) : null;
  const pickedKey = picked && contactKey(picked);
  const recent = people.filter(
    (contact) => contactAddress(contact, chainId) !== null
  );

  const pick = (contact: BridgeContact | null) => {
    onPick(contact);
    onClose();
  };

  return (
    <Modal onClose={onClose} show size="sm" title={t("lifi.recipientTitle")}>
      {/* One height for every list: typing must not move the field. */}
      <div className="flex h-[min(34rem,calc(92dvh-74px))] flex-col">
        <div className="shrink-0 p-4 pb-2 sm:px-5">
          <Input
            aria-label={placeholder}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            error={looksLikeAddress && problem !== null}
            hideError
            iconLeft={<MagnifyingGlassIcon aria-hidden />}
            iconRight={
              query ? (
                <button
                  aria-label={t("common.accessibility.clearSearch")}
                  className={cn(
                    "relative flex rounded-full before:absolute before:-inset-3 before:content-['']",
                    FOCUS_RING_CLASS
                  )}
                  onClick={() => setQuery("")}
                  type="button"
                >
                  <XMarkIcon aria-hidden />
                </button>
              ) : typeof navigator !== "undefined" &&
                typeof navigator.clipboard?.readText === "function" ? (
                <button
                  aria-label={t("lifi.paste")}
                  className={cn(
                    "relative flex rounded-full before:absolute before:-inset-3 before:content-['']",
                    FOCUS_RING_CLASS
                  )}
                  onClick={() => {
                    // Refused by the reader or the browser: they can still type.
                    void navigator.clipboard
                      .readText()
                      .then((text) => setQuery(text.trim().slice(0, 64)))
                      .catch(() => undefined);
                  }}
                  title={t("lifi.paste")}
                  type="button"
                >
                  <ClipboardDocumentIcon aria-hidden />
                </button>
              ) : null
            }
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && isAddress(typed) && !problem) {
                event.preventDefault();
                pick(addressContact(typed));
              }
            }}
            placeholder={placeholder}
            spellCheck={false}
            value={query}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-3 sm:px-2">
          {typed === "" ? (
            <>
              <Row
                isPicked={picked === null}
                mark={<AddressMark address={ownWallet ?? "0x"} />}
                onClick={() => pick(null)}
                sub={
                  ownWallet
                    ? shortAddress(ownWallet)
                    : t("lifi.recipientOnConnect")
                }
                title={t("lifi.sendToSelf")}
              />
              {ownAccount ? (
                <Row
                  isPicked={pickedKey === contactKey(ownAccount)}
                  mark={
                    ownAccount.person?.avatar ? (
                      <Avatar src={ownAccount.person.avatar} />
                    ) : (
                      <AddressMark address={ownAccount.account ?? "0x"} />
                    )
                  }
                  onClick={() => pick(ownAccount)}
                  sub={t("lifi.recipientOwnAccountHint")}
                  title={formatTranslation(t("lifi.recipientOwnAccount"), {
                    name: ownAccount.person?.name ?? ""
                  })}
                />
              ) : null}
              {recent.length > 0 ? (
                <>
                  <RowsTitle>{t("lifi.recipientRecent")}</RowsTitle>
                  {recent.map((contact) => {
                    const address = contactAddress(contact, chainId) ?? "";
                    const name = contact.person?.name ?? shortAddress(address);

                    return (
                      <Row
                        end={
                          <button
                            aria-label={formatTranslation(
                              t("lifi.recipientForget"),
                              { name }
                            )}
                            className={cn(
                              "absolute right-0.5 flex size-11 items-center justify-center rounded-full text-text-tertiary transition-colors duration-150 ease-standard hover:text-text-primary",
                              FOCUS_RING_CLASS
                            )}
                            onClick={() => forget(contact)}
                            type="button"
                          >
                            <XMarkIcon aria-hidden className="size-icon-sm" />
                          </button>
                        }
                        isPicked={pickedKey === contactKey(contact)}
                        key={contactKey(contact)}
                        mark={
                          contact.person?.avatar ? (
                            <Avatar src={contact.person.avatar} />
                          ) : (
                            <AddressMark address={address} />
                          )
                        }
                        onClick={() => pick(contact)}
                        sub={
                          contact.person
                            ? shortAddress(address)
                            : t("lifi.recipientAddress")
                        }
                        title={name}
                      />
                    );
                  })}
                </>
              ) : (
                <p className="text-balance px-6 py-5 text-center text-sm text-text-secondary">
                  {t(
                    isByName
                      ? "lifi.recipientHint"
                      : "lifi.recipientHintAddress"
                  )}
                </p>
              )}
              {isByName ? (
                <Followed
                  chainId={chainId}
                  known={recent.map(contactKey)}
                  onPick={pick}
                  pickedKey={pickedKey}
                />
              ) : null}
            </>
          ) : looksLikeAddress ? (
            isAddress(typed) && !problem ? (
              <Row
                mark={<AddressMark address={typed} />}
                onClick={() => pick(addressContact(typed))}
                sub={formatTranslation(t("lifi.recipientUse"), {
                  network: chainName
                })}
                title={shortAddress(typed)}
              />
            ) : (
              <p
                className={cn(
                  "text-balance px-6 py-10 text-center text-sm",
                  problem ? "text-danger-text" : "text-text-secondary"
                )}
                role={problem ? "alert" : undefined}
              >
                {t(
                  problem === "token"
                    ? "lifi.recipientIsToken"
                    : problem === "burn"
                      ? "lifi.recipientIsBurn"
                      : "lifi.recipientInvalid"
                )}
              </p>
            )
          ) : isByName ? (
            <PeopleResults chainId={chainId} onPick={pick} query={typed} />
          ) : (
            <p className="text-balance px-6 py-10 text-center text-sm text-text-secondary">
              {t("lifi.recipientHintAddress")}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default RecipientSheet;
