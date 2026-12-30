import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { Link } from "react-router";
import DocBody from "@/components/Pages/DocBody";
import DocSteps from "@/components/Pages/DocSteps";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import { H4 } from "@/components/Shared/UI/Typography";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { referralContent } from "@/i18n/locales/pages/referral";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void referralContent.load(getInitialLocale());

const Referral = () => {
  const { locale } = useLocale();
  const content = usePageContent(referralContent, locale);
  const { sections } = content;

  const description = resolveMarketingPageDescription(locale, "referral");

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/referral",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <DocSurface>
        <PageHeader
          title={content.title}
          updatedAt={content.updatedAt}
          updatedLabel={content.updatedLabel}
          variant="document"
        />
        <DocBody>
          <H4 className="mb-5">{sections.intro.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.intro.paragraph}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.howItWorks.heading}</H4>
          <DocSteps steps={sections.howItWorks.bullets} />

          <H4 className="mt-8 mb-5">{sections.rewards.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.rewards.paragraph}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.eligibility.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.eligibility.paragraph}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.more.heading}</H4>
          <Link
            className="!no-underline mb-5 flex min-h-11 items-center justify-between gap-3 rounded-control bg-brand-500/10 px-4 py-3 font-semibold text-brand-text transition-colors duration-150 ease-standard hover:bg-brand-500/15"
            to="/settings/referral"
          >
            {sections.more.settings.linkLabel}
            <ArrowRightIcon aria-hidden className="size-icon-sm" />
          </Link>
          <div className="space-y-5">
            <ul className="list-inside list-disc space-y-2">
              <li className="linkify leading-relaxed">
                {sections.more.settings.beforeLink}
                <Link to="/settings/referral">
                  {sections.more.settings.linkLabel}
                </Link>
                {sections.more.settings.afterLink}
              </li>
              <li className="linkify leading-relaxed">
                {sections.more.leaderboard.beforeLink}
                <Link to="/leaderboard">
                  {sections.more.leaderboard.linkLabel}
                </Link>
                {sections.more.leaderboard.afterLink}
              </li>
              <li className="linkify leading-relaxed">
                {sections.more.socialPayment.beforeLink}
                <Link to="/social-payment">
                  {sections.more.socialPayment.linkLabel}
                </Link>
                {sections.more.socialPayment.afterLink}
              </li>
            </ul>
          </div>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Referral);
