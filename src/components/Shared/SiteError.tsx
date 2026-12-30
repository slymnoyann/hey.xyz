import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import { H3 } from "@/components/Shared/UI/Typography";
import { WATERMARK_ON_CANVAS_CLASS } from "@/helpers/designSystem";
import { LocaleContext } from "@/hooks/localeContext";
import { createTranslator } from "@/i18n/createTranslator";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import { loadLocaleMessages } from "@/i18n/localeRegistry";

const SUPPORT_EMAIL = "support@hey.xyz";

const FALLBACK = {
  copied: "Copied",
  copyDetails: "Copy error details",
  description: "Please refresh the page. If it keeps happening, tell us.",
  refresh: "Refresh",
  reportHint: "Report this error to the Hey team.",
  supportEmail: SUPPORT_EMAIL,
  title: "Something went wrong"
} as const;

interface SiteErrorProps {
  componentStack?: string;
  message?: string;
  name?: string;
  stack?: string;
}

const resolveLabel = (translated: string, key: string, fallback: string) =>
  !translated || translated === key ? fallback : translated;

const buildErrorReport = ({
  componentStack = "",
  message = "",
  name = "",
  stack = ""
}: SiteErrorProps): string => {
  const lines = [
    "Hey error report",
    `Support: ${SUPPORT_EMAIL}`,
    `Time: ${new Date().toISOString()}`,
    typeof window !== "undefined" ? `URL: ${window.location.href}` : null,
    typeof navigator !== "undefined"
      ? `User-Agent: ${navigator.userAgent}`
      : null,
    `Name: ${name || "Error"}`,
    `Message: ${message || "Unknown error"}`,
    stack ? `Stack:\n${stack}` : null,
    componentStack ? `Component stack:\n${componentStack}` : null
  ];

  return lines.filter(Boolean).join("\n\n");
};

const SiteError = ({
  componentStack = "",
  message = "",
  name = "",
  stack = ""
}: SiteErrorProps) => {
  const localeContext = useContext(LocaleContext);
  const [messagesVersion, setMessagesVersion] = useState(0);
  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    let isActive = true;
    const locale = localeContext?.locale ?? getInitialLocale();

    void loadLocaleMessages(locale)
      .then(() => {
        if (isActive) {
          setMessagesVersion((version) => version + 1);
        }
      })
      .catch(() => {
        // Keep hardcoded fallbacks if locale modules fail to load.
      });

    return () => {
      isActive = false;
    };
  }, [localeContext?.locale]);

  const t = useMemo(() => {
    if (localeContext?.t) {
      return localeContext.t;
    }

    return createTranslator(getInitialLocale());
  }, [localeContext, messagesVersion]);

  const title = resolveLabel(
    t("shared.error.title"),
    "shared.error.title",
    FALLBACK.title
  );
  const description = resolveLabel(
    t("shared.error.description"),
    "shared.error.description",
    FALLBACK.description
  );
  const reportHint = resolveLabel(
    t("shared.error.reportHint"),
    "shared.error.reportHint",
    FALLBACK.reportHint
  );
  const supportEmail = resolveLabel(
    t("shared.error.supportEmail"),
    "shared.error.supportEmail",
    FALLBACK.supportEmail
  );
  const refresh = resolveLabel(
    t("shared.error.refresh"),
    "shared.error.refresh",
    FALLBACK.refresh
  );
  const copyDetails = resolveLabel(
    t("shared.error.copyDetails"),
    "shared.error.copyDetails",
    FALLBACK.copyDetails
  );
  const copied = resolveLabel(
    t("shared.error.copied"),
    "shared.error.copied",
    FALLBACK.copied
  );

  const errorReport = useMemo(
    () => buildErrorReport({ componentStack, message, name, stack }),
    [componentStack, message, name, stack]
  );

  const mailtoHref = useMemo(() => {
    const subject = encodeURIComponent("Hey error report");
    const body = encodeURIComponent(errorReport);
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  }, [errorReport]);

  const handleRefresh = () => {
    location.reload();
  };

  const handleCopyDetails = useCallback(async () => {
    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error("Clipboard API not available");
      }

      await navigator.clipboard.writeText(errorReport);
      setHasCopied(true);
      try {
        toast.success(copied);
      } catch {
        // Toast host may be outside this boundary.
      }
      window.setTimeout(() => setHasCopied(false), 2500);
    } catch {
      try {
        toast.error(t("common.copyFailed"));
      } catch {
        //
      }
    }
  }, [copied, errorReport, t]);

  return (
    <Card
      className="relative mx-auto w-full max-w-xl overflow-hidden rounded-control shadow-card"
      variant="panel"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(42rem_18rem_at_50%_-4rem,rgb(251_58_93/0.07),transparent_70%)]"
      />
      <span aria-hidden className={WATERMARK_ON_CANVAS_CLASS}>
        500
      </span>
      <div className="relative flex flex-col items-center px-6 pt-28 pb-12 text-center md:pt-36">
        <div aria-hidden className="mb-5 flex items-center gap-x-2">
          <span className="h-1 w-8 rounded-full bg-brand-500" />
          <span className="h-1 w-2 rounded-full bg-brand-500/50" />
          <span className="h-1 w-1 rounded-full bg-brand-500/30" />
        </div>
        <H3 as="h1" className="mb-2">
          {title}
        </H3>
        <p className="mb-2 max-w-sm text-text-secondary">{description}</p>
        <p className="mb-1 max-w-sm text-sm text-text-secondary">
          {reportHint}
        </p>
        <a
          className="mb-6 font-medium text-brand-text text-sm underline-offset-2 hover:underline"
          href={mailtoHref}
        >
          {supportEmail}
        </a>
        <div className="flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            className="w-full sm:w-auto"
            onClick={handleRefresh}
            size="lg"
            type="button"
          >
            {refresh}
          </Button>
          <Button
            aria-label={copyDetails}
            className="w-full sm:w-auto"
            onClick={() => void handleCopyDetails()}
            outline
            size="lg"
            type="button"
          >
            {hasCopied ? copied : copyDetails}
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default SiteError;
