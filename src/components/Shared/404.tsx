import { Link, useLocation } from "react-router";
import MetaTags from "@/components/Common/MetaTags";
import HomeRedirect from "@/components/Shared/HomeRedirect";
import { buttonVariants } from "@/components/Shared/UI/Button";
import { H3 } from "@/components/Shared/UI/Typography";
import { usePostKeepAliveVisible } from "@/context/PostKeepAliveContext";
import { useProfileKeepAliveVisible } from "@/context/ProfileKeepAliveContext";
import { WATERMARK_ON_CANVAS_CLASS } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface Custom404Props {
  /**
   * The handle the visitor asked for when a profile route resolves to nothing.
   * A missing account is not a missing page: echoing the handle is the only way
   * the reader can see the typo that caused this.
   */
  accountHandle?: string;
}

const Custom404 = ({ accountHandle }: Custom404Props) => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  // A post or profile page stays mounted, unseen, under the one opened from
  // it: from there it must not lead anyone away.
  const isPostVisible = usePostKeepAliveVisible();
  const isProfileVisible = useProfileKeepAliveVisible();
  const isAccountMiss = Boolean(accountHandle);
  const title = isAccountMiss
    ? t("shared.notFound.accountTitle")
    : t("shared.notFound.title");
  const message = isAccountMiss
    ? formatTranslation(t("shared.notFound.accountMessage"), {
        handle: accountHandle ?? ""
      })
    : t("shared.notFound.message");

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10" data-page-shell="">
      <MetaTags title={t("shared.notFound.pageTitle")} />
      <div className="relative overflow-hidden rounded-control border-0 bg-surface-raised p-0 shadow-card dark:bg-surface-raised">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(42rem_18rem_at_50%_-4rem,rgb(251_58_93/0.07),transparent_70%)]"
        />
        <span aria-hidden className={WATERMARK_ON_CANVAS_CLASS}>
          404
        </span>
        <div className="relative flex flex-col items-center px-6 pt-28 pb-12 text-center md:pt-36">
          <div aria-hidden className="mb-5 flex items-center gap-x-2">
            <span className="h-1 w-8 rounded-full bg-brand-500" />
            <span className="h-1 w-2 rounded-full bg-brand-500/50" />
            <span className="h-1 w-1 rounded-full bg-brand-500/30" />
          </div>
          <H3 as="h1" className="mb-2">
            {title}
          </H3>
          <p className="mb-6 max-w-sm text-text-secondary">{message}</p>
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <Link
              className={buttonVariants({ size: "lg" })}
              to={isAccountMiss ? "/search" : "/"}
            >
              {isAccountMiss
                ? t("shared.notFound.accountSearch")
                : t("shared.notFound.goHome")}
            </Link>
            {/* Two ways on, whatever is missing: a lone "home" was a dead end
                for someone who came for one account or post. */}
            <Link
              className={buttonVariants({ outline: true, size: "lg" })}
              to={isAccountMiss ? "/" : "/search"}
            >
              {isAccountMiss ? t("shared.notFound.goHome") : t("navbar.search")}
            </Link>
          </div>
          {isPostVisible && isProfileVisible ? (
            <HomeRedirect key={pathname} pathname={pathname} />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default Custom404;
