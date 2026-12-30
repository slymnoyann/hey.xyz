import { ClockIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { memo, useState } from "react";
import { Link } from "react-router";
import {
  SEARCH_ROW_CLASS,
  SEARCH_ROW_HEAD_CLASS,
  SEARCH_ROW_META_CLASS,
  SEARCH_ROW_NAME_CLASS,
  SEARCH_ROW_TARGET_CLASS
} from "@/components/Search/searchRow";
import AccountLink from "@/components/Shared/Account/AccountLink";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import AccountRow from "@/components/Shared/Account/AccountRow";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { motionWaitMs } from "@/helpers/motion";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AccountFragment,
  useAccountsBulkQuery
} from "@/indexer/generated";
import {
  type SearchRecent,
  useSearchStore
} from "@/store/persisted/useSearchStore";

interface RecentSearchesProps {
  /** For the list that hangs from the sidebar's field: smaller faces. */
  isCompact?: boolean;
  onPick?: () => void;
}

const keyOf = ({ kind, value }: SearchRecent): string => `${kind}:${value}`;

const isAccount = ({ kind }: SearchRecent): boolean => kind === "account";

/** Folds to nothing without the rows under it jumping. */
const FOLD_CLASS =
  "grid transition-[grid-template-rows,opacity] duration-200 ease-standard";
const FOLDED_CLASS = "grid-rows-[0fr] opacity-0";
const UNFOLDED_CLASS = "grid-rows-[1fr] opacity-100";

/**
 * Where this reader searched before: profiles they opened and words they
 * looked for, newest first. Kept in this browser only.
 */
const RecentSearches = ({ isCompact = false, onPick }: RecentSearchesProps) => {
  const { t } = useLocale();
  const { addRecent, clearRecents, recents, removeRecent } = useSearchStore();
  // The list as it was opened. A tap puts its row first in the store, and the
  // rows must not change places under the finger while the page turns.
  const [shown, setShown] = useState(recents);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [addresses] = useState(() =>
    recents.filter(isAccount).map(({ value }) => value)
  );
  const { data, loading } = useAccountsBulkQuery({
    skip: addresses.length === 0,
    variables: { request: { addresses } }
  });
  const accountOf = new Map(
    data?.accountsBulk.map((account) => [
      account.address.toLowerCase(),
      account as AccountFragment
    ])
  );
  const rows = shown.filter(
    (recent) =>
      !isAccount(recent) || loading || accountOf.has(recent.value.toLowerCase())
  );

  if (rows.length === 0) {
    return null;
  }

  const pick = (recent: SearchRecent) => {
    hapticSelection();
    addRecent(recent);
    onPick?.();
  };

  const remove = (recent: SearchRecent) => {
    hapticSelection();
    removeRecent(recent);

    if (rows.length === 1) {
      setIsClearing(true);
    }

    setLeaving(keyOf(recent));
    window.setTimeout(
      () => {
        setShown((current) => current.filter((entry) => entry !== recent));
        setLeaving(null);
      },
      motionWaitMs("base", 0)
    );
  };

  const clear = () => {
    hapticSelection();
    clearRecents();
    setIsClearing(true);
    window.setTimeout(() => setShown([]), motionWaitMs("base", 0));
  };

  const inset = isCompact ? "px-3" : "px-4 sm:px-5";

  return (
    <section
      aria-label={t("search.recentTitle")}
      className={cn(FOLD_CLASS, isClearing ? FOLDED_CLASS : UNFOLDED_CLASS)}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "flex min-h-11 items-center justify-between gap-3",
            inset
          )}
        >
          <h2
            className={cn(
              "min-w-0 py-2 font-bold text-text-primary leading-snug tracking-tight",
              isCompact ? "text-sm" : "text-lg"
            )}
          >
            {t("search.recentTitle")}
          </h2>
          <button
            className={cn(
              "-mr-2 inline-flex h-11 shrink-0 items-center rounded-full px-2 font-medium text-sm text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={clear}
            type="button"
          >
            {t("search.clearRecents")}
          </button>
        </div>
        <ul className="m-0 list-none">
          {rows.map((recent) => {
            const account = accountOf.get(recent.value.toLowerCase());
            const id = `recent-${keyOf(recent)}`;
            const label = account ? getAccount(account).name : recent.value;

            return (
              <li
                className={cn(
                  FOLD_CLASS,
                  leaving === keyOf(recent) ? FOLDED_CLASS : UNFOLDED_CLASS
                )}
                key={keyOf(recent)}
              >
                <div
                  className={cn(SEARCH_ROW_CLASS, "min-h-0 overflow-hidden")}
                >
                  {isAccount(recent) ? (
                    account ? (
                      <AccountLink
                        account={account}
                        aria-labelledby={id}
                        className={SEARCH_ROW_TARGET_CLASS}
                        data-row-target=""
                        draggable={false}
                        onClick={() => pick(recent)}
                      >
                        {null}
                      </AccountLink>
                    ) : null
                  ) : (
                    <Link
                      aria-labelledby={id}
                      className={SEARCH_ROW_TARGET_CLASS}
                      data-row-target=""
                      draggable={false}
                      onClick={() => pick(recent)}
                      to={`/search?q=${encodeURIComponent(recent.value)}`}
                    />
                  )}
                  <div
                    className={cn(
                      "pointer-events-none relative flex items-center gap-3 py-1.5",
                      inset
                    )}
                  >
                    {isAccount(recent) ? (
                      account ? (
                        <AccountRow.Root account={account} className="shrink-0">
                          <AccountRow.Avatar
                            size={isCompact ? "compact" : "md"}
                          />
                        </AccountRow.Root>
                      ) : (
                        <Skeleton
                          className={cn(
                            "shrink-0 rounded-avatar",
                            isCompact ? "size-9" : "size-11"
                          )}
                        />
                      )
                    ) : (
                      <span
                        aria-hidden
                        className={cn(
                          "flex shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-secondary",
                          isCompact ? "size-9" : "size-11"
                        )}
                      >
                        <ClockIcon className="size-icon-md" />
                      </span>
                    )}
                    <div
                      className={cn(SEARCH_ROW_HEAD_CLASS, "min-w-0 flex-1")}
                    >
                      <div className="min-w-0 flex-1" id={id}>
                        {account ? (
                          <>
                            <AccountNameWithPremiumBadge
                              address={account.address}
                              className={cn(SEARCH_ROW_NAME_CLASS, "flex")}
                              name={getAccount(account).name}
                              nameOverflow="fade"
                            />
                            <span
                              className={cn(SEARCH_ROW_META_CLASS, "block")}
                              translate="no"
                            >
                              @{getAccount(account).username}
                            </span>
                          </>
                        ) : isAccount(recent) ? (
                          <span className="block space-y-1.5">
                            <Skeleton className="h-3.5 w-32 rounded" />
                            <Skeleton className="h-3 w-20 rounded" />
                          </span>
                        ) : (
                          <span
                            className="block truncate font-medium text-base text-text-primary leading-snug"
                            translate="no"
                          >
                            {recent.value}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      aria-label={formatTranslation(t("search.removeRecent"), {
                        name: label
                      })}
                      // The cross, not its target, ends on the row's edge.
                      className={cn(
                        "pointer-events-auto -mr-4 flex size-11 shrink-0 items-center justify-center rounded-full text-text-tertiary transition-colors duration-150 ease-standard hover:text-text-primary",
                        FOCUS_RING_CLASS
                      )}
                      onClick={() => remove(recent)}
                      type="button"
                    >
                      <XMarkIcon aria-hidden className="size-icon-sm" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default memo(RecentSearches);
