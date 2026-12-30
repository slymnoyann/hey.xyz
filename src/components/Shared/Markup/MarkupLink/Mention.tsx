import { Link } from "react-router";
import AccountHoverCard from "@/components/Shared/Account/AccountHoverCard";
import GroupLink from "@/components/Shared/Group/GroupLink";
import Slug from "@/components/Shared/Slug";
import { Regex } from "@/data/regex";
import {
  findPostMentionForTitle,
  localHandleFromAccountMention,
  mentionLocalSlug
} from "@/helpers/resolvePostMentionLookup";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useCaptureHomeFeedBeforeNavigate from "@/hooks/useCaptureHomeFeedBeforeNavigate";
import type { MarkupLinkProps } from "@/types/misc";

const accountHandleFromTitle = (title: string): string | null => {
  if (!title.startsWith("@")) {
    return null;
  }

  const name = mentionLocalSlug(title);

  if (!name || !Regex.username.test(name)) {
    return null;
  }

  return name;
};

const AccountMentionLink = ({
  address,
  interactiveLinks,
  name
}: {
  address?: string;
  interactiveLinks: boolean;
  name: string;
}) => {
  const captureHomeFeedBeforeNavigate = useCaptureHomeFeedBeforeNavigate();

  if (!interactiveLinks) {
    return <Slug prefix="@" slug={name} useBrandColor />;
  }

  const path = `/u/${name}`;

  return (
    <Link
      className="underline-offset-2 outline-hidden hover:underline focus-visible:underline"
      onClick={(event) => {
        stopEventPropagation(event);
        // Like an author's name: the feed stays where it is, behind the page.
        captureHomeFeedBeforeNavigate(path);
      }}
      to={path}
    >
      <AccountHoverCard
        address={address}
        className="inline-flex min-w-0 max-w-full underline-offset-2 hover:underline"
        username={name}
      >
        <Slug prefix="@" slug={name} useBrandColor />
      </AccountHoverCard>
    </Link>
  );
};

const Mention = ({
  interactiveLinks = true,
  mentions,
  title
}: MarkupLinkProps) => {
  if (!title) {
    return null;
  }

  const mention = findPostMentionForTitle(mentions, title);

  // Only text the post actually tagged becomes a link. A pasted `@name` whose
  // account was not found is stored as plain text (no entry in `mentions`);
  // linking it anyway sent readers to profiles that do not exist, e.g.
  // `@ethos_networkhttps://…`. Bios and group descriptions pass their own
  // `getMentions(...)` list, so they keep linking every handle as before.
  if (!mention) {
    return title;
  }

  if (mention.__typename === "GroupMention") {
    const displayName = mention.replace.to;

    if (!interactiveLinks) {
      return <Slug slug={displayName} useBrandColor />;
    }

    return (
      <GroupLink
        address={mention.replace.from.slice(1)}
        className="underline-offset-2 outline-hidden hover:underline focus-visible:underline"
        onClick={stopEventPropagation}
      >
        <Slug slug={displayName} useBrandColor />
      </GroupLink>
    );
  }

  if (mention.__typename === "AccountMention" || "account" in mention) {
    const name = localHandleFromAccountMention(mention);

    return (
      <AccountMentionLink
        address={mention.account || undefined}
        interactiveLinks={interactiveLinks}
        name={name}
      />
    );
  }

  const name = accountHandleFromTitle(title);

  if (!name) {
    return title;
  }

  return <AccountMentionLink interactiveLinks={interactiveLinks} name={name} />;
};

export default Mention;
