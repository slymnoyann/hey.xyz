import { memo } from "react";
import { Link } from "react-router";
import DeveloperGuideCode from "@/components/Pages/DeveloperGuideCode";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import { H3, H4 } from "@/components/Shared/UI/Typography";
import { LENS_GLOBAL_FEED } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import cn from "@/helpers/cn";
import {
  CREATE_POST_MUTATION,
  CREATE_POST_REQUEST_EXAMPLE,
  HEADLESS_PIPELINE,
  PAY_FOR_INTERACTION_EXAMPLE
} from "@/helpers/developerGuideSnippets";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { buildHowToPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { developerContent } from "@/i18n/locales/pages/developer";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void developerContent.load(getInitialLocale());

const HEY_APP = CONTRACTS.app;
const GRAPHQL = "https://api.lens.xyz/graphql";
const GROVE = "https://api.grove.storage";
const RPC = "https://rpc.lens.xyz";
const LENS_DOCS = "https://lens.xyz/docs/protocol";

interface AddressRowProps {
  label: string;
  value: string;
}

const AddressRow = ({ label, value }: AddressRowProps) => {
  const { t } = useLocale();
  const copyValue = useCopyToClipboard(value, t("settings.common.copied"));

  const handleCopy = (): void => {
    void copyValue();
  };

  return (
    <button
      aria-label={label}
      className={cn(
        "flex min-h-11 w-full flex-col gap-0.5 px-3 py-2.5 text-left",
        FOCUS_RING_CLASS,
        SURFACE_WELL_CLASS
      )}
      onClick={handleCopy}
      type="button"
    >
      <span className="font-medium text-sm text-text-primary">{label}</span>
      <span className="break-all font-mono text-text-secondary text-xs">
        {value}
      </span>
    </button>
  );
};

const Developer = () => {
  const { locale, t } = useLocale();
  const content = usePageContent(developerContent, locale);
  const description = resolveMarketingPageDescription(
    locale,
    "developer",
    content.metaDescription
  );
  const jsonLd = buildHowToPageJsonLd(
    "/developer",
    content.pageTitle,
    description,
    [
      ...content.clients.steps.map((step) => ({
        name: step.title,
        text: step.body
      })),
      ...content.publish.steps.map((step) => ({
        name: step.title,
        text: step.body
      })),
      ...content.bot.steps.map((step) => ({
        name: step.title,
        text: step.body
      }))
    ]
  );

  const toc = [
    { href: "#overview", label: content.toc.overview },
    { href: "#clients", label: content.toc.clients },
    { href: "#contracts", label: content.toc.contracts },
    { href: "#fees", label: content.toc.fees },
    { href: "#publish", label: content.toc.publish },
    { href: "#hey-news", label: content.toc.bot },
    { href: "#resources", label: content.toc.resources }
  ];

  return (
    <PageLayout
      canonicalPath="/developer"
      description={description}
      jsonLd={jsonLd}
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
        <div className="flex flex-col gap-10 p-4 sm:p-6 md:p-8">
          <nav aria-label={content.title} className="flex flex-wrap gap-2">
            {toc.map((item) => (
              <a
                className={cn(
                  "min-h-9 rounded-full px-3 py-1.5 text-sm text-text-secondary ring-1 ring-border-default transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
                  FOCUS_RING_CLASS
                )}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <section className="max-w-2xl space-y-4" id="overview">
            <H3>{content.overview.heading}</H3>
            {content.overview.paragraphs.map((paragraph) => (
              <p
                className="text-text-secondary leading-relaxed"
                key={paragraph}
              >
                {paragraph}
              </p>
            ))}
          </section>

          <section className="max-w-2xl space-y-4" id="clients">
            <H3>{content.clients.heading}</H3>
            <p className="text-text-secondary leading-relaxed">
              {content.clients.intro}
            </p>
            <ol className="space-y-5">
              {content.clients.steps.map((step, index) => (
                <li className="space-y-1" key={step.title}>
                  <H4>
                    {index + 1}. {step.title}
                  </H4>
                  <p className="text-text-secondary leading-relaxed">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
            <ul className="list-outside space-y-2 pl-5 text-text-secondary">
              {content.clients.notes.map((note) => (
                <li className="list-disc leading-relaxed" key={note}>
                  {note}
                </li>
              ))}
            </ul>
            <DeveloperGuideCode
              code={CREATE_POST_MUTATION}
              copyLabel={content.copyLabel}
            />
            <DeveloperGuideCode
              code={CREATE_POST_REQUEST_EXAMPLE}
              copyLabel={content.copyLabel}
            />
            <DeveloperGuideCode
              code={PAY_FOR_INTERACTION_EXAMPLE}
              copyLabel={content.copyLabel}
            />
          </section>

          <section className="space-y-4" id="contracts">
            <H3>{content.contracts.heading}</H3>
            <p className="max-w-2xl text-text-secondary leading-relaxed">
              {content.contracts.intro}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <AddressRow label={content.contracts.rows.app} value={HEY_APP} />
              <AddressRow
                label={content.contracts.rows.postRule}
                value={CONTRACTS.socialPaymentPostRule}
              />
              <AddressRow
                label={content.contracts.rows.actionHub}
                value={CONTRACTS.actionHub}
              />
              <AddressRow
                label={content.contracts.rows.action}
                value={CONTRACTS.socialPaymentAction}
              />
              <AddressRow
                label={content.contracts.rows.feed}
                value={LENS_GLOBAL_FEED}
              />
              <AddressRow
                label={content.contracts.rows.graphql}
                value={GRAPHQL}
              />
              <AddressRow label={content.contracts.rows.grove} value={GROVE} />
              <AddressRow label={content.contracts.rows.rpc} value={RPC} />
            </div>
          </section>

          <section className="max-w-2xl space-y-4" id="fees">
            <H3>{content.fees.heading}</H3>
            <p className="text-text-secondary leading-relaxed">
              {content.fees.intro}
            </p>
            <ul className="list-outside space-y-2 pl-5 text-text-secondary">
              {content.fees.bullets.map((bullet) => (
                <li className="list-disc leading-relaxed" key={bullet}>
                  {bullet}
                </li>
              ))}
            </ul>
          </section>

          <section className="max-w-2xl space-y-4" id="publish">
            <H3>{content.publish.heading}</H3>
            <p className="text-text-secondary leading-relaxed">
              {content.publish.intro}
            </p>
            <ol className="space-y-5">
              {content.publish.steps.map((step, index) => (
                <li className="space-y-1" key={step.title}>
                  <H4>
                    {index + 1}. {step.title}
                  </H4>
                  <p className="text-text-secondary leading-relaxed">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
            <DeveloperGuideCode
              code={HEADLESS_PIPELINE}
              copyLabel={content.copyLabel}
            />
          </section>

          <section className="max-w-2xl space-y-4" id="hey-news">
            <H3>{content.bot.heading}</H3>
            <p className="text-text-secondary leading-relaxed">
              {content.bot.intro}
            </p>
            <ol className="space-y-5">
              {content.bot.steps.map((step, index) => (
                <li className="space-y-1" key={step.title}>
                  <H4>
                    {index + 1}. {step.title}
                  </H4>
                  <p className="text-text-secondary leading-relaxed">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
            <ul className="list-outside space-y-2 pl-5 text-text-secondary">
              {content.bot.notes.map((note) => (
                <li className="list-disc leading-relaxed" key={note}>
                  {note}
                </li>
              ))}
            </ul>
            <p className="linkify leading-relaxed">
              <Link to="/u/heynews">@heynews</Link>
            </p>
          </section>

          <section className="max-w-2xl space-y-3" id="resources">
            <H3>{content.resources.heading}</H3>
            <p className="text-text-secondary leading-relaxed">
              {content.resources.intro}
            </p>
            <ul className="flex flex-col gap-2">
              <li>
                <Link className="hover:underline" to="/social-payment">
                  {t("footer.socialPayment")}
                </Link>
              </li>
              <li>
                <Link className="hover:underline" to="/how-it-works">
                  {t("footer.howItWorks")}
                </Link>
              </li>
              <li>
                <Link className="hover:underline" to="/embed">
                  {t("footer.embed")}
                </Link>
              </li>
              <li>
                <Link className="hover:underline" to="/bot">
                  HeyBot
                </Link>
              </li>
              <li>
                <a
                  className="hover:underline"
                  href={LENS_DOCS}
                  rel="noreferrer noopener"
                  target="_blank"
                >
                  lens.xyz/docs
                </a>
              </li>
            </ul>
          </section>
        </div>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Developer);
