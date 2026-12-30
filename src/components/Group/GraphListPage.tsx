import { lazy, Suspense, useCallback } from "react";
import { Link, useLocation } from "react-router";
import { PROFILE_PAGE_SHELL_CLASS } from "@/components/Account/profileLayout";
import Custom404 from "@/components/Shared/404";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import {
  buildGroupGraphListPath,
  type GroupGraphListKind,
  parseGroupGraphListRoute
} from "@/helpers/groupGraphListPaths";
import { hapticSelection } from "@/helpers/haptics";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useGroupRouteAddress from "@/hooks/useGroupRouteAddress";
import { useLocale } from "@/hooks/useLocale";
import { useGroupQuery } from "@/indexer/generated";

const Members = lazy(() => import("@/components/Group/Members"));
const Admins = lazy(() => import("@/components/Group/Admins/Admins"));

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
    className={cn(
      "relative flex min-h-11 flex-1 items-center justify-center px-3 font-semibold text-sm outline-none transition-colors focus-visible:bg-surface-hover",
      isActive
        ? "text-text-primary"
        : "text-text-secondary hover:text-text-primary"
    )}
    onClick={() => {
      hapticSelection();
    }}
    to={to}
  >
    {label}
    {isActive ? (
      <span
        aria-hidden
        className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand-500"
      />
    ) : null}
  </Link>
);

const GroupGraphListPage = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  // The path may name the slug (`/g/crypto/members`); the address comes from
  // the resolved route, only the list kind from the path.
  const { address, notFound } = useGroupRouteAddress();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const kind: GroupGraphListKind =
    parseGroupGraphListRoute(pathname)?.kind ?? "members";

  const { data, error, loading, refetch } = useGroupQuery({
    skip: !address,
    variables: { request: { group: address } }
  });

  const group = data?.group;
  const groupName = group?.metadata?.name?.trim() || t("navbar.groups");
  const membersPath = address
    ? buildGroupGraphListPath(address, "members")
    : "";
  const managersPath = address
    ? buildGroupGraphListPath(address, "managers")
    : "";

  const pageTitle =
    kind === "managers" ? t("group.admins.title") : t("group.members.title");

  const handleTitleClick = useCallback(() => {
    hapticSelection();
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  // Only what does not exist is missing: a slug still being looked up shows
  // the skeleton, a lost connection offers another try.
  const isMissing =
    !group && (error ? isLensInputNotFoundError(error) : data?.group === null);

  if (notFound || isMissing) {
    return <Custom404 />;
  }

  return (
    <PageLayoutFeed
      hideAuthButtons
      noIndex
      title={`${pageTitle} · ${groupName}`}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path={address ? `/g/${address}` : undefined} />}
        onTitleClick={handleTitleClick}
        resetKey={`${address}-${kind}`}
        title={pageTitle}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
        trailing={
          membersPath && managersPath ? (
            <div className="flex border-border-default border-b">
              <GraphListTabLink
                isActive={kind === "members"}
                label={t("group.members.title")}
                to={membersPath}
              />
              <GraphListTabLink
                isActive={kind === "managers"}
                label={t("group.admins.title")}
                to={managersPath}
              />
            </div>
          ) : null
        }
      />
      <div className={PROFILE_PAGE_SHELL_CLASS}>
        {error && !group ? (
          <ErrorMessage
            className="m-5"
            error={error}
            onRetry={refetch}
            title={
              kind === "managers"
                ? t("group.admins.failedToLoad")
                : t("group.members.failedToLoad")
            }
          />
        ) : !group || loading ? (
          <AccountListShimmer />
        ) : (
          <Suspense fallback={<AccountListShimmer />}>
            {kind === "managers" ? (
              <Admins group={group} layout="page" />
            ) : (
              <Members group={group} layout="page" />
            )}
          </Suspense>
        )}
      </div>
    </PageLayoutFeed>
  );
};

export default GroupGraphListPage;
