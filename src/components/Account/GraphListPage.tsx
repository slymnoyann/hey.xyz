import { lazy, Suspense, useCallback, useMemo } from "react";
import { Link, useLocation, useParams } from "react-router";
import { PROFILE_PAGE_SHELL_CLASS } from "@/components/Account/profileLayout";
import Custom404 from "@/components/Shared/404";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import {
  type AccountGraphListKind,
  buildAccountGraphListPath,
  parseAccountGraphListRoute
} from "@/helpers/accountMatchesProfileRoute";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { useAccountQuery } from "@/indexer/generated";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";

const Followers = lazy(() => import("@/components/Shared/Modal/Followers"));
const Following = lazy(() => import("@/components/Shared/Modal/Following"));

const GraphListTabLink = ({
  isActive,
  label,
  to
}: {
  isActive: boolean;
  label: string;
  to: string;
}) => (
  <Link
    aria-current={isActive ? "page" : undefined}
    aria-selected={isActive}
    className={cn(
      "relative flex min-h-11 flex-1 items-center justify-center px-3 text-base outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover/50 focus-visible:bg-surface-hover",
      isActive
        ? "font-bold text-text-primary"
        : "font-medium text-text-secondary hover:text-text-primary"
    )}
    onClick={() => {
      hapticSelection();
    }}
    role="tab"
    to={to}
  >
    <span className="relative flex h-full items-center">
      <span>{label}</span>
      {isActive ? (
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-brand-600 dark:bg-brand-500"
        />
      ) : null}
    </span>
  </Link>
);

const GraphListPage = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const params = useParams<{ address?: string; username?: string }>();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const { cachedAccount } = useAccountLinkStore();

  const route = useMemo(() => {
    const parsed = parseAccountGraphListRoute(pathname);
    if (parsed) {
      return parsed;
    }

    // Fallback when path helpers and params disagree during transitions.
    const kind: AccountGraphListKind = pathname.includes("/following")
      ? "following"
      : "followers";

    if (params.username) {
      return { kind, username: params.username };
    }

    if (params.address) {
      return { address: params.address, kind };
    }

    return null;
  }, [params.address, params.username, pathname]);

  const username = route?.username;
  const addressParam = route?.address;
  const kind = route?.kind ?? "followers";

  const cachedForRoute =
    cachedAccount &&
    ((username && cachedAccount.username?.localName === username) ||
      (addressParam &&
        cachedAccount.address.toLowerCase() === addressParam.toLowerCase()))
      ? cachedAccount
      : null;

  const { data, error, loading, refetch } = useAccountQuery({
    fetchPolicy: cachedForRoute ? "cache-first" : "cache-and-network",
    skip: !username && !addressParam,
    variables: {
      request: {
        ...(addressParam
          ? { address: addressParam }
          : { username: { localName: username as string } })
      }
    }
  });

  const account = data?.account ?? cachedForRoute;
  const accountInfo = account ? getAccount(account) : null;
  const resolvedAddress = account?.address ?? addressParam ?? "";
  const resolvedUsername =
    accountInfo?.username.replace(/^@/, "") || username || "";

  const profileLink = accountInfo?.link
    ? accountInfo.link
    : username
      ? `/u/${username}`
      : addressParam
        ? `/account/${addressParam}`
        : "";

  const followersPath = profileLink
    ? buildAccountGraphListPath(profileLink, "followers")
    : "";
  const followingPath = profileLink
    ? buildAccountGraphListPath(profileLink, "following")
    : "";

  const pageTitle =
    kind === "following" ? t("account.following") : t("account.followers");

  const handleTitleClick = useCallback(() => {
    hapticSelection();
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  // Only what Lens does not know is missing: a lost connection offers another
  // try, and an unknown name used to leave the skeleton standing for good.
  const isMissing =
    !account &&
    (error ? isLensInputNotFoundError(error) : data?.account === null);

  if (!route || isMissing) {
    return <Custom404 accountHandle={username} />;
  }

  return (
    <PageLayoutFeed
      hideAuthButtons
      noIndex
      title={
        resolvedUsername ? `${pageTitle} · @${resolvedUsername}` : pageTitle
      }
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleTitleClick}
        resetKey={`${resolvedAddress}-${kind}`}
        title={pageTitle}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
        trailing={
          followersPath && followingPath ? (
            <div
              aria-label={pageTitle}
              className="flex border-border-subtle border-t"
              role="tablist"
            >
              <GraphListTabLink
                isActive={kind === "followers"}
                label={t("account.followers")}
                to={followersPath}
              />
              <GraphListTabLink
                isActive={kind === "following"}
                label={t("account.following")}
                to={followingPath}
              />
            </div>
          ) : null
        }
      />
      <div className={cn(PROFILE_PAGE_SHELL_CLASS, "border-t-0")}>
        {error && !account ? (
          <ErrorMessage
            className="m-5"
            error={error}
            onRetry={refetch}
            title={
              kind === "following"
                ? t("shared.followers.failedToLoadFollowing")
                : t("shared.followers.failedToLoad")
            }
          />
        ) : !resolvedAddress || (loading && !account) ? (
          <AccountListShimmer />
        ) : (
          <Suspense fallback={<AccountListShimmer />}>
            {kind === "following" ? (
              <Following
                address={resolvedAddress}
                layout="page"
                username={resolvedUsername}
              />
            ) : (
              <Followers
                address={resolvedAddress}
                layout="page"
                username={resolvedUsername}
              />
            )}
          </Suspense>
        )}
      </div>
    </PageLayoutFeed>
  );
};

export default GraphListPage;
