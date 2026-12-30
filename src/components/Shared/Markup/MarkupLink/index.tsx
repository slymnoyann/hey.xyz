import { findPostMentionForTitle } from "@/helpers/resolvePostMentionLookup";
import type { MarkupLinkProps } from "@/types/misc";
import ExternalLink from "./ExternalLink";
import Hashtag from "./Hashtag";
import Mention from "./Mention";

const isGroupAddressHash = (title: string): boolean =>
  /^#0x[a-fA-F0-9]{40}$/i.test(title);

const MarkupLink = ({
  interactiveLinks = true,
  linkPreviewUrl,
  markupContent,
  mentions,
  title
}: MarkupLinkProps) => {
  if (!title) {
    return null;
  }

  if (title.startsWith("@")) {
    return (
      <Mention
        interactiveLinks={interactiveLinks}
        mentions={mentions}
        title={title}
      />
    );
  }

  if (title.startsWith("#")) {
    const mention = findPostMentionForTitle(mentions, title);

    if (mention || isGroupAddressHash(title)) {
      return (
        <Mention
          interactiveLinks={interactiveLinks}
          mentions={mentions}
          title={title}
        />
      );
    }

    return <Hashtag interactiveLinks={interactiveLinks} title={title} />;
  }

  if (title.startsWith("$")) {
    return <Hashtag interactiveLinks={interactiveLinks} title={title} />;
  }

  return (
    <ExternalLink
      interactiveLinks={interactiveLinks}
      linkPreviewUrl={linkPreviewUrl}
      markupContent={markupContent}
      title={title}
    />
  );
};

export default MarkupLink;
