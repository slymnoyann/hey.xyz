import { memo } from "react";
import { Link } from "react-router";
import DocAccordion from "@/components/Pages/DocAccordion";
import DocBody from "@/components/Pages/DocBody";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import SocialPaymentCalculator from "@/components/Pages/SocialPaymentCalculator";
import SocialPaymentFeeTable from "@/components/Pages/SocialPaymentFeeTable";
import PageLayout from "@/components/Shared/PageLayout";
import { H4 } from "@/components/Shared/UI/Typography";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { buildFaqPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { socialPaymentContent } from "@/i18n/locales/pages/socialPayment";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void socialPaymentContent.load(getInitialLocale());

import { socialPaymentPage as socialPaymentPageEn } from "@/i18n/locales/pages/socialPayment/en";

const withSymbol = (text: string) =>
  text.replaceAll("{symbol}", NATIVE_TOKEN_SYMBOL);

const SocialPayment = () => {
  const { locale, t } = useLocale();
  const content = usePageContent(socialPaymentContent, locale);
  const { sections } = content;
  const description = resolveMarketingPageDescription(
    locale,
    "socialPayment",
    content.metaDescription
  );
  const leaderboardItem =
    sections.more.items.leaderboard ??
    socialPaymentPageEn.sections.more.items.leaderboard;
  const { items: moreItems } = sections.more;
  const faqJsonLd = buildFaqPageJsonLd(
    "/social-payment",
    content.pageTitle,
    description,
    [
      {
        answer: withSymbol(sections.intro.paragraph),
        question: withSymbol(sections.intro.heading)
      },
      {
        answer: withSymbol(
          `${sections.earn.paragraph} ${sections.earn.bullets.join(" ")}`
        ),
        question: withSymbol(sections.earn.heading)
      },
      ...sections.scenarios.items.map((item) => ({
        answer: withSymbol(item.answer),
        question: withSymbol(item.question)
      })),
      {
        answer: withSymbol(sections.pay.paragraph),
        question: withSymbol(sections.pay.heading)
      }
    ]
  );

  return (
    <PageLayout
      description={description}
      jsonLd={faqJsonLd}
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
          <H4 className="mb-4 text-text-primary">{sections.intro.heading}</H4>
          <p className="max-w-2xl text-base text-text-secondary leading-relaxed">
            {withSymbol(sections.intro.paragraph)}
          </p>

          <H4 className="mt-10 mb-4 text-text-primary">
            {sections.earn.heading}
          </H4>
          <div className="max-w-2xl space-y-4">
            <p className="leading-relaxed">{sections.earn.paragraph}</p>
            <ul className="list-outside space-y-3 pl-5">
              {sections.earn.bullets.map((bullet) => (
                <li className="list-disc leading-relaxed" key={bullet}>
                  {bullet}
                </li>
              ))}
            </ul>
          </div>

          <H4 className="mt-10 mb-4 text-text-primary">
            {sections.scenarios.heading}
          </H4>
          <div className="max-w-2xl space-y-5">
            <p className="leading-relaxed">{sections.scenarios.intro}</p>
            <DocAccordion
              items={sections.scenarios.items.map((item) => ({
                answer: withSymbol(item.answer),
                question: item.question
              }))}
            />
          </div>

          <H4 className="mt-10 mb-4 text-text-primary">
            {sections.fees.heading}
          </H4>
          <div className="max-w-2xl space-y-4">
            <p className="leading-relaxed">
              {withSymbol(sections.fees.example)}
            </p>
            <p className="leading-relaxed">
              {withSymbol(sections.fees.tableIntro)}
            </p>
            <SocialPaymentCalculator locale={locale} />
            <SocialPaymentFeeTable locale={locale} />
            <p className="text-text-secondary leading-relaxed">
              {sections.fees.note}
            </p>
          </div>

          <H4 className="mt-10 mb-4 text-text-primary">
            {sections.pay.heading}
          </H4>
          <p className="max-w-2xl leading-relaxed">
            {withSymbol(sections.pay.paragraph)}
          </p>

          <H4 className="mt-10 mb-4 text-text-primary">
            {sections.more.heading}
          </H4>
          <ul className="max-w-2xl list-outside space-y-3 pl-5">
            <li className="linkify list-disc leading-relaxed">
              {moreItems.ownPosts.beforeLink}
              <Link to="/how-it-works">{moreItems.ownPosts.linkLabel}</Link>
              {moreItems.ownPosts.afterLink}
            </li>
            <li className="linkify list-disc leading-relaxed">
              {moreItems.wallet.beforeWalletLink}
              <Link to="/wallet">{moreItems.wallet.walletLabel}</Link>
              {moreItems.wallet.betweenLinks}
              <Link to="/terms">{moreItems.wallet.termsLabel}</Link>
              {moreItems.wallet.afterTerms}
            </li>
            <li className="linkify list-disc leading-relaxed">
              {moreItems.changes.beforeLink}
              <Link to="/how-it-works">{moreItems.changes.linkLabel}</Link>
              {moreItems.changes.afterLink}
            </li>
            <li className="linkify list-disc leading-relaxed">
              {leaderboardItem.beforeLink}
              <Link to="/social-payment/leaderboard">
                {leaderboardItem.linkLabel}
              </Link>
              {leaderboardItem.afterLink}
            </li>
            <li className="linkify list-disc leading-relaxed">
              <Link to="/developer">{t("footer.developer")}</Link>
            </li>
          </ul>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(SocialPayment);
