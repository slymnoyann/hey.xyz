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
import { guidelinesContent } from "@/i18n/locales/pages/guidelines";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void guidelinesContent.load(getInitialLocale());

const Guidelines = () => {
  const { locale } = useLocale();
  const content = usePageContent(guidelinesContent, locale);
  const { sections } = content;

  const description = resolveMarketingPageDescription(locale, "guidelines");

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/guidelines",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <DocSurface>
        <PageHeader title={content.title} variant="document" />
        <DocBody>
          <div className="space-y-5">
            <p className="leading-relaxed">{content.intro}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.safety.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.safety.intro}</p>
            <ul className="list-inside list-disc space-y-2">
              {sections.safety.listItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <H4 className="mt-8 mb-5">{sections.nudity.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.nudity.intro}</p>
            <ul className="list-inside list-disc space-y-2">
              {sections.nudity.listItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="leading-relaxed">{sections.nudity.outro}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.spam.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.spam.intro}</p>
            <ul className="list-inside list-disc space-y-2">
              {sections.spam.listItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="leading-relaxed">{sections.spam.outro}</p>
          </div>

          <H4 className="mt-8 mb-5">{sections.impersonation.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{sections.impersonation.p1}</p>
            <p className="leading-relaxed">{sections.impersonation.p2}</p>
            <H4 className="mt-8 mb-5">
              {sections.impersonation.suspension.heading}
            </H4>
            <p className="leading-relaxed">
              {sections.impersonation.suspension.p1}
            </p>
            <p className="leading-relaxed">
              {sections.impersonation.suspension.p2}
            </p>
            <p className="font-bold leading-relaxed">
              {sections.impersonation.suspension.bold}
            </p>
          </div>

          <H4 className="mt-8 mb-5">{sections.copyright.heading}</H4>
          <p className="leading-relaxed">{sections.copyright.text}</p>

          <H4 className="mt-8 mb-5">{sections.feedback.heading}</H4>
          <p className="linkify leading-relaxed">
            {sections.feedback.beforeLink}
            <Link to="mailto:support@hey.xyz">
              {sections.feedback.contactUs}
            </Link>
            .
          </p>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Guidelines);
