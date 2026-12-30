import { useCallback, useEffect } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import PremiumComparisonTable from "@/components/Premium/PremiumComparisonTable";
import PremiumHero from "@/components/Premium/PremiumHero";
import PremiumPricingCard from "@/components/Premium/PremiumPricingCard";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import { hapticSelection } from "@/helpers/haptics";
import {
  DEFAULT_PREMIUM_PRICES_WEI,
  getPremiumPriceWeiForTier
} from "@/helpers/premiumSubscription";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolvePremiumPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { useLocale } from "@/hooks/useLocale";
import { pageGuestInviteStore } from "@/store/non-persisted/guest/usePageGuestInviteStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { pendingPremiumTierStore } from "@/store/persisted/usePendingPremiumTierStore";

const GUEST_PRICING_TIERS = [
  PremiumTier.BASIC,
  PremiumTier.PRO,
  PremiumTier.ENTERPRISE
] as const;

/**
 * Premium as a visitor sees it: the plans, the prices and what each tier
 * unlocks, not a card asking them to sign in before they know what for.
 *
 * Prices come from the published defaults instead of a chain read, so the
 * marketing page opens with its numbers and without the wallet layer.
 */
const PremiumGuest = () => {
  const { locale, t } = useLocale();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const { setShowAuthModal } = useAuthModalStore();

  const handleGuestTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  // The plan cards are this page's invitation; the rail card and the bottom
  // bar step back so a visitor sees one "Sign up" here, not three.
  useEffect(() => {
    pageGuestInviteStore.getState().claimInvite();

    return () => {
      pageGuestInviteStore.getState().releaseInvite();
    };
  }, []);

  const handleSelectTier = (tier: PremiumTierValue) => {
    if (tier === PremiumTier.NONE) {
      return;
    }

    hapticSelection();
    pendingPremiumTierStore.getState().setTier(tier);

    try {
      umami.track("premium_guest_plan_select", { tier });
    } catch {
      //
    }

    setShowAuthModal(true, "signup");
  };

  const description = resolvePremiumPageDescription(locale);

  return (
    <PageLayoutFeed
      description={description}
      hideAuthButtons
      jsonLd={buildMarketingPageJsonLd(
        "/premium",
        t("premium.pageTitle"),
        description
      )}
      title={t("premium.pageTitle")}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleGuestTitleClick}
        title={t("premium.pageTitle")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <PremiumHero />
        <div className="space-y-6 p-4 sm:p-5">
          <section aria-label={t("premium.plans.title")} className="space-y-3">
            <h2 className="page-enter font-semibold text-lg text-text-primary [animation-delay:420ms]">
              {t("premium.plans.title")}
            </h2>
            <div className="grid grid-cols-1 items-stretch gap-4 min-[1108px]:grid-cols-3">
              {GUEST_PRICING_TIERS.map((pricingTier, index) => (
                <div
                  className="page-enter flex h-full min-w-0 flex-col"
                  key={pricingTier}
                  style={{ animationDelay: `${480 + index * 90}ms` }}
                >
                  <PremiumPricingCard
                    currentTier={PremiumTier.NONE}
                    expiryUnix={0n}
                    guest
                    isFeatured={pricingTier === PremiumTier.ENTERPRISE}
                    isSubmitting={false}
                    listPriceWei={getPremiumPriceWeiForTier(
                      pricingTier,
                      DEFAULT_PREMIUM_PRICES_WEI
                    )}
                    onSelect={handleSelectTier}
                    tier={pricingTier}
                  />
                </div>
              ))}
            </div>
          </section>

          <PremiumComparisonTable />

          <p className="text-pretty text-sm text-text-secondary leading-relaxed">
            {t("premium.footerNote").replace("{symbol}", NATIVE_TOKEN_SYMBOL)}
          </p>
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default PremiumGuest;
