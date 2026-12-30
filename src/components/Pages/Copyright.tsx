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
import { copyrightContent } from "@/i18n/locales/pages/copyright";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void copyrightContent.load(getInitialLocale());

const Copyright = () => {
  const { locale } = useLocale();
  const content = usePageContent(copyrightContent, locale);
  const { notification, notice } = content.sections;

  const description = resolveMarketingPageDescription(locale, "copyright");

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/copyright",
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
          <H4 className="mb-5">{notification.heading}</H4>
          <div className="space-y-5">
            <p className="leading-relaxed">{notification.p1}</p>
            <p className="leading-relaxed">{notification.p2}</p>
            <p className="linkify leading-relaxed">
              {notification.dmcaBefore}
              <Link
                rel="noreferrer noopener"
                target="_blank"
                to={content.dmcaUrl}
              >
                {content.dmcaUrl}
              </Link>
              {notification.dmcaAfter}
            </p>
            <p className="leading-relaxed">{notification.p4}</p>
          </div>

          <H4 className="mt-8 mb-5">{notice.heading}</H4>
          <div className="space-y-5">
            {notice.steps.map((step) => (
              <p className="leading-relaxed" key={step}>
                {step}
              </p>
            ))}
            <div className="space-y-5">
              <p className="leading-relaxed">{notice.statementsIntro}</p>
              <ul className="ml-5 list-inside list-disc space-y-5">
                {notice.statements.map((statement) => (
                  <li className="leading-relaxed" key={statement}>
                    {statement}
                  </li>
                ))}
              </ul>
            </div>
            <p className="leading-relaxed">{notice.step5}</p>
            <p className="leading-relaxed">{notice.deliver}</p>
            <p className="leading-relaxed">{notice.agentName}</p>
            <p className="linkify leading-relaxed">
              {notice.emailLabel}{" "}
              <Link to={`mailto:${notice.email}`}>{notice.email}</Link>
            </p>
          </div>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Copyright);
