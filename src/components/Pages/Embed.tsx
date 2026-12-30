import { memo, useEffect, useMemo, useState } from "react";
import DocSurface from "@/components/Pages/DocSurface";
import PageHeader from "@/components/Pages/PageHeader";
import PageLayout from "@/components/Shared/PageLayout";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
import { H4 } from "@/components/Shared/UI/Typography";
import { buildPostEmbedSnippet } from "@/helpers/buildPostSharePayload";
import cn from "@/helpers/cn";
import { isHeyEmbedResizeMessage } from "@/helpers/embedResize";
import { isSameOrigin } from "@/helpers/isSameOrigin";
import { parseHeyPostSlugFromUrl } from "@/helpers/parseHeyPostSlugFromUrl";
import { buildMarketingPageJsonLd } from "@/helpers/seo/buildJsonLd";
import { resolveMarketingPageDescription } from "@/helpers/seo/resolveMarketingMetaDescription";
import { readOriginForRender } from "@/helpers/ssr/serverOrigin";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";

const EXAMPLE_POST_SLUG = "2ypt62ghww0v3new4jh";
const DEFAULT_PREVIEW_HEIGHT = 320;

const Embed = () => {
  const { locale, t } = useLocale();
  const [postLink, setPostLink] = useState("");
  const [previewHeight, setPreviewHeight] = useState(DEFAULT_PREVIEW_HEIGHT);

  const parsedSlug = useMemo(
    () => parseHeyPostSlugFromUrl(postLink),
    [postLink]
  );
  const activeSlug = parsedSlug ?? EXAMPLE_POST_SLUG;
  const hasInvalidLink = postLink.trim().length > 0 && !parsedSlug;

  const snippet = useMemo(
    () => buildPostEmbedSnippet(activeSlug, "light"),
    [activeSlug]
  );
  const copySnippet = useCopyToClipboard(snippet, t("embedPage.codeCopied"));
  const previewSrc = useMemo(
    () => `${readOriginForRender()}/embed/posts/${activeSlug}?theme=light`,
    [activeSlug]
  );
  const description = resolveMarketingPageDescription(locale, "embed");

  useEffect(() => {
    setPreviewHeight(DEFAULT_PREVIEW_HEIGHT);
  }, [activeSlug]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isSameOrigin(event)) {
        return;
      }

      if (!isHeyEmbedResizeMessage(event.data)) {
        return;
      }

      setPreviewHeight(Math.ceil(event.data.height));
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  return (
    <PageLayout
      description={description}
      jsonLd={buildMarketingPageJsonLd(
        "/embed",
        t("embedPage.pageTitle"),
        description
      )}
      title={t("embedPage.pageTitle")}
    >
      <DocSurface>
        <PageHeader title={t("embedPage.title")} variant="document" />
        <div className="mx-auto flex max-w-[42rem] flex-col gap-8 p-6 md:p-8">
          <p className="max-w-2xl text-text-secondary leading-relaxed">
            {t("embedPage.intro")}
          </p>

          <section className="flex flex-col gap-3">
            <H4>{t("embedPage.linkHeading")}</H4>
            <Input
              aria-label={t("embedPage.linkLabel")}
              errorMessage={
                hasInvalidLink ? t("embedPage.linkInvalid") : undefined
              }
              label={t("embedPage.linkLabel")}
              onChange={(event) => setPostLink(event.target.value)}
              placeholder={t("embedPage.linkPlaceholder")}
              type="url"
              value={postLink}
            />
            {postLink.trim() ? null : (
              <p className="text-sm text-text-secondary">
                {t("embedPage.linkDefaultHint")}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <H4>{t("embedPage.previewHeading")}</H4>
            <div
              className={cn(
                "overflow-hidden",
                SURFACE_WELL_FRAMED_CLASS,
                "p-3"
              )}
            >
              <iframe
                className="block w-full max-w-[550px] rounded-control border-0 bg-surface-raised"
                height={previewHeight}
                key={activeSlug}
                loading="lazy"
                src={previewSrc}
                style={{ height: previewHeight }}
                title={t("embedPage.previewHeading")}
              />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <H4>{t("embedPage.codeHeading")}</H4>
              <Button
                aria-label={t("embedPage.copyCode")}
                onClick={copySnippet}
                outline
                size="sm"
              >
                {t("embedPage.copyCode")}
              </Button>
            </div>
            <pre
              className={cn(
                "overflow-x-auto whitespace-pre-wrap break-all",
                SURFACE_WELL_FRAMED_CLASS,
                "p-4 text-text-primary text-xs leading-relaxed"
              )}
            >
              {snippet}
            </pre>
            <p className="text-sm text-text-secondary leading-relaxed">
              {t("embedPage.note")}
            </p>
          </section>
        </div>
      </DocSurface>
    </PageLayout>
  );
};

export default memo(Embed);
