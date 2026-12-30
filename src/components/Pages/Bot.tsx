import { memo } from "react";
import { Link } from "react-router";
import DeveloperGuideCode from "@/components/Pages/DeveloperGuideCode";
import DocBody from "@/components/Pages/DocBody";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import { H4 } from "@/components/Shared/UI/Typography";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { botContent } from "@/i18n/locales/pages/bot";

// Start the locale fetch as soon as the route chunk evaluates.
void botContent.load(getInitialLocale());

const USER_AGENT = "Mozilla/5.0 (compatible; HeyBot/1.0; +https://hey.xyz/bot)";
const API_USER_AGENT = "Hey/1.0 (+https://hey.xyz/bot)";
const KEY_DIRECTORY =
  "https://hey.xyz/.well-known/http-message-signatures-directory";
const ROBOTS_BLOCK = "User-agent: HeyBot\nDisallow: /";
const ROBOTS_ALLOW = "User-agent: HeyBot\nAllow: /";

const Bot = () => {
  const { locale } = useLocale();
  const content = usePageContent(botContent, locale);
  const { apis, contact, control, identity, limits, visits, what } = content;

  return (
    <PageLayout
      canonicalPath="/bot"
      description={content.metaDescription}
      jsonLd={buildMarketingPageJsonLd(
        "/bot",
        content.pageTitle,
        content.metaDescription
      )}
      title={content.pageTitle}
    >
      <DocSurface>
        <PageHeader
          subtitle={content.subtitle}
          title={content.title}
          updatedAt={content.updatedAt}
          updatedLabel={content.updatedLabel}
          variant="document"
        />
        <DocBody>
          <H4>{what.heading}</H4>
          <div className="space-y-4">
            {what.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <H4>{visits.heading}</H4>
          <ul>
            {visits.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <H4>{limits.heading}</H4>
          <ul>
            {limits.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <H4>{control.heading}</H4>
          <div className="space-y-4">
            <p>{control.intro}</p>
            <p>{control.block}</p>
            <DeveloperGuideCode
              code={ROBOTS_BLOCK}
              copyLabel={content.copyLabel}
            />
            <p>{control.allow}</p>
            <DeveloperGuideCode
              code={ROBOTS_ALLOW}
              copyLabel={content.copyLabel}
            />
            <p>{control.firewall}</p>
            <p>{control.outro}</p>
          </div>

          <H4>{identity.heading}</H4>
          <div className="space-y-4">
            <p>{identity.name}</p>
            <DeveloperGuideCode
              code={USER_AGENT}
              copyLabel={content.copyLabel}
            />
            <p>{identity.signature}</p>
            <p className="break-words">
              <a href={KEY_DIRECTORY} rel="noreferrer noopener" target="_blank">
                {KEY_DIRECTORY}
              </a>
            </p>
            <p>{identity.outro}</p>
          </div>

          <H4>{apis.heading}</H4>
          <div className="space-y-4">
            <p>{apis.intro}</p>
            <DeveloperGuideCode
              code={API_USER_AGENT}
              copyLabel={content.copyLabel}
            />
          </div>

          <H4>{contact.heading}</H4>
          <p>
            {contact.beforeLink}
            <Link to="mailto:support@hey.xyz">support@hey.xyz</Link>
            {contact.afterLink}
          </p>
        </DocBody>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Bot);
