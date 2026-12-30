import { memo } from "react";
import { Link } from "react-router";
import DocBody from "@/components/Pages/DocBody";
import DocSteps from "@/components/Pages/DocSteps";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import SocialPaymentFeeTable from "@/components/Pages/SocialPaymentFeeTable";
import PageLayout from "@/components/Shared/PageLayout";
import { H4 } from "@/components/Shared/UI/Typography";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { buildHowToPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { howItWorksContent } from "@/i18n/locales/pages/howItWorks";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void howItWorksContent.load(getInitialLocale());

import { getPagesShared } from "@/i18n/locales/pages/shared";

const withSymbol = (text: string) =>
  text.replaceAll("{symbol}", NATIVE_TOKEN_SYMBOL);

const HowItWorks = () => {
  const { locale } = useLocale();
  const content = usePageContent(howItWorksContent, locale);
  const shared = getPagesShared(locale);
  const { sections } = content;
  const description = resolveMarketingPageDescription(
    locale,
    "howItWorks",
    content.metaDescription
  );
  const howToJsonLd = buildHowToPageJsonLd(
    "/how-it-works",
    content.pageTitle,
    description,
    [
      {
        name: withSymbol(sections.whatHeyIs.heading),
        text: withSymbol(
          `${sections.whatHeyIs.beforeLink}Lens${sections.whatHeyIs.afterLink}`
        )
      },
      {
        name: withSymbol(sections.wallet.heading),
        text: withSymbol(sections.wallet.paragraph)
      },
      {
        name: withSymbol(sections.creating.heading),
        text: withSymbol(
          `${sections.creating.p1} ${sections.creating.p2Before}${sections.creating.p2Bold}${sections.creating.p2After}`
        )
      },
      {
        name: withSymbol(sections.walletPrompts.heading),
        text: withSymbol(
          `${sections.walletPrompts.beforeBold}${sections.walletPrompts.bold}${sections.walletPrompts.afterBold}`
        )
      },
      {
        name: withSymbol(sections.networkFees.heading),
        text: withSymbol(
          `${sections.networkFees.p1}${sections.networkFees.p1Bold}${sections.networkFees.p1After} ${sections.networkFees.p2} ${sections.networkFees.p3Before}${sections.networkFees.p3Bold}${sections.networkFees.p3After}`
        )
      },
      {
        name: withSymbol(sections.costs.heading),
        text: withSymbol(
          `${sections.costs.p1} ${sections.costs.p2Before}${sections.costs.termsLink}${sections.costs.p2After}`
        )
      },
      {
        name: withSymbol(sections.storage.heading),
        text: withSymbol(
          `${sections.storage.beforePrivacy}${sections.storage.privacyLink}${sections.storage.afterPrivacy}`
        )
      }
    ]
  );

  return (
    <PageLayout
      description={description}
      jsonLd={howToJsonLd}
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
          {sections.summary ? (
            <section
              aria-label={withSymbol(sections.summary.heading)}
              className={cn(SURFACE_WELL_FRAMED_CLASS, "mb-10 p-5 sm:p-6")}
            >
              {/* Not an h4: the summary is not a section of its own, so it
                  stays out of the on-this-page menu. */}
              <p className="mb-4 font-semibold text-base text-text-primary">
                {withSymbol(sections.summary.heading)}
              </p>
              <DocSteps
                steps={sections.summary.points.map((point) =>
                  withSymbol(point)
                )}
              />
            </section>
          ) : null}
          <H4 className="mb-5">{withSymbol(sections.whatHeyIs.heading)}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.whatHeyIs.beforeLink}
              <Link
                rel="noreferrer noopener"
                target="_blank"
                to={content.lensUrl}
              >
                {shared.lensProtocol}
              </Link>
              {sections.whatHeyIs.afterLink}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.wallet.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.wallet.paragraph}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.creating.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {withSymbol(sections.creating.p1)}
            </p>
            <p className="leading-relaxed">
              {sections.creating.p2Before}
              <b className="leading-relaxed">{sections.creating.p2Bold}</b>
              {sections.creating.p2After}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.walletPrompts.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.walletPrompts.beforeBold}
              <b className="leading-relaxed">{sections.walletPrompts.bold}</b>
              {sections.walletPrompts.afterBold}
            </p>
          </div>

          <H4 className="mt-8 mb-5">
            {withSymbol(sections.networkFees.heading)}
          </H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {withSymbol(sections.networkFees.p1)}
              <b className="leading-relaxed">{sections.networkFees.p1Bold}</b>
              {sections.networkFees.p1After}
            </p>
            <p className="leading-relaxed">
              {withSymbol(sections.networkFees.p2)}
            </p>
            <SocialPaymentFeeTable locale={locale} />
            <p className="leading-relaxed">
              {sections.networkFees.p3Before}
              <b className="leading-relaxed">{sections.networkFees.p3Bold}</b>
              {sections.networkFees.p3After}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.costs.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.costs.p1}</p>
            <p className="linkify leading-relaxed">
              {sections.costs.p2Before}
              <Link to="/terms">{sections.costs.termsLink}</Link>
              {sections.costs.p2After}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.storage.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.storage.beforePrivacy}
              <Link to="/privacy">{sections.storage.privacyLink}</Link>
              {sections.storage.afterPrivacy}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.learnMore.heading}</H4>
          <div className="space-y-5">
            <ul className="list-inside list-disc space-y-2">
              <li className="linkify leading-relaxed">
                <Link
                  rel="noreferrer noopener"
                  target="_blank"
                  to={content.lensDocsUrl}
                >
                  {sections.learnMore.lensDocs}
                </Link>
              </li>
              <li className="linkify leading-relaxed">
                <Link to="/support">{sections.learnMore.support}</Link>
              </li>
              <li className="linkify leading-relaxed">
                <Link to="/terms">{sections.learnMore.terms}</Link>
              </li>
              <li className="linkify leading-relaxed">
                <Link to="/privacy">{sections.learnMore.privacy}</Link>
              </li>
            </ul>
          </div>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(HowItWorks);
