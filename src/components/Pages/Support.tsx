import {
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
  ClipboardDocumentIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  LockClosedIcon,
  ScaleIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";
import { type ComponentType, memo, type SVGProps } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import usePageContent from "@/hooks/usePageContent";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { getPagesShared } from "@/i18n/locales/pages/shared";
import { supportContent } from "@/i18n/locales/pages/support";

// The route chunk owns this module: start the locale fetch as soon as it
// evaluates so the fallback waits only on the network, not on chunk order.
// `load` never rejects (failures cache English), so Suspense cannot loop.
void supportContent.load(getInitialLocale());

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

interface HelpLink {
  description: string;
  external?: boolean;
  href: string;
  icon: Icon;
  label: string;
}

const copyText = async (value: string, message: string) => {
  hapticSelection();

  try {
    await navigator.clipboard.writeText(value);
    toast.success(message, { id: "support-copy" });
  } catch {
    // Clipboard blocked: the address stays visible and selectable.
  }
};

const HelpCard = ({
  description,
  external,
  href,
  icon: Icon,
  label
}: HelpLink) => {
  const className = cn(
    "group flex min-h-11 items-start gap-3 rounded-control border border-border-default p-4 transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover",
    FOCUS_RING_CLASS
  );
  const body = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-text">
        <Icon aria-hidden className="size-icon-sm" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-sm text-text-primary">
          {label}
          {external ? (
            <ArrowTopRightOnSquareIcon
              aria-hidden
              className="size-icon-xs text-text-secondary"
            />
          ) : null}
        </span>
        <span className="mt-0.5 block text-pretty text-sm text-text-secondary leading-snug">
          {description}
        </span>
      </span>
    </>
  );

  return external ? (
    <a
      className={className}
      href={href}
      rel="noreferrer noopener"
      target="_blank"
    >
      {body}
    </a>
  ) : (
    <Link className={className} to={href}>
      {body}
    </Link>
  );
};

const Support = () => {
  const { locale } = useLocale();
  const content = usePageContent(supportContent, locale);
  const shared = getPagesShared(locale);
  const description = resolveMarketingPageDescription(locale, "support");

  const helpLinks: HelpLink[] = [
    {
      description: shared.supportDescHowItWorks,
      href: "/how-it-works",
      icon: BookOpenIcon,
      label: content.links.howItWorks
    },
    {
      description: shared.supportDescGuidelines,
      href: "/guidelines",
      icon: ShieldCheckIcon,
      label: content.links.guidelines
    },
    {
      description: shared.supportDescTerms,
      href: "/terms",
      icon: DocumentTextIcon,
      label: content.links.terms
    },
    {
      description: shared.supportDescPrivacy,
      href: "/privacy",
      icon: LockClosedIcon,
      label: content.links.privacy
    },
    {
      description: shared.supportDescLensPrivacy,
      external: true,
      href: "https://www.lens.xyz/privacy",
      icon: LockClosedIcon,
      label: content.links.lensPrivacy
    },
    {
      description: shared.supportDescCopyright,
      href: "/copyright",
      icon: ScaleIcon,
      label: content.links.copyright
    }
  ];

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/support",
        content.pageTitle,
        description
      )}
      title={content.pageTitle}
    >
      <DocSurface>
        <PageHeader title={content.title} variant="document" />
        <div className="space-y-8 px-6 py-8 md:px-8">
          <div className="mx-auto max-w-[42rem] space-y-8">
            <section
              aria-labelledby="support-contact"
              className={cn(SURFACE_WELL_FRAMED_CLASS, "p-5 sm:p-6")}
            >
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-text">
                  <EnvelopeIcon aria-hidden className="size-icon-lg" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    className="font-semibold text-lg text-text-primary"
                    id="support-contact"
                  >
                    {shared.supportContactTitle}
                  </h2>
                  <p className="mt-1 text-pretty text-sm text-text-secondary leading-relaxed">
                    {shared.supportContactBody}
                  </p>
                  <p className="mt-3 select-all font-semibold text-base text-text-primary">
                    {content.supportEmail}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        hapticSelection();
                        window.location.href = `mailto:${content.supportEmail}`;
                      }}
                      size="sm"
                      type="button"
                    >
                      <EnvelopeIcon aria-hidden className="size-icon-sm" />
                      {shared.writeEmail}
                    </Button>
                    <Button
                      onClick={() =>
                        void copyText(content.supportEmail, shared.emailCopied)
                      }
                      outline
                      size="sm"
                      type="button"
                    >
                      <ClipboardDocumentIcon
                        aria-hidden
                        className="size-icon-sm"
                      />
                      {shared.copyEmail}
                    </Button>
                  </div>
                </div>
              </div>
            </section>

            <section aria-labelledby="support-help">
              <h2
                className="mb-3 font-semibold text-base text-text-primary"
                id="support-help"
              >
                {shared.supportHelpTitle}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {helpLinks.map((link) => (
                  <HelpCard key={link.href} {...link} />
                ))}
              </div>
            </section>

            <section
              aria-labelledby="support-legal"
              className="flex flex-wrap items-center justify-between gap-3 border-border-default border-t pt-6"
            >
              <div>
                <h2
                  className="font-semibold text-sm text-text-primary"
                  id="support-legal"
                >
                  {shared.supportLegalTitle}
                </h2>
                <a
                  className="mt-0.5 inline-block text-brand-text text-sm underline-offset-2 hover:underline"
                  href={`mailto:${content.legalEmail}`}
                >
                  {content.legalEmail}
                </a>
              </div>
              <Button
                onClick={() =>
                  void copyText(content.legalEmail, shared.emailCopied)
                }
                outline
                size="sm"
                type="button"
              >
                <ClipboardDocumentIcon aria-hidden className="size-icon-sm" />
                {shared.copyEmail}
              </Button>
            </section>
          </div>
        </div>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Support);
