import { memo } from "react";
import AccountHoverCard from "@/components/Shared/Account/AccountHoverCard";
import AccountLink from "@/components/Shared/Account/AccountLink";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import PostLink from "@/components/Shared/Post/PostLink";
import Slug from "@/components/Shared/Slug";
import getAccount from "@/helpers//getAccount";
import { buildPostTimestampLinkLabel } from "@/helpers/accessibleLinkLabels";
import cn from "@/helpers/cn";
import { TOUCH_TARGET_EXPAND_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleDateTime } from "@/helpers/intl/formatLocaleDateTime";
import { useLocale } from "@/hooks/useLocale";
import useRelativeTimeLabel from "@/hooks/useRelativeTimeLabel";
import type { AccountFragment, AnyPostFragment } from "@/indexer/generated";

/**
 * Always one line: name handle · time. The handle gives way first, then the
 * name; time never does.
 *
 * Type: display name is `text-sm sm:text-base` + semibold (same as AccountRow).
 * Handle and timestamp share `text-sm leading-none` muted meta.
 */
export const POST_ACCOUNT_CONTAINER_CLASS =
  "min-w-0 flex-1 overflow-x-visible overflow-y-visible";

export const POST_ACCOUNT_GRID_CLASS =
  "flex min-w-0 flex-nowrap items-center gap-x-1.5";

export const POST_ACCOUNT_PRIMARY_SLOT_CLASS = "contents";

export const POST_ACCOUNT_NAME_SLOT_CLASS = "min-w-0 shrink";

export const POST_ACCOUNT_TIME_SLOT_CLASS =
  "flex shrink-0 items-center gap-x-1.5 whitespace-nowrap";

/** Gives way before the name does: on a narrow phone the name was one letter. */
export const POST_ACCOUNT_HANDLE_SLOT_CLASS = "min-w-0 max-w-[40%] shrink-[6]";

export const POST_ACCOUNT_META_TEXT_CLASS =
  "descender-safe text-sm text-text-secondary";

/**
 * The handle and the time, in what the name leaves of the line. The handle
 * shows a few letters or nothing: without room for them the two take a line
 * each. Lines stack upwards here, so the time is on the top one, in its usual
 * place right after the name, and the handle on the one below, out of sight.
 */
const META_SLOT_CLASS =
  "-my-2.5 flex h-10 min-w-min flex-1 flex-wrap-reverse content-end items-center gap-x-1.5 gap-y-4 overflow-y-clip pt-2.5";
const HANDLE_LINK_CLASS = "flex h-5 w-[4ch] max-w-max grow items-center";

/**
 * Above the link's enlarged touch area: that invisible layer would otherwise
 * take the pointer, and the name would neither underline nor open its preview.
 */
const NAME_TRIGGER_CLASS = "z-raised block min-w-0 max-w-full";

interface PostAccountProps {
  account: AccountFragment;
  post: AnyPostFragment;
  showTimestamp?: boolean;
  timestamp: Date;
}

const PostAccount = ({
  account,
  post,
  showTimestamp = true,
  timestamp
}: PostAccountProps) => {
  const { locale } = useLocale();
  const relativeTimeLabel = useRelativeTimeLabel(
    showTimestamp ? timestamp : null,
    locale
  );
  const { name, username } = getAccount(account);
  const absoluteTimestamp = timestamp
    ? formatLocaleDateTime(timestamp, "postTimestampTooltip", locale)
    : "";

  return (
    <div className={POST_ACCOUNT_CONTAINER_CLASS}>
      <div className={POST_ACCOUNT_GRID_CLASS}>
        <AccountLink
          account={account}
          className={cn(
            POST_ACCOUNT_NAME_SLOT_CLASS,
            TOUCH_TARGET_EXPAND_CLASS,
            // 24px tall for touch; the margin cancels the padding.
            "group/post-name -mb-1 block overflow-visible pb-1 outline-hidden"
          )}
          title={name}
        >
          <AccountHoverCard
            address={account.address}
            className={NAME_TRIGGER_CLASS}
            username={account.username?.localName}
          >
            <AccountNameWithPremiumBadge
              address={account.address}
              className="max-w-full text-sm sm:text-base"
              name={name}
              nameClassName="underline-offset-2 hover:underline group-hover/post-name:underline group-focus-visible/post-name:underline"
            />
          </AccountHoverCard>
        </AccountLink>
        <div className={META_SLOT_CLASS}>
          <AccountLink
            account={account}
            className={cn(
              HANDLE_LINK_CLASS,
              TOUCH_TARGET_EXPAND_CLASS,
              "text-sm text-text-secondary outline-hidden"
            )}
            title={`@${username}`}
          >
            <Slug
              className="descender-safe block truncate"
              prefix="@"
              slug={username}
            />
          </AccountLink>
          {showTimestamp && timestamp ? (
            <span className={cn(POST_ACCOUNT_TIME_SLOT_CLASS, "h-5")}>
              {/* Meta size, not the name's: at 15px the dot sat on another
                  baseline than the 13px handle and time beside it. */}
              <span aria-hidden className={POST_ACCOUNT_META_TEXT_CLASS}>
                ·
              </span>
              <PostLink
                aria-label={buildPostTimestampLinkLabel(
                  absoluteTimestamp,
                  username
                )}
                className={cn(
                  POST_ACCOUNT_META_TEXT_CLASS,
                  TOUCH_TARGET_EXPAND_CLASS
                )}
                post={post}
                title={absoluteTimestamp}
              >
                {relativeTimeLabel}
              </PostLink>
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default memo(PostAccount);
