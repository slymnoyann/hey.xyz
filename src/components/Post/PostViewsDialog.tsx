import {
  ArrowTrendingUpIcon,
  BookmarkIcon,
  ChatBubbleBottomCenterTextIcon,
  ChatBubbleLeftIcon,
  ChevronRightIcon,
  HandThumbDownIcon,
  InformationCircleIcon,
  ShoppingBagIcon
} from "@heroicons/react/24/outline";
import { type ComponentType, memo } from "react";
import { Link, useNavigate } from "react-router";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { TipIcon } from "@/components/Shared/Icons/TipIcon";
import { ViewsIcon } from "@/components/Shared/Icons/ViewsIcon";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import { formatNativeTokenAmountLabel } from "@/helpers/formatNativeTokenAmountLabel";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import getTokenImage from "@/helpers/getTokenImage";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { openLoginModal } from "@/helpers/openLoginModal";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { resolveAuthorSocialPaymentDisplayWei } from "@/helpers/socialPaymentEarningsPostHelpers";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import useAuthorSocialPaymentEarningsWei from "@/hooks/useAuthorSocialPaymentEarningsWei";
import { useLocale } from "@/hooks/useLocale";
import { usePostViewChipState } from "@/hooks/usePostViewCount";
import type { PostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface PostViewsDialogProps {
  initialViews?: number;
  onClose: () => void;
  post: PostFragment;
  show: boolean;
}

const ENGAGEMENT_KEYS = [
  "upvotes",
  "downvotes",
  "comments",
  "reposts",
  "quotes",
  "bookmarks",
  "tips",
  "collects"
] as const;

/** Every Hey action taken on the post, dislikes and collects included. */
const countEngagements = (stats: PostFragment["stats"]): number =>
  ENGAGEMENT_KEYS.reduce(
    (total, key) => total + sanitizePostStatCount(stats[key]),
    0
  );

const InfoHint = ({ hint }: { hint: string }) => (
  <Tooltip content={hint} placement="top">
    <button
      aria-label={hint}
      className="relative inline-flex size-5 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard before:absolute before:-inset-3 before:content-[''] hover:text-text-primary"
      type="button"
    >
      <InformationCircleIcon aria-hidden className="size-icon-sm" />
    </button>
  </Tooltip>
);

interface ActionRowProps {
  count?: number;
  icon: ComponentType<{ className?: string }>;
  label: string;
  /** Pre-formatted value (a rate); otherwise `count` is formatted. */
  value?: string;
}

const ActionRow = ({ count = 0, icon: Icon, label, value }: ActionRowProps) => {
  const { locale } = useLocale();

  return (
    <li className="flex min-h-11 items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-secondary">
        <Icon aria-hidden className="size-icon-sm" />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">
        {label}
      </span>
      <span className="font-semibold text-sm text-text-primary tabular-nums">
        {value ?? formatLocaleNumber(count, {}, locale)}
      </span>
    </li>
  );
};

/** The author's own social-payment take on this post, in GHO. */
const EarningsRow = ({ post }: { post: PostFragment }) => {
  const { t } = useLocale();
  const { data, isError, isPending } = useAuthorSocialPaymentEarningsWei(post);
  const amount =
    data === undefined
      ? null
      : formatNativeTokenAmountLabel(
          resolveAuthorSocialPaymentDisplayWei(post, data)
        );

  return (
    <div
      className={cn(
        SURFACE_WELL_FRAMED_CLASS,
        "flex items-center gap-3 px-4 py-3"
      )}
    >
      <img
        alt=""
        className="size-8 shrink-0 rounded-full"
        height={32}
        src={getTokenImage(NATIVE_TOKEN_SYMBOL)}
        width={32}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-sm text-text-primary">
          {t("post.stats.earnings")}
        </span>
        <span className="block text-text-secondary text-xs">
          {t("post.viewStats.earningsHint")}
        </span>
      </span>
      <span className="font-bold text-lg text-text-primary tabular-nums">
        {isPending ? (
          <Skeleton className="h-5 w-16 rounded-control" />
        ) : isError || amount === null ? (
          "—"
        ) : (
          `${amount} ${NATIVE_TOKEN_SYMBOL}`
        )}
      </span>
    </div>
  );
};

/** What the author sees: how Hey reacted to their post. */
const PostViewStats = ({
  initialViews = 0,
  onClose,
  post
}: {
  initialViews?: number;
  onClose: () => void;
  post: PostFragment;
}) => {
  const { locale, t } = useLocale();
  const { count: liveViews } = usePostViewChipState(post.id);
  const views = Math.max(liveViews, initialViews);
  const author = getAccount(post.author);
  const content = markdownToPlainText(getPostData(post.metadata)?.content ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const stats = post.stats;
  const engagements = countEngagements(stats);
  const rate =
    views > 0
      ? formatLocaleNumber(
          engagements / views,
          { maximumFractionDigits: 1, style: "percent" },
          locale
        )
      : null;
  const count = (key: (typeof ENGAGEMENT_KEYS)[number]) =>
    sanitizePostStatCount(stats[key]);

  return (
    <div className="space-y-5 p-5">
      <Link
        className="-mx-2 flex min-h-11 min-w-0 items-center gap-2.5 rounded-control px-2 py-1.5 transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
        onClick={onClose}
        to={`/posts/${post.slug}`}
      >
        <AvatarImage
          alt=""
          className="size-8 shrink-0 rounded-avatar object-cover"
          height={32}
          src={getAvatar(post.author)}
          width={32}
        />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5 text-text-secondary text-xs">
            <AccountNameWithPremiumBadge
              address={post.author.address}
              align="center"
              className="text-text-primary text-xs"
              name={author.name}
            />
            <span aria-hidden>·</span>
            <span className="shrink-0 tabular-nums">
              {formatRelativeOrAbsolute(post.timestamp, locale)}
            </span>
          </span>
          {content ? (
            <span className="block truncate text-sm text-text-primary">
              {content}
            </span>
          ) : null}
        </span>
      </Link>

      <section>
        <h3 className="flex items-center gap-1 font-semibold text-sm text-text-primary">
          {t("post.viewStats.views")}
          <InfoHint hint={t("post.viewStats.viewsHint")} />
        </h3>
        <ul className="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          <ActionRow
            count={views}
            icon={ViewsIcon}
            label={t("post.viewStats.views")}
          />
          <ActionRow
            icon={ArrowTrendingUpIcon}
            label={t("post.viewStats.rate")}
            value={rate ?? "—"}
          />
        </ul>
      </section>

      <section>
        <h3 className="flex items-center gap-1 font-semibold text-sm text-text-primary">
          {t("post.viewStats.engagements")}
          <span className="text-text-secondary tabular-nums">
            {formatLocaleNumber(engagements, {}, locale)}
          </span>
          <InfoHint hint={t("post.viewStats.engagementsHint")} />
        </h3>
        <ul className="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          <ActionRow
            count={count("upvotes")}
            icon={LikeIcon}
            label={t("post.stats.like")}
          />
          <ActionRow
            count={count("downvotes")}
            icon={HandThumbDownIcon}
            label={t("post.stats.dislike")}
          />
          <ActionRow
            count={count("comments")}
            icon={ChatBubbleLeftIcon}
            label={t("post.stats.comment")}
          />
          <ActionRow
            count={count("reposts")}
            icon={RepostIcon}
            label={t("post.stats.repost")}
          />
          <ActionRow
            count={count("quotes")}
            icon={ChatBubbleBottomCenterTextIcon}
            label={t("post.stats.quote")}
          />
          <ActionRow
            count={count("bookmarks")}
            icon={BookmarkIcon}
            label={t("post.stats.bookmark")}
          />
          <ActionRow
            count={count("tips")}
            icon={TipIcon}
            label={t("post.stats.tip")}
          />
          {count("collects") > 0 ? (
            <ActionRow
              count={count("collects")}
              icon={ShoppingBagIcon}
              label={t("post.stats.collect")}
            />
          ) : null}
        </ul>
      </section>

      <EarningsRow post={post} />

      <Link
        className={cn(
          SURFACE_WELL_FRAMED_CLASS,
          "flex min-h-12 items-center gap-3 px-4 py-2.5 transition-colors duration-150 ease-standard hover:bg-surface-hover"
        )}
        onClick={onClose}
        to="/analytics"
      >
        <ViewsIcon
          aria-hidden
          className="size-icon-lg shrink-0 text-brand-text"
        />
        <span className="min-w-0 flex-1 font-semibold text-sm text-text-primary">
          {t("post.viewStats.openAnalytics")}
        </span>
        <ChevronRightIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-text-secondary"
        />
      </Link>
    </div>
  );
};

/** What everyone else sees: the number, and what it means. */
const PostViewsInfo = ({
  initialViews = 0,
  onClose,
  postId
}: {
  initialViews?: number;
  onClose: () => void;
  postId: string;
}) => {
  const { locale, t } = useLocale();
  const { count: liveViews } = usePostViewChipState(postId);
  const views = Math.max(liveViews, initialViews);
  const { currentAccount } = useAccountStore();
  const navigate = useNavigate();

  const handleOwnStats = () => {
    onClose();

    if (currentAccount) {
      navigate("/analytics");
    } else {
      openLoginModal();
    }
  };

  return (
    <div className="flex flex-col items-center px-6 pt-8 pb-6 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-full bg-brand-500/10 text-brand-text"
      >
        <ViewsIcon className="size-icon-xl" />
      </span>
      <p className="mt-4 font-bold text-4xl text-text-primary tabular-nums leading-none">
        {formatLocaleNumber(views, {}, locale)}
      </p>
      <h2 className="mt-2 font-semibold text-base text-text-primary">
        {t("post.viewInfo.title")}
      </h2>
      <p className="mt-1.5 max-w-[18rem] text-pretty text-sm text-text-secondary leading-relaxed">
        {t("post.viewInfo.body")}
      </p>
      <Button className="mt-6 w-full" onClick={handleOwnStats} size="lg">
        {t("post.viewInfo.ownStats")}
      </Button>
      <Button className="mt-2 w-full" onClick={onClose} outline size="lg">
        {t("post.viewInfo.dismiss")}
      </Button>
      <Link
        className="mt-3 inline-flex min-h-11 items-center font-medium text-brand-text text-sm underline-offset-2 transition-colors duration-150 ease-standard hover:underline"
        onClick={onClose}
        to="/how-it-works"
      >
        {t("post.viewInfo.learnMore")}
      </Link>
    </div>
  );
};

const PostViewsDialog = ({
  initialViews = 0,
  onClose,
  post,
  show
}: PostViewsDialogProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const isOwner =
    Boolean(currentAccount?.address) &&
    currentAccount?.address.toLowerCase() === post.author.address.toLowerCase();

  return isOwner ? (
    <Modal onClose={onClose} show={show} title={t("post.viewStats.title")}>
      <PostViewStats
        initialViews={initialViews}
        onClose={onClose}
        post={post}
      />
    </Modal>
  ) : (
    <Modal onClose={onClose} show={show} size="xs">
      <PostViewsInfo
        initialViews={initialViews}
        onClose={onClose}
        postId={post.id}
      />
    </Modal>
  );
};

export default memo(PostViewsDialog);
