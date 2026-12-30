import type { ChangeEvent } from "react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import SmallSingleAccountShimmer from "@/components/Shared/Shimmer/SmallSingleAccountShimmer";
import Card from "@/components/Shared/UI/Card";
import { useIsDialogLeaving } from "@/components/Shared/UI/DialogPresence";
import Input from "@/components/Shared/UI/Input";
import { rankAccountResults } from "@/helpers/search/rankAccountSearch";
import useAccountSearchExtras from "@/hooks/useAccountSearchExtras";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFragment,
  AccountsOrderBy,
  type AccountsRequest,
  PageSize,
  useAccountsLazyQuery
} from "@/indexer/generated";
import SmallSingleAccount from "./SmallSingleAccount";

interface SearchAccountsProps {
  error?: boolean;
  errorMessage?: string;
  hideDropdown?: boolean;
  inputId?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onAccountSelected: (account: AccountFragment) => void;
  placeholder?: string;
  value: string;
}

interface DropdownPosition {
  left: number;
  top: number;
  width: number;
}

const SearchAccounts = ({
  error = false,
  errorMessage,
  hideDropdown = false,
  inputId,
  onChange,
  onAccountSelected,
  placeholder,
  value
}: SearchAccountsProps) => {
  const { t } = useLocale();
  const searchPlaceholder = placeholder ?? t("sidebar.searchPlaceholder");
  const [searchAccounts, { data, loading }] = useAccountsLazyQuery();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [dropdownPosition, setDropdownPosition] =
    useState<DropdownPosition | null>(null);

  const isDialogLeaving = useIsDialogLeaving();
  // The list is laid over the page, so it cannot leave along with a dialog.
  const shouldShowDropdown =
    !(hideDropdown || isDialogLeaving) && value.length > 0;
  const { extras, popularityOf, tierOf } = useAccountSearchExtras(
    value,
    shouldShowDropdown
  );
  const serverAccounts = data?.accounts?.items;
  const accounts = useMemo(
    () =>
      serverAccounts
        ? rankAccountResults([...serverAccounts, ...extras], {
            popularityOf,
            query: value,
            tierOf
          })
        : undefined,
    [extras, popularityOf, serverAccounts, tierOf, value]
  );

  const updateDropdownPosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor || !shouldShowDropdown) {
      setDropdownPosition(null);
      return;
    }

    const rect = anchor.getBoundingClientRect();
    setDropdownPosition({
      left: rect.left,
      top: rect.bottom + 8,
      width: rect.width
    });
  }, [shouldShowDropdown]);

  useLayoutEffect(() => {
    updateDropdownPosition();
  }, [updateDropdownPosition, accounts?.length, loading, value]);

  useEffect(() => {
    if (!shouldShowDropdown) {
      return;
    }

    const handleReposition = () => {
      updateDropdownPosition();
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [shouldShowDropdown, updateDropdownPosition]);

  const handleSearch = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event);

    const keyword = event.target.value;
    const request: AccountsRequest = {
      filter: { searchBy: { localNameQuery: keyword } },
      orderBy: AccountsOrderBy.BestMatch,
      pageSize: PageSize.Fifty
    };

    searchAccounts({ variables: { request } });
  };

  const handleAccountSelect = (account: AccountFragment) => {
    onAccountSelected(account);
  };

  const dropdown =
    shouldShowDropdown && dropdownPosition
      ? createPortal(
          <div
            className="fixed z-top"
            style={{
              left: dropdownPosition.left,
              top: dropdownPosition.top,
              width: dropdownPosition.width
            }}
          >
            <Card
              className="max-h-[min(24rem,50vh)] overflow-y-auto py-2 shadow-elevated"
              variant="panel"
            >
              {loading ? (
                <div aria-busy="true">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      className="px-4 py-2"
                      key={`search-small-account-skeleton-${index}`}
                    >
                      <SmallSingleAccountShimmer />
                    </div>
                  ))}
                  <span className="sr-only">{t("search.searchingUsers")}</span>
                </div>
              ) : accounts && accounts.length > 0 ? (
                accounts.slice(0, 7).map((account) => (
                  <button
                    className="flex w-full cursor-pointer px-4 py-2 text-left transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
                    key={account.address}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      handleAccountSelect(account);
                    }}
                    type="button"
                  >
                    <SmallSingleAccount account={account} />
                  </button>
                ))
              ) : (
                <div className="px-4 py-2">
                  {t("shared.search.noMatchingUsers")}
                </div>
              )}
            </Card>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="relative w-full" ref={anchorRef}>
        <Input
          error={error}
          errorMessage={errorMessage}
          id={inputId}
          onChange={handleSearch}
          placeholder={searchPlaceholder}
          type="text"
          value={value}
        />
      </div>
      {dropdown}
    </>
  );
};

export default SearchAccounts;
