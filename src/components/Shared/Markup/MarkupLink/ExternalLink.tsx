import { Link } from "react-router";
import { getExternalLinkDisplayParts } from "@/helpers/getExternalLinkDisplayParts";
import injectReferrerToUrl from "@/helpers/injectReferrerToUrl";
import { shouldHideInlinePreviewLink } from "@/helpers/isSameLinkAsPreview";
import { isSameOrigin as checkSameOrigin } from "@/helpers/isSameOrigin";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { MarkupLinkProps } from "@/types/misc";

const MAX_PATH_DISPLAY_LEN = 34;

const ExternalLink = ({
  interactiveLinks = true,
  linkPreviewUrl,
  markupContent = "",
  title
}: MarkupLinkProps) => {
  if (!title) {
    return null;
  }

  if (shouldHideInlinePreviewLink(markupContent, title, linkPreviewUrl)) {
    return null;
  }

  const href = sanitizeHttpUrl(
    title.includes("://") ? title : `https://${title}`
  );

  if (!href) {
    return null;
  }

  const url = injectReferrerToUrl(href);
  const parts = getExternalLinkDisplayParts(href);
  const pathDisplay =
    parts?.pathQueryHash && parts.pathQueryHash.length > MAX_PATH_DISPLAY_LEN
      ? `${parts.pathQueryHash.slice(0, MAX_PATH_DISPLAY_LEN - 1)}…`
      : (parts?.pathQueryHash ?? "");
  const inner = parts ? (
    <>
      {parts.hostname}
      {pathDisplay}
    </>
  ) : (
    title
  );

  let isSameOrigin = false;
  let sameOriginTo = url;
  try {
    const u = new URL(url);
    isSameOrigin = checkSameOrigin(u);
    if (isSameOrigin) {
      sameOriginTo = `${u.pathname}${u.search}${u.hash}`;
    }
  } catch {
    isSameOrigin = false;
  }

  const className =
    "inline max-w-full min-w-0 leading-inherit text-brand-text no-underline underline-offset-2 hover:underline";

  if (!interactiveLinks) {
    return (
      <span className={className} title={url}>
        {inner}
      </span>
    );
  }

  if (isSameOrigin) {
    return (
      <Link
        className={className}
        onClick={stopEventPropagation}
        title={url}
        to={sameOriginTo}
      >
        {inner}
      </Link>
    );
  }

  return (
    <a
      className={className}
      href={url}
      onClick={stopEventPropagation}
      rel="ugc nofollow noopener noreferrer"
      target="_blank"
      title={url}
    >
      {inner}
    </a>
  );
};

export default ExternalLink;
