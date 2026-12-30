import { memo } from "react";
import { Link } from "react-router";
import DocBody from "@/components/Pages/DocBody";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import { H4 } from "@/components/Shared/UI/Typography";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { privacyContent } from "@/i18n/locales/pages/privacy";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void privacyContent.load(getInitialLocale());

const ExternalLink = ({
  href,
  children
}: {
  href: string;
  children: string;
}) => (
  <Link rel="noreferrer noopener" target="_blank" to={href}>
    {children}
  </Link>
);

const Privacy = () => {
  const { locale } = useLocale();
  const content = usePageContent(privacyContent, locale);
  const { links, sections } = content;
  const description = resolveMarketingPageDescription(
    locale,
    "privacy",
    content.metaDescription
  );

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/privacy",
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
          <H4 className="mb-5">{sections.overview.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.overview.beforeTerms}{" "}
              <Link to="/terms">{content.termsConditions}</Link>{" "}
              {sections.overview.afterTerms}
            </p>
            <p className="leading-relaxed">{sections.overview.p2}</p>
            <p className="leading-relaxed">{sections.overview.p3}</p>
          </div>

          <H4 className="mt-8 mb-5">
            {sections.informationCollection.heading}
          </H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.informationCollection.intro}
            </p>
            <ul className="list-inside list-disc">
              <li className="leading-relaxed">
                {sections.informationCollection.providedInfo}
              </li>
            </ul>
            <p className="leading-relaxed">
              {sections.informationCollection.optionalInfo}
            </p>
            <p className="leading-relaxed">
              {sections.informationCollection.trackingIntro}
            </p>
            <ul className="list-inside list-disc space-y-3">
              {sections.informationCollection.trackingItems.map((item) => (
                <li className="leading-relaxed" key={item.bold}>
                  <b>{item.bold}</b>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          <H4 className="mt-8 mb-5">{sections.useOfInformation.heading}</H4>
          <p className="leading-relaxed">
            {sections.useOfInformation.paragraph}
          </p>

          <H4 className="mt-8 mb-5">{sections.thirdParties.heading}</H4>
          <p className="leading-relaxed">{sections.thirdParties.paragraph}</p>

          <H4 className="mt-8 mb-5">{sections.analytics.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              {sections.analytics.p1BeforeGoogle}
              <b>{sections.analytics.googleBold}</b>
              {sections.analytics.p1AfterGoogle}
            </p>
            <p className="linkify leading-relaxed">
              {sections.analytics.p2BeforeGooglePrivacy}{" "}
              <ExternalLink href={links.googlePrivacy}>
                {links.googlePrivacy}
              </ExternalLink>{" "}
              {sections.analytics.p2Middle}{" "}
              <ExternalLink href={links.googleAnalyticsInfo}>
                {links.googleAnalyticsInfo}
              </ExternalLink>
              {sections.analytics.p2AfterAnalyticsLink}
            </p>
            <p className="leading-relaxed">{sections.analytics.p3}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.rightsAndChoices.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.rightsAndChoices.intro}</p>
            <ul className="list-inside list-disc space-y-2">
              <li className="leading-relaxed">
                <b>{sections.rightsAndChoices.cookiesAnalytics.bold}</b>
                {sections.rightsAndChoices.cookiesAnalytics.text}{" "}
                <ExternalLink href={links.gaOptOut}>
                  {links.gaOptOut}
                </ExternalLink>
                {sections.rightsAndChoices.cookiesAnalytics.afterOptOutLink}
              </li>
              <li className="linkify leading-relaxed">
                <b>{sections.rightsAndChoices.doNotTrack.bold}</b>
                {sections.rightsAndChoices.doNotTrack.text}{" "}
                <ExternalLink href={links.allAboutDnt}>
                  {links.allAboutDnt}
                </ExternalLink>
                {sections.rightsAndChoices.doNotTrack.afterDntLink}
              </li>
            </ul>
          </div>

          <H4 className="mt-8 mb-5">{sections.dataSecurity.heading}</H4>
          <p className="leading-relaxed">{sections.dataSecurity.paragraph}</p>

          <H4 className="mt-8 mb-5">{sections.children.heading}</H4>
          <p className="leading-relaxed">{sections.children.paragraph}</p>

          <H4 className="mt-8 mb-5">{sections.changesToPolicy.heading}</H4>
          <p className="leading-relaxed">
            {sections.changesToPolicy.paragraph}
          </p>

          <H4 className="mt-8 mb-5">{sections.contact.heading}</H4>
          <p className="leading-relaxed">
            {sections.contact.text} {sections.contact.email}
          </p>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Privacy);
