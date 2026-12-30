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
import { termsContent } from "@/i18n/locales/pages/terms";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void termsContent.load(getInitialLocale());

const Terms = () => {
  const { locale } = useLocale();
  const content = usePageContent(termsContent, locale);
  const { sections } = content;
  const description = resolveMarketingPageDescription(
    locale,
    "terms",
    content.metaDescription
  );

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/terms",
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
            {sections.overview.paragraphs.map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>

          <H4 className="mt-8 mb-5">{sections.generalConditions.heading}</H4>
          <p className="leading-relaxed">
            {sections.generalConditions.paragraphs[0]}
          </p>

          <H4 className="mt-8 mb-5">{sections.services.heading}</H4>
          <div className="space-y-5">
            {sections.services.paragraphs.slice(0, 4).map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
            <ul className="list-inside list-disc space-y-3">
              {sections.services.listItems.map((item) => (
                <li className="leading-relaxed" key={item}>
                  {item}
                </li>
              ))}
            </ul>
            <p className="leading-relaxed">{sections.services.paragraphs[4]}</p>
            <p className="leading-relaxed">
              <b className="leading-relaxed">{sections.services.walletBold}</b>
            </p>
            {sections.services.paragraphs.slice(5).map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>

          <H4 className="mt-8 mb-5">{sections.accuracy.heading}</H4>
          <div className="space-y-5">
            {sections.accuracy.paragraphs.map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>

          <H4 className="mt-8 mb-5">{sections.modification.heading}</H4>
          <p className="leading-relaxed">
            {sections.modification.paragraphs[0]}
          </p>

          <H4 className="mt-8 mb-5">{sections.thirdParty.heading}</H4>
          <div className="space-y-5">
            {sections.thirdParty.paragraphs.map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>

          <H4 className="mt-8 mb-5">{sections.personalInfo.heading}</H4>
          <p className="linkify leading-relaxed">
            {sections.personalInfo.beforeLink}{" "}
            <Link to="/privacy">{content.privacyPolicy}</Link>.
          </p>

          <H4 className="mt-8 mb-5">{sections.prohibited.heading}</H4>
          <div className="space-y-5">
            {sections.prohibited.paragraphs.map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
            <p className="leading-relaxed">{sections.prohibited.intro}</p>
            <ul className="list-inside list-disc space-y-2">
              {sections.prohibited.listItems.map((item) => (
                <li className="leading-relaxed" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <H4 className="mt-8 mb-5">{sections.assumptionOfRisk.heading}</H4>
          <p className="leading-relaxed">
            {sections.assumptionOfRisk.paragraphs[0]}
          </p>

          <H4 className="mt-8 mb-5">{sections.refund.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">
              <b>{sections.refund.p1Bold}</b>
              {sections.refund.p1Text}
            </p>
            <p className="linkify leading-relaxed">
              <b>{sections.refund.p2Bold}</b> {sections.refund.p2Before}{" "}
              <Link to="/support">{content.supportCenter}</Link>.
            </p>
            <p className="leading-relaxed">{sections.refund.p3}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.disclaimer.heading}</H4>
          <p className="leading-relaxed">{sections.disclaimer.paragraphs[0]}</p>

          <H4 className="mt-8 mb-5">{sections.termination.heading}</H4>
          <div className="space-y-5">
            {sections.termination.paragraphs.map((paragraph) => (
              <p className="leading-relaxed" key={paragraph}>
                {paragraph}
              </p>
            ))}
          </div>

          <H4 className="mt-8 mb-5">{sections.contact.heading}</H4>
          <p className="leading-relaxed">
            {sections.contact.text} {sections.contact.email}
          </p>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Terms);
